# WeShare

Carpooling for Rwanda: riders and drivers share trips, pay with Mobile Money (MTN / Airtel) through PawaPay escrow, and coordinate start/complete with GPS checks.

This repo is an **npm workspaces monorepo**. The live product is an Expo mobile app backed by Supabase, plus a Next.js marketing site and admin tools.

## Architecture at a glance

```
┌─────────────────────┐     ┌──────────────────────┐
│  Expo mobile app    │     │  Next.js (apps/web)  │
│  apps/mobile/weshare│     │  marketing + admin   │
└─────────┬───────────┘     └──────────┬───────────┘
          │  anon key / session        │  service role (admin)
          ▼                            ▼
┌──────────────────────────────────────────────────┐
│                   Supabase                        │
│  Auth (phone OTP) · Postgres + RLS · Edge Fn      │
│  Storage (driver docs) · Realtime-ish via polls   │
└───────────┬───────────────────────┬───────────────┘
            │                       │
            ▼                       ▼
   Africa’s Talking SMS      PawaPay (MoMo deposit/payout)
```

| Layer | Path | Role |
|-------|------|------|
| Mobile | `apps/mobile/weshare` | Rider/driver product (Expo Router, maps, payments UI) |
| Web | `apps/web` | Marketing site + driver-verification admin |
| Backend | `supabase/` | Migrations, RLS, Deno edge functions, ops scripts |
| Shared | `packages/shared` | Legacy helpers; apps talk to Supabase directly today |

## Monorepo layout

```
weshare-v3/
├── apps/
│   ├── mobile/weshare/   # Expo SDK 58 app (com.wesharerw.app)
│   └── web/              # Next.js 14 marketing + admin
├── packages/
│   └── shared/           # @weshare/shared (not wired into live apps)
├── supabase/
│   ├── functions/        # Edge: SMS, PawaPay, push
│   ├── migrations/       # Incremental SQL / RLS
│   └── scripts/          # Sandbox↔production flips, internal testing
├── netlify.toml          # Deploys apps/web
└── package.json          # Workspaces root (most scripts → web)
```

## Mobile app (`apps/mobile/weshare`)

**Stack:** Expo ~58, Expo Router, React Native, Supabase JS, `react-native-maps`, Expo Location / Notifications.

### Routing

- `app/_layout.tsx` — session provider, splash, push token sync
- `app/auth/` — phone sign-in, OTP, signup
- `app/(tabs)/` — **Find Ride**, **Post Ride**, **My Rides**, **Bookings**, **Profile**
- Nested screens: ride detail/edit, booking confirm/pending, notifications, driver verification

Public browsing of Find Ride is allowed; other flows gate behind `AuthGate` + session.

### Key modules

| Folder / file | Responsibility |
|---------------|----------------|
| `lib/auth/` | OTP, session, profiles, Rwanda phone helpers |
| `lib/rides.ts` / `lib/bookings.ts` | Ride CRUD and booking lifecycle |
| `lib/payments.ts` / `lib/payment-fees.ts` | PawaPay deposit/payout + 5% fee |
| `lib/location.ts` / `lib/places.ts` | GPS verify + Places / OSM search |
| `lib/device-notifications.ts` | Expo push → `push_tokens` |
| `lib/app-env.ts` | `APP_ENV`, GPS/OTP/photo feature flags |
| `hooks/use-session.tsx` | Auth state for the tree |

Config: `app.json` + `app.config.js` (loads env files, injects Maps API key and `google-services.json`).

### EAS build profiles (`eas.json`)

| Profile | App mode | Typical use |
|---------|----------|-------------|
| `development` | sandbox, GPS dev on | Dev client |
| `preview` | sandbox, GPS dev off | Internal APK |
| `internal` | production (+ OTP bypass) | Play internal testing |
| `production` | production | Store release |

See `apps/mobile/weshare/INTERNAL_PLAY_TESTING.md` for internal play notes.

## Web (`apps/web`)

- Marketing homepage (Hero, How it works, Download, Contact, …)
- Admin: `app/admin/verify-drivers/` plus API routes under `app/api/admin/`
- Deployed via Netlify (`netlify.toml` → `apps/web`)

