-- DevRefract V2 — Phase G.1: ImprovementPlan persistence

create table if not exists public.improvement_plans (
  id text primary key,
  analysis_run_id uuid not null unique references public.analysis_runs (id) on delete cascade,
  repository_id uuid not null references public.repositories (id) on delete cascade,
  pull_request_id uuid references public.pull_requests (id) on delete set null,
  status text not null,
  scope text not null default '',
  summary text not null default '',
  overall_risk text not null default 'medium',
  overall_confidence integer not null default 0,
  instance_ids jsonb not null default '[]'::jsonb,
  domains jsonb not null default '[]'::jsonb,
  plan_steps jsonb not null default '[]'::jsonb,
  evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists improvement_plans_repo_created_idx
  on public.improvement_plans (repository_id, created_at desc);

create index if not exists improvement_plans_analysis_run_idx
  on public.improvement_plans (analysis_run_id);
