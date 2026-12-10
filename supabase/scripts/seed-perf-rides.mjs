/**
 * Seed N active rides for Find Ride search performance testing.
 *
 * Usage (from repo root):
 *   node supabase/scripts/seed-perf-rides.mjs [count]
 *
 * Requires apps/web/.env with NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
 * Marks rows with note = SEED_PERF_TEST for easy cleanup:
 *   delete from rides where note = 'SEED_PERF_TEST';
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const COUNT = Math.max(1, Number(process.argv[2] || 1000));
const SEED_NOTE = 'SEED_PERF_TEST';
const BATCH = 100;

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m || process.env[m[1]]) continue;
    let v = m[2].trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    process.env[m[1]] = v;
  }
}

loadEnv(path.join(root, 'apps/web/.env'));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in apps/web/.env');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Common Rwanda search terms in short + full address for ILIKE coverage. */
const PLACES = [
  { short: 'Nyabugogo', address: 'Nyabugogo Bus Station, Kigali', lat: -1.9395, lng: 30.0447 },
  { short: 'Remera', address: 'Remera, Gasabo, Kigali', lat: -1.9578, lng: 30.1092 },
  { short: 'Kimironko', address: 'Kimironko Market, Kigali', lat: -1.9362, lng: 30.1304 },
  { short: 'Kacyiru', address: 'Kacyiru, Gasabo, Kigali', lat: -1.9441, lng: 30.0922 },
  { short: 'Gikondo', address: 'Gikondo, Kicukiro, Kigali', lat: -1.9786, lng: 30.0794 },
  { short: 'Kicukiro', address: 'Kicukiro Centre, Kigali', lat: -1.9782, lng: 30.1023 },
  { short: 'Nyarutarama', address: 'Nyarutarama, Gasabo, Kigali', lat: -1.9334, lng: 30.1128 },
  { short: 'Kanombe', address: 'Kanombe, Kicukiro, Kigali', lat: -1.9684, lng: 30.1486 },
  { short: 'Gisozi', address: 'Gisozi, Gasabo, Kigali', lat: -1.9215, lng: 30.0742 },
  { short: 'Kimisagara', address: 'Kimisagara, Nyarugenge, Kigali', lat: -1.9536, lng: 30.0481 },
  { short: 'Downtown Kigali', address: 'KN 4 Ave, Downtown Kigali', lat: -1.9536, lng: 30.0606 },
  { short: 'Airport', address: 'Kigali International Airport, Kanombe', lat: -1.9686, lng: 30.1395 },
  { short: 'Musanze', address: 'Musanze Town, Northern Province', lat: -1.4994, lng: 29.6356 },
  { short: 'Huye', address: 'Huye Town, Southern Province', lat: -2.5967, lng: 29.7394 },
  { short: 'Rubavu', address: 'Rubavu / Gisenyi, Western Province', lat: -1.6872, lng: 29.2667 },
  { short: 'Rwamagana', address: 'Rwamagana, Eastern Province', lat: -1.9486, lng: 30.4347 },
];

function pick(arr, i) {
  return arr[i % arr.length];
}

function jitter(n, amount = 0.008) {
  return n + (Math.random() - 0.5) * amount;
}

function departAt(i) {
  // Spread over the next 1–45 days, staggered hours.
  const d = new Date();
  d.setUTCMinutes(0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 1 + (i % 45));
  d.setUTCHours(5 + (i % 14), (i * 7) % 60, 0, 0);
  return d.toISOString();
}

function buildRide(driverId, i) {
  const from = pick(PLACES, i);
  let to = pick(PLACES, i + 3 + (i % 5));
  if (to.short === from.short) to = pick(PLACES, i + 7);

  return {
    posted_by: driverId,
    from_address: from.address,
    from_short: from.short,
    from_lat: jitter(from.lat),
    from_lng: jitter(from.lng),
    to_address: to.address,
    to_short: to.short,
    to_lat: jitter(to.lat),
    to_lng: jitter(to.lng),
    depart_at: departAt(i),
    seats: 1 + (i % 4),
    price_rwf: 1000 + (i % 25) * 500,
    note: SEED_NOTE,
    status: 'active',
  };
}

async function main() {
  const { data: drivers, error: driversErr } = await supabase
    .from('driver_verifications')
    .select('user_id, profiles:user_id (full_name, phone)')
    .eq('status', 'approved');

  if (driversErr) throw driversErr;
  if (!drivers?.length) {
    console.error('No approved drivers found; cannot seed rides.');
    process.exit(1);
  }

  console.log(`Approved drivers: ${drivers.length}`);
  for (const d of drivers) {
    const phone = d.profiles?.phone?.startsWith('+')
      ? d.profiles.phone
      : `+${d.profiles?.phone ?? ''}`;
    console.log(`- ${d.profiles?.full_name ?? '(no name)'} | ${phone}`);
  }

  const driverIds = drivers.map((d) => d.user_id);
  let inserted = 0;

  for (let start = 0; start < COUNT; start += BATCH) {
    const end = Math.min(start + BATCH, COUNT);
    const rows = [];
    for (let i = start; i < end; i++) {
      rows.push(buildRide(driverIds[i % driverIds.length], i));
    }
    const { error } = await supabase.from('rides').insert(rows);
    if (error) throw error;
    inserted += rows.length;
    console.log(`Inserted ${inserted}/${COUNT}`);
  }

  const { count } = await supabase
    .from('rides')
    .select('*', { count: 'exact', head: true })
    .eq('note', SEED_NOTE)
    .eq('status', 'active');

  console.log(`Done. Active seed rides with note=${SEED_NOTE}: ${count}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
