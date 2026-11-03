-- Dedicated Pantau Jombang project. No anonymous direct table or RPC access.
create table public.cctv_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('admin','superadmin')),
  active boolean not null default true,
  is_owner boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.cctv_sessions (
  visitor_id uuid primary key,
  visit_id uuid not null,
  started_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  path text not null check (path in ('/','/pantau')),
  camera_id integer,
  status text check (status in ('connecting','connected','unavailable','paused')),
  geo_allowed boolean not null default false,
  geo_revision integer not null default 0
);
create index cctv_sessions_last_seen on public.cctv_sessions(last_seen desc);
create table public.cctv_events (
  id uuid primary key,
  visitor_id uuid not null,
  kind text not null check (kind in ('page_view','camera_open','camera_status')),
  path text not null check (path in ('/','/pantau')),
  camera_id integer,
  status text check (status in ('connecting','connected','unavailable','paused')),
  created_at timestamptz not null default now()
);
create index cctv_events_created on public.cctv_events(created_at);
create table public.cctv_daily (
  day date primary key,
  visitors bigint not null default 0,
  visits bigint not null default 0,
  pageviews bigint not null default 0
);
create table public.cctv_daily_visitors (
  day date not null,
  visitor_id uuid not null,
  primary key (day,visitor_id)
);
create table public.cctv_totals (
  singleton boolean primary key default true check (singleton),
  visits bigint not null default 0,
  started_at timestamptz
);
insert into public.cctv_totals(singleton) values (true);
create table public.cctv_camera_daily (
  day date not null,
  camera_id integer not null,
  opens bigint not null default 0,
  connections bigint not null default 0,
  failures bigint not null default 0,
  primary key (day,camera_id)
);
create table public.cctv_camera_health (
  camera_id integer primary key,
  status text not null check (status in ('connected','unavailable')),
  observed_at timestamptz not null default now()
);
create table public.cctv_locations (
  visitor_id uuid primary key references public.cctv_sessions(visitor_id) on delete cascade,
  lat numeric(5,2) not null check (lat between -90 and 90),
  lng numeric(6,2) not null check (lng between -180 and 180),
  accuracy_m double precision not null check (accuracy_m >= 800 and accuracy_m <= 20000000),
  captured_at timestamptz not null default now()
);
create index cctv_locations_captured on public.cctv_locations(captured_at);
create table public.cctv_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  target_email text not null,
  action text not null,
  created_at timestamptz not null default now()
);
create index cctv_audit_created on public.cctv_audit_log(created_at desc);
create table public.cctv_rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  requests integer not null default 1
);
create index cctv_rate_limits_window on public.cctv_rate_limits(window_start);

