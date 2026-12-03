#!/usr/bin/env node
// Restore drill (INTEG-09): proves a backup can actually be restored.
//
//   npm run db:drill
//
// 1. Backs up the running dev database (or SOURCE_DATABASE_URL) with backup.sh.
// 2. Starts the throwaway test stack, which applies every migration (and the seed).
// 3. Restores the backup into it with restore.sh, replacing the seed data.
// 4. Compares the row count of every backed-up table between source and restore.
//
// pg_dump/psql run inside the official Postgres image, so nobody needs them installed.
// PG_IMAGE must match the source server's major version or be newer.

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { ROOT, finish, startStack } = require('../test/stack');

const PG_IMAGE = process.env.PG_IMAGE ?? 'postgres:15.8-alpine';
// From inside a container, the host's published ports are at host.docker.internal.
const SOURCE_URL =
  process.env.SOURCE_DATABASE_URL ??
  'postgres://postgres:postgres@host.docker.internal:54322/postgres';
const TARGET_URL = `postgres://postgres:postgres@host.docker.internal:${process.env.TEST_DB_HOST_PORT ?? '55322'}/postgres`;

const COUNT_SQL = `
  select table_schema || '.' || table_name || '=' ||
    (xpath('/row/c/text()', query_to_xml(
      format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text
  from information_schema.tables
  where table_type = 'BASE TABLE'
    and (table_schema = 'public' or (table_schema = 'auth' and table_name in ('users', 'identities')))
  order by 1;`;

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wunified-drill-'));
const dumpFile = 'drill.sql';

function inPostgres(databaseUrl, args) {
  const result = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--add-host',
      'host.docker.internal:host-gateway',
      '-e',
      `DATABASE_URL=${databaseUrl}`,
      '-v',
      `${path.join(ROOT, 'scripts/db')}:/scripts:ro`,
      '-v',
      `${workDir}:/work`,
      '-w',
      '/work',
      PG_IMAGE,
      ...args,
    ],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) {
    throw new Error(`${args.join(' ')} failed:\n${result.stderr || result.stdout}`);
  }
  return result.stdout;
}

function tableCounts(databaseUrl) {
  return inPostgres(databaseUrl, ['sh', '-c', `psql "$DATABASE_URL" -tA -c "${COUNT_SQL}"`])
    .trim()
    .split('\n');
}

let status = 1;
try {
  console.log(`[drill] backing up ${SOURCE_URL.replace(/:[^:@/]+@/, ':***@')} ...`);
  console.log(inPostgres(SOURCE_URL, ['sh', '/scripts/backup.sh', dumpFile]).trim());
  const expected = tableCounts(SOURCE_URL);

  startStack();
  console.log(inPostgres(TARGET_URL, ['sh', '/scripts/restore.sh', dumpFile]).trim());
  const actual = tableCounts(TARGET_URL);

  const mismatches = expected.filter((line, index) => line !== actual[index]);
  if (expected.length !== actual.length || mismatches.length > 0) {
    console.error('[drill] FAILED. Source vs restored:');
    console.error(expected.map((line, index) => `  ${line}  |  ${actual[index]}`).join('\n'));
  } else {
    console.log(`[drill] PASSED: ${expected.length} tables, every row count matches.`);
    console.log(expected.map((line) => `  ${line}`).join('\n'));
    status = 0;
  }
} catch (error) {
  console.error(`[drill] ${error.message}`);
} finally {
  fs.rmSync(workDir, { recursive: true, force: true });
}
finish(status);
