import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

import { getSupabaseEnv } from './env';
import { sessionStorage } from './sessionStorage';

const supabaseEnv = getSupabaseEnv();

export const isSupabaseConfigured = Boolean(supabaseEnv);

export const supabase = supabaseEnv
  ? createClient(supabaseEnv.supabaseUrl, supabaseEnv.supabaseAnonKey, {
      auth: {
        storage: sessionStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
