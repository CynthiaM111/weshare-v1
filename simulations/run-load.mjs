#!/usr/bin/env node
/**
 * WeShare Staging Load Simulation Runner.
 *
 * Reads the active simulation config (or picks up the latest "queued" run
 * created from the Admin Portal Health tab), runs each phase with Core vs.
 * Secondary features separated, simulates Rwanda mobile network latency, and
 * writes per-phase metrics + rule-based annotations back to Supabase.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node simulations/run-load.mjs
 */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) {
  console.error("Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or SUPABASE_ANON_KEY.");
  process.exit(1);
}

const ROUTES = [
  ["Kigali", "Huye"],
  ["Kigali", "Musanze"],
  ["Kigali", "Rubavu"],
  ["Nyabugogo", "Muhanga"],
  ["Kigali", "Rwamagana"],
];

const NETWORK_DELAY_MS = {
  wifi: [5, 25],
  "4g_rwanda": [40, 120],
  "3g_rwanda": [140, 380],
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function sbRest(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: options.useAnon ? ANON_KEY : SERVICE_KEY,
      Authorization: `Bearer ${options.useAnon ? ANON_KEY : SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: options.prefer || "return=representation",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${path}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

async function runFeatureProbe(feature, networkProfile) {
  const [minDelay, maxDelay] = NETWORK_DELAY_MS[networkProfile] || NETWORK_DELAY_MS["4g_rwanda"];
  const start = Date.now();
  await sleep(randInt(minDelay, maxDelay));

  if (feature === "search") {
    const [from, to] = ROUTES[randInt(0, ROUTES.length - 1)];
    await sbRest("rpc/search_rides", {
      method: "POST",
      useAnon: true,
      body: JSON.stringify({ p_from: from, p_to: to, p_limit: 50 }),
    });
  } else if (feature === "driver_summary") {
    await sbRest("rpc/get_public_driver_summaries", {
      method: "POST",
      useAnon: true,
      body: JSON.stringify({ p_driver_ids: [] }),
    });
  } else if (feature === "booking" || feature === "cancel") {
    // Read-only probe against bookings table (safe on staging, no fake money).
    await sbRest("bookings?select=id,status&limit=10", { method: "GET" });
  } else if (feature === "reviews") {
    await sbRest("ride_reviews?select=id,rating,created_at&limit=20", { method: "GET" });
  } else if (feature === "momo_mock" || feature === "gps_mock" || feature === "push_mock") {
    // Lightweight staging probe representing mocked device-farm / callback checks.
    await sleep(randInt(20, 80));
  }

  return Date.now() - start;
}

function buildAnnotations(rows) {
  const notes = [];
  const core = rows.filter((r) => r.category === "core");
  const secondary = rows.filter((r) => r.category === "secondary");

  for (const r of core) {
    const errRate = r.requests ? (r.errors / r.requests) * 100 : 0;
    if (r.p95_ms > 600) {
      notes.push({
        severity: "alert",
        scope: "core",
        message: `Core "${r.feature}" p95 hit ${r.p95_ms} ms during ${r.phase} (${r.device_tier}) — exceeds 600 ms target.`,
      });
    }
    if (errRate > 1) {
      notes.push({
        severity: "alert",
        scope: "core",
        message: `Core "${r.feature}" error rate was ${errRate.toFixed(1)}% during ${r.phase} (${r.errors}/${r.requests}).`,
      });
    }
  }

  for (const r of secondary) {
    const errRate = r.requests ? (r.errors / r.requests) * 100 : 0;
    if (r.p95_ms > 1200) {
      notes.push({
        severity: "watch",
        scope: "secondary",
        message: `Secondary "${r.feature}" p95 reached ${r.p95_ms} ms during ${r.phase}.`,
      });
    }
    if (errRate > 5) {
      notes.push({
        severity: "watch",
        scope: "secondary",
        message: `Secondary "${r.feature}" error rate was ${errRate.toFixed(1)}% during ${r.phase}.`,
      });
    }
  }

  if (notes.length === 0) {
    notes.push({
      severity: "good",
      scope: "all",
      message: "All Core and Secondary simulation phases stayed within latency and error thresholds.",
    });
  }
  return notes;
}

async function main() {
  // 1. Pick up a queued run from the admin portal, or create one from the default config.
  const queued = await sbRest("simulation_runs?status=eq.queued&order=created_at.asc&limit=1");
  let run = queued?.[0];

  if (!run) {
    const configs = await sbRest("simulation_configs?name=eq.default&limit=1");
    const cfg = configs?.[0];
    if (!cfg) throw new Error("No simulation_configs row found. Apply migration 20251221120000 first.");
    const created = await sbRest("simulation_runs", {
      method: "POST",
      body: JSON.stringify({
        config_id: cfg.id,
        name: `CLI run (${cfg.target_suite} · ${cfg.network_profile})`,
        target_suite: cfg.target_suite,
        status: "running",
        network_profile: cfg.network_profile,
        device_tiers: cfg.device_tiers,
        enabled_features: cfg.enabled_features,
        phases: cfg.phases,
        started_at: new Date().toISOString(),
      }),
    });
    run = created[0];
  } else {
    await sbRest(`simulation_runs?id=eq.${run.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "running", started_at: new Date().toISOString() }),
    });
  }

  console.log(`Starting simulation run ${run.id} (${run.name})...`);

  const enabled = run.enabled_features || {};
  const coreFeatures = run.target_suite === "secondary" ? [] : enabled.core || ["search", "driver_summary"];
  const secondaryFeatures = run.target_suite === "core" ? [] : enabled.secondary || ["reviews"];
  const tiers = Array.isArray(run.device_tiers) && run.device_tiers.length ? run.device_tiers : ["budget_android"];
  const phases = Array.isArray(run.phases) && run.phases.length ? run.phases : [{ name: "peak", users: 10, durationSec: 10 }];

  const allMetricRows = [];

  for (const phase of phases) {
    console.log(`  Phase "${phase.name}": ${phase.users} virtual users (${phase.durationSec}s)...`);
    const buckets = new Map();
    const record = (category, feature, tier, ms, failed) => {
      const key = `${category}|${feature}|${tier}`;
      if (!buckets.has(key)) buckets.set(key, { category, feature, tier, times: [], errors: 0 });
      const b = buckets.get(key);
      b.times.push(ms);
      if (failed) b.errors += 1;
    };

    const featurePool = [
      ...coreFeatures.map((f) => ({ category: "core", feature: f })),
      ...secondaryFeatures.map((f) => ({ category: "secondary", feature: f })),
    ];

    const endAt = Date.now() + Math.min(phase.durationSec, 30) * 1000;
    const workers = Array.from({ length: Math.min(phase.users, 50) }, async (_, i) => {
      const tier = tiers[i % tiers.length];
      while (Date.now() < endAt) {
        const pick = featurePool[randInt(0, featurePool.length - 1)];
        try {
          const ms = await runFeatureProbe(pick.feature, run.network_profile);
          record(pick.category, pick.feature, tier, ms, false);
        } catch (err) {
          record(pick.category, pick.feature, tier, 0, true);
          await sbRest("backend_error_events", {
            method: "POST",
            prefer: "return=minimal",
            body: JSON.stringify({
              function_name: pick.feature,
              category: pick.category,
              message: err instanceof Error ? err.message : String(err),
              sim_run_id: run.id,
              phase: phase.name,
              metadata: { device_tier: tier, network_profile: run.network_profile },
            }),
          }).catch(() => {});
        }
      }
    });

    await Promise.all(workers);

    for (const b of buckets.values()) {
      const sorted = [...b.times].sort((a, z) => a - z);
      const avg = sorted.length ? Math.round(sorted.reduce((s, n) => s + n, 0) / sorted.length) : 0;
      allMetricRows.push({
        run_id: run.id,
        phase: phase.name,
        category: b.category,
        feature: b.feature,
        device_tier: b.tier,
        requests: b.times.length,
        errors: b.errors,
        avg_ms: avg,
        p50_ms: percentile(sorted, 50),
        p95_ms: percentile(sorted, 95),
        p99_ms: percentile(sorted, 99),
      });
    }
  }

  if (allMetricRows.length) {
    await sbRest("simulation_phase_metrics", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify(allMetricRows),
    });
  }

  const summarize = (cat) => {
    const sub = allMetricRows.filter((r) => r.category === cat);
    const requests = sub.reduce((s, r) => s + r.requests, 0);
    const errors = sub.reduce((s, r) => s + r.errors, 0);
    const p95 = sub.length ? Math.max(...sub.map((r) => r.p95_ms)) : 0;
    return { requests, errors, maxP95Ms: p95, errorRate: requests ? Math.round((errors / requests) * 1000) / 10 : 0 };
  };

  const annotations = buildAnnotations(allMetricRows);

  await sbRest(`simulation_runs?id=eq.${run.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "completed",
      finished_at: new Date().toISOString(),
      summary: { core: summarize("core"), secondary: summarize("secondary") },
      annotations,
    }),
  });

  console.log(`Completed run ${run.id}. Annotations:`);
  for (const a of annotations) console.log(`  [${a.severity}] ${a.message}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
