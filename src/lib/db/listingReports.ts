import type { SupabaseClient } from '@supabase/supabase-js';

import { ListingReportsRepository as ListingReportsCore } from './listingReportsCore';
import type { Database } from '../../types/database';
import { supabase } from '../supabase';

export {
  ListingReportsError,
  type ListingReportDto,
  type ListingModerationActionDto,
  type ListingReportDecision,
  type ListingReportStatus,
  type ListingReportPageOptions,
  type ListListingReportsOptions,
  type ListingReportsErrorCode,
  type ModerationListingDto,
} from './listingReportsCore';

export class ListingReportsRepository extends ListingReportsCore {
  constructor(client: SupabaseClient<Database> | null = supabase) {
    super(client);
  }
}

export const listingReportsRepository = new ListingReportsRepository();
