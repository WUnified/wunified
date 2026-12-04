import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { deleteAccount } from './api';
import { deleteCurrentAccount, storageRepository } from '../../lib/db';

jest.mock('../../lib/db', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../lib/db'),
  deleteCurrentAccount: jest.fn(),
}));
// Named mock* so jest's hoisted factory may reference it.
const mockSignOut = jest.fn((_options: { scope: string }) => Promise.resolve({ error: null }));
jest.mock('../../lib/supabase', () => ({
  supabase: { auth: { signOut: (options: { scope: string }) => mockSignOut(options) } },
}));

const deleteInDb = jest.mocked(deleteCurrentAccount);
const signOut = mockSignOut;

describe('deleteAccount', () => {
  let remove: jest.SpiedFunction<typeof storageRepository.remove>;

  beforeEach(() => {
    jest.clearAllMocks();
    remove = jest.spyOn(storageRepository, 'remove').mockResolvedValue(undefined);
  });

  it('deletes the account, then its files, then the local session', async () => {
    deleteInDb.mockResolvedValue({
      avatars: ['user-1/a.jpg'],
      'listing-images': ['user-1/listing-1/b.jpg'],
    });

    await deleteAccount();

    expect(remove.mock.calls).toEqual([
      ['avatars', ['user-1/a.jpg']],
      ['listing-images', ['user-1/listing-1/b.jpg']],
    ]);
    expect(signOut.mock.calls).toEqual([[{ scope: 'local' }]]);
  });

  it('still signs out when a file cannot be removed', async () => {
    deleteInDb.mockResolvedValue({ avatars: ['user-1/a.jpg'] });
    remove.mockRejectedValue(new Error('storage down'));
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(deleteAccount()).resolves.toBeUndefined();
    expect(warning).toHaveBeenCalledWith('Account deleted, but avatars file cleanup failed.');
    expect(signOut.mock.calls).toHaveLength(1);
    warning.mockRestore();
  });

  it('keeps the files and the session when the database delete fails', async () => {
    deleteInDb.mockRejectedValue(new Error('Failed to delete account: boom'));

    await expect(deleteAccount()).rejects.toThrow('Failed to delete account: boom');
    expect(remove.mock.calls).toHaveLength(0);
    expect(signOut.mock.calls).toHaveLength(0);
  });
});
