# AI Change Log

A running record of **major** changes made with AI assistance in this repo. It exists so
the team can answer "when did this land, and what prompt produced it?" without spelunking
through diffs.

## When an entry is added

During an AI session, before a major code change — a new feature, a new pattern, an
architecture change, a DB / RLS / auth change, a new dependency, or an edit spanning
roughly three or more files — the AI asks:

> "Would you like to add this prompt to the AI log?"

If the user says yes, the AI appends an entry here. Typo fixes, comment-only edits,
single-line tweaks, and doc-only changes are not logged.

## Entry format

- Newest entry first (add new entries directly under this heading).
- Keep it to three parts: the prompt, the files touched with line ranges, and a
  one-line summary. No diffs, no essays.
- File links are relative to this `ai/` folder (`../src/...`) and use GitHub line
  anchors (`#L10-L42`). Line ranges are approximate — they point a reader at the change,
  they are not a spec.

```markdown
## YYYY-MM-DD — Short title

**Prompt:** <the user's request, verbatim or lightly trimmed>

**Files changed:**
- [path/from/repo/root.ts](../path/from/repo/root.ts#L10-L42) — L10–42: what changed here
- [another/file.tsx](../another/file.tsx#L5-L9) — L5–9: what changed here

**Summary:** One or two lines on what changed and why.
```

---

## 2026-12-03 — Club discovery and management

**Prompt:** "Implement club browsing, creation, and management using the existing club APIs
and hooks. Do not add a bottom navigation tab. On Home, add Discover clubs immediately
below Notifications and make Your clubs rows open the relevant club. Create stack screens
for browsing, profiles, creation, and management; respect membership states and
permissions, confirm destructive actions, and do not modify the backend or add dependencies."

