// Cloudflare Pages Function: readiness probe for the production web app.
// Served at GET /readyz. A 200 means the backend this deployment talks to (Supabase
// Auth) is answering, so sign-in and data will work. A 503 means the page would load
// but nothing behind it would. Mirrors /readyz in the release Docker image.
//
// Reads the same values the web build uses, set as Pages environment variables
// (docs/DEPLOYMENT.md, step 2): EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY.

const TIMEOUT_MS = 3000;

type ProbeEnv = {
  EXPO_PUBLIC_SUPABASE_URL?: string;
  EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
};

function probe(status: number, body: Record<string, string>): Response {
  return new Response(`${JSON.stringify(body)}\n`, {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

export async function onRequest({ env }: { env: ProbeEnv }): Promise<Response> {
  const url = env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return probe(503, { status: 'misconfigured', backend: 'unknown' });
  }

  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/health`, {
      headers: { apikey: anonKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok
      ? probe(200, { status: 'ready', backend: 'ok' })
      : probe(503, { status: 'not ready', backend: `http ${response.status}` });
  } catch {
    return probe(503, { status: 'not ready', backend: 'unreachable' });
  }
}
