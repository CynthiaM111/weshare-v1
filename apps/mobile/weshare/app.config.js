/**
 * Expo only auto-loads `.env` from the project root (`apps/mobile/weshare/`).
 * Many setups keep secrets in `app/.env`; load both so EXPO_PUBLIC_* work after restart.
 */
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const root = __dirname;

function loadEnvIfPresent(relativePath) {
  const full = path.join(root, relativePath);
  if (fs.existsSync(full)) {
    dotenv.config({ path: full, override: false });
  }
}

loadEnvIfPresent('.env');
loadEnvIfPresent('.env.local');
loadEnvIfPresent('.env.production');
loadEnvIfPresent(path.join('app', '.env'));

module.exports = ({ config }) => {
  const googleMapsKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const googleServicesPath = path.join(root, 'google-services.json');

  config.android = config.android ?? {};
  config.ios = config.ios ?? {};
  config.ios.config = config.ios.config ?? {};
  config.android.config = config.android.config ?? {};
  config.android.config.googleMaps = config.android.config.googleMaps ?? {};

  // Required for Android push tokens. Download from the same Firebase project as the FCM v1 key.
  if (fs.existsSync(googleServicesPath)) {
    config.android.googleServicesFile = './google-services.json';
  }

  // Prefer env for Maps keys so real keys stay out of app.json in git.
  if (googleMapsKey) {
    config.ios.config.googleMapsApiKey = googleMapsKey;
    config.android.config.googleMaps.apiKey = googleMapsKey;
  }

  // Enable Sentry native source-map upload only when org/project are configured.
  if (process.env.SENTRY_ORG && process.env.SENTRY_PROJECT) {
    config.plugins = [
      ...(config.plugins ?? []),
      [
        '@sentry/react-native/expo',
        {
          organization: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
        },
      ],
    ];
  }

  return config;
};

