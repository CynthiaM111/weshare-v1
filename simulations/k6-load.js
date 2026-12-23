/**
 * k6 / Grafana k6 Cloud load test for WeShare staging.
 * Separates Core (search, driver_summary) from Secondary (reviews) with strict
 * thresholds on Core.
 *
 * Run locally:
 *   k6 run -e SUPABASE_URL=https://axuavmfdfhxeusgqwabv.supabase.co -e SUPABASE_ANON_KEY=... simulations/k6-load.js
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Trend, Rate } from "k6/metrics";

const coreSearchLatency = new Trend("core_search_ms");
const coreErrorRate = new Rate("core_error_rate");
const secondaryLatency = new Trend("secondary_reviews_ms");

export const options = {
  stages: [
    { duration: "15s", target: 10 }, // warmup
    { duration: "30s", target: 30 }, // ramp_up
    { duration: "30s", target: 60 }, // peak
    { duration: "15s", target: 100 }, // spike
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    core_search_ms: ["p(95)<600"],
    core_error_rate: ["rate<0.01"],
    secondary_reviews_ms: ["p(95)<1200"],
  },
};

const BASE = __ENV.SUPABASE_URL;
const ANON = __ENV.SUPABASE_ANON_KEY;
const HEADERS = {
  apikey: ANON,
  Authorization: `Bearer ${ANON}`,
  "Content-Type": "application/json",
};

const ROUTES = [
  ["Kigali", "Huye"],
  ["Kigali", "Musanze"],
  ["Kigali", "Rubavu"],
  ["Nyabugogo", "Muhanga"],
];

export default function () {
  const [from, to] = ROUTES[Math.floor(Math.random() * ROUTES.length)];

  // Core: search_rides RPC
  const searchRes = http.post(
    `${BASE}/rest/v1/rpc/search_rides`,
    JSON.stringify({ p_from: from, p_to: to, p_limit: 50 }),
    { headers: HEADERS, tags: { category: "core", feature: "search" } }
  );
  coreSearchLatency.add(searchRes.timings.duration);
  const ok = check(searchRes, { "search 200": (r) => r.status === 200 });
  coreErrorRate.add(!ok);

  // Secondary: public driver summaries (includes ratings)
  const drvRes = http.post(
    `${BASE}/rest/v1/rpc/get_public_driver_summaries`,
    JSON.stringify({ p_driver_ids: [] }),
    { headers: HEADERS, tags: { category: "secondary", feature: "reviews" } }
  );
  secondaryLatency.add(drvRes.timings.duration);

  sleep(0.5);
}
