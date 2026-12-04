import {
  canSubmitDriverVerificationWithoutPhotos,
  getAppEnv,
  isDriverPhotoUploadEnabled,
  isGpsDevModeEnabled,
  isOtpDevBypassEnabled,
  isProductionApp,
  isSandboxApp,
} from './app-env';

describe('app-env flags', () => {
  const keys = [
    'EXPO_PUBLIC_APP_ENV',
    'EXPO_PUBLIC_GPS_DEV_MODE',
    'EXPO_PUBLIC_OTP_DEV_BYPASS',
    'EXPO_PUBLIC_DRIVER_PHOTOS',
  ] as const;

  const original: Record<(typeof keys)[number], string | undefined> = {
    EXPO_PUBLIC_APP_ENV: undefined,
    EXPO_PUBLIC_GPS_DEV_MODE: undefined,
    EXPO_PUBLIC_OTP_DEV_BYPASS: undefined,
    EXPO_PUBLIC_DRIVER_PHOTOS: undefined,
  };

  beforeEach(() => {
    for (const key of keys) {
      original[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of keys) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  });

  it('defaults to sandbox', () => {
    expect(getAppEnv()).toBe('sandbox');
    expect(isSandboxApp()).toBe(true);
    expect(isProductionApp()).toBe(false);
  });

  it('reads production app env', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'production';
    expect(getAppEnv()).toBe('production');
    expect(isProductionApp()).toBe(true);
  });

  it('enables GPS dev mode in sandbox when flagged', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'sandbox';
    process.env.EXPO_PUBLIC_GPS_DEV_MODE = 'true';
    expect(isGpsDevModeEnabled()).toBe(true);
  });

  it('forces GPS device mode in production unless OTP bypass is on', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'production';
    process.env.EXPO_PUBLIC_GPS_DEV_MODE = 'true';
    expect(isGpsDevModeEnabled()).toBe(false);

    process.env.EXPO_PUBLIC_OTP_DEV_BYPASS = 'true';
    expect(isOtpDevBypassEnabled()).toBe(true);
    expect(isGpsDevModeEnabled()).toBe(true);
  });

  it('gates driver photo upload and text-only verification submit', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'production';
    process.env.EXPO_PUBLIC_DRIVER_PHOTOS = 'true';
    expect(isDriverPhotoUploadEnabled()).toBe(true);
    expect(canSubmitDriverVerificationWithoutPhotos()).toBe(false);

    process.env.EXPO_PUBLIC_APP_ENV = 'sandbox';
    expect(canSubmitDriverVerificationWithoutPhotos()).toBe(true);
  });
});
