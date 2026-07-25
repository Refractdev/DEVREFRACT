-- DevRefract V2 — Phase 0 foundation
-- No health_score / quality_gate threshold / vanity metric tables.

create extension if not exists "pgcrypto";

-- GitHub App installation binding
create table if not exists public.installations (
  id uuid primary key default gen_random_uuid(),
  github_installation_id bigint not null unique,
  account_login text,
  account_type text,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Unit of truth: posture + install_state
create table if not exists public.repositories (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references public.installations (id) on delete cascade,
  github_repo_id bigint not null,
  owner_login text not null,
  name text not null,
  default_branch text not null default 'main',
  posture text not null default 'balanced'
    check (posture in ('relaxed', 'balanced', 'strict')),
  install_state text not null default 'installed'
    check (install_state in ('installed', 'enforced')),
  connected_at timestamptz not null default now(),
  unique (installation_id, github_repo_id)
);

create index if not exists repositories_installation_id_idx
  on public.repositories (installation_id);

-- Pull requests under analysis
create table if not exists public.pull_requests (
  id uuid primary key default gen_random_uuid(),
  repository_id uuid not null references public.repositories (id) on delete cascade,
  github_pr_number integer not null,
  head_sha text,
  base_sha text,
  state text not null default 'open'
    check (state in ('open', 'closed', 'merged')),
  is_draft boolean not null default false,
  last_analyzed_sha text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (repository_id, github_pr_number)
);

create index if not exists pull_requests_repository_id_idx
  on public.pull_requests (repository_id);

-- One Engine execution against a SHA
create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  pull_request_id uuid not null references public.pull_requests (id) on delete cascade,
  repository_id uuid not null references public.repositories (id) on delete cascade,
  commit_sha text not null,
  status text not null default 'pending'
    check (status in ('pending', 'succeeded', 'failed')),
  catalog_version text,
  error_class text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists analysis_runs_pr_id_idx
  on public.analysis_runs (pull_request_id);

-- Durable job queue (webhook ACK → worker claim)
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null
    check (type in (
      'analyze_pull_request',
      'revalidate_pull_request',
      'attribute_outcomes'
    )),
  status text not null default 'pending'
    check (status in ('pending', 'leased', 'succeeded', 'failed', 'cancelled')),
  payload jsonb not null default '{}'::jsonb,
  attempts integer not null default 0,
  leased_at timestamptz,
  lease_owner text,
  available_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists jobs_claim_idx
  on public.jobs (status, available_at)
  where status = 'pending';
