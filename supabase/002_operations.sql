-- AdamsTech Plumbing Ltd: operations
-- Orders, dispatch, live tracking, support chat, quotes, invoices, payments, notifications.
-- Run once in Supabase (SQL Editor > New query > paste > Run), AFTER schema.sql.

-- 1. Profiles: email, phone, staff availability -----------------------------

alter table public.profiles add column email text;
alter table public.profiles add column phone text
  check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$');
alter table public.profiles add column availability text not null default 'off_duty'
  check (availability in ('available', 'busy', 'off_duty'));

update public.profiles p set email = u.email from auth.users u where u.id = p.id;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    new.email
  );
  return new;
end;
$$;

-- Users may edit their own profile (phone, availability) but never their role or email.
create policy "Users update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role or new.email is distinct from old.email then
      raise exception 'You cannot change your role or email.';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Admin: change someone's role. Cannot demote yourself or a staff member with open jobs.
create function public.set_user_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only the admin can change roles.';
  end if;
  if p_role not in ('client', 'staff', 'admin') then
    raise exception 'Unknown role.';
  end if;
  if p_user = auth.uid() then
    raise exception 'You cannot change your own role.';
  end if;
  if p_role <> 'staff' and exists (
    select 1 from public.jobs
    where assigned_to = p_user and status in ('assigned', 'on_the_way', 'working')
  ) then
    raise exception 'This person still has open jobs. Reassign them first.';
  end if;
  update public.profiles
  set role = p_role::public.user_role,
      availability = case when p_role = 'staff' then availability else 'off_duty' end
  where id = p_user;
  if not found then
    raise exception 'User not found.';
  end if;
end;
$$;

-- 2. Site settings, payment settings, AI knowledge ---------------------------

create table public.site_settings (
  id boolean primary key default true check (id),
  about text check (about is null or char_length(about) <= 3000),
  years_experience int check (years_experience is null or years_experience between 0 and 100),
  cac_number text check (cac_number is null or char_length(cac_number) <= 40),
  address text check (address is null or char_length(address) <= 300),
  email text check (email is null or char_length(email) <= 120),
  phone text check (phone is null or char_length(phone) <= 30),
  whatsapp text check (whatsapp is null or char_length(whatsapp) <= 20),
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (true);

alter table public.site_settings enable row level security;

create policy "Anyone can read site settings"
  on public.site_settings for select using (true);

create policy "Admins update site settings"
  on public.site_settings for update
  using (public.is_admin()) with check (public.is_admin());

-- Bank details are shown only to signed-in users who are paying an invoice.
create table public.payment_settings (
  id boolean primary key default true check (id),
  bank_name text check (bank_name is null or char_length(bank_name) <= 80),
  account_name text check (account_name is null or char_length(account_name) <= 120),
  account_number text check (account_number is null or char_length(account_number) <= 30),
  instructions text check (instructions is null or char_length(instructions) <= 500),
  updated_at timestamptz not null default now()
);

insert into public.payment_settings (id) values (true);

alter table public.payment_settings enable row level security;

create policy "Signed-in users read payment settings"
  on public.payment_settings for select to authenticated using (true);

create policy "Admins update payment settings"
  on public.payment_settings for update
  using (public.is_admin()) with check (public.is_admin());

-- What the AI assistant knows. Only the admin and the server read this table.
create table public.ai_knowledge (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);

alter table public.ai_knowledge enable row level security;

create policy "Admins manage AI knowledge"
  on public.ai_knowledge for all
  using (public.is_admin()) with check (public.is_admin());

-- 3. Jobs ---------------------------------------------------------------------

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  client_id uuid not null references public.profiles (id),
  category text not null check (category in ('maintenance', 'new_project', 'emergency')),
  service text not null check (char_length(service) between 2 and 80),
  description text not null check (char_length(description) between 10 and 2000),
  address text not null check (char_length(address) between 3 and 300),
  landmark text check (landmark is null or char_length(landmark) <= 200),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  country text check (country is null or char_length(country) <= 80),
  status text not null default 'received'
    check (status in ('received', 'assigned', 'on_the_way', 'working', 'done', 'cancelled')),
  assigned_to uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  assigned_at timestamptz,
  completed_at timestamptz
);

