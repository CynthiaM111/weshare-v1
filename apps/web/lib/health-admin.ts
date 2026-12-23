import { getSupabaseAdmin } from "./driver-verification-admin";

export type HealthAnnotation = {
  severity: "good" | "watch" | "alert";
  scope: "core" | "secondary" | "devices" | "backend" | "crashes" | "all";
  message: string;
};

export type SentryIssue = {
  id: string;
  title: string;
  culprit: string;
  count: number;
  userCount: number;
  lastSeen: string;
  permalink: string;
};

export type SimulationConfig = {
  id: string;
  name: string;
  targetSuite: "core" | "secondary" | "full";
  enabledFeatures: { core: string[]; secondary: string[] };
  virtualUsers: number;
  networkProfile: "wifi" | "4g_rwanda" | "3g_rwanda";
  deviceTiers: string[];
  phases: { name: string; users: number; durationSec: number }[];
  updatedAt: string;
};

export type PhaseMetricRow = {
  id: string;
  runId: string;
  phase: string;
  category: "core" | "secondary";
  feature: string;
  deviceTier: string;
  requests: number;
  errors: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
};

export type SimulationRunRow = {
  id: string;
  name: string;
  environment: string;
  targetSuite: "core" | "secondary" | "full";
  status: "queued" | "running" | "completed" | "failed";
  networkProfile: string;
  deviceTiers: string[];
  summary: {
    core?: { requests: number; errors: number; maxP95Ms: number; errorRate: number };
    secondary?: { requests: number; errors: number; maxP95Ms: number; errorRate: number };
  };
  annotations: HealthAnnotation[];
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  phaseMetrics: PhaseMetricRow[];
};

export type HealthSummary = {
  periodDays: number;
  annotations: HealthAnnotation[];
  sentry: {
    configured: boolean;
    error: string | null;
    issues: SentryIssue[];
  };
  coreHealth: {
    requests: number;
    errors: number;
    errorRate: number;
    p95Ms: number;
  };
  secondaryHealth: {
    requests: number;
    errors: number;
    errorRate: number;
    p95Ms: number;
  };
  deviceBreakdown: {
    tier: string;
    events: number;
    errors: number;
    models: string[];
  }[];
  backendErrors: {
    id: string;
    functionName: string;
    category: "core" | "secondary";
    message: string;
    statusCode: number | null;
    phase: string | null;
    createdAt: string;
  }[];
  config: SimulationConfig | null;
  runs: SimulationRunRow[];
};

function p95(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(0.95 * sorted.length))];
}

async function fetchSentryIssues(): Promise<HealthSummary["sentry"]> {
  const token = process.env.SENTRY_AUTH_TOKEN?.trim();
  const org = process.env.SENTRY_ORG?.trim();
  const project = process.env.SENTRY_PROJECT?.trim();
  if (!token || !org || !project) {
    return { configured: false, error: null, issues: [] };
  }

  try {
    const res = await fetch(
      `https://sentry.io/api/0/projects/${encodeURIComponent(org)}/${encodeURIComponent(project)}/issues/?query=is:unresolved&limit=15`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );
    if (!res.ok) {
      return { configured: true, error: `Sentry API returned ${res.status}`, issues: [] };
    }
    const raw = (await res.json()) as Array<{
      id: string;
      title: string;
      culprit?: string;
      count?: string;
      userCount?: number;
      lastSeen: string;
      permalink: string;
    }>;
    return {
      configured: true,
      error: null,
      issues: raw.map((i) => ({
        id: i.id,
        title: i.title,
        culprit: i.culprit ?? "",
        count: Number(i.count ?? 0),
        userCount: i.userCount ?? 0,
        lastSeen: i.lastSeen,
        permalink: i.permalink,
      })),
    };
  } catch (e) {
    return {
      configured: true,
      error: e instanceof Error ? e.message : "Failed to reach Sentry",
      issues: [],
    };
  }
}

