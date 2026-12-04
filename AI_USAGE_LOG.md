# AI Usage Log: Senior Project 2 (WUnified)

Master record of AI assistance on WUnified for Senior Design II (Fall 2026, August 1 to
the v1.0.0-RELEASE tag). It answers, for every change: which AI tool was used, what it
was asked, what it generated, what humans changed afterwards, and how the result was
validated.

> **Status: compiled from repository records on 2026-12-02 and brought up to date on
> 2026-12-03 for the v1.0.0-RELEASE tag.** Nothing in this file is estimated or
> reconstructed from memory: every row comes from git history, GitHub pull request data,
> or the prompt entries in [`ai/AI_LOG.md`](ai/AI_LOG.md). AI used outside the repository
> (chat assistants, editor completions) leaves no record in git and is not covered here.

## How this log was compiled

| Record | Source | What it proves |
|---|---|---|
| Prompts | [`ai/AI_LOG.md`](ai/AI_LOG.md) (68 entries, written at the time of each change) | The request given to the AI, the files it changed, and a summary |
| AI tool per commit | `Co-Authored-By` trailers and bot authors on each commit | Which tool produced or co-wrote the code |
| Human refactoring | Commits in the same pull request with no AI trailer | Human edits, fixes, and review follow-ups on AI output |
| Validation | Test files changed in each PR and the CI checks on its final commit | That the change was tested and passed CI |
| Final test results | [`docs/VALIDATION_REPORT.md`](docs/VALIDATION_REPORT.md) | Whole-system unit, integration, E2E, performance, security, and accessibility results |

Reproduce the per-commit tool counts at any time:

```bash
git log main --since=2026-08-01 --format='%(trailers:key=Co-Authored-By,valueonly)' | sort | uniq -c | sort -rn
git log main --since=2026-08-01 --format='%an' | sort | uniq -c   # bot authors, e.g. copilot-swe-agent[bot]
```

## 1. AI tools used

| Tool | Vendor | Version / model | How it was used | PRs where recorded |
|---|---|---|---|---|
| Claude Code (CLI and cloud sessions) | Anthropic | Claude Sonnet and Opus model families; the exact model is named in each commit's `Co-Authored-By` trailer (Prototype 4 work: Claude Opus 5.5). CLI version at release: Claude Code 2.1.336 | Agentic coding: planning, implementation, tests, migrations, docs, following the runbooks in [`ai/skills/`](ai/skills/) and the rules in [`AGENTS.md`](AGENTS.md) | 26 |
| GitHub Copilot coding agent | GitHub | `copilot-swe-agent[bot]` | Assigned issues and PR changes on GitHub | 18 |
| Copilot Autofix | GitHub | Code scanning autofix | Suggested fixes for review comments and code-scanning alerts, accepted as commits | 13 |

Totals (August 1 to December 2, 2026): **43 of 49** merged pull requests have at least
one AI-assisted commit; 122 of 172 non-merge commits on `main` carry an AI trailer or an
AI bot author.

## 2. Change ledger (every merged pull request)

One row per PR merged into `main` during Senior Project 2. "AI-assisted commits" carry an
AI trailer or bot author; "Human-only commits" are the human refactoring and follow-up
commits in the same PR. "CI on final commit" is the GitHub Actions result on the commit
that was merged. The full CI pipeline (quality, api-integration, e2e, migration-smoke,
secret-scan) was built up in stages from mid-September, so early PRs show
"not yet in CI".

