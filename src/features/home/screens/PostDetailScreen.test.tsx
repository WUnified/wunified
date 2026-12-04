import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type * as ReactNative from 'react-native';

import { PostDetailScreen } from './PostDetailScreen';
import { useCommunityPost } from '../post.hooks';
import type { CommunityPost } from '../types';

const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../../auth', () => ({ useSession: () => ({ session: { user: { id: 'user-1' } } }) }));
jest.mock('../post.hooks', () => ({ useCommunityPost: jest.fn() }));
// The card has its own tests; here it only needs to show which post and mode it got.
jest.mock('../components/CommunityBoardPostCard', () => {
  const { Pressable, Text } = jest.requireActual<typeof ReactNative>('react-native');
  return {
    CommunityBoardPostCard: (props: {
      post: { title: string };
      expanded?: boolean;
      onDeleted?: (id: string) => void;
    }) => (
      <Pressable accessibilityLabel="Delete stub" onPress={() => props.onDeleted?.('post-1')}>
        <Text>{`${props.post.title}${props.expanded ? ' (comments open)' : ''}`}</Text>
      </Pressable>
    ),
  };
});

const post = { id: 'post-1', title: 'Study group?' } as CommunityPost;
const reload = jest.fn();

function mockPost(state: Partial<ReturnType<typeof useCommunityPost>>) {
  jest
    .mocked(useCommunityPost)
    .mockReturnValue({ post: null, loading: false, error: null, reload, ...state });
}

describe('PostDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the post with its comments open', () => {
    mockPost({ post });
    render(<PostDetailScreen postId="post-1" />);

    expect(screen.getByText('Study group? (comments open)')).toBeTruthy();
  });

  it('goes back after the author deletes it', () => {
    mockPost({ post });
    render(<PostDetailScreen postId="post-1" />);

    fireEvent.press(screen.getByLabelText('Delete stub'));

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('shows loading, a retryable error, and a deleted post', () => {
    mockPost({ loading: true });
    const { rerender } = render(<PostDetailScreen postId="post-1" />);
    expect(screen.getByLabelText('Loading post')).toBeTruthy();

    mockPost({ error: 'Failed to load post: offline' });
    rerender(<PostDetailScreen postId="post-1" />);
    fireEvent.press(screen.getByText('Try again'));
    expect(reload).toHaveBeenCalledTimes(1);

    mockPost({});
    rerender(<PostDetailScreen postId="post-1" />);
    expect(screen.getByText('This post was deleted.')).toBeTruthy();
  });
});