export async function getHealthSummary(periodDays = 7): Promise<HealthSummary> {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - periodDays * 86_400_000).toISOString();

  const [sentry, eventsRes, backendRes, cfgRes, runsRes] = await Promise.all([
    fetchSentryIssues(),
    supabase
      .from("app_metric_events")
      .select("event_type, success, duration_ms, device_tier, payload")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase
      .from("backend_error_events")
      .select("id, function_name, category, message, status_code, phase, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("simulation_configs").select("*").eq("name", "default").maybeSingle(),
    supabase
      .from("simulation_runs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const events = (eventsRes.data ?? []) as Array<{
    event_type: string;
    success: boolean;
    duration_ms: number | null;
    device_tier: string | null;
    payload: { device?: { tier?: string; model?: string; brand?: string } } | null;
  }>;

  // Core vs Secondary live app events
  const coreEvents = events.filter((e) => e.event_type === "search" || e.event_type === "payment" || e.event_type === "funnel");
  const secondaryEvents = events.filter((e) => e.event_type === "error");

  const coreErrors = coreEvents.filter((e) => !e.success).length;
  const coreDurations = coreEvents.map((e) => e.duration_ms).filter((n): n is number => typeof n === "number");
  const coreHealth = {
    requests: coreEvents.length,
    errors: coreErrors,
    errorRate: coreEvents.length ? Math.round((coreErrors / coreEvents.length) * 1000) / 10 : 0,
    p95Ms: p95(coreDurations),
  };

  const secErrors = secondaryEvents.filter((e) => !e.success).length;
  const secDurations = secondaryEvents.map((e) => e.duration_ms).filter((n): n is number => typeof n === "number");
  const secondaryHealth = {
    requests: secondaryEvents.length,
    errors: secErrors,
    errorRate: secondaryEvents.length ? Math.round((secErrors / secondaryEvents.length) * 1000) / 10 : 0,
    p95Ms: p95(secDurations),
  };

  // Device tier & phone model breakdown
  const byTier = new Map<string, { events: number; errors: number; models: Set<string> }>();
  for (const e of events) {
    const tier = e.device_tier || e.payload?.device?.tier || "unknown";
    const entry = byTier.get(tier) ?? { events: 0, errors: 0, models: new Set<string>() };
    entry.events += 1;
    if (!e.success) entry.errors += 1;
    const model = [e.payload?.device?.brand, e.payload?.device?.model].filter(Boolean).join(" ").trim();
    if (model) entry.models.add(model);
    byTier.set(tier, entry);
  }
  const deviceBreakdown = [...byTier.entries()].map(([tier, v]) => ({
    tier,
    events: v.events,
    errors: v.errors,
    models: [...v.models].slice(0, 6),
  }));

  const backendErrors = (backendRes.data ?? []).map((b) => ({
    id: b.id as string,
    functionName: b.function_name as string,
    category: (b.category as "core" | "secondary") ?? "core",
    message: b.message as string,
    statusCode: (b.status_code as number | null) ?? null,
    phase: (b.phase as string | null) ?? null,
    createdAt: b.created_at as string,
  }));

  const rawRuns = runsRes.data ?? [];
  const runIds = rawRuns.map((r) => r.id as string);
  const phaseRes = runIds.length
    ? await supabase
        .from("simulation_phase_metrics")
        .select("*")
        .in("run_id", runIds)
        .order("created_at", { ascending: true })
    : { data: [] };

  const phaseByRun = new Map<string, PhaseMetricRow[]>();
  for (const p of phaseRes.data ?? []) {
    const row: PhaseMetricRow = {
      id: p.id as string,
      runId: p.run_id as string,
      phase: p.phase as string,
      category: p.category as "core" | "secondary",
      feature: p.feature as string,
      deviceTier: p.device_tier as string,
      requests: p.requests as number,
      errors: p.errors as number,
      avgMs: p.avg_ms as number,
      p50Ms: p.p50_ms as number,
      p95Ms: p.p95_ms as number,
      p99Ms: p.p99_ms as number,
    };
    const list = phaseByRun.get(row.runId) ?? [];
    list.push(row);
    phaseByRun.set(row.runId, list);
  }

  const runs: SimulationRunRow[] = rawRuns.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    environment: r.environment as string,
    targetSuite: r.target_suite as "core" | "secondary" | "full",
    status: r.status as "queued" | "running" | "completed" | "failed",
    networkProfile: r.network_profile as string,
    deviceTiers: (r.device_tiers as string[]) ?? [],
    summary: (r.summary as SimulationRunRow["summary"]) ?? {},
    annotations: (r.annotations as HealthAnnotation[]) ?? [],
    startedAt: (r.started_at as string | null) ?? null,
    finishedAt: (r.finished_at as string | null) ?? null,
    createdAt: r.created_at as string,
    phaseMetrics: phaseByRun.get(r.id as string) ?? [],
  }));

  const cfgRow = cfgRes.data;
  const config: SimulationConfig | null = cfgRow
    ? {
        id: cfgRow.id as string,
        name: cfgRow.name as string,
        targetSuite: cfgRow.target_suite as "core" | "secondary" | "full",
        enabledFeatures: (cfgRow.enabled_features as { core: string[]; secondary: string[] }) ?? {
          core: ["search", "booking", "cancel", "driver_summary"],
          secondary: ["reviews", "momo_mock", "gps_mock", "push_mock"],
        },
        virtualUsers: cfgRow.virtual_users as number,
        networkProfile: cfgRow.network_profile as "wifi" | "4g_rwanda" | "3g_rwanda",
        deviceTiers: (cfgRow.device_tiers as string[]) ?? ["budget_android", "mid_android", "ios"],
        phases: (cfgRow.phases as SimulationConfig["phases"]) ?? [],
        updatedAt: cfgRow.updated_at as string,
      }
    : null;

  // Rule-based annotations summarizing what to pay attention to
  const annotations: HealthAnnotation[] = [];
  if (sentry.issues.length > 0) {
    annotations.push({
      severity: "alert",
      scope: "crashes",
      message: `${sentry.issues.length} unresolved crash/error issue(s) in Sentry — inspect Crashes below.`,
    });
  }
  if (coreHealth.p95Ms > 600) {
    annotations.push({
      severity: "alert",
      scope: "core",
      message: `Core p95 latency is ${coreHealth.p95Ms} ms (above 600 ms target).`,
    });
  }
  if (coreHealth.errorRate > 1) {
    annotations.push({
      severity: "alert",
      scope: "core",
      message: `Core error rate is ${coreHealth.errorRate}% (${coreHealth.errors}/${coreHealth.requests}).`,
    });
  }
  const budgetTier = deviceBreakdown.find((d) => d.tier === "budget_android");
  if (budgetTier && budgetTier.errors > 0) {
    annotations.push({
      severity: "watch",
      scope: "devices",
      message: `${budgetTier.errors} error(s) on Budget Android devices (${budgetTier.models.join(", ") || "African-market tier"}).`,
    });
  }
  if (backendErrors.length > 0) {
    annotations.push({
      severity: "alert",
      scope: "backend",
      message: `${backendErrors.length} backend/edge-function error(s) logged in the last ${periodDays} days.`,
    });
  }
  if (annotations.length === 0) {
    annotations.push({
      severity: "good",
      scope: "all",
      message: "No alerts right now. Core latency, error rates, and backend logs look clean.",
    });
  }

  return {
    periodDays,
    annotations,
    sentry,
    coreHealth,
    secondaryHealth,
    deviceBreakdown,
    backendErrors,
    config,
    runs,
  };
}

