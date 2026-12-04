import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useFocusEffect } from 'expo-router';
import { Alert } from 'react-native';
import type { AlertButton } from 'react-native';

import { useHomeDashboard } from '../dashboard.hooks';
import {
  useCommunityComments,
  useCommunityPosts,
  useCreateCommunityComment,
  useCreateCommunityPost,
  useDeleteCommunityComment,
  useDeleteCommunityPost,
} from '../hooks';
import type {
  CommunityComment,
  CommunityPost,
  CreateCommunityCommentInput,
  CreateCommunityPostInput,
} from '../types';
import { HomeScreen } from './HomeScreen';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));
jest.mock('../../clubs', () => ({
  useClubs: () => ({ items: [], loading: false, error: null, reload: jest.fn() }),
}));
jest.mock('../dashboard.hooks', () => ({ useHomeDashboard: jest.fn() }));
jest.mock('../hooks', () => ({
  useCommunityComments: jest.fn(),
  useCommunityPosts: jest.fn(),
  useCreateCommunityComment: jest.fn(),
  useCreateCommunityPost: jest.fn(),
  useDeleteCommunityComment: jest.fn(),
  useDeleteCommunityPost: jest.fn(),
}));

const dashboard = {
  notifications: [
    {
      id: 'chat-1',
      target: { kind: 'chat' as const, chatId: 'chat-1' },
      title: '2 new messages from Kevin Tran',
      detail: 'Kickoff is at the John Bardo Center',
      timeLabel: '5m ago',
      unread: true,
    },
  ],
  events: [
    {
      id: 'event-1',
      title: 'Senior Countdown Social',
      dateLabel: 'DEC 10',
      timeLabel: '6:00 PM',
      location: 'Rhatigan Student Center',
      attendeeLabel: 'Open to everyone',
    },
  ],
  clubs: [
    {
      id: 'membership-1',
      clubId: 'club-1',
      organization: 'ACM at WSU',
      activity: 'Member',
      timeLabel: 'Joined Nov 2026',
      initials: 'AA',
    },
  ],
  loading: false,
  error: null,
  reload: jest.fn(() => Promise.resolve()),
};

let mockSignedInUserId = 'user-1';
jest.mock('../../auth', () => ({
  useSession: () => ({ session: { user: { id: mockSignedInUserId } } }),
}));

const submitDeletePost = jest
  .fn<(input: CommunityPost) => Promise<void | null>>()
  .mockResolvedValue(undefined);

