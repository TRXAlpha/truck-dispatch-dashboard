import { supabase, isSupabaseConfigured, setCompanyCode } from './supabase';
import { mapCompany, mapDriver, mapTrip, tripToRow, ensureUuid } from './supabaseMappers';
import type { DbCompany, DbDriver, DbLatestLocation, DbTrip } from './supabaseTypes';
import type { Company, Driver, Trip } from '../types';

function client() {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured');
  }
  return supabase;
}

/** Look up a company by security code (dispatcher login). */
export async function findCompanyByCode(code: string): Promise<Company | null> {
  setCompanyCode(code);
  const { data, error } = await client()
    .from('companies')
    .select('id,name,security_code,created_at')
    .eq('security_code', code.toUpperCase())
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? mapCompany(data as DbCompany) : null;
}

/** Create a company. The new security code is what drivers type in the Android app. */
export async function insertCompany(name: string, code: string): Promise<Company> {
  const securityCode = code.trim().toUpperCase();
  setCompanyCode(securityCode);
  const { data, error } = await client()
    .from('companies')
    .insert({ name: name.trim(), security_code: securityCode })
    .select('id,name,security_code,created_at')
    .single();
  if (error) throw error;
  return mapCompany(data as DbCompany);
}

export async function findCompanyById(id: string): Promise<Company | null> {
  const { data, error } = await client()
    .from('companies')
    .select('id,name,security_code,created_at')
    .eq('id', id)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? mapCompany(data as DbCompany) : null;
}

/** Drivers for a company, with latest GPS ping merged when present. */
export async function fetchDrivers(companyId: string): Promise<Driver[]> {
  const db = client();
  const [{ data: drivers, error: dErr }, { data: pings, error: pErr }] = await Promise.all([
    db.from('drivers').select('*').eq('company_id', companyId).order('name'),
    db.from('latest_location_by_driver').select('*').eq('company_id', companyId),
  ]);
  if (dErr) throw dErr;
  if (pErr) throw pErr;

  const pingByDriver = new Map<string, DbLatestLocation>();
  for (const ping of (pings ?? []) as DbLatestLocation[]) {
    pingByDriver.set(ping.driver_id, ping);
  }

  // Place names are filled in later (useTrips) so the map never waits on them.
  return ((drivers ?? []) as DbDriver[]).map((row) => mapDriver(row, pingByDriver.get(row.id)));
}

export async function fetchTrips(companyId: string): Promise<Trip[]> {
  const { data, error } = await client()
    .from('trips')
    .select('*')
    .eq('company_id', companyId)
    .order('scheduled_start_time', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as DbTrip[]).map(mapTrip);
}

export async function insertTrip(trip: Trip): Promise<Trip> {
  const row = tripToRow({ ...trip, id: ensureUuid(trip.id) });
  const { data, error } = await client()
    .from('trips')
    .insert(row)
    .select('*')
    .single();
  if (error) throw error;
  return mapTrip(data as DbTrip);
}

export async function updateTripRow(trip: Trip): Promise<Trip> {
  const row = tripToRow(trip);
  const { id: _tripId, ...patch } = row;
  void _tripId;
  const { data, error } = await client()
    .from('trips')
    .update(patch)
    .eq('id', trip.id)
    .select('*')
    .single();
  if (error) throw error;
  return mapTrip(data as DbTrip);
}

export async function deleteTripRow(tripId: string): Promise<void> {
  const { error } = await client().from('trips').delete().eq('id', tripId);
  if (error) throw error;
}

/** Re-read latest pings only (Center Fleet / Refresh). */
export async function fetchLatestLocations(companyId: string): Promise<DbLatestLocation[]> {
  const { data, error } = await client()
    .from('latest_location_by_driver')
    .select('*')
    .eq('company_id', companyId);
  if (error) throw error;
  return (data ?? []) as DbLatestLocation[];
}

/** Register a driver so the Android app can sign in with this phone. */
export async function insertDriver(input: {
  companyId: string;
  name: string;
  phone: string;
  licenseNumber?: string;
}): Promise<Driver> {
  const { data, error } = await client()
    .from('drivers')
    .insert({
      company_id: input.companyId,
      name: input.name.trim(),
      phone: input.phone.trim(),
      license_number: input.licenseNumber?.trim() || null,
      status: 'available',
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapDriver(data as DbDriver);
}

/** Change a driver's name, phone or license. */
export async function updateDriverRow(
  driverId: string,
  input: { name: string; phone: string; licenseNumber?: string },
): Promise<Driver> {
  const { data, error } = await client()
    .from('drivers')
    .update({
      name: input.name.trim(),
      phone: input.phone.trim(),
      license_number: input.licenseNumber?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', driverId)
    .select('*')
    .single();
  if (error) throw error;
  return mapDriver(data as DbDriver);
}

/** Delete a driver. The database also deletes the driver's trips and pings. */
export async function deleteDriverRow(driverId: string): Promise<void> {
  const { error } = await client().from('drivers').delete().eq('id', driverId);
  if (error) throw error;
}

/** Keep driver.status / current_trip_id in sync when the dispatcher changes a trip. */
export async function updateDriverStatus(
  driverId: string,
  status: DbDriver['status'],
  currentTripId: string | null,
): Promise<void> {
  const { error } = await client()
    .from('drivers')
    .update({
      status,
      current_trip_id: currentTripId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', driverId);
  if (error) throw error;
}