| PR | Merged | Opened by | AI tools recorded | AI-assisted commits | Human-only commits | Test files touched | CI on final commit |
|---|---|---|---|---|---|---|---|
| [#9](https://github.com/WUnified/wunified/pull/9) Add Supabase login and signup flow | 2026-09-10 | Joanna | Copilot agent | 1 | 1 | 0 | not yet in CI |
| [#33](https://github.com/WUnified/wunified/pull/33) Update docs to fit new marketplace pivot | 2026-09-10 | Ronish | Copilot Autofix, Copilot agent | 3 | 1 | 0 | not yet in CI |
| [#35](https://github.com/WUnified/wunified/pull/35) Added Auth-backed Supabase schema and RLS migrations | 2026-09-10 | Keaton | Copilot Autofix | 4 | 4 | 0 | not yet in CI |
| [#36](https://github.com/WUnified/wunified/pull/36) chore: feature-first folder structure on Expo Router | 2026-09-10 | Ronish | Claude Code | 4 | 1 | 0 | not yet in CI |
| [#39](https://github.com/WUnified/wunified/pull/39) chore: add commitlint, husky, and lint-staged | 2026-09-11 | Ronish | Claude Code | 4 | 0 | 2 | not yet in CI |
| [#40](https://github.com/WUnified/wunified/pull/40) Tv/feature/marketplace UI | 2026-09-11 | Tammy | none recorded | 0 | 4 | 0 | not yet in CI |
| [#38](https://github.com/WUnified/wunified/pull/38) chore: add Jest unit-test runner (jest-expo) | 2026-09-11 | Ronish | Claude Code, Copilot agent | 3 | 0 | 2 | not yet in CI |
| [#37](https://github.com/WUnified/wunified/pull/37) chore: add ESLint flat config and Prettier | 2026-09-11 | Ronish | Copilot agent | 2 | 0 | 0 | not yet in CI |
| [#44](https://github.com/WUnified/wunified/pull/44) ci: add required quality/secret-scan/migration-smoke pipeline | 2026-09-11 | Ronish | Claude Code | 2 | 2 | 0 | all passed |
| [#43](https://github.com/WUnified/wunified/pull/43) feat(profile): profile screen with view, edit, and card layout | 2026-09-11 | Joanna | Claude Code, Copilot Autofix, Copilot agent | 8 | 0 | 0 | all passed |
| [#41](https://github.com/WUnified/wunified/pull/41) chore(dev): add docker compose local orchestration stack | 2026-09-11 | Ronish | Claude Code, Copilot Autofix, Copilot agent | 6 | 0 | 0 | all passed |
| [#42](https://github.com/WUnified/wunified/pull/42) Ks/feature/marketplace api and seeding | 2026-09-11 | Keaton | Claude Code, Copilot Autofix, Copilot agent | 8 | 3 | 0 | all passed |
| [#45](https://github.com/WUnified/wunified/pull/45) docs(ai-log): log Phase 7 merge verification and v0.1.0-alpha tagging | 2026-09-11 | Ronish | Claude Code | 1 | 0 | 0 | all passed |
| [#46](https://github.com/WUnified/wunified/pull/46) fix(profile): changed upsert to update on profile.ts and api | 2026-10-07 | Keaton | none recorded | 0 | 2 | 0 | all passed |
| [#47](https://github.com/WUnified/wunified/pull/47) Ks/feature/community posts api | 2026-10-08 | Keaton | none recorded | 0 | 3 | 2 | all passed |
| [#49](https://github.com/WUnified/wunified/pull/49) feat(chat_adapter/api): added tables, database adapter, and api/hooks | 2026-10-09 | Keaton | Copilot Autofix | 2 | 3 | 3 | all passed |
| [#48](https://github.com/WUnified/wunified/pull/48) Tv/feature/marketplace UI | 2026-10-09 | Tammy | Copilot Autofix | 4 | 10 | 7 | all passed |
| [#53](https://github.com/WUnified/wunified/pull/53) feat(chat): add conversation screen and wire Message seller | 2026-11-05 | Joanna | Claude Code | 1 | 0 | 2 | all passed |
| [#51](https://github.com/WUnified/wunified/pull/51) feat(design): add Figma-aligned tokens and design-system doc | 2026-11-05 | Joanna | Claude Code | 1 | 0 | 0 | all passed |
| [#50](https://github.com/WUnified/wunified/pull/50) feat(clubs): add clubs adapter, API, and hooks | 2026-11-05 | Keaton | none recorded | 0 | 3 | 4 | all passed |
| [#52](https://github.com/WUnified/wunified/pull/52) feat(chat): build chat inbox from the Figma design | 2026-11-05 | Joanna | Claude Code | 2 | 0 | 3 | all passed |
| [#57](https://github.com/WUnified/wunified/pull/57) chore(deps): upgrade to Expo SDK 58 | 2026-11-05 | Keaton | Copilot agent | 1 | 0 | 1 | all passed |
| [#56](https://github.com/WUnified/wunified/pull/56) feat(chat): chat inbox and conversation screens | 2026-11-05 | Joanna | Claude Code | 3 | 0 | 3 | all passed |
| [#55](https://github.com/WUnified/wunified/pull/55) feat(db): add realistic WSU seed data for local development | 2026-11-05 | Joanna | Claude Code | 1 | 0 | 0 | all passed |
| [#58](https://github.com/WUnified/wunified/pull/58) feat(marketplace): rank Recommended listings by quality and freshness | 2026-11-05 | Joanna | Claude Code | 1 | 0 | 1 | all passed |
| [#64](https://github.com/WUnified/wunified/pull/64) feat(marketplace): rank search results by relevance with typo tolerance | 2026-11-05 | Joanna | Claude Code | 2 | 0 | 1 | all passed |
| [#62](https://github.com/WUnified/wunified/pull/62) feat(auth): reworked login and signup screens to be consistent | 2026-11-05 | Tammy | Copilot agent | 1 | 1 | 1 | all passed |
| [#61](https://github.com/WUnified/wunified/pull/61) feat(home): community dashboard | 2026-11-05 | Tammy | Copilot Autofix, Copilot agent | 4 | 3 | 4 | all passed |
| [#60](https://github.com/WUnified/wunified/pull/60) feat(Community): implemented community event calendar | 2026-11-05 | Tammy | Copilot Autofix, Copilot agent | 5 | 1 | 5 | all passed |
| [#66](https://github.com/WUnified/wunified/pull/66) feat(marketplace): suggest a price from comparable listings | 2026-11-05 | Joanna | Claude Code | 1 | 0 | 2 | all passed |
| [#59](https://github.com/WUnified/wunified/pull/59) Ks/feature/storage buckets | 2026-11-05 | Keaton | Copilot Autofix, Copilot agent | 11 | 3 | 11 | all passed |
| [#69](https://github.com/WUnified/wunified/pull/69) feat(chat): add last-message preview, unread count, and listing info | 2026-11-06 | Keaton | Copilot agent | 4 | 0 | 5 | all passed |
| [#67](https://github.com/WUnified/wunified/pull/67) feat(chat): start direct and group chats from a new-message screen | 2026-11-06 | Joanna | Claude Code | 2 | 0 | 2 | all passed |
| [#73](https://github.com/WUnified/wunified/pull/73) feat(marketplace): add pull-to-refresh to the listings feed | 2026-11-06 | Keaton | Copilot Autofix, Copilot agent | 3 | 0 | 1 | all passed |
| [#68](https://github.com/WUnified/wunified/pull/68) feat(chat): keep Channels for clubs and add a Marketplace chats folder | 2026-11-06 | Joanna | Claude Code | 2 | 0 | 2 | all passed |
| [#71](https://github.com/WUnified/wunified/pull/71) feat(chat): live-update chat messages over realtime | 2026-11-06 | Keaton | Copilot Autofix, Copilot agent | 5 | 0 | 2 | all passed |
| [#72](https://github.com/WUnified/wunified/pull/72) feat(chat): show the listing card in marketplace conversations | 2026-11-06 | Joanna | Claude Code | 2 | 0 | 2 | all passed |
| [#70](https://github.com/WUnified/wunified/pull/70) feat(chat): photos in chat, day separators, grouping, and live replies | 2026-11-06 | Joanna | Claude Code | 5 | 0 | 8 | all passed |
| [#63](https://github.com/WUnified/wunified/pull/63) Add API integration tests that run on a fresh local Supabase stack | 2026-11-06 | Ronish | Claude Code | 4 | 0 | 5 | all passed |
| [#74](https://github.com/WUnified/wunified/pull/74) feat(marketplace): let sellers mark listings sold or archive them | 2026-11-06 | Keaton | Copilot agent | 2 | 0 | 3 | all passed |
| [#75](https://github.com/WUnified/wunified/pull/75) feat(auth): gate signup and content creation on WSU verification | 2026-11-06 | Joanna | Claude Code | 7 | 0 | 5 | all passed |
| [#65](https://github.com/WUnified/wunified/pull/65) feat(nav): redesigned navigation bar,  added padding to the bottom | 2026-11-06 | Tammy | Copilot agent | 5 | 1 | 0 | all passed |
| [#78](https://github.com/WUnified/wunified/pull/78) feat(chat): match the other tabs' header and fix the top gap | 2026-11-06 | Joanna | Claude Code | 1 | 0 | 1 | all passed |
| [#77](https://github.com/WUnified/wunified/pull/77) Tv/feature/marketplace_photos | 2026-11-06 | Tammy | Copilot Autofix, Copilot agent | 4 | 3 | 7 | all passed |
| [#79](https://github.com/WUnified/wunified/pull/79) feat(chat): show sender photos beside group messages | 2026-11-06 | Joanna | Claude Code | 2 | 0 | 1 | all passed |
| [#80](https://github.com/WUnified/wunified/pull/80) chore(seed): give seeded accounts profile avatars | 2026-11-06 | Joanna | Claude Code | 2 | 0 | 0 | all passed |
| [#76](https://github.com/WUnified/wunified/pull/76) fix(db): allowlist signed-out auth errors so service failures aren't | 2026-11-06 | Ronish | none recorded | 0 | 1 | 12 | all passed |
| [#81](https://github.com/WUnified/wunified/pull/81) test(db): fill test gaps and enforce integration suites for src/lib/d | 2026-11-06 | Ronish | none recorded | 0 | 1 | 32 | failed: api-integration, e2e |
| [#82](https://github.com/WUnified/wunified/pull/82) fix(nav): give icon-only tabs accessible names | 2026-11-06 | Ronish | Claude Code | 2 | 0 | 1 | all passed |

Notes on the ledger:

- Six PRs show "none recorded" because their commits carry no AI trailer. Some of them
  still have an AI_LOG prompt entry (for example the test-gap work in #81 and the
  signed-out auth errors in #76), so trailers undercount AI use; the prompt index in
  section 3 is the fuller record for those.

## 3. Prompt index

Every prompt below is recorded verbatim (or lightly trimmed) in
[`ai/AI_LOG.md`](ai/AI_LOG.md), with the files the AI changed (the generated code
segments, with line ranges) and a summary. Newest first.

| Date | Change |
|---|---|
| 2026-11-05 | [Playwright journeys on every PR](ai/AI_LOG.md#2026-11-05--playwright-journeys-on-every-pr) |
| 2026-11-05 | [Fill the test gaps and enforce the honeycomb](ai/AI_LOG.md#2026-11-05--fill-the-test-gaps-and-enforce-the-honeycomb) |
| 2026-11-05 | [Allowlist signed-out auth errors across src/lib/db](ai/AI_LOG.md#2026-11-05--allowlist-signed-out-auth-errors-across-srclibdb) |
| 2026-11-05 | [Seed demo avatars](ai/AI_LOG.md#2026-11-05--seed-demo-avatars) |
| 2026-11-05 | [Sender photos beside group messages](ai/AI_LOG.md#2026-11-05--sender-photos-beside-group-messages) |
| 2026-11-05 | [Marketplace listing photo gallery and progress](ai/AI_LOG.md#2026-11-05--marketplace-listing-photo-gallery-and-progress) |
| 2026-11-05 | [Chat tab matches the other tabs; top gap fixed](ai/AI_LOG.md#2026-11-05--chat-tab-matches-the-other-tabs-top-gap-fixed) |
| 2026-11-05 | [Safe-area-aware floating tab bar](ai/AI_LOG.md#2026-11-05--safe-area-aware-floating-tab-bar) |
| 2026-11-05 | [Floating tab bar scroll clearance](ai/AI_LOG.md#2026-11-05--floating-tab-bar-scroll-clearance) |
| 2026-11-05 | [WSU verification gate at signup](ai/AI_LOG.md#2026-11-05--wsu-verification-gate-at-signup) |
| 2026-11-05 | [Seller listing status (mark sold / archive)](ai/AI_LOG.md#2026-11-05--seller-listing-status-mark-sold--archive) |
| 2026-11-05 | [Conversation polish: day separators, grouping, and new-message checks](ai/AI_LOG.md#2026-11-05--conversation-polish-day-separators-grouping-and-new-message-checks) |
| 2026-11-05 | [Photos in chat](ai/AI_LOG.md#2026-11-05--photos-in-chat) |
| 2026-11-05 | [Listing card in marketplace conversations](ai/AI_LOG.md#2026-11-05--listing-card-in-marketplace-conversations) |
| 2026-11-05 | [Realtime chat messages](ai/AI_LOG.md#2026-11-05--realtime-chat-messages) |
| 2026-11-05 | [Clubs-only Channels and a Marketplace chats folder](ai/AI_LOG.md#2026-11-05--clubs-only-channels-and-a-marketplace-chats-folder) |
| 2026-11-05 | [Chat new-message flow (direct and group)](ai/AI_LOG.md#2026-11-05--chat-new-message-flow-direct-and-group) |
| 2026-11-05 | [Chat inbox preview, unread count, listing info](ai/AI_LOG.md#2026-11-05--chat-inbox-preview-unread-count-listing-info) |
| 2026-11-05 | [Marketplace price suggestions](ai/AI_LOG.md#2026-11-05--marketplace-price-suggestions) |
| 2026-11-05 | [Community event filters and creation](ai/AI_LOG.md#2026-11-05--community-event-filters-and-creation) |
| 2026-11-05 | [Authenticated Discover and My Events](ai/AI_LOG.md#2026-11-05--authenticated-discover-and-my-events) |
| 2026-11-05 | [Community Events screen](ai/AI_LOG.md#2026-11-05--community-events-screen) |
| 2026-11-05 | [Home dashboard previews and logo](ai/AI_LOG.md#2026-11-05--home-dashboard-previews-and-logo) |
| 2026-11-05 | [Home community board feed](ai/AI_LOG.md#2026-11-05--home-community-board-feed) |
| 2026-11-05 | [Auth screen visual refresh](ai/AI_LOG.md#2026-11-05--auth-screen-visual-refresh) |
| 2026-11-05 | [Marketplace search relevance](ai/AI_LOG.md#2026-11-05--marketplace-search-relevance) |
| 2026-11-05 | [Marketplace "Recommended" ranking v1](ai/AI_LOG.md#2026-11-05--marketplace-recommended-ranking-v1) |
| 2026-11-05 | [Club-first locking RPCs and generation-based hook settlement](ai/AI_LOG.md#2026-11-05--club-first-locking-rpcs-and-generation-based-hook-settlement) |
| 2026-11-04 | [Realistic local seed data](ai/AI_LOG.md#2026-11-04--realistic-local-seed-data) |
| 2026-11-04 | [Chat conversation screen and Message seller](ai/AI_LOG.md#2026-11-04--chat-conversation-screen-and-message-seller) |
| 2026-11-04 | [Chat inbox screen](ai/AI_LOG.md#2026-11-04--chat-inbox-screen) |
| 2026-11-04 | [Storage buckets for user images](ai/AI_LOG.md#2026-11-04--storage-buckets-for-user-images) |
| 2026-11-04 | [Address club review findings](ai/AI_LOG.md#2026-11-04--address-club-review-findings) |
| 2026-11-04 | [Design-system doc and Figma-aligned tokens](ai/AI_LOG.md#2026-11-04--design-system-doc-and-figma-aligned-tokens) |
| 2026-11-03 | [Clubs adapter, API, hooks and join-request migration](ai/AI_LOG.md#2026-11-03--clubs-adapter-api-hooks-and-join-request-migration) |
| 2026-10-30 | [Fresh throwaway stack for integration tests](ai/AI_LOG.md#2026-10-30--fresh-throwaway-stack-for-integration-tests) |
| 2026-10-30 | [API integration test layer](ai/AI_LOG.md#2026-10-30--api-integration-test-layer) |
| 2026-10-08 | [Chat review follow-up fixes](ai/AI_LOG.md#2026-10-08--chat-review-follow-up-fixes) |
| 2026-10-08 | [Club chat ownership and filter state](ai/AI_LOG.md#2026-10-08--club-chat-ownership-and-filter-state) |
| 2026-10-08 | [Community hook race fixes](ai/AI_LOG.md#2026-10-08--community-hook-race-fixes) |
| 2026-10-08 | [Connect Marketplace UI to listing backend](ai/AI_LOG.md#2026-10-08--connect-marketplace-ui-to-listing-backend) |
| 2026-10-08 | [Extract Marketplace reusable components](ai/AI_LOG.md#2026-10-08--extract-marketplace-reusable-components) |
| 2026-10-08 | [Load primary fonts and apply Marketplace typography](ai/AI_LOG.md#2026-10-08--load-primary-fonts-and-apply-marketplace-typography) |
| 2026-10-08 | [Marketplace browse redesign](ai/AI_LOG.md#2026-10-08--marketplace-browse-redesign) |
| 2026-10-07 | [Chat client data layer](ai/AI_LOG.md#2026-10-07--chat-client-data-layer) |
| 2026-10-07 | [Chat tables and membership RLS](ai/AI_LOG.md#2026-10-07--chat-tables-and-membership-rls) |
| 2026-10-07 | [Add Home tab](ai/AI_LOG.md#2026-10-07--add-home-tab) |
| 2026-10-07 | [Community board data and local fixtures](ai/AI_LOG.md#2026-10-07--community-board-data-and-local-fixtures) |
| 2026-09-11 | [Phase 7 merge verification and v0.1.0-alpha tag](ai/AI_LOG.md#2026-09-11--phase-7-merge-verification-and-v010-alpha-tag) |
| 2026-09-10 | [Single-command local orchestration (Phase 2)](ai/AI_LOG.md#2026-09-10--single-command-local-orchestration-phase-2) |
| 2026-09-10 | [Profile stats row and empty posts section](ai/AI_LOG.md#2026-09-10--profile-stats-row-and-empty-posts-section) |
| 2026-09-10 | [Profile screen card-based restyle](ai/AI_LOG.md#2026-09-10--profile-screen-card-based-restyle) |
| 2026-09-10 | [Fix "Profile not found" flash on profile first load](ai/AI_LOG.md#2026-09-10--fix-profile-not-found-flash-on-profile-first-load) |
| 2026-09-10 | [Profile screen view and edit mode](ai/AI_LOG.md#2026-09-10--profile-screen-view-and-edit-mode) |
| 2026-09-10 | [Protect WSU verification from client updates](ai/AI_LOG.md#2026-09-10--protect-wsu-verification-from-client-updates) |
| 2026-09-10 | [Remove temporary marketplace UI](ai/AI_LOG.md#2026-09-10--remove-temporary-marketplace-ui) |
| 2026-09-10 | [Rename public seller profiles table](ai/AI_LOG.md#2026-09-10--rename-public-seller-profiles-table) |
| 2026-09-10 | [Separate public seller profile projection](ai/AI_LOG.md#2026-09-10--separate-public-seller-profile-projection) |
| 2026-09-10 | [Marketplace seed and minimal listings flow](ai/AI_LOG.md#2026-09-10--marketplace-seed-and-minimal-listings-flow) |
| 2026-09-10 | [CI/CD pipeline (Phase 5)](ai/AI_LOG.md#2026-09-10--cicd-pipeline-phase-5) |
| 2026-09-10 | [Marketplace wireframe polish and listing-card interactions](ai/AI_LOG.md#2026-09-10--marketplace-wireframe-polish-and-listing-card-interactions) |
| 2026-09-10 | [Tooling: Conventional Commits + pre-commit hooks (Phase 1, PR 3)](ai/AI_LOG.md#2026-09-10--tooling-conventional-commits--pre-commit-hooks-phase-1-pr-3) |
| 2026-09-10 | [Tooling: Jest unit-test runner (Phase 1, PR 2)](ai/AI_LOG.md#2026-09-10--tooling-jest-unit-test-runner-phase-1-pr-2) |
| 2026-09-10 | [Tooling: ESLint + Prettier (Phase 1, PR 1)](ai/AI_LOG.md#2026-09-10--tooling-eslint--prettier-phase-1-pr-1) |
| 2026-09-10 | [Feature-first folder structure on Expo Router](ai/AI_LOG.md#2026-09-10--feature-first-folder-structure-on-expo-router) |

## 4. Prototype 4 release work

| Date | Tool | Prompt | Generated | Human review | Validation |
|---|---|---|---|---|---|
| 2026-12-02 | Claude Code (cloud session) | "The full app deployment for wunified does not seem possible for the deadline. Instead just make us fit the prototype. Read the latest WUnified release and the main code to see what else we need to add or change to fit requirements for prototype 4" (plus the Prototype 4 requirements) | Release `Dockerfile` and nginx probe config, `release.yml` and `android-apk.yml` workflows, `docker-compose.yml` `app` service, `docs/MAINTENANCE_MANUAL.md`, `docs/DEPLOYMENT.md`, `docs/VALIDATION_REPORT.md`, this log, README rewrite, Sentry error reporting | Ronish Rasaily read the diff; on 2026-12-03 he had it audited against the Prototype 4 rubric (next row), and teammate approval is required on [#83](https://github.com/WUnified/wunified/pull/83) | Full local test run recorded in `docs/VALIDATION_REPORT.md`; CI on the PR |
| 2026-12-03 | Claude Code 2.1.336 (CLI, Claude Opus 5.5) | "check my PR and audit it, give me a summary of whats wrong or needs changed", then "fix all issues and remove all placeholders in the readme ailog and more" | Cloudflare Pages Functions `/healthz` and `/readyz` (`functions/`) so the live site has probes, a `?sentry-test` smoke check in `src/lib/monitoring.ts`, `scripts/validation/run-all.sh` and the raw logs in `docs/validation/`, and corrections to the README, manual, runbook, validation report, and this log | Ronish Rasaily chose the fixes from the audit summary and answered the open questions (live URL, Team Lead, what to leave out of this log) before anything was changed | New unit tests for both changes; full validation run archived in `docs/validation/2026-12-03/` |

### Prototype 4 feature pull requests (December 2026)

Opened by Joanna Nguyen with Claude Code (Claude Opus 5.5 trailer on every commit), one
Senior Design I requirement per PR. Each has a full prompt entry in
[`ai/AI_LOG.md`](ai/AI_LOG.md) on its branch. Human review happens on the PR before merge.

| PR | Change | Prompt (from `ai/AI_LOG.md`) | Test files touched |
|---|---|---|---|
| [#84](https://github.com/WUnified/wunified/pull/84) | My listings screen: mark sold or remove | "We need to start working on getting this app finished… we have to turn it in tomorrow at midnight." | 3 |
| [#85](https://github.com/WUnified/wunified/pull/85) | Authors delete their own posts and comments | Same session as #84 | 4 |
| [#86](https://github.com/WUnified/wunified/pull/86) | Organizers edit and delete their own events | "Continue with what I should work on next." | 5 |
| [#87](https://github.com/WUnified/wunified/pull/87) | Listing title/description limits and a price index | "Continue with what I should work on next." | 2 |
| [#88](https://github.com/WUnified/wunified/pull/88) | Filter listings by price range | "Continue." | 2 |
| [#89](https://github.com/WUnified/wunified/pull/89) | Permanently delete your account | "build what is next" | 4 |
| [#90](https://github.com/WUnified/wunified/pull/90) | Download a copy of your data | "now start on next thing" | 3 |
| [#91](https://github.com/WUnified/wunified/pull/91) | Nightly encrypted database backup and restore drill | "start next" | 0 (drill script instead) |
| [#92](https://github.com/WUnified/wunified/pull/92) | Unit line coverage from 78% to 86% | "yes continue while we wait" | 4 |
| [#93](https://github.com/WUnified/wunified/pull/93) | Terms of Use and Privacy Policy acceptance at sign-up | "lets do 1 and 2" (item 1) | 3 |
| [#94](https://github.com/WUnified/wunified/pull/94) | Session tokens in the phone's secure storage | "lets do 1 and 2" (item 2) | 1 |
| [#95](https://github.com/WUnified/wunified/pull/95) | Prices, photos, tab bar overlap, event order, date and time pickers | "lets start, walk me through this to make this process easy for me" (UI review, "looks broken" group) | 7 |
| [#96](https://github.com/WUnified/wunified/pull/96) | Real data on Home, Profile, and board posts | Same session as #95 ("feels fake" group) | 10 |
| [#97](https://github.com/WUnified/wunified/pull/97) | No repeated listings, compact calendar, tidier Profile | Same session as #95 (polish group) | 2 |

Tammy Vu's PRs from the same night, also with Claude Code:

| PR | Change | Prompt (from `ai/AI_LOG.md`) | Test files touched |
|---|---|---|---|
| [#98](https://github.com/WUnified/wunified/pull/98) | Saved listings dropdown | "implement a dropdown that appears when the user clicks the basket icon…" (moved to its own heart button during review so it could merge with #84) | 1 |
| [#99](https://github.com/WUnified/wunified/pull/99) | Static background gradient, and the web tab-overlap fix it needed | "Analyze the existing WUnified codebase and implement a subtle, static gradient on the application background…" | 0 |

Keaton Stwalley's PR from the same night (open at the time of writing):

| PR | Change | Prompt | Test files touched |
|---|---|---|---|
| [#100](https://github.com/WUnified/wunified/pull/100) | Reporting and moderation for listings, board content, and chat messages; user write restrictions; admin CLI | See its entries in [`ai/AI_LOG.md`](ai/AI_LOG.md) | 8 |

All Prototype 4 PRs (#83 to #99) were reviewed with Claude Code on 2026-12-03 at Ronish
Rasaily's request; the findings are posted as review comments on each PR. The same session
added the web confirm dialog to #84, #85, and #86, fixed the data-export download in #90,
gave #98 its own button, and resolved the merge conflicts between the last PRs. It also
checked #100 against everything merged that night (static checks, all test layers, and a
dry run of its migrations against the hosted database), which found and fixed one break:
the data export from #90 no longer typechecked once #100 added `moderation_hidden` columns.

## 5. Review policy and sign-off

Every AI-written change went through the same gate as human code: a pull request using
the [PR template](.github/pull_request_template.md) (AI review with
[`ai/skills/reviewer-agent.md`](ai/skills/reviewer-agent.md), tests per
[`knowledge/testing-strategy.md`](knowledge/testing-strategy.md), RLS for new tables, no
service keys in client code), required CI checks, and approval by a human teammate.

Since 2026-12-03, `main` requires all five CI jobs (quality, api-integration, e2e,
secret-scan, migration-smoke) as well as one approval before a merge.

| Role | Name | Date | Statement |
|---|---|---|---|
| Team Lead | Ronish Rasaily | 2026-12-03 | I certify this log is complete and accurate for Senior Project 2. |
