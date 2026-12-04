# Database Backups (INTEG-09)

The Supabase free plan has no managed backups or point-in-time recovery, so we keep our
own. The pieces:

| Piece | What it does |
|---|---|
| [`.github/workflows/db-backup.yml`](../.github/workflows/db-backup.yml) | Every night at 08:00 UTC (2 a.m. Wichita), dumps the hosted database, encrypts the dump, and keeps it as a workflow artifact for 30 days. Can also be run by hand from the Actions tab. |
| [`scripts/db/backup.sh`](../scripts/db/backup.sh) | Data-only `pg_dump` of every `public` table plus `auth.users` and `auth.identities`. |
| [`scripts/db/restore.sh`](../scripts/db/restore.sh) | Replaces a migrated database's data with a dump, in one transaction. |
| [`scripts/db/drill.js`](../scripts/db/drill.js) (`npm run db:drill`) | Restore drill: backs up the dev database, restores it into a fresh throwaway stack, and checks every table's row count matches. |

## Why data-only

The schema lives in `supabase/migrations`, so a restore is: apply the migrations to an
empty database, then load the data. Dumping only data keeps the file small and avoids
Supabase-managed schemas we don't own. The cost is that **the restore target must
already have every migration that existed when the backup was taken**. Restoring an
old backup into a newer schema works as long as later migrations only added things.

## Not covered

- **Storage files** (avatars, listing and post photos, chat media). They live in
  Supabase Storage, not Postgres. After a restore, rows still point at their paths, so
  the photos show up only if the Storage bucket still exists.
- **Auth sessions and refresh tokens**. Everyone signs in again after a restore.
  Passwords still work because `auth.users` keeps the password hashes.

## One-time setup (after the hosted project exists)

Add two repository secrets (Settings → Secrets and variables → Actions):

- `SUPABASE_DB_URL`: the **Session pooler** connection string from Supabase
  (Project → Connect). Use the pooler URL, not "Direct connection": on the free plan
  the direct host is IPv6-only, and GitHub's runners only have IPv4.
- `BACKUP_PASSPHRASE`: a long random passphrase. Store it in the team's password
  manager too. Without it, the backups can't be decrypted.

Until `SUPABASE_DB_URL` is set, the nightly run skips with a notice instead of failing.
If the URL is set but the passphrase isn't, the run fails rather than uploading an
unencrypted dump. The repo is public, so any signed-in GitHub user could download an
unencrypted artifact, and it holds emails and password hashes.

GitHub disables scheduled workflows in a public repo after 60 days without commits.
If the repo goes quiet after the semester, re-enable it from the Actions tab.

## Restoring

1. Download the artifact (Actions → Nightly database backup → a run → Artifacts) and
   unzip it.
2. Decrypt it (you will be asked for `BACKUP_PASSPHRASE`):
   `gpg --output wunified-YYYY-MM-DD.sql --decrypt wunified-YYYY-MM-DD.sql.gpg`
3. Make sure the target database has every migration applied. That means a fresh
   Supabase project with `supabase db push`, or the local stack.
4. Run, with the target's connection string. **This replaces all data in the target:**
   `DATABASE_URL=postgres://... sh scripts/db/restore.sh wunified-YYYY-MM-DD.sql`

`restore.sh` needs `psql`. If you don't have it, run it inside the Postgres image the
way `drill.js` does.

## Restore drill

`npm run db:drill` (needs the dev stack running) proves the backup and restore scripts
still work against the current schema. Run it after any migration that adds a table.

Last drill: 2026-12-03, from the local dev database into a fresh stack. It passed with
Postgres 15 tools and again with Postgres 17 tools (the version CI uses): 15 tables,
every row count matched (22 users, 60 listings, 44 chat messages, ...).

`pg_dump` 17 writes `SET transaction_timeout`, which Postgres 15 rejects, so
`restore.sh` strips that line. The local stack runs 15.8, and hosted Supabase runs 17.
