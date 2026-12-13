-- Visitor statistics. Run this once in the Supabase SQL editor, after schema.sql and 002_operations.sql.
--
-- What is stored for each page view: a random id kept in the visitor's browser, the page, where they
-- came from (website name only), country and city from the hosting network's approximate location,
-- device type and browser name. No IP address, no cookie, no name. Rows older than 180 days are removed.
-- Nobody can read this table directly. The admin reads it through visitor_stats(), and the website's
-- server writes to it with the service key.

create table if not exists public.site_visits (
  id bigint generated always as identity primary key,
  visitor_id text not null check (visitor_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  user_id uuid references auth.users (id) on delete set null,
  path text not null check (char_length(path) between 1 and 200),
  referrer_host text check (char_length(referrer_host) <= 120),
  country text check (country ~ '^[A-Z]{2}$'),
  city text check (char_length(city) <= 80),
  device text not null default 'desktop' check (device in ('mobile', 'tablet', 'desktop')),
  browser text check (char_length(browser) <= 30),
  created_at timestamptz not null default now()
);

create index if not exists site_visits_created_idx on public.site_visits (created_at desc);
create index if not exists site_visits_visitor_idx on public.site_visits (visitor_id, created_at desc);

alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;

-- One call that returns everything the admin's Visitors page shows. Days are counted in Lagos time.
create or replace function public.visitor_stats(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  days integer := least(greatest(coalesce(p_days, 30), 1), 180);
  tz constant text := 'Africa/Lagos';
  today date := (now() at time zone tz)::date;
  today_start timestamptz := (today::timestamp at time zone tz);
  yesterday_start timestamptz := ((today - 1)::timestamp at time zone tz);
  since timestamptz := ((today - (days - 1))::timestamp at time zone tz);
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only an admin can read visitor statistics.' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'days', days,
    'live', (
      select count(distinct visitor_id) from public.site_visits
      where created_at > now() - interval '5 minutes'
    ),
    'today', (
      select jsonb_build_object('visits', count(*), 'visitors', count(distinct visitor_id))
      from public.site_visits where created_at >= today_start
    ),
    'yesterday', (
      select jsonb_build_object('visits', count(*), 'visitors', count(distinct visitor_id))
      from public.site_visits where created_at >= yesterday_start and created_at < today_start
    ),
    'period', (
      select jsonb_build_object(
        'visits', count(*),
        'visitors', count(distinct visitor_id),
        'signed_in', count(distinct visitor_id) filter (where user_id is not null)
      )
      from public.site_visits where created_at >= since
    ),
    'daily', (
      select coalesce(jsonb_agg(
        jsonb_build_object('day', d.day, 'visits', coalesce(v.visits, 0), 'visitors', coalesce(v.visitors, 0))
        order by d.day
      ), '[]'::jsonb)
      from (select (today - (days - 1) + g)::date as day from generate_series(0, days - 1) as g) d
      left join (
        select (created_at at time zone tz)::date as day,
               count(*) as visits,
               count(distinct visitor_id) as visitors
        from public.site_visits where created_at >= since
        group by 1
      ) v on v.day = d.day
    ),
    'top_pages', (
      select coalesce(jsonb_agg(t order by t.visits desc), '[]'::jsonb) from (
        select path, count(*) as visits, count(distinct visitor_id) as visitors
        from public.site_visits where created_at >= since
        group by path order by count(*) desc limit 10
      ) t
    ),
    'referrers', (
      select coalesce(jsonb_agg(t order by t.visits desc), '[]'::jsonb) from (
        select referrer_host as host, count(*) as visits
        from public.site_visits where created_at >= since and referrer_host is not null
        group by referrer_host order by count(*) desc limit 8
      ) t
    ),
    'countries', (
      select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) from (
        select country, count(distinct visitor_id) as visitors
        from public.site_visits where created_at >= since and country is not null
        group by country order by count(distinct visitor_id) desc limit 8
      ) t
    ),
    'cities', (
      select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) from (
        select city, country, count(distinct visitor_id) as visitors
        from public.site_visits where created_at >= since and city is not null
        group by city, country order by count(distinct visitor_id) desc limit 8
      ) t
    ),
    'devices', (
      select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) from (
        select device, count(distinct visitor_id) as visitors
        from public.site_visits where created_at >= since
        group by device order by count(distinct visitor_id) desc
      ) t
    ),
    'browsers', (
      select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) from (
        select browser, count(distinct visitor_id) as visitors
        from public.site_visits where created_at >= since and browser is not null
        group by browser order by count(distinct visitor_id) desc limit 5
      ) t
    ),
    'recent', (
      select coalesce(jsonb_agg(t order by t.at desc), '[]'::jsonb) from (
        select created_at as at, path, country, city, device, browser,
               (user_id is not null) as signed_in, left(visitor_id, 6) as visitor
        from public.site_visits order by created_at desc limit 30
      ) t
    )
  );
end;
$$;

revoke all on function public.visitor_stats(integer) from public, anon;
grant execute on function public.visitor_stats(integer) to authenticated;

-- Removes rows older than 180 days. The website calls this now and then.
create or replace function public.prune_site_visits()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.site_visits where created_at < now() - interval '180 days';
$$;

revoke all on function public.prune_site_visits() from public, anon, authenticated;
grant execute on function public.prune_site_visits() to service_role;
