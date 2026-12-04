import type { SupabaseClient } from '@supabase/supabase-js';

import { UserModerationRepository as UserModerationCore } from './userModerationCore';
import type { Database } from '../../types/database';
import { supabase } from '../supabase';

export {
  UserModerationError,
  type UserModerationErrorCode,
  type WriteRestriction,
  type UserModerationHistoryItem,
} from './userModerationCore';

export class UserModerationRepository extends UserModerationCore {
  constructor(client: SupabaseClient<Database> | null = supabase) {
    super(client);
  }
}

export const userModerationRepository = new UserModerationRepository();
