# Production image: the Expo web build served by nginx, with liveness and
# readiness probes. This is the runnable release artifact (see README "Run the
# release image"). Dockerfile.dev is the separate hot-reload dev server.
#
# EXPO_PUBLIC_* values are inlined into the JS bundle at export time, so they are
# build args, not runtime env. Point them at the backend the image should talk to:
#   docker build \
#     --build-arg EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co \
#     --build-arg EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key> \
#     -t wunified .

# ---- build: export the web bundle -------------------------------------------
FROM node:20.19.4-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .

# The anon key is a public client key (RLS protects the data), so baking it into
# the bundle is expected. Never pass the service role key here.
ARG EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321
ARG EXPO_PUBLIC_SUPABASE_ANON_KEY
ARG EXPO_PUBLIC_SENTRY_DSN=
ARG EXPO_PUBLIC_APP_ENV=production
ARG EXPO_PUBLIC_APP_VERSION=dev
ENV EXPO_PUBLIC_SUPABASE_URL=$EXPO_PUBLIC_SUPABASE_URL \
    EXPO_PUBLIC_SUPABASE_ANON_KEY=$EXPO_PUBLIC_SUPABASE_ANON_KEY \
    EXPO_PUBLIC_SENTRY_DSN=$EXPO_PUBLIC_SENTRY_DSN \
    EXPO_PUBLIC_APP_ENV=$EXPO_PUBLIC_APP_ENV \
    EXPO_PUBLIC_APP_VERSION=$EXPO_PUBLIC_APP_VERSION \
    EXPO_NO_TELEMETRY=1

RUN test -n "$EXPO_PUBLIC_SUPABASE_ANON_KEY" \
      || (echo "EXPO_PUBLIC_SUPABASE_ANON_KEY build arg is required" >&2 && exit 1) \
 && npx expo export --platform web --output-dir dist/web \
 && printf '{"version":"%s","env":"%s"}\n' "$EXPO_PUBLIC_APP_VERSION" "$EXPO_PUBLIC_APP_ENV" > dist/web/version.json

# ---- runtime: static files + probes -------------------------------------------
FROM nginx:1.27-alpine

# /readyz proxies to the backend's auth health endpoint. When this is unset the
# probe falls back to the liveness check, so the container still starts.
ENV SUPABASE_HEALTH_URL=http://127.0.0.1:8080/healthz \
    SUPABASE_ANON_KEY=

COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/web /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