create index jobs_client_idx on public.jobs (client_id, created_at desc);
create index jobs_assigned_idx on public.jobs (assigned_to, status);
create index jobs_status_idx on public.jobs (status, created_at desc);

alter table public.jobs enable row level security;

create function public.can_access_job(p_job uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    public.is_admin()
    or exists (
      select 1 from public.jobs
      where id = p_job and (client_id = auth.uid() or assigned_to = auth.uid())
    )
  );
$$;

create policy "See your own jobs, assigned jobs, or all as admin"
  on public.jobs for select
  using (client_id = auth.uid() or assigned_to = auth.uid() or public.is_admin());

create policy "Clients place jobs"
  on public.jobs for insert to authenticated
  with check (client_id = auth.uid() and status = 'received' and assigned_to is null);

create policy "Admins edit jobs"
  on public.jobs for update
  using (public.is_admin()) with check (public.is_admin());

-- The browser may not choose its own timestamps or progress fields. Without this a customer could
-- back-date a request to slip past the hourly limit below.
create function public.force_job_defaults()
returns trigger
language plpgsql
as $$
begin
  new.created_at := now();
  new.updated_at := now();
  new.assigned_at := null;
  new.completed_at := null;
  return new;
end;
$$;

create trigger force_job_defaults
  before insert on public.jobs
  for each row execute function public.force_job_defaults();

-- Private notes from the admin to the assigned plumber. Kept in their own table so a customer,
-- who can read their own job row, can never read them.
create table public.job_private_notes (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  note text not null check (char_length(note) between 1 and 1000),
  updated_at timestamptz not null default now()
);

alter table public.job_private_notes enable row level security;

create policy "Admin and the assigned plumber read the note"
  on public.job_private_notes for select
  using (
    public.is_admin()
    or exists (select 1 from public.jobs j where j.id = job_id and j.assigned_to = auth.uid())
  );

create policy "Admin writes the note"
  on public.job_private_notes for all
  using (public.is_admin()) with check (public.is_admin());

-- Stop request spam: at most 5 requests per client per hour.
create function public.limit_job_creation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    select count(*) from public.jobs
    where client_id = new.client_id and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'You have sent several requests in the last hour. Please call us for anything urgent.';
  end if;
  return new;
end;
$$;

create trigger limit_job_creation
  before insert on public.jobs
  for each row execute function public.limit_job_creation();

-- Photos on a job. Files live in the private "job-photos" bucket under <job id>/.
create table public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  path text not null check (char_length(path) <= 200),
  kind text not null check (kind in ('request', 'before', 'after')),
  uploaded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create index job_photos_job_idx on public.job_photos (job_id);

alter table public.job_photos enable row level security;

create policy "See photos of jobs you can access"
  on public.job_photos for select using (public.can_access_job(job_id));

create policy "Add photos to your own jobs"
  on public.job_photos for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and split_part(path, '/', 1) = job_id::text
    and (
      (kind = 'request' and exists (
        select 1 from public.jobs j where j.id = job_id and j.client_id = auth.uid()
      ))
      or (kind in ('before', 'after') and (
        public.is_admin()
        or exists (
          select 1 from public.jobs j
          where j.id = job_id and j.assigned_to = auth.uid()
            and j.status in ('assigned', 'on_the_way', 'working', 'done')
        )
      ))
    )
  );

create function public.limit_job_photos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.job_photos where job_id = new.job_id) >= 12 then
    raise exception 'A job can have at most 12 photos.';
  end if;
  return new;
end;
$$;

create trigger limit_job_photos
  before insert on public.job_photos
  for each row execute function public.limit_job_photos();

-- History of status changes.
create table public.job_events (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  from_status text,
  to_status text not null,
  note text,
  created_at timestamptz not null default clock_timestamp()
);

create index job_events_job_idx on public.job_events (job_id, created_at);

alter table public.job_events enable row level security;

