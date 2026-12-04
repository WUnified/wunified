import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { CreateClubValues } from '../types';
import { CreateClubScreen } from './CreateClubScreen';

const mockReplace = jest.fn();
const mockCreate = jest.fn<(values: CreateClubValues) => Promise<{ id: string } | null>>();

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, canGoBack: () => false }),
}));
jest.mock('../hooks', () => ({
  useCreateClub: () => ({ saving: false, error: null, submit: mockCreate }),
}));

describe('CreateClubScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the created club profile after the existing create action succeeds', async () => {
    mockCreate.mockResolvedValue({ id: 'club-1' });
    render(<CreateClubScreen />);
    fireEvent.changeText(screen.getByLabelText('Club name'), 'Chess club');
    fireEvent.press(screen.getByRole('button', { name: 'Create club' }));
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith({
        pathname: '/clubs/[clubId]',
        params: { clubId: 'club-1' },
      }),
    );
    expect(mockCreate).toHaveBeenCalledWith({ name: 'Chess club', description: null });
  });

  it('keeps the form open when creation fails', async () => {
    mockCreate.mockResolvedValue(null);
    render(<CreateClubScreen />);
    fireEvent.changeText(screen.getByLabelText('Club name'), 'Chess club');
    fireEvent.press(screen.getByRole('button', { name: 'Create club' }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Club name')).toHaveProp('value', 'Chess club');
  });
});
