import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DiscoverClubs } from './DiscoverClubs';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: jest.fn(),
}));
jest.mock('../../clubs', () => ({
  useClubs: () => ({
    items: [{ id: 'club-1', name: 'Chess club', description: 'Play chess', logo: null }],
    loading: false,
    error: null,
    reload: jest.fn(),
  }),
}));

describe('DiscoverClubs', () => {
  it('opens the directory and individual club profiles', () => {
    render(<DiscoverClubs />);
    fireEvent.press(screen.getByRole('button', { name: 'View all clubs' }));
    expect(mockPush).toHaveBeenCalledWith('/clubs');
    fireEvent.press(screen.getByRole('button', { name: 'View Chess club' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/clubs/[clubId]',
      params: { clubId: 'club-1' },
    });
  });
});