create policy "See history of jobs you can access"
  on public.job_events for select using (public.can_access_job(job_id));

-- The latest position of the assigned staff member, one row per job.
create table public.staff_locations (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  staff_id uuid not null references public.profiles (id),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  updated_at timestamptz not null default now()
);

alter table public.staff_locations enable row level security;

-- Privacy rule: a customer sees the staff location only while that staff member is
-- assigned to the customer's open job. Nobody else's staff can ever be seen.
create policy "Location visible only to the assigned job's people"
  on public.staff_locations for select
  using (
    staff_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.jobs j
      where j.id = staff_locations.job_id
        and j.client_id = auth.uid()
        and j.assigned_to = staff_locations.staff_id
        and j.status in ('assigned', 'on_the_way', 'working')
    )
  );

-- Who may move a job from one status to another. Mirrored in src/domain/jobs.ts.
create function public.can_transition(p_role text, p_from text, p_to text)
returns boolean
language sql
immutable
as $$
  select case p_role
    when 'staff' then (p_from, p_to) in (
      ('assigned', 'on_the_way'), ('on_the_way', 'working'), ('working', 'done')
    )
    when 'admin' then
      (p_to = 'cancelled' and p_from not in ('done', 'cancelled'))
      or (p_from, p_to) in (
        ('assigned', 'on_the_way'), ('assigned', 'working'), ('assigned', 'done'),
        ('on_the_way', 'working'), ('on_the_way', 'done'), ('working', 'done')
      )
    when 'client' then p_to = 'cancelled' and p_from in ('received', 'assigned')
    else false
  end;
$$;

-- Frees a staff member when their last open job closes.
create function public.release_staff(p_staff uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.jobs
    where assigned_to = p_staff and status in ('assigned', 'on_the_way', 'working')
  ) then
    update public.profiles set availability = 'available'
    where id = p_staff and availability = 'busy';
  end if;
end;
$$;

