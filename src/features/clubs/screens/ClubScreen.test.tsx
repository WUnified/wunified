import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { AlertButton, Text } from 'react-native';

import type { Club, MyClubMembership } from '../types';
import { ClubScreen } from './ClubScreen';

const mockReplace = jest.fn();
const mockReload = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockJoin = jest.fn<(clubId: string) => Promise<object | null>>().mockResolvedValue({});
const mockLeave = jest.fn<(clubId: string) => Promise<void | null>>().mockResolvedValue(undefined);
const mockClub: Club = {
  id: 'club-1',
  name: 'Chess club',
  description: 'Play chess',
  logo: null,
  banner: null,
  createdBy: 'user-1',
  createdAt: '',
  updatedAt: '',
};
let mockMemberships: MyClubMembership[] = [];
let mockMembershipError: string | null = null;

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, canGoBack: () => false }),
  useLocalSearchParams: () => ({ clubId: 'club-1' }),
}));
jest.mock('../../auth', () => ({ useSession: () => ({ session: { user: { id: 'user-1' } } }) }));
jest.mock('../components/ClubMembers', () => ({
  ClubMembers: () => {
    const { Text: MockText } = jest.requireActual<{ Text: typeof Text }>('react-native');
    return <MockText>Manager roster</MockText>;
  },
}));
jest.mock('../hooks', () => ({
  useClub: () => ({ data: mockClub, loading: false, error: null, reload: mockReload }),
  useMyClubMemberships: () => ({
    data: mockMemberships,
    loading: false,
    error: mockMembershipError,
    reload: mockReload,
  }),
  useRequestToJoinClub: () => ({ saving: false, error: null, submit: mockJoin }),
  useLeaveClub: () => ({ saving: false, error: null, submit: mockLeave }),
  useUpdateClub: () => ({ saving: false, error: null, submit: jest.fn() }),
  useDeleteClub: () => ({ saving: false, error: null, submit: jest.fn() }),
  useChangeClubImage: () => ({ saving: false, error: null, submit: jest.fn() }),
}));

function membership(
  role: MyClubMembership['role'],
  status: MyClubMembership['status'],
): MyClubMembership {
  return {
    id: 'member-1',
    clubId: 'club-1',
    userId: 'user-1',
    role,
    status,
    club: mockClub,
    createdAt: '',
    updatedAt: '',
  };
}

describe('ClubScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMemberships = [];
    mockMembershipError = null;
  });

  it('sends a join request and refreshes membership', async () => {
    render(<ClubScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Request to join' }));
    await waitFor(() => expect(mockJoin).toHaveBeenCalledWith('club-1'));
    expect(await screen.findByText('Join request sent.')).toBeTruthy();
    expect(mockReload).toHaveBeenCalled();
    expect(screen.queryByText('Manager roster')).toBeNull();
  });

  it('shows pending cancellation rather than a join button', () => {
    mockMemberships = [membership('member', 'pending')];
    render(<ClubScreen />);
    expect(screen.getByText('Membership: pending · member')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel request' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Request to join' })).toBeNull();
  });

  it('cancels a pending request only after confirmation', async () => {
    mockMemberships = [membership('member', 'pending')];
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    render(<ClubScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Cancel request' }));
    expect(mockLeave).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    buttons.find((button) => button.text === 'Cancel request')?.onPress?.();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/clubs'));
    expect(mockLeave).toHaveBeenCalledWith('club-1');
    alert.mockRestore();
  });

  it('hides membership and management actions when membership loading fails', () => {
    mockMemberships = [membership('owner', 'active')];
    mockMembershipError = 'Unable to load your clubs.';
    render(<ClubScreen />);
    expect(screen.getByText('Unable to load your clubs.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Leave club' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit club' })).toBeNull();
    expect(screen.queryByText('Manager roster')).toBeNull();
  });

  it('warns an owner before leaving and invokes leave only after confirmation', async () => {
    mockMemberships = [membership('owner', 'active')];
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    render(<ClubScreen />);
    expect(screen.getByText('Manager roster')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Leave club' }));
    expect(alert.mock.calls[0][1]).toContain('last active owner');
    expect(mockLeave).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    buttons.find((button) => button.text === 'Leave')?.onPress?.();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/clubs'));
    alert.mockRestore();
  });

  it('does not expose management to suspended owners', () => {
    mockMemberships = [membership('owner', 'suspended')];
    render(<ClubScreen />);
    expect(screen.getByText('Membership: suspended · owner')).toBeTruthy();
    expect(screen.queryByText('Manager roster')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit club' })).toBeNull();
  });
});
