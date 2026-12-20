-- Hosted use: a request may only see the company whose security code it sends.
-- The phone and the dashboard send that code as the x-company-code header.
-- Creating a company stays open so a dispatcher can register a new fleet.

create or replace function public.request_company_code()
returns text
language sql
stable
as $$
  select upper(coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'x-company-code',
    ''
  ));
$$;

create or replace function public.request_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.companies
  where security_code = public.request_company_code()
  limit 1;
$$;

revoke all on function public.request_company_code() from public;
revoke all on function public.request_company_id() from public;
grant execute on function public.request_company_code() to anon, authenticated;
grant execute on function public.request_company_id() to anon, authenticated;

alter view public.latest_location_by_driver set (security_invoker = true);

drop policy if exists prototype_all on public.companies;
drop policy if exists prototype_all on public.drivers;
drop policy if exists prototype_all on public.trips;
drop policy if exists prototype_all on public.location_pings;

drop policy if exists company_select on public.companies;
drop policy if exists company_insert on public.companies;
create policy company_select on public.companies
  for select to anon, authenticated
  using (security_code = public.request_company_code());
create policy company_insert on public.companies
  for insert to anon, authenticated
  with check (char_length(trim(name)) > 0 and char_length(trim(security_code)) >= 6);

drop policy if exists driver_company on public.drivers;
create policy driver_company on public.drivers
  for all to anon, authenticated
  using (company_id = public.request_company_id())
  with check (company_id = public.request_company_id());

drop policy if exists trip_company on public.trips;
create policy trip_company on public.trips
  for all to anon, authenticated
  using (company_id = public.request_company_id())
  with check (company_id = public.request_company_id());

drop policy if exists ping_company on public.location_pings;
create policy ping_company on public.location_pings
  for all to anon, authenticated
  using (company_id = public.request_company_id())
  with check (company_id = public.request_company_id());
