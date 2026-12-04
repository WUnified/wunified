import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SessionStorage } from './secureSessionStorage';

// Web (and Node, where the database tests run) keeps Supabase's usual storage: a web page
// has no secure enclave, and expo-secure-store only runs inside the app. Phones get
// sessionStorage.native.ts instead, which Metro picks for iOS and Android builds.
export const sessionStorage: SessionStorage = AsyncStorage;
