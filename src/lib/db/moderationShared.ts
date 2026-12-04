import type { SupabaseClient } from '@supabase/supabase-js';

import { isSignedOutAuthError } from './authErrors';
import type { Database } from '../../types/database';

export type ModerationErrorCode =
  'CONFIGURATION' | 'UNAUTHENTICATED' | 'VALIDATION' | 'PERMISSION' | 'NOT_FOUND' | 'DATABASE';
export type ModerationPageOptions = { offset?: number; limit?: number };

type ErrorConstructor<E extends Error> = new (
  code: ModerationErrorCode,
  message: string,
  options?: ErrorOptions,
) => E;

export function mapModerationError<E extends Error>(
  ErrorType: ErrorConstructor<E>,
  operation: string,
  error: { code?: string; message: string },
): E {
  if (error.code === '42501') {
    return new ErrorType('PERMISSION', `You do not have permission to ${operation}.`, {
      cause: error,
    });
  }
  if (error.code === 'P0002') return new ErrorType('NOT_FOUND', error.message, { cause: error });
  if (['22007', '22008', '22023', '22P02', '23503', '23505', '23514'].includes(error.code ?? '')) {
    return new ErrorType('VALIDATION', `Unable to ${operation}: ${error.message}`, {
      cause: error,
    });
  }
  return new ErrorType('DATABASE', `Failed to ${operation}: ${error.message}`, { cause: error });
}

export function moderationPageBounds<E extends Error>(
  ErrorType: ErrorConstructor<E>,
  options: ModerationPageOptions,
): { from: number; to: number } {
  const offset = options.offset ?? 0;
  const limit = options.limit ?? 50;
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isSafeInteger(offset + limit - 1)
  ) {
    throw new ErrorType(
      'VALIDATION',
      'Offset must be non-negative and limit must be between 1 and 100.',
    );
  }
  return { from: offset, to: offset + limit - 1 };
}

export async function requireModerationClient<E extends Error>(
  ErrorType: ErrorConstructor<E>,
  client: SupabaseClient<Database> | null,
  operation: string,
): Promise<SupabaseClient<Database>> {
  if (!client) throw new ErrorType('CONFIGURATION', 'Supabase is not configured.');
  const { data, error } = await client.auth.getUser();
  if (error && !isSignedOutAuthError(error)) {
    throw new ErrorType('DATABASE', `Failed to load the current user: ${error.message}`, {
      cause: error,
    });
  }
  if (error || !data.user) {
    throw new ErrorType(
      'UNAUTHENTICATED',
      `You must be signed in to ${operation}.`,
      error ? { cause: error } : undefined,
    );
  }
  return client;
}
