-- 004: Home page content managed from the admin dashboard.
-- Run this once in the Supabase SQL editor, after schema.sql, 002_operations.sql and 003_visitors.sql.
--
--   1. Photo slots for the Home page (hero, about, banner, services ...)
--   2. Our Rates (no prices are pre-filled: you enter your own)
--   3. Several photos and a category for each project
--   4. Review approval: a new review stays hidden until the admin approves it

-- 1. Photo slots -------------------------------------------------------------

create table public.site_images (
  slot text primary key check (slot ~ '^[a-z0-9-]{1,40}$'),
  url text not null check (char_length(url) between 1 and 600),
  alt text check (alt is null or char_length(alt) <= 160),
  updated_at timestamptz not null default now()
);

alter table public.site_images enable row level security;

create policy "Anyone can read site images"
  on public.site_images for select using (true);

create policy "Admins manage site images"
  on public.site_images for all
  using (public.is_admin()) with check (public.is_admin());

-- 2. Rates -------------------------------------------------------------------

create table public.service_rates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 80),
  description text check (description is null or char_length(description) <= 300),
  price_from bigint not null check (price_from >= 0),   -- naira, in kobo
  price_to bigint check (price_to is null or price_to >= price_from),
  unit text check (unit is null or char_length(unit) <= 40),
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.service_rates enable row level security;

create policy "Anyone can read active rates"
  on public.service_rates for select
  using (active or public.is_admin());

create policy "Admins manage rates"
  on public.service_rates for all
  using (public.is_admin()) with check (public.is_admin());

-- 3. Project photos and categories ---------------------------------------------

alter table public.projects add column category text
  check (category is null or char_length(category) <= 40);
alter table public.projects add column completed_on date;

create table public.project_photos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null check (char_length(url) between 1 and 600),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index project_photos_project_idx on public.project_photos (project_id, sort_order);

alter table public.project_photos enable row level security;

create policy "Anyone can read project photos"
  on public.project_photos for select using (true);

create policy "Admins manage project photos"
  on public.project_photos for all
  using (public.is_admin()) with check (public.is_admin());

-- 4. Review approval ------------------------------------------------------------
-- Reviews already in the table stay visible (approved). New ones start as pending.

alter table public.reviews add column status text not null default 'approved'
  check (status in ('pending', 'approved', 'rejected'));
alter table public.reviews alter column status set default 'pending';
alter table public.reviews add column decided_at timestamptz;

drop policy "Anyone can read reviews" on public.reviews;

-- The public sees approved reviews. A customer also sees their own, whatever its status.
create policy "Read approved reviews and your own"
  on public.reviews for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());

drop policy "Clients review their finished jobs" on public.reviews;

create policy "Clients review their finished jobs"
  on public.reviews for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and job_id is not null
    and exists (
      select 1 from public.jobs j
      where j.id = job_id and j.client_id = auth.uid() and j.status = 'done'
    )
  );

create policy "Admins decide on reviews"
  on public.reviews for update
  using (public.is_admin()) with check (public.is_admin());

-- Reviews are still never edited or deleted. The one allowed change is the admin's
-- decision: only `status` (and the time of the decision) may differ.
create or replace function public.block_review_changes()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and public.is_admin()
     and new.id = old.id
     and new.user_id = old.user_id
     and new.job_id is not distinct from old.job_id
     and new.author_name = old.author_name
     and new.rating = old.rating
     and new.comment = old.comment
     and new.created_at = old.created_at then
    new.decided_at := now();
    return new;
  end if;
  raise exception 'Reviews cannot be edited or deleted.';
end;
$$;

-- Only approved reviews count toward the average shown on the site.
create or replace view public.review_stats
  with (security_invoker = true)
as
  select
    count(*)::int as total,
    coalesce(round(avg(rating)::numeric, 2), 0)::float8 as average
  from public.reviews
  where status = 'approved';

-- Tell the admin there is a review to look at.
create or replace function public.on_review_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_admins('Review to approve', new.rating || ' stars from ' || new.author_name, '/admin/reviews');
  return new;
end;
$$;

-- 5. Social links for the footer ------------------------------------------------
alter table public.site_settings
  add column facebook_url text check (facebook_url is null or char_length(facebook_url) <= 200),
  add column instagram_url text check (instagram_url is null or char_length(instagram_url) <= 200),
  add column x_url text check (x_url is null or char_length(x_url) <= 200),
  add column tiktok_url text check (tiktok_url is null or char_length(tiktok_url) <= 200);