export async function saveSimulationConfig(input: {
  targetSuite: "core" | "secondary" | "full";
  enabledFeatures: { core: string[]; secondary: string[] };
  virtualUsers: number;
  networkProfile: "wifi" | "4g_rwanda" | "3g_rwanda";
  deviceTiers: string[];
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  const users = Math.min(500, Math.max(1, Math.round(input.virtualUsers)));
  const phases = [
    { name: "warmup", users: Math.max(2, Math.round(users * 0.2)), durationSec: 10 },
    { name: "ramp_up", users: Math.max(3, Math.round(users * 0.6)), durationSec: 15 },
    { name: "peak", users, durationSec: 20 },
    { name: "spike", users: Math.min(500, Math.round(users * 1.5)), durationSec: 10 },
  ];

  const { error } = await supabase
    .from("simulation_configs")
    .upsert(
      {
        name: "default",
        target_suite: input.targetSuite,
        enabled_features: input.enabledFeatures,
        virtual_users: users,
        network_profile: input.networkProfile,
        device_tiers: input.deviceTiers,
        phases,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "name" }
    );
  if (error) throw new Error(error.message);
}

export async function queueSimulationRun(name?: string): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { data: cfg, error: cfgErr } = await supabase
    .from("simulation_configs")
    .select("*")
    .eq("name", "default")
    .single();
  if (cfgErr || !cfg) throw new Error(cfgErr?.message ?? "No simulation config found");

  const label =
    name?.trim() || `${cfg.target_suite} · ${cfg.virtual_users} VUs · ${cfg.network_profile}`;
  const { data, error } = await supabase
    .from("simulation_runs")
    .insert({
      config_id: cfg.id,
      name: label,
      environment: "staging",
      target_suite: cfg.target_suite,
      status: "queued",
      network_profile: cfg.network_profile,
      device_tiers: cfg.device_tiers,
      enabled_features: cfg.enabled_features,
      phases: cfg.phases,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to queue run");
  return data.id as string;
}
