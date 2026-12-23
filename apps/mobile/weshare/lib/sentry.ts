import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import type { ComponentType } from 'react';

import { getDeviceContext } from './device-info';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() ?? '';
let initialized = false;

export function initSentry(): void {
  if (initialized || !dsn) return;
  initialized = true;

  const device = getDeviceContext();
  const env = process.env.EXPO_PUBLIC_APP_ENV?.trim() || (__DEV__ ? 'development' : 'staging');
  const version = Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';

  Sentry.init({
    dsn,
    environment: env,
    release: `weshare-mobile@${version}`,
    enableNativeCrashHandling: true,
    tracesSampleRate: 0.2,
  });

  Sentry.setTags({
    device_tier: device.tier,
    device_brand: device.brand ?? 'unknown',
    device_model: device.model ?? 'unknown',
    device_os: `${device.os ?? 'unknown'} ${device.os_version ?? ''}`.trim(),
  });
}

export function captureAppException(error: unknown, context?: Record<string, unknown>): void {
  if (!dsn) return;
  Sentry.withScope(scope => {
    if (context) scope.setExtras(context);
    Sentry.captureException(error);
  });
}

export function wrapRootWithSentry<P extends Record<string, unknown>>(
  Component: ComponentType<P>
): ComponentType<P> {
  if (!dsn) return Component;
  return Sentry.wrap(Component as ComponentType<Record<string, unknown>>) as ComponentType<P>;
}