-- Defense in depth: data access is server-only; the client can read its own access row.
do $$
declare t text;
begin
  foreach t in array array['cctv_admins','cctv_sessions','cctv_events','cctv_daily','cctv_daily_visitors',
    'cctv_totals','cctv_camera_daily','cctv_camera_health','cctv_locations','cctv_audit_log','cctv_rate_limits'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $$;
grant select on public.cctv_admins to authenticated;
create policy cctv_own_access on public.cctv_admins for select to authenticated
  using (user_id = (select auth.uid()));
grant usage, select on sequence public.cctv_audit_log_id_seq to service_role;

create function public.cctv_rate_limit(p_key text, p_limit integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  insert into public.cctv_rate_limits as r(key) values(p_key)
  on conflict(key) do update set
    requests = case when r.window_start < now() - interval '1 minute' then 1 else r.requests+1 end,
    window_start = case when r.window_start < now() - interval '1 minute' then now() else r.window_start end
  returning requests into n;
  return n <= least(greatest(p_limit,1),1000);
end $$;

create function public.cctv_record_event(p_visitor uuid,p_id uuid,p_kind text,p_path text,p_camera integer default null,p_status text default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  s public.cctv_sessions%rowtype;
  d date := (now() at time zone 'Asia/Jakarta')::date;
  fresh_visit boolean;
  added integer;
begin
  if p_kind not in ('page_view','heartbeat','camera_open','camera_status') or p_path not in ('/','/pantau') then
    raise exception 'Invalid analytics event';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_visitor::text,0));
  if not public.cctv_rate_limit('visitor:'||p_visitor::text,120) then return null; end if;
  if p_kind <> 'heartbeat' then
    insert into public.cctv_events(id,visitor_id,kind,path,camera_id,status)
      values(p_id,p_visitor,p_kind,p_path,p_camera,p_status) on conflict(id) do nothing;
    get diagnostics added = row_count;
    if added = 0 then return (select visit_id from public.cctv_sessions where visitor_id=p_visitor); end if;
  end if;
  select * into s from public.cctv_sessions where visitor_id=p_visitor for update;
  fresh_visit := not found or s.last_seen < now()-interval '30 minutes';
  insert into public.cctv_daily(day) values(d) on conflict do nothing;
  insert into public.cctv_daily_visitors(day,visitor_id) values(d,p_visitor) on conflict do nothing;
  get diagnostics added = row_count;
  if added=1 then update public.cctv_daily set visitors=visitors+1 where day=d; end if;
  if fresh_visit then
    update public.cctv_daily set visits=visits+1 where day=d;
    update public.cctv_totals set visits=visits+1,started_at=coalesce(started_at,now()) where singleton;
  end if;
  if p_kind='page_view' then update public.cctv_daily set pageviews=pageviews+1 where day=d; end if;
  insert into public.cctv_sessions(visitor_id,visit_id,path,camera_id,status)
  values(p_visitor,gen_random_uuid(),p_path,p_camera,p_status)
  on conflict(visitor_id) do update set
    visit_id=case when fresh_visit then excluded.visit_id else s.visit_id end,
    started_at=case when fresh_visit then now() else s.started_at end,
    last_seen=now(),path=p_path,
    camera_id=case when p_path='/' or p_kind='page_view' then null else p_camera end,
    status=case when p_path='/' or p_kind='page_view' then null else p_status end;
  if p_camera is not null and p_kind in ('camera_open','camera_status') then
    insert into public.cctv_camera_daily(day,camera_id,opens,connections,failures)
    values(d,p_camera,(p_kind='camera_open')::int,(p_kind='camera_status' and p_status='connected')::int,
      (p_kind='camera_status' and p_status='unavailable')::int)
    on conflict(day,camera_id) do update set
      opens=public.cctv_camera_daily.opens+excluded.opens,
      connections=public.cctv_camera_daily.connections+excluded.connections,
      failures=public.cctv_camera_daily.failures+excluded.failures;
    if p_status in ('connected','unavailable') then
      insert into public.cctv_camera_health(camera_id,status) values(p_camera,p_status)
      on conflict(camera_id) do update set status=excluded.status,observed_at=now();
    end if;
  end if;
  return (select visit_id from public.cctv_sessions where visitor_id=p_visitor);
end $$;

create function public.cctv_public_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'online',(select count(*) from public.cctv_sessions where last_seen>now()-interval '90 seconds'),
    'today',coalesce((select visitors from public.cctv_daily where day=(now() at time zone 'Asia/Jakarta')::date),0),
    'visits',t.visits,'updatedAt',now(),'startedAt',t.started_at)
  from public.cctv_totals t where singleton;
$$;

create function public.cctv_admin_summary(p_days integer default 7) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'stats',public.cctv_public_stats(),
    'daily',coalesce((select jsonb_agg(jsonb_build_object('day',series.day::date,'visitors',coalesce(d.visitors,0),
      'visits',coalesce(d.visits,0),'pageviews',coalesce(d.pageviews,0)) order by series.day)
      from generate_series((now() at time zone 'Asia/Jakarta')::date-(case when p_days=30 then 29 else 6 end),
        (now() at time zone 'Asia/Jakarta')::date,interval '1 day') series(day)
      left join public.cctv_daily d on d.day=series.day::date),'[]'::jsonb),
    'activity',coalesce((select jsonb_agg(jsonb_build_object('visitor',right(visitor_id::text,8),'path',path,
      'cameraId',camera_id,'status',status,'lastSeen',last_seen) order by last_seen desc)
      from (select * from public.cctv_sessions where last_seen>now()-interval '90 seconds' order by last_seen desc limit 50) s),'[]'::jsonb),
    'cameras',coalesce((select jsonb_agg(jsonb_build_object('cameraId',c.camera_id,'opens',c.opens,
      'connections',c.connections,'failures',c.failures,'status',h.status,'observedAt',h.observed_at) order by c.opens desc)
      from (select camera_id,sum(opens) opens,sum(connections) connections,sum(failures) failures
        from public.cctv_camera_daily where day >= (now() at time zone 'Asia/Jakarta')::date-(case when p_days=30 then 29 else 6 end)
        group by camera_id) c left join public.cctv_camera_health h using(camera_id)),'[]'::jsonb)
  );
$$;

create function public.cctv_geo_consent(p_visitor uuid) returns integer
language plpgsql security invoker set search_path = '' as $$
declare revision integer;
begin
  update public.cctv_sessions set geo_allowed=true,geo_revision=geo_revision+1 where visitor_id=p_visitor
  returning geo_revision into revision;
  if revision is null then raise exception 'Visitor session not found'; end if;
  return revision;
