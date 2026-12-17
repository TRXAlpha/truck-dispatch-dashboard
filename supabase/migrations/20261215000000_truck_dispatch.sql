-- Truck Dispatch prototype schema. Local use only.
-- RLS policies below allow anon access for the prototype. Do not expose
-- this database to the public internet without real login checks.

create extension if not exists pgcrypto;

-- Local Postgres (no Supabase Docker) may lack these roles; Supabase already has them.
do $$
begin
  if not exists (select from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  security_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  license_number text,
  license_expiry date,
  status text not null default 'available'
    check (status in ('available','on_trip','offline','break')),
  current_trip_id uuid,
  vehicle_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, phone)
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  status text not null default 'scheduled'
    check (status in ('scheduled','in_progress','completed','cancelled')),
  start_label text,
  end_label text,
  start_lat double precision,
  start_lng double precision,
  end_lat double precision,
  end_lng double precision,
  distance_km double precision not null default 0,
  payout_type text not null default 'per_km'
    check (payout_type in ('per_km','contract')),
  payout_per_km double precision,
  contract_amount double precision,
  estimated_duration_minutes int,
  scheduled_start_time timestamptz,
  scheduled_end_time timestamptz,
  actual_start_time timestamptz,
  actual_end_time timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.location_pings (
  id bigserial primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  trip_id uuid references public.trips(id) on delete set null,
  latitude double precision not null,
  longitude double precision not null,
  accuracy double precision,
  speed double precision,
  bearing double precision,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists location_pings_driver_time_idx
  on public.location_pings (driver_id, recorded_at desc);
create index if not exists location_pings_trip_time_idx
  on public.location_pings (trip_id, recorded_at desc);
create index if not exists trips_driver_idx on public.trips (driver_id);

create or replace view public.latest_location_by_driver as
select distinct on (driver_id)
  driver_id, company_id, trip_id, latitude, longitude, accuracy, recorded_at
from public.location_pings
order by driver_id, recorded_at desc;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.companies, public.drivers, public.trips, public.location_pings to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant select on public.latest_location_by_driver to anon, authenticated;

do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    grant select on public.latest_location_by_driver to service_role;
  end if;
end $$;

alter table public.companies enable row level security;
alter table public.drivers enable row level security;
alter table public.trips enable row level security;
alter table public.location_pings enable row level security;

-- PROTOTYPE ONLY: anon can read/write. Harden before any real use.
do $$
declare t text;
begin
  foreach t in array array['companies','drivers','trips','location_pings']
  loop
    execute format('drop policy if exists prototype_all on public.%I', t);
    execute format(
      'create policy prototype_all on public.%I for all to anon using (true) with check (true)', t);
  end loop;
end $$;

-- Seed demo company + driver (phone from CLAUDE.md demo login).
insert into public.companies (id, name, security_code)
values ('11111111-1111-1111-1111-111111111111', 'Apex Logistics', 'APEX-2024')
on conflict (security_code) do nothing;

insert into public.drivers (id, company_id, name, phone, license_number, status)
values ('22222222-2222-2222-2222-222222222222',
        '11111111-1111-1111-1111-111111111111',
        'James Mitchell', '0729718100', 'CDL-12345678', 'available')
on conflict (company_id, phone) do nothing;

insert into public.trips (company_id, driver_id, status, start_label, end_label,
  start_lat, start_lng, end_lat, end_lng, distance_km, payout_type, payout_per_km,
  scheduled_start_time, scheduled_end_time, notes)
values
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
   'scheduled', 'Braila, Romania', 'Galati, Romania',
   45.2692, 27.9800, 45.4440, 28.0084, 55.4, 'per_km', 2.50,
   now() + interval '1 hour', now() + interval '2 hours', 'Demo scheduled trip'),
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
   'in_progress', 'Braila, Romania', 'Tulcea, Romania',
   45.2692, 27.9800, 45.1792, 28.8000, 85.0, 'per_km', 2.50,
   now() - interval '1 hour', now() + interval '1 hour', 'Demo trip in progress');

-- Seed a couple of GPS pings so the web map has a live position for James.
insert into public.location_pings (
  company_id, driver_id, trip_id, latitude, longitude, accuracy, speed, bearing, recorded_at
)
select
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  t.id,
  45.3200, 28.2000, 12, 62, 45, now() - interval '2 minutes'
from public.trips t
where t.driver_id = '22222222-2222-2222-2222-222222222222'
  and t.status = 'in_progress'
limit 1;
