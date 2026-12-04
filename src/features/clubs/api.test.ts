import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  approveJoinRequest,
  changeClubImage,
  changeMemberRole,
  changeMemberStatus,
  createClub,
  deleteClub,
  leaveClub,
  loadClub,
  loadClubMembers,
  loadClubs,
  loadMyMemberships,
  rejectJoinRequest,
  removeClubMember,
  requestToJoinClub,
  updateClub,
} from './api';
import type { Club } from './types';
import { clubMembershipsRepository, clubsRepository, storageRepository } from '../../lib/db';

jest.mock('../../lib/db', () => ({
  clubsRepository: {
    listClubs: jest.fn(),
    getClub: jest.fn(),
    createClub: jest.fn(),
    updateClub: jest.fn(),
    deleteClub: jest.fn(),
  },
  clubMembershipsRepository: {
    listMyMemberships: jest.fn(),
    listClubMembers: jest.fn(),
    requestToJoin: jest.fn(),
    approveRequest: jest.fn(),
    rejectRequest: jest.fn(),
    updateMemberRole: jest.fn(),
    updateMemberStatus: jest.fn(),
    removeMembership: jest.fn(),
    leaveClub: jest.fn(),
  },
  storageRepository: { uploadClubImage: jest.fn(), remove: jest.fn() },
}));

const clubs = jest.mocked(clubsRepository);
const memberships = jest.mocked(clubMembershipsRepository);
const storage = jest.mocked(storageRepository);
// Name-indexed view of both repositories for the table-driven error test.
const repositoryMocks = { ...clubsRepository, ...clubMembershipsRepository } as unknown as Record<
  string,
  jest.Mock<() => Promise<never>>
>;

const membership = (role = 'member', status = 'pending') => ({
  id: 'm1',
  clubId: 'c1',
  userId: 'u1',
  role,
  status,
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
  member: null,
});

describe('clubs API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('adds feature context to repository errors', async () => {
    clubs.listClubs.mockRejectedValue(new Error('network unavailable'));

    await expect(loadClubs()).rejects.toThrow('Failed to load clubs: network unavailable');
  });

  it('narrows member role and status to the feature unions', async () => {
    memberships.listClubMembers.mockResolvedValue({
      items: [membership('admin', 'active')],
      hasMore: false,
      nextPage: null,
    });

    const page = await loadClubMembers('c1', { status: 'active' });

    expect(page.items[0]).toMatchObject({ role: 'admin', status: 'active' });
    expect(memberships.listClubMembers.mock.calls).toEqual([['c1', { status: 'active' }]]);
  });

  it('rejects unsupported roles and statuses from the database', async () => {
    memberships.listMyMemberships.mockResolvedValue([
      { ...membership('captain'), club: {} as never },
    ]);
    await expect(loadMyMemberships()).rejects.toThrow('Unsupported club role received: captain');

    memberships.requestToJoin.mockResolvedValue(membership('member', 'banned'));
    await expect(requestToJoinClub('c1')).rejects.toThrow(
      'Unsupported club membership status received: banned',
    );
  });

  it.each([
    ['loadClub', () => loadClub('c1'), 'getClub', 'load club'],
    ['createClub', () => createClub({ name: 'Chess' }), 'createClub', 'create club'],
    [
      'updateClub',
      () => updateClub({ clubId: 'c1', changes: { name: 'Chess' } }),
      'updateClub',
      'update club',
    ],
    ['deleteClub', () => deleteClub('c1'), 'deleteClub', 'delete club'],
    [
      'approveJoinRequest',
      () => approveJoinRequest('m1'),
      'approveRequest',
      'approve join request',
    ],
    ['rejectJoinRequest', () => rejectJoinRequest('m1'), 'rejectRequest', 'reject join request'],
    [
      'changeMemberRole',
      () => changeMemberRole({ membershipId: 'm1', role: 'admin' }),
      'updateMemberRole',
      'change member role',
    ],
    [
      'changeMemberStatus',
      () => changeMemberStatus({ membershipId: 'm1', status: 'suspended' }),
      'updateMemberStatus',
      'change member status',
    ],
    ['removeClubMember', () => removeClubMember('m1'), 'removeMembership', 'remove club member'],
    ['leaveClub', () => leaveClub('c1'), 'leaveClub', 'leave club'],
  ] as const)('%s names the operation in its errors', async (_name, call, method, operation) => {
    repositoryMocks[method].mockRejectedValue(new Error('denied'));
    await expect(call()).rejects.toThrow(`Failed to ${operation}: denied`);
  });

  it('narrows the membership returned by approve, role, and status changes', async () => {
    memberships.approveRequest.mockResolvedValue(membership('member', 'active'));
    memberships.updateMemberRole.mockResolvedValue(membership('admin', 'active'));
    memberships.updateMemberStatus.mockResolvedValue(membership('member', 'suspended'));

    await expect(approveJoinRequest('m1')).resolves.toMatchObject({ status: 'active' });
    await expect(changeMemberRole({ membershipId: 'm1', role: 'admin' })).resolves.toMatchObject({
      role: 'admin',
    });
    await expect(
      changeMemberStatus({ membershipId: 'm1', status: 'suspended' }),
    ).resolves.toMatchObject({ status: 'suspended' });
  });

  it('falls back to a generic message for a non-Error failure', async () => {
    clubs.getClub.mockRejectedValue('offline');
    await expect(loadClub('c1')).rejects.toThrow('Failed to load club: Unable to load club.');
  });

  describe('changeClubImage', () => {
    const club = {
      id: 'c1',
      name: 'Chess',
      description: null,
      logo: 'c1/old.png',
      banner: null,
      createdBy: 'u1',
      createdAt: '',
      updatedAt: '',
    } as Club;
    const source = { data: 'bytes', contentType: 'image/png' } as never;
    const uploaded = { path: 'c1/new.png', contentType: 'image/png' as const };

    beforeEach(() => {
      storage.uploadClubImage.mockResolvedValue(uploaded);
      storage.remove.mockResolvedValue(undefined);
    });

    it('points the club at the new image and removes the old one', async () => {
      clubs.updateClub.mockResolvedValue({ ...club, logo: 'c1/new.png' });

      await expect(changeClubImage({ club, kind: 'logo', source })).resolves.toMatchObject({
        logo: 'c1/new.png',
      });
      expect(clubs.updateClub.mock.calls).toEqual([['c1', { logo: 'c1/new.png' }]]);
      expect(storage.remove.mock.calls).toEqual([['club-images', ['c1/old.png']]]);
    });

    it('keeps an old image that is a remote URL', async () => {
      const seeded = { ...club, logo: 'https://example.test/logo.png' };
      clubs.updateClub.mockResolvedValue({ ...seeded, logo: 'c1/new.png' });

      await changeClubImage({ club: seeded, kind: 'logo', source });

      expect(storage.remove.mock.calls).toHaveLength(0);
    });

    it('removes the new upload when the club update fails', async () => {
      clubs.updateClub.mockRejectedValue(new Error('not an owner'));
      storage.remove.mockRejectedValue(new Error('storage down'));

      await expect(changeClubImage({ club, kind: 'logo', source })).rejects.toThrow(
        'Failed to update club image: not an owner',
      );
      expect(storage.remove.mock.calls).toEqual([['club-images', ['c1/new.png']]]);
    });
  });
});
