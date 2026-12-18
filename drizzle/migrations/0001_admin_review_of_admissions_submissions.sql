create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create table public.admin_invites (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint admin_invites_email_lowercase check (email = lower(email))
);
grant all on public.admin_invites to service_role;
alter table public.admin_invites enable row level security;
insert into public.admin_invites (email) values ('smllungu@gmail.com');

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Gives the signed-in caller the admin role when their verified email is on the invite list.
create or replace function public.claim_admin_access()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _email text;
begin
  if _uid is null then
    return false;
  end if;
  if exists (select 1 from public.user_roles where user_id = _uid and role = 'admin') then
    return true;
  end if;
  select lower(u.email) into _email
  from auth.users u
  where u.id = _uid and u.email_confirmed_at is not null;
  if _email is null or not exists (select 1 from public.admin_invites i where i.email = _email) then
    return false;
  end if;
  insert into public.user_roles (user_id, role) values (_uid, 'admin')
  on conflict (user_id, role) do nothing;
  return true;
end;
$$;
revoke execute on function public.claim_admin_access() from public, anon;
grant execute on function public.claim_admin_access() to authenticated;

alter table public.expression_of_interest_submissions
  add column status text not null default 'new',
  add column admin_notes text not null default '',
  add column updated_at timestamptz not null default now(),
  add constraint eoi_status_valid check (status in ('new','in_review','contacted','completed','archived')),
  add constraint eoi_admin_notes_length check (char_length(admin_notes) <= 5000);

alter table public.application_submissions
  add column status text not null default 'new',
  add column admin_notes text not null default '',
  add column updated_at timestamptz not null default now(),
  add constraint application_status_valid check (status in ('new','in_review','contacted','completed','archived')),
  add constraint application_admin_notes_length check (char_length(admin_notes) <= 5000);

create index eoi_status_created_idx on public.expression_of_interest_submissions (status, created_at desc);
create index application_status_created_idx on public.application_submissions (status, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger eoi_set_updated_at before update on public.expression_of_interest_submissions
  for each row execute function public.set_updated_at();
create trigger application_set_updated_at before update on public.application_submissions
  for each row execute function public.set_updated_at();

grant select on public.expression_of_interest_submissions, public.application_submissions to authenticated;
grant update (status, admin_notes, is_spam) on public.expression_of_interest_submissions to authenticated;
grant update (status, admin_notes, is_spam) on public.application_submissions to authenticated;

create policy "Admins can view expressions of interest" on public.expression_of_interest_submissions
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update expressions of interest" on public.expression_of_interest_submissions
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can view applications" on public.application_submissions
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update applications" on public.application_submissions
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));