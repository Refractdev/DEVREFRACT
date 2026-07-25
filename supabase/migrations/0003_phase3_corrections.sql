-- DevRefract V2 — Phase 3: Corrections, Evidence, Decisions, Outcomes

create table if not exists public.corrections (
  id text primary key,
  instance_id text not null references public.instances (id) on delete cascade,
  analysis_run_id uuid not null references public.analysis_runs (id) on delete cascade,
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  ready boolean not null default false,
  lifecycle text not null default 'available'
    check (lifecycle in (
      'available', 'accepted', 'applying', 'revalidating', 'verified', 'failed'
    )),
  patch_unified text not null,
  new_file_content text not null,
  file_path text not null,
  commit_sha text not null,
  created_at timestamptz not null default now()
);

create index if not exists corrections_pr_id_idx
  on public.corrections (pull_request_id);

create index if not exists corrections_instance_id_idx
  on public.corrections (instance_id);

create table if not exists public.evidence_claims (
  id text primary key,
  correction_id text references public.corrections (id) on delete cascade,
  analysis_run_id uuid references public.analysis_runs (id) on delete cascade,
  claim_key text not null,
  grade text not null
    check (grade in ('proven', 'qualified', 'unknown', 'contradicted')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists evidence_claims_correction_id_idx
  on public.evidence_claims (correction_id);

create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  type text not null check (type in ('accept', 'dismiss', 'override')),
  instance_id text references public.instances (id) on delete set null,
  correction_id text references public.corrections (id) on delete set null,
  commit_sha text not null,
  result text not null check (result in ('succeeded', 'failed')),
  actor text,
  error_note text,
  created_at timestamptz not null default now()
);

create index if not exists decisions_pr_id_idx
  on public.decisions (pull_request_id);

create table if not exists public.outcomes (
  id uuid primary key default gen_random_uuid(),
  repository_id uuid not null references public.repositories (id) on delete cascade,
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  instance_id text not null,
  signature_id text not null,
  polarity text not null check (polarity in ('avoided', 'shipped', 'neutral')),
  merged_at timestamptz not null,
  attributed_at timestamptz not null default now(),
  unique (pull_request_id, instance_id)
);

create index if not exists outcomes_repo_id_idx
  on public.outcomes (repository_id);

create table if not exists public.history_events (
  id uuid primary key default gen_random_uuid(),
  repository_id uuid not null references public.repositories (id) on delete cascade,
  pull_request_id uuid references public.pull_requests (id) on delete set null,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Expand job types for apply + outcomes (revalidate already present)
alter table public.jobs drop constraint if exists jobs_type_check;
alter table public.jobs add constraint jobs_type_check
  check (type in (
    'analyze_pull_request',
    'revalidate_pull_request',
    'attribute_outcomes',
    'apply_correction'
  ));
