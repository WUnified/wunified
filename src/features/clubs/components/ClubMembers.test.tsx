import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { ClubMembership } from '../types';
import { ClubMembers } from './ClubMembers';

const mockApprove = jest
  .fn<(membershipId: string) => Promise<object | null>>()
  .mockResolvedValue({});
const mockReload = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
let mockMembers: ClubMembership[] = [];
jest.mock('expo-router', () => ({ useRouter: () => ({}) }));
jest.mock('../hooks', () => ({
  useClubMembers: () => ({
    items: mockMembers,
    loading: false,
    error: null,
    reload: mockReload,
    hasMore: false,
  }),
  useApproveJoinRequest: () => ({ saving: false, error: null, submit: mockApprove }),
  useRejectJoinRequest: () => ({ saving: false, error: null, submit: jest.fn() }),
  useChangeMemberRole: () => ({ saving: false, error: null, submit: jest.fn() }),
  useChangeMemberStatus: () => ({ saving: false, error: null, submit: jest.fn() }),
  useRemoveClubMember: () => ({ saving: false, error: null, submit: jest.fn() }),
}));

function member(role: ClubMembership['role'], status: ClubMembership['status']): ClubMembership {
  return {
    id: 'member-2',
    clubId: 'club-1',
    userId: 'user-2',
    role,
    status,
    createdAt: '',
    updatedAt: '',
    member: {
      userId: 'user-2',
      username: 'student',
      displayName: 'Student',
      avatar: null,
      wsuVerified: true,
    },
  };
}

describe('ClubMembers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lets managers approve pending requests and reloads the roster', async () => {
    mockMembers = [member('member', 'pending')];
    const onChanged = jest.fn();
    render(
      <ClubMembers actorId="user-1" actorRole="admin" clubId="club-1" onChanged={onChanged} />,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(mockApprove).toHaveBeenCalledWith('member-2'));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(mockReload).toHaveBeenCalled();
  });

  it('does not allow admins to manage owners or other admins', () => {
    mockMembers = [member('admin', 'active')];
    render(
      <ClubMembers actorId="user-1" actorRole="admin" clubId="club-1" onChanged={jest.fn()} />,
    );
    expect(screen.getByText('Student')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Suspend' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove member' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Make owner' })).toBeNull();
  });
});
