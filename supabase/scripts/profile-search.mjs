/**
 * Time each network step of the mobile Find Ride search with the anon key.
 *
 * Usage (from repo root):
 *   node supabase/scripts/profile-search.mjs [from] [to] [runs]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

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

loadEnv(path.join(root, 'apps/mobile/weshare/.env'));

const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const fromQuery = process.argv[2] ?? 'Remera';
const toQuery = process.argv[3] ?? 'Nyabugogo';
const runs = Number(process.argv[4] ?? 5);

async function timed(label, fn, out) {
  const t = performance.now();
  const result = await fn();
  out[label] = (out[label] ?? []).concat(performance.now() - t);
  return result;
}

async function legacySearch(out) {
  const bookings = await timed('1_bookings', () =>
    supabase.from('bookings').select('ride_id, seats').in('status', ['confirmed', 'started']),
  out);
  if (bookings.error) throw bookings.error;

  let fullIds = [];
  if (bookings.data?.length) {
    const byRide = {};
    for (const b of bookings.data) byRide[b.ride_id] = (byRide[b.ride_id] ?? 0) + b.seats;
    const rides = await timed('2_booked_rides', () =>
      supabase.from('rides').select('id, seats').in('id', Object.keys(byRide)),
    out);
    if (rides.error) throw rides.error;
    fullIds = rides.data.filter((r) => (byRide[r.id] ?? 0) >= r.seats).map((r) => r.id);
  }

  let q = supabase
    .from('rides')
    .select('*')
    .eq('status', 'active')
    .gte('depart_at', new Date().toISOString())
    .or(`from_short.ilike.%${fromQuery}%,from_address.ilike.%${fromQuery}%`)
    .or(`to_short.ilike.%${toQuery}%,to_address.ilike.%${toQuery}%`);
  if (fullIds.length) q = q.not('id', 'in', `(${fullIds.join(',')})`);
  const rides = await timed('3_search', () => q.order('depart_at', { ascending: true }), out);
  if (rides.error) throw rides.error;

  const driverIds = [...new Set(rides.data.map((r) => r.posted_by))];
  const drivers = await timed('4_driver_rpc', () =>
    supabase.rpc('get_public_driver_summaries', { p_driver_ids: driverIds }),
  out);
  if (drivers.error) throw drivers.error;

  return rides.data.length;
}

async function rpcSearch(out) {
  const res = await timed('rpc_search_rides', () =>
    supabase.rpc('search_rides', { p_from: fromQuery, p_to: toQuery, p_limit: 50 }),
  out);
  if (res.error) throw res.error;
  return res.data.length;
}

function p95(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
}

const out = {};
let count = 0;
await legacySearch({}); // warm up connection
for (let i = 0; i < runs; i++) {
  const t = performance.now();
  count = await legacySearch(out);
  out.total = (out.total ?? []).concat(performance.now() - t);
}

let rpcCount = null;
try {
  await rpcSearch({});
  for (let i = 0; i < runs; i++) rpcCount = await rpcSearch(out);
} catch (err) {
  console.log(`search_rides RPC unavailable: ${err.message ?? err}`);
}

console.log(`Search "${fromQuery}" -> "${toQuery}": legacy ${count} rides, rpc ${rpcCount ?? 'n/a'} rides, ${runs} runs`);
for (const [label, values] of Object.entries(out)) {
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  console.log(`${label.padEnd(18)} avg ${avg.toFixed(0)} ms   p95 ${p95(values).toFixed(0)} ms`);
}
