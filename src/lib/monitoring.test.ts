import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import type * as MonitoringExports from './monitoring';

const mockInit = jest.fn();
const mockCapture = jest.fn();

jest.mock('@sentry/react-native', () => ({
  init: (...args: unknown[]) => mockInit(...args),
  captureException: (...args: unknown[]) => mockCapture(...args),
  ErrorBoundary: () => null,
  wrap: <T>(component: T) => component,
}));

const KEYS = ['EXPO_PUBLIC_SENTRY_DSN', 'EXPO_PUBLIC_APP_ENV', 'EXPO_PUBLIC_APP_VERSION'] as const;
const nodeEnv = process.env as Record<string, string | undefined>;
const DSN = 'https://public@o0.ingest.sentry.io/0';

type MonitoringModule = typeof MonitoringExports;

// monitoring.ts keeps an "already started" flag, so each test loads a fresh copy.
function load(): MonitoringModule {
  let mod: MonitoringModule | undefined;
  jest.isolateModules(() => {
    mod = jest.requireActual<MonitoringModule>('./monitoring');
  });
  return mod as MonitoringModule;
}

describe('monitoring', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    mockInit.mockClear();
    mockCapture.mockClear();
    for (const key of KEYS) {
      saved[key] = nodeEnv[key];
      delete nodeEnv[key];
    }
  });

  afterEach(() => {
    for (const key of KEYS) {
      if (saved[key] === undefined) delete nodeEnv[key];
      else nodeEnv[key] = saved[key];
    }
  });

  it('stays off and sends nothing without a DSN', () => {
    const m = load();
    expect(m.initMonitoring()).toBe(false);
    m.reportError(new Error('boom'));
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('treats a blank DSN as unset', () => {
    nodeEnv.EXPO_PUBLIC_SENTRY_DSN = '   ';
    expect(load().initMonitoring()).toBe(false);
    expect(mockInit).not.toHaveBeenCalled();
  });

  it('starts once with the environment and release from the build', () => {
    nodeEnv.EXPO_PUBLIC_SENTRY_DSN = DSN;
    nodeEnv.EXPO_PUBLIC_APP_ENV = 'production';
    nodeEnv.EXPO_PUBLIC_APP_VERSION = 'v1.0.0-RELEASE';
    const m = load();

    expect(m.initMonitoring()).toBe(true);
    expect(m.initMonitoring()).toBe(true);
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockInit).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: DSN,
        environment: 'production',
        release: 'wunified@v1.0.0-RELEASE',
        sendDefaultPii: false,
        tracesSampleRate: 0,
      }),
    );
  });

  it('defaults the environment to development and leaves the release unset', () => {
    nodeEnv.EXPO_PUBLIC_SENTRY_DSN = DSN;
    expect(load().getMonitoringConfig()).toEqual({
      dsn: DSN,
      environment: 'development',
      release: undefined,
    });
  });

  it('reports caught errors with their context once started', () => {
    nodeEnv.EXPO_PUBLIC_SENTRY_DSN = DSN;
    const m = load();
    m.initMonitoring();
    const error = new Error('save failed');

    m.reportError(error, { screen: 'CreateListing' });
    m.reportError(error);

    expect(mockCapture).toHaveBeenNthCalledWith(1, error, { extra: { screen: 'CreateListing' } });
    expect(mockCapture).toHaveBeenNthCalledWith(2, error, undefined);
  });

  describe('sendSmokeTestIfRequested', () => {
    it('sends one tagged test event when the URL asks for it', () => {
      nodeEnv.EXPO_PUBLIC_SENTRY_DSN = DSN;
      const m = load();
      m.initMonitoring();

      expect(m.sendSmokeTestIfRequested('?sentry-test')).toBe(true);
      expect(mockCapture).toHaveBeenCalledTimes(1);
      expect(mockCapture).toHaveBeenCalledWith(expect.any(Error), {
        tags: { smoke_test: 'true' },
      });
    });

    it('does nothing on a normal page load', () => {
      nodeEnv.EXPO_PUBLIC_SENTRY_DSN = DSN;
      const m = load();
      m.initMonitoring();

      expect(m.sendSmokeTestIfRequested('')).toBe(false);
      expect(m.sendSmokeTestIfRequested('?tab=chat')).toBe(false);
      expect(mockCapture).not.toHaveBeenCalled();
    });

    it('does nothing when monitoring is off', () => {
      expect(load().sendSmokeTestIfRequested('?sentry-test')).toBe(false);
      expect(mockCapture).not.toHaveBeenCalled();
    });
  });
});
