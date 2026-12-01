create type public.app_role as enum ('end_user', 'vendor', 'super_admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  full_name text,
  avatar_url text,
  role public.app_role not null default 'end_user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1
$$;

revoke all on function public.current_app_role() from public, anon;
grant execute on function public.current_app_role() to authenticated;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role public.app_role;
begin
  requested_role := case
    when new.raw_user_meta_data ->> 'requested_role' = 'vendor' then 'vendor'::public.app_role
    else 'end_user'::public.app_role
  end;

  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    requested_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created_create_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_auth_user();

create or replace function public.sync_self_service_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role public.app_role;
begin
  if (new.raw_user_meta_data ->> 'requested_role')
     is distinct from (old.raw_user_meta_data ->> 'requested_role') then
    requested_role := case
      when new.raw_user_meta_data ->> 'requested_role' = 'vendor' then 'vendor'::public.app_role
      else 'end_user'::public.app_role
    end;

    update public.profiles
    set role = requested_role, updated_at = now()
    where id = new.id and role <> 'super_admin'::public.app_role;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_metadata_sync_profile_role
  after update of raw_user_meta_data on auth.users
  for each row execute function public.sync_self_service_profile_role();

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, avatar_url) on table public.profiles to authenticated;

create policy "Users can read their own profile; super admins can read all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.current_app_role()) = 'super_admin');

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Super admins can update profile details"
  on public.profiles for update to authenticated
  using ((select public.current_app_role()) = 'super_admin')
  with check ((select public.current_app_role()) = 'super_admin');
