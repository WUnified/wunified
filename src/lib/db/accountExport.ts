import type { SupabaseClient } from '@supabase/supabase-js';

import { isSignedOutAuthError } from './authErrors';
import type { Database } from '../../types/database';
import { supabase } from '../supabase';

type DbClient = SupabaseClient<Database> | null;
type Tables = Database['public']['Tables'];
type Row<T extends keyof Tables> = Tables[T]['Row'];

// Bump when the shape changes so a student (or a future import tool) can tell
// which layout an old file uses.
export const DATA_EXPORT_VERSION = 1;

// Only the columns COLUMNS.profiles selects, so adding a profile column (for example
// the terms acceptance from ETH-03/04) doesn't break this type before it's exported.
type ExportedProfile = Pick<
  Row<'profiles'>,
  'user_id' | 'username' | 'display_name' | 'avatar' | 'wsu_verified' | 'created_at' | 'updated_at'
>;

export type PersonalDataExport = {
  exportVersion: typeof DATA_EXPORT_VERSION;
  exportedAt: string;
  account: { userId: string; email: string | null; createdAt: string };
  profile: ExportedProfile | null;
  listings: Row<'market_listings'>[];
  posts: Row<'board_posts'>[];
  comments: Row<'board_comments'>[];
  eventsCreated: Row<'events'>[];
  eventRsvps: Row<'event_rsvps'>[];
  clubsCreated: Row<'clubs'>[];
  clubMemberships: Row<'club_memberships'>[];
  chatMessagesSent: Row<'chat_messages'>[];
};

// Explicit columns (no select('*')) so a future column holding someone else's data
// is never exported by accident. Every row here is the student's own.
// moderation_hidden is included so a student can see which of their own items a
// moderator hid (content-moderation.md); it is about their content, not anyone else's.
const COLUMNS = {
  profiles: 'user_id, username, display_name, avatar, wsu_verified, created_at, updated_at',
  market_listings:
    'id, seller_id, title, description, category, condition, price, status, images, moderation_hidden, created_at, updated_at',
  board_posts: 'id, author_id, title, body, images, moderation_hidden, created_at, updated_at',
  board_comments: 'id, post_id, author_id, body, moderation_hidden, created_at, updated_at',
  events:
    'id, created_by, club_id, title, description, location, start_time, end_time, created_at, updated_at',
  event_rsvps: 'id, event_id, user_id, status, created_at, updated_at',
  clubs: 'id, created_by, name, description, logo, banner, created_at, updated_at',
  club_memberships: 'id, club_id, user_id, role, status, created_at, updated_at',
  chat_messages:
    'id, chat_id, sender_id, content, media, is_deleted, moderation_hidden, created_at',
} as const;

function requireClient(client: DbClient): SupabaseClient<Database> {
  if (!client) {
    throw new Error('Supabase is not configured.');
  }
  return client;
}

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) {
    throw new Error(`Failed to export your data: ${result.error.message}`);
  }
  return result.data as T;
}

// Collects everything the signed-in student has created or joined. RLS still applies,
// so this can only ever return the caller's own rows.
export async function exportCurrentUserData(
  dbClient: DbClient = supabase,
): Promise<PersonalDataExport> {
  const client = requireClient(dbClient);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error && !isSignedOutAuthError(error)) {
    throw new Error(`Failed to load current user: ${error.message}`);
  }
  if (error || !user) {
    throw new Error('You must be signed in to export your data.');
  }
  const id = user.id;

  const [profile, listings, posts, comments, events, rsvps, clubs, memberships, messages] =
    await Promise.all([
      client.from('profiles').select(COLUMNS.profiles).eq('user_id', id).maybeSingle(),
      client.from('market_listings').select(COLUMNS.market_listings).eq('seller_id', id),
      client.from('board_posts').select(COLUMNS.board_posts).eq('author_id', id),
      client.from('board_comments').select(COLUMNS.board_comments).eq('author_id', id),
      client.from('events').select(COLUMNS.events).eq('created_by', id),
      client.from('event_rsvps').select(COLUMNS.event_rsvps).eq('user_id', id),
      client.from('clubs').select(COLUMNS.clubs).eq('created_by', id),
      client.from('club_memberships').select(COLUMNS.club_memberships).eq('user_id', id),
      client
        .from('chat_messages')
        .select(COLUMNS.chat_messages)
        .eq('sender_id', id)
        .order('created_at'),
    ]);

  return {
    exportVersion: DATA_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    account: { userId: id, email: user.email ?? null, createdAt: user.created_at },
    profile: unwrap(profile),
    listings: unwrap(listings),
    posts: unwrap(posts),
    comments: unwrap(comments),
    eventsCreated: unwrap(events),
    eventRsvps: unwrap(rsvps),
    clubsCreated: unwrap(clubs),
    clubMemberships: unwrap(memberships),
    chatMessagesSent: unwrap(messages),
  };
}
