// Cloudflare Pages Function: liveness probe for the production web app.
// Served at GET /healthz. No dependencies: a 200 means Cloudflare is serving this
// deployment. The release Docker image answers the same path from nginx
// (deploy/nginx/default.conf.template), so both hosts expose identical probes.

export function onRequest(): Response {
  return new Response('ok\n', {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}
