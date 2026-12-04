import type { SupabaseClient } from '@supabase/supabase-js';

import {
  mapModerationError,
  moderationPageBounds,
  requireModerationClient,
  type ModerationErrorCode,
  type ModerationPageOptions,
} from './moderationShared';
import type { Database, Json, Tables } from '../../types/database';

export type ReportableContentType = 'board_post' | 'board_comment' | 'chat_message';
export type ContentReportStatus = 'open' | 'dismissed' | 'hidden';
export type ContentReportDecision = 'dismiss' | 'hide';
export type ContentReportsErrorCode = ModerationErrorCode;
export type ListContentReportsOptions = ModerationPageOptions & {
  targetType?: ReportableContentType;
  status?: ContentReportStatus;
};

export type ContentReportDto = {
  id: string;
  targetType: ReportableContentType;
  targetId: string;
  reporterId: string | null;
  authorId: string | null;
  snapshotTitle: string | null;
  snapshotBody: string | null;
  snapshotMedia: Json;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
};

export type ContentModerationActionDto = {
  id: string;
  targetType: ReportableContentType;
  targetId: string;
  reportId: string | null;
  actorId: string | null;
  action: string;
  reason: string;
  createdAt: string;
};

export class ContentReportsError extends Error {
  constructor(
    readonly code: ContentReportsErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ContentReportsError';
  }
}

function isContentType(value: string): value is ReportableContentType {
  return value === 'board_post' || value === 'board_comment' || value === 'chat_message';
}

function contentType(value: string): ReportableContentType {
  if (!isContentType(value)) {
    throw new ContentReportsError('DATABASE', 'The server returned an invalid content type.');
  }
  return value;
}

type ContentReportRow = Omit<
  Tables<'content_reports'>,
  'board_post_id' | 'board_comment_id' | 'chat_message_id'
>;

function mapReport(row: ContentReportRow): ContentReportDto {
  return {
    id: row.id,
    targetType: contentType(row.target_type),
    targetId: row.target_id,
    reporterId: row.reporter_id,
    authorId: row.author_id,
    snapshotTitle: row.snapshot_title,
    snapshotBody: row.snapshot_body,
    snapshotMedia: row.snapshot_media,
    reason: row.reason,
    details: row.details,
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    resolvedBy: row.resolved_by,
  };
}

function mapAction(
  row: Omit<Tables<'content_moderation_actions'>, 'subject_user_id'>,
): ContentModerationActionDto {
  return {
    id: row.id,
    targetType: contentType(row.target_type),
    targetId: row.target_id,
    reportId: row.report_id,
    actorId: row.actor_id,
    action: row.action,
    reason: row.reason,
    createdAt: row.created_at,
  };
}

export class ContentReportsRepository {
  constructor(private readonly client: SupabaseClient<Database> | null) {}

  async submit(
    targetType: ReportableContentType,
    targetId: string,
    reason: string,
    details?: string,
  ): Promise<string> {
    const client = await requireModerationClient(
      ContentReportsError,
      this.client,
      'report content',
    );
    const { data, error } = await client.rpc('submit_content_report', {
      target_type: targetType,
      target_id: targetId,
      report_reason: reason,
      report_details: details ?? undefined,
    });
    if (error) throw mapModerationError(ContentReportsError, 'report content', error);
    return data;
  }

  async listReports(options: ListContentReportsOptions = {}): Promise<ContentReportDto[]> {
    const { from, to } = moderationPageBounds(ContentReportsError, options);
    if (options.targetType !== undefined && !isContentType(options.targetType)) {
      throw new ContentReportsError('VALIDATION', 'Invalid content type.');
    }
    if (options.status !== undefined && !['open', 'dismissed', 'hidden'].includes(options.status)) {
      throw new ContentReportsError('VALIDATION', 'Invalid report status.');
    }
    const client = await requireModerationClient(ContentReportsError, this.client, 'view reports');
    let query = client
      .rpc('list_content_reports')
      .select(
        'id, target_type, target_id, reporter_id, author_id, snapshot_title, snapshot_body, snapshot_media, reason, details, status, created_at, resolved_at, resolved_by',
      );
    if (options.targetType !== undefined) query = query.eq('target_type', options.targetType);
    if (options.status !== undefined) query = query.eq('status', options.status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    if (error) throw mapModerationError(ContentReportsError, 'view reports', error);
    return data.map(mapReport);
  }

  async listActions(
    targetType: ReportableContentType,
    targetId: string,
    options: ModerationPageOptions = {},
  ): Promise<ContentModerationActionDto[]> {
    const { from, to } = moderationPageBounds(ContentReportsError, options);
    const client = await requireModerationClient(
      ContentReportsError,
      this.client,
      'view moderation actions',
    );
    const { data, error } = await client
      .rpc('list_content_moderation_actions', { content_type: targetType, content_id: targetId })
      .select('id, target_type, target_id, report_id, actor_id, action, reason, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    if (error) throw mapModerationError(ContentReportsError, 'view moderation actions', error);
    return data.map(mapAction);
  }

  async resolve(reportId: string, decision: ContentReportDecision, reason: string): Promise<void> {
    const client = await requireModerationClient(
      ContentReportsError,
      this.client,
      'resolve a report',
    );
    const { error } = await client.rpc('resolve_content_report', {
      target_report_id: reportId,
      decision,
      decision_reason: reason,
    });
    if (error) throw mapModerationError(ContentReportsError, 'resolve a report', error);
  }

  async restore(
    targetType: ReportableContentType,
    targetId: string,
    reason: string,
  ): Promise<void> {
    const client = await requireModerationClient(
      ContentReportsError,
      this.client,
      'restore content',
    );
    const { error } = await client.rpc('restore_moderated_content', {
      content_type: targetType,
      content_id: targetId,
      decision_reason: reason,
    });
    if (error) throw mapModerationError(ContentReportsError, 'restore content', error);
  }
}
