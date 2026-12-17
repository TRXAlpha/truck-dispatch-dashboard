import type { Company, Driver, Location, Trip } from '../types';
import type { DbCompany, DbDriver, DbLatestLocation, DbTrip } from './supabaseTypes';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Return id if it is a UUID, otherwise mint a new one (PostgREST needs UUIDs). */
export function ensureUuid(id?: string): string {
  if (id && UUID_RE.test(id)) return id;
  return crypto.randomUUID();
}

export function mapCompany(row: DbCompany): Company {
  return {
    id: row.id,
    name: row.name,
    securityCode: row.security_code,
    createdAt: row.created_at,
  };
}

function locationFrom(
  lat: number | null | undefined,
  lng: number | null | undefined,
  label?: string | null,
  timestamp?: string | null,
  accuracy?: number | null,
): Location {
  return {
    latitude: lat ?? 0,
    longitude: lng ?? 0,
    address: label ?? undefined,
    accuracy: accuracy ?? undefined,
    timestamp: timestamp ?? undefined,
  };
}

export function mapDriver(row: DbDriver, ping?: DbLatestLocation | null): Driver {
  return {
    id: row.id,
    companyId: row.company_id,
    name: row.name,
    phone: row.phone,
    email: row.email ?? undefined,
    licenseNumber: row.license_number ?? '',
    licenseExpiry: row.license_expiry ?? '',
    status: row.status,
    currentTripId: row.current_trip_id ?? undefined,
    vehicleId: row.vehicle_label ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    currentLocation: ping
      ? locationFrom(
          ping.latitude,
          ping.longitude,
          `${ping.latitude.toFixed(4)}, ${ping.longitude.toFixed(4)}`,
          ping.recorded_at,
          ping.accuracy,
        )
      : undefined,
  };
}

export function mapTrip(row: DbTrip): Trip {
  return {
    id: row.id,
    companyId: row.company_id,
    driverId: row.driver_id,
    status: row.status,
    startLocation: locationFrom(row.start_lat, row.start_lng, row.start_label),
    endLocation: locationFrom(row.end_lat, row.end_lng, row.end_label),
    distanceKm: row.distance_km ?? 0,
    payoutType: row.payout_type,
    payoutPerKm: row.payout_per_km ?? undefined,
    contractAmount: row.contract_amount ?? undefined,
    estimatedDurationMinutes: row.estimated_duration_minutes ?? 0,
    scheduledStartTime: row.scheduled_start_time ?? new Date().toISOString(),
    scheduledEndTime: row.scheduled_end_time ?? new Date().toISOString(),
    actualStartTime: row.actual_start_time ?? undefined,
    actualEndTime: row.actual_end_time ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function tripToRow(trip: Trip): Partial<DbTrip> {
  return {
    id: ensureUuid(trip.id),
    company_id: trip.companyId,
    driver_id: trip.driverId,
    status: trip.status,
    start_label: trip.startLocation.address ?? null,
    end_label: trip.endLocation.address ?? null,
    start_lat: trip.startLocation.latitude,
    start_lng: trip.startLocation.longitude,
    end_lat: trip.endLocation.latitude,
    end_lng: trip.endLocation.longitude,
    distance_km: trip.distanceKm,
    payout_type: trip.payoutType,
    payout_per_km: trip.payoutPerKm ?? null,
    contract_amount: trip.contractAmount ?? null,
    estimated_duration_minutes: trip.estimatedDurationMinutes,
    scheduled_start_time: trip.scheduledStartTime,
    scheduled_end_time: trip.scheduledEndTime,
    actual_start_time: trip.actualStartTime ?? null,
    actual_end_time: trip.actualEndTime ?? null,
    notes: trip.notes ?? null,
    updated_at: new Date().toISOString(),
  };
}
