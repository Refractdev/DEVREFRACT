-- DevRefract V2 — Phase G.2: ChangeSets + multi-file Correction + Instance presentation

-- Multi-file Correction payload (was typed in store; missing in SQL)
alter table public.corrections
  add column if not exists previous_file_content text,
  add column if not exists files_json jsonb,
  add column if not exists change_set_id text;

create index if not exists corrections_change_set_id_idx
  on public.corrections (change_set_id);

-- Instance presentation fields for product honesty
alter table public.instances
  add column if not exists title text,
  add column if not exists severity text,
  add column if not exists confidence integer,
  add column if not exists category text,
  add column if not exists snippet text,
  add column if not exists why_problem text,
  add column if not exists why_action_safe text;

-- Durable ChangeSets (engine registry was process-local)
create table if not exists public.change_sets (
  id text primary key,
  analysis_run_id uuid references public.analysis_runs (id) on delete cascade,
  repository_id uuid not null references public.repositories (id) on delete cascade,
  pull_request_id uuid references public.pull_requests (id) on delete set null,
  correction_id text,
  plan_step_id text,
  restructure_plan_id text,
  kind text not null,
  summary text not null default '',
  status text not null default 'draft',
  confidence integer not null default 0,
  affected_files jsonb not null default '[]'::jsonb,
  operations jsonb not null default '[]'::jsonb,
  blast_radius jsonb not null default '{}'::jsonb,
  evidence jsonb not null default '{}'::jsonb,
  validation_requirements jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists change_sets_repo_created_idx
  on public.change_sets (repository_id, created_at desc);

create index if not exists change_sets_analysis_run_idx
  on public.change_sets (analysis_run_id);

-- Preferred Correction for GitHub Accept after plan-step prepare
create table if not exists public.prepared_corrections (
  pull_request_id uuid primary key references public.pull_requests (id) on delete cascade,
  correction_id text not null,
  prepared_at timestamptz not null default now()
);