**Files changed:**
- [app/clubs/_layout.tsx](../app/clubs/_layout.tsx#L1-L9), [index.tsx](../app/clubs/index.tsx#L1-L3), [create.tsx](../app/clubs/create.tsx#L1-L3), [[clubId].tsx](../app/clubs/%5BclubId%5D.tsx#L1-L3) — authenticated club stack routes
- [ClubScreen.tsx](../src/features/clubs/screens/ClubScreen.tsx#L1-L220), [ClubsScreen.tsx](../src/features/clubs/screens/ClubsScreen.tsx#L1-L85), [CreateClubScreen.tsx](../src/features/clubs/screens/CreateClubScreen.tsx#L1-L30) — directory, creation, profile, and management flows
- [ClubControls.tsx](../src/features/clubs/components/ClubControls.tsx#L1-L80), [ClubForm.tsx](../src/features/clubs/components/ClubForm.tsx#L1-L65), [ClubMembers.tsx](../src/features/clubs/components/ClubMembers.tsx#L1-L160), [clubStyles.ts](../src/features/clubs/components/clubStyles.ts#L1-L50) — reusable club presentation and membership controls
- [DiscoverClubs.tsx](../src/features/home/components/DiscoverClubs.tsx#L1-L65), [HomeDashboardSections.tsx](../src/features/home/components/HomeDashboardSections.tsx#L1-L150), [dashboard.ts](../src/features/home/dashboard.ts#L1-L180), [HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L1-L200) — discovery and club navigation with refresh on return
- Tests: [ClubForm.test.tsx](../src/features/clubs/components/ClubForm.test.tsx), [ClubMembers.test.tsx](../src/features/clubs/components/ClubMembers.test.tsx), [ClubScreen.test.tsx](../src/features/clubs/screens/ClubScreen.test.tsx), [ClubsScreen.test.tsx](../src/features/clubs/screens/ClubsScreen.test.tsx), [CreateClubScreen.test.tsx](../src/features/clubs/screens/CreateClubScreen.test.tsx), [DiscoverClubs.test.tsx](../src/features/home/components/DiscoverClubs.test.tsx), [HomeScreen.test.tsx](../src/features/home/screens/HomeScreen.test.tsx); docs: [clubs.md](../knowledge/clubs.md), [home-dashboard.md](../knowledge/home-dashboard.md).

**Summary:** Exposes existing club APIs through Home discovery and authenticated,
permission-aware club screens without backend changes.

---
## 2026-12-03 — Listing and post screens instead of popups (UI review #13, #14)

**Prompt:** "instead of the popup for each listing, i want the app to take the user to a new screen, like how facebook does it" / "i also want screens for posts and events…" → "lets finish what we were working on from earlier"

**Files changed:**
- [../src/features/marketplace/screens/ListingDetailScreen.tsx](../src/features/marketplace/screens/ListingDetailScreen.tsx), [listingDetail.hooks.ts](../src/features/marketplace/listingDetail.hooks.ts), [../app/listings/[listingId].tsx](<../app/listings/[listingId].tsx>) — full listing screen; Marketplace grid, Saved dropdown and chat listing cards open it; the popup is removed
- [../src/features/home/screens/PostDetailScreen.tsx](../src/features/home/screens/PostDetailScreen.tsx), [post.hooks.ts](../src/features/home/post.hooks.ts), [../app/posts/[postId].tsx](<../app/posts/[postId].tsx>) — post screen with comments open; `getPost` in [../src/lib/db/board_posts.ts](../src/lib/db/board_posts.ts)
- [../src/components/ScreenHeader.tsx](../src/components/ScreenHeader.tsx) — shared Back header
- Tests for each; docs: [../knowledge/home-dashboard.md](../knowledge/home-dashboard.md)

**Summary:** Tapping a listing or a post now opens its own screen with Back, instead of a sheet over the list.

## 2026-12-03 — Personal data export (ETH-05)

**Prompt:** "now start on next thing" (next unbuilt Senior Design I Must after account deletion)

**Files changed:**
- [../src/lib/db/accountExport.ts](../src/lib/db/accountExport.ts) — `exportCurrentUserData()`: the caller's own rows from nine tables, explicit columns
- [../src/lib/db/accountExport.int.test.ts](../src/lib/db/accountExport.int.test.ts) — export matches the student's rows (archived listing included) and excludes other users' replies
- [../src/features/profile/dataExport.ts](../src/features/profile/dataExport.ts) — file name, JSON formatting, web download vs. phone share sheet
- [../src/features/profile/screens/DataExportButton.tsx](../src/features/profile/screens/DataExportButton.tsx) — button with loading and error states; added to [ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx)
- [../src/lib/db/index.ts](../src/lib/db/index.ts) — barrel export
- Unit tests: [dataExport.test.ts](../src/features/profile/dataExport.test.ts), [DataExportButton.test.tsx](../src/features/profile/screens/DataExportButton.test.tsx); docs: [../knowledge/auth-session-management.md](../knowledge/auth-session-management.md)

**Summary:** Students can download a JSON copy of their personal data from Profile, with no
new dependency (browser download on web, system share sheet on phones).

---

---

## 2026-12-02 — My listings screen (FUNC-14)

**Prompt:** "We need to start working on getting this app finished… we have to turn it in tomorrow at midnight." Chose the core feature gaps, starting with the My Listings screen so sellers can mark items sold or remove them.

**Files changed:**
- [src/lib/db/listings.ts](../src/lib/db/listings.ts#L164-L207) — L164–207: `listMine()` loads the seller's own non-archived listings
- [src/lib/db/listings.int.test.ts](../src/lib/db/listings.int.test.ts#L101-L135) — L101–135: integration tests for ownership, ordering, archived exclusion, signed-out
- [src/features/marketplace/api.ts](../src/features/marketplace/api.ts#L51-L60) — L51–60: `loadMyListings()`
- [src/features/marketplace/myListings.hooks.ts](../src/features/marketplace/myListings.hooks.ts#L1-L74) — L1–74: `useMyListings` (load, retry, sold/remove applied in place)
- [src/features/marketplace/screens/MyListingsScreen.tsx](../src/features/marketplace/screens/MyListingsScreen.tsx#L1-L110) — L1–110: screen with confirm-before-remove, error, and empty states
- [src/features/marketplace/components/MyListingRow.tsx](../src/features/marketplace/components/MyListingRow.tsx#L1-L154) — L1–154: listing row with status badge and actions
- [app/listings/_layout.tsx](../app/listings/_layout.tsx#L1-L14), [app/listings/mine.tsx](../app/listings/mine.tsx#L1-L3) — signed-in guard and route
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L188-L191) — L188–191: basket placeholder now opens My listings

**Summary:** Sellers can now close out listings from the app, using the status API that previously had no UI. Covered by screen, API, and integration tests.

---

---

## 2026-12-03 — Nightly database backup and restore drill (INTEG-09)

**Prompt:** "start next" (the nightly backup job, next unbuilt Senior Design I item)

**Files changed:**
- [../.github/workflows/db-backup.yml](../.github/workflows/db-backup.yml) — nightly cron + manual run: dump, encrypt with gpg, 30-day artifact; skips until `SUPABASE_DB_URL` is set
- [../scripts/db/backup.sh](../scripts/db/backup.sh) — data-only dump of `public` plus `auth.users`/`auth.identities`
- [../scripts/db/restore.sh](../scripts/db/restore.sh) — one-transaction restore into a migrated database
- [../scripts/db/drill.js](../scripts/db/drill.js) and [../package.json](../package.json) — `npm run db:drill` restores into a throwaway stack and compares row counts
- [../knowledge/backups.md](../knowledge/backups.md), [../knowledge/README.md](../knowledge/README.md) — setup, restore steps, drill results

**Summary:** The free plan has no managed backups, so a GitHub Actions job keeps encrypted
nightly dumps for 30 days. The restore drill passed (15 tables, all counts matched).

## 2026-11-05 — Playwright journeys on every PR

**Prompt:** "Add a Playwright suite covering the critical journeys, running on every PR, as the honeycomb's top layer. Keep changed files to a minimum."

**Files changed:**
- [../e2e/journeys.e2e.ts](../e2e/journeys.e2e.ts) and [../playwright.config.ts](../playwright.config.ts) — eighteen journeys across every user-facing area, in Chromium; adds `@playwright/test` because only a browser exercises routing, redirects, and the web build.
- [../scripts/test/stack.js](../scripts/test/stack.js), [run-e2e.js](../scripts/test/run-e2e.js), [serve-web.js](../scripts/test/serve-web.js), [run-integration.js](../scripts/test/run-integration.js) — the throwaway stack is now shared by both runners.
- [../.github/workflows/ci.yml](../.github/workflows/ci.yml) — new `e2e` job.
- [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md), [../ai/skills/test-agent.md](../ai/skills/test-agent.md), [../README.md](../README.md), [../CONTRIBUTING.md](../CONTRIBUTING.md) — how to run and write these.

**Summary:** End-to-end tests now prove UI-to-backend wiring on every PR, so the separate flow-test layer that was tried is not needed.

---

## 2026-12-03 — UI fixes: real data instead of placeholders (review issues #1–#3)

**Prompt:** "lets start, walk me through this to make this process easy for me" → fix everything from the UI review "in the least amount of PRs needed"; Home should use "Real data" (this PR is the "feels fake" group)

**Files changed:**
- [../src/features/home/dashboard.ts](../src/features/home/dashboard.ts), [dashboard.hooks.ts](../src/features/home/dashboard.hooks.ts) — real notifications (unread chats, events you're going to), upcoming events, and your clubs; replaces `homeDashboardMockData.ts` (deleted)
- [../src/features/home/components/HomeDashboardSections.tsx](../src/features/home/components/HomeDashboardSections.tsx), [HomeNotificationsModal.tsx](../src/features/home/components/HomeNotificationsModal.tsx), [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx) — loading/error states, tappable notifications, bell dot only when unread
- [../src/lib/db/board_posts.ts](../src/lib/db/board_posts.ts) and [CommunityBoardPostCard.tsx](../src/features/home/components/CommunityBoardPostCard.tsx) — `commentCount` from `board_comments(count)`; cards show "3 comments"
- [../src/lib/db/profileSummary.ts](../src/lib/db/profileSummary.ts), [../src/features/profile/summary.hooks.ts](../src/features/profile/summary.hooks.ts), [ProfileActivity.tsx](../src/features/profile/screens/ProfileActivity.tsx) — real Listings / Posts / Clubs counts and recent posts on Profile
- Barrel exports in chat, clubs, community; tests for each, including `profileSummary.int.test.ts` and a board comment-count integration test; docs: [../knowledge/home-dashboard.md](../knowledge/home-dashboard.md)

**Summary:** Replaces the hard-coded Home sections, Profile zeros, and empty comment toggles with real data from existing tables.

---

---

## 2026-12-03 — UI fixes: things that looked broken (review issues #4–#8)

**Prompt:** "lets start, walk me through this to make this process easy for me" → fix everything from the UI review "in the least amount of PRs needed" (this PR is the "looks broken" group)

**Files changed:**
- [../src/lib/formatPrice.ts](../src/lib/formatPrice.ts) — one price format ("$48.50", "$1,200", "Free") replacing three copies of a plain dollar-sign helper in Marketplace and Chat
- [../src/features/marketplace/components/ListingCardPhotos.tsx](../src/features/marketplace/components/ListingCardPhotos.tsx), [ListingPhotoGallery.tsx](../src/features/marketplace/components/ListingPhotoGallery.tsx) — square filled card photos; tap a detail photo to view it whole, full screen
- [../src/components/PhotoViewer.tsx](../src/components/PhotoViewer.tsx) — moved from `chat/components/ChatMediaViewer.tsx` so Marketplace and Chat share it
- [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx), [../src/features/community/screens/CommunityScreen.tsx](../src/features/community/screens/CommunityScreen.tsx) — scroll clear of the floating tab bar
- [../src/features/community/eventFilters.ts](../src/features/community/eventFilters.ts) — `splitUpcomingAndPast`; Community shows Upcoming then Past sections
- [../src/components/DateTimeField.tsx](../src/components/DateTimeField.tsx), [DateTimeField.web.tsx](../src/components/DateTimeField.web.tsx), [dateTimeValues.ts](../src/components/dateTimeValues.ts) — tap-to-pick date and time fields in the event form; adds `@react-native-community/datetimepicker` (user approved)
- Tests for each; docs: [../knowledge/community-events.md](../knowledge/community-events.md), [../knowledge/storage.md](../knowledge/storage.md)

**Summary:** Fixes the five "looks broken" items from the UI review: prices, letterboxed photos, content under the tab bar, past events listed first, and typed dates.

---

---

## 2026-12-03 — UI polish: no repeats, compact calendar, tidier Profile (review issues #9, #11, #12)

**Prompt:** "lets start, walk me through this to make this process easy for me" → fix everything from the UI review "in the least amount of PRs needed" (this PR is the polish group; the user chose to keep the icon-only tab bar, #10)

**Files changed:**
- [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx) — while browsing, the grid ("More listings") skips the Recently listed items; the test file now clears mocks between tests
- [../src/features/community/components/CommunityEventsCalendar.tsx](../src/features/community/components/CommunityEventsCalendar.tsx) — collapsed week view with Show month; week-by-week arrows
- [../src/features/community/screens/CommunityScreen.styles.ts](../src/features/community/screens/CommunityScreen.styles.ts) — event section headings match Home and Marketplace
- [../src/features/profile/screens/ProfileScreenSections.tsx](../src/features/profile/screens/ProfileScreenSections.tsx) — drops the username row that repeated the handle under the name
- Tests: [CommunityEventsCalendar.test.tsx](../src/features/community/components/CommunityEventsCalendar.test.tsx), [MarketplaceScreen.test.tsx](../src/features/marketplace/screens/MarketplaceScreen.test.tsx); docs: [../knowledge/community-events.md](../knowledge/community-events.md), [../knowledge/marketplace-ranking.md](../knowledge/marketplace-ranking.md)

**Summary:** Small consistency fixes from the UI review so the first screen of each tab shows content, not repeats or a month grid.

## 2026-12-03 — UI fixes: things that looked broken (review issues #4–#8)

**Prompt:** "lets start, walk me through this to make this process easy for me" → fix everything from the UI review "in the least amount of PRs needed" (this PR is the "looks broken" group)

**Files changed:**
- [../src/lib/formatPrice.ts](../src/lib/formatPrice.ts) — one price format ("$48.50", "$1,200", "Free") replacing three copies of a plain dollar-sign helper in Marketplace and Chat
- [../src/features/marketplace/components/ListingCardPhotos.tsx](../src/features/marketplace/components/ListingCardPhotos.tsx), [ListingPhotoGallery.tsx](../src/features/marketplace/components/ListingPhotoGallery.tsx) — square filled card photos; tap a detail photo to view it whole, full screen
- [../src/components/PhotoViewer.tsx](../src/components/PhotoViewer.tsx) — moved from `chat/components/ChatMediaViewer.tsx` so Marketplace and Chat share it
- [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx), [../src/features/community/screens/CommunityScreen.tsx](../src/features/community/screens/CommunityScreen.tsx) — scroll clear of the floating tab bar
- [../src/features/community/eventFilters.ts](../src/features/community/eventFilters.ts) — `splitUpcomingAndPast`; Community shows Upcoming then Past sections
- [../src/components/DateTimeField.tsx](../src/components/DateTimeField.tsx), [DateTimeField.web.tsx](../src/components/DateTimeField.web.tsx), [dateTimeValues.ts](../src/components/dateTimeValues.ts) — tap-to-pick date and time fields in the event form; adds `@react-native-community/datetimepicker` (user approved)
- Tests for each; docs: [../knowledge/community-events.md](../knowledge/community-events.md), [../knowledge/storage.md](../knowledge/storage.md)

**Summary:** Fixes the five "looks broken" items from the UI review: prices, letterboxed photos, content under the tab bar, past events listed first, and typed dates.

---

---

## 2026-12-03 — Unit coverage to 86% (SYS-08)

**Prompt:** "yes continue while we wait" (raise unit coverage to the 85% SYS-08 target)

**Files changed:**
- [../src/features/chat/api.test.ts](../src/features/chat/api.test.ts) — every chat wrapper's pass-through and error context, plus photo-send cleanup
- [../src/features/chat/screens/ConversationScreen.test.tsx](../src/features/chat/screens/ConversationScreen.test.tsx) — new: load, retry, send text/photos, send failure, back navigation
- [../src/features/profile/screens/ProfileScreen.test.tsx](../src/features/profile/screens/ProfileScreen.test.tsx) — new: loading, errors, edit/save/cancel, photo change
- [../src/features/clubs/api.test.ts](../src/features/clubs/api.test.ts) — remaining wrappers and the club image flow
- [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md) — records the SYS-08 target and result

**Summary:** Tests only, no product code changed. Unit line coverage went from 78.1% to 86.0% (420 tests).

---

## 2026-12-04 — Render gradient within auth scenes

**Prompt:** "Fix the code for only this review comment: render the gradient inside each auth scene."

**Files changed:**
- [../app/(auth)/_layout.tsx](../app/(auth)/_layout.tsx#L1-L13) — removed the gradient from behind the navigator.
- [../app/(auth)/login.tsx](../app/(auth)/login.tsx#L1-L12), [signup.tsx](../app/(auth)/signup.tsx#L1-L17) — render the gradient within each auth route scene.

**Summary:** Login and signup paint their gradient inside the navigator scenes, so the navigator's outer background cannot cover it.

---

## 2026-12-03 — Moderation compatibility with account deletion

**Prompt:** "okay lests prep this branch so that it will be ready to merge after those three are merged first please"

**Files changed:**
- [Account deletion compatibility migration](../supabase/migrations/20261204000500_restricted_account_deletion.sql#L1-L61) — permits only the authenticated account-deletion flow during a write restriction.
- [Account integration tests](../src/lib/db/account.int.test.ts#L1-L180) — verify restricted deletion, retained evidence, and denied bypasses.
- [Privacy text](../src/features/legal/content.ts#L1-L120), [deletion confirmation](../src/features/profile/screens/DeleteAccountSection.tsx#L1-L60), and [moderation guidance](../knowledge/user-moderation.md#L1-L65) — disclose evidence retention and account-deletion behavior.
- [Migration smoke test](../.github/workflows/ci.yml#L176-L186) — clears the private schema between clean reapplications.
- Moderation migrations renumbered after the merged listing, account-deletion, and terms migrations.

**Summary:** Integrates moderation with the merged schema and permits account deletion without opening other restricted writes.

---

## 2026-12-03 — Moderation CLI and listing lock order

**Prompt:** "lets fix deadlock and add command line interface for administration"

**Files changed:**
- [Lock-order migration](../supabase/migrations/20261204000400_fix_listing_moderation_lock_order.sql#L1-L50) and [listing integration tests](../src/lib/db/listingReports.int.test.ts#L1-L350) — lock the listing before its report and exercise deletion and decisions.
- [Admin CLI](../scripts/admin/index.ts#L1-L100), [menu](../scripts/admin/menu.ts#L1-L240), [CLI tests](../src/lib/db/adminCli.int.test.ts#L1-L110), and [package manifest](../package.json#L1-L85) — authenticated interactive administration and Node-compatible TypeScript execution.
- [Listing](../src/lib/db/listingReportsCore.ts#L1-L190), [content](../src/lib/db/contentReportsCore.ts#L1-L220), and [user moderation](../src/lib/db/userModerationCore.ts#L1-L145) cores and their existing repository wrappers — share the typed database operations with the CLI.
- [Administration guide](../knowledge/admin-cli.md#L1-L50), [listing guide](../knowledge/listing-moderation.md#L1-L65), and [user guide](../knowledge/user-moderation.md#L1-L60) — setup, safe operation, and limitations.

**Summary:** Adds an admin-authenticated CLI for manual moderation and orders listing locks consistently with deletion.

---

## 2026-12-03 — User write restrictions and history

**Prompt:** "let's add banning utility for users, also a history of moderation actions taken against them so admins can see repeat offenders to decide bans"

**Files changed:**
- [User restriction migration](../supabase/migrations/20261204000300_user_write_restrictions.sql#L1-L260) — temporary and indefinite write restrictions, enforcement, subject attribution, backfill, and audit history.
- [User moderation repository](../src/lib/db/userModeration.ts#L1-L139), [database types](../src/types/database.ts#L1-L1290), [database barrel](../src/lib/db/index.ts#L105-L160), and existing [listing](../src/lib/db/listingReports.ts#L1-L150), [content](../src/lib/db/contentReports.ts#L1-L215), and [shared](../src/lib/db/moderationShared.ts#L1-L77) moderation repositories — typed admin and user operations.
- [Integration tests](../src/lib/db/userModeration.int.test.ts#L1-L290), [test clients](../src/test/integration/clients.ts#L1-L150), and [local seed](../supabase/seed.sql#L212-L245) — exercise authorization, protected admins, enforcement, expiry, history, and concurrency.
- [User moderation guide](../knowledge/user-moderation.md#L1-L50), [content](../knowledge/content-moderation.md#L1-L60), [listing](../knowledge/listing-moderation.md#L1-L60), [RLS](../knowledge/rls-patterns.md#L250-L290), [storage](../knowledge/storage.md#L1-L40), and [knowledge index](../knowledge/README.md#L1-L40) — document the restriction scope and rollout limitations.

**Summary:** Adds admin-controlled, reversible write restrictions and cross-content user moderation history while keeping sign-in and reads available.

---

## 2026-12-03 — Board and message reporting backend

**Prompt:** "okat let's do the same for messages, and board posts/comments"

**Files changed:**
- [Content moderation migration](../supabase/migrations/20261204000200_board_and_message_moderation.sql#L1-L425) — report snapshots, admin actions, visibility, private-message tombstones, and attachment retention.
- [Content reports repository](../src/lib/db/contentReports.ts#L1-L211), [shared moderation helpers](../src/lib/db/moderationShared.ts#L1-L77), [listing reports repository](../src/lib/db/listingReports.ts#L1-L210), [database barrel](../src/lib/db/index.ts#L105-L145), and [database types](../src/types/database.ts#L1-L1174) — typed operations and shared validation.
- [Board posts repository](../src/lib/db/board_posts.ts#L1-L300) — excludes hidden content from feeds.
- [Integration tests](../src/lib/db/contentReports.int.test.ts#L1-L436) and [coverage guard](../scripts/test/check-integration-coverage.js#L1-L80) — exercise authorization, privacy, retention, visibility, and concurrent decisions.
- [Content moderation guide](../knowledge/content-moderation.md#L1-L56), [listing moderation guide](../knowledge/listing-moderation.md#L1-L55), [RLS patterns](../knowledge/rls-patterns.md#L260-L280), [storage guide](../knowledge/storage.md#L1-L200), and [knowledge index](../knowledge/README.md#L1-L40) — document access and rollout constraints.

**Summary:** Adds manual reporting and administrator decisions for board posts, comments, and individually reported chat messages without granting general chat access.

---

## 2026-12-03 — Listing reporting backend

**Prompt:** "Let's start with backend changes only ... let's start with listings first. lets create the required migration and new database layer for reporting and admin actions on this ks/feature/reporting branch"

**Files changed:**
- [Listing moderation migration](../supabase/migrations/20261204000100_listing_moderation.sql#L1-L190) — report and audit tables, visibility, trusted admin decisions, and RLS.
- [Listing reports repository](../src/lib/db/listingReports.ts#L1-L210), [database barrel](../src/lib/db/index.ts#L105-L125), and [database types](../src/types/database.ts#L456-L723) — typed reporting and moderation operations.
- [Listings repository](../src/lib/db/listings.ts#L145-L175) — excludes hidden listings from the active feed.
- [Integration tests](../src/lib/db/listingReports.int.test.ts#L1-L270), [test clients](../src/test/integration/clients.ts#L10-L25), and [local seed](../supabase/seed.sql#L212-L230) — exercise admin and denied actions using a local-only admin fixture.
- [CI migration smoke test](../.github/workflows/ci.yml#L144-L152) — provides the JWT helper used by the migration.
- [Moderation guide](../knowledge/listing-moderation.md#L1-L55), [RLS patterns](../knowledge/rls-patterns.md#L260-L266), and [knowledge index](../knowledge/README.md#L28-L33) — document the workflow and security limitations.

**Summary:** Adds manual listing reports, claim-based admin decisions, visibility controls, and an audit trail; other content types and UI remain future work.

---

## 2026-12-03 — Prototype 4 audit fixes: live probes, Sentry check, validation archive

**Prompt:** "check my PR and audit it, give me a summary of whats wrong or needs changed", then "fix all issues and remove all placeholders in the readme ailog and more"

**Files changed:**
- [../functions/healthz.ts](../functions/healthz.ts), [../functions/readyz.ts](../functions/readyz.ts), [../functions/readyz.test.ts](../functions/readyz.test.ts) — liveness and readiness probes on Cloudflare Pages
- [../src/lib/monitoring.ts](../src/lib/monitoring.ts), [../app/_layout.tsx](../app/_layout.tsx), [../src/lib/monitoring.test.ts](../src/lib/monitoring.test.ts) — `?sentry-test` smoke event
- [../.github/workflows/deploy-web.yml](../.github/workflows/deploy-web.yml) — deploy `main` to Cloudflare Pages when the Cloudflare secrets exist
- [../scripts/validation/run-all.sh](../scripts/validation/run-all.sh), [../docs/validation/](../docs/validation/) — run every test layer and archive the raw logs
- [../README.md](../README.md), [../AI_USAGE_LOG.md](../AI_USAGE_LOG.md), [../docs/](../docs/) — placeholders filled, December features and PRs, corrected facts

**Summary:** Closes the gaps the Prototype 4 audit found: the live site now has health
probes, monitoring has a working smoke test, and the validation report is backed by
archived raw logs.

---

## 2026-12-03 — Fix overlapping tab screens on web

**Prompt:** "Investigate and fix a screen overlap issue in WUnified… components from previously visited screens appear to overlap with components from the currently selected screen when switching between bottom navigation tabs… do not simply hide the overlapping components with `zIndex` or `overflow: hidden`."

**Files changed:**
- [../app/(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx#L1-L25) — L1–25: `enableScreens(true)` at module level, with a comment explaining why.

**Summary:** On web `react-native-screens` is off, so the tab navigator keeps every visited tab stacked and relies on opaque scenes to hide them; the gradient's transparent scenes exposed them. Enabling screens makes inactive tabs `display: none`. Not verified in a running app (needs a signed-in Supabase session).

---

## 2026-12-03 — Static background gradient

**Prompt:** "Analyze the existing WUnified codebase and implement a subtle, static gradient on the application background… aesthetics-only change."

**Files changed:**
- [../app/(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx) — `Tabs` wrapped in `LinearGradient` (existing `backgroundGradient`); `sceneStyle` transparent.
- [../app/(auth)/_layout.tsx](../app/(auth)/_layout.tsx) — `Stack` wrapped in the gradient; `contentStyle` transparent.
- [../src/features/home/screens/HomeScreen.styles.ts](../src/features/home/screens/HomeScreen.styles.ts), [chat/screens/ChatScreen.styles.ts](../src/features/chat/screens/ChatScreen.styles.ts), [profile/screens/ProfileScreen.styles.ts](../src/features/profile/screens/ProfileScreen.styles.ts), [auth/screens/AuthScreen.styles.ts](../src/features/auth/screens/AuthScreen.styles.ts), [marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx) — removed the opaque `backgroundColor` so the gradient shows through.

**Summary:** The gradient already defined in `colors.ts` (used by Community) now sits behind the tab and auth navigators. No logic, navigation, or database changes.

---

## 2026-12-03 — Basket dropdown of saved listings

**Prompt:** "implement a dropdown that appears when the user clicks the basket icon. The dropdown should display the user's saved marketplace listings, including each listing's image, title, and price. Clicking a listing should navigate to its existing details page." (no database, schema, or RLS changes)

**Files changed:**
- [../src/features/marketplace/components/SavedListingsDropdown.tsx](../src/features/marketplace/components/SavedListingsDropdown.tsx) — new dropdown with loading and empty states, outside-press close.
- [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L136-L142) — L136–142, L316–323: basket icon toggles the dropdown; selecting a row opens the existing details sheet.
- [../src/features/marketplace/screens/MarketplaceScreen.test.tsx](../src/features/marketplace/screens/MarketplaceScreen.test.tsx) — new dropdown test; upload test clears the shared `loadListings` mock.

**Summary:** The basket lists the session's favorited listings. Favorites are in-memory only (no persistence exists), so they reset on reload; persisting them needs a new table with RLS.
## 2026-12-02 — Listing text limits and price index (FUNC-05, PERF-06)

**Prompt:** "Continue with what I should work on next." Next core gap: enforce the Senior Design I listing limits (title 100, description 2,000 characters) and add the missing price index.

**Files changed:**
- [supabase/migrations/20261202000100_listing_text_limits.sql](../supabase/migrations/20261202000100_listing_text_limits.sql#L1-L8) — L1–8: check constraints on title and description length
- [supabase/migrations/20261202000200_listing_price_index.sql](../supabase/migrations/20261202000200_listing_price_index.sql#L1-L4) — L1–4: `market_listings_price_idx`
- [src/lib/db/listings.ts](../src/lib/db/listings.ts#L207-L218) — L207–218: repository rejects over-limit text with a clear VALIDATION message
- [src/lib/db/listings.int.test.ts](../src/lib/db/listings.int.test.ts#L169-L204) — L169–204: integration tests for repository, database constraint, and exact-limit cases
- [src/features/marketplace/listingForm.ts](../src/features/marketplace/listingForm.ts#L13-L50) — L13–50: limit constants and form validation messages
- [src/features/marketplace/components/CreateListingForm.tsx](../src/features/marketplace/components/CreateListingForm.tsx#L99-L112) — L99–112: input `maxLength` from the shared constants

**Summary:** Listing text limits are now enforced in the form, the repository, and the database, and price-range queries can use an index.

---

## 2026-12-03 — Account deletion (ETH-06)

**Prompt:** "build what is next" (next unbuilt Senior Design I Must after the core feature gaps)

**Files changed:**
- [../supabase/migrations/20261203000100_delete_own_account.sql](../supabase/migrations/20261203000100_delete_own_account.sql#L1-L99) — L1–99: `delete_my_account()` RPC; `clubs.created_by` nullable, `ON DELETE SET NULL`; creator guard still blocks manual changes
- [../src/lib/db/account.ts](../src/lib/db/account.ts#L1-L77) — L1–77: `deleteCurrentAccount()` collects owned file paths, then calls the RPC
- [../src/lib/db/account.int.test.ts](../src/lib/db/account.int.test.ts#L1-L127) — L1–127: cascade, co-owned club survives, no re-login, creator guard, anon refused
- [../src/features/profile/api.ts](../src/features/profile/api.ts#L106-L125) — L106–125: `deleteAccount()` deletes, removes files, signs out locally
- [../src/features/profile/hooks.ts](../src/features/profile/hooks.ts#L101-L123) — L101–123: `useDeleteAccount()`
- [../src/features/profile/screens/DeleteAccountSection.tsx](../src/features/profile/screens/DeleteAccountSection.tsx#L1-L123) — L1–123: two-step in-screen confirmation
- [../src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L150-L158) — L150–158 and [ProfileScreenSections.tsx](../src/features/profile/screens/ProfileScreenSections.tsx#L43) — `signOutButton` prop renamed `accountActions`
- [../src/lib/db/clubs.ts](../src/lib/db/clubs.ts#L31), [../src/types/database.ts](../src/types/database.ts), [../src/lib/db/index.ts](../src/lib/db/index.ts) — nullable `createdBy`, RPC type, barrel export
- Unit tests: [deleteAccount.test.ts](../src/features/profile/deleteAccount.test.ts), [hooks.test.tsx](../src/features/profile/hooks.test.tsx#L133-L160), [DeleteAccountSection.test.tsx](../src/features/profile/screens/DeleteAccountSection.test.tsx); docs: [../knowledge/auth-session-management.md](../knowledge/auth-session-management.md)

**Summary:** Students can permanently delete their account from Profile. One RPC deletes the
caller's auth user and everything that cascades from it; the app then removes their files
and clears the local session.
## 2026-12-03 — Terms and Privacy acceptance at sign-up (ETH-03/04)

**Prompt:** "lets do 1 and 2" (1 = data summary plus Terms/Privacy acceptance at sign-up)

**Files changed:**
- [../supabase/migrations/20261203000200_record_terms_acceptance.sql](../supabase/migrations/20261203000200_record_terms_acceptance.sql) — `profiles.terms_version`/`terms_accepted_at`; the sign-up trigger records them
- [../src/features/legal/](../src/features/legal/) — Terms of Use, Privacy Policy, data summary, `LegalDocumentScreen`; routes [../app/terms.tsx](../app/terms.tsx), [../app/privacy.tsx](../app/privacy.tsx)
- [../src/features/auth/screens/SignupConsent.tsx](../src/features/auth/screens/SignupConsent.tsx) and [SignupScreen.tsx](../src/features/auth/screens/SignupScreen.tsx), [../app/(auth)/signup.tsx](<../app/(auth)/signup.tsx>) — summary, required checkbox, links; sends `terms_version`
- [../src/types/database.ts](../src/types/database.ts) — new profile columns
- Tests: [AuthScreens.test.tsx](../src/features/auth/screens/AuthScreens.test.tsx), [LegalDocumentScreen.test.tsx](../src/features/legal/screens/LegalDocumentScreen.test.tsx), [profiles.int.test.ts](../src/lib/db/profiles.int.test.ts), [../e2e/journeys.e2e.ts](../e2e/journeys.e2e.ts) (sign-up ticks the box); docs: [../knowledge/auth-session-management.md](../knowledge/auth-session-management.md)

**Summary:** Sign-up now summarizes the data WUnified stores and requires agreeing to the
Terms of Use and Privacy Policy; the database records which version was accepted and when.
## 2026-12-03 — Session tokens in secure storage (SYS-07)

**Prompt:** "lets do 1 and 2" (2 = move the session token from AsyncStorage to expo-secure-store)

**Files changed:**
- [../src/lib/secureSessionStorage.ts](../src/lib/secureSessionStorage.ts) — chunked SecureStore adapter and one-time move out of AsyncStorage; [sessionStorage.native.ts](../src/lib/sessionStorage.native.ts) / [sessionStorage.ts](../src/lib/sessionStorage.ts) pick it on phones and keep AsyncStorage on web and in Node
- [../src/lib/supabase.ts](../src/lib/supabase.ts) — Supabase client uses the platform's `sessionStorage`
- [../package.json](../package.json), [../package-lock.json](../package-lock.json), [../app.json](../app.json) — adds `expo-secure-store` (~58.0.3, official Expo package) and its config plugin
- [../src/lib/sessionStorage.test.ts](../src/lib/sessionStorage.test.ts) — chunking, shrink, sign-out, interrupted write, migration, platform choice; docs: [../knowledge/auth-session-management.md](../knowledge/auth-session-management.md)

**Summary:** On phones the login session now lives in the Keychain/Keystore instead of a
plain-text file; existing sessions move over on first launch without signing anyone out.

## 2026-12-02 — Delete your own posts and comments (FUNC-15)

**Prompt:** "We need to start working on getting this app finished… we have to turn it in tomorrow at midnight." Chose the core feature gaps; this slice lets authors delete their own Community Board posts and comments.

**Files changed:**
- [src/lib/db/board_posts.ts](../src/lib/db/board_posts.ts#L415-L459) — L415–459: `deletePost`, `deleteComment`, and an owner-scoped delete helper; `NOT_FOUND` error code
- [src/lib/db/board_posts.int.test.ts](../src/lib/db/board_posts.int.test.ts#L108-L160) — L108–160: integration tests for own delete, cascade, other users denied, signed-out
- [src/features/home/api.ts](../src/features/home/api.ts#L74-L99) — L74–99: delete functions with best-effort photo cleanup
- [src/features/home/hooks.ts](../src/features/home/hooks.ts#L196-L203) — L196–203: `useDeleteCommunityPost`, `useDeleteCommunityComment`
- [src/features/home/components/CommunityBoardPostCard.tsx](../src/features/home/components/CommunityBoardPostCard.tsx#L66-L96) — L66–96: confirm-then-delete for the author's post and comments
- [src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L36-L40) — L36–40: passes the signed-in user and hides deleted posts

**Summary:** Authors can now delete what they posted, using RLS delete policies that already existed but had no code path. Covered by API, component, screen, and integration tests.
## 2026-12-02 — Edit and delete your own events (FUNC-02)

**Prompt:** "Continue with what I should work on next." Next core gap after FUNC-14 and FUNC-15: organizers editing and deleting the events they created.

**Files changed:**
- [src/lib/db/events.ts](../src/lib/db/events.ts#L160-L219) — L160–219: `updateEvent`, `deleteEvent` (owner-scoped, `NOT_FOUND`); `createdBy` added to `EventDto`
- [src/lib/db/events.int.test.ts](../src/lib/db/events.int.test.ts#L68-L126) — L68–126: integration tests for edit, delete with RSVP cascade, other users denied, signed-out
- [src/features/community/events.api.ts](../src/features/community/events.api.ts#L49-L69) — L49–69: `updateCommunityEvent`, `deleteCommunityEvent`
- [src/features/community/eventForm.ts](../src/features/community/eventForm.ts#L96-L123) — L96–123: `toEventFormValues` prefills the form in local time
- [src/features/community/eventEdits.hooks.ts](../src/features/community/eventEdits.hooks.ts#L1-L93) — L1–93: `useOrganizerEventActions`
- [src/features/community/components/CommunityEventCard.tsx](../src/features/community/components/CommunityEventCard.tsx#L45-L68) — L45–68: Edit/Delete for the organizer
- [src/features/community/components/CreateCommunityEventForm.tsx](../src/features/community/components/CreateCommunityEventForm.tsx#L11-L29) — L11–29: `mode="edit"` with initial values
- [src/features/community/screens/CommunityScreen.tsx](../src/features/community/screens/CommunityScreen.tsx#L285-L305) — L285–305: edit modal and delete confirmation

**Summary:** Organizers can now fix or cancel their events, using RLS policies that already existed. Covered by form, API, screen, and integration tests.
## 2026-12-03 — Marketplace price range filter (FUNC-06)

**Prompt:** "Continue." Last of the agreed core gaps: Senior Design I's FUNC-06 requires filtering listings by price range as well as keyword and category.

**Files changed:**
- [src/features/marketplace/priceFilter.ts](../src/features/marketplace/priceFilter.ts#L1-L45) — L1–45: parse, match, and label a price range (pure)
- [src/features/marketplace/priceFilter.test.ts](../src/features/marketplace/priceFilter.test.ts#L1-L62) — L1–62: unit tests for parsing, bounds, and labels
- [src/features/marketplace/components/PriceRangeFilter.tsx](../src/features/marketplace/components/PriceRangeFilter.tsx#L1-L90) — L1–90: min/max inputs with Apply and Clear
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L101-L105) — L101–105: price applied with the category filter; L244–256 active-range chip; L363–369 filter in the sort sheet
- [src/features/marketplace/screens/MarketplaceScreen.test.tsx](../src/features/marketplace/screens/MarketplaceScreen.test.tsx) — filter, clear, and invalid-range screen tests

**Summary:** Buyers can narrow the marketplace to a price range, with a visible chip to clear it. Checked on the web build against seeded data.

---

## 2026-11-05 — Playwright journeys on every PR

**Prompt:** "Add a Playwright suite covering the critical journeys, running on every PR, as the honeycomb's top layer. Keep changed files to a minimum."

**Files changed:**
- [../e2e/journeys.e2e.ts](../e2e/journeys.e2e.ts) and [../playwright.config.ts](../playwright.config.ts) — eighteen journeys across every user-facing area, in Chromium; adds `@playwright/test` because only a browser exercises routing, redirects, and the web build.
- [../scripts/test/stack.js](../scripts/test/stack.js), [run-e2e.js](../scripts/test/run-e2e.js), [serve-web.js](../scripts/test/serve-web.js), [run-integration.js](../scripts/test/run-integration.js) — the throwaway stack is now shared by both runners.
- [../.github/workflows/ci.yml](../.github/workflows/ci.yml) — new `e2e` job.
- [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md), [../ai/skills/test-agent.md](../ai/skills/test-agent.md), [../README.md](../README.md), [../CONTRIBUTING.md](../CONTRIBUTING.md) — how to run and write these.

**Summary:** End-to-end tests now prove UI-to-backend wiring on every PR, so the separate flow-test layer that was tried is not needed.

---

## 2026-11-05 — Fill the test gaps and enforce the honeycomb

**Prompt:** "Fill the test gaps left by features added after the API integration layer, following `knowledge/testing-strategy.md`: integration tests for every remaining `src/lib/db` module, unit tests for auth and profile, expand `ai/skills/test-agent.md` into the runbook for writing tests, and add a CI guard so the honeycomb doesn't drift. Keep Realtime out."

**Files changed:**
- [../ai/skills/test-agent.md](../ai/skills/test-agent.md) — now the full runbook: finding gaps, choosing a layer, actors, isolation rules, proving a test can fail, and pitfalls we hit.
- [../src/lib/db/storage.int.test.ts](../src/lib/db/storage.int.test.ts), [clubs.int.test.ts](../src/lib/db/clubs.int.test.ts), [club_memberships.int.test.ts](../src/lib/db/club_memberships.int.test.ts), [events.int.test.ts](../src/lib/db/events.int.test.ts), [chatInbox.int.test.ts](../src/lib/db/chatInbox.int.test.ts) — new suites; `listings` and `chat` suites extended.
- [../src/features/auth/SessionProvider.test.tsx](../src/features/auth/SessionProvider.test.tsx), [auth/hooks.test.tsx](../src/features/auth/hooks.test.tsx), [profile/hooks.test.tsx](../src/features/profile/hooks.test.tsx), [profile/api.test.ts](../src/features/profile/api.test.ts), [chat/realtime.test.tsx](../src/features/chat/realtime.test.tsx), [chat/listing.hooks.test.tsx](../src/features/chat/listing.hooks.test.tsx), [lib/pickImage.test.ts](../src/lib/pickImage.test.ts), [lib/db/imagePaths.test.ts](../src/lib/db/imagePaths.test.ts) — unit gaps.
- [../scripts/test/check-integration-coverage.js](../scripts/test/check-integration-coverage.js), [../package.json](../package.json), [../.github/workflows/ci.yml](../.github/workflows/ci.yml), [../jest.config.js](../jest.config.js) — `npm run test:check` in CI; coverage floor raised from 5% to 65%.
- [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md), [../knowledge/clubs.md](../knowledge/clubs.md), [../knowledge/guides/working-with-ai.md](../knowledge/guides/working-with-ai.md), [../CONTRIBUTING.md](../CONTRIBUTING.md) — coverage rules, corrected trigger-message note, and follow-ups.

**Summary:** Every `src/lib/db` operation except Realtime now has an integration test, and CI fails if a new module arrives without a suite. Tests were checked by loosening real policies and triggers in a live test database and confirming they fail.

---

## 2026-11-05 — Allowlist signed-out auth errors across src/lib/db

**Prompt:** "listings.ts create treats every non-retryable auth error as UNAUTHENTICATED. A GoTrue 500 or an unknown auth error would tell a signed-in user to sign in again. Allowlist the real signed-out cases, map everything else to DATABASE, and add a test for it. Then apply the same fix to the other modules that call getUser()."

**Files changed:**
- [../src/lib/db/authErrors.ts](../src/lib/db/authErrors.ts) and [authErrors.test.ts](../src/lib/db/authErrors.test.ts) — new `isSignedOutAuthError` allowlist: a missing session, specific session error codes, and GoTrue's uncoded dead-refresh-token 400.
- [listings.ts](../src/lib/db/listings.ts), [chat.ts](../src/lib/db/chat.ts), [board_posts.ts](../src/lib/db/board_posts.ts), [club_shared.ts](../src/lib/db/club_shared.ts), [events.ts](../src/lib/db/events.ts), [storage.ts](../src/lib/db/storage.ts), [profiles.ts](../src/lib/db/profiles.ts) — all use it, so signed-out and service-failure cases are reported consistently. `fetchCurrentUserProfile` keeps returning `null` only for a missing session, so a rejected token shows a load error rather than "Profile not found".
- [../src/test/authFailures.ts](../src/test/authFailures.ts) and the modules' `*.test.ts` — shared failure cases run against each module; [profiles.test.ts](../src/lib/db/profiles.test.ts) is new.
- `listings`, `chat`, `board_posts`, `profiles` `*.int.test.ts` and [../src/test/integration/clients.ts](../src/test/integration/clients.ts) — real GoTrue checks for rejected and dead sessions.
- [../knowledge/auth-session-management.md](../knowledge/auth-session-management.md) and [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md) — error table and rule for new modules; follow-up removed.

**Summary:** Auth service failures no longer tell signed-in users to sign in again, and real sign-outs no longer look like server failures. It matches error codes rather than statuses because a gateway's 401 says nothing about the session, plus the uncoded 400 that probing GoTrue showed for a dead refresh token. A rejected token still doesn't trigger a redirect to login; that's a listed follow-up.
## 2026-11-05 — Seed demo avatars

**Prompt:** "Can we add profile pictures yet?" (chosen: give seeded accounts avatars, with
no real people's faces.)

**Files changed:**
- [supabase/seed.sql](../supabase/seed.sql) — 16 of the 20 seeded profiles get an `avatar`
  URL; Tyler, Ethan, Lauren, and Noah keep none so the initials fallback still shows.
- [supabase/seed-image-credits.md](../supabase/seed-image-credits.md) — "Profile avatars"
  section crediting each image (title, creator, license).
- [knowledge/local-dev.md](../knowledge/local-dev.md) — notes the seeded avatars.

**Summary:** The demo shows profile photos in the inbox, group chats, and profiles. Images
come from Openverse under CC BY, CC BY-SA, or CC0, show pets, plants, and objects only, and
load from their original hosts like the listing photos.

---

## 2026-11-05 — Sender photos beside group messages

**Prompt:** "Can we add profile pictures yet?" (chosen: show the sender's photo beside
their messages in group chats and channels, like Messenger.)

**Files changed:**
- [src/features/chat/components/ConversationListItem.tsx](../src/features/chat/components/ConversationListItem.tsx)
  — `senderFor` (name + photo) replaces `senderNameFor`; incoming group messages get a
  28px photo beside the last bubble of each burst and an aligned empty slot otherwise.
- [src/features/chat/screens/ConversationScreen.tsx](../src/features/chat/screens/ConversationScreen.tsx#L124-L132)
  — builds the sender lookup with `getUserAvatarUrl` for group and club chats.
- [knowledge/architecture.md](../knowledge/architecture.md) — conversation layout; removes
  the stale "temporary harness" note about `ChatScreen.tsx`.
- Tests: photo placement case in `ConversationListItem.test.tsx`.

**Summary:** Group chats and channels show who is talking at a glance. Photos come from
profile avatars (initials when there is none); direct chats are unchanged.

---

## 2026-11-05 — Marketplace listing photo gallery and progress

**Prompt:** "Implement marketplace listing photo uploads using the Supabase Storage infrastructure recently merged in `ks/feature/storage_buckets` PR (#59)." Listing creation already supported image selection, previews, upload, and storage references; this update adds per-photo completion feedback and a multi-photo detail gallery. Listing editing was left out because no edit flow exists and the user chose not to add one in this scope.

**Files changed:**
- [../src/lib/db/storage.ts](../src/lib/db/storage.ts#L25-L33) and [../src/lib/db/storage.ts](../src/lib/db/storage.ts#L117-L168), [../src/lib/db/index.ts](../src/lib/db/index.ts#L67-L78), [../src/features/marketplace/api.ts](../src/features/marketplace/api.ts#L51-L78), and [../src/features/marketplace/hooks.ts](../src/features/marketplace/hooks.ts#L92-L110) — pass per-image upload completion progress from storage through feature state.
- [../src/features/marketplace/components/CreateListingForm.tsx](../src/features/marketplace/components/CreateListingForm.tsx#L45-L77) and [../src/features/marketplace/components/CreateListingActions.tsx](../src/features/marketplace/components/CreateListingActions.tsx#L1-L46) — display upload and save status.
- [../src/features/marketplace/components/ListingPhotoGallery.tsx](../src/features/marketplace/components/ListingPhotoGallery.tsx#L1-L78) and [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L331-L336) — show all stored photos in a swipeable listing detail gallery.
- Tests: [../src/lib/db/storage.test.ts](../src/lib/db/storage.test.ts#L96-L108), [../src/features/marketplace/api.test.ts](../src/features/marketplace/api.test.ts#L77-L104), [../src/features/marketplace/components/CreateListingForm.test.tsx](../src/features/marketplace/components/CreateListingForm.test.tsx#L53-L108), and [../src/features/marketplace/components/ListingPhotoGallery.test.tsx](../src/features/marketplace/components/ListingPhotoGallery.test.tsx#L1-L20).
- [../knowledge/storage.md](../knowledge/storage.md#L53-L64) — document the listing gallery and existing lack of listing editing.

**Summary:** Reused the existing `listing-images` bucket, picker, upload pipeline, and `market_listings.images`; added per-photo completion feedback and a swipeable multi-image detail gallery without schema or RLS changes.
## 2026-11-05 — Chat tab matches the other tabs; top gap fixed

**Prompt:** "Make the chat screen look more cohesive with the other screens, like the
yellow words and icons. There's also a gap near the top of the chat screen that goes away
when I scroll; I think the refresh spinner is getting stuck, and only on the chat screen."

**Files changed:**
- [src/features/chat/screens/ChatScreen.tsx](../src/features/chat/screens/ChatScreen.tsx#L30-L140)
  — toolbar row (yellow compose icon + search) replaces the centered title; the
  pull-to-refresh spinner now follows only the user's pull (`pullToRefresh`), not the
  reload that runs each time the tab regains focus.
- [src/features/chat/screens/ChatScreen.styles.ts](../src/features/chat/screens/ChatScreen.styles.ts)
  — yellow section titles and toolbar styles, matching Marketplace.
- [src/features/chat/components/ChatSearchBar.tsx](../src/features/chat/components/ChatSearchBar.tsx#L40-L62)
  — same bordered 44-tall field as Marketplace and Community (also on New message).
- [knowledge/design-system.md](../knowledge/design-system.md) — tab header and
  pull-to-refresh patterns.
- Tests: new `ChatScreen.test.tsx` (focus reload shows no spinner, pull does, compose).

**Summary:** The Chat tab now uses the same header, search field, and yellow section titles
as the other tabs. The top gap came from iOS showing the refresh spinner during every
focus reload; the spinner now appears only when the user pulls.

---

## 2026-11-05 — Safe-area-aware floating tab bar

**Prompt:** "Fix the code for only this review comment: make the floating tab bar and tab-screen scroll clearance account for the bottom safe-area inset."

**Files changed:**
- [../src/constants/tabBar.ts](../src/constants/tabBar.ts#L1-L5) and [../app/(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx#L1-L58) — centralize bar dimensions and position the bar above the device's bottom inset.
- [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L1-L80), [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L410), [../src/features/chat/screens/ChatScreen.tsx](../src/features/chat/screens/ChatScreen.tsx#L1-L170), [../src/features/chat/screens/ChatScreen.styles.ts](../src/features/chat/screens/ChatScreen.styles.ts#L1-L70), [../src/features/profile/screens/ProfileScreenSections.tsx](../src/features/profile/screens/ProfileScreenSections.tsx#L1-L250), and [../src/features/profile/screens/ProfileScreen.styles.ts](../src/features/profile/screens/ProfileScreen.styles.ts#L185-L205) — calculate scroll clearance from the inset, bar offset, and bar height.
- [../knowledge/design-system.md](../knowledge/design-system.md#L88-L91) — document the safe-area-aware clearance convention.

**Summary:** Kept the floating tab bar and scrollable screen content clear of the system gesture area across devices with different bottom insets.

---

## 2026-11-05 — Floating tab bar scroll clearance

**Prompt:** "add more scrolling space to the bottom of each screen so that the bottom navigation bar does not cover any functionality and is still transparent over each screen"

**Files changed:**
- [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L67-L70), [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L398-L402), [../src/features/chat/screens/ChatScreen.styles.ts](../src/features/chat/screens/ChatScreen.styles.ts#L17-L21), and [../src/features/profile/screens/ProfileScreen.styles.ts](../src/features/profile/screens/ProfileScreen.styles.ts#L190-L194) — add bottom scroll clearance for the floating tab bar.
- [../knowledge/design-system.md](../knowledge/design-system.md#L88-L91) — document the overlay and scroll spacing convention.

**Summary:** Added scrollable clearance beneath tab content so controls can scroll above the floating bar without changing the bar's appearance or navigation behavior.
## 2026-11-05 — WSU verification gate at signup

**Prompt:** "Let's start #22, the WSU email verification gate. Block non-WSU emails at
signup. A student counts as verified once they confirm an @wichita.edu email, but keep
development easy and don't change teammates' emails. Require verification to create
listings, board posts and comments, events, clubs, and chats."

**Files changed:**
- [supabase/migrations/20261105000400_wsu_verification_gate.sql](../supabase/migrations/20261105000400_wsu_verification_gate.sql#L1-L186)
  — L1–186: admin-only `wsu_signup_allowlist`; signup and email-change domain check on
  `auth.users`; `wsu_verified` synced from confirmed email; restrictive insert policies
  on six tables plus a trigger on `chats`; existing accounts grandfathered.
- [src/features/auth/wsuEmail.ts](../src/features/auth/wsuEmail.ts#L1-L16) — L1–16:
  `isWsuEmail` and `getSignupErrorMessage`, which explains a generic database rejection.
- [src/features/auth/screens/SignupScreen.tsx](../src/features/auth/screens/SignupScreen.tsx#L18-L123)
  — L18–123: "Use your @wichita.edu email." hint, WSU-aware error, confirm-inbox message.
- [supabase/seed.sql](../supabase/seed.sql#L14-L18) — L14–18: allowlists `@example.test`.
- [.github/workflows/ci.yml](../.github/workflows/ci.yml#L101) — L101: the migration
  smoke test's `auth.users` stub gains `email` and `email_confirmed_at`.
- Docs: `knowledge/rls-patterns.md` (Pattern 10), `knowledge/local-dev.md`.
- Tests: `wsuEmail.test.ts`, a signup case in `AuthScreens.test.tsx`; integration tests
  (`profiles.int.test.ts`, `chat.int.test.ts`) now expect new `@example.test` signups to be
  verified and reject a Gmail signup; the marketplace chat test's buyer is now verified
  Maya instead of seeded-unverified Samir.
- Review follow-up: an allowlist trigger re-checks affected accounts when entries change;
  `wsuVerification.int.test.ts` covers every gate for unverified and verified users, using
  a new seed fixture (`unverified.tester@outside.test`, never verifiable) instead of the
  service role key; the signup success message no longer says "WSU inbox".
- Review follow-up: `@shockers.wichita.edu` (student addresses) is accepted alongside
  `@wichita.edu` in `is_wsu_email`, `isWsuEmail`, and the signup messages.

**Summary:** Only @wichita.edu students (or allowlisted test accounts) can sign up, and
only confirmed, verified accounts can create content, enforced in the database.
Verified locally: rolled-back SQL tests for every gate, real signups through GoTrue,
the CI migration smoke test replayed twice, and `npm run test:integration` (60 pass).

---

## 2026-11-05 — Seller listing status (mark sold / archive)

**Prompt:** "Provide back end access for removing listings by the seller so they can mark
as bought once they handle the transaction in person, or they can remove from the
marketplace if no longer selling."

**Files changed:**
- [src/lib/db/listings.ts](../src/lib/db/listings.ts#L260-L310) — L260–310: `updateStatus` scoped to the signed-in seller; `ListingStatus` type
- [src/features/marketplace/api.ts](../src/features/marketplace/api.ts#L73-L95) — L73–95: `markListingSold` and `archiveListing`
- [src/features/marketplace/hooks.ts](../src/features/marketplace/hooks.ts#L126-L160) — L126–160: `useUpdateListingStatus`
- [src/lib/db/listings.update.test.ts](../src/lib/db/listings.update.test.ts) — new repository tests for `updateStatus`
- [knowledge/architecture.md](../knowledge/architecture.md#L95-L103) — L95–103: seller status note

**Summary:** Sellers can mark their own listings sold or archive them. No migration (RLS
already allows owner updates) and no UI yet.

---

## 2026-11-05 — Conversation polish: day separators, grouping, and new-message checks

**Prompt:** "Polish the conversation screen: add day separators like 'Today' and
'Yesterday', group back-to-back messages from the same person so names and times don't
repeat, and show new replies while a chat is open without the user reopening it, until
Supabase Realtime is added."

**Files changed:**
- [src/features/chat/presentation.ts](../src/features/chat/presentation.ts) —
  `buildConversationItems` (day separators, plus burst start and end flags for messages
  from one sender within 5 minutes), `formatDaySeparator`, `formatMessageTime`.
- [src/features/chat/components/ConversationListItem.tsx](../src/features/chat/components/ConversationListItem.tsx)
  — renders a separator or a message with burst spacing; time shown at the end of a
  burst and the sender name at its start. `MessageBubble`'s timestamp is now optional.
- [src/features/chat/messagePolling.hooks.ts](../src/features/chat/messagePolling.hooks.ts)
  — `useMessagePolling`: while the chat is focused and the app is in the foreground,
  fetches the newest 20 messages every 10 seconds, checks immediately on returning to
  the app, and keeps going after a failed check.
- [src/features/chat/screens/ConversationScreen.tsx](../src/features/chat/screens/ConversationScreen.tsx)
  — merges polled messages without a loading flash and marks the newest message read,
  including replies that arrived while the chat was open.
- Tests: `messagePolling.hooks.test.ts`, `ConversationListItem.test.tsx`, and grouping
  cases in `presentation.test.ts`.

**Summary:** Conversations read like a modern messaging app, and replies appear within
about 10 seconds without reopening the chat. After #71 added Supabase Realtime, polling
became a fallback that runs only while `useChatMessageSubscription` reports it isn't
connected (always on the Docker stack, which has no Realtime). Verified in the iOS
simulator: a reply inserted into the database appeared on its own.

---

## 2026-11-05 — Photos in chat

**Prompt:** "Add photo messages to chat using the storage backend from #59: a button in
the composer to attach photos from the library, previews that can be removed before
sending, photos shown in message bubbles, and a full-screen view when a photo is tapped.
Chat photos are private, so display them through signed links."

**Files changed:**
- [src/features/chat/mediaUrl.ts](../src/features/chat/mediaUrl.ts) — `useChatMediaUrl`
  and `resolveChatMediaUrl`: signed links for private chat photos, cached for 50 minutes
  of their 1-hour lifetime, with concurrent requests for the same photo shared and
  failures not cached.
- [src/features/chat/attachments.hooks.ts](../src/features/chat/attachments.hooks.ts) —
  `useMessageAttachments`: picked photos for the next message (up to 4), kept until
  the message sends so a failed upload can be retried.
- `src/features/chat/components/` — `ChatMediaImage` (per-photo loading and
  "Photo unavailable" states), `ChatMediaViewer` (full-screen), photo grid in
  `MessageBubble` (no empty bubble for photo-only messages), and photo button,
  thumbnails, and remove buttons in `MessageComposer`. The viewer gets its own
  `SafeAreaProvider` (with `initialWindowMetrics`), because a Modal renders outside the
  app's provider and Done otherwise sat under the status bar; tapping the photo also
  closes it.
- [src/features/chat/screens/ConversationScreen.tsx](../src/features/chat/screens/ConversationScreen.tsx)
  — sends with `useSendChatMessageWithImages` when photos are attached.
- `assets/photo-icon.png`. Tests: `mediaUrl.test.ts`, `attachments.hooks.test.ts`, and
  photo cases in `MessageComposer.test.tsx`.

**Summary:** Students can send photos in any chat, alone or with text, and tap to view
them full screen. It builds on the existing upload, cleanup-on-failure, and private
chat-media backend with no schema change.

---

## 2026-11-05 — Listing card in marketplace conversations

**Prompt:** "In marketplace chats, link to the listing the conversation is about, the way
Facebook Messenger shows the item at the top of a Marketplace conversation. Keep it
separate from the chat inbox PRs."

**Files changed:**
- [src/lib/db/listings.ts](../src/lib/db/listings.ts) — `getById`, which loads one listing
  whatever its status (the select policy allows any signed-in user).
- [src/features/chat/listing.api.ts](../src/features/chat/listing.api.ts) and
  [listing.hooks.ts](../src/features/chat/listing.hooks.ts) — `loadChatListing` maps a
  listing to the card's preview shape (first image resolved from the storage bucket,
  unknown status treated as unavailable), and `useChatListing` loads it, tagging results
  by listing ID. They read
  the shared data layer directly, because Marketplace already imports chat and importing
  it back would be circular.
- [src/features/chat/components/ChatListingCard.tsx](../src/features/chat/components/ChatListingCard.tsx)
  — banner with photo, title, price, and a Sold / Reserved / No longer listed badge; only
  active listings open.
- [src/features/chat/screens/ConversationScreen.tsx](../src/features/chat/screens/ConversationScreen.tsx)
  — shows the card under the header for marketplace chats and links to
  `/?listingId=…`.
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx)
  — opens the listing details from a `listingId` link, derived from the route
  parameter rather than copied into state, and clears the link when the details close.
- Tests: `listing.api.test.ts`, `ChatListingCard.test.tsx`.

**Summary:** Marketplace conversations now show the listing they are about, and tapping
it opens that listing in Marketplace. No schema change. Verified in the iOS simulator:
the card appears in the demo account's chat with Priya, and the link opens the mini
fridge's details.

---

## 2026-11-05 — Realtime chat messages

**Prompt:** "okay lets swap to PR 2 now and get that ready on a brand new branch" (realtime on `chat_messages` plus a subscribe hook so replies show up live; no new tables)

**Files changed:**
- [supabase/migrations/20261105000300_enable_chat_messages_realtime.sql](../supabase/migrations/20261105000300_enable_chat_messages_realtime.sql#L1-L25) — guarded add of `chat_messages` to the realtime publication
- [src/lib/db/chat.ts](../src/lib/db/chat.ts#L120-L170) — L120–170, L540–585: event types, row parsing, `subscribeToMessages`
- [src/features/chat/realtime.ts](../src/features/chat/realtime.ts#L1-L70) — new `useChatMessageSubscription` hook
- [src/features/chat/hooks.ts](../src/features/chat/hooks.ts#L1-L60) — live upsert, resync, debounced quiet inbox refresh
- [src/lib/db/chatRealtime.test.ts](../src/lib/db/chatRealtime.test.ts#L1-L130) — new repository tests with a fake channel
- [src/features/chat/hooks.test.tsx](../src/features/chat/hooks.test.tsx#L40-L150) — live message, resync, and refresh tests

**Summary:** New chat messages and edits appear live in open conversations and the inbox. No new table or RLS; the migration only publishes the existing table.
## 2026-11-05 — Clubs-only Channels and a Marketplace chats folder

**Prompt:** "Group chats were appearing under Channels, which should be for clubs only.
Move group chats into Messages, and give marketplace chats their own screen like Facebook
Messenger's Marketplace folder: the main Chat screen keeps direct messages, groups, and
club channels, with a Marketplace row (as in the Figma Chat screen) that opens a list of
every marketplace conversation."

**Files changed:**
- [src/features/chat/presentation.ts](../src/features/chat/presentation.ts) —
  `groupInbox` now returns club-only `channels`, direct and group `messages`, and a
  separate `marketplace` list that is mixed into results only while searching. Marketplace
  subtitles say "Buying from @user" or "Selling to @user", based on the chat creator,
  who is always the buyer. `getInitials` skips symbols.
- [src/features/chat/screens/ChatScreen.tsx](../src/features/chat/screens/ChatScreen.tsx)
  — Marketplace folder row (count and latest activity) at the top of Messages.
- [src/features/chat/screens/MarketplaceChatsScreen.tsx](../src/features/chat/screens/MarketplaceChatsScreen.tsx)
  — new screen loading only marketplace chats (`useChatList({ type: 'marketplace' })`),
  with pull to refresh, error/retry, and an empty state; styles in
  `MarketplaceChatsScreen.styles.ts`. Route:
  [app/conversation/marketplace.tsx](../app/conversation/marketplace.tsx).
- Tests: `MarketplaceChatsScreen.test.tsx` and updated `presentation.test.ts`.

**Summary:** The inbox is organized like Messenger: Channels for clubs, Messages for
people and groups, and a Marketplace folder for buyer and seller threads. Verified in the
iOS simulator with the seed's demo account. The folder row shows a conversation count
rather than the Figma's "new messages", because unread counts need a backend change.

---

## 2026-11-05 — Chat new-message flow (direct and group)

**Prompt:** "Add the new-chat flow from the Figma Chat screen's compose button, using the
existing chat hooks that had no UI yet. Students search classmates by username, select
one person to open a direct message (reusing an existing chat if there is one) or several
to create a group with an optional name, defaulting to the members' first names. Include
loading, error, and empty states, accessible controls, and tests."

**Files changed:**
- [src/features/chat/screens/NewChatScreen.tsx](../src/features/chat/screens/NewChatScreen.tsx)
  — search on `useChatUserSearch`, selectable results and removable chips, optional group
  name, and `useCreateDirectChat` / `useCreateGroupChat`; styles in
  `NewChatScreen.styles.ts`.
- [app/conversation/new.tsx](../app/conversation/new.tsx) — static route, ahead of
  `/conversation/[chatId]`, under the existing signed-in guard.
- [src/features/chat/screens/ChatScreen.tsx](../src/features/chat/screens/ChatScreen.tsx)
  — compose button in the inbox header and updated empty-state copy.
- [src/features/chat/presentation.ts](../src/features/chat/presentation.ts) —
  `defaultGroupTitle`, which names unnamed groups after members' first names.
- `src/features/chat/components/` — `UserSearchResultRow`, `SelectedUserChip`, and an
  optional `placeholder` on `ChatSearchBar`.
- Tests: `NewChatScreen.test.tsx` (direct, group, chip removal, minimum search length)
  and `defaultGroupTitle` cases.

**Summary:** Students can now start chats with classmates, not only sellers, through the
compose button. It uses existing backend functions with no schema change. Verified
against the local database: username search excludes the current user, and messaging
someone with an existing chat reopens it instead of creating a duplicate.

---

## 2026-11-05 — Chat inbox preview, unread count, listing info

**Prompt:** "Okay lets get PR 1 done and tested/verified now pelase" (last-message preview and unread count in the chat list, plus listing title and first image on marketplace chats; no new tables)

**Files changed:**
- [src/lib/db/chatInbox.ts](../src/lib/db/chatInbox.ts#L1-L170) — new: loads last message, unread count, and listing summaries for the chat list
- [src/lib/db/chat.ts](../src/lib/db/chat.ts#L90-L100) — L90–100, L330–385: new DTO fields; `mapConversations` merges the extras
- [src/features/chat/presentation.ts](../src/features/chat/presentation.ts#L16-L75) — L16–75: preview subtitle, listing title/image, unread label
- [src/features/chat/components/ChatInboxRow.tsx](../src/features/chat/components/ChatInboxRow.tsx#L1-L80) — unread badge and listing photo tile
- [src/lib/db/chatInbox.test.ts](../src/lib/db/chatInbox.test.ts#L1-L140) — new tests for unread/preview/listing/error paths

**Summary:** Chat inbox rows now preview the latest message, show an unread badge, and identify marketplace chats by listing title and photo. App-code only: no migration, table, or RLS change.

---

## 2026-11-05 — Marketplace price suggestions

**Prompt:** "As data and algorithms lead, add price suggestions to the create-listing
form, similar to Facebook Marketplace and eBay. Compare against same-category listings
with similar titles, falling back to the whole category when there are too few, and only
suggest a price when there are at least three comparables. Show the typical price and a
range with a button that fills in the price. Keep it explainable and tested, evaluate it
on the seed data, and document it in the knowledge base."

**Files changed:**
- [src/features/marketplace/priceSuggestion.ts](../src/features/marketplace/priceSuggestion.ts#L1-L112)
  — L9–21: `PRICE_SUGGESTION_CONFIG`; L30–43: `percentile` and `roundPrice`; L45–73:
  graded `titleSimilarity` that ignores words restating the category; L75–112:
  `suggestPrice` with the similar-then-category fallback, the General exception, and
  median/interquartile statistics.
- [src/features/marketplace/priceSuggestion.test.ts](../src/features/marketplace/priceSuggestion.test.ts)
  — percentile math, rounding, similarity, fallback rules, outlier resistance, minimums.
- [src/features/marketplace/components/CreateListingForm.tsx](../src/features/marketplace/components/CreateListingForm.tsx#L119-L143)
  — L119–143: hint under the price field with a **Use $X** button; optional
  `comparableListings` prop. Styles in `CreateListingForm.styles.ts`; a form test checks
  the hint and button.
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L381)
  — L381: passes the loaded listings to the form.
- [knowledge/marketplace-price-suggestion.md](../knowledge/marketplace-price-suggestion.md)
  — new doc: method, prior art, seed-data evaluation, limitations; linked from
  `knowledge/README.md`.

**Summary:** New listings get a suggested price (median, plus the 25th to 75th
percentile range) from comparable active listings, with no schema change. Evaluating on
the seed data exposed false matches through words that restate the category ("textbook",
"tickets") and through one shared word in two-word titles ("Desk chair" matching "Desk
lamp"), and a meaningless whole-General median. These were fixed by ignoring category
words, raising the similarity bar to 0.6, and skipping the General fallback, trading
fewer suggestions for no misleading ones.

---

## 2026-11-05 — Community event filters and creation

**Prompt:** "Make the existing Filter and Add buttons on the Community screen fully
functional and connected to Supabase."

**Files changed:**
- [src/features/community/screens/CommunityScreen.tsx](../src/features/community/screens/CommunityScreen.tsx)
  — Connected filter and create modals while preserving search, tabs, and event sorting.
- [src/features/community/components/CommunityEventFiltersModal.tsx](../src/features/community/components/CommunityEventFiltersModal.tsx),
  [src/features/community/eventFilters.ts](../src/features/community/eventFilters.ts)
  — Combined location and date filtering with clear/reset.
- [src/features/community/components/CreateCommunityEventForm.tsx](../src/features/community/components/CreateCommunityEventForm.tsx),
  [src/features/community/eventForm.ts](../src/features/community/eventForm.ts)
  — Schema-backed inputs, date/time conversion, validation, and error state.
- [src/features/community/events.api.ts](../src/features/community/events.api.ts),
  [src/features/community/events.hooks.ts](../src/features/community/events.hooks.ts),
  [src/lib/db/events.ts](../src/lib/db/events.ts),
  [src/lib/db/index.ts](../src/lib/db/index.ts)
  — Added authenticated event insertion; existing API signatures are unchanged.
- [src/features/community/screens/CommunityScreen.test.tsx](../src/features/community/screens/CommunityScreen.test.tsx),
  [src/features/community/eventFilters.test.ts](../src/features/community/eventFilters.test.ts),
  [src/features/community/eventForm.test.ts](../src/features/community/eventForm.test.ts),
  [src/lib/db/events.test.ts](../src/lib/db/events.test.ts) — Filter, form, insertion, and error coverage.
- [knowledge/community-events.md](../knowledge/community-events.md) — Documented supported filters and create constraints.

**Summary:** Added location/date filters and Supabase event creation using existing
schema fields and the authenticated user as event creator. No schema or dependency changes.

---

## 2026-11-05 — Authenticated Discover and My Events

**Prompt:** "Replace the existing filter tabs at the top of the Events screen with a
'My Events' tab that displays events the currently logged-in user has RSVP'd to."

**Files changed:**
- [src/features/community/screens/CommunityScreen.tsx](../src/features/community/screens/CommunityScreen.tsx#L1-L190),
  [src/features/community/screens/CommunityScreen.styles.ts](../src/features/community/screens/CommunityScreen.styles.ts#L1-L130)
  — Discover/My Events tabs, loading/error/empty states, search, and RSVP-driven filtering.
- [src/features/community/components/CommunityEventCard.tsx](../src/features/community/components/CommunityEventCard.tsx#L1-L66),
  [src/features/community/components/CommunityEventCard.styles.ts](../src/features/community/components/CommunityEventCard.styles.ts),
  [src/features/community/components/CommunityEventsCalendar.tsx](../src/features/community/components/CommunityEventsCalendar.tsx#L1-L170)
  — Schema-backed event cards and tab-scoped calendar markers from actual event dates.
- [src/features/community/events.api.ts](../src/features/community/events.api.ts),
  [src/features/community/events.hooks.ts](../src/features/community/events.hooks.ts),
  [src/features/community/events.types.ts](../src/features/community/events.types.ts)
  — Event/RSVP joining, deduplication, async state, and persistent RSVP updates.
- [src/lib/db/events.ts](../src/lib/db/events.ts),
  [src/lib/db/index.ts](../src/lib/db/index.ts) — User-scoped RSVP reads and RSVP/cancellation writes.
- [src/features/community/screens/CommunityScreen.test.tsx](../src/features/community/screens/CommunityScreen.test.tsx),
  [src/features/community/events.api.test.ts](../src/features/community/events.api.test.ts),
  [src/lib/db/events.test.ts](../src/lib/db/events.test.ts) — UI, joining, deduplication, and user scoping tests.
- [knowledge/community-events.md](../knowledge/community-events.md) — Documented the schema-backed behavior and constraints.

**Summary:** Replaced sample events and local-only RSVP feedback with authenticated
Supabase-backed event and RSVP state. No database schema changes were needed.

---

## 2026-11-05 — Community Events screen

**Prompt:** "I want to implement the Community screen from our WUnified Figma design."
Figma: `https://www.figma.com/design/2Pd4M62iYa4Om0I2zyx2lT/Untitled?node-id=24-5`

**Files changed:**
- [src/features/community/screens/CommunityScreen.tsx](../src/features/community/screens/CommunityScreen.tsx#L1-L128)
  — Events-selected layout, search, date heading, and local event sample data.
- [src/features/community/screens/CommunityScreen.styles.ts](../src/features/community/screens/CommunityScreen.styles.ts#L1-L116)
  — Screen spacing and token-based styling.
- [src/features/community/components/CommunityEventCard.tsx](../src/features/community/components/CommunityEventCard.tsx#L1-L116),
  [src/features/community/components/CommunityEventsCalendar.tsx](../src/features/community/components/CommunityEventsCalendar.tsx#L1-L167),
  [src/features/community/components/CommunityEventsCalendar.styles.ts](../src/features/community/components/CommunityEventsCalendar.styles.ts#L1-L89),
  [src/features/community/components/CommunityTrendingEvents.tsx](../src/features/community/components/CommunityTrendingEvents.tsx#L1-L64)
  — Event cards, calendar interaction, and trending row.
- [src/features/community/screens/CommunityScreen.test.tsx](../src/features/community/screens/CommunityScreen.test.tsx#L1-L44)
  — Screen render, search, RSVP, and calendar navigation coverage.
- [src/components/IconButton.tsx](../src/components/IconButton.tsx#L1-L35) — Optional button and icon style overrides.
- [src/constants/typography.ts](../src/constants/typography.ts#L20-L44),
  [knowledge/design-system.md](../knowledge/design-system.md#L47-L86),
  [knowledge/community-events.md](../knowledge/community-events.md#L1-L13),
  [knowledge/README.md](../knowledge/README.md#L20-L30)
  — Added typography tokens and documented the screen’s mock-data constraints.
- `assets/community/` — Downloaded the two event photos and six Figma icons locally.

**Summary:** Replaced the Community placeholder with the Figma Events view, reusing shared
colors, radii, and typography. Search, date selection, and RSVP feedback are local UI
state; event creation, filters, and event data are not backend-connected yet.

---

## 2026-11-05 — Home dashboard previews and logo

**Prompt:** "Update the Home screen to include the missing elements from the Figma design" by adding notification, event, and organization-activity previews with isolated placeholder data, and replacing the text header with the existing logo asset.

**Files changed:**
- [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L1-L164), [../src/features/home/screens/HomeScreen.styles.ts](../src/features/home/screens/HomeScreen.styles.ts#L1-L136) — use the existing WUnified logo and add the notification entry point and dashboard/feed layout.
- [../src/features/home/components/HomeDashboardSections.tsx](../src/features/home/components/HomeDashboardSections.tsx#L1-L136), [../src/features/home/components/HomeDashboardSections.styles.ts](../src/features/home/components/HomeDashboardSections.styles.ts#L1-L166) — render notification, event, and organization activity previews.
- [../src/features/home/components/HomeNotificationsModal.tsx](../src/features/home/components/HomeNotificationsModal.tsx#L1-L50), [../src/features/home/components/HomeNotificationsModal.styles.ts](../src/features/home/components/HomeNotificationsModal.styles.ts#L1-L51) — show the notification list in a modal.
- [../src/features/home/homeDashboardMockData.ts](../src/features/home/homeDashboardMockData.ts#L1-L86) — isolate UI-only placeholder values from production APIs/hooks.
- [../src/features/home/screens/HomeScreen.test.tsx](../src/features/home/screens/HomeScreen.test.tsx#L1-L182) — cover the new dashboard previews and notification interaction.
- [../knowledge/architecture.md](../knowledge/architecture.md#L56-L62) — document placeholder data boundaries and future API replacement.

**Summary:** Added the requested Home dashboard previews with isolated mock data and reused the existing logo, design tokens, and Community Board implementation; no backend changes.

---

## 2026-11-05 — Home community board feed

**Prompt:** "Implement the Home screen based on the provided Figma design" using the
reorganized Community Board API/hooks and existing design tokens.

**Files changed:**
- [../src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L1-L115) — render the paginated board feed with refresh, pagination, and retry states.
- [../src/features/home/components/CommunityBoardPostCard.tsx](../src/features/home/components/CommunityBoardPostCard.tsx#L1-L162) — render board posts and load/create comments on demand.
- [../src/features/home/components/CreateCommunityPostModal.tsx](../src/features/home/components/CreateCommunityPostModal.tsx#L1-L116), [../src/features/home/components/CreateCommunityPostModal.styles.ts](../src/features/home/components/CreateCommunityPostModal.styles.ts#L1-L70) — provide a validated, keyboard-aware post composer.
- [../src/features/home/screens/HomeScreen.styles.ts](../src/features/home/screens/HomeScreen.styles.ts#L1-L76), [../src/features/home/components/CommunityBoardPostCard.styles.ts](../src/features/home/components/CommunityBoardPostCard.styles.ts#L1-L146) — style the dashboard and post cards with shared tokens.
- [../src/features/home/screens/HomeScreen.test.tsx](../src/features/home/screens/HomeScreen.test.tsx#L1-L168), [../src/features/home/components/CommunityBoardPostCard.test.tsx](../src/features/home/components/CommunityBoardPostCard.test.tsx#L1-L73) — cover feed states, post creation, and comments.
- [../knowledge/architecture.md](../knowledge/architecture.md#L56-L59) — document Home's Community Board responsibility and current text-only post data.

**Summary:** Replaced the static Home landing cards with a live Community Board feed using existing APIs/hooks and shared UI, without adding schema or dependencies.

---

## 2026-11-05 — Auth screen visual refresh

**Prompt:** "Rework the Login and Signup screens to match the provided design layout specifications as closely as possible" while keeping the redesign strictly visual and reusing `wunified-logo.png`. User approved a WUnified-token approximation because Figma MCP was unavailable.

**Files changed:**
- [../src/features/auth/screens/LoginScreen.tsx](../src/features/auth/screens/LoginScreen.tsx#L1-L112), [../src/features/auth/screens/SignupScreen.tsx](../src/features/auth/screens/SignupScreen.tsx#L1-L138) — add the existing logo and responsive scrollable form layout without changing auth handlers.
- [../src/features/auth/screens/AuthScreen.styles.ts](../src/features/auth/screens/AuthScreen.styles.ts#L1-L89) — share token-based form, logo, input, and button styling.
- [../src/features/auth/screens/AuthScreens.test.tsx](../src/features/auth/screens/AuthScreens.test.tsx#L1-L49) — verify retained fields, navigation callbacks, and validation.
- [../knowledge/design-system.md](../knowledge/design-system.md#L41-L43) — document the shared auth styling source.

**Summary:** Updated both auth screens with WUnified branding and shared design tokens while preserving authentication behavior.

---

## 2026-11-05 — Marketplace search relevance

**Prompt:** "As data and algorithms lead, replace the Marketplace search, which only
checked whether the whole query appeared as one substring, with relevance-ranked search.
Match each query word separately, tolerate typos (one typo for 4-7 letter words, two for
8 or more, none for short words), include listing descriptions at a low weight, and order
results by relevance with the Recommended score as a tie-breaker. Keep it explainable and
tested, evaluate it on the seed data, and document it in the knowledge base."

**Files changed:**
- [src/features/marketplace/search.ts](../src/features/marketplace/search.ts#L1-L166) —
  L9–25: `SEARCH_CONFIG` grades and field weights; L27–48: normalization and stop words;
  L50–74: optimal string alignment `editDistance` with early exit; L76–110: `matchTerm`
  grading; L112–137: weighted `relevanceScore` with AND semantics and a title phrase
  bonus; L139–166: `searchListings` and `rankSearchResults`.
- [src/features/marketplace/search.test.ts](../src/features/marketplace/search.test.ts)
  — 14 tests, including a regression test for a typo-limit bug found during development.
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L76-L91)
  — L76–91: category filter, then search; Recommended orders by relevance while
  searching.
- [knowledge/marketplace-search.md](../knowledge/marketplace-search.md) — new doc:
  grading, field weights, ordering, seed-data evaluation, limitations; linked from
  `knowledge/README.md`.

**Summary:** Search now matches words independently, grades exact, prefix, typo, and
inside-word matches, weights title above category, seller, and description, and orders by
relevance. On the seed data, queries such as "calclus", "calculus book", "textbok", and
"basketball tickets" went from 0 matches to correct results. Evaluation also showed that
typo matching inside descriptions caused false matches ("bike" matched "like"), so typos
are limited to the title, category, and seller fields.

---

## 2026-11-05 — Marketplace "Recommended" ranking v1

**Prompt:** "As data and algorithms lead, replace the Marketplace 'Recommended' sort, which
was only newest-first, with a real ranking algorithm. Score listings on listing quality
(photo, description, condition) and freshness with a 3-day half-life, then re-rank so a
single seller cannot fill the top of the page. Keep it explainable and fully tested, and
document the formula and its trade-offs in the knowledge base."

**Files changed:**
- [src/features/marketplace/ranking.ts](../src/features/marketplace/ranking.ts#L1-L118) —
  L8–31: `RANKING_CONFIG` weights; L33–55: `freshnessScore` (exponential decay) and
  `qualityScore`; L57–65: `scoreListing`; L71–118: deterministic tie-breaking and the
  greedy seller-diversity re-rank `rankRecommended`.
- [src/features/marketplace/ranking.test.ts](../src/features/marketplace/ranking.test.ts)
  — 11 tests: half-life math, each quality component, weighting, diversity, ties, edge
  cases.
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L87-L90)
  — L87–90: the Recommended sort uses `rankRecommended`.
- [knowledge/marketplace-ranking.md](../knowledge/marketplace-ranking.md) — new doc:
  formula, rationale, testing, limitations, next steps; linked from `knowledge/README.md`.

**Summary:** Recommended is now a content-based score (0.5 × quality + 0.5 × freshness)
followed by an MMR-style seller-diversity re-rank, computed on the client over the
already-loaded listings with no schema change. Verified against the local seed data,
where the re-rank visibly reorders listings. Personalization, a price-value signal, and
server-side scoring are documented next steps.

---

## 2026-11-04 — Realistic local seed data

**Prompt:** "As the team's data and algorithms lead, expand the local seed data so the app
looks realistic in demos and so ranking algorithms have meaningful data to test against.
Target the local Docker database only. Write a medium-sized, hand-written dataset using
real Wichita State places and organizations but fictional people: about 20 students, 60
marketplace listings across every category and status, a campus feed, clubs, events with
RSVPs, and chats. Give every listing a photo, and create a demo account that is
pre-populated with clubs, chats, and unread messages."

**Files changed:**
- [supabase/seed.sql](../supabase/seed.sql) — regenerated: 20 users (demo login
  `demo@example.test`), 60 listings (active, sold, reserved, archived), 30 text-only posts,
  59 comments, 7 clubs and 38 memberships, 15 events with 91 RSVPs, 12 chats with 42
  messages and unread cursors for the demo account. Original fixtures are kept verbatim.
  The end of the file re-stamps chat activity times so the inbox order is realistic.
- [supabase/seed-image-credits.md](../supabase/seed-image-credits.md) — attribution for
  all 60 openly licensed listing photos (CC BY, CC BY-SA, CC0), found through Openverse
  and Wikimedia Commons. Each was reviewed by eye: no identifiable people.
- [knowledge/local-dev.md](../knowledge/local-dev.md#L45-L51) — L45–51: what the seed
  contains and the demo login.

**Summary:** Replaced the minimal fixtures with a realistic WSU dataset that fills every
screen and gives ranking work real variety (prices, ages, categories, statuses, verified
and unverified sellers, comment counts). No schema changes: posts stay text-only until
post images arrive with the storage-bucket migration, which another teammate owns.
Validated on a fresh local database built from `main`'s migrations.

---

## 2026-11-04 — Chat conversation screen and Message seller

**Prompt:** "Add a conversation screen where users can read and send messages, make the
inbox rows open it, and update the marketplace 'Message seller' button so it opens (or
reuses) the listing's chat instead of only navigating to the chat tab. Back should still
work when a conversation is opened from a link."

**Files changed:**
- [src/features/chat/screens/ConversationScreen.tsx](../src/features/chat/screens/ConversationScreen.tsx)
  — message thread on `useChatMessages`, sending via `useSendChatMessage`, mark-read,
  older-page loading, error/retry, and a Back fallback to the inbox.
- [app/conversation/_layout.tsx](../app/conversation/_layout.tsx),
  [app/conversation/[chatId].tsx](../app/conversation/[chatId].tsx) — new signed-in route
  pushed above the tabs.
- [src/features/chat/screens/ChatScreen.tsx](../src/features/chat/screens/ChatScreen.tsx)
  — rows and channels open the conversation; the list reloads when the tab regains focus.
- [src/features/chat/presentation.ts](../src/features/chat/presentation.ts) —
  `mergeMessages`, which dedupes locally sent messages with reloaded ones.
- `src/features/chat/components/` — `MessageBubble`, `MessageComposer`.
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx)
  — "Message seller" calls `useCreateMarketplaceChat` and opens the chat, with an error
  message on failure.
- `assets/` — back and send icons. Tests: `MessageComposer.test.tsx`, `mergeMessages`.

**Summary:** Users can now open a chat and send messages, and Marketplace's "Message
seller" starts a real conversation. Messages are not realtime yet, so a reply appears when
the chat is reopened; noted as a backend follow-up. `tsc`, ESLint, Prettier, and tests
pass; verified rendering in the iOS simulator.

---

## 2026-11-04 — Chat inbox screen

**Prompt:** "Build the chat inbox from the Figma Chat screen as a guide, using the shared
design tokens so it stays consistent with the marketplace screens. Wire it to the existing
chat hooks rather than adding new data sources: a search bar, a channels row for club and
group chats, and a message list. Include loading, error, and empty states, accessible
labels, and tests."

**Files changed:**
- [src/features/chat/screens/ChatScreen.tsx](../src/features/chat/screens/ChatScreen.tsx)
  — inbox (search, Channels, Messages) on `useChatList`, with loading, error/retry, empty,
  no-results states and pull to refresh; styles in `ChatScreen.styles.ts`.
- [src/features/chat/presentation.ts](../src/features/chat/presentation.ts) — pure display
  helpers: chat names, avatars, subtitles, timestamps, and inbox grouping and search.
- `src/features/chat/components/` — `ChatAvatar`, `ChatSearchBar`, `ChannelItem`,
  `ChatInboxRow`.
- `assets/` — search, market, and compose icons exported from Figma as PNGs.
- Tests: `presentation.test.ts`, `ChatInboxRow.test.tsx`.

**Summary:** Replaced the chat placeholder with a working inbox built on the existing chat
hooks and shared tokens. The chat list API has no last-message preview or unread count,
so rows show the chat type and last activity time instead; noted as a backend follow-up.
Rows become tappable in the conversation-screen PR. `tsc`, ESLint, Prettier, and tests
pass; verified in the iOS simulator.

---

## 2026-11-04 — Storage buckets for user images

**Prompt:** "let's create a plan to create storage buckets so that users can upload pictures that can be used for profiles, posts, marketplace, etc so we can use the picture url columns in table to point to the images using the rls patterns defined in knowledge/rls-patterns.md" — then, decisions made along the way:
- `chat-media` is in scope, alongside `avatars`, `listing-images`, `post-images` and `club-images`.
- Image columns hold bucket-relative **paths**, not URLs (arrays hold `{path, contentType}`); legacy `https://` values still resolve.
- Users pick images with `expo-image-picker`.
- Add a `storage-api` container to the local Docker stack, behind the gateway.
- Extend to listings, community posts, clubs and chat media; the competing URL-based `board_posts.images` migration (cap 4) was dropped in favour of the shared path-based column (cap 5).
- Backend only: UI is built for avatar and listings; posts, club images and chat attachments are API-ready, with UI as follow-up.
- Upgrade to Expo SDK 58 for Expo Go testing; use `expo-crypto` because Hermes has no `globalThis.crypto`.

**Files changed:**
- [../supabase/migrations/20261105000100_create_storage_buckets.sql](../supabase/migrations/20261105000100_create_storage_buckets.sql#L1-L140) — buckets + storage.objects policies (avatars, listing-images, chat-media).
- [../src/lib/db/storage.ts](../src/lib/db/storage.ts#L1-L200) — StorageRepository and path builders.
- [../src/lib/pickImage.ts](../src/lib/pickImage.ts#L1-L30) — expo-image-picker wrapper.
- [../src/features/profile/api.ts](../src/features/profile/api.ts#L60-L95) — changeAvatar / getAvatarUrl; hooks.ts adds useAvatarUpload.
- [../docker-compose.yml](../docker-compose.yml#L85-L130), [../scripts/gateway/nginx.conf](../scripts/gateway/nginx.conf#L40-L50), [../scripts/db/init/00-bootstrap.sql](../scripts/db/init/00-bootstrap.sql#L30-L40) — local storage-api service, gateway route, roles/schema.
- [../knowledge/storage.md](../knowledge/storage.md), [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md) — docs and new Pattern 8.
- Phase 2 (listings, posts, clubs, chat): [../supabase/migrations/20261105000200_add_image_columns_and_buckets.sql](../supabase/migrations/20261105000200_add_image_columns_and_buckets.sql#L1-L150) — `post-images`/`club-images` buckets, `board_posts.images`, `clubs.logo/banner`, image count caps, chat media path check; [../src/lib/db/imagePaths.ts](../src/lib/db/imagePaths.ts#L1-L150) — shared pure helpers; repositories ([listings.ts](../src/lib/db/listings.ts), [board_posts.ts](../src/lib/db/board_posts.ts), [clubs.ts](../src/lib/db/clubs.ts), [chat.ts](../src/lib/db/chat.ts)) and feature APIs accept images; [ListingImagePicker.tsx](../src/features/marketplace/components/ListingImagePicker.tsx#L1-L110) and the profile "Change photo" button are the UI; Pattern 9 added.

**Summary:** Adds Storage buckets with RLS, a local storage-api container, a typed upload adapter, and upload flows for avatars, listings, community posts, clubs and chat media; new dependencies `expo-image-picker` and `expo-crypto`.
- Follow-up fix: [../src/lib/uuid.ts](../src/lib/uuid.ts#L1-L7) wraps `expo-crypto` because `globalThis.crypto.randomUUID()` threw in Expo Go (Hermes); used by `imagePaths.ts` and the listing/post APIs.

---

## 2026-11-05 — Club-first locking RPCs and generation-based hook settlement

**Prompt:** "Copilot re-reviewed PR #50 and still reported a lock-order inversion and stale hook state. Fix the two real issues: (1) a row-level BEFORE trigger locks the target membership before the club, while club deletion locks the club first and cascades to memberships, so a concurrent leaveClub and deleteClub (or last-owner cleanup against a promotion) can deadlock — move every client membership write (approve, reject, remove, role change, status change, leave) into security-definer RPCs that lock the club row first, drop the direct manager update/delete policies, keep the guard triggers as a backstop, and map P0002/28000 errors; (2) useClubResource and useClubPagedList track settlement by key text, so switching A to B and back to A before B settles shows loading false and a stale error, and hasMore can stay true after the page cursor is cleared — track settlement by a reset generation instead. Add regression tests, update the club/RLS docs, and verify against the local Supabase database, including a concurrent leave-versus-delete run."

**Files changed:**
- [../supabase/migrations/20261104000100_club_membership_mutation_functions.sql](../supabase/migrations/20261104000100_club_membership_mutation_functions.sql) — six club-first RPCs, grants, and dropped direct update/delete policies.
- [../src/lib/db/club_memberships.ts](../src/lib/db/club_memberships.ts) — membership mutations call the RPCs.
- [../src/lib/db/club_shared.ts](../src/lib/db/club_shared.ts) — maps `P0002` to `NOT_FOUND` and `28000` to `UNAUTHENTICATED`.
- [../src/types/database.ts](../src/types/database.ts) — hand-added RPC signatures.
- [../src/lib/db/clubTestClient.ts](../src/lib/db/clubTestClient.ts) and [../src/lib/db/club_memberships.test.ts](../src/lib/db/club_memberships.test.ts) — fake `rpc` and updated repository tests.
- [../src/features/clubs/useClubResource.ts](../src/features/clubs/useClubResource.ts), [../src/features/clubs/useClubPagedList.ts](../src/features/clubs/useClubPagedList.ts) and [../src/features/clubs/hooks.test.tsx](../src/features/clubs/hooks.test.tsx) — generation counter, `hasMore` gating, A→B→A regression tests.
- [../knowledge/clubs.md](../knowledge/clubs.md) and [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md) — document RPC locking.

**Summary:** Removes the leave/delete lock-order deadlock by locking the club before any membership write, and stops stale loading, error and `hasMore` state after rapid club switches.

## 2026-11-04 — Address club review findings

**Prompt:** "Address all six Copilot review findings for the clubs implementation: serialize owner-removing and other active-owner membership changes per club so concurrent owner departures cannot leave a club ownerless (including owner cleanup and club-chat ownership handling); reject join requests only when their status is still pending, separately from removing active members; hide paged-list and club-resource data from a previous key when loading a new key fails, while preserving same-key data on reload failure; classify a missing or expired auth session as unauthenticated while retaining the Supabase auth error as the cause; and reject owner/admin memberships inserted with pending status. Add regression tests, update the club/RLS documentation, and validate the changes against the local Supabase database and the project test, typecheck, and lint commands."

**Files changed:**
- [../supabase/migrations/20261103000300_serialize_club_owner_changes.sql](../supabase/migrations/20261103000300_serialize_club_owner_changes.sql#L1-L274) — serializes owner transitions and rejects elevated memberships unless active.
- [../src/lib/db/club_memberships.ts](../src/lib/db/club_memberships.ts#L261-L302) and [../src/features/clubs/api.ts](../src/features/clubs/api.ts#L89-L92) — delete join requests only while pending.
- [../src/features/clubs/useClubPagedList.ts](../src/features/clubs/useClubPagedList.ts#L12-L100) and [../src/features/clubs/useClubResource.ts](../src/features/clubs/useClubResource.ts#L8-L73) — hide results keyed to a previous club/filter after a failed key change.
- [../src/lib/db/club_shared.ts](../src/lib/db/club_shared.ts#L83-L101) — report absent users as unauthenticated while retaining the auth error as cause.
- [../src/lib/db/clubTestClient.ts](../src/lib/db/clubTestClient.ts#L10-L47), [../src/lib/db/club_memberships.test.ts](../src/lib/db/club_memberships.test.ts#L50-L100), [../src/features/clubs/api.test.ts](../src/features/clubs/api.test.ts#L90-L115), and [../src/features/clubs/hooks.test.tsx](../src/features/clubs/hooks.test.tsx#L125-L214) — add regression tests for the fixes.
- [../knowledge/clubs.md](../knowledge/clubs.md#L1-L68) and [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md#L165-L174) — document pending-only rejection, keyed hook data, and owner serialization.

**Summary:** Fixes all six club review findings, including database-level serialization against concurrent owner departures.

## 2026-11-03 — Clubs adapter, API, hooks and join-request migration

**Prompt:** "Plan and implement the database adapter, API, and hooks layer for the club tables, in one PR: managers approve join requests, only managers view memberships, a club is deleted when its last owner leaves, offset paging like community, name search and filters, as a new feature module."

**Files changed:**
- [../supabase/migrations/20261103000100_club_join_requests_and_ownership.sql](../supabase/migrations/20261103000100_club_join_requests_and_ownership.sql) — self-service pending join requests, role/status guard trigger, last-owner club deletion, owner-based club update/delete, chat-ownership guard exception.
- [../supabase/migrations/20261103000200_club_membership_role_hierarchy.sql](../supabase/migrations/20261103000200_club_membership_role_hierarchy.sql) — owner/admin/member hierarchy: admins manage plain members only, owners manage admins and members, nobody edits or removes another owner.
- [../src/lib/db/clubs.ts](../src/lib/db/clubs.ts), [../src/lib/db/club_memberships.ts](../src/lib/db/club_memberships.ts), [../src/lib/db/club_shared.ts](../src/lib/db/club_shared.ts), [../src/lib/db/index.ts](../src/lib/db/index.ts#L37-L61) — repositories, shared errors/paging, barrel exports; tests alongside.
- [../src/features/clubs/](../src/features/clubs/) — types, API, paged/resource/mutation hooks and tests.
- [../knowledge/clubs.md](../knowledge/clubs.md), [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md), [../knowledge/architecture.md](../knowledge/architecture.md), [../knowledge/README.md](../knowledge/README.md) — document the lifecycle, triggers and boundaries.

**Summary:** Adds the clubs data-access stack and the migration needed to support join requests with manager approval and last-owner deletion.
## 2026-11-04 — Design-system doc and Figma-aligned tokens

**Prompt:** "Connect to the team's WUnified Figma file through the Figma MCP server and
use it as a design reference for the React Native app. Compare the Figma color variables
and text styles against the existing tokens in `src/constants/colors.ts` and
`src/constants/typography.ts`, which a teammate is already using for the marketplace UI.
Document the Figma-to-code mapping in a new `knowledge/` doc, including any open
decisions, then add the missing tokens so new screens such as chat can be built from the
shared system. Keep the change additive so existing screens are not restyled."

**Files changed:**
- [knowledge/design-system.md](../knowledge/design-system.md#L1-L92) — L1–92: new doc
  mapping Figma colors, radius, and text styles to code tokens, plus open decisions
  (Inter in `Body/Strong`, `Label` vs `Typography.label`, `Price` weight, floating tab bar).
- [src/constants/colors.ts](../src/constants/colors.ts#L8-L27) — L8–10: `subtle` and `glass`
  colors; L21–27: new `Radius` scale.
- [src/constants/typography.ts](../src/constants/typography.ts#L20-L56) — L20–29:
  `sectionTitle`, `cardTitle`; L37–56: `bodyStrong`, `caption`, `badge`.
- [knowledge/README.md](../knowledge/README.md) and
  [knowledge/architecture.md](../knowledge/architecture.md#L107-L112) — link the new doc.

**Summary:** Documented how the Figma file maps onto the code tokens (existing colors
already match) and added the missing color, radius, and text-style tokens without
changing any existing value, so current screens are unaffected. `tsc`, ESLint, and
Prettier pass.

---

## 2026-10-30 — Fresh throwaway stack for integration tests

**Prompt:** "Create a script that always runs the integration tests on a throwaway stack, so they're always up to date and a stale local database never fails correct code."

**Files changed:**
- [../scripts/test/run-integration.js](../scripts/test/run-integration.js) — new: starts a fresh `wunified-test` Compose stack from `.env.example` on ports 55321/55322, runs the integration Jest project, always removes the stack.
- [../package.json](../package.json) — `test:integration` now runs the script; old behaviour kept as `test:integration:dev`.
- [../docker-compose.yml](../docker-compose.yml#L29-L33) — `DB_HOST_PORT` / `GATEWAY_HOST_PORT` override the published ports (defaults unchanged).
- [../.github/workflows/ci.yml](../.github/workflows/ci.yml#L40-L56) — `api-integration` runs the same script.
- [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md) — "Running them" rewritten; plus `globalSetup.js` hint, `README.md`, `knowledge/architecture.md`, `knowledge/local-dev.md`, `ai/skills/test-agent.md`.

**Summary:** Integration tests always run against the committed migrations and seed, identically on laptops and CI, without touching a developer's dev stack.

---

## 2026-10-30 — API integration test layer

**Prompt:** "Implement the API integration test layer described in `knowledge/testing-strategy.md`: a Jest `integration` project that runs every `src/lib/db` repository against the local Docker Compose stack as seeded users, covering RLS allow/deny cases, SQL functions, and triggers; an `api-integration` CI job; and the testing docs. Defer end-to-end tests."

**Files changed:**
- [../jest.config.js](../jest.config.js#L1-L65) and [../package.json](../package.json) — split into `unit` and `integration` Jest projects; add `test:integration`.
- [../src/test/integration/](../src/test/integration/clients.ts#L1-L85) — seed fixtures, per-user client helpers, env loading, fail-fast stack health check.
- [../src/lib/db/listings.int.test.ts](../src/lib/db/listings.int.test.ts), [board_posts.int.test.ts](../src/lib/db/board_posts.int.test.ts), [profiles.int.test.ts](../src/lib/db/profiles.int.test.ts), [chat.int.test.ts](../src/lib/db/chat.int.test.ts) — 34 integration tests.
- [../src/lib/db/listings.ts](../src/lib/db/listings.ts#L67-L188), [board_posts.ts](../src/lib/db/board_posts.ts#L196), [profiles.ts](../src/lib/db/profiles.ts#L1-L95) — injectable client; signed-out `getUser()` now maps to `UNAUTHENTICATED` / `null` instead of a database error (bugs found by the new tests).
- [../.env.example](../.env.example#L19-L40) — re-signed demo `ANON_KEY` / `SERVICE_ROLE_KEY` with `JWT_SECRET` (the old keys broke every signed-out request and expired 2027-01).
- [../.github/workflows/ci.yml](../.github/workflows/ci.yml#L40-L64) — new `api-integration` job.
- [../knowledge/testing-strategy.md](../knowledge/testing-strategy.md) (new), plus testing pointers in `AGENTS.md`, `.github/copilot-instructions.md`, the PR template, `README.md`, `ai/skills/test-agent.md`, and `knowledge/` architecture, auth, error-handling, feature-module, RLS, and local-dev docs.

**Summary:** Adds a real-backend test layer so schema, RLS, and repository regressions fail the PR; it caught and fixed three latent bugs on its first run.

---

## 2026-10-08 — Chat review follow-up fixes

**Prompt:** "Fully address the remaining chat review findings: demote a club-chat owner before checking or promoting an active successor so the departing member cannot remain a stale owner; update chat activity when a message is inserted and order the capped list by that activity; apply chat-type filtering in PostgREST before the cap; classify missing/expired auth as unauthenticated; and guard chat mutation submissions against concurrent duplicates. Add focused regression tests and document the database behavior."

**Files changed:**
- [../supabase/migrations/20261008000100_preserve_club_chat_ownership.sql](../supabase/migrations/20261008000100_preserve_club_chat_ownership.sql) — demotes the departing owner transactionally, promotes an active chat participant or rolls back.
- [../supabase/migrations/20261008000200_update_chat_activity_on_message.sql](../supabase/migrations/20261008000200_update_chat_activity_on_message.sql) — advances parent chat activity on message insert.
- [../src/lib/db/chat.ts](../src/lib/db/chat.ts) and [../src/lib/db/chat.test.ts](../src/lib/db/chat.test.ts) — filter and order chat rows before the cap, classify auth failures, and cover adapter behavior.
- [../src/features/chat/hooks.ts](../src/features/chat/hooks.ts) and [../src/features/chat/hooks.test.tsx](../src/features/chat/hooks.test.tsx) — block duplicate concurrent submissions and test pending-request behavior.
- [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md) and [../knowledge/architecture.md](../knowledge/architecture.md) — record ownership, activity, and list-ordering contracts.

**Summary:** Closes the remaining chat review findings around inactive owners, activity ordering, capped type-filtered lists, auth errors, and concurrent mutation requests.

---

## 2026-10-08 — Club chat ownership and filter state

**Prompt:** "Implement the club-chat ownership handoff and stale chat-list fixes we agreed on: when a club chat owner is suspended or removed from the club, transfer ownership only to an active participant in that chat, and reject the membership change if no eligible successor exists so club managers do not gain access to private chat content. When the chat-type filter changes, hide results from the previous filter and keep the list loading until results for the new filter arrive. Add focused regression coverage and update the relevant security and architecture documentation."

**Files changed:**
- [../supabase/migrations/20261008000100_preserve_club_chat_ownership.sql](../supabase/migrations/20261008000100_preserve_club_chat_ownership.sql#L1-L78) — hands ownership to an eligible active chat participant before club membership suspension/removal, or rejects the change when no successor exists.
- [../src/features/chat/hooks.ts](../src/features/chat/hooks.ts#L57-L143) and [../src/features/chat/hooks.test.tsx](../src/features/chat/hooks.test.tsx#L61-L102) — associate chat-list results with their filter and cover filter changes while requests are pending.
- [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md#L147-L153) and [../knowledge/architecture.md](../knowledge/architecture.md#L47-L54) — document the club-chat ownership lifecycle.
- [../ai/AI_LOG.md](../ai/AI_LOG.md) — this entry.

**Summary:** Prevents club membership changes from stranding club-chat ownership and prevents chat lists from showing results for a previous filter.

---

## 2026-10-08 — Community hook race fixes

**Prompt:** "Let's go ahead and implement our plan to fix the race conditions in the
community posts."

**Files changed:**
- [../src/features/community/hooks.ts](../src/features/community/hooks.ts#L14-L184) — feed refresh ownership, pagination locking, stale-request cleanup, and duplicate mutation-submit prevention.
- [../src/features/community/comments.hooks.ts](../src/features/community/comments.hooks.ts#L9-L161) — reset post-scoped state on selection changes and prevent stale pagination cleanup from clearing a newer request.
- [../src/features/community/hooks.test.tsx](../src/features/community/hooks.test.tsx#L1-L220) — deferred-promise coverage for refresh/pagination overlap, post switching, collapse state, and duplicate submits.
- [../knowledge/feature-module-structure.md](../knowledge/feature-module-structure.md#L170-L190) — adds the reusable async request-ownership guideline.
- [../ai/AI_LOG.md](../ai/AI_LOG.md) — this entry.

**Summary:** Made refresh and pagination state request-owned, reset comment state across post changes, serialized mutation submits, and added regression coverage for the confirmed races.

---

## 2026-10-07 — Chat client data layer

**Prompt:** "Implement a typed chat database adapter and feature API/hooks over the
existing chat schema. List the signed-in user's conversations with public participant
details, search other users by username and select them without exposing UUIDs, load
messages with stable cursor pagination, create direct/group/club/marketplace chats
through the trusted RPCs, send authenticated text/media messages, and expose owner
invite, eligible leave/remove/role, and mark-read operations. Add focused repository,
API, and hook tests."

**Files changed:**
- [../src/lib/db/chat.ts](../src/lib/db/chat.ts#L1-L510) and [../src/lib/db/index.ts](../src/lib/db/index.ts#L1-L38) — typed repository queries, public username-prefix lookup, keyset message paging, trusted RPC wrappers, Auth-derived message sender, lifecycle operations, validation, and error mapping.
- [../src/features/chat/types.ts](../src/features/chat/types.ts#L1-L48), [../src/features/chat/api.ts](../src/features/chat/api.ts#L1-L122), [../src/features/chat/hooks.ts](../src/features/chat/hooks.ts#L1-L318), and [../src/features/chat/index.ts](../src/features/chat/index.ts#L1-L49) — feature DTOs, username-search boundary, chat/message/mutation hooks, and public exports.
- [../src/lib/db/chat.test.ts](../src/lib/db/chat.test.ts#L1-L38) — repository input and short-username-query validation.
- [../src/features/chat/api.test.ts](../src/features/chat/api.test.ts#L1-L134) and [../src/features/chat/hooks.test.tsx](../src/features/chat/hooks.test.tsx#L1-L151) — API delegation/search/error-context and hook pagination, stale-selection, mutation-state, and username-search tests.
- [../knowledge/architecture.md](../knowledge/architecture.md#L47-L52) and [../knowledge/architecture.md](../knowledge/architecture.md#L153-L160) — records the implemented chat data boundary and notes that only the screen remains temporary.

**Summary:** Replaced canned chat messages with a typed, RLS-backed client data layer for conversations and messages, including username-based participant discovery, all four chat creation paths, keyset history, membership actions, and focused tests. The disposable test screen is excluded from the retained changes and must be removed before pushing.

---

## 2026-10-07 — Chat tables and membership RLS

**Prompt:** "Implement the planned `chats`, `chat_members`, and `chat_messages` schema
with auth-backed UUID references and RLS. Support direct, group, club, and marketplace
chat types; member-only reads; owner-only invites forced to member; self read pointers;
sender-owned soft deletion; active club-member and listing buyer/seller checks; unique
direct chats per unordered pair; and safe owner succession. Allow group/club leave and
member removal, while keeping direct/marketplace participants fixed until membership
archival is modeled. Keep chat client API/UI wiring out of scope, add deterministic
local fixtures for each chat type, regenerate database types, update security/architecture
docs, and record the retained changes in the AI log."

**Files changed:**
- [../supabase/migrations/20261007000100_create_chat_tables.sql](../supabase/migrations/20261007000100_create_chat_tables.sql#L1-L568) — creates chat tables, indexes, constraints, scoped RLS, column grants, trusted creation/member-management RPCs, and soft-delete enforcement.
- [../supabase/migrations/20261007000200_fix_chat_last_owner_guard.sql](../supabase/migrations/20261007000200_fix_chat_last_owner_guard.sql#L1-L37) — fixes the PL/pgSQL `CURRENT_ROLE` name collision in the last-owner leave guard.
- [../supabase/migrations/20261007000300_preserve_fixed_chat_participants.sql](../supabase/migrations/20261007000300_preserve_fixed_chat_participants.sql#L1-L98) — prevents leaving/removing participants from direct and marketplace chats until an archived/left membership state exists.
- [../supabase/seed.sql](../supabase/seed.sql#L1-L243) — adds deterministic club, four chat-type, member, message, media, and same-chat read-pointer fixtures.
- [../src/types/database.ts](../src/types/database.ts#L83-L226) and [../src/types/database.ts](../src/types/database.ts#L566-L615) — regenerated chat table, relationship, and RPC types from the local migrated schema.
- [../knowledge/rls-patterns.md](../knowledge/rls-patterns.md#L1-L153), [../knowledge/architecture.md](../knowledge/architecture.md#L42-L57), [../knowledge/architecture.md](../knowledge/architecture.md#L150-L160), [../knowledge/local-dev.md](../knowledge/local-dev.md#L42-L49) — document membership RLS, fixed participant behavior, schema/client status, and local fixtures.

**Summary:** Added the persistent chat schema and trusted membership lifecycle with chat-scoped RLS, generated types, and repeatable local fixtures; client chat API/UI wiring remains a separate task.

---

## 2026-10-08 — Connect Marketplace UI to listing backend

**Prompt:** "Integrate the Marketplace screen with the existing backend access layer and replace the listing-creation placeholder with a working listing form."

**Files changed:**
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx) — replaces sample listings with hook data, adds loading/error/empty states, backend filters, recent listings, and the create sheet flow.
- [src/features/marketplace/components/CreateListingForm.tsx](../src/features/marketplace/components/CreateListingForm.tsx) — adds validated listing fields, category selection, saving state, and server-error display.
- [src/features/marketplace/components/CreateListingForm.styles.ts](../src/features/marketplace/components/CreateListingForm.styles.ts) — keeps the form presentation styles separate from form behavior.
- [src/features/marketplace/listingForm.ts](../src/features/marketplace/listingForm.ts) — validates and converts form values to the feature API input.
- [src/features/marketplace/presentation.ts](../src/features/marketplace/presentation.ts) — safely maps listing DTOs, categories, seller identity, and JSON images for display.
- [src/features/marketplace/api.ts](../src/features/marketplace/api.ts) — rejects unsupported repository category/status values instead of casting.
- [src/features/marketplace/types.ts](../src/features/marketplace/types.ts) — centralizes database-supported category and status values.
- [src/features/marketplace/hooks.ts](../src/features/marketplace/hooks.ts) — exposes create-error reset for a fresh form session.
- [knowledge/architecture.md](../knowledge/architecture.md) — records the live Marketplace repository integration and category/condition constraints.
- [src/features/marketplace/api.test.ts](../src/features/marketplace/api.test.ts), [src/features/marketplace/presentation.test.ts](../src/features/marketplace/presentation.test.ts), [src/features/marketplace/listingForm.test.ts](../src/features/marketplace/listingForm.test.ts), [src/features/marketplace/hooks.test.ts](../src/features/marketplace/hooks.test.ts), [src/features/marketplace/components/CreateListingForm.test.tsx](../src/features/marketplace/components/CreateListingForm.test.tsx) — cover DTO guards/mapping, form validation, and create outcomes.

**Summary:** Connected Marketplace browsing and listing creation to the existing repository/hooks, respecting supported categories, optional condition, and JSON image data.

## 2026-10-08 — Extract Marketplace reusable components

**Prompt:** "Refactor the Marketplace screen to extract two reusable UI components: a MarketplaceListingCard and an IconButton."

**Files changed:**
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L440) — delegates both listing variants and toolbar icon actions to reusable components while retaining screen state and navigation.
- [src/features/marketplace/components/MarketplaceListingCard.tsx](../src/features/marketplace/components/MarketplaceListingCard.tsx#L1-L190) — adds the feature-owned trending and grid card variants.
- [src/features/marketplace/components/MarketplaceListingCard.test.tsx](../src/features/marketplace/components/MarketplaceListingCard.test.tsx#L1-L43) — tests card content, listing presses, and favorite callbacks.
- [src/components/IconButton.tsx](../src/components/IconButton.tsx#L1-L38) — adds a shared accessible image button.
- [src/components/IconButton.test.tsx](../src/components/IconButton.test.tsx#L1-L18) — tests accessibility and press handling.
- [src/features/marketplace/index.ts](../src/features/marketplace/index.ts#L1-L9) — exports the Marketplace card and its display type.
- [knowledge/feature-module-structure.md](../knowledge/feature-module-structure.md#L20-L91) — documents feature-owned components versus shared UI primitives.

**Summary:** Extracted the Marketplace's repeated card and icon-button UI, preserving visual variants and keeping state and navigation in the screen.

## 2026-10-08 — Load primary fonts and apply Marketplace typography

**Prompt:** "refactor UI using the new primary fonts"

**Files changed:**
- [app/_layout.tsx](../app/_layout.tsx#L1-L85) — loads DM Sans and Poppins before routes render.
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L790) — applies shared font roles to marketplace controls, listing text, prices, and details.
- [src/constants/typography.ts](../src/constants/typography.ts#L1-L47) — provides shared typography tokens consumed by the screen.
- [knowledge/architecture.md](../knowledge/architecture.md#L89-L101) — documents the typography token and root font-loading boundary.
- [package.json](../package.json) — adds Expo font runtime and DM Sans/Poppins font assets.

**Summary:** Installed and loaded the primary DM Sans/Poppins fonts globally, then applied the typography system to the Marketplace without changing its tuned layout.

## 2026-10-08 — Marketplace browse redesign

**Prompt:** "rework this marketplace screen with dummy data and the new color scheme"

**Files changed:**
- [src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L754) — replaces the light list/filter layout with a dark, image-led marketplace using interactive sample listings.

**Summary:** Reworked the marketplace around searchable listings, category selection, sorting, favorites, and a seller contact detail sheet using the app's existing color tokens.

## 2026-10-07 — Add Home tab

**Prompt:** "add a tab titled home to the bottom bar and include another home screen with it"

**Files changed:**
- [app/(tabs)/_layout.tsx](../app/%28tabs%29/_layout.tsx#L20-L25) — registers Home before Marketplace.
- [app/(tabs)/home.tsx](../app/%28tabs%29/home.tsx#L1-L3) — adds the Home tab route.
- [src/features/home/index.ts](../src/features/home/index.ts#L1) — exports the screen from the feature module.
- [src/features/home/screens/HomeScreen.tsx](../src/features/home/screens/HomeScreen.tsx#L1-L75) — adds the Home landing screen and Marketplace/Community shortcuts.
- [knowledge/architecture.md](../knowledge/architecture.md#L49-L68) — documents the Home feature and tab route.

**Summary:** Added a dedicated Home tab and landing screen while preserving the existing Marketplace tab.

## 2026-09-11 — Phase 7 merge verification and v0.1.0-alpha tag

**Prompt:** "Verify `main` is green with every Phase 1–6 PR merged, tag `v0.1.0-alpha`,
and push the tag — the exact commit the live demo runs against. Confirm no Phase 0–6 PRs
(branch-protection docs, lint/test/commitlint, docker-compose, migrations/rollback/seed,
`src/lib/db` + marketplace wiring, CI workflow, README/onboarding/AI usage log) are still
open, confirm merged PRs have green CI, pull a clean `main`, confirm the latest commit's
CI run is green (`quality`, `secret-scan`, `migration-smoke`), then sanity-run `npm ci`,
typecheck/lint/format/test, and a `docker compose up`/`down -v` cycle locally on that
commit before tagging. Create an annotated tag with a scope summary, push it, and
optionally cut a GitHub Release. No code changes — verification and tagging only."

**Files changed:**
- [ai/AI_LOG.md](../ai/AI_LOG.md) — this entry

**Summary:** Confirmed zero open PRs and green CI (`quality`, `secret-scan`,
`migration-smoke`) on `main`'s HEAD; reran the full local check suite and a docker
compose up/down cycle on that commit; tagged it `v0.1.0-alpha` and pushed the tag.

---

## 2026-10-07 — Community board data and local fixtures

**Prompt:** "Implement community board-post and comment data access using a single
`src/lib/db/board_posts.ts` repository, with typed DTOs, validated inputs, bounded
offset pagination, deterministic ordering, and explicit repository errors. List posts
newest first (20 per page by default) and load each post's comments separately,
oldest first (30 per page by default); cap requested page sizes at 100 and report
whether another page exists. Batch-load display identity fields from `public_profiles`
for returned authors because board foreign keys reference private `profiles`; do not
join or expose private profiles. Derive author IDs from the authenticated Supabase
user for creates, trim and reject empty post/comment text, and leave RLS as the
authorization boundary. Add community feature types, API translation, feed and
per-post comment pagination hooks, independent create-mutation state, barrel exports,
and focused API tests. Seed five deterministic posts with comments authored by the
existing local test users, make the seed safe to reapply, document the local fixtures
and public-author boundary, and record changes in the AI log."

**Files changed:**
- [../supabase/seed.sql](../supabase/seed.sql#L1-L233) — adds five deterministic community posts and eleven comments authored by the existing local test users; safe to reapply by ID.
- [../knowledge/local-dev.md](../knowledge/local-dev.md#L40-L46) — documents community fixtures in the local seed.
- [../src/lib/db/board_posts.ts](../src/lib/db/board_posts.ts#L1-L327) — typed post/comment queries, pagination, public author lookups, authenticated creates, DTO mapping, row validation, and repository errors.
- [../src/lib/db/index.ts](../src/lib/db/index.ts#L1-L31) — exports the board repository and DTO contracts.
- [../src/features/community/types.ts](../src/features/community/types.ts#L1-L24), [../src/features/community/api.ts](../src/features/community/api.ts#L1-L57), [../src/features/community/hooks.ts](../src/features/community/hooks.ts#L1-L149), [../src/features/community/comments.hooks.ts](../src/features/community/comments.hooks.ts#L1-L122), [../src/features/community/index.ts](../src/features/community/index.ts#L1-L16) — community contracts, API delegation, pagination/mutation hooks, and public exports.
- [../src/features/community/api.test.ts](../src/features/community/api.test.ts#L1-L83) — API delegation, pagination, input mapping, and error-context tests.
- [../knowledge/feature-module-structure.md](../knowledge/feature-module-structure.md#L168-L170) — documents the board query and public-author boundary.

**Summary:** Added paginated board post/comment access with session-derived writes, public author metadata, focused API tests, and deterministic local fixtures.

---

## 2026-09-10 — Single-command local orchestration (Phase 2)

**Prompt:** "Phase 2 — Single-command local orchestration. From a fresh clone,
`cp .env.example .env && docker compose up` must bring up the complete local stack —
Postgres (migrated + seeded), a REST API backend, auth, and the Expo web frontend —
with no other manual steps; `docker compose down -v` fully resets it. Deliverables:
(1) root `docker-compose.yml` with every image pinned — `db` (supabase/postgres),
`auth` (gotrue, owns/migrates the auth schema), `rest` (postgrest on the public
schema), one-shot `migrate` applying `supabase/migrations/*.sql` then `supabase/seed.sql`
(may not exist yet) in lexical order via `psql -v ON_ERROR_STOP=1`, `web` built from a
local `Dockerfile.dev`, optional `studio`. Healthchecks on db/auth/rest; ordering so
`migrate` gates on `auth.users` existing and `rest`/`web` gate on `migrate` finishing;
`migrate` re-run safe or documented reset-only; `web` uses a named `node_modules`
volume + source bind mount + `EXPO_PUBLIC_SUPABASE_*` + `REACT_NATIVE_PACKAGER_HOSTNAME`.
(2) `Dockerfile.dev` (Node 20, `npm ci`, expose 8081). (3) `.dockerignore`. (4) expand
`.env.example` with well-known non-secret local defaults so `up` works unedited; keep
`.env` git-ignored. (5) thin `dev:up/down/reset/logs` wrappers. (6) docs — README
Getting Started, a `knowledge/` local-orchestration section, `AGENTS.md` ⇄
`.github/copilot-instructions.md` sync. Additive to the existing Supabase CLI workflow;
no application code changes; minimal diff."

**Files changed:**
- [../docker-compose.yml](../docker-compose.yml) — new: `db` / `auth` / `migrate` /
  `rest` / `gateway` / `web` services + profile-gated `meta` + `studio`; pinned tags;
  healthchecks on db/auth/rest; `depends_on` ordering (auth→db healthy, migrate→auth
  healthy, rest+web→migrate completed). Adds a small nginx `gateway` on `:54321`
  (routes `/auth/v1/*`→auth, else→rest) because `@supabase/supabase-js` needs one
  origin — the brief's `rest:54321` is served through it. `db` uses plain
  `postgres:15-alpine` (the `supabase/postgres` image self-bootstraps in a way that
  needs its full self-hosting mount and fails otherwise).
- [../Dockerfile.dev](../Dockerfile.dev) — new: `node:20.19.4-bookworm-slim` (bumped
  from `.18.1` once the container flagged it as below Expo's minimum), `npm ci`,
  `EXPOSE 8081`, CMD `npx expo start --web --host lan`.
- [../.dockerignore](../.dockerignore) — new: `node_modules`, `.expo`, `.git`,
  `coverage`, `dist`, `*.log`.
- [../scripts/db/apply.sh](../scripts/db/apply.sh) — new: waits for `auth.users`,
  applies migrations then seed (if present) in lexical order with
  `ON_ERROR_STOP=1 --single-transaction`, records each in `public._compose_migrations`
  so plain re-`up` is a no-op (full re-seed = `down -v`).
- [../scripts/db/init/00-bootstrap.sql](../scripts/db/init/00-bootstrap.sql) — new:
  creates the Supabase-compatible roles (`anon`, `authenticated`, `service_role`,
  `authenticator`, `supabase_auth_admin`), the `auth` schema, the `auth.uid()` /
  `auth.role()` / `auth.jwt()` / `auth.email()` helpers, and the `public` schema grants
  the RLS policies rely on (mounted into the db image's initdb.d). `supabase_auth_admin`
  also gets `search_path = auth, public` — GoTrue's runtime queries (unlike its
  migrations) aren't schema-qualified and fail to find `auth.identities` etc. without it.
- [../scripts/gateway/nginx.conf](../scripts/gateway/nginx.conf) — new: the
  `/auth/v1`→gotrue, `*`→postgrest routing + `/healthz`.
- [../scripts/gateway/cors.conf](../scripts/gateway/cors.conf) — new: CORS handling
  shared by every gateway location — reflects `Origin` and the browser's requested
  headers, and answers the preflight `OPTIONS` itself. Duplicates the `add_header`s
  inside the `if ($request_method = OPTIONS)` block, not just outside it — nginx
  doesn't inherit `add_header` into an `if` that sets its own, so the first version
  silently shipped preflight responses with no CORS headers at all.
- [../.env.example](../.env.example#L1-L40) — expanded: Postgres creds, `JWT_SECRET`,
  `ANON_KEY`, `SERVICE_ROLE_KEY`, `GOTRUE_*`, `EXPO_PUBLIC_SUPABASE_*` — all set to the
  published Supabase demo values (local-only) so `up` works with zero edits.
- [../.gitignore](../.gitignore#L34-L36) — ignore `.env` (keeps `.env.example` tracked).
- [../package.json](../package.json#L19-L22) — `dev:up` / `dev:down` / `dev:reset` /
  `dev:logs` scripts (thin `docker compose` wrappers).
- [../README.md](../README.md) — "Getting Started" rewritten: single-command quickstart,
  service/port table, `dev:reset` wipe, first-run time note, Supabase-CLI-as-alternative.
- [../knowledge/local-dev.md](../knowledge/local-dev.md) — new: per-container reference,
  the migrate/seed flow, why the gateway exists, mapping to the
  UI→feature→`src/lib/db`→Supabase contract, caveats.
- [../knowledge/architecture.md](../knowledge/architecture.md#L201-L220) — new "Local
  orchestration (Docker Compose)" section before Change Management.
- [../AGENTS.md](../AGENTS.md#L38-L43) +
  [../.github/copilot-instructions.md](../.github/copilot-instructions.md#L38-L43) —
  repo-structure table: `supabase/` row updated + `docker-compose.yml` / `scripts/db/`
  rows added (files kept byte-identical).
- [../knowledge/guides/quickstart.md](../knowledge/guides/quickstart.md#L1-L10) —
  one-command note at the top pointing to `local-dev.md`.

**Summary:** Added a root `docker-compose.yml` (+ `Dockerfile.dev`, `.dockerignore`,
`scripts/db/apply.sh`, an nginx gateway + CORS config, expanded `.env.example`) that
stands up Postgres + GoTrue + PostgREST + Expo web with `cp .env.example .env &&
docker compose up` and resets with `down -v`, plus `dev:*` npm wrappers and
README/knowledge/AGENTS docs. Additive to the Supabase CLI workflow; no app code
touched. Debugged live against a real Docker daemon through several rounds: swapped
`db` from `supabase/postgres` to plain `postgres` (the former's own role/schema
bootstrap needs its full self-hosting mount and failed on its own), added the
`search_path` fix on `supabase_auth_admin`, fixed the `rest`/`gateway` healthchecks
(BusyBox `wget --spider` isn't reliable; PostgREST's image has no curl/wget at all —
used a `bash /dev/tcp` probe against its admin `/ready`), added `BROWSER=none` to stop
Expo's `spawn xdg-open ENOENT` crash loop in the container (not `CI=1`, which disables
Metro's watch mode and breaks hot reload), and built out the gateway's CORS handling
(reflects `Origin` + requested headers; the preflight `OPTIONS` needs its own complete
`add_header` set — see file note above). Verified end-to-end in the browser: all
services healthy, `migrate` exits 0, `\dt public.*` shows the migrated schema, REST and
auth respond through the gateway, and signup in the browser creates a session and a
`public.profiles` row via the trigger. `npm run format:check` / `lint` / `typecheck` /
`test:ci` all exit 0 (11/11 tests).
## 2026-09-10 — Profile stats row and empty posts section

**Prompt:** "Add two presentation-only sections to
src/features/profile/screens/ProfileScreen.tsx. No new data sources, no new hooks, no
other files. Colors from Colors only. 1. STATS ROW inside the header card, below the WSU
Verified badge: three equal columns ('Connections', 'Posts', 'Saved'), count at 20pt
weight 700 Colors.text above a 12pt Colors.textMuted label, all counts hardcoded to 0
with a TODO to replace them once the follows and posts tables exist. 2. POSTS SECTION
below the details card, 24px gap: 'Posts' header at 18pt weight 700, then a
Colors.surface card (radius 24, padding 32, centered) with 'No posts yet' (15pt weight
600 Colors.textDim) and 'Posts you share will show up here.' (13pt Colors.textMuted).
Keep the 32px bottom padding. Run `npx tsc --noEmit`."

**Files changed:**
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L41)
  — L41: `STAT_LABELS` constant driving the three stat columns.
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L268-L298)
  — L268–276: TODO comment + hardcoded-zero stats row in the header card; L292–298:
  "Posts" header and empty-state card between the details card and actions.
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L422-L539)
  — `emptyPosts*`, `sectionHeading`, `stat*` styles, inserted alphabetically.

**Summary:** Placeholder stats row and empty posts section on the profile screen; no
data or behavior changes. Stats row sits 20px below the badge (card padding keeps it
24px from the bottom edge), and the posts section sits above the Edit/Sign out actions.
`tsc --noEmit` passes; not yet checked on a device.

---

## 2026-09-10 — Profile screen card-based restyle

**Prompt:** "Restyle src/features/profile/screens/ProfileScreen.tsx to a modern
card-based layout. Presentation only — do not change hooks, data flow, or behavior. Do
not edit any other file. All colors from Colors, no hardcoded hex. Display state: a
top-anchored ScrollView inside SafeAreaView, 20px horizontal padding. Header card
(Colors.surface, radius 24, padding 24) with an 88x88 avatar — Image when avatar is set,
otherwise a Colors.primary circle with the uppercased initial — then display_name,
@username, and a solid WSU Verified pill only when verified. Details card (radius 24,
padding 20) with Username / Member since (toLocaleDateString('en-US', { month: 'long',
year: 'numeric' })) / Status rows, each with a 36x36 Colors.primary glyph chip, label on
the left, right-aligned value, and 1px separators between rows. Actions: 'Edit profile'
primary pill and 'Sign out' quiet outline pill, minHeight 52, 32px bottom padding. Edit
form: fields in the same surface card with an 'Edit profile' heading, inputs radius 12,
Save as primary pill and Cancel as outline pill. Keep accessibility labels, 44pt touch
targets, loading/error states, and the alphabetized StyleSheet. Run `npx tsc --noEmit`."
(Replaced an earlier same-day pass that top-anchored the screen with a divider and made
Edit profile the primary action.)

**Files changed:**
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L1-L63)
  — L1–12: added `Image` and `SafeAreaView` imports; L33–39: en-US `formatMemberSince`;
  L41–63: new in-file `DetailRow` with accessibility-hidden glyph chip.
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L160-L295)
  — L160–240: edit form wrapped in a surface card with heading and pill actions;
  L242–295: header card, details card, and pill actions.
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L297-L486)
  — L297–486: alphabetized card, row, pill, and avatar styles (Colors tokens only).

**Summary:** Presentation-only restyle of the profile screen into header and details
cards with pill buttons; hooks, state, and behavior unchanged. Inputs use
`Colors.background` so they stand out on the surface card, and a remote avatar shows a
neutral circle while loading. `tsc --noEmit` passes; not yet checked on a device. File
is now ~486 lines — splitting DetailRow, the header card, and the edit form into
components is a suggested follow-up.

---

## 2026-09-10 — Fix "Profile not found" flash on profile first load

**Prompt:** "Fix the 'Profile not found' flash on first load in
src/features/profile/screens/ProfileScreen.tsx. Do not modify any other file. The local
`profile` state starts null and is only populated by a useEffect, which runs after
render, so the !profile branch renders the empty state for a frame. Derive the displayed
record instead: `const current = profile ?? loadedProfile;`. Use `current` for the
empty-state check and the display branch (heading, @username, wsu_verified badge,
startEditing). Keep setProfile(saved) in handleSave. Update the why-comment to explain
that local state only holds post-save records, with the loaded profile as fallback. Run
`npx tsc --noEmit`. Revert src/features/auth/SessionProvider.tsx to origin/main — it was
out of scope for this PR."

**Files changed:**
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L36-L40)
  — L1: dropped `useEffect` import; L36–40: rewrote why-comment, added
  `current = profile ?? loadedProfile`, removed the seeding effect.
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L76-L214)
  — L76: empty-state check uses `current`; L88–101: renamed shadowing helper params to
  `record` / `values`; L202–214: display branch reads from `current`.
- `src/features/auth/SessionProvider.tsx` — reverted to `origin/main` (drops the
  out-of-scope stale-refresh-token handling).

**Summary:** The profile view now falls back to the loaded record during render instead
of waiting for an effect, removing the one-frame empty-state flash; local state holds
only saved records. `tsc --noEmit` passes. The stale-refresh-token fix should return in
its own PR.

---

## 2026-09-10 — Profile screen view and edit mode

**Prompt:** "Implement ProfileScreen in src/features/profile/screens/ProfileScreen.tsx.
Only edit the screen file — do NOT modify types.ts, api.ts, hooks.ts, index.ts, or
src/lib/db/profiles.ts. Use useCurrentProfile() and useProfileMutation() from '../hooks';
never call Supabase or lib/db from the screen. Render a centered ActivityIndicator while
loading, the load error message alone on failure, and an empty state when no profile
exists. On success show display_name, @username, and a 'WSU Verified' badge only when
wsu_verified is true (wsu_verified/created_at/updated_at read-only). 'Edit profile'
switches to TextInputs for username, display_name, and avatar URL seeded from the
profile. Save trims and locally blocks empty username/display_name, calls
updateProfile({ username, display_name, avatar }), disables while saving, overwrites
local profile state with the returned record and exits edit mode on success, or stays in
edit mode showing the mutation error above the form. Keep the sign-out button. Hold a
local useState seeded from the hook's profile via useEffect. Match AGENTS.md: StyleSheet
at the bottom with alphabetized keys, colors only from constants/colors, WHY comments,
strict TS, 44pt touch targets, accessible labels."

**Files changed:**
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L31-L224)
  — L31–47: hook wiring + local profile/form/validation state; L49–99: loading, load
  error, and not-found states; L101–126: trimmed local validation + save; L128–202: edit
  form with Save/Cancel; L204–224: read-only profile view with WSU badge.
- [src/features/profile/screens/ProfileScreen.tsx](../src/features/profile/screens/ProfileScreen.tsx#L226-L319)
  — L226–319: alphabetized styles using `Colors` tokens only.

**Summary:** Replaced the placeholder profile screen with loading/error/empty states, a
read-only profile view, and an edit mode that saves through the existing profile hooks.
Added a Cancel button and hides stale mutation errors until the next save attempt,
since the mutation hook cannot reset its error. File is ~319 lines — splitting the edit
form into its own component is a suggested follow-up. Verified with `tsc --noEmit`;
not yet run on a device.

---

## 2026-09-10 — Protect WSU verification from client updates

**Prompt:** "Lets go ahead and adjust the RLS policy for profiles so that users cannot mark themselves as wsu verified to resolve this conflict"

**Files changed:**
- [../supabase/migrations/20260910000600_protect_wsu_verification.sql](../supabase/migrations/20260910000600_protect_wsu_verification.sql#L1-L43) — restricted client column privileges and added a trusted verification guard trigger.

**Summary:** Profile owners can still edit identity fields, but `wsu_verified` can only be changed by trusted server-side verification workflows.

---

## 2026-09-10 — Remove temporary marketplace UI

**Prompt:** "Let's add relevant comments to major sections and delete the current UI changes for marketplace, we will let the others design the marketplace later"

**Files changed:**
- [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L29) — restored the placeholder screen while retaining the data layer.
- [../supabase/migrations/20260910000500_create_public_profiles.sql](../supabase/migrations/20260910000500_create_public_profiles.sql#L1-L100) — added comments for the public/private boundary, synchronization, backfill, and foreign key.
- [../knowledge/architecture.md](../knowledge/architecture.md#L48-L54) — clarified that the marketplace screen remains a placeholder.

**Summary:** Removed the temporary marketplace UI and documented the important public-profile schema decisions for the future feature team.

---

## 2026-09-10 — Rename public seller profiles table

**Prompt:** "ok lets just change public_seller_profiles to public_profiles"

**Files changed:**
- [../supabase/migrations/20260910000500_create_public_profiles.sql](../supabase/migrations/20260910000500_create_public_profiles.sql#L1-L90) — renamed the public identity table, policy, trigger, and listing foreign key.
- [../src/lib/db/listings.ts](../src/lib/db/listings.ts#L1-L110) — updated the joined DTO source and relationship name.
- [../knowledge/architecture.md](../knowledge/architecture.md#L58-L62) — updated the shared public identity name.

**Summary:** The shared public identity table is now named `public_profiles` so it can support marketplace, chat, and discussion features.

---

## 2026-09-10 — Separate public seller profile projection

**Prompt:** "let's go ahead and make the seller table that has the appropriate information for the marketplace so we can add private columns to profiles later"

**Files changed:**
- [../supabase/migrations/20260910000500_create_public_profiles.sql](../supabase/migrations/20260910000500_create_public_profiles.sql#L1-L90) — public identity projection, sync trigger, RLS, and listing foreign key.
- [../src/lib/db/listings.ts](../src/lib/db/listings.ts#L1-L130) — marketplace join moved to the public identity table.
- [../supabase/seed.sql](../supabase/seed.sql#L1-L105) — removed obsolete commented fixture block.
- [../knowledge/architecture.md](../knowledge/architecture.md#L54-L62) — documented the private/public profile boundary.

**Summary:** Marketplace seller data now comes from a narrowly scoped public table while the main profiles table remains private.

---

## 2026-09-10 — Marketplace seed and minimal listings flow

**Prompt:** "Start implementation" following the requested database seeding, listings repository, marketplace feature layer, and P4.3 minimal market screen plan.

**Files changed:**
- [../supabase/seed.sql](../supabase/seed.sql#L1-L105) — deterministic Auth, profile, and marketplace fixtures.
- [../supabase/config.toml](../supabase/config.toml#L60-L65) — enabled local seed loading.
- [../src/lib/db/listings.ts](../src/lib/db/listings.ts#L1-L220) — class-based listings repository, DTO mapping, and error handling.
- [../src/features/marketplace/types.ts](../src/features/marketplace/types.ts#L1-L30), [../src/features/marketplace/api.ts](../src/features/marketplace/api.ts#L1-L40), [../src/features/marketplace/hooks.ts](../src/features/marketplace/hooks.ts#L1-L120) — marketplace contracts and feature state.
- [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L300) — temporary listing feed and creation form.
- [../knowledge/architecture.md](../knowledge/architecture.md#L54-L60) — documented Auth-backed seed constraint.

**Summary:** Added a local seeded marketplace path with joined seller DTOs and a temporary create-and-refresh screen for validating real data access.
## 2026-09-10 — CI/CD pipeline (Phase 5)

**Prompt:** "Phase 5 — CI/CD. P5.1 `.github/workflows/ci.yml` on `pull_request`:
install → typecheck → lint → format:check → test:ci → secret scan (trufflehog) →
migration up/down smoke against a Postgres service container. P5.2 mark these as
required status checks in branch protection (closes P0.1). P5.3 open a PR, let CI run,
download the logs, comment the run link + log excerpt on the related Issues." Read-first
check found `scripts/db-rollback.sh` and `*.down.sql` pairs (Phase 3) don't exist yet;
per user direction, shipped `migration-smoke` as forward-apply-only (applied twice
against a fresh database) rather than blocking on that.

**Files changed:**
- [../.github/workflows/ci.yml](../.github/workflows/ci.yml) — new: `quality`
  (`typecheck`/`lint`/`format:check`/`test:ci`, coverage artifact), `secret-scan`
  (TruffleHog pinned to `363923b` / `v3.97.4`, PR-diff scan via `base`/`head`, full
  history on `push`), `migration-smoke` (`postgres:15` service container; bootstraps a
  minimal `auth` schema/`anon`/`authenticated` roles inline since the container has no
  GoTrue, applies `supabase/migrations/*.sql`, drops and re-applies from scratch, logs
  to `migration-smoke.log` artifact).
- [../src/lib/env.ts](../src/lib/env.ts#L8-L45) — fixed pre-existing lint failures
  blocking a green `quality` run: `readPublicEnv()` is now a function (read live) instead
  of a module-level `const` (was snapshotted at import time, silently breaking
  `env.test.ts`'s `process.env` mutation tests once the unused-var/unnecessary-assertion
  lint errors were fixed the naive way).
- [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx) —
  `eslint --fix` (Prettier-only formatting, no behavior change) to clear pre-existing
  `prettier/prettier` lint errors.
- [../README.md](../README.md#L44-L62) — new "CI" section: what each job checks, where
  to see results, how to read `migration-smoke.log`.
- [../knowledge/architecture.md](../knowledge/architecture.md#L186) +
  [L201-L215](../knowledge/architecture.md#L201-L215) — "used by CI once it exists" →
  "run by the `quality` CI job"; new "CI" section describing the three required checks
  and the `migration-smoke` auth stub.
- [../CONTRIBUTING.md](../CONTRIBUTING.md#L45-L48) — "CI runs the same once it exists" →
  points at the three required checks and the README CI section.

**Summary:** Added a three-job required CI pipeline (`quality`, `secret-scan`,
`migration-smoke`) pinned to exact Action versions/SHAs, fixed two pre-existing lint
failures on `main` that would otherwise fail the first `quality` run, and refreshed
docs that assumed CI didn't exist yet. Validated locally: ran the exact
`migration-smoke` script against a throwaway `postgres:15` Docker container (forward
apply, reset, forward re-apply — both clean); `npm run typecheck` / `lint` /
`format:check` / `test:ci` all exit 0 (11/11 tests). Live-verified on
[PR #44](https://github.com/WUnified/wunified/pull/44): a deliberately broken lint
rule failed only the `quality` check ([run](https://github.com/WUnified/wunified/actions/runs/34559450447))
while `secret-scan`/`migration-smoke` stayed green, reverted, then a clean push showed
all three green ([run](https://github.com/WUnified/wunified/actions/runs/34559712084)).
Set `quality`/`secret-scan`/`migration-smoke` as required status checks on `main`
(`gh api .../branches/main/protection`), preserving the existing 1-approval +
code-owner-review rule. No open GitHub Issue matched "P0.1" or a Phase 5 CI tracking
item, so the P5.3 issue-comment step was skipped — flagged to the user rather than
guessed at.

---

## 2026-09-10 — Marketplace wireframe polish and listing-card interactions

**Prompt:** "What could be missing from this wireframe that should be added? Remove the bottom bar. Remove the square outline and fit to screen. Add these items to the filter button: [categories]. The filter menu should only be visible when tapped on. Add these same categories to the item listing cards. The Listing Card component should have a larger expanded state when tapped, and should toggle back to the smaller listing state with the price, category, and condition tags. Add a description box to each listing when expanded."

**Files changed:**
- [../src/features/marketplace/screens/MarketplaceScreen.tsx](../src/features/marketplace/screens/MarketplaceScreen.tsx#L1-L295) — L1–295: built the marketplace mock, filter drawer, expanded/compact card toggle, category tags, seller row, and the expanded description block.
- [../app/(tabs)/index.tsx](../app/(tabs)/index.tsx#L1-L18) — L1–18: mounted the marketplace screen in the signed-in tab shell as the active home view.

**Summary:** Refined the marketplace mock into a tappable, filterable listing screen with hidden-on-demand filters, category chips, compact/expanded card states, and user-facing item descriptions to match the requested UI direction.

---

## 2026-09-10 — Tooling: Conventional Commits + pre-commit hooks (Phase 1, PR 3)

**Prompt:** "Phase 1 — Tooling foundation, PR 3 `chore/commitlint-husky`. Enforce
Conventional Commits and run lint/format on staged files pre-commit. Add pinned dev
deps `husky`, `@commitlint/cli`, `@commitlint/config-conventional`, `lint-staged`.
`commitlint.config.js` extends `@commitlint/config-conventional`; allowed types
`feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `build`, `ci`, `perf`, `style`,
`revert`; keep `body-max-line-length` relaxed so the `Co-Authored-By:` trailer and
AI-log context aren't rejected. Husky: `"prepare": "husky"`, `.husky/commit-msg` →
`npx --no -- commitlint --edit \"$1\"`, `.husky/pre-commit` → `npx --no -- lint-staged`.
`lint-staged`: `*.{ts,tsx}` → `eslint --fix` + `prettier --write`, `*.{json,md,yml,yaml}`
→ `prettier --write`. Docs (required): rewrite the `CONTRIBUTING.md` 'Commits'
subsection for Conventional Commits (format, allowed types, 2–3 examples, keep the
`Co-Authored-By:` trailer rule, note release-please-generated changelog in Phase 5);
apply the matching change to the `AGENTS.md` 'Git & GitHub' bullet and its verbatim
copy `.github/copilot-instructions.md`. Optionally seed `release-please-config.json` +
`.release-please-manifest.json` at `0.1.0` (no GitHub Action here). Verify a bad
message is rejected and a Conventional one passes; keep `tsc --noEmit` passing."

**Files changed:**
- [../package.json](../package.json#L18-L22) — L18: `"prepare": "husky"`; L20–23: a
  top-level `lint-staged` block; pinned dev deps `husky@9.1.7`, `@commitlint/cli@21.2.2`,
  `@commitlint/config-conventional@21.2.2`, `lint-staged@17.5.1` (+ `package-lock.json`).
- [../commitlint.config.js](../commitlint.config.js) — new: extends config-conventional,
  the 11-type `type-enum`, `body-max-line-length` and `footer-max-line-length` disabled.
- `.husky/commit-msg`, `.husky/pre-commit` — new hook scripts (husky v9);
  `npm run prepare` set `core.hooksPath`.
- [../release-please-config.json](../release-please-config.json),
  [../.release-please-manifest.json](../.release-please-manifest.json) — new, seeded at
  `0.1.0` with `release-type: simple` (does not touch `package.json` version). No
  workflow — Phase 5 adds that.
- [../CONTRIBUTING.md](../CONTRIBUTING.md#L20-L40) — "Commits" subsection rewritten for
  Conventional Commits.
- [../AGENTS.md](../AGENTS.md#L148-L153) +
  [../.github/copilot-instructions.md](../.github/copilot-instructions.md#L148-L153) —
  the "Git & GitHub" commit bullet updated identically (files stay byte-for-byte equal).

**Summary:** Added `commitlint` (Conventional Commits, 11 allowed types, relaxed body/
footer length) on a Husky `commit-msg` hook and `lint-staged` (eslint --fix + prettier)
on `pre-commit`, rewrote the commit guidance in `CONTRIBUTING.md` / `AGENTS.md` /
`.github/copilot-instructions.md`, and seeded release-please config for Phase 5.
Validated: `echo "add stuff" | commitlint` and `echo "wip: x" | commitlint` both
rejected, `echo "chore: add commitlint and husky" | commitlint` passes (as does a
long body + `Co-Authored-By:` trailer); `npm run lint` / `format:check` / `typecheck`
still exit 0.

## 2026-09-10 — Tooling: Jest unit-test runner (Phase 1, PR 2)

**Prompt:** "Phase 1 — Tooling foundation, PR 2 `chore/jest-setup`. A working unit-test
runner with at least two real tests and coverage output. Add pinned dev deps `jest`,
`jest-expo` (SDK-compatible line), `@types/jest`, `@testing-library/react-native` (React
19 support), and `react-test-renderer` matching React if the preset needs it. Add
`jest.config.js` — `preset: jest-expo`, RN/Expo `transformIgnorePatterns` from the
docs, `collectCoverageFrom` for `src/**` + `app/**` excluding `*.d.ts` / type-only /
barrels, and a low honest `coverageThreshold` (lines ~5%). Add `test` / `test:watch` /
`test:ci` scripts. Extend the ESLint flat config with a test override (Jest globals for
`*.test.ts(x)` / `*.spec.ts(x)`). Write deterministic tests, no network, no real
Supabase: `src/lib/env.test.ts` covering `getSupabaseEnv` and
`getMissingSupabaseEnvNames` with `process.env` manipulated per-test and restored, plus
one more test on an existing pure unit (extract the pure part rather than mocking the
Supabase SDK). Add `/coverage` to `.gitignore`, `.prettierignore`, ESLint ignores. Keep
`tsc --noEmit` passing; add a `knowledge/architecture.md` 'Testing' section." (Also
required by the task: resolve the pre-existing merge-conflict markers committed in
`.gitignore`.)

**Files changed:**
- [../package.json](../package.json#L15-L48) — L15–18: `test` / `test:watch` /
  `test:ci`; pinned dev deps `jest@29.7.0`, `jest-expo@57.0.5`, `@types/jest@29.5.14`,
  `@testing-library/react-native@13.3.3`, `react-test-renderer@19.2.3` (jest-expo is
  built on Jest 29 and pins react-test-renderer to the installed React; RNTL 13 is the
  stable React-19 line) (+ `package-lock.json`).
- [../jest.config.js](../jest.config.js) — new: `jest-expo` preset, `setupFiles`,
  `transformIgnorePatterns`, `collectCoverageFrom` (also excludes generated
  `src/types/**`), `coverageThreshold` `{ lines: 5 }`.
- [../jest.setup.js](../jest.setup.js) — new: mock the AsyncStorage **native module**
  with the package's in-memory mock so modules that reach `src/lib/db` load under Jest
  (the Supabase client itself is not mocked).
- [../eslint.config.js](../eslint.config.js#L78-L92) — Jest globals for `jest.setup.js`
  (test files import from `@jest/globals`).
- [../.gitignore](../.gitignore) — resolved the committed `<<<<<<< / ======= / >>>>>>>`
  markers: kept the curated Expo/RN list (the HEAD side) rather than a literal union of
  the 140-line generic Node template, and added `/coverage`, `*.lcov`, `.nyc_output`,
  `.eslintcache`, `*.log`.
- [../src/features/profile/api.ts](../src/features/profile/api.ts#L4-L7) — `export` the
  already-extracted `mapProfile` so it can be unit-tested without a DB client.
- [../src/lib/env.test.ts](../src/lib/env.test.ts) — new: 7 cases over the two env
  helpers; mutates `process.env` in place and restores it.
- [../src/features/profile/api.test.ts](../src/features/profile/api.test.ts) — new: 4
  cases over `mapProfile` (null row, full mapping, avatar passthrough, no shared ref).
- [../knowledge/architecture.md](../knowledge/architecture.md) — new "Testing" section;
  dropped the "Add a test runner" line from Open Work.

**Summary:** Added a Jest (`jest-expo`) unit-test runner with `test` / `test:watch` /
`test:ci` scripts, two real deterministic test files (11 cases) mocking only the
AsyncStorage native module, coverage output with a 5%-lines floor, and resolved the
merge-conflict markers that were sitting committed in `.gitignore`. Validated:
`npm run test:ci` green with a coverage summary, `npm run lint` / `format:check` /
`typecheck` all exit 0.

## 2026-09-10 — Tooling: ESLint + Prettier (Phase 1, PR 1)

**Prompt:** "Phase 1 — Tooling foundation, PR 1 `chore/eslint-prettier`. ESLint +
Prettier configured for an Expo/RN/TypeScript-strict codebase, wired to npm scripts,
with the whole existing tree passing. Use ESLint flat config (`eslint.config.js`)
extending `eslint-config-expo/flat`; add `typescript-eslint` recommended-type-checked
rules for `**/*.ts(x)` and turn on `@typescript-eslint/no-explicit-any`,
`no-floating-promises`, `consistent-type-imports`, and import ordering matching
`AGENTS.md` (external → internal → relative, alphabetised, newline between groups).
Run Prettier via `eslint-plugin-prettier` and as a standalone script, with
`eslint-config-prettier` last. Add `.prettierrc` (`singleQuote`, `semi`,
`trailingComma: all`, `printWidth: 100`, `arrowParens: always`) and `.prettierignore`.
Add `lint` / `lint:fix` / `format` / `format:check` / `typecheck` scripts. Run
`lint:fix` + `format`, hand-review every changed file, revert behaviour/unrelated
churn; if a rule forces a large diff, disable it at config level with a comment, not
inline. Every new dep pinned to an exact version. Update `CONTRIBUTING.md` pre-PR
checks and add a `knowledge/architecture.md` 'Tooling: lint & format' section. Keep
`tsc --noEmit` passing." (Deviations from the task text, confirmed with the user:
targeted the actual repo — Expo SDK 57 / React 19.2 / TS ~6.0.3, not SDK 54; branch
`rr/chore/eslint-prettier` since the Phase 0 naming change is unmerged; `eslint@9`
because `eslint-config-expo@57` is not ESLint-10-ready; markdown + `app.json` added to
`.prettierignore` so the format pass didn't reflow hand-wrapped docs.)

**Files changed:**
- [../eslint.config.js](../eslint.config.js) — new flat config: Expo base +
  type-checked TS rules + `import/order` + Prettier last; scoped
  `react-hooks/set-state-in-effect` off for `SessionProvider.tsx`; Node globals for
  `*.js`.
- [../.prettierrc](../.prettierrc), [../.prettierignore](../.prettierignore) — new.
- [../package.json](../package.json#L6-L40) — L6–14: five scripts; L30–39: pinned dev
  deps `eslint@9.39.5`, `eslint-config-expo@57.0.2`, `eslint-config-prettier@10.1.8`,
  `eslint-plugin-prettier@5.5.6`, `prettier@3.9.6`, `typescript-eslint@8.70.0`
  (+ `package-lock.json`).
- [../src/lib/env.ts](../src/lib/env.ts#L6-L15) — L6–15: read `process.env` through a
  narrow typed view so the two public keys are `string | undefined` (clears
  `no-unsafe-assignment`).
- [../src/lib/db/chat.ts](../src/lib/db/chat.ts#L12-L21) — L12–21: `fetchChatMessages`
  drops `async` for `Promise.resolve(...)` (clears `require-await`); signature and
  behaviour unchanged.
- [../src/lib/db/profiles.ts](../src/lib/db/profiles.ts#L40-L115) — removed two
  redundant `as Profile` assertions (`no-unnecessary-type-assertion`); `tsc` still
  passes.
- `app/_layout.tsx`, `app/(auth)/signup.tsx`, `src/features/auth/*`,
  `src/features/{chat,profile}/{api,hooks}.ts` — Prettier formatting + `import/order`
  reordering only, no behaviour change.
- [../CONTRIBUTING.md](../CONTRIBUTING.md) — pre-PR checks now list `npm run lint` /
  `format:check` / `typecheck`.
- [../knowledge/architecture.md](../knowledge/architecture.md) — new "Tooling: lint &
  format" section.

**Summary:** Added an ESLint flat config (Expo + type-checked TypeScript + import
ordering + Prettier) and a Prettier config with npm scripts, brought the whole tree
to green with minimal compliant fixes (typed `process.env` view, `Promise.resolve`
placeholder, dropped redundant assertions) and formatting/import-order only elsewhere.
Validated: `npm run lint`, `npm run format:check`, `npm run typecheck` all exit 0.

---

## 2026-09-10 — Feature-first folder structure on Expo Router

**Prompt:** "Migrate WUnified to a feature-first folder structure on Expo Router.
Structure-only change to prep for the marketplace + community rebrand — no product
features, no backend/schema changes. Preserve all working code, especially the Supabase
auth flow. Install `expo-router` + `react-native-safe-area-context` + `react-native-screens`;
set `main` to `expo-router/entry` and add a `scheme`. `git mv` the real auth screens from
`app/auth/{login,signup}.tsx` to `src/features/auth/screens/`; `git rm` the empty
`app/tabs/*` + `app/auth/layout.tsx` stubs and `App.tsx` / `index.ts`. Port the `App.tsx`
session logic verbatim into `src/features/auth/SessionProvider.tsx` + `hooks.ts`. Build
the `app/` routing layer: root `_layout.tsx` (providers + not-configured/loading gate),
`(auth)/_layout.tsx` and `(tabs)/_layout.tsx` redirect guards, and thin route files for
login/signup + four tabs (`index` = Marketplace, community, chat, profile). Add placeholder
screens + empty `api/hooks/types` stubs per feature, `src/constants/colors.ts`, and a
generated `src/types/database.ts`. Verify with `tsc --noEmit` + an `expo export` bundle.
Update `AGENTS.md` (+ its `.github/copilot-instructions.md` copy),
`knowledge/architecture.md`, `knowledge/feature-module-structure.md`, and `README.md` to
match. Out of scope: feature logic, Supabase schema/RLS/migrations, edits to
`src/lib/{supabase,env,db}` contents."

**Files changed:**
- [../package.json](../package.json#L4) — `main` → `expo-router/entry`; added `expo-router`,
  `react-native-safe-area-context`, `react-native-screens`.
- [../app.json](../app.json#L7) — added `"scheme": "wunified"`; `expo-router` config plugin.
- [../app/_layout.tsx](../app/_layout.tsx) — new root layout: `SafeAreaProvider` +
  `SessionProvider` + the Supabase-not-configured / session-loading / auth-error gate
  (ported from the old `App.tsx`).
- [../app/(auth)/_layout.tsx](../app/(auth)/_layout.tsx),
  [../app/(auth)/login.tsx](../app/(auth)/login.tsx),
  [../app/(auth)/signup.tsx](../app/(auth)/signup.tsx) — auth route group + redirect guard.
- [../app/(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx) + `index/community/chat/profile.tsx`
  — signed-in `<Tabs>` + redirect guard; each route re-exports a feature screen.
- [../src/features/auth/SessionProvider.tsx](../src/features/auth/SessionProvider.tsx),
  [../src/features/auth/hooks.ts](../src/features/auth/hooks.ts),
  [../src/features/auth/index.ts](../src/features/auth/index.ts) — session context,
  `useSession` / `useSignOut`, barrel.
- `src/features/auth/screens/{LoginScreen,SignupScreen}.tsx` — `git mv` from
  `app/auth/{login,signup}.tsx`; only the `src/lib/supabase` import path changed.
- `src/features/{marketplace,community,chat,profile}/` — placeholder `screens/*Screen.tsx`,
  empty `api.ts` / `hooks.ts` / `types.ts` stubs, `index.ts` barrels.
- [../src/constants/colors.ts](../src/constants/colors.ts) — new color tokens.
- [../src/types/database.ts](../src/types/database.ts) — generated from the live Supabase
  schema (`supabase gen types typescript`).
- Removed: `App.tsx`, `index.ts`, `app/tabs/*`, `app/auth/layout.tsx`.
- Docs: [../AGENTS.md](../AGENTS.md#L21) + `.github/copilot-instructions.md` (kept
  identical), [../README.md](../README.md), [../knowledge/architecture.md](../knowledge/architecture.md),
  [../knowledge/feature-module-structure.md](../knowledge/feature-module-structure.md),
  [../knowledge/auth-session-management.md](../knowledge/auth-session-management.md)
  (status flipped to "wired", points at `src/features/auth/`), and the guides
  [quickstart](../knowledge/guides/quickstart.md) /
  [how-to-add-a-screen](../knowledge/guides/how-to-add-a-screen.md) /
  [how-to-add-a-feature-module](../knowledge/guides/how-to-add-a-feature-module.md) /
  [how-to-add-a-component](../knowledge/guides/how-to-add-a-component.md) — all rewritten
  for Expo Router routing, feature-first `screens/`, `src/lib/db/`, and the new
  `colors.ts` tokens.

**Summary:** Replaced the hand-rolled `App.tsx` navigation/auth shell with Expo Router
file-based routing and a feature-first `src/features/<feature>/` layout, preserving the
working Supabase auth flow verbatim, and brought every doc (ruleset, architecture,
feature-module structure, auth, and all four guides) in line with the new layout.
Verified via `tsc --noEmit` and a clean `expo export` bundle; interactive four-state
auth check still needs a simulator run.
