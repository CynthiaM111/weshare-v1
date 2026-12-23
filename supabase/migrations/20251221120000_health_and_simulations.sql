-- Health dashboard & simulation tracking tables (staging / monitoring).

alter table public.app_metric_events
  add column if not exists sim_run_id uuid,
  add column if not exists device_tier text;

create index if not exists app_metric_events_sim_run_idx
  on public.app_metric_events (sim_run_id)
  where sim_run_id is not null;

create index if not exists app_metric_events_device_tier_idx
  on public.app_metric_events (device_tier, created_at desc)
  where device_tier is not null;

-- Structured backend / edge-function errors surfaced in the admin Health tab.
create table if not exists public.backend_error_events (
  id uuid primary key default gen_random_uuid(),
  function_name text not null,
  category text not null default 'core' check (category in ('core', 'secondary')),
  message text not null,
  status_code integer,
  sim_run_id uuid,
  phase text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists backend_error_events_created_idx
  on public.backend_error_events (created_at desc);

alter table public.backend_error_events enable row level security;

-- Simulation presets configurable from the admin Health tab.
create table if not exists public.simulation_configs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  target_suite text not null default 'full' check (target_suite in ('core', 'secondary', 'full')),
  enabled_features jsonb not null default '{
    "core": ["search", "booking", "cancel", "driver_summary"],
    "secondary": ["reviews", "momo_mock", "gps_mock", "push_mock"]
  }'::jsonb,
  virtual_users integer not null default 25 check (virtual_users between 1 and 500),
  network_profile text not null default '4g_rwanda' check (network_profile in ('wifi', '4g_rwanda', '3g_rwanda')),
  device_tiers jsonb not null default '["budget_android", "mid_android", "ios"]'::jsonb,
  phases jsonb not null default '[
    {"name": "warmup", "users": 5, "durationSec": 10},
    {"name": "ramp_up", "users": 15, "durationSec": 15},
    {"name": "peak", "users": 25, "durationSec": 20},
    {"name": "spike", "users": 40, "durationSec": 10}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.simulation_configs enable row level security;

insert into public.simulation_configs (name)
values ('default')
on conflict (name) do nothing;

-- Individual simulation runs.
create table if not exists public.simulation_runs (
  id uuid primary key default gen_random_uuid(),
  config_id uuid references public.simulation_configs (id) on delete set null,
  name text not null,
  environment text not null default 'staging',
  target_suite text not null default 'full' check (target_suite in ('core', 'secondary', 'full')),
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed')),
  network_profile text not null default '4g_rwanda',
  device_tiers jsonb not null default '[]'::jsonb,
  enabled_features jsonb not null default '{}'::jsonb,
  phases jsonb not null default '[]'::jsonb,
  summary jsonb not null default '{}'::jsonb,
  annotations jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists simulation_runs_created_idx
  on public.simulation_runs (created_at desc);

alter table public.simulation_runs enable row level security;

-- Per-phase, per-category (core vs secondary), per-feature, per-device-tier metrics.
create table if not exists public.simulation_phase_metrics (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.simulation_runs (id) on delete cascade,
  phase text not null,
  category text not null check (category in ('core', 'secondary')),
  feature text not null,
  device_tier text not null default 'all',
  requests integer not null default 0,
  errors integer not null default 0,
  avg_ms integer not null default 0,
  p50_ms integer not null default 0,
  p95_ms integer not null default 0,
  p99_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists simulation_phase_metrics_run_idx
  on public.simulation_phase_metrics (run_id, category, phase);

alter table public.simulation_phase_metrics enable row level security;