## Supabase backend

### Data (core tables)

`profiles`, `rides`, `bookings`, `payments`, `notifications`, plus `driver_verifications`, `push_tokens`, metrics/alerts tables from migrations.

RLS is the access control layer: own-row rules, verified-driver ride inserts, selective profile reads, super-admin verification review.

### Edge functions (`supabase/functions/`)

| Function | Purpose |
|----------|---------|
| `send-sms` | Auth SMS hook → Africa’s Talking |
| `dev-otp-peek` | Show OTP when internal bypass is on |
| `pawapay-deposit` / `pawapay-check-status` | Passenger MoMo → escrow |
| `pawapay-payout` / `pawapay-check-payout-status` | Escrow → driver |
| `pawapay-webhook` | PawaPay callbacks |
| `send-push` | Expo push delivery |

Shared Deno helpers live under `supabase/functions/_shared/`. Ops scripts under `supabase/scripts/` flip PawaPay sandbox/production and internal testing flags.

## Domain flows

### Auth

1. Rider/driver enters a Rwanda `+250` number  
2. Supabase Auth OTP → `send-sms` (Africa’s Talking)  
3. Verify OTP → session; profile upsert on signup  

### Ride lifecycle

1. **Verified** driver posts a ride (`active`)  
2. Passenger books (`pending`; cutoff 30 minutes before departure)  
3. Passenger pays MoMo deposit (fare + **5%** WeShare fee) → driver notified  
4. Driver confirms → `confirmed`  
5. Driver **starts** (GPS near pickup, unless GPS dev mode)  
6. Driver **completes** (GPS within ~5 km of destination) → payout; otherwise escrow disputed  

### Payments

- **Deposit:** passenger → escrow (`pawapay-deposit`)  
- **Payout:** escrow → driver after GPS-verified complete (`pawapay-payout`)  
- App `EXPO_PUBLIC_APP_ENV` controls UX flags; **PawaPay sandbox vs production** is a separate Supabase secret (`PAWAPAY_ENV`)

## Local development

### Prerequisites

- Node.js **≥ 22.13** (mobile / Expo 58)
- npm
- Expo account + EAS for device builds
- Supabase project (URL + anon key; service role for admin/web)

### Install

```bash
git clone <repository-url>
cd weshare-v3
npm install
```

### Web

```bash
# apps/web/.env — see apps/web/.env.example
npm run dev          # Next.js marketing/admin
```

### Mobile

```bash
cd apps/mobile/weshare
cp .env.example .env   # if present; set EXPO_PUBLIC_SUPABASE_* and Maps key
npx expo start
```

Preview APK:

```bash
cd apps/mobile/weshare
npx eas-cli@latest build --platform android --profile preview
```

### Supabase

```bash
# From repo root with Supabase CLI logged in
npx supabase functions deploy <name>
# Migrations: supabase/migrations/
```

## Environment variables (mobile)

| Variable | Notes |
|----------|--------|
| `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Required (client throws if missing) |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Maps + Places |
| `EXPO_PUBLIC_APP_ENV` | `sandbox` \| `production` |
| `EXPO_PUBLIC_GPS_DEV_MODE` | Use ride coords for start/complete (sandbox) |
| `EXPO_PUBLIC_OTP_DEV_BYPASS` | In-app OTP when server bypass is enabled |
| `EXPO_PUBLIC_DRIVER_PHOTOS` | Native photo picker for verification |

Backend secrets (SMS, PawaPay tokens, webhook, OTP bypass) live in Supabase, not in the mobile `.env`.

## Testing

Automated unit tests cover auth- and ride-critical pure logic (Rwanda phone / network detection, booking cutoff, GPS distance, app env flags, PawaPay callback parsing). They do **not** replace a device check for MoMo PIN prompts, real GPS, or push on a physical phone.

```bash
# Mobile (Jest) — from repo root or apps/mobile/weshare
npm test

# Supabase shared helpers (Deno)
npm run test:shared
```

CI runs both suites on push/PR via `.github/workflows/test.yml`.

**Still manual on device:** cold open of a release/preview APK, OTP SMS (or bypass), Maps, deposit PIN, start/complete GPS, and push notifications.

## License

MIT

