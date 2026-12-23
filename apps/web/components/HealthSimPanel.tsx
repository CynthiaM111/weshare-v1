"use client";

import { useEffect, useState } from "react";

import type { HealthSummary } from "@/lib/health-admin";

const CORE_FEATURES = [
  { id: "search", label: "Search rides" },
  { id: "booking", label: "Booking" },
  { id: "cancel", label: "Cancelling" },
  { id: "driver_summary", label: "Driver summary" },
];

const SECONDARY_FEATURES = [
  { id: "reviews", label: "Reviews & ratings" },
  { id: "momo_mock", label: "MoMo (mocked)" },
  { id: "gps_mock", label: "GPS (mocked)" },
  { id: "push_mock", label: "Push (mocked)" },
];

const DEVICE_TIERS = [
  { id: "budget_android", label: "Budget Android (African market)" },
  { id: "mid_android", label: "Mid-range Android" },
  { id: "ios", label: "iOS" },
];

export function HealthSimPanel({
  health,
  loading,
  onReload,
}: {
  health: HealthSummary | null;
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const [suite, setSuite] = useState<"core" | "secondary" | "full">("full");
  const [coreSel, setCoreSel] = useState<string[]>(["search", "booking", "cancel", "driver_summary"]);
  const [secSel, setSecSel] = useState<string[]>(["reviews", "momo_mock", "gps_mock", "push_mock"]);
  const [vus, setVus] = useState(25);
  const [network, setNetwork] = useState<"wifi" | "4g_rwanda" | "3g_rwanda">("4g_rwanda");
  const [tiers, setTiers] = useState<string[]>(["budget_android", "mid_android", "ios"]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!health?.config) return;
    setSuite(health.config.targetSuite);
    setCoreSel(health.config.enabledFeatures.core ?? []);
    setSecSel(health.config.enabledFeatures.secondary ?? []);
    setVus(health.config.virtualUsers);
    setNetwork(health.config.networkProfile);
    setTiers(health.config.deviceTiers);
  }, [health?.config]);

  function toggleItem(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function saveAndQueue(queueRun: boolean) {
    setSaving(true);
    setNotice("");
    try {
      const cfgRes = await fetch("/api/admin/simulations/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetSuite: suite,
          enabledFeatures: { core: coreSel, secondary: secSel },
          virtualUsers: vus,
          networkProfile: network,
          deviceTiers: tiers,
        }),
      });
      if (!cfgRes.ok) throw new Error("Failed to save settings");

      if (queueRun) {
        const runRes = await fetch("/api/admin/simulations/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (!runRes.ok) throw new Error("Failed to queue run");
        setNotice("Simulation queued — run `node simulations/run-load.mjs` to execute against staging.");
      } else {
        setNotice("Simulation settings saved.");
      }
      await onReload();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Action failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !health) {
    return <p className="text-center text-sm font-semibold admin-text-muted">Loading health & simulations…</p>;
  }

  if (!health) {
    return (
      <div className="admin-empty px-8 py-16 text-center">
        <p className="text-sm font-semibold admin-text-muted">
          Apply migration `20251221120000_health_and_simulations.sql` in Supabase to enable the Health tab.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Annotations */}
      <section>
        <h2 className="admin-section-title">What to pay attention to</h2>
        <div className="space-y-2">
          {health.annotations.map((a, idx) => (
            <div
              key={`${a.scope}-${idx}`}
              className={`admin-brief admin-brief--${a.severity}`}
            >
              <p className="text-sm font-bold text-white">
                <span className="mr-2 uppercase tracking-wider opacity-75">[{a.scope}]</span>
                {a.message}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Core vs Secondary scorecards */}
      <section>
        <h2 className="admin-section-title">Core vs. Secondary functionality (last {health.periodDays}d)</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="admin-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider admin-text-teal">
              Core · Search, Booking, Cancelling, Speed
            </p>
            <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <div>
                <p className="admin-text-muted text-xs">Events</p>
                <p className="text-xl font-black text-white">{health.coreHealth.requests}</p>
              </div>
              <div>
                <p className="admin-text-muted text-xs">p95 speed</p>
                <p className={`text-xl font-black ${health.coreHealth.p95Ms > 600 ? "admin-text-danger" : "admin-text-teal"}`}>
                  {health.coreHealth.p95Ms} ms
                </p>
              </div>
              <div>
                <p className="admin-text-muted text-xs">Error rate</p>
                <p className={`text-xl font-black ${health.coreHealth.errorRate > 1 ? "admin-text-danger" : "admin-text-teal"}`}>
                  {health.coreHealth.errorRate}%
                </p>
              </div>
            </div>
          </div>

          <div className="admin-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider admin-text-gold">
              Secondary · Reviews, Profile, Aux
            </p>
            <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <div>
                <p className="admin-text-muted text-xs">Events</p>
                <p className="text-xl font-black text-white">{health.secondaryHealth.requests}</p>
              </div>
              <div>
                <p className="admin-text-muted text-xs">p95 speed</p>
                <p className="text-xl font-black text-white">{health.secondaryHealth.p95Ms} ms</p>
              </div>
              <div>
                <p className="admin-text-muted text-xs">Error rate</p>
                <p className={`text-xl font-black ${health.secondaryHealth.errorRate > 5 ? "admin-text-warning" : "text-white"}`}>
                  {health.secondaryHealth.errorRate}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crashes (Sentry) & Device breakdown */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="admin-card p-5">
          <h3 className="text-sm font-black text-white">Crashes & unhandled errors (Sentry)</h3>
          {!health.sentry.configured ? (
            <p className="mt-2 text-xs font-semibold admin-text-muted">
              Not connected yet. Add `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` to the web app env (and `EXPO_PUBLIC_SENTRY_DSN` to mobile) to stream native & JS crashes here.
            </p>
          ) : health.sentry.error ? (
            <p className="mt-2 text-xs font-bold admin-text-danger">{health.sentry.error}</p>
          ) : health.sentry.issues.length === 0 ? (
            <p className="mt-2 text-xs font-semibold admin-text-teal">No unresolved crashes in Sentry.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {health.sentry.issues.slice(0, 8).map((i) => (
                <li key={i.id} className="rounded-lg border border-white/10 p-2.5">
                  <a href={i.permalink} target="_blank" rel="noreferrer" className="font-bold text-white hover:underline">
                    {i.title}
                  </a>
                  <p className="mt-0.5 admin-text-muted">
                    {i.count} events · {i.userCount} users · {new Date(i.lastSeen).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="admin-card p-5">
          <h3 className="text-sm font-black text-white">Phone tiers & models</h3>
          {health.deviceBreakdown.length === 0 ? (
            <p className="mt-2 text-xs font-semibold admin-text-muted">
              Device tiers will populate as the updated app or simulations log events.
            </p>
          ) : (
            <div className="mt-3 space-y-2 text-xs">
              {health.deviceBreakdown.map((d) => (
                <div key={d.tier} className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2">
                  <div>
                    <p className="font-bold text-white">{d.tier}</p>
                    <p className="admin-text-muted">{d.models.join(", ") || "No model tag yet"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">{d.events} events</p>
                    <p className={d.errors > 0 ? "admin-text-danger font-bold" : "admin-text-teal"}>
                      {d.errors} errors
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Simulation Settings */}
      <section>
        <h2 className="admin-section-title">Simulation settings (staging)</h2>
        <div className="admin-card space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase admin-text-muted">Target suite</label>
              <select
                value={suite}
                onChange={(e) => setSuite(e.target.value as "core" | "secondary" | "full")}
                className="admin-time-filter mt-1 w-full"
              >
                <option value="full">Full (Core + Secondary)</option>
                <option value="core">Core only</option>
                <option value="secondary">Secondary only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase admin-text-muted">Peak virtual users</label>
              <input
                type="number"
                min={1}
                max={500}
                value={vus}
                onChange={(e) => setVus(Number(e.target.value) || 10)}
                className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase admin-text-muted">Network profile</label>
              <select
                value={network}
                onChange={(e) => setNetwork(e.target.value as "wifi" | "4g_rwanda" | "3g_rwanda")}
                className="admin-time-filter mt-1 w-full"
              >
                <option value="4g_rwanda">4G Rwanda (realistic)</option>
                <option value="3g_rwanda">3G Rwanda (slow / budget)</option>
                <option value="wifi">Fast Wi-Fi</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-xs font-bold uppercase admin-text-teal">Core features</p>
              <div className="mt-2 space-y-1.5 text-xs font-semibold text-white">
                {CORE_FEATURES.map((f) => (
                  <label key={f.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={coreSel.includes(f.id)}
                      onChange={() => toggleItem(coreSel, f.id, setCoreSel)}
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase admin-text-gold">Secondary features</p>
              <div className="mt-2 space-y-1.5 text-xs font-semibold text-white">
                {SECONDARY_FEATURES.map((f) => (
                  <label key={f.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={secSel.includes(f.id)}
                      onChange={() => toggleItem(secSel, f.id, setSecSel)}
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase admin-text-muted">Device tiers</p>
              <div className="mt-2 space-y-1.5 text-xs font-semibold text-white">
                {DEVICE_TIERS.map((t) => (
                  <label key={t.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={tiers.includes(t.id)}
                      onChange={() => toggleItem(tiers, t.id, setTiers)}
                    />
                    {t.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveAndQueue(false)}
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
            >
              Save settings
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveAndQueue(true)}
              className="admin-btn-teal rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save & Queue Simulation Run"}
            </button>
            {notice ? <p className="text-xs font-semibold admin-text-teal">{notice}</p> : null}
          </div>
        </div>
      </section>

      {/* Simulation Runs & Phase Breakdown */}
      <section>
        <h2 className="admin-section-title">Simulation runs & phase results</h2>
        {health.runs.length === 0 ? (
          <div className="admin-empty px-6 py-10 text-center">
            <p className="text-sm font-semibold admin-text-muted">
              No simulation runs yet. Queue one above and run `node simulations/run-load.mjs`.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {health.runs.map((run) => (
              <div key={run.id} className="admin-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-black text-white">{run.name}</p>
                    <p className="text-xs font-semibold admin-text-muted">
                      {run.environment} · {run.networkProfile} · {new Date(run.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="admin-badge admin-badge--teal uppercase">{run.status}</span>
                </div>

                {run.annotations.length > 0 ? (
                  <ul className="mt-3 space-y-1 text-xs font-semibold">
                    {run.annotations.map((a, i) => (
                      <li
                        key={i}
                        className={
                          a.severity === "alert"
                            ? "admin-text-danger"
                            : a.severity === "watch"
                              ? "admin-text-warning"
                              : "admin-text-teal"
                        }
                      >
                        • [{a.scope}] {a.message}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {run.phaseMetrics.length > 0 ? (
                  <div className="admin-table-wrap mt-4">
                    <table className="admin-table min-w-full text-left text-xs">
                      <thead>
                        <tr>
                          <th>Phase</th>
                          <th>Group</th>
                          <th>Feature</th>
                          <th>Device tier</th>
                          <th>Reqs</th>
                          <th>Errors</th>
                          <th>p50</th>
                          <th>p95</th>
                        </tr>
                      </thead>
                      <tbody>
                        {run.phaseMetrics.map((m) => (
                          <tr key={m.id}>
                            <td className="font-bold text-white">{m.phase}</td>
                            <td className={m.category === "core" ? "admin-text-teal font-bold" : "admin-text-gold font-bold"}>
                              {m.category}
                            </td>
                            <td>{m.feature}</td>
                            <td className="admin-text-muted">{m.deviceTier}</td>
                            <td>{m.requests}</td>
                            <td className={m.errors > 0 ? "admin-text-danger font-bold" : "admin-text-muted"}>
                              {m.errors}
                            </td>
                            <td>{m.p50Ms} ms</td>
                            <td className={m.category === "core" && m.p95Ms > 600 ? "admin-text-danger font-bold" : ""}>
                              {m.p95Ms} ms
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Backend Errors */}
      {health.backendErrors.length > 0 ? (
        <section>
          <h2 className="admin-section-title admin-text-danger">Backend & edge-function errors</h2>
          <div className="space-y-2">
            {health.backendErrors.slice(0, 15).map((err) => (
              <div key={err.id} className="admin-error-item px-4 py-3">
                <p className="text-xs font-bold admin-text-danger">
                  [{err.category}] {err.functionName}
                  {err.phase ? ` · ${err.phase}` : ""} · {new Date(err.createdAt).toLocaleString()}
                </p>
                <p className="mt-1 text-xs font-semibold admin-text-muted">{err.message}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
