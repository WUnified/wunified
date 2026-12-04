# Auth & Session Management

## Purpose
This document defines how to initialize, manage, and consume Supabase Auth + session state in WUnified, ensuring consistent error handling and security.

> **Status:** Supabase Auth **is wired.** `src/lib/supabase.ts` creates the client
> (guarded by `isSupabaseConfigured`), and `src/features/auth/` holds the live
> implementation: `SessionProvider.tsx` (mounted in `app/_layout.tsx`) loads the session
> and subscribes to changes; `useSession()` / `useSignOut()` in `hooks.ts` expose it;
> `screens/{LoginScreen,SignupScreen}.tsx` are the auth UI. The patterns below are the
> reference for extending it (protected calls, error handling, refresh, tests).
>
> **Import paths:** the `@/lib/supabase` alias in the examples is not configured yet.
> Use a relative import until an alias is added to `tsconfig.json`.

## Session Initialization

Initialize the Supabase Auth session once, above every protected route. In this app that
lives in `src/features/auth/SessionProvider.tsx`, mounted by `app/_layout.tsx`; the
group `_layout.tsx` files redirect on session state. The sketch below shows the shape
(the real provider also guards on `isSupabaseConfigured`):

```typescript
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession()
      .then(({ data: { session }, error }) => {
        if (error) {
          setAuthError(`Failed to load session: ${error.message}`);
          console.error('Session load error:', error);
        } else {
          setSession(session);
        }
      })
      .finally(() => setLoading(false));

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <LoadingScreen />;
  if (authError) return <ErrorScreen message={authError} />;

  return session ? <AuthenticatedApp /> : <LoginScreen />;
}
```

Why this pattern:
- Initializes session once at app start.
- Listens for auth changes (login/logout/token refresh).
- Explicitly handles session load errors.
- Routes are rendered conditionally based on session state.

## Accessing Current Session

**In features/components:**

```typescript
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser()
      .then(({ data: { user }, error }) => {
        if (error) {
          console.error('Failed to fetch current user:', error);
        }
        setUser(user ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  return { user, loading };
}
```

Or subscribe to session state in a context/provider pattern for global access.

## Error Handling: Required Patterns

Your instructions require **explicit error handling** for all auth flows. Do not silently swallow auth errors.

### Pattern 1: Login with Explicit Error Handling
```typescript
export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Explicit error, do not swallow
      console.error('Login failed:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    // Catch unexpected errors
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Unexpected login error:', message);
    return { success: false, error: message };
  }
}
```

### Pattern 2: Auth-Protected API Call
```typescript
export async function fetchUserProfile() {
  const { data: { user }, error: userError } = 
    await supabase.auth.getUser();

  if (userError || !user) {
    // User not authenticated, explicit error
    throw new Error('Not authenticated');
  }

  // Now call db function with auth context
  const profile = await getUserProfile(user.id);
  return profile;
}
```

### Pattern 3: Handle Auth Errors in Hooks
```typescript
export function useChatMessages(channelId: string) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadMessages(channelId)
      .catch((err) => {
        // Check if error is auth-related
        if (err.message === 'Not authenticated') {
          // Trigger logout or redirect to login
          setError('Session expired. Please log in again.');
          // Handle redirect
        } else {
          setError(err.message);
        }
      });
  }, [channelId]);

  return { messages, error };
}
```

## Session Refresh

Supabase automatically refreshes tokens, but you should ensure refresh happens before tokens expire:

```typescript
// In your app's background task or toast service
useEffect(() => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (event, session) => {
      if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed');
      }
      if (event === 'SIGNED_OUT') {
        // Clear local cache, redirect to login
      }
    }
  );

  return () => subscription.unsubscribe();
}, []);
```

## Logout

```typescript
export async function logout(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('Logout error:', error);
    // Even on error, clear local session state
  }

  // Clear any local cache
  // Navigate to login screen
}
```

## Account Deletion (ETH-06)

Profile → **Delete account** opens an in-screen confirmation (not `Alert.alert`, whose
buttons do nothing on web). Confirming runs `deleteAccount()` in
`src/features/profile/api.ts`:

1. `deleteCurrentAccount()` (`src/lib/db/account.ts`) reads the user's file paths
   (avatar, listing/post images, chat media) from their rows, then calls the
   `delete_my_account()` RPC.
