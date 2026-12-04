import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

import { formatTerminalValue, runAdminMenu } from './menu';
import type { Database } from '../../src/types/database';

async function main(): Promise<void> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new Error(
      'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY before running the CLI.',
    );
  if (!key.startsWith('sb_publishable_')) {
    const parts = key.split('.');
    if (parts.length !== 3)
      throw new Error('Use a publishable or legacy anon key, never a secret key.');
    let payload: unknown;
    try {
      payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    } catch {
      throw new Error('The configured Supabase anon key is invalid.');
    }
    if (
      !payload ||
      typeof payload !== 'object' ||
      !('role' in payload) ||
      payload.role !== 'anon'
    ) {
      throw new Error('Use a publishable or legacy anon key, never a service-role key.');
    }
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new Error('An interactive terminal is required to protect password entry.');
  const parsedUrl = new URL(url);
  if (
    parsedUrl.protocol !== 'https:' &&
    !(
      parsedUrl.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname)
    )
  ) {
    throw new Error('Use HTTPS for remote Supabase connections.');
  }
  let muted = false;
  const output = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const readline = createInterface({ input: process.stdin, output, terminal: true });
  const abort = new AbortController();
  readline.on('close', () => abort.abort());
  const ask = (prompt: string) => readline.question(prompt, { signal: abort.signal });
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false },
  });
  let signedIn = false;
  try {
    const email = (await ask('Admin email: ')).trim();
    process.stdout.write('Password: ');
    muted = true;
    let password: string;
    try {
      password = await ask('');
    } finally {
      muted = false;
      process.stdout.write('\n');
    }
    const { error } = await client.auth.signInWithPassword({ email, password });
    password = '';
    if (error) throw new Error(`Sign-in failed: ${error.message}`);
    signedIn = true;
    await runAdminMenu(client, { ask, write: (text) => process.stdout.write(text) });
  } finally {
    try {
      if (signedIn) {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) process.stderr.write(`Sign-out failed: ${formatTerminalValue(error.message)}\n`);
      }
    } finally {
      await client.auth.stopAutoRefresh();
      readline.close();
    }
  }
}

main().catch((error: unknown) => {
  if (error instanceof Error && error.name === 'AbortError') {
    process.stderr.write('Session interrupted.\n');
  } else {
    process.stderr.write(
      `Admin CLI failed: ${formatTerminalValue(error instanceof Error ? error.message : String(error))}\n`,
    );
    process.exitCode = 1;
  }
});
