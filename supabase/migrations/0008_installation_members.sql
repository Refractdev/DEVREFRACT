-- Shared GitHub App installation: Owner invites Members by email.
-- First claimer remains Owner. Invites do not require reinstalling the App.

alter table public.installation_owners
  add column if not exists role text not null default 'owner';

alter table public.installation_owners
  drop constraint if exists installation_owners_role_check;

alter table public.installation_owners
  add constraint installation_owners_role_check
  check (role in ('owner', 'member'));

create table if not exists public.installation_invites (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references public.installations (id) on delete cascade,
  github_installation_id bigint not null,
  email text not null,
  token_hash text not null,
  invited_by uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending',
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint installation_invites_status_check
    check (status in ('pending', 'accepted', 'revoked', 'expired'))
);

create unique index if not exists installation_invites_token_hash_idx
  on public.installation_invites (token_hash);

create unique index if not exists installation_invites_pending_email_idx
  on public.installation_invites (installation_id, email)
  where status = 'pending';

create index if not exists installation_invites_installation_id_idx
  on public.installation_invites (installation_id);

alter table public.installation_invites enable row level security;