create function public.assign_job(p_job uuid, p_staff uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  j public.jobs;
  s public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Only the admin can assign jobs.';
  end if;

  select * into j from public.jobs where id = p_job for update;
  if not found then
    raise exception 'Job not found.';
  end if;
  if j.status in ('done', 'cancelled') then
    raise exception 'This job is closed.';
  end if;
  if j.assigned_to = p_staff then
    raise exception 'This job is already assigned to that person.';
  end if;

  select * into s from public.profiles where id = p_staff;
  if not found or s.role <> 'staff' then
    raise exception 'Pick a staff member.';
  end if;

  update public.jobs
  set assigned_to = p_staff,
      status = 'assigned',
      assigned_at = now(),
      updated_at = now()
  where id = p_job;

  delete from public.staff_locations where job_id = p_job;
  update public.profiles set availability = 'busy' where id = p_staff;
  if j.assigned_to is not null then
    perform public.release_staff(j.assigned_to);
  end if;

  insert into public.job_events (job_id, actor_id, from_status, to_status, note)
  values (p_job, auth.uid(), j.status, 'assigned', 'Assigned to ' || coalesce(s.full_name, s.email, 'staff'));
end;
$$;

create function public.set_job_status(p_job uuid, p_status text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  j public.jobs;
  actor text;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  select * into j from public.jobs where id = p_job for update;
  if not found then
    raise exception 'Job not found.';
  end if;

  if public.is_admin() then
    actor := 'admin';
  elsif j.assigned_to = auth.uid() then
    actor := 'staff';
  elsif j.client_id = auth.uid() then
    actor := 'client';
  else
    raise exception 'Job not found.';
  end if;

  if not public.can_transition(actor, j.status, p_status) then
    raise exception 'This change is not allowed.';
  end if;

  update public.jobs
  set status = p_status,
      updated_at = now(),
      completed_at = case when p_status = 'done' then now() else completed_at end
  where id = p_job;

  insert into public.job_events (job_id, actor_id, from_status, to_status, note)
  values (p_job, auth.uid(), j.status, p_status, left(p_note, 500));

  if p_status in ('done', 'cancelled') then
    delete from public.staff_locations where job_id = p_job;
    if j.assigned_to is not null then
      perform public.release_staff(j.assigned_to);
    end if;
  end if;
end;
$$;

create function public.update_location(p_job uuid, p_lat double precision, p_lng double precision)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  j public.jobs;
  prev_at timestamptz;
begin
  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Invalid location.';
  end if;

  select * into j from public.jobs where id = p_job;
  if not found
     or j.assigned_to is distinct from auth.uid()
     or j.status not in ('assigned', 'on_the_way', 'working') then
    raise exception 'You are not assigned to this job.';
  end if;

  -- Ignore updates that arrive faster than every 4 seconds.
  select updated_at into prev_at from public.staff_locations where job_id = p_job;
  if prev_at is not null and prev_at > now() - interval '4 seconds' then
    return;
  end if;

  insert into public.staff_locations (job_id, staff_id, lat, lng, updated_at)
  values (p_job, auth.uid(), p_lat, p_lng, now())
  on conflict (job_id) do update
    set staff_id = excluded.staff_id,
        lat = excluded.lat,
        lng = excluded.lng,
        updated_at = excluded.updated_at;
end;
$$;

-- The assigned staff member's name and phone, for the client who owns the job.
create function public.assigned_staff(p_job uuid)
returns table (full_name text, phone text, avatar_url text)
language sql
stable
security definer
set search_path = public
as $$
  select p.full_name, p.phone, p.avatar_url
  from public.jobs j
  join public.profiles p on p.id = j.assigned_to
  where j.id = p_job
    and j.status in ('assigned', 'on_the_way', 'working', 'done')
    and (j.client_id = auth.uid() or public.is_admin());
$$;

-- The client's name and phone, for the staff member assigned to the job.
create function public.job_client(p_job uuid)
returns table (full_name text, phone text)
language sql
stable
security definer
set search_path = public
as $$
  select p.full_name, p.phone
  from public.jobs j
  join public.profiles p on p.id = j.client_id
  where j.id = p_job
    and j.status in ('assigned', 'on_the_way', 'working', 'done')
    and (j.assigned_to = auth.uid() or public.is_admin());
$$;

-- 4. Support chat -------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  sender text not null check (sender in ('client', 'admin', 'ai')),
  sender_id uuid references public.profiles (id),
  body text not null check (char_length(body) between 1 and 2000),
  needs_admin boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);

create index messages_thread_idx on public.messages (client_id, created_at);

alter table public.messages enable row level security;

create policy "Read your own chat, or all as admin"
  on public.messages for select
  using (client_id = auth.uid() or public.is_admin());

-- AI replies are written by the server with the service role, never by a browser.
create policy "Clients write as themselves, admins write as admin"
  on public.messages for insert to authenticated
  with check (
    (sender = 'client' and client_id = auth.uid() and sender_id = auth.uid())
    or (sender = 'admin' and public.is_admin() and sender_id = auth.uid())
  );

-- One row per chat for the admin inbox.
create view public.message_threads
  with (security_invoker = true)
as
  select
    c.client_id,
    p.full_name,
    p.email,
    c.last_at,
    c.last_body,
    c.last_sender,
    (
      c.last_sender = 'client'
      or exists (
        select 1 from public.messages x
        where x.client_id = c.client_id
          and x.needs_admin
          and x.created_at > coalesce(
            (select max(y.created_at) from public.messages y
             where y.client_id = c.client_id and y.sender = 'admin'),
            'epoch'::timestamptz
          )
      )
    ) as needs_reply
  from (
    select distinct on (client_id)
      client_id, created_at as last_at, body as last_body, sender as last_sender
    from public.messages
    order by client_id, created_at desc
  ) c
  join public.profiles p on p.id = c.client_id;

grant select on public.message_threads to authenticated;

-- 5. Notifications --------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "Read your own notifications"
  on public.notifications for select using (user_id = auth.uid());

create policy "Mark your own notifications read"
  on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Delete your own notifications"
  on public.notifications for delete using (user_id = auth.uid());

-- Only the database itself creates notifications (from the triggers below).
create function public.notify(p_user uuid, p_title text, p_body text, p_href text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is not null then
    insert into public.notifications (user_id, title, body, href)
    values (p_user, left(p_title, 140), left(p_body, 300), p_href);
  end if;
end;
$$;

create function public.notify_admins(p_title text, p_body text, p_href text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  a uuid;
begin
  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, p_title, p_body, p_href);
  end loop;
end;
$$;

revoke all on function public.notify(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.notify_admins(text, text, text) from public, anon, authenticated;
revoke all on function public.release_staff(uuid) from public, anon, authenticated;

create function public.on_job_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_admins(
    case when new.category = 'emergency' then 'EMERGENCY request' else 'New request' end,
    new.service || ' at ' || left(new.address, 100),
    '/admin/jobs/' || new.id
  );
  return new;
end;
$$;

create trigger on_job_created
  after insert on public.jobs
  for each row execute function public.on_job_created();

create function public.on_job_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  label text;
begin
  if new.assigned_to is not null and new.assigned_to is distinct from old.assigned_to then
    perform public.notify(new.assigned_to, 'New job assigned',
      new.service || ' at ' || left(new.address, 100), '/staff/jobs/' || new.id);
    perform public.notify(new.client_id, 'A plumber is assigned to your job',
      'You can now follow their location.', '/orders/' || new.id);
  end if;

  if new.status is distinct from old.status then
    label := case new.status
      when 'on_the_way' then 'Your plumber is on the way'
      when 'working' then 'Work has started'
      when 'done' then 'Your job is done. Tell us how it went.'
      when 'cancelled' then 'Your request was cancelled'
      else null
    end;

    if label is not null and actor is distinct from new.client_id then
      perform public.notify(new.client_id, label, new.service, '/orders/' || new.id);
    end if;

    if actor is not null and not public.is_admin() then
      perform public.notify_admins(
        'Job ' || new.code || ': ' || replace(new.status, '_', ' '),
        new.service, '/admin/jobs/' || new.id);
    end if;

    if new.status = 'cancelled' and new.assigned_to is not null
       and actor is distinct from new.assigned_to then
      perform public.notify(new.assigned_to, 'A job was cancelled', new.service, '/staff');
    end if;
  end if;
  return new;
end;
$$;

create trigger on_job_updated
  after update of status, assigned_to on public.jobs
  for each row execute function public.on_job_updated();

create function public.on_message_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.sender = 'client' then
    perform public.notify_admins('New message', left(new.body, 100), '/admin/inbox/' || new.client_id);
  elsif new.sender = 'admin' then
    perform public.notify(new.client_id, 'Reply from Adams Tech Plumbing', left(new.body, 100), '/support');
  elsif new.sender = 'ai' and new.needs_admin then
    perform public.notify_admins('A chat needs a person', left(new.body, 100), '/admin/inbox/' || new.client_id);
  end if;
  return new;
end;
$$;

create function public.force_message_time()
returns trigger
language plpgsql
as $$
begin
  new.created_at := clock_timestamp();
  return new;
end;
$$;

create trigger force_message_time
  before insert on public.messages
  for each row execute function public.force_message_time();

create trigger on_message_created
  after insert on public.messages
  for each row execute function public.on_message_created();

-- 6. Quotes, invoices, payments ---------------------------------------------------

create sequence public.invoice_seq;

-- Validates a list of line items and returns their total in minor units (kobo, cents).
-- Each item: { "description": text, "qty": whole number, "unit_price_minor": whole number }.
create function public.items_total(p_items jsonb)
returns numeric
language plpgsql
immutable
as $$
declare
  item jsonb;
  total numeric := 0;
  qty numeric;
  price numeric;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Items must be a list.';
  end if;
  for item in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) <> 'object'
       or coalesce(jsonb_typeof(item -> 'description'), '') <> 'string'
       or char_length(trim(item ->> 'description')) = 0
       or char_length(item ->> 'description') > 200 then
      raise exception 'Each item needs a description of up to 200 characters.';
    end if;
    if coalesce(jsonb_typeof(item -> 'qty'), '') <> 'number'
       or coalesce(jsonb_typeof(item -> 'unit_price_minor'), '') <> 'number' then
      raise exception 'Each item needs a quantity and a unit price.';
    end if;
    qty := (item ->> 'qty')::numeric;
    price := (item ->> 'unit_price_minor')::numeric;
    if qty < 1 or qty > 9999 or qty <> trunc(qty)
       or price < 0 or price <> trunc(price) or price > 100000000000 then
      raise exception 'Quantity or price is out of range.';
    end if;
    total := total + qty * price;
  end loop;
  return total;
end;
$$;

create function public.check_items_total()
returns trigger
language plpgsql
as $$
begin
  if public.items_total(new.items) <> new.total_minor then
    raise exception 'The total does not match the items.';
  end if;
  return new;
end;
$$;

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 40),
  total_minor bigint not null check (total_minor > 0),
  note text check (note is null or char_length(note) <= 1000),
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined', 'superseded')),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index quotes_job_idx on public.quotes (job_id, created_at desc);

create trigger quotes_check_total
  before insert or update of items, total_minor on public.quotes
  for each row execute function public.check_items_total();

alter table public.quotes enable row level security;

create policy "Admin and the job's client read quotes"
  on public.quotes for select
  using (
    public.is_admin()
    or exists (select 1 from public.jobs j where j.id = quotes.job_id and j.client_id = auth.uid())
  );

create policy "Admins write quotes"
  on public.quotes for insert to authenticated
  with check (public.is_admin() and created_by = auth.uid());

create policy "Admins edit quotes"
  on public.quotes for update
  using (public.is_admin()) with check (public.is_admin());

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default (
    'INV-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('public.invoice_seq')::text, 4, '0')
  ),
  job_id uuid not null references public.jobs (id) on delete cascade,
  quote_id uuid unique references public.quotes (id),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 40),
  total_minor bigint not null check (total_minor > 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'pending_confirmation', 'paid', 'void')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index invoices_job_idx on public.invoices (job_id, created_at desc);

