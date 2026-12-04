import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { AlertButton } from 'react-native';

import {
  useCommunityComments,
  useCreateCommunityComment,
  useDeleteCommunityComment,
  useDeleteCommunityPost,
} from '../hooks';
import type { CommunityComment, CommunityPost, CreateCommunityCommentInput } from '../types';
import { CommunityBoardPostCard, formatCommentCount } from './CommunityBoardPostCard';

jest.mock('../hooks', () => ({
  useCommunityComments: jest.fn(),
  useCreateCommunityComment: jest.fn(),
  useDeleteCommunityComment: jest.fn(),
  useDeleteCommunityPost: jest.fn(),
}));

const submitDeleteComment = jest
  .fn<(commentId: string) => Promise<void | null>>()
  .mockResolvedValue(undefined);

const reloadComments = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const loadMoreComments = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const submitComment = jest
  .fn<(input: CreateCommunityCommentInput) => Promise<CommunityComment | null>>()
  .mockResolvedValue(null);
const post: CommunityPost = {
  id: 'post-1',
  authorId: 'user-1',
  title: 'Campus market this weekend',
  body: 'Come see what is happening around campus.',
  images: [],
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
  commentCount: 0,
  author: null,
};
const comment: CommunityComment = {
  id: 'comment-1',
  postId: 'post-1',
  authorId: 'user-2',
  body: 'I will be there!',
  createdAt: '2026-10-01T12:30:00.000Z',
  updatedAt: '2026-10-01T12:30:00.000Z',
  author: null,
};
const createdComment: CommunityComment = {
  id: 'comment-2',
  postId: 'post-1',
  authorId: 'user-1',
  body: 'See you there.',
  createdAt: '2026-10-01T12:45:00.000Z',
  updatedAt: '2026-10-01T12:45:00.000Z',
  author: null,
};
let feedComments = [comment];

describe('CommunityBoardPostCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    feedComments = [comment];
    jest.mocked(useCommunityComments).mockImplementation((postId) => ({
      comments: postId ? feedComments : [],
      loading: false,
      loadingMore: false,
      hasMore: true,
      error: null,
      reload: reloadComments,
      loadMore: loadMoreComments,
    }));
    jest.mocked(useCreateCommunityComment).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: submitComment.mockResolvedValue(createdComment),
    });
    jest.mocked(useDeleteCommunityComment).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: submitDeleteComment.mockResolvedValue(undefined),
    });
    jest.mocked(useDeleteCommunityPost).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: jest
        .fn<(input: CommunityPost) => Promise<void | null>>()
        .mockResolvedValue(undefined),
    });
  });

  it('shows how many comments a post has, inviting the first one when there are none', () => {
    expect(formatCommentCount(0)).toBe('Comment');
    expect(formatCommentCount(1)).toBe('1 comment');

    render(<CommunityBoardPostCard post={{ ...post, commentCount: 3 }} />);

    expect(screen.getByText('3 comments')).toBeTruthy();
  });

  it('keeps new comments visible without resetting pagination and deduplicates later pages', async () => {
    const { rerender } = render(<CommunityBoardPostCard post={post} />);

    fireEvent.press(screen.getByRole('button', { name: 'Show comments' }));
    expect(await screen.findByText('I will be there!')).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText('Write a comment'), '  See you there.  ');
    fireEvent.press(screen.getByRole('button', { name: 'Send comment' }));

    await waitFor(() => {
      expect(submitComment).toHaveBeenCalledWith({
        postId: post.id,
        body: 'See you there.',
      });
    });
    expect(await screen.findByText('See you there.')).toBeTruthy();
    expect(reloadComments).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Load more comments' })).toBeTruthy();

    feedComments = [comment, createdComment];
    rerender(<CommunityBoardPostCard post={post} />);
    expect(screen.getAllByText('See you there.')).toHaveLength(1);

    fireEvent.press(screen.getByRole('button', { name: 'Load more comments' }));
    expect(loadMoreComments).toHaveBeenCalledTimes(1);
  });

  it("offers Delete only on the signed-in user's own comments, and hides one once deleted", async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    feedComments = [comment, createdComment];
    render(<CommunityBoardPostCard currentUserId="user-1" post={post} />);
    fireEvent.press(screen.getByRole('button', { name: 'Show comments' }));

    // createdComment is user-1's; comment is user-2's.
    expect(await screen.findAllByLabelText('Delete comment')).toHaveLength(1);
    fireEvent.press(screen.getByLabelText('Delete comment'));
    const buttons: AlertButton[] = alertSpy.mock.calls.at(-1)?.[2] ?? [];
    const confirm = buttons.find((button) => button.text === 'Delete')?.onPress;
    await act(() => {
      confirm?.();
      return Promise.resolve();
    });

    expect(submitDeleteComment).toHaveBeenCalledWith(createdComment.id);
    expect(screen.queryByText('See you there.')).toBeNull();
    expect(screen.getByText('I will be there!')).toBeTruthy();
  });

  it('keeps a comment and shows the error when deleting fails', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    submitDeleteComment.mockResolvedValue(null);
    jest.mocked(useDeleteCommunityComment).mockReturnValue({
      saving: false,
      success: false,
      error: 'Failed to delete community comment: network down',
      submit: submitDeleteComment,
    });
    feedComments = [createdComment];
    render(<CommunityBoardPostCard currentUserId="user-1" post={post} />);
    fireEvent.press(screen.getByRole('button', { name: 'Show comments' }));

    fireEvent.press(await screen.findByLabelText('Delete comment'));
    const buttons: AlertButton[] = alertSpy.mock.calls.at(-1)?.[2] ?? [];
    const confirm = buttons.find((button) => button.text === 'Delete')?.onPress;
    await act(() => {
      confirm?.();
      return Promise.resolve();
    });

    expect(screen.getByText('See you there.')).toBeTruthy();
    expect(screen.getByText('Failed to delete community comment: network down')).toBeTruthy();
  });
});
