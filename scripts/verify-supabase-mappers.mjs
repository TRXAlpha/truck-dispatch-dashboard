/**
 * First-run check for Supabase row mappers (no live DB required).
 * Run: node scripts/verify-supabase-mappers.mjs
 */
import assert from 'node:assert/strict';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function ensureUuid(id) {
  if (id && UUID_RE.test(id)) return id;
  return crypto.randomUUID();
}

function mapCompany(row) {
  return {
    id: row.id,
    name: row.name,
    securityCode: row.security_code,
    createdAt: row.created_at,
  };
}

function mapTrip(row) {
  return {
    id: row.id,
    companyId: row.company_id,
    driverId: row.driver_id,
    status: row.status,
    startLocation: {
      latitude: row.start_lat ?? 0,
      longitude: row.start_lng ?? 0,
      address: row.start_label ?? undefined,
    },
    endLocation: {
      latitude: row.end_lat ?? 0,
      longitude: row.end_lng ?? 0,
      address: row.end_label ?? undefined,
    },
    distanceKm: row.distance_km ?? 0,
    payoutType: row.payout_type,
    scheduledStartTime: row.scheduled_start_time,
    scheduledEndTime: row.scheduled_end_time,
  };
}

const company = mapCompany({
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Apex Logistics',
  security_code: 'APEX-2024',
  created_at: '2024-01-15T08:00:00Z',
});
assert.equal(company.securityCode, 'APEX-2024');

const trip = mapTrip({
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  company_id: company.id,
  driver_id: '22222222-2222-2222-2222-222222222222',
  status: 'scheduled',
  start_label: 'Braila',
  end_label: 'Galati',
  start_lat: 45.26,
  start_lng: 27.98,
  end_lat: 45.44,
  end_lng: 28.0,
  distance_km: 55.4,
  payout_type: 'per_km',
  scheduled_start_time: '2026-12-16T10:00:00Z',
  scheduled_end_time: '2026-12-16T12:00:00Z',
});
assert.equal(trip.startLocation.address, 'Braila');
assert.equal(ensureUuid('trip-123').length, 36);
assert.match(ensureUuid('11111111-1111-1111-1111-111111111111'), UUID_RE);

console.log('verify-supabase-mappers: ok');
