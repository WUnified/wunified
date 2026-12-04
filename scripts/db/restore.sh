#!/bin/sh
# Loads a data dump from scripts/db/backup.sh into a database that already has every
# migration applied, REPLACING its public data and its auth users.
#
#   DATABASE_URL=postgres://... sh scripts/db/restore.sh wunified-2026-12-03.sql
#
# Runs as one transaction: if any row fails to load, nothing changes.
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"
IN="${1:?usage: restore.sh <backup.sql>}"

{
  # Replica mode skips triggers and foreign-key checks while loading. The rows were
  # already valid in the source database, and table order in a dump can't satisfy
  # every foreign key (chat_members and chat_messages point at each other).
  echo "set session_replication_role = replica;"

  # Empty the target first so a seeded or half-used database restores to exactly the
  # backup. CASCADE also clears auth sessions, so everyone signs in again afterwards.
  cat <<'SQL'
do $$
declare
  public_tables text;
begin
  select string_agg(format('%I.%I', schemaname, tablename), ', ')
    into public_tables
  from pg_tables
  where schemaname = 'public';

  execute 'truncate auth.users, auth.identities, ' || public_tables || ' cascade';
end;
$$;
SQL

  # pg_dump 17 emits this setting; older servers reject it, and the dump doesn't need it.
  sed '/^SET transaction_timeout/d' "$IN"
} | psql "$DATABASE_URL" --no-psqlrc --quiet -v ON_ERROR_STOP=1 --single-transaction -o /dev/null -f -

echo "[restore] loaded $IN"
