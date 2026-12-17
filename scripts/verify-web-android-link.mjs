/**
 * End-to-end check of the web <-> Android shared database contract.
 * Simulates: dispatcher creates a trip, driver phone starts it and uploads a ping,
 * dispatcher reads the new status + location.
 *
 * Requires local API on :54321 (PostgREST + /rest/v1 proxy, or the mock server).
 * Run: node scripts/verify-web-android-link.mjs
 */
const URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const KEY =
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InRydWNrLWRpc3BhdGNoLWxvY2FsIn0.qwmLz-7QZkoOLqYtLk3aEW67RlWzNBVgBj5OTkuugD8';

const headers = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  'Content-Type': 'application/json',
};

async function rest(path, opts = {}) {
  const res = await fetch(`${URL}/rest/v1/${path}`, {
    ...opts,
    headers: { ...headers, ...(opts.headers || {}) },
  });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    throw new Error(`${opts.method || 'GET'} ${path} -> ${res.status} ${text}`);
  }
  return body;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const companies = await rest('companies?security_code=eq.APEX-2024&select=id,name');
assert(companies.length === 1, 'company APEX-2024 missing');
const companyId = companies[0].id;

const drivers = await rest(`drivers?company_id=eq.${companyId}&select=id,name,phone,status`);
const james = drivers.find((d) => d.phone.replace(/\D/g, '').endsWith('729718100') || d.phone === '0729718100');
assert(james, 'demo driver 0729718100 missing');

const tripId = crypto.randomUUID();
const created = await rest('trips', {
  method: 'POST',
  headers: { Prefer: 'return=representation' },
  body: JSON.stringify({
    id: tripId,
    company_id: companyId,
    driver_id: james.id,
    status: 'scheduled',
    start_label: 'Link Test Pickup',
    end_label: 'Link Test Drop',
    start_lat: 45.27,
    start_lng: 27.98,
    end_lat: 45.44,
    end_lng: 28.01,
    distance_km: 12.3,
    payout_type: 'per_km',
    payout_per_km: 2.5,
    scheduled_start_time: new Date().toISOString(),
    scheduled_end_time: new Date(Date.now() + 3600_000).toISOString(),
    notes: 'web-android link verification',
  }),
});
const createdRow = Array.isArray(created) ? created[0] : created;
assert(createdRow?.id === tripId, 'dispatcher trip insert failed');

const driverTrips = await rest(`trips?driver_id=eq.${james.id}&id=eq.${tripId}&select=id,status,notes`);
assert(driverTrips.length === 1 && driverTrips[0].status === 'scheduled', 'Android would not see the new trip');

await rest(`trips?id=eq.${tripId}`, {
  method: 'PATCH',
  headers: { Prefer: 'return=minimal' },
  body: JSON.stringify({ status: 'in_progress', actual_start_time: new Date().toISOString() }),
});
await rest(`drivers?id=eq.${james.id}`, {
  method: 'PATCH',
  headers: { Prefer: 'return=minimal' },
  body: JSON.stringify({ status: 'on_trip', current_trip_id: tripId }),
});
await rest('location_pings', {
  method: 'POST',
  headers: { Prefer: 'return=minimal' },
  body: JSON.stringify({
    company_id: companyId,
    driver_id: james.id,
    trip_id: tripId,
    latitude: 45.401,
    longitude: 28.055,
    accuracy: 8,
    recorded_at: new Date().toISOString(),
  }),
});

const liveTrip = await rest(`trips?id=eq.${tripId}&select=status`);
assert(liveTrip[0].status === 'in_progress', 'web would not see trip started by phone');
const liveDriver = await rest(`drivers?id=eq.${james.id}&select=status,current_trip_id`);
assert(liveDriver[0].status === 'on_trip', 'web would not see driver on_trip');
const latest = await rest(`latest_location_by_driver?driver_id=eq.${james.id}&select=*`);
assert(latest[0] && Math.abs(latest[0].latitude - 45.401) < 0.0001, 'web map would not see phone GPS ping');

await rest(`trips?id=eq.${tripId}`, {
  method: 'PATCH',
  headers: { Prefer: 'return=minimal' },
  body: JSON.stringify({ status: 'completed', actual_end_time: new Date().toISOString() }),
});
await rest(`drivers?id=eq.${james.id}`, {
  method: 'PATCH',
  headers: { Prefer: 'return=minimal' },
  body: JSON.stringify({ status: 'available', current_trip_id: null }),
});

console.log('verify-web-android-link: ok');
console.log(`  trip ${tripId} scheduled -> in_progress -> completed`);
console.log('  phone ping visible on latest_location_by_driver');
