# WUnified

[![CI](https://github.com/WUnified/wunified/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/WUnified/wunified/actions/workflows/ci.yml)
[![Release](https://github.com/WUnified/wunified/actions/workflows/release.yml/badge.svg)](https://github.com/WUnified/wunified/actions/workflows/release.yml)
[![Latest release](https://img.shields.io/github/v/release/WUnified/wunified?include_prereleases&label=release)](https://github.com/WUnified/wunified/releases/latest)
![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-3FCF8E?logo=supabase&logoColor=white)

**The campus marketplace and social hub for Wichita State students.** Buy and sell with
other Shockers, post to the community board, find and RSVP to campus events, run your
club, and message classmates, all in one app that only verified WSU students can join.

Built by Team Campus Core for WSU Senior Design II (CS 598).

| | |
|---|---|
| **Live app** | **https://wunified.pages.dev** |
| **Downloads** | [Latest release](https://github.com/WUnified/wunified/releases/latest): Docker image, Android APK, web build |
| **Docs** | [Maintenance manual](docs/MAINTENANCE_MANUAL.md) · [Deployment runbook](docs/DEPLOYMENT.md) · [Validation report](docs/VALIDATION_REPORT.md) · [AI usage log](AI_USAGE_LOG.md) |

---

## Contents

- [Features](#features)
- [User guide](#user-guide)
- [Get the app](#get-the-app)
- [Build and run from source](#build-and-run-from-source)
- [Testing and CI](#testing-and-ci)
- [Architecture](#architecture)
- [Contributing](#contributing)
- [Team](#team)

## Features

| Area | What you can do |
|---|---|
| **Marketplace** | Browse, search, sort, and filter listings by category (textbooks, housing, tickets, services, general) and price range; a "Recommended" ranking; post a listing with up to 5 photos and a suggested price; tap a photo to see it full screen; message the seller in one tap; save listings with the heart and find them under **Saved**; **My listings** to mark items sold or remove them |
| **Home** | Your unread chats, events you're going to this week, upcoming campus events, and your clubs; the community board feed with posts, photos, and comment counts; delete your own posts and comments |
| **Community** | Campus events split into upcoming and past, a week or month calendar, date and location filters, RSVP and My Events, event creation with date and time pickers, and editing or deleting events you organize |
| **Chat** | Direct, group, club, and marketplace conversations; photos; unread counts; inbox search; live updates |
| **Profile** | Display name, avatar, and your WSU-verified badge; your listing, post, and club counts and recent posts; download a copy of your data; permanently delete your account |
| **Trust** | Only `@wichita.edu` / `@shockers.wichita.edu` addresses can sign up, sign-up requires agreeing to the Terms of Use and Privacy Policy, and posting requires a confirmed email. Every table is protected by row-level security, and on phones the login session is kept in the device's secure storage. |

Out of scope by design: academic tools (schedules, finances, degree planning, myWSU).

## User guide

1. **Create an account.** Open the app, tap **Create an account**, and sign up with your
   WSU email. Confirm the email from your inbox; that marks your account WSU-verified,
   which you need before you can post, sell, create events, or start chats.
2. **Buy something.** On **Marketplace**, search or pick a category, open a listing, and
   tap **Message seller** to start a conversation about that item.
3. **Sell something.** On **Marketplace**, tap the **Create listing** button, add up to five photos, a
   title, description, category, and price (WUnified suggests a price from similar
   listings). Tap the **My listings** button at the top of Marketplace to mark an item
   sold or remove it.
4. **Post to the community.** On **Home**, tap **Create a post**, add a title, message,
   and optional photos. Tap any post to read and add comments. Your own posts and
   comments have a **Delete** action.
5. **Find events.** On **Community**, browse **Discover**, filter by date or location,
   tap **Going** to RSVP, and see your list under **My Events**. Tap **Create event** to
   host one; events you organize show **Edit** and **Delete**.
6. **Chat.** On **Chat**, start a direct or group conversation, search your inbox, or
   open your marketplace and club chats. Attach photos with the photo button.
7. **Manage your account.** On **Profile**, tap **Edit profile** to change your display
   name or photo, **Download my data** for a JSON copy of everything you've posted,
   **Delete account** to remove it permanently, or **Sign out**.

**Showcase demo account:** `demo@example.test` / `wunified-test-password`. It comes from
the demo data in `supabase/seed.sql` and works on the local stack and the release image
run with `--profile prod`. On the live site it exists only while the showcase demo data
is loaded, and it is removed afterwards (see
[DEPLOYMENT.md](docs/DEPLOYMENT.md#1-backend-hosted-supabase)), because a published
password must not stay valid in production.

## Get the app

Every tagged release attaches its artifacts to the
[GitHub release page](https://github.com/WUnified/wunified/releases/latest).

### Web

Open the live app URL above in any modern browser. Nothing to install.

### Docker image (self-contained runnable artifact)

The release image serves the production web build with nginx on port 8080, with
liveness (`/healthz`) and readiness (`/readyz`) probes.

```bash
# From GitHub Container Registry
docker run --rm -p 8080:8080 ghcr.io/wunified/wunified:v1.0.0-RELEASE

# Or from the release download, no registry needed
docker load < wunified-image-v1.0.0-RELEASE.tar.gz
docker run --rm -p 8080:8080 ghcr.io/wunified/wunified:v1.0.0-RELEASE
```

Open http://localhost:8080. The release image talks to the production backend.

**Fully offline, with its own backend:** from a clone of this repo, run the release image
against a local database, auth server, and API, all in containers, with demo data:

```bash
cp .env.example .env
docker compose --profile prod up --build app
```

Then open http://localhost:8080 and sign in as `demo@example.test` /
`wunified-test-password`.

### Android

Download `wunified-v1.0.0-RELEASE.apk` from the release page onto an Android phone, open
it, and allow installing from this source when prompted. (It's signed for sideloading,
not the Play Store.)

### iOS

There is no App Store build. On an iPhone, use the live web app, or run the project in
[Expo Go](https://expo.dev/go) from source (below).

## Build and run from source

**Requirements:** Node.js 20+, npm, and Docker (Desktop, or Engine with Compose v2).

```bash
git clone https://github.com/WUnified/wunified.git
cd wunified
cp .env.example .env      # local-only defaults; works unedited
docker compose up         # or: npm run dev:up
```

Open **http://localhost:8081**. The first run pulls Postgres, GoTrue, PostgREST, storage,
and nginx and builds the web image (about 3 to 6 minutes); later starts take seconds.

| Service | Where | Purpose |
|---|---|---|
| Expo web (hot reload) | http://localhost:8081 | The app in development |
| Release image (`--profile prod`) | http://localhost:8080 | The production build |
| API gateway | http://localhost:54321 | Supabase-style API: `/auth/v1/*`, `/rest/v1/*`, `/storage/v1/*` |
| Postgres | `postgresql://postgres:postgres@localhost:54322/postgres` | Migrated and seeded on start |
| Studio | http://localhost:54323 | DB browser: `docker compose --profile studio up` |

```bash
npm run dev:down    # stop
npm run dev:reset   # wipe the database and start fresh
npm run dev:logs    # follow logs
```

**On a phone or simulator:** `npm install`, then `npm start` (or `npm run ios` /
`npm run android`) and scan the QR code with Expo Go. Point `.env` at a backend the device
can reach; see [quickstart](knowledge/guides/quickstart.md).

**Build the release artifacts yourself:**

```bash
# Static web build
EXPO_PUBLIC_SUPABASE_URL=... EXPO_PUBLIC_SUPABASE_ANON_KEY=... \
  npx expo export --platform web --output-dir dist/web

# Release Docker image
docker build -t wunified \
  --build-arg EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co \
  --build-arg EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key> .
```

Deploying to production (Supabase, web host, custom domain, Sentry, uptime monitoring,
and the release tag) is covered step by step in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Testing and CI

```bash
npm test                   # unit tests, no Docker needed
npm run test:integration   # API tests against a fresh throwaway stack (Docker)
npm run test:e2e           # browser journeys against the same stack (Docker)
npm run test:check         # every src/lib/db module has an integration suite
npm run typecheck && npm run lint && npm run format:check
```

| Layer | What's real |
|---|---|
| Unit | One function, hook, or component |
| API integration | Repositories, auth, access rules, and SQL against a real database |
| End-to-end | The web app in a real browser against a real database |

`npm run validate:archive` runs every layer and saves the raw logs to
`docs/validation/<date>/`. Current counts and the unit, integration, end-to-end,
performance, security, and accessibility results are in the
[validation report](docs/VALIDATION_REPORT.md), with the raw logs in
[`docs/validation/`](docs/validation/).

Every pull request and push to `main` runs [`ci.yml`](.github/workflows/ci.yml):
`quality` (typecheck, lint, format, coverage), `api-integration`, `e2e`, `secret-scan`
(TruffleHog), and `migration-smoke` (every migration applied twice from scratch). Version
tags run [`release.yml`](.github/workflows/release.yml) and
[`android-apk.yml`](.github/workflows/android-apk.yml) to build and attach the release
artifacts.

## Architecture

```
Route (app/) → Screen → Feature hook → Feature api → Repository (src/lib/db) → Supabase → Postgres + RLS
```

- **Client:** Expo SDK 58, React Native 0.88, React 19, TypeScript strict, Expo Router.
- **Backend:** Supabase Auth, PostgREST, Storage, and Realtime over PostgreSQL (15 in the
  local Docker stack, 17 on hosted Supabase). No
  custom server: row-level security and `security definer` SQL functions enforce the
  rules.
- **Data access:** one repository class per domain in `src/lib/db/`, the only code that
  touches Supabase.
- **Monitoring:** Sentry error reporting (when `EXPO_PUBLIC_SENTRY_DSN` is set), liveness
  and readiness probes at `/healthz` and `/readyz` on both the live site (Cloudflare Pages
  Functions) and the release container (nginx), and an uptime monitor.

The [maintenance manual](docs/MAINTENANCE_MANUAL.md) has the full architecture, component
structure, ERD, API specification, operations guide, and contributor guidelines. Topic
notes live in [`knowledge/`](knowledge/README.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) (branches, Conventional Commits, PR checklist) and
[AGENTS.md](AGENTS.md) (coding rules). Development is AI-assisted with human review of
every diff. Each PR adds its prompt to [`ai/AI_LOG.md`](ai/AI_LOG.md), the running
per-change log; [AI_USAGE_LOG.md](AI_USAGE_LOG.md) is the semester summary compiled from it
and from git history. Agent runbooks are in [`ai/skills/`](ai/skills/).

## Team

| Name | Role |
|---|---|
| Ronish Rasaily | Infrastructure & System Architecture Lead |
| Tammy Vu | Frontend & UX Lead |
| Keaton Stwalley | Backend & Integration Lead |
| Joanna Nguyen | Data & Algorithm Lead |
