import type { SupabaseClient } from '@supabase/supabase-js';

import {
  mapModerationError,
  moderationPageBounds,
  requireModerationClient,
  type ModerationErrorCode,
  type ModerationPageOptions,
} from './moderationShared';
import type { Database, Tables } from '../../types/database';

export type ListingReportDto = {
  id: string;
  listingId: string | null;
  originalListingId: string;
  listingTitle: string;
  reporterId: string | null;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
};

export type ListingModerationActionDto = {
  id: string;
  listingId: string;
  reportId: string | null;
  actorId: string | null;
  action: string;
  reason: string;
  createdAt: string;
};

export type ListingReportDecision = 'dismiss' | 'hide';
export type ListingReportStatus = 'open' | 'dismissed' | 'hidden';
export type ListingReportPageOptions = ModerationPageOptions;
export type ListListingReportsOptions = ListingReportPageOptions & { status?: ListingReportStatus };
export type ListingReportsErrorCode = ModerationErrorCode;
export type ModerationListingDto = {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  category: string;
  price: number;
  condition: string | null;
  status: string;
  images: Tables<'market_listings'>['images'];
  moderationHidden: boolean;
};

export class ListingReportsError extends Error {
  constructor(
    readonly code: ListingReportsErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ListingReportsError';
  }
}

function mapReport(row: Omit<Tables<'listing_reports'>, 'subject_user_id'>): ListingReportDto {
  return {
    id: row.id,
    listingId: row.listing_id,
    originalListingId: row.original_listing_id,
    listingTitle: row.listing_title,
    reporterId: row.reporter_id,
    reason: row.reason,
    details: row.details,
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    resolvedBy: row.resolved_by,
  };
}

function mapAction(
  row: Omit<Tables<'listing_moderation_actions'>, 'subject_user_id'>,
): ListingModerationActionDto {
  return {
    id: row.id,
    listingId: row.listing_id,
    reportId: row.report_id,
    actorId: row.actor_id,
    action: row.action,
    reason: row.reason,
    createdAt: row.created_at,
  };
}

export class ListingReportsRepository {
  constructor(private readonly client: SupabaseClient<Database> | null) {}

  private async authenticatedClient(operation: string): Promise<SupabaseClient<Database>> {
    return requireModerationClient(ListingReportsError, this.client, operation);
  }

  async submit(listingId: string, reason: string, details?: string): Promise<string> {
    const client = await this.authenticatedClient('report a listing');
    const { data, error } = await client.rpc('submit_listing_report', {
      target_listing_id: listingId,
      report_reason: reason,
      report_details: details ?? undefined,
    });
    if (error) throw mapModerationError(ListingReportsError, 'report a listing', error);
    return data;
  }

  async listReports(options: ListListingReportsOptions = {}): Promise<ListingReportDto[]> {
    const { from, to } = moderationPageBounds(ListingReportsError, options);
    if (options.status !== undefined && !['open', 'dismissed', 'hidden'].includes(options.status)) {
      throw new ListingReportsError('VALIDATION', 'Invalid report status.');
    }
    const client = await this.authenticatedClient('view reports');
    let query = client
      .rpc('list_listing_reports')
      .select(
        'id, listing_id, original_listing_id, listing_title, reporter_id, reason, details, status, created_at, resolved_at, resolved_by',
      );
    if (options.status !== undefined) query = query.eq('status', options.status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    if (error) throw mapModerationError(ListingReportsError, 'view reports', error);
    return data.map(mapReport);
  }

  async getListing(listingId: string): Promise<ModerationListingDto | null> {
    const client = await this.authenticatedClient('view a listing');
    const { data, error } = await client
      .from('market_listings')
      .select(
        'id, seller_id, title, description, category, price, condition, status, images, moderation_hidden',
      )
      .eq('id', listingId)
      .maybeSingle();
    if (error) throw mapModerationError(ListingReportsError, 'view a listing', error);
    return data
      ? {
          id: data.id,
          sellerId: data.seller_id,
          title: data.title,
          description: data.description,
          category: data.category,
          price: data.price,
          condition: data.condition,
          status: data.status,
          images: data.images,
          moderationHidden: data.moderation_hidden,
        }
      : null;
  }

  async listActions(
    listingId: string,
    options: ListingReportPageOptions = {},
  ): Promise<ListingModerationActionDto[]> {
    const { from, to } = moderationPageBounds(ListingReportsError, options);
    const client = await this.authenticatedClient('view moderation actions');
    const { data, error } = await client
      .rpc('list_listing_moderation_actions', { target_listing_id: listingId })
      .select('id, listing_id, report_id, actor_id, action, reason, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    if (error) throw mapModerationError(ListingReportsError, 'view moderation actions', error);
    return data.map(mapAction);
  }

  async resolve(reportId: string, decision: ListingReportDecision, reason: string): Promise<void> {
    const client = await this.authenticatedClient('resolve a report');
    const { error } = await client.rpc('resolve_listing_report', {
      target_report_id: reportId,
      decision,
      decision_reason: reason,
    });
    if (error) throw mapModerationError(ListingReportsError, 'resolve a report', error);
  }

  async restore(listingId: string, reason: string): Promise<void> {
    const client = await this.authenticatedClient('restore a listing');
    const { error } = await client.rpc('restore_moderated_listing', {
      target_listing_id: listingId,
      decision_reason: reason,
    });
    if (error) throw mapModerationError(ListingReportsError, 'restore a listing', error);
  }
}