2. The RPC (`supabase/migrations/20261203000100_delete_own_account.sql`) is
   `SECURITY DEFINER` and only ever deletes `auth.uid()`. Deleting the auth user
   cascades through `profiles` to listings, posts, comments, events, RSVPs and chats.
   Before that it clears what would abort the cascade:
   - marketplace chats about the user's listings (`chats.listing_id` is `RESTRICT`);
   - club chats the user owns with no other active club member to take them over;
   - the user's club memberships, deleted directly so the existing club triggers hand
     off club chats and delete clubs left without an owner.
3. Files are removed after the database delete (best-effort). Storage policies may
   prevent cleanup after related rows are deleted, and reported chat attachments are
   pinned as moderation evidence. Failed cleanup can leave files behind; API errors
   are logged without file paths, but Storage may silently omit unauthorized objects.
4. `signOut({ scope: 'local' })`: the server session died with the user, so a global
   sign-out would fail.

`clubs.created_by` is now nullable with `ON DELETE SET NULL`: a club that still has
other owners survives its founder's deletion with no creator. The creator still cannot
be reassigned or cleared by hand (`prevent_club_creator_change`).

Write-restricted users can delete their own account through the same RPC without
regaining other write permissions. Report snapshots, reported chat attachments, and
moderation records may remain after deletion; no automatic retention period is set.
Group chats the user created are deleted for every member (they cascade from
`chats.created_by`). There is no grace period or undo.
## Sign-up Consent (ETH-03/04)

Sign-up shows a short summary of what WUnified stores, then an unticked checkbox: "I agree
to the Terms of Use and Privacy Policy". The account can't be created until it's ticked.

- The text lives in `src/features/legal/content.ts`, so the sign-up summary and the full
  documents (`/terms`, `/privacy`, public routes outside the auth groups) can't drift.
  It was written by the team and was not reviewed by a lawyer or by WSU.
- The screen sends `terms_version` in the sign-up metadata. The profile-creation trigger
  (`20261203000200_record_terms_acceptance.sql`) stores it in
  `profiles.terms_version`, with `terms_accepted_at` taken from the database clock.
- Students can't change either column afterward, because the profiles grants only allow
  `username`, `display_name`, and `avatar`.
- **Changing the terms:** bump `TERMS_VERSION`. Accounts created before this feature (and
  seed accounts) have nulls. Nothing yet asks existing users to accept a new version; that
  would be a follow-up (a gate after sign-in when `terms_version` is old or null).
- The database doesn't *reject* a sign-up without a version, because seed data and
  integration tests create users directly. The checkbox is the enforcement.
## Where the Session Is Stored (SYS-07)

`src/lib/supabase.ts` passes `sessionStorage` to the Supabase client. Which file that
comes from depends on the platform:

- `src/lib/sessionStorage.native.ts` (iOS/Android builds and the iOS Jest preset) exports
  the secure adapter from `secureSessionStorage.ts`.
- `src/lib/sessionStorage.ts` (web, and Node, where the `*.int.test.ts` suites run)
  exports AsyncStorage. Keeping `expo-secure-store` out of this file matters: it needs the
  app runtime, so importing it from `supabase.ts` breaks every database test (the first
  version of #94 did exactly that).

- **iOS and Android:** the session (access and refresh tokens) lives in the Keychain
  (iOS) or Keystore-backed storage (Android) through `expo-secure-store`, not in
  AsyncStorage, which is a plain-text file.
- **Web:** unchanged (browser storage). SecureStore doesn't run on web, and a web page has
  no secure enclave to use.
- A session is bigger than SecureStore's 2048-byte guidance, so it is split into
  1,800-character chunks (`<key>.0`, `<key>.1`, …) with the count in `<key>.chunks`,
  written last. A missing chunk reads as signed out rather than a truncated session.
- `keychainAccessible: AFTER_FIRST_UNLOCK`, so the background token refresh still works
  while the phone is locked.
- **Upgrade path:** if nothing is in SecureStore, `getItem` checks AsyncStorage, moves the
  session into SecureStore, and deletes the plain-text copy. Students stay signed in.
  Verified on the iOS simulator on 2026-12-03.
- `expo-secure-store` is in Expo Go. A development or production build needs a rebuild,
  because the package adds a config plugin in `app.json`.

## Personal Data Export (ETH-05)

Profile → **Download my data** calls `saveDataExport()` in
`src/features/profile/dataExport.ts`, which gets the data from
`exportCurrentUserData()` (`src/lib/db/accountExport.ts`).

- The export is the student's own rows only: profile, every listing (including sold and
  archived), posts, comments, events created, RSVPs, clubs created, club memberships, and
  chat messages they sent. Other people's messages in the same chats are left out on
  purpose, because they are someone else's data.
