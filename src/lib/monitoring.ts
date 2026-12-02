import * as Sentry from '@sentry/react-native';

// Error monitoring. Sentry is switched on only when EXPO_PUBLIC_SENTRY_DSN is set at
// build time, so local development, tests, and builds without a DSN send nothing.
// Expo inlines EXPO_PUBLIC_* values only when they are read as literal
// `process.env.EXPO_PUBLIC_…` expressions, which is why they are spelled out here.

export type MonitoringConfig = {
  dsn: string | undefined;
  environment: string;
  release: string | undefined;
};

export function getMonitoringConfig(): MonitoringConfig {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() || undefined;
  const environment = process.env.EXPO_PUBLIC_APP_ENV?.trim() || 'development';
  const version = process.env.EXPO_PUBLIC_APP_VERSION?.trim();
  return {
    dsn,
    environment,
    release: version ? `wunified@${version}` : undefined,
  };
}

let initialized = false;

/** Starts Sentry once. Returns whether error reporting is on. */
export function initMonitoring(): boolean {
  if (initialized) return true;
  const { dsn, environment, release } = getMonitoringConfig();
  if (!dsn) return false;
  Sentry.init({
    dsn,
    environment,
    release,
    // Errors only: no performance tracing or session replay, which keeps the free
    // plan's quota for crashes and avoids recording what students type.
    tracesSampleRate: 0,
    sendDefaultPii: false,
  });
  initialized = true;
  return true;
}

/** Reports a caught error that the user saw, such as a failed save. */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  if (!initialized) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}

export const ErrorBoundary = Sentry.ErrorBoundary;
export const wrapRoot = Sentry.wrap;
