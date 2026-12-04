import type { SupabaseClient } from '@supabase/supabase-js';

import { isSignedOutAuthError } from './authErrors';
import { isRemoteImageUrl, parseImageRefs, type StorageBucket } from './imagePaths';
import type { Database } from '../../types/database';
import { supabase } from '../supabase';

type DbClient = SupabaseClient<Database> | null;

export type OwnedFiles = Partial<Record<StorageBucket, string[]>>;

function requireClient(client: DbClient): SupabaseClient<Database> {
  if (!client) {
    throw new Error('Supabase is not configured.');
  }
  return client;
}

async function requireUserId(client: SupabaseClient<Database>): Promise<string> {
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error && !isSignedOutAuthError(error)) {
    throw new Error(`Failed to load current user: ${error.message}`);
  }
  if (error || !user) {
    throw new Error('You must be signed in to delete your account.');
  }
  return user.id;
}

function storedPaths(values: unknown[]): string[] {
  return values.flatMap((value) => parseImageRefs(value).map((ref) => ref.path));
}

// Storage objects are not tied to rows by foreign keys, so the paths have to be read
// from the rows before those rows are deleted.
async function listOwnedFiles(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<OwnedFiles> {
  const [profile, listings, posts, messages] = await Promise.all([
    client.from('profiles').select('avatar').eq('user_id', userId).maybeSingle(),
    client.from('market_listings').select('images').eq('seller_id', userId),
    client.from('board_posts').select('images').eq('author_id', userId),
    client.from('chat_messages').select('media').eq('sender_id', userId),
  ]);
  const failed = [profile, listings, posts, messages].find((result) => result.error);
  if (failed?.error) {
    throw new Error(`Failed to delete account: ${failed.error.message}`);
  }

  const avatar = profile.data?.avatar;
  return {
    avatars: avatar && !isRemoteImageUrl(avatar) ? [avatar] : [],
    'listing-images': storedPaths((listings.data ?? []).map((row) => row.images)),
    'post-images': storedPaths((posts.data ?? []).map((row) => row.images)),
    'chat-media': storedPaths((messages.data ?? []).map((row) => row.media)),
  };
}

// Permanently deletes the signed-in user's account and everything they own.
// The delete_my_account RPC is the security boundary: it only ever deletes the
// caller (auth.uid()), never an ID passed in.
// Returns the storage paths the user owned so the caller can remove the files.
export async function deleteCurrentAccount(dbClient: DbClient = supabase): Promise<OwnedFiles> {
  const client = requireClient(dbClient);
  const userId = await requireUserId(client);
  const files = await listOwnedFiles(client, userId);

  const { error } = await client.rpc('delete_my_account');
  if (error) {
    throw new Error(`Failed to delete account: ${error.message}`);
  }
  return files;
}
