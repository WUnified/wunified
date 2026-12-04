# WUnified Knowledge Base

Durable project knowledge for WUnified — the decisions, patterns, and constraints that
aren't obvious from reading the code.

**Two audiences, one source of truth.** Teammates read these docs to get oriented and
unblock themselves. AI reads them to research the project and follow its decisions
instead of generic defaults. Because both rely on it, keep it accurate: when a change
makes a doc here wrong, fix the doc in the same PR.

## Start here

| Doc | For |
|---|---|
| [guides/quickstart.md](guides/quickstart.md) | Get the app running locally. |
| [guides/how-to-add-a-screen.md](guides/how-to-add-a-screen.md) | Add a new tab/route screen. |
| [guides/how-to-add-a-component.md](guides/how-to-add-a-component.md) | Add a reusable UI component. |
| [guides/how-to-add-a-feature-module.md](guides/how-to-add-a-feature-module.md) | Add domain logic under `src/features/`. |
| [guides/working-with-ai.md](guides/working-with-ai.md) | How the AI-first workflow works + the loop for one change. |

## Reference

| Doc | Covers |
|---|---|
| [architecture.md](architecture.md) | System design, repository layout, data flow. |
| [feature-module-structure.md](feature-module-structure.md) | How feature code is organized and where it goes. |
| [design-system.md](design-system.md) | Figma-to-code mapping for colors, radius, and text styles. |
| [community-events.md](community-events.md) | Community Events screen scope and mock-data constraints. |
| [marketplace-ranking.md](marketplace-ranking.md) | How the Marketplace "Recommended" sort scores and orders listings. |
| [marketplace-search.md](marketplace-search.md) | How Marketplace search matches, grades, and orders listings. |
| [marketplace-price-suggestion.md](marketplace-price-suggestion.md) | How new listings get a suggested price from comparable listings. |
| [home-dashboard.md](home-dashboard.md) | Where Home's notifications, events and clubs, board comment counts, and Profile stats come from. |
| [listing-moderation.md](listing-moderation.md) | Listing reports, admin decisions, visibility, and limitations. |
| [content-moderation.md](content-moderation.md) | Board and private-message reports, evidence retention, and admin access. |
| [user-moderation.md](user-moderation.md) | User write restrictions and cross-content moderation history. |
| [admin-cli.md](admin-cli.md) | Temporary command-line administration workflow. |
| [testing-strategy.md](testing-strategy.md) | Unit vs. API integration tests: when each is required, how to write them, style. |

## Deep dives

| Doc | Covers |
|---|---|
| [rls-patterns.md](rls-patterns.md) | Approved Postgres Row-Level Security policy templates. |
| [storage.md](storage.md) | Image storage buckets, path conventions, and upload flow. |
| [auth-session-management.md](auth-session-management.md) | Supabase Auth init, session access, explicit error handling. |
| [error-handling-patterns.md](error-handling-patterns.md) | Error classification and layer-by-layer handling. |
| [clubs.md](clubs.md) | Club data access, join-request lifecycle, ownership triggers. |
| [backups.md](backups.md) | Nightly encrypted database backups, restoring, and the restore drill. |

## Outside this folder

- [`/AGENTS.md`](../AGENTS.md) — the ruleset (conventions, quality bar, the knowledge and
  AI-log rules). Read first.
- [`/ai/skills/`](../ai/skills/) — task runbooks.
- [`/ai/AI_LOG.md`](../ai/AI_LOG.md) — log of major AI changes.
- The AI-first workflow itself: [guides/working-with-ai.md](guides/working-with-ai.md).
