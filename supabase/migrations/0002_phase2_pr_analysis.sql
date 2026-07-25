-- DevRefract V2 — Phase 2: Instances, Verdicts, PR publications, webhook idempotency

create table if not exists public.instances (
  id text primary key,
  analysis_run_id uuid not null references public.analysis_runs (id) on delete cascade,
  repository_id uuid not null references public.repositories (id) on delete cascade,
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  signature_id text not null,
  act text not null check (act in ('correct', 'advise', 'refuse')),
  file_path text not null,
  start_line integer not null,
  end_line integer not null,
  status text not null default 'open'
    check (status in ('open', 'accepted', 'dismissed', 'terminal')),
  fingerprint text not null,
  created_at timestamptz not null default now(),
  unique (analysis_run_id, fingerprint)
);

create index if not exists instances_pr_id_idx
  on public.instances (pull_request_id);

create index if not exists instances_run_id_idx
  on public.instances (analysis_run_id);

create table if not exists public.verdicts (
  id uuid primary key default gen_random_uuid(),
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  analysis_run_id uuid not null references public.analysis_runs (id) on delete cascade,
  commit_sha text not null,
  state text not null
    check (state in (
      'pending',
      'healthy',
      'corrections_ready',
      'needs_judgment',
      'blocked',
      'error'
    )),
  computed_at timestamptz not null default now(),
  unique (analysis_run_id)
);

create index if not exists verdicts_pr_id_idx
  on public.verdicts (pull_request_id);

-- Idempotent Check + single summary comment per PR HEAD
create table if not exists public.pr_publications (
  id uuid primary key default gen_random_uuid(),
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  commit_sha text not null,
  github_check_run_id bigint,
  github_comment_id bigint,
  check_conclusion text,
  updated_at timestamptz not null default now(),
  unique (pull_request_id, commit_sha)
);

create table if not exists public.webhook_deliveries (
  delivery_id text primary key,
  event_name text not null,
  received_at timestamptz not null default now()
);