create trigger invoices_check_total
  before insert or update of items, total_minor on public.invoices
  for each row execute function public.check_items_total();

alter table public.invoices enable row level security;

create policy "Admin and the job's client read invoices"
  on public.invoices for select
  using (
    public.is_admin()
    or exists (select 1 from public.jobs j where j.id = invoices.job_id and j.client_id = auth.uid())
  );

create policy "Admins write invoices"
  on public.invoices for insert to authenticated
  with check (public.is_admin());

create policy "Admins edit invoices"
  on public.invoices for update
  using (public.is_admin()) with check (public.is_admin());

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  client_id uuid not null references public.profiles (id),
  method text not null check (method in ('bank_transfer', 'online')),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  reference text check (reference is null or char_length(reference) <= 100),
  proof_path text check (proof_path is null or char_length(proof_path) <= 200),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmed_by uuid references public.profiles (id)
);

create index payments_invoice_idx on public.payments (invoice_id);
create unique index payments_online_reference_idx on public.payments (reference) where method = 'online';

alter table public.payments enable row level security;

create policy "Read your own payments, or all as admin"
  on public.payments for select
  using (client_id = auth.uid() or public.is_admin());

-- Payments are created and settled only through the functions below.

-- Client accepts or declines a quote. Accepting creates the invoice.
create function public.respond_quote(p_quote uuid, p_accept boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  q public.quotes;
  j public.jobs;
  inv_id uuid;
begin
  select * into q from public.quotes where id = p_quote for update;
  if not found then
    raise exception 'Quote not found.';
  end if;
  select * into j from public.jobs where id = q.job_id;
  if auth.uid() is null or j.client_id is distinct from auth.uid() then
    raise exception 'Quote not found.';
  end if;
  if j.status = 'cancelled' then
    raise exception 'This request was cancelled.';
  end if;
  if q.status <> 'sent' then
    raise exception 'This quote has already been answered or replaced.';
  end if;

  update public.quotes
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now()
  where id = q.id;

  if p_accept then
    insert into public.invoices (job_id, quote_id, currency, items, total_minor)
    values (q.job_id, q.id, q.currency, q.items, q.total_minor)
    returning id into inv_id;
  end if;
  return inv_id;
end;
$$;

create function public.submit_bank_transfer(p_invoice uuid, p_reference text, p_proof_path text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.invoices;
  j public.jobs;
  pid uuid;
  ref text := nullif(trim(coalesce(p_reference, '')), '');
begin
  select * into inv from public.invoices where id = p_invoice for update;
  if not found then
    raise exception 'Invoice not found.';
  end if;
  select * into j from public.jobs where id = inv.job_id;
  if auth.uid() is null or j.client_id is distinct from auth.uid() then
    raise exception 'Invoice not found.';
  end if;
  if j.status = 'cancelled' then
    raise exception 'This request was cancelled.';
  end if;
  if inv.status <> 'unpaid' then
    raise exception 'This invoice cannot take a payment right now.';
  end if;
  if ref is null and p_proof_path is null then
    raise exception 'Add your transfer reference or upload your proof of payment.';
  end if;
  if p_proof_path is not null and split_part(p_proof_path, '/', 1) <> auth.uid()::text then
    raise exception 'Invalid proof file.';
  end if;

  insert into public.payments (invoice_id, client_id, method, amount_minor, currency, reference, proof_path)
  values (inv.id, auth.uid(), 'bank_transfer', inv.total_minor, inv.currency, left(ref, 100), p_proof_path)
  returning id into pid;

  update public.invoices set status = 'pending_confirmation' where id = inv.id;
  return pid;
end;
$$;

-- Admin confirms or rejects a bank transfer.
create function public.confirm_payment(p_payment uuid, p_confirm boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payments;
begin
  if not public.is_admin() then
    raise exception 'Only the admin can confirm payments.';
  end if;
  select * into pay from public.payments where id = p_payment for update;
  if not found then
    raise exception 'Payment not found.';
  end if;
  if pay.status <> 'pending' or pay.method <> 'bank_transfer' then
    raise exception 'This payment cannot be changed.';
  end if;

  if p_confirm and exists (select 1 from public.invoices where id = pay.invoice_id and status = 'paid') then
    raise exception 'This invoice is already paid. Reject this transfer, and refund it if the money arrived.';
  end if;

  update public.payments
  set status = case when p_confirm then 'confirmed' else 'rejected' end,
      confirmed_at = now(),
      confirmed_by = auth.uid(),
      note = left(p_note, 500)
  where id = pay.id;

  if p_confirm then
    update public.invoices set status = 'paid', paid_at = now() where id = pay.invoice_id;
  else
    update public.invoices set status = 'unpaid'
    where id = pay.invoice_id and status = 'pending_confirmation';
  end if;
end;
$$;

-- Called only by the server (service role) after Paystack confirms a payment.
create function public.settle_online_payment(p_reference text, p_amount_minor bigint, p_currency text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payments;
  inv public.invoices;
begin
  select * into pay from public.payments
  where reference = p_reference and method = 'online' for update;
  if not found then
    raise exception 'Unknown payment reference.';
  end if;
  if pay.status = 'confirmed' then
    return 'already_confirmed';
  end if;

  select * into inv from public.invoices where id = pay.invoice_id for update;
  if p_currency is distinct from inv.currency or p_amount_minor < inv.total_minor then
    raise exception 'The paid amount does not match the invoice.';
  end if;

  update public.payments set status = 'confirmed', confirmed_at = now() where id = pay.id;
  if inv.status = 'paid' then
    -- The money arrived, but the invoice was already settled another way. A person must decide on a refund.
    perform public.notify_admins(
      'Duplicate payment received: refund needed',
      'Reference ' || pay.reference,
      '/admin/payments'
    );
    return 'duplicate';
  end if;
  update public.invoices set status = 'paid', paid_at = coalesce(paid_at, now()) where id = inv.id;
  return 'confirmed';
end;
$$;

revoke all on function public.settle_online_payment(text, bigint, text) from public, anon, authenticated;
grant execute on function public.settle_online_payment(text, bigint, text) to service_role;

create function public.on_quote_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j public.jobs;
begin
  select * into j from public.jobs where id = new.job_id;
  if tg_op = 'INSERT' then
    perform public.notify(j.client_id, 'You have a new quote', j.service, '/orders/' || j.id);
  elsif new.status in ('accepted', 'declined') and new.status is distinct from old.status then
    perform public.notify_admins('Quote ' || new.status || ' for ' || j.code, j.service, '/admin/jobs/' || j.id);
  end if;
  return new;
end;
$$;

create trigger on_quote_changed
  after insert or update of status on public.quotes
  for each row execute function public.on_quote_changed();

create function public.on_payment_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  j public.jobs;
begin
  select jb.* into j
  from public.invoices i join public.jobs jb on jb.id = i.job_id
  where i.id = new.invoice_id;

  if tg_op = 'INSERT' and new.method = 'bank_transfer' then
    perform public.notify_admins('Bank transfer to confirm', 'Job ' || j.code, '/admin/payments');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'confirmed' then
      perform public.notify(new.client_id, 'Payment confirmed. Thank you.', 'Job ' || j.code, '/orders/' || j.id);
      if new.method = 'online' then
        perform public.notify_admins('Online payment received', 'Job ' || j.code, '/admin/jobs/' || j.id);
      end if;
    elsif new.status = 'rejected' then
      perform public.notify(new.client_id, 'We could not confirm your payment',
        coalesce(new.note, 'Please check your transfer and try again.'), '/orders/' || j.id);
    end if;
  end if;
  return new;
end;
$$;

create trigger on_payment_changed
  after insert or update of status on public.payments
  for each row execute function public.on_payment_changed();

-- 7. Reviews: only for your own finished job, one per job ---------------------------

alter table public.reviews add column job_id uuid unique references public.jobs (id);
alter table public.reviews add constraint reviews_comment_length
  check (char_length(comment) between 3 and 1000);
alter table public.reviews alter column author_name set default 'Customer';

drop policy "Signed-in users add their own review" on public.reviews;

create policy "Clients review their finished jobs"
  on public.reviews for insert to authenticated
  with check (
    user_id = auth.uid()
    and job_id is not null
    and exists (
      select 1 from public.jobs j
      where j.id = job_id and j.client_id = auth.uid() and j.status = 'done'
    )
  );

-- The shown name is always taken from the profile (first name and last initial).
create function public.set_review_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  person text;
  first_name text;
  last_name text;
begin
  select trim(coalesce(full_name, '')) into person from public.profiles where id = new.user_id;
  first_name := split_part(person, ' ', 1);
  last_name := case
    when position(' ' in person) > 0 then regexp_replace(person, '^.* ', '')
    else ''
  end;
  new.author_name := case
    when first_name = '' then 'Customer'
    when last_name = '' then first_name
    else first_name || ' ' || upper(left(last_name, 1)) || '.'
  end;
  return new;
end;
$$;

create trigger set_review_author
  before insert on public.reviews
  for each row execute function public.set_review_author();

create function public.on_review_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_admins('New review', new.rating || ' stars from ' || new.author_name, '/testimonials');
  return new;
end;
$$;

create trigger on_review_created
  after insert on public.reviews
  for each row execute function public.on_review_created();

-- 8. Private file storage ------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('job-photos', 'job-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'project-images';

create policy "Job people read job photos"
  on storage.objects for select
  using (
    bucket_id = 'job-photos'
    and public.can_access_job(((storage.foldername(name))[1])::uuid)
  );

create policy "Job people upload job photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'job-photos'
    and public.can_access_job(((storage.foldername(name))[1])::uuid)
  );

create policy "Clients upload their payment proof"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Clients and admins read payment proofs"
  on storage.objects for select
  using (
    bucket_id = 'payment-proofs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- 9. Live updates ------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.messages, public.notifications, public.jobs, public.staff_locations;
  end if;
end;
$$;
