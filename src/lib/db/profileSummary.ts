import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../../types/database';
import { supabase } from '../supabase';

type DbClient = SupabaseClient<Database> | null;

export type ProfilePostPreview = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  commentCount: number;
};

export type ProfileSummary = {
  listingCount: number;
  postCount: number;
  clubCount: number;
  recentPosts: ProfilePostPreview[];
};

export const RECENT_POST_LIMIT = 3;

type RecentPostRow = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  board_comments: { count: number }[] | null;
};

// The numbers and recent posts on a profile. Counts use head requests (no rows sent),
// and every query goes through RLS like any other read.
export async function fetchProfileSummary(
  userId: string,
  dbClient: DbClient = supabase,
): Promise<ProfileSummary> {
  if (!dbClient) throw new Error('Supabase is not configured.');

  const [listings, posts, clubs, recent] = await Promise.all([
    dbClient
      .from('market_listings')
      .select('id', { count: 'exact', head: true })
      .eq('seller_id', userId)
      .eq('status', 'active'),
    dbClient
      .from('board_posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', userId),
    dbClient
      .from('club_memberships')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'active'),
    dbClient
      .from('board_posts')
      .select('id, title, body, created_at, board_comments(count)')
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .limit(RECENT_POST_LIMIT),
  ]);

  const failed = [listings, posts, clubs, recent].find((result) => result.error);
  if (failed?.error) {
    throw new Error(`Failed to load profile activity: ${failed.error.message}`);
  }

  return {
    listingCount: listings.count ?? 0,
    postCount: posts.count ?? 0,
    clubCount: clubs.count ?? 0,
    recentPosts: ((recent.data ?? []) as unknown as RecentPostRow[]).map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      createdAt: row.created_at,
      commentCount: row.board_comments?.[0]?.count ?? 0,
    })),
  };
}