end $$;
create function public.cctv_store_location(p_visitor uuid,p_revision integer,p_lat numeric,p_lng numeric,p_accuracy double precision)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.cctv_sessions where visitor_id=p_visitor and geo_allowed and geo_revision=p_revision for update;
  if not found then return false; end if;
  insert into public.cctv_locations(visitor_id,lat,lng,accuracy_m)
    values(p_visitor,round(p_lat,2),round(p_lng,2),greatest(p_accuracy,800))
    on conflict(visitor_id) do update set lat=excluded.lat,lng=excluded.lng,accuracy_m=excluded.accuracy_m,captured_at=now();
  return true;
end $$;
create function public.cctv_revoke_location(p_visitor uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.cctv_sessions set geo_allowed=false,geo_revision=geo_revision+1 where visitor_id=p_visitor;
  delete from public.cctv_locations where visitor_id=p_visitor;
end $$;
create function public.cctv_location_list() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('visitor',right(l.visitor_id::text,8),'lat',l.lat,'lng',l.lng,
    'accuracy',l.accuracy_m,'capturedAt',l.captured_at,'online',s.last_seen>now()-interval '90 seconds') order by l.captured_at desc),'[]'::jsonb)
  from (select * from public.cctv_locations where captured_at>now()-interval '24 hours' order by captured_at desc limit 1000) l
  join public.cctv_sessions s using(visitor_id) where s.geo_allowed;
$$;

create function public.cctv_update_access(p_actor uuid,p_target uuid,p_email text,p_active boolean,p_role text default 'admin')
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('cctv_admin_access',0));
  if not exists(select 1 from public.cctv_admins where user_id=p_actor and active and role='superadmin') then
    raise exception 'Superadmin required';
  end if;
  if p_target=p_actor or exists(select 1 from public.cctv_admins where user_id=p_target and is_owner) then
    raise exception 'Owner and current account cannot be changed';
  end if;
  if p_role not in ('admin','superadmin') then raise exception 'Invalid role'; end if;
  insert into public.cctv_admins(user_id,email,role,active) values(p_target,lower(p_email),p_role,p_active)
    on conflict(user_id) do update set role=excluded.role,active=excluded.active;
  insert into public.cctv_audit_log(actor_id,target_email,action)
    values(p_actor,lower(p_email),case when p_active then 'Aktif: '||p_role else 'Akses dinonaktifkan' end);
end $$;

-- Messages only invalidate the dashboard. Never broadcast rows or coordinates.
create function public.cctv_notify() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  perform realtime.send('{"changed":true}'::jsonb,'changed','cctv:admin',true);
  return null;
exception when others then
  raise warning 'CCTV realtime notification unavailable';
  return null;
end $$;
create trigger cctv_sessions_changed after insert or update or delete on public.cctv_sessions
  for each statement execute function public.cctv_notify();
create trigger cctv_locations_changed after insert or update or delete on public.cctv_locations
  for each statement execute function public.cctv_notify();
create trigger cctv_access_changed after insert or update or delete on public.cctv_admins
  for each statement execute function public.cctv_notify();
create policy cctv_admin_notifications on realtime.messages for select to authenticated using (
  realtime.topic()='cctv:admin' and exists(select 1 from public.cctv_admins where user_id=(select auth.uid()) and active)
);

create function public.cctv_cleanup() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.cctv_locations where captured_at<now()-interval '24 hours';
  delete from public.cctv_sessions where last_seen<now()-interval '30 days';
  delete from public.cctv_events where created_at<now()-interval '30 days';
  delete from public.cctv_daily_visitors where day<(now() at time zone 'Asia/Jakarta')::date-30;
  delete from public.cctv_camera_daily where day<(now() at time zone 'Asia/Jakarta')::date-interval '12 months';
  delete from public.cctv_daily where day<(now() at time zone 'Asia/Jakarta')::date-interval '12 months';
  delete from public.cctv_audit_log where created_at<now()-interval '12 months';
  delete from public.cctv_rate_limits where window_start<now()-interval '2 hours';
end $$;

-- Explicit execution allowlist; none of these functions can be called by a public browser.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'cctv_%' loop
    execute format('revoke all on function %s from public, anon, authenticated',f.signature);
    execute format('grant execute on function %s to service_role',f.signature);
  end loop;
end $$;

create extension if not exists pg_cron;
select cron.schedule('cctv-retention','*/15 * * * *','select public.cctv_cleanup()');