- Each table uses an explicit column list, so a new column is not exported until
  someone adds it on purpose. Bump `DATA_EXPORT_VERSION` when the shape changes.
- Web downloads `wunified-data-YYYY-MM-DD.json`. iOS and Android open the system share
  sheet with the JSON text (save to Files, AirDrop, email). That avoids adding
  `expo-file-system` and `expo-sharing` just to write a temporary file. If a real file
  attachment is ever needed on phones, those are the packages to add.
- Known limit: PostgREST returns at most 1,000 rows per query, so a student with more
  than 1,000 sent messages would get a truncated message list. No current account is
  close to that.

## Testing Auth Flows

See [`testing-strategy.md`](testing-strategy.md) for the full rules. Auth behaviour is
tested at two layers:

- **API integration** (`src/lib/db/*.int.test.ts`) — the real signed-in and
  signed-out paths. `signInAs('maya')` and `createAnonClient()` from
  `src/test/integration/clients.ts` give real sessions, so these tests catch how GoTrue
  actually reports a missing session:

  ```ts
  it('rejects a signed-out user', async () => {
    await expect(
      new ListingsRepository(createAnonClient()).create(buildListingInput()),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });
  ```

- **Unit** — screens and hooks that react to auth errors, with the feature `api.ts` or
  `src/lib/db` mocked (`jest.spyOn(...).mockRejectedValue(...)`), never the Supabase
  client itself, except `clientWithAuthError` in `src/test/authFailures.ts` for auth failures
  that can't be produced on demand against the real stack.

**Gotcha:** with no session, `supabase.auth.getUser()` returns
`{ user: null, error: AuthSessionMissingError }` — an error, not just a null user. A
session can also end in other ways, and an auth failure doesn't always mean signed out:

| `getUser()` result | Meaning |
|---|---|
| `AuthSessionMissingError` | Signed out |
| `AuthApiError` with code `bad_jwt`, `user_not_found`, or `session_expired` | Signed out: bad token or deleted user |
| `AuthApiError` with code `refresh_token_not_found` or `refresh_token_already_used`, or a 400 "Invalid Refresh Token" with no code | Signed out: dead refresh token |
| Any other `AuthApiError` (a 500, 429, or a gateway's 401), `AuthUnknownError`, `AuthRetryableFetchError` | **Not** signed out: report a failure |

Every `src/lib/db` module that calls `getUser()` uses `isSignedOutAuthError` from
`src/lib/db/authErrors.ts` for this; new ones must too. It's an allowlist, so an
unrecognized failure never tells a signed-in user to sign in again, and a real sign-out
never looks like a server failure. It matches codes rather than statuses because a
gateway can return a 401 or 403 that says nothing about the session. Test it with the
cases in `src/test/authFailures.ts`.

The exception is `fetchCurrentUserProfile`, which returns `null` only for
`AuthSessionMissingError` and throws otherwise, so a rejected token shows a load error
rather than "Profile not found".

**Known gap:** after a rejected token (`bad_jwt`, `user_not_found`), the session stays
stored and no `SIGNED_OUT` event fires, so `SessionProvider` doesn't redirect to login.
The user sees "You must be signed in" with no way to act on it. A dead refresh token
doesn't have this problem: auth-js clears the session itself.

## Key Rules
1. **Always handle auth errors explicitly** — Do not ignore `error` return values.
2. **Never store tokens in localStorage** — Supabase manages tokens securely by default.
3. **Use `getUser()` to verify session, not `getSession()`** — `getUser()` validates the token.
4. **Redirect on auth failure** — Don't silently fail; guide users back to login.
5. **Test error paths** — Mock auth errors and verify handling.

## Common Mistakes to Avoid
- ❌ Ignoring `error` values from auth calls.
- ❌ Assuming `getSession()` always has a valid user.
- ❌ Storing sensitive data (tokens, passwords) in state.
- ❌ Not handling token refresh failures.
- ❌ Forgetting to unsubscribe from auth listeners (memory leaks).
