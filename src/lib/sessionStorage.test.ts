import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { CHUNK_SIZE, getSessionStorage, secureSessionStorage } from './sessionStorage';

// An in-memory Keychain. Values over 2048 bytes are rejected like older iOS does, so a
// test fails if the adapter ever stores a whole session in one entry.
const mockKeychain = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK: 1,
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockKeychain.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => {
    if (value.length > 2048) return Promise.reject(new Error('value too large'));
    mockKeychain.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string) => {
    mockKeychain.delete(key);
    return Promise.resolve();
  }),
}));

const KEY = 'sb-project-auth-token';
const session = (length: number) => JSON.stringify({ access_token: 'x'.repeat(length) });

describe('secure session storage', () => {
  beforeEach(async () => {
    mockKeychain.clear();
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('round-trips a session larger than one Keychain entry', async () => {
    const value = session(CHUNK_SIZE * 2 + 100);

    await secureSessionStorage.setItem(KEY, value);

    expect(mockKeychain.get(`${KEY}.chunks`)).toBe('3');
    await expect(secureSessionStorage.getItem(KEY)).resolves.toBe(value);
  });

  it('keeps the Keychain readable while the phone is locked, for background refresh', async () => {
    await secureSessionStorage.setItem(KEY, session(10));

    const options = jest.mocked(SecureStore.setItemAsync).mock.calls.map((call) => call[2]);
    expect(
      options.every((option) => option?.keychainAccessible === SecureStore.AFTER_FIRST_UNLOCK),
    ).toBe(true);
  });

  it('drops leftover chunks when a session gets shorter', async () => {
    await secureSessionStorage.setItem(KEY, session(CHUNK_SIZE * 3));
    const shorter = session(10);

    await secureSessionStorage.setItem(KEY, shorter);

    expect([...mockKeychain.keys()].sort()).toEqual([`${KEY}.0`, `${KEY}.chunks`]);
    await expect(secureSessionStorage.getItem(KEY)).resolves.toBe(shorter);
  });

  it('removes every entry on sign-out', async () => {
    await secureSessionStorage.setItem(KEY, session(CHUNK_SIZE * 2));

    await secureSessionStorage.removeItem(KEY);

    expect(mockKeychain.size).toBe(0);
    await expect(secureSessionStorage.getItem(KEY)).resolves.toBeNull();
  });

  it('treats a half-written session as signed out', async () => {
    await secureSessionStorage.setItem(KEY, session(CHUNK_SIZE * 2));
    mockKeychain.delete(`${KEY}.1`);

    await expect(secureSessionStorage.getItem(KEY)).resolves.toBeNull();
  });

  it('moves a session saved before this change out of plain-text storage', async () => {
    const legacy = session(CHUNK_SIZE + 5);
    await AsyncStorage.setItem(KEY, legacy);

    await expect(secureSessionStorage.getItem(KEY)).resolves.toBe(legacy);

    await expect(AsyncStorage.getItem(KEY)).resolves.toBeNull();
    expect(mockKeychain.get(`${KEY}.chunks`)).toBe('2');
  });

  it('returns null when there is no session anywhere', async () => {
    await expect(secureSessionStorage.getItem(KEY)).resolves.toBeNull();
  });
});

describe('getSessionStorage', () => {
  it('uses the Keychain on phones and browser storage on web', () => {
    expect(getSessionStorage('ios')).toBe(secureSessionStorage);
    expect(getSessionStorage('android')).toBe(secureSessionStorage);
    expect(getSessionStorage('web')).toBe(AsyncStorage);
  });
});
