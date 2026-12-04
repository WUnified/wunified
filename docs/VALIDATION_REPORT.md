# Validation Report

WUnified, Prototype 4 (v1.0.0 release candidate). The test counts and coverage below come
from the run archived in [`docs/validation/2026-12-03/`](validation/2026-12-03/): one log
per step plus `summary.txt`, which records the exact commit tested. The performance and
accessibility measurements were taken on December 2, 2026, against the same code without
the December 3 probe and monitoring additions, which don't change what the browser loads.

**Re-run before tagging.** Run `npm run validate:archive` on the final `main` commit
(after the Prototype 4 feature PRs #84 to #94 merge). It writes a new dated folder under
`docs/validation/`; copy its counts into the summary table below and commit both.

## Summary

| Area | Result | Status |
|---|---|---|
| Static checks (types, lint, format, test coverage map) | All pass | Pass |
| Unit tests | 366 of 366 passed, 62 suites; 78.1% line coverage | Pass |
| API integration tests | 166 of 166 passed, 10 suites, against a real Postgres + auth stack | Pass |
| End-to-end tests | 18 of 18 user journeys passed in Chromium | Pass |
| Performance | API reads p95 under 15 ms locally; Lighthouse performance 90 desktop, 50 mobile | Pass, with findings |
| Security | Row-level security on all 13 tables, 47 access-rule tests pass, secret scan in CI; 8 dependency advisories, none in the shipped bundle | Pass, with findings |
| Accessibility | Lighthouse accessibility 100; axe found 4 issue types, 3 fixed, 1 open | Pass, with findings |

## 1. Static checks

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test:check
```

| Check | Tool | Result |
|---|---|---|
| Type check | TypeScript 6, `strict` | 0 errors |
| Lint | ESLint 9 with typescript-eslint (type-aware rules) | 0 errors, 0 warnings |
| Format | Prettier 3 | All files formatted |
| Coverage map | `scripts/test/check-integration-coverage.js` | Every `src/lib/db` module has an integration suite |

## 2. Unit tests

```bash
npm test -- --coverage
```

**366 passed, 0 failed, 0 skipped** in 62 suites (Jest 30, `jest-expo` preset, React Native
Testing Library). Unit tests run with no network or database: each checks one function, hook,
or component, with the repository layer mocked.

| Coverage (unit tests only) | % |
|---|---|
| Statements | 76.91 |
| Branches | 68.23 |
| Functions | 71.56 |
| Lines | 78.10 |

The repositories in `src/lib/db` are deliberately covered by the integration suite instead of
mocks, so these figures understate how much of the code is exercised overall.

## 3. API integration tests

```bash
npm run test:integration
```

**166 passed, 0 failed** in 10 suites. Each run starts a fresh, throwaway Docker stack
(Postgres 15, the local stack's version, with every migration applied, GoTrue auth, PostgREST, storage, and the nginx
gateway), signs real users in, and calls the same repository classes the app uses.

| Suite | Tests |
|---|---|
| `club_memberships.int.test.ts` | 36 |
| `chat.int.test.ts` | 30 |
| `storage.int.test.ts` | 21 |
| `clubs.int.test.ts` | 17 |
| `listings.int.test.ts` | 16 |
| `events.int.test.ts` | 13 |
| `profiles.int.test.ts` | 11 |
| `board_posts.int.test.ts` | 9 |
| `wsuVerification.int.test.ts` | 8 |
| `chatInbox.int.test.ts` | 5 |

## 4. End-to-end tests

```bash
npm run test:e2e
```

**18 passed, 0 failed** in 1.1 minutes (Playwright, Chromium). The app is exported for the web
against a fresh stack and driven in a real browser, exactly as a student would use it.

| # | Journey |
|---|---|
| 1 | A signed-out visitor is sent to log in, then signs up and reaches the app |
| 2 | A wrong password shows the error and stays on the login screen |
| 3 | A user edits their profile and signs out |
| 4 | A seller publishes a listing and finds it in the feed |
| 5 | A buyer messages a seller from a listing |
| 6 | A user replies from the chat inbox |
| 7 | A user publishes a community post |
| 8 | A user comments on a post |
| 9 | A user creates an event, RSVPs, and cancels |
| 10 | A user filters events by location |
| 11 | A session survives a reload, and signing back in works |
| 12 | Browsing filters listings by category |
| 13 | Sorting by price orders search results lowest first |
| 14 | A seller publishes a listing with a photo |
| 15 | A user starts a direct chat from the new message screen |
| 16 | A user creates a group chat |
| 17 | A user sends a photo in a chat |
| 18 | A user searches the inbox and opens the marketplace folder |

## 5. Performance

### API response times

Fifty requests per call, signed in as a seeded student, against the local Docker stack (the
same services as production, on one machine, so these times exclude internet latency).

| Call | p50 (ms) | p95 (ms) | Max (ms) |
|---|---|---|---|
| Sign in (`POST /auth/v1/token`) | 11.3 | 14.1 | 17.8 |
| Active listings with seller profiles | 4.4 | 7.0 | 11.8 |
| Board posts, first page of 20 | 2.8 | 3.6 | 15.1 |
| Events | 3.1 | 4.6 | 21.8 |
| My chats | 9.4 | 10.6 | 15.6 |
| Clubs, first page of 20 | 2.5 | 3.9 | 11.7 |

Against hosted Supabase, expect each call to add one network round trip (typically 30 to 100
ms from Wichita to a US region).

### Web app load (Lighthouse 12)

Login page of the release Docker image (nginx with gzip, the production web export), and of
the same export served without compression for comparison.

| Build | Profile | Performance | First contentful paint | Largest contentful paint | Total blocking time | Layout shift |
|---|---|---|---|---|---|---|
| Release image (gzip) | Desktop | 90 | 0.8 s | 1.8 s | 80 ms | 0.006 |
| Release image (gzip) | Mobile (slow 4G, 4x CPU slowdown) | 50 | 2.7 s | 10.6 s | 720 ms | 0.01 |
| Uncompressed | Desktop | 84 | 0.8 s | 2.5 s | 100 ms | 0.006 |
| Uncompressed | Mobile | 44 | 4.4 s | 14.9 s | 640 ms | 0.01 |

### Bundle size

| | Raw | Gzipped |
|---|---|---|
| All JavaScript | 1.77 MB | 0.46 MB |
| Main entry chunk | 1.12 MB | 0.29 MB |
| Page weight on first load | 2.5 MiB | 1.7 MiB |

**Findings.**
- Mobile load is slow mainly because the 1.12 MB entry chunk must be downloaded and parsed
  before anything renders. Gzip in the release image (Cloudflare Pages and Netlify compress
  by default) cut the mobile largest contentful paint from 14.9 s to 10.6 s; splitting the
  entry chunk by route is the next step after the showcase.
- The marketplace screen loads every active listing in one request (no pagination). This is
  fine at showcase scale and is listed in the maintenance manual as a known limitation.

## 6. Security

| Control | How it was verified | Result |
|---|---|---|
| Row-level security on every table | Migrations enable RLS on all 13 public tables; `migration-smoke` in CI applies them twice from scratch | Enabled on 13 of 13 |
| Access rules | 47 of the integration tests assert that a user **cannot** do something: act for another user, write to a chat they are not in, manage a club they don't run, act while signed out or unverified | 47 of 47 pass |
| WSU-only sign-up | `wsuVerification.int.test.ts` signs up with allowed and disallowed email domains | 8 of 8 pass |
| File uploads | `storage.int.test.ts`: type and 5 MB size limits, owner-only writes, private chat media | 21 of 21 pass |
| No secrets in the repo | TruffleHog runs on every pull request and push (`secret-scan` job) | Passing on `main` |
| Client keys | Only the public anon key is built into the app; the service role key is never read by client code | Confirmed by code review |
| Error reports | Sentry is set with `sendDefaultPii: false` and no session replay | Configured |

### Dependency advisories (`npm audit`)

| Scope | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| Production dependencies | 1 | 1 | 5 | 1 | 8 |
| All dependencies (with dev tools) | 1 | 1 | 27 | 1 | 30 |

None of the eight production advisories reach code that runs in a student's browser or phone.
Each sits in build-time tooling that `npm audit` counts as production only because the
`expo` package depends on it:

| Package | Severity | Where it runs | Why the app is not exposed |
|---|---|---|---|
| `cross-spawn` | Critical | Expo CLI on the developer's machine | Command injection on **Windows** when spawning batch files; never bundled |
| `ws` | High | Expo CLI dev server and the Node build of `@supabase/realtime-js` | Browsers and React Native use their built-in WebSocket, not `ws` |
| `glob`, `minimatch`, `@expo/fingerprint`, `expo` | Moderate | Build tooling | File matching at build time only |
| `terser` | Moderate | Minifier at build time | Source map handling during the build |
| `node-forge` | Low | Expo CLI code signing | Not used by the web or Android build |

Fixes exist upstream for most of these. Applying them means moving the Expo toolchain to newer
patch versions, which the team should do and re-test after the showcase rather than days
before it.

## 7. Accessibility

Checked against WCAG 2.1 Level A and AA with axe-core 4 on every main screen (Login, Sign up,
and the five tabs, signed in as a seeded student), plus Lighthouse's accessibility audit.

| Screen | Rules passed | Violations before fixes | Violations after fixes |
|---|---|---|---|
| Login | 16 | 1 (invalid `autocomplete`) | 0 |
| Sign up | 17 | 1 (invalid `autocomplete`) | 0 |
| Home | 22 | 1 (label in name, 1 element) | 1 (label in name, 1 element) |
| Marketplace | 25 | 2 (label in name, 5 elements; contrast, 1 element) | 1 (label in name, 6 elements) |
| Community | 28 | 1 (label in name, 1 element) | 1 (label in name, 1 element) |
| Chat | 25 | 1 (label in name, 5 elements) | 1 (label in name, 7 elements) |
| Profile | 24 | 1 (ARIA label on a plain `div`) | 0 |

Lighthouse accessibility score: **100** (desktop and mobile, Login page). The "after"
column was measured on the release Docker image.

**Fixed in this release.**
- The password fields used React Native's Android-only autofill names (`password`,
  `password-new`), which browsers ignore. They now use `current-password` and `new-password`,
  so password managers fill them on every platform.
- The profile photo now has the image role, so screen readers announce its label.
- Muted text was 4.45:1 against the card background, just under the 4.5:1 minimum; the
  muted text color was lightened slightly to pass (4.73:1).

**Open.** WCAG 2.5.3, Label in Name (Level A): tappable cards (listings, chat rows, the RSVP
button, the notification bell) have spoken labels such as "View Mini fridge" that do not
contain all of the card's visible text. Screen readers still announce a useful name, but
voice-control users who say the visible text may not hit the card. The element counts above
vary with the seeded data shown. The fix is to build each card's `accessibilityLabel` from
its visible text, or drop the label so the visible text becomes the name.

## 8. Continuous integration

Every pull request and push to `main` runs `.github/workflows/ci.yml`:

| Job | What it runs |
|---|---|
| `quality` | Type check, lint, format, unit tests with coverage |
| `api-integration` | The 166 integration tests against a fresh stack |
| `e2e` | The 18 browser journeys |
| `secret-scan` | TruffleHog over the changes |
| `migration-smoke` | Every migration applied to an empty database, twice |

The most recent run on `main` passed all five jobs. One earlier pull request (#81) merged
while `api-integration` was failing; #82 fixed it. Since 2026-12-03, branch protection on
`main` requires all five jobs to pass, plus one approving review, before a merge.

## Reproducing this report

`npm run validate:archive` runs the static checks, unit, integration, and end-to-end
tests and `npm audit`, and saves each step's raw output to `docs/validation/<date>/`.
Step by step:

```bash
cp .env.example .env
npm ci
npm run typecheck && npm run lint && npm run format:check && npm run test:check
npm test -- --coverage
npm run test:integration      # needs Docker
npm run test:e2e              # needs Docker; first run: npx playwright install chromium
npm audit --omit=dev
```

The performance and accessibility checks used Lighthouse 12 and axe-core 4 against the
exported web app (`dist/e2e/web`) served on port 8090, with the test stack left running
(`KEEP_STACK=1 npm run test:e2e`).
