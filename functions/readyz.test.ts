import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { onRequest } from './readyz';

const env = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://project.supabase.co/',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
};

function mockFetch(implementation: () => Promise<Response>) {
  return jest.spyOn(global, 'fetch').mockImplementation(implementation);
}

describe('readyz probe', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is ready when Supabase Auth answers, calling it with the anon key', async () => {
    const fetchMock = mockFetch(() => Promise.resolve(new Response('{}', { status: 200 })));

    const response = await onRequest({ env });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://project.supabase.co/auth/v1/health',
      expect.objectContaining({ headers: { apikey: 'anon-key' } }),
    );
  });

  it('is not ready when Supabase Auth returns an error', async () => {
    mockFetch(() => Promise.resolve(new Response('', { status: 401 })));

    const response = await onRequest({ env });

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ status: 'not ready', backend: 'http 401' });
  });

  it('is not ready when Supabase cannot be reached', async () => {
    mockFetch(() => Promise.reject(new Error('timeout')));

    const response = await onRequest({ env });

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      status: 'not ready',
      backend: 'unreachable',
    });
  });

  it('reports a deployment missing its backend settings', async () => {
    const response = await onRequest({ env: {} });

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      status: 'misconfigured',
      backend: 'unknown',
    });
  });
});
