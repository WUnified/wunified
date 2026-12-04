import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ClubsScreen } from './ClubsScreen';

const mockPush = jest.fn();
const mockUseClubs = jest.fn<(options: { query: string }) => void>();
const mockReload = jest.fn();
const mockLoadMore = jest.fn();
let mockLoading = false;
let mockError: string | null = null;
let mockHasMore = false;
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));
jest.mock('../hooks', () => ({
  useClubs: (options: { query: string }) => {
    mockUseClubs(options);
    return {
      items: [],
      loading: mockLoading,
      error: mockError,
      hasMore: mockHasMore,
      loadingMore: false,
      reload: mockReload,
      loadMore: mockLoadMore,
    };
  },
}));

describe('ClubsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoading = false;
    mockError = null;
    mockHasMore = false;
  });

  it('passes search to the existing clubs hook and opens club creation', () => {
    render(<ClubsScreen />);
    fireEvent.changeText(screen.getByLabelText('Search clubs'), 'Chess');
    expect(mockUseClubs).toHaveBeenLastCalledWith({ query: 'Chess' });
    fireEvent.press(screen.getByRole('button', { name: 'Create club' }));
    expect(mockPush).toHaveBeenCalledWith('/clubs/create');
  });

  it('shows loading and offers retry after a load error', () => {
    mockLoading = true;
    const view = render(<ClubsScreen />);
    expect(screen.getByLabelText('Loading clubs')).toBeTruthy();
    mockLoading = false;
    mockError = 'Could not load clubs.';
    view.rerender(<ClubsScreen />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load clubs.');
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(mockReload).toHaveBeenCalled();
  });

  it('loads the next page when more clubs are available', () => {
    mockHasMore = true;
    render(<ClubsScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Load more clubs' }));
    expect(mockLoadMore).toHaveBeenCalled();
  });
});
