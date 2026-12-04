import type { SupabaseClient } from '@supabase/supabase-js';

import {
  mapModerationError,
  moderationPageBounds,
  requireModerationClient,
  type ModerationErrorCode,
  type ModerationPageOptions,
} from './moderationShared';
import type { Database } from '../../types/database';

export type UserModerationErrorCode = ModerationErrorCode;
export type WriteRestriction = {
  userId: string;
  expiresAt: string | null;
  createdAt: string;
  createdBy: string | null;
  reason: string;
};
export type UserModerationHistoryItem = {
  id: string;
  subjectUserId: string;
  actorId: string | null;
  action: string;
  reason: string;
  createdAt: string;
  targetType: string | null;
  targetId: string | null;
  reportId: string | null;
  expiresAt: string | null;
};

export class UserModerationError extends Error {
  constructor(
    readonly code: UserModerationErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'UserModerationError';
  }
}

export class UserModerationRepository {
  constructor(private readonly client: SupabaseClient<Database> | null) {}

  async restrict(userId: string, reason: string, expiresAt?: string): Promise<void> {
    const client = await requireModerationClient(
      UserModerationError,
      this.client,
      'restrict a user',
    );
    const { error } = await client.rpc('restrict_user_writes', {
      target_user_id: userId,
      decision_reason: reason,
      until_at: expiresAt,
    });
    if (error) throw mapModerationError(UserModerationError, 'restrict a user', error);
  }

  async unrestrict(userId: string, reason: string): Promise<void> {
    const client = await requireModerationClient(
      UserModerationError,
      this.client,
      'remove a restriction',
    );
    const { error } = await client.rpc('unrestrict_user_writes', {
      target_user_id: userId,
      decision_reason: reason,
    });
    if (error) throw mapModerationError(UserModerationError, 'remove a restriction', error);
  }

  async getRestriction(userId: string): Promise<WriteRestriction | null> {
    const client = await requireModerationClient(
      UserModerationError,
      this.client,
      'view a restriction',
    );
    const { data, error } = await client.rpc('get_user_write_restriction', {
      target_user_id: userId,
    });
    if (error) throw mapModerationError(UserModerationError, 'view a restriction', error);
    const row = data[0];
    return row
      ? {
          userId: row.user_id,
          expiresAt: row.expires_at,
          createdAt: row.created_at,
          createdBy: row.created_by,
          reason: row.reason,
        }
      : null;
  }

  async getMyRestriction(): Promise<{ expiresAt: string | null } | null> {
    const client = await requireModerationClient(
      UserModerationError,
      this.client,
      'view your restriction',
    );
    const { data, error } = await client.rpc('get_my_write_restriction');
    if (error) throw mapModerationError(UserModerationError, 'view your restriction', error);
    return data[0] ? { expiresAt: data[0].expires_at } : null;
  }

  async listHistory(
    userId: string,
    options: ModerationPageOptions = {},
  ): Promise<UserModerationHistoryItem[]> {
    const { from, to } = moderationPageBounds(UserModerationError, options);
    const client = await requireModerationClient(
      UserModerationError,
      this.client,
      'view moderation history',
    );
    const { data, error } = await client
      .rpc('list_user_moderation_history', { target_user_id: userId })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    if (error) throw mapModerationError(UserModerationError, 'view moderation history', error);
    return data.map((row) => ({
      id: row.id,
      subjectUserId: row.subject_user_id,
      actorId: row.actor_id,
      action: row.action,
      reason: row.reason,
      createdAt: row.created_at,
      targetType: row.target_type,
      targetId: row.target_id,
      reportId: row.report_id,
      expiresAt: row.expires_at,
    }));
  }
}
