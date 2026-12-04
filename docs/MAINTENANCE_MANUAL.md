# WUnified Developer Maintenance Manual

Version 1.0.0 · Team Campus Core · Wichita State University Senior Design II

This manual is for the people who will maintain WUnified after the v1.0.0 release: how
the system is built, how its parts fit together, what the data looks like, which API
surface the app depends on, and how to change it safely. It complements, and links to,
the deeper topic notes in [`knowledge/`](../knowledge/README.md).

| Section | What it covers |
|---|---|
| [1. System overview](#1-system-overview) | Product scope and the runtime architecture |
| [2. Source layout](#2-source-layout) | Where code lives and the rules for each layer |
| [3. Component structure (OOP)](#3-component-structure-oop) | Repository classes, error types, DTOs, hooks |
| [4. Data model and ERD](#4-data-model-and-erd) | Tables, relationships, storage buckets |
| [5. API specification](#5-api-specification) | Repository API, database RPCs, realtime, HTTP endpoints |
| [6. Security model](#6-security-model) | Auth, WSU verification, row-level security |
| [7. Configuration](#7-configuration) | Environment variables |
| [8. Build, release and deployment](#8-build-release-and-deployment) | Local stack, release artifacts, production |
| [9. Operations](#9-operations) | Health probes, monitoring, common incidents |
| [10. Testing](#10-testing) | Test layers and how to run them |
| [11. Contributor guidelines](#11-contributor-guidelines) | Branches, commits, reviews, AI use |
| [12. Known limitations](#12-known-limitations) | What a maintainer should pick up next |

---

## 1. System overview

WUnified is a campus marketplace and social hub for Wichita State students: buy and sell
with other students, a community board, campus events with RSVPs, clubs, and chat
(direct, group, club, and marketplace conversations). Academic tooling (schedules,
finances, degree planning, myWSU) is deliberately out of scope.

It is one Expo / React Native code base that runs on iOS, Android, and the web, backed by
Supabase. There is no custom application server: the client talks to Supabase's managed
services, and PostgreSQL row-level security (RLS) plus a small set of `security definer`
SQL functions enforce every business rule that must not be bypassed.

```mermaid
flowchart LR
  subgraph Clients
    W[Web build<br/>static files]
    A[Android APK]
    I[iOS / Expo Go]
  end
  subgraph Hosting
    N[nginx container or static host<br/>/healthz /readyz]
  end
  subgraph Supabase
    G[GoTrue<br/>/auth/v1]
    R[PostgREST<br/>/rest/v1]
    S[Storage<br/>/storage/v1]
    RT[Realtime<br/>websocket]
    P[(PostgreSQL<br/>RLS + SQL functions)]
  end
  M[Sentry<br/>error monitoring]
  W --- N
  W & A & I -->|supabase-js over HTTPS| G & R & S & RT
  G & R & S & RT --> P
  W & A & I -.->|crash and error events| M
```

| Concern | Technology |
|---|---|
| Client | Expo SDK 58, React Native 0.88, React 19, TypeScript (strict) |
| Navigation | Expo Router (file-based routes under `app/`) |
| Auth | Supabase Auth (GoTrue), email + password, WSU email gate |
| API | PostgREST over the `public` schema, plus RPC functions |
| Database | PostgreSQL (15 in the local Docker stack, 17 on hosted Supabase) with RLS on every application table |
| Files | Supabase Storage, five image buckets |
| Live updates | Supabase Realtime on `chat_messages` |
| Local stack | Docker Compose: Postgres, GoTrue, PostgREST, storage-api, nginx gateway, Expo web |
| CI | GitHub Actions: quality, api-integration, e2e, secret-scan, migration-smoke |
| Release | GitHub Actions: Docker image (GHCR), web build zip, Android APK |

## 2. Source layout

| Path | Responsibility | Rules |
|---|---|---|
| `app/` | Expo Router routes and `_layout.tsx` navigators | Thin files that render a screen. No data logic. |
| `app/(auth)/` | Login and signup | Redirects to `(tabs)` when a session exists. |
| `app/(tabs)/` | Home, Marketplace (`index`), Community, Chat, Profile | Redirects to login when there is no session. |
| `app/conversation/` | Chat thread, new chat, marketplace chat | Stack screens above the tabs. |
| `src/features/<feature>/` | One product area: `screens/`, `components/`, `api.ts`, `hooks.ts`, `types.ts` | Features call `src/lib/db`; they never import the Supabase client. |
| `src/components/` | Shared presentational components | Props in, callbacks out. No fetching or navigation state. |
| `src/constants/` | Design tokens (`colors.ts`, `typography.ts`, `tabBar.ts`) | Screens never hard-code colors or fonts. |
| `src/lib/` | Infrastructure: `supabase.ts` (client), `env.ts` (config), `monitoring.ts` (Sentry), `db/` (data access) | The only place Supabase is touched. |
| `src/types/database.ts` | Types generated from the live schema | Regenerate after every migration. |
| `supabase/migrations/` | Ordered SQL migrations (the schema's source of truth) | Never edit an applied migration; add a new one. |
| `supabase/seed.sql` | Demo data: 20 students, 60 listings, clubs, events, chats | Local and demo use only. |
| `e2e/` | Playwright browser journeys | |
| `scripts/` | Test stack runners, DB apply script, local gateway config | |
| `deploy/` | Production nginx config used by the release image | |
| `knowledge/` | Topic notes for humans and AI agents | Update alongside code changes. |
| `ai/` | AI agent runbooks and the change log | |

The features are `auth`, `home`, `marketplace`, `community` (board and events), `clubs`,
`chat`, and `profile`. See [feature-module-structure.md](../knowledge/feature-module-structure.md).

## 3. Component structure (OOP)

The code is layered so each layer depends only on the one below it:

```
Route (app/)  →  Screen  →  Feature hook  →  Feature api  →  Repository (src/lib/db)  →  Supabase
```

### 3.1 Repository layer

Every table group has one **repository class** in `src/lib/db/`. Each follows the same
object-oriented pattern:

- **Encapsulation.** The class owns its queries, column selections, and row-to-DTO
  mapping. Callers get typed DTOs (`ListingDto`, `ClubDto`, …), never raw rows.
- **Dependency injection.** The constructor takes a `SupabaseClient` and defaults to the
  shared app client. Integration tests pass a client signed in as a specific test user.
- **Singleton export.** Each module exports one shared instance (`listingsRepository`,
  `chatRepository`, …) for the app to use.
- **Typed errors.** Each repository has an error class extending `Error` with a `code`
  union (`CONFIGURATION`, `UNAUTHENTICATED`, `VALIDATION`, `PERMISSION`, `DATABASE`,
  `NOT_FOUND`, …). PostgreSQL error codes are mapped in one private method per class
  (`42501` → `PERMISSION`, `23503`/`23514`/`22P02` → `VALIDATION`).
- **One boundary.** `src/lib/db/index.ts` is the barrel that features import from.

```mermaid
classDiagram
  class SupabaseClient
  class ListingsRepository {
    -client: SupabaseClient
    +listActive() ListingDto[]
    +getById(id) ListingDto
    +create(input) ListingDto
    +updateStatus(id, status) ListingDto
  }
  class EventsRepository {
    +listEvents() EventDto[]
    +createEvent(input) EventDto
    +listMyRsvps() MyEventRsvpDto[]
    +setMyRsvp(eventId, isGoing)
  }
  class BoardPostsRepository {
    +listPosts(page) BoardPage~BoardPostDto~
    +listComments(postId, page) BoardPage~BoardCommentDto~
    +createPost(input) BoardPostDto
    +createComment(input) BoardCommentDto
  }
  class ClubsRepository {
    +listClubs(options) ClubPage~ClubDto~
    +getClub(id) ClubDto
    +createClub(input) ClubDto
    +updateClub(id, input) ClubDto
    +deleteClub(id)
  }
  class ClubMembershipsRepository {
    +listMyMemberships()
    +listClubMembers(clubId, options)
    +requestToJoin(clubId)
    +approveRequest(id) / rejectRequest(id)
    +updateMemberRole(id, role) / updateMemberStatus(id, status)
    +removeMembership(id) / leaveClub(clubId)
  }
  class ChatRepository {
    +listMyChats(options) ChatConversationDto[]
    +listMessages(chatId, options) ChatMessagePage
    +subscribeToMessages(options) unsubscribe
    +createDirectChat / createGroupChat / createClubChat / createMarketplaceChat
    +sendMessage(input) ChatMessageDto
    +inviteMember / removeMember / leaveChat / setMemberRole / markRead
  }
  class StorageRepository {
    +uploadAvatar / uploadListingImages / uploadPostImages / uploadClubImage / uploadChatMedia
    +getPublicUrl / resolvePublicUrl / createChatMediaUrl / remove
  }
  class RepositoryError {
    <<Error>>
    +code: ErrorCode
  }
  SupabaseClient <-- ListingsRepository
  SupabaseClient <-- EventsRepository
  SupabaseClient <-- BoardPostsRepository
  SupabaseClient <-- ClubsRepository
  SupabaseClient <-- ClubMembershipsRepository
  SupabaseClient <-- ChatRepository
  SupabaseClient <-- StorageRepository
  ListingsRepository ..> RepositoryError : throws
  ChatRepository ..> RepositoryError : throws
```

`RepositoryError` stands for the per-repository classes (`ListingsRepositoryError`,
`ChatRepositoryError`, `ClubsRepositoryError`, `EventsRepositoryError`,
`BoardPostsRepositoryError`, `StorageRepositoryError`). Profiles use plain functions
(`fetchCurrentUserProfile`, `fetchProfileByUserId`, `updateCurrentUserProfile`) because
there is a single row per user. `chatInbox.ts` assembles each chat's last message,
unread count, and listing summary.

### 3.2 Feature layer

| File | Role |
|---|---|
| `api.ts` | Translates repository DTOs into feature types and wraps repository errors with operation-specific messages. The only file in a feature that imports `src/lib/db`. |
| `hooks.ts` | React hooks that own a screen's async lifecycle: loading, error, refresh, retry, and ignoring stale responses after unmount. Hooks follow the Rules of Hooks. |
| `types.ts` | Feature-facing types and constant unions (for example `MARKETPLACE_CATEGORIES`). |
| `screens/` | Screen components: composition and screen-level state only. |
| `components/` | Components used only by this feature. |

Pure logic sits in its own module so it can be unit tested without React: for example
`marketplace/ranking.ts`, `marketplace/search.ts`, `marketplace/priceSuggestion.ts`,
`community/eventFilters.ts`, and `auth/wsuEmail.ts`.

### 3.3 Session and app shell

`src/features/auth/SessionProvider.tsx` is the one place the Supabase session is loaded
and subscribed to; it exposes `{ session, isLoading, error }` through `useSession`.
`app/_layout.tsx` mounts the providers, loads fonts, shows a setup screen when Supabase
env vars are missing, and gates the route stack on the session.

## 4. Data model and ERD

The schema is defined by the 21 files in `supabase/migrations/`, applied in filename
order. Every table has `created_at`, and most have `updated_at` maintained by the
`set_updated_at()` trigger.

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "user_id"
  PROFILES ||--|| PUBLIC_PROFILES : "projection"
  PROFILES ||--o{ MARKET_LISTINGS : "sells"
  PROFILES ||--o{ CLUBS : "creates"
  PROFILES ||--o{ CLUB_MEMBERSHIPS : "has"
  CLUBS ||--o{ CLUB_MEMBERSHIPS : "has"
  PROFILES ||--o{ EVENTS : "creates"
  CLUBS |o--o{ EVENTS : "hosts"
  EVENTS ||--o{ EVENT_RSVPS : "has"
  PROFILES ||--o{ EVENT_RSVPS : "makes"
  PROFILES ||--o{ BOARD_POSTS : "writes"
  BOARD_POSTS ||--o{ BOARD_COMMENTS : "has"
  PROFILES ||--o{ BOARD_COMMENTS : "writes"
  PROFILES ||--o{ CHATS : "creates"
  CLUBS |o--o{ CHATS : "club chat"
  MARKET_LISTINGS |o--o{ CHATS : "marketplace chat"
  CHATS ||--o{ CHAT_MEMBERS : "has"
  PROFILES ||--o{ CHAT_MEMBERS : "joins"
  CHATS ||--o{ CHAT_MESSAGES : "contains"
  PROFILES ||--o{ CHAT_MESSAGES : "sends"
  CHAT_MESSAGES |o--o{ CHAT_MEMBERS : "last read"

  AUTH_USERS {
    uuid id PK
    text email
    timestamptz email_confirmed_at
  }
  PROFILES {
    uuid user_id PK, FK
    text username UK
    text display_name
    text avatar
    boolean wsu_verified
  }
  PUBLIC_PROFILES {
    uuid user_id PK, FK
    text username UK
    text display_name
    text avatar
    boolean wsu_verified
  }
  WSU_SIGNUP_ALLOWLIST {
    text entry PK
    text note
  }
  MARKET_LISTINGS {
    uuid id PK
    uuid seller_id FK
    text title
    text description
    text category "general|textbooks|housing|services|tickets"
    numeric price ">= 0"
    text condition
    text status "active|sold|reserved|archived"
    jsonb images "max 5"
  }
  CLUBS {
    uuid id PK
    text name
    text description
    uuid created_by FK
    text logo
    text banner
  }
  CLUB_MEMBERSHIPS {
    uuid id PK
    uuid club_id FK
    uuid user_id FK
    text role "owner|admin|member"
    text status "pending|active|suspended"
  }
  EVENTS {
    uuid id PK
    uuid created_by FK
    uuid club_id FK "nullable"
    text title
    text description
    text location
    timestamptz start_time
    timestamptz end_time
  }
  EVENT_RSVPS {
    uuid id PK
    uuid event_id FK
    uuid user_id FK
    text status "going|maybe|cancelled"
  }
  BOARD_POSTS {
    uuid id PK
    uuid author_id FK
    text title
    text body
    jsonb images "max 5"
  }
  BOARD_COMMENTS {
    uuid id PK
    uuid post_id FK
    uuid author_id FK
    text body
  }
  CHATS {
    uuid id PK
    varchar type "direct|group|club|marketplace"
    varchar title
    text avatar
    uuid created_by FK
    uuid club_id FK "club chats"
    uuid listing_id FK "marketplace chats"
    uuid marketplace_buyer_id FK
    uuid direct_user_low FK "direct chats"
    uuid direct_user_high FK
  }
  CHAT_MEMBERS {
    uuid id PK
    uuid chat_id FK
    uuid user_id FK
    varchar role "owner|member"
    uuid last_read_message_id FK
  }
  CHAT_MESSAGES {
    uuid id PK
    uuid chat_id FK
    uuid sender_id FK
    text content
    jsonb media "max 10"
    boolean is_deleted
  }
```

Notes on the model:

- **`profiles` vs `public_profiles`.** `profiles` is private to its owner.
  `public_profiles` is a trigger-maintained projection (`sync_public_profile`) holding
  only what other students may see, so joins to "the seller" or "the author" never expose
  private columns.
- **Chat shape is enforced by a check constraint.** Each `type` requires exactly its own
  foreign keys: a direct chat stores its two members as `direct_user_low < direct_user_high`
  (so a pair has one conversation), a marketplace chat stores the listing and the buyer.
- **Read cursors cannot cross chats.** `chat_members.last_read_message_id` references
  `chat_messages(chat_id, id)` as a composite key.
- **Messages are soft-deleted** (`is_deleted`); a trigger rejects any other update.
- **Images are paths, not URLs.** `images`, `media`, `avatar`, `logo`, and `banner` store
  bucket-relative paths, validated by SQL to sit under the uploader's own folder.

### Storage buckets

| Bucket | Public | Path layout | Used for |
|---|---|---|---|
| `avatars` | yes | `<user_id>/…` | Profile pictures |
| `listing-images` | yes | `<user_id>/<listing_id>/…` | Marketplace photos (max 5) |
| `post-images` | yes | `<user_id>/<post_id>/…` | Board post photos (max 5) |
| `club-images` | yes | `<club_id>/…` | Club logo and banner |
| `chat-media` | **no** | `<chat_id>/<user_id>/…` | Chat attachments (signed URLs, members only) |

All buckets accept JPEG, PNG, and WebP up to 5 MB.

## 5. API specification

WUnified has no hand-written REST server. The API surface has three parts: the
**repository API** the app codes against, the **database RPC functions** that carry
multi-step or privileged operations, and the **Supabase HTTP endpoints** underneath.

### 5.1 Repository API (`src/lib/db`)

All methods are `async` unless noted, run as the signed-in user, and throw the
repository's typed error on failure. RLS decides what each user can read or change.

**ListingsRepository** (`listings.ts`, table `market_listings`)

| Method | Input | Returns | Notes |
|---|---|---|---|
| `listActive()` | | `ListingDto[]` | Active listings with seller's public profile, newest first |
| `getById(listingId)` | `string` | `ListingDto \| null` | |
| `create(input)` | `CreateListingInput { id?, title, description, category, price, condition?, images? }` | `ListingDto` | Client may supply `id` so images upload before the row exists |
| `updateStatus(listingId, status)` | `'active' \| 'sold' \| 'reserved' \| 'archived'` | `ListingDto` | Seller only |
| `listMine()` | | `ListingDto[]` | The caller's active, reserved, and sold listings, newest first (My listings) |

**EventsRepository** (`events.ts`, tables `events`, `event_rsvps`)

| Method | Input | Returns |
|---|---|---|
| `listEvents()` | | `EventDto[]` |
| `createEvent(input)` | `CreateEventInput { title, description, location, startTime, endTime }` | `EventDto` |
| `listMyRsvps()` | | `MyEventRsvpDto[]` |
| `setMyRsvp(eventId, isGoing)` | `string, boolean` | `void` |
| `updateEvent(eventId, input)` | `string, CreateEventInput` | `EventDto` (organizer only; `NOT_FOUND` otherwise) |
| `deleteEvent(eventId)` | `string` | `void` (organizer only; RSVPs cascade) |

**BoardPostsRepository** (`board_posts.ts`, tables `board_posts`, `board_comments`)

| Method | Input | Returns |
|---|---|---|
| `listPosts(options?)` | `{ page?, pageSize? }` | `BoardPage<BoardPostDto>` |
| `listComments(postId, options?)` | | `BoardPage<BoardCommentDto>` |
| `createPost(input)` | `{ title, body, images? }` | `BoardPostDto` |
| `createComment(input)` | `{ post_id, body }` | `BoardCommentDto` |
| `deletePost(postId)` | `string` | `void` (author only; comments cascade) |
| `deleteComment(commentId)` | `string` | `void` (author only) |

**ClubsRepository** (`clubs.ts`, table `clubs`)

| Method | Input | Returns |
|---|---|---|
| `listClubs(options?)` | `{ scope?: 'all' \| 'member' \| 'managed', page?, pageSize? }` | `ClubPage<ClubDto>` |
| `getClub(clubId)` | | `ClubDto` |
| `createClub(input)` | `{ name, description? }` | `ClubDto` (creator becomes owner by trigger) |
| `updateClub(clubId, input)` | `{ name?, description?, logo?, banner? }` | `ClubDto` |
| `deleteClub(clubId)` | | `void` |

**ClubMembershipsRepository** (`club_memberships.ts`, table `club_memberships`)

| Method | Backed by |
|---|---|
| `listMyMemberships()` | select |
| `listClubMembers(clubId, options?)` | select |
| `requestToJoin(clubId)` | insert (`pending`) |
| `approveRequest(membershipId)` / `rejectRequest(membershipId)` | RPC `approve_club_join_request` / `reject_club_join_request` |
| `updateMemberRole(membershipId, role)` | RPC `set_club_member_role` |
| `updateMemberStatus(membershipId, status)` | RPC `set_club_member_status` |
| `removeMembership(membershipId)` | RPC `remove_club_membership` |
| `leaveClub(clubId)` | RPC `leave_club` |

**ChatRepository** (`chat.ts`, tables `chats`, `chat_members`, `chat_messages`)

| Method | Backed by |
|---|---|
| `searchUsersByUsername(query)` | select on `public_profiles` |
| `listMyChats({ type? })` | select, capped at 100, plus `chatInbox` extras |
| `listMessages(chatId, { cursor?, pageSize? })` | keyset pagination on `(created_at, id)` |
| `subscribeToMessages(options)` → unsubscribe fn | Realtime `postgres_changes` on `chat_messages` (sync) |
| `createDirectChat({ otherUserId })` | RPC `get_or_create_direct_chat` |
| `createGroupChat({ title?, avatar?, initialMemberIds? })` | RPC `create_group_chat` |
| `createClubChat({ clubId, title?, avatar? })` | RPC `create_club_chat` |
| `createMarketplaceChat({ listingId })` | RPC `get_or_create_marketplace_chat` |
| `sendMessage({ chatId, content?, media? })` | insert |
| `inviteMember(chatId, userId)` | RPC `invite_chat_member` |
| `removeMember(chatId, userId)` | RPC `remove_chat_member` |
| `leaveChat(chatId)` | RPC `leave_chat` |
| `setMemberRole(chatId, userId, role)` | RPC `set_chat_member_role` |
| `markRead(chatId, messageId)` | update own `chat_members` row |

**StorageRepository** (`storage.ts`)

| Method | Bucket |
|---|---|
| `uploadAvatar(source)` | `avatars` |
| `uploadListingImages(listingId, sources, onProgress?)` | `listing-images` |
| `uploadPostImages(postId, sources, onProgress?)` | `post-images` |
| `uploadClubImage(clubId, source)` | `club-images` |
| `uploadChatMedia(chatId, sources)` | `chat-media` |
| `getPublicUrl` / `resolvePublicUrl` / `resolvePublicUrls` (sync) | public buckets |
| `createChatMediaUrl(path)` | signed URL for `chat-media` |
| `remove(bucket, paths)` | any |

**Profiles** (`profiles.ts`): `fetchCurrentUserProfile()`, `fetchProfileByUserId(userId)`,
`updateCurrentUserProfile(patch)`.

### 5.2 Database RPC functions

Called through `POST /rest/v1/rpc/<name>`. All are `security definer`, check
`auth.uid()` themselves, and raise a PostgreSQL error (mapped to a repository error)
when the caller is not allowed.

| Function | Arguments | Effect |
|---|---|---|
| `get_or_create_direct_chat` | `other_user_id uuid` | Returns the pair's direct chat, creating it once |
| `create_group_chat` | `chat_title, chat_avatar, initial_member_ids uuid[]` | Creates a group chat with the caller as owner |
| `create_club_chat` | `target_club_id, chat_title, chat_avatar` | Club managers only; members join by membership |
| `get_or_create_marketplace_chat` | `target_listing_id uuid` | Buyer ↔ seller chat for one listing |
| `invite_chat_member` | `target_chat_id, target_user_id` | Group chat owners only |
| `remove_chat_member` | `target_chat_id, target_user_id` | Owners only; keeps at least one owner |
| `leave_chat` | `target_chat_id` | Hands ownership to a successor when needed |
| `set_chat_member_role` | `target_chat_id, target_user_id, new_role` | Owners only |
| `approve_club_join_request` | `target_membership_id` | Club managers only |
| `reject_club_join_request` | `target_membership_id` | Club managers only |
| `set_club_member_role` | `target_membership_id, new_role` | Role hierarchy enforced |
| `set_club_member_status` | `target_membership_id, new_status` | `active` / `suspended` |
| `remove_club_membership` | `target_membership_id` | Refused if it would leave no owner |
| `leave_club` | `target_club_id` | Same owner-succession rule |
| `delete_my_account` | | Deletes the caller (`auth.uid()`) and everything they own; clears blocking chats and leaves clubs first |

Account functions outside a repository class: `deleteCurrentAccount()` (`account.ts`,
calls `delete_my_account` and returns the caller's storage paths for cleanup) and
`exportCurrentUserData()` (`accountExport.ts`, the caller's own rows as a versioned JSON
export).

Helper predicates used by RLS policies (not called by the app): `is_wsu_verified`,
`is_active_club_member`, `is_active_club_manager`, `is_active_club_owner`,
`chat_can_access`, `chat_is_owner`, `chat_media_paths_valid`, `email_may_join`.

### 5.3 HTTP endpoints

The app reaches these through `supabase-js`; they are listed for debugging with curl or
Postman. Hosted base URL: `https://<project>.supabase.co`; local: `http://localhost:54321`.
Every request carries `apikey: <anon key>` and, when signed in,
`Authorization: Bearer <user access token>`.

| Endpoint | Purpose |
|---|---|
| `POST /auth/v1/signup`, `POST /auth/v1/token?grant_type=password` | Sign up, sign in |
| `GET /auth/v1/health` | Auth service health (used by `/readyz`) |
| `GET/POST/PATCH/DELETE /rest/v1/<table>` | Table access through PostgREST, filtered by RLS |
| `POST /rest/v1/rpc/<function>` | RPC functions above |
| `POST /storage/v1/object/<bucket>/<path>` | Upload; `GET /storage/v1/object/public/<bucket>/<path>` to read public files |
| `wss://<project>.supabase.co/realtime/v1/websocket` | Realtime chat messages |

Release image endpoints (see [9. Operations](#9-operations)): `GET /healthz`,
`GET /readyz`, `GET /version.json`.

## 6. Security model

- **Only the anon key ships in the client.** The service role key bypasses RLS and must
  never appear in client code, bundles, logs, or committed env files. CI runs TruffleHog
  on every PR.
- **RLS on every table.** All 13 application tables have row-level security enabled and
  explicit policies (about 50 table policies plus 19 storage policies). New tables must
  ship with policies in the same migration. See [rls-patterns.md](../knowledge/rls-patterns.md).
- **WSU verification gate.** Signup is limited to WSU email addresses (or entries in
  `wsu_signup_allowlist`). `profiles.wsu_verified` is set by trigger from
  `email_confirmed_at`, and clients cannot change it. Creating listings, posts, events,
  clubs, and chats requires a verified account. This relies on **email confirmation
  being on** in production.
- **Privileged operations are SQL functions.** Multi-row rules (ownership transfer, chat
  membership, role hierarchy) live in `security definer` functions that check the caller,
  so the client cannot skip a step.
- **Storage paths are owner-scoped.** Upload policies require the first folder to be the
  uploader's id (or a club they manage, or a chat they belong to).

## 7. Configuration

| Variable | Where | Purpose |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | App build | Supabase project URL. Baked into the bundle at build time. |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | App build | Public anon key. Baked in. |
| `EXPO_PUBLIC_SENTRY_DSN` | App build | Optional. Error reporting is off when unset. |
| `EXPO_PUBLIC_APP_ENV` | App build | `local`, `production`; tags Sentry events and `/version.json`. |
| `EXPO_PUBLIC_APP_VERSION` | App build | Release tag; set by the release workflow. |
| `SUPABASE_HEALTH_URL` | Release container | Backend health URL for `/readyz`, e.g. `https://<project>.supabase.co/auth/v1/health` |
| `SUPABASE_ANON_KEY` | Release container | Sent as `apikey` on the readiness check |
| `POSTGRES_*`, `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`, `GOTRUE_*` | Local compose only | See `.env.example`; local defaults only |

GitHub repository **variables** read by the release workflows: `EXPO_PUBLIC_SUPABASE_URL`,
`EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SENTRY_DSN`.

## 8. Build, release and deployment

### 8.1 Local development

```bash
cp .env.example .env
docker compose up                         # full stack + hot-reload web on :8081
docker compose --profile prod up --build app   # the release image on :8080
```

Expo Go or a simulator: `npm install`, then `npm start`. See
[knowledge/local-dev.md](../knowledge/local-dev.md) and
[knowledge/guides/quickstart.md](../knowledge/guides/quickstart.md).

### 8.2 Release artifacts

Pushing a `v*` tag runs two workflows:

| Workflow | Produces |
|---|---|
| [`release.yml`](../.github/workflows/release.yml) | `ghcr.io/wunified/wunified:<tag>` Docker image; `wunified-image-<tag>.tar.gz` (the image, for `docker load`); `wunified-web-<tag>.zip` (static web build). Smoke-tests `/healthz`, `/` and a deep link before publishing. |
| [`android-apk.yml`](../.github/workflows/android-apk.yml) | `wunified-<tag>.apk`, built with `expo prebuild` + Gradle, debug-signed for sideloading |

Both attach their files to the GitHub release for the tag. They need the repository
variables in section 7, pointing at the hosted Supabase project.

### 8.3 Production deployment

Step-by-step instructions are in [DEPLOYMENT.md](DEPLOYMENT.md). In short:

1. **Backend:** a hosted Supabase project; apply `supabase/migrations` with
   `supabase db push`; turn email confirmation on; set the site URL to the production
   domain.
2. **Web:** the static web build on any static host with SPA fallback
   (`public/_redirects` for Netlify; Cloudflare Pages falls back to `index.html` on its own), or the release container
   on any container host.
3. **Domain and TLS:** point the custom domain at the host; the host issues the
   certificate.
4. **Monitoring:** Sentry DSN in the build (check with `/?sentry-test`), plus an uptime
   monitor on `/healthz` and `/readyz`, which both hosts serve.

## 9. Operations

### Health probes

The live site (Cloudflare Pages Functions in `functions/`) and the release container
(nginx) answer the same probe paths.

| Path | Kind | Healthy when |
|---|---|---|
| `/healthz` | Liveness | nginx is serving. No dependencies. Used by the Docker `HEALTHCHECK`. |
| `/readyz` | Readiness | The backend's `/auth/v1/health` answers 200 within 3 s. A 502/504 means the app would load but sign-in and data would fail. |
| `/version.json` | Info | Returns the release tag and environment baked into the build. |

On Cloudflare Pages, `/healthz` is answered by `functions/healthz.ts` and `/readyz` by
`functions/readyz.ts`, which calls Supabase Auth's health endpoint with the anon key and
returns 503 if it fails or takes over 3 s.

Kubernetes-style example:

```yaml
livenessProbe:  { httpGet: { path: /healthz, port: 8080 }, periodSeconds: 15 }
readinessProbe: { httpGet: { path: /readyz,  port: 8080 }, periodSeconds: 15 }
```

### Monitoring

- **Errors:** `src/lib/monitoring.ts` starts Sentry from `app/_layout.tsx` when
  `EXPO_PUBLIC_SENTRY_DSN` is set. Sentry receives unhandled JS errors, and a root error
  boundary reports React render crashes and shows a "Something went wrong / Try again"
  screen instead of a blank page. Events are tagged with the environment and the release
  (`wunified@<tag>`). Call `reportError(error, context)` for a caught error worth
  investigating. No personal data, tracing, or session replay is sent.
- **Availability:** an external uptime monitor polls the production URL (and `/readyz`
  when running the container).
- **Backend:** the Supabase dashboard shows API, auth, and database logs and usage.

### Common incidents

| Symptom | Likely cause | Fix |
|---|---|---|
| App shows "Supabase setup needed" | Build made without `EXPO_PUBLIC_SUPABASE_*` | Rebuild with the variables set |
| `/readyz` returns 502 | Wrong `SUPABASE_HEALTH_URL`, or the project is paused | Check the URL; resume the project in the Supabase dashboard (free projects pause after a week idle) |
| Deep links return 404 on the static host | SPA fallback missing | Make sure `_redirects` (or the host's rewrite rule) is deployed |
| New users can't create anything | Account not WSU-verified (email not confirmed) | Confirm the email; check SMTP and rate limits in Supabase Auth settings |
| Signup confirmation emails don't arrive | Supabase's built-in mailer is rate-limited | Configure a custom SMTP provider for real traffic |
| Permission errors after a schema change | Missing or wrong RLS policy | Add the policy in a new migration and an integration test for it |

## 10. Testing

| Layer | Command | Runs against |
|---|---|---|
| Unit | `npm test` | Functions, hooks, components with mocks |
| API integration | `npm run test:integration` | Real local stack: auth, RLS, SQL functions |
| End-to-end | `npm run test:e2e` | Exported web app in Chromium against the real stack |
| Integration coverage guard | `npm run test:check` | Every `src/lib/db` module has an integration suite |
| Static checks | `npm run typecheck && npm run lint && npm run format:check` | |

The latest results are compiled in [VALIDATION_REPORT.md](VALIDATION_REPORT.md). Strategy
and how to write each kind of test: [testing-strategy.md](../knowledge/testing-strategy.md).

## 11. Contributor guidelines

The full workflow is in [CONTRIBUTING.md](../CONTRIBUTING.md) and the coding rules in
[AGENTS.md](../AGENTS.md). The essentials:

- **Branches:** `<initials>/<type>/<short-description>` off `main`, e.g.
  `rr/fix/tab-accessibility-labels`. Delete the branch after merge.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:` …),
  enforced by commitlint through a Husky hook.
- **Pull requests:** use the PR template; link the issue (`Closes #n`); all CI checks
  green and one human approval before merge. Every bug or test failure is tracked as a
  GitHub issue and fixed by a PR linked to it.
- **Code standards:** TypeScript strict with no `any`; React hook rules; ESLint +
  Prettier; comments explain *why*, not *what*; no hard-coded colors (use tokens).
- **Database changes:** a new migration file (never edit an applied one), RLS policies in
  the same migration, regenerate `src/types/database.ts`, add an integration test.
- **AI-assisted changes:** a human reviews every AI-written diff; log AI use in
  [`ai/AI_LOG.md`](../ai/AI_LOG.md) in the same PR (the per-change log the PR template
  checks). [AI_USAGE_LOG.md](../AI_USAGE_LOG.md) is the semester summary compiled from it
  and from git history at release time. Agent runbooks are in [`ai/skills/`](../ai/skills/).
- **Docs:** update the matching `knowledge/` note in the same PR.

## 12. Known limitations

- Home "notifications" are derived from data that already exists (unread chats and events
  you're going to this week); there is no notifications table or push notifications.
- Saved listings (the heart) live only in the Marketplace screen's state and reset when
  the app reloads; there is no saved-listings table yet.
- Clubs (join requests, roles, member management) are complete in the database,
  repositories, and feature hooks, with tests, but have no screens yet. (Listing status
  changes have one: My listings.)
- The marketplace screen loads the whole active catalog into one scroll view; it needs
  pagination or a virtualized list as the catalog grows.
- Chat inbox extras cost two queries per chat (capped at 100 chats); move them into a
  SQL view or RPC if lists grow.
- No content reporting or blocking, or password reset flow yet. Account deletion removes
  the user's own uploads but can leave orphaned files: logos and banners of clubs deleted
  with their sole owner, and other members' photos in chats the deletion removes.
- The data export opens the phone's share sheet with the JSON as text; a very large
  export can exceed Android's share size limit. Writing a file with `expo-file-system`
  and `expo-sharing` would remove that limit.
- The Android APK is debug-signed for sideloading; a Play Store release needs a real
  upload key and an EAS or Gradle signing config.
