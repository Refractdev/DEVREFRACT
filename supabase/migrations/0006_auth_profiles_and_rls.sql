-- Profiles for Supabase Auth (email/password). Display only.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.jobs drop constraint if exists jobs_type_check;
alter table public.jobs add constraint jobs_type_check
  check (type in (
    'analyze_pull_request',
    'revalidate_pull_request',
    'attribute_outcomes',
    'apply_correction',
    'rollback_correction'
  ));

do $$
declare
  t text;
begin
  foreach t in array array[
    'installations','repositories','pull_requests','analysis_runs','jobs',
    'instances','verdicts','pr_publications','webhook_deliveries',
    'corrections','evidence_claims','decisions','outcomes','history_events',
    'improvement_plans','change_sets','prepared_corrections'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
