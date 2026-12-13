-- AdamsTech Plumbing Ltd: phase 1 database.
-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- Roles ---------------------------------------------------------------

create type public.user_role as enum ('client', 'staff', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  role public.user_role not null default 'client',
  created_at timestamptz not null default now()
);

-- Every new Google sign-in gets a client profile automatically.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;

create policy "Read own profile or any profile as admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "Admins manage profiles"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Projects (posted by the admin; the 3 newest show on Home) ---------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  location text,
  cover_url text,
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;

create policy "Anyone can read projects"
  on public.projects for select
  using (true);

create policy "Admins manage projects"
  on public.projects for all
  using (public.is_admin())
  with check (public.is_admin());

-- Team shown on the About page ---------------------------------------------

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  job_title text not null,
  bio text,
  photo_url text,
  sort_order int not null default 0
);

alter table public.team_members enable row level security;

create policy "Anyone can read the team"
  on public.team_members for select
  using (true);

create policy "Admins manage the team"
  on public.team_members for all
  using (public.is_admin())
  with check (public.is_admin());

-- Reviews: public, live, and never editable ---------------------------------
-- Customers can add a review. Nobody can change or delete one, not even the admin.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id),
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

create policy "Anyone can read reviews"
  on public.reviews for select
  using (true);

create policy "Signed-in users add their own review"
  on public.reviews for insert
  to authenticated
  with check (user_id = auth.uid());

create function public.block_review_changes()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Reviews cannot be edited or deleted.';
end;
$$;

create trigger reviews_are_final
  before update or delete on public.reviews
  for each row execute function public.block_review_changes();

create view public.review_stats
  with (security_invoker = true)
as
  select
    count(*)::int as total,
    coalesce(round(avg(rating)::numeric, 1), 0)::float8 as average
  from public.reviews;

grant select on public.review_stats to anon, authenticated;

-- Project photos ------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true)
on conflict (id) do nothing;

create policy "Anyone can view project images"
  on storage.objects for select
  using (bucket_id = 'project-images');

create policy "Admins manage project images"
  on storage.objects for all
  using (bucket_id = 'project-images' and public.is_admin())
  with check (bucket_id = 'project-images' and public.is_admin());

-- After your first Google sign-in, make yourself the admin (replace the email):
--   update public.profiles
--   set role = 'admin'
--   where id = (select id from auth.users where email = 'you@example.com');