const loadMore = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const reload = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const submitPost = jest
  .fn<(input: CreateCommunityPostInput) => Promise<CommunityPost | null>>()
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
  author: {
    userId: 'user-1',
    username: 'shockers',
    displayName: 'Shocker Student',
    avatar: null,
    wsuVerified: true,
  },
};

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useHomeDashboard).mockReturnValue(dashboard);
    mockSignedInUserId = 'user-1';
    jest.mocked(useDeleteCommunityPost).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: submitDeletePost,
    });
    jest.mocked(useDeleteCommunityComment).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: jest.fn<(input: string) => Promise<void | null>>().mockResolvedValue(undefined),
    });
    jest.mocked(useCommunityPosts).mockReturnValue({
      posts: [post],
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: null,
      reload,
      loadMore,
    });
    jest.mocked(useCommunityComments).mockReturnValue({
      comments: [],
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: null,
      reload: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
      loadMore: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    });
    jest.mocked(useCreateCommunityComment).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: jest
        .fn<(input: CreateCommunityCommentInput) => Promise<CommunityComment | null>>()
        .mockResolvedValue(null),
    });
    jest.mocked(useCreateCommunityPost).mockReturnValue({
      saving: false,
      success: false,
      error: null,
      submit: submitPost.mockResolvedValue(post),
    });
  });

  it('renders the live community board feed', () => {
    render(<HomeScreen />);

    expect(screen.getByLabelText('WUnified')).toBeTruthy();
    expect(screen.getByText(post.title)).toBeTruthy();
    expect(screen.getByText(post.body)).toBeTruthy();
    expect(screen.getByText('Shocker Student')).toBeTruthy();
  });

  it('renders the real dashboard sections and opens the notification list', () => {
    render(<HomeScreen />);

    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(screen.getByText('Upcoming events')).toBeTruthy();
    expect(screen.getByText('Senior Countdown Social')).toBeTruthy();
    expect(screen.getByText('Your clubs')).toBeTruthy();
    expect(screen.getByText('ACM at WSU')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Open notifications' }));
    expect(screen.getAllByText('2 new messages from Kevin Tran')).toHaveLength(2);
  });

  it('opens the chat behind a message notification', () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByRole('button', { name: '2 new messages from Kevin Tran' }));

    expect(mockPush.mock.calls).toEqual([
      [{ pathname: '/conversation/[chatId]', params: { chatId: 'chat-1' } }],
    ]);
  });

  it('opens the club rather than the membership ID from Your clubs', () => {
    render(<HomeScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'View ACM at WSU' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/clubs/[clubId]',
      params: { clubId: 'club-1' },
    });
  });

  it('refreshes the dashboard when returning to Home', () => {
    render(<HomeScreen />);
    const focus = jest.mocked(useFocusEffect).mock.calls[0][0];
    act(() => {
      focus();
      focus();
    });
    expect(dashboard.reload).toHaveBeenCalledTimes(1);
  });

  it('shows an empty, caught-up Home without a notification dot', () => {
    jest
      .mocked(useHomeDashboard)
      .mockReturnValue({ ...dashboard, notifications: [], events: [], clubs: [] });
    render(<HomeScreen />);

    expect(screen.getByText('You’re all caught up.')).toBeTruthy();
    expect(screen.getByText('No upcoming events yet.')).toBeTruthy();
    expect(screen.getByText('You haven’t joined any clubs yet.')).toBeTruthy();
  });

  it('tells the student when part of Home failed to load', () => {
    jest.mocked(useHomeDashboard).mockReturnValue({
      ...dashboard,
      error: "Some of Home couldn't load. Pull down to try again.",
    });
    render(<HomeScreen />);

    expect(screen.getByRole('alert').props.children).toBe(
      "Some of Home couldn't load. Pull down to try again.",
    );
  });

  it('shows loading and empty states without inventing board content', () => {
    jest.mocked(useCommunityPosts).mockReturnValue({
      posts: [],
      loading: true,
      loadingMore: false,
      hasMore: false,
      error: null,
      reload,
      loadMore,
    });

    const { rerender } = render(<HomeScreen />);
    expect(screen.getByText('Loading the community board…')).toBeTruthy();

    jest.mocked(useCommunityPosts).mockReturnValue({
      posts: [],
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: null,
      reload,
      loadMore,
    });
    rerender(<HomeScreen />);

    expect(screen.getByText('The board is quiet for now')).toBeTruthy();
    fireEvent.press(screen.getByText('Create a post'));
    expect(screen.getByLabelText('Post title')).toBeTruthy();
  });

  it('requires both a title and message before submitting a post', () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Create a post' }));
    fireEvent.changeText(screen.getByLabelText('Post message'), 'A board update');
    fireEvent.press(screen.getByRole('button', { name: 'Post' }));

    expect(screen.getByText('Add a title and message before posting.')).toBeTruthy();
    expect(submitPost).not.toHaveBeenCalled();
  });

  it('validates and publishes a new board post, then refreshes the feed', async () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Create a post' }));
    fireEvent.changeText(screen.getByLabelText('Post title'), '  Campus meetup  ');
    fireEvent.changeText(screen.getByLabelText('Post message'), '  Meet by the RSC.  ');
    fireEvent.press(screen.getByRole('button', { name: 'Post' }));

    await waitFor(() => {
      expect(submitPost).toHaveBeenCalledWith({
        title: 'Campus meetup',
        body: 'Meet by the RSC.',
      });
    });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('Post title')).toBeNull();
  });

  it('shows a feed error and retries the failed request', () => {
    jest.mocked(useCommunityPosts).mockReturnValue({
      posts: [],
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: 'Network unavailable',
      reload,
      loadMore,
    });

    render(<HomeScreen />);

    expect(screen.getByText('Network unavailable')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('lets the author delete their own post after confirming', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    render(<HomeScreen />);

    fireEvent.press(screen.getByLabelText('Delete post'));
    const buttons: AlertButton[] = alertSpy.mock.calls.at(-1)?.[2] ?? [];
    const confirm = buttons.find((button) => button.text === 'Delete')?.onPress;
    await act(() => {
      confirm?.();
      return Promise.resolve();
    });

    expect(submitDeletePost).toHaveBeenCalledWith(post);
    expect(screen.queryByText(post.title)).toBeNull();
  });

  it("does not offer Delete on someone else's post", () => {
    mockSignedInUserId = 'user-2';
    render(<HomeScreen />);

    expect(screen.queryByLabelText('Delete post')).toBeNull();
  });
});
