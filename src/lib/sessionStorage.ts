import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// SYS-07: on phones the Supabase session (access and refresh tokens) lives in the
// Keychain (iOS) or Keystore-backed storage (Android) instead of AsyncStorage, which
// is a plain-text file any backup or rooted device can read.

/** The subset of the storage interface Supabase Auth calls. */
export type SessionStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

// SecureStore warns about (and older iOS versions reject) values over 2048 bytes, and
// a session with its user record is usually bigger, so it is split across entries.
export const CHUNK_SIZE = 1800;

const OPTIONS: SecureStore.SecureStoreOptions = {
  // Readable after the first unlock since boot, so the background token refresh still
  // works while the phone is locked. The default (only while unlocked) would sign
  // students out when a refresh happened in their pocket.
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

const countKey = (key: string) => `${key}.chunks`;
const chunkKey = (key: string, index: number) => `${key}.${index}`;

async function readCount(key: string): Promise<number> {
  const stored = await SecureStore.getItemAsync(countKey(key), OPTIONS);
  const count = stored === null ? 0 : Number.parseInt(stored, 10);
  return Number.isInteger(count) && count > 0 ? count : 0;
}

async function readSecure(key: string): Promise<string | null> {
  const count = await readCount(key);
  if (count === 0) return null;
  const chunks = await Promise.all(
    Array.from({ length: count }, (_, index) =>
      SecureStore.getItemAsync(chunkKey(key, index), OPTIONS),
    ),
  );
  // A missing chunk means a write was interrupted; treat it as signed out rather than
  // hand Supabase a truncated session.
  return chunks.every((chunk) => chunk !== null) ? chunks.join('') : null;
}

async function removeChunks(key: string, from: number, to: number): Promise<void> {
  await Promise.all(
    Array.from({ length: Math.max(0, to - from) }, (_, offset) =>
      SecureStore.deleteItemAsync(chunkKey(key, from + offset), OPTIONS),
    ),
  );
}

async function writeSecure(key: string, value: string): Promise<void> {
  const previousCount = await readCount(key);
  const chunks: string[] = [];
  for (let start = 0; start < value.length; start += CHUNK_SIZE) {
    chunks.push(value.slice(start, start + CHUNK_SIZE));
  }

  await Promise.all(
    chunks.map((chunk, index) => SecureStore.setItemAsync(chunkKey(key, index), chunk, OPTIONS)),
  );
  // The count goes last so a reader never sees a count that points past the chunks.
  await SecureStore.setItemAsync(countKey(key), String(chunks.length), OPTIONS);
  await removeChunks(key, chunks.length, previousCount);
}

async function removeSecure(key: string): Promise<void> {
  const count = await readCount(key);
  await SecureStore.deleteItemAsync(countKey(key), OPTIONS);
  await removeChunks(key, 0, count);
}

export const secureSessionStorage: SessionStorage = {
  async getItem(key) {
    const stored = await readSecure(key);
    if (stored !== null) return stored;

    // Students signed in before this change have their session in AsyncStorage. Move
    // it once, so they stay signed in and the plain-text copy is gone.
    const legacy = await AsyncStorage.getItem(key);
    if (legacy === null) return null;
    await writeSecure(key, legacy);
    await AsyncStorage.removeItem(key);
    return legacy;
  },
  setItem: writeSecure,
  async removeItem(key) {
    await removeSecure(key);
    await AsyncStorage.removeItem(key);
  },
};

// Browsers have no secure enclave for a web page to use; SecureStore does not run on
// web, so the web build keeps Supabase's usual browser storage.
export function getSessionStorage(platform: string = Platform.OS): SessionStorage {
  return platform === 'web' ? AsyncStorage : secureSessionStorage;
}
