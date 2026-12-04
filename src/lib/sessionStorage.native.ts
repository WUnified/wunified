import { secureSessionStorage } from './secureSessionStorage';
import type { SessionStorage } from './secureSessionStorage';

// iOS and Android: the session lives in the Keychain / Keystore (SYS-07). Web and Node
// resolve sessionStorage.ts.
export const sessionStorage: SessionStorage = secureSessionStorage;
