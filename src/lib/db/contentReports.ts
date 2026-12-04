import type { SupabaseClient } from '@supabase/supabase-js';

import { ContentReportsRepository as ContentReportsCore } from './contentReportsCore';
import type { Database } from '../../types/database';
import { supabase } from '../supabase';

export {
  ContentReportsError,
  type ReportableContentType,
  type ContentReportStatus,
  type ContentReportDecision,
  type ContentReportsErrorCode,
  type ListContentReportsOptions,
  type ContentReportDto,
  type ContentModerationActionDto,
} from './contentReportsCore';

export class ContentReportsRepository extends ContentReportsCore {
  constructor(client: SupabaseClient<Database> | null = supabase) {
    super(client);
  }
}

export const contentReportsRepository = new ContentReportsRepository();
