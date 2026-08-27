-- Bind a DevRefract account (Supabase Auth user) to a GitHub App installation.
-- First claimer owns the installation; teammates are a later product.

create table if not exists public.installation_owners (
  user_id uuid not null references auth.users (id) on delete cascade,
  installation_id uuid not null references public.installations (id) on delete cascade,
  github_installation_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, installation_id)
);

create unique index if not exists installation_owners_user_github_idx
  on public.installation_owners (user_id, github_installation_id);

create index if not exists installation_owners_installation_id_idx
  on public.installation_owners (installation_id);

alter table public.installation_owners enable row level security;
