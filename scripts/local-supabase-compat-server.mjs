/**
 * Minimal PostgREST-compatible API for the Truck Dispatch prototype.
 * Used when full `npx supabase start` (Docker) is not available.
 *
 * Endpoints match what @supabase/supabase-js and the Android Ktor client call:
 *   GET/POST/PATCH/DELETE /rest/v1/{companies,drivers,trips,location_pings}
 *   GET /rest/v1/latest_location_by_driver
 *
 * Auth: accepts any apikey / Bearer (prototype). CORS open for localhost.
 *
 * Start: node scripts/local-supabase-compat-server.mjs
 * Default: http://127.0.0.1:54321
 */
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { URL } from 'node:url';

const PORT = Number(process.env.PORT || 54321);
const COMPANY_ID = '11111111-1111-1111-1111-111111111111';
const DRIVER_ID = '22222222-2222-2222-2222-222222222222';

const nowIso = () => new Date().toISOString();

/** @type {{ companies: any[], drivers: any[], trips: any[], location_pings: any[] }} */
const db = {
  companies: [
    {
      id: COMPANY_ID,
      name: 'Apex Logistics',
      security_code: 'APEX-2024',
      created_at: '2024-01-15T08:00:00Z',
    },
  ],
  drivers: [
    {
      id: DRIVER_ID,
      company_id: COMPANY_ID,
      name: 'James Mitchell',
      phone: '0729718100',
      email: null,
      license_number: 'CDL-12345678',
      license_expiry: null,
      status: 'available',
      current_trip_id: null,
      vehicle_label: null,
      created_at: nowIso(),
      updated_at: nowIso(),
    },
  ],
  trips: [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      company_id: COMPANY_ID,
      driver_id: DRIVER_ID,
      status: 'scheduled',
      start_label: 'Braila, Romania',
      end_label: 'Galati, Romania',
      start_lat: 45.2692,
      start_lng: 27.98,
      end_lat: 45.444,
      end_lng: 28.0084,
      distance_km: 55.4,
      payout_type: 'per_km',
      payout_per_km: 2.5,
      contract_amount: null,
      estimated_duration_minutes: 60,
      scheduled_start_time: new Date(Date.now() + 3600_000).toISOString(),
      scheduled_end_time: new Date(Date.now() + 7200_000).toISOString(),
      actual_start_time: null,
      actual_end_time: null,
      notes: 'Demo scheduled trip',
      created_at: nowIso(),
      updated_at: nowIso(),
    },
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
      company_id: COMPANY_ID,
      driver_id: DRIVER_ID,
      status: 'in_progress',
      start_label: 'Braila, Romania',
      end_label: 'Tulcea, Romania',
      start_lat: 45.2692,
      start_lng: 27.98,
      end_lat: 45.1792,
      end_lng: 28.8,
      distance_km: 85,
      payout_type: 'per_km',
      payout_per_km: 2.5,
      contract_amount: null,
      estimated_duration_minutes: 90,
      scheduled_start_time: new Date(Date.now() - 3600_000).toISOString(),
      scheduled_end_time: new Date(Date.now() + 3600_000).toISOString(),
      actual_start_time: new Date(Date.now() - 3600_000).toISOString(),
      actual_end_time: null,
      notes: 'Demo trip in progress',
      created_at: nowIso(),
      updated_at: nowIso(),
    },
  ],
  location_pings: [
    {
      id: 1,
      company_id: COMPANY_ID,
      driver_id: DRIVER_ID,
      trip_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
      latitude: 45.32,
      longitude: 28.2,
      accuracy: 12,
      speed: 62,
      bearing: 45,
      recorded_at: new Date(Date.now() - 120_000).toISOString(),
      created_at: nowIso(),
    },
  ],
};

let pingSeq = 2;

function latestLocations() {
  const best = new Map();
  for (const ping of db.location_pings) {
    const prev = best.get(ping.driver_id);
    if (!prev || ping.recorded_at > prev.recorded_at) best.set(ping.driver_id, ping);
  }
  return [...best.values()].map((p) => ({
    driver_id: p.driver_id,
    company_id: p.company_id,
    trip_id: p.trip_id,
    latitude: p.latitude,
    longitude: p.longitude,
    accuracy: p.accuracy,
    recorded_at: p.recorded_at,
  }));
}

function parseFilters(searchParams) {
  /** @type {Record<string, string>} */
  const eq = {};
  for (const [key, value] of searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset'].includes(key)) continue;
    if (value.startsWith('eq.')) eq[key] = decodeURIComponent(value.slice(3));
  }
  return eq;
}

function applyFilters(rows, eq) {
  return rows.filter((row) =>
    Object.entries(eq).every(([k, v]) => String(row[k] ?? '') === String(v)),
  );
}

function applyOrder(rows, order) {
  if (!order) return rows;
  const [col, dir] = order.split('.');
  const asc = dir !== 'desc';
  return [...rows].sort((a, b) => {
    const av = a[col] ?? '';
    const bv = b[col] ?? '';
    if (av < bv) return asc ? -1 : 1;
    if (av > bv) return asc ? 1 : -1;
    return 0;
  });
}

function pickSelect(rows, select) {
  if (!select || select === '*') return rows;
  const cols = select.split(',').map((c) => c.trim());
  return rows.map((row) => {
    const out = {};
    for (const c of cols) out[c] = row[c];
    return out;
  });
}

function send(res, status, body, extraHeaders = {}) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers':
      'authorization, apikey, content-type, prefer, accept, x-client-info, range',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Expose-Headers': 'content-range',
    ...extraHeaders,
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve(null);
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, undefined);

  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  if (!url.pathname.startsWith('/rest/v1/')) {
    return send(res, 404, { message: 'not found' });
  }

  const table = url.pathname.replace('/rest/v1/', '').replace(/\/$/, '');
  const prefer = String(req.headers.prefer || '');
  const wantsObject = prefer.includes('return=representation') || prefer.includes('plurality') === false;
  const accept = String(req.headers.accept || '');
  const singleObject = accept.includes('application/vnd.pgrst.object+json');

  try {
    if (table === 'latest_location_by_driver' && req.method === 'GET') {
      const eq = parseFilters(url.searchParams);
      let rows = applyFilters(latestLocations(), eq);
      rows = pickSelect(rows, url.searchParams.get('select'));
      return send(res, 200, rows);
    }

    if (!['companies', 'drivers', 'trips', 'location_pings'].includes(table)) {
      return send(res, 404, { message: `unknown table ${table}` });
    }

    const rows = db[table];

    if (req.method === 'GET') {
      const eq = parseFilters(url.searchParams);
      let out = applyFilters(rows, eq);
      out = applyOrder(out, url.searchParams.get('order'));
      const limit = url.searchParams.get('limit');
      if (limit) out = out.slice(0, Number(limit));
      out = pickSelect(out, url.searchParams.get('select'));
      if (singleObject) {
        if (out.length === 0) return send(res, 406, { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' });
        return send(res, 200, out[0]);
      }
      return send(res, 200, out);
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const items = Array.isArray(body) ? body : [body];
      const inserted = [];
      for (const item of items) {
        const row = { ...item };
        if (table === 'location_pings') {
          row.id = pingSeq++;
          row.created_at = row.created_at || nowIso();
          row.recorded_at = row.recorded_at || nowIso();
        } else {
          row.id = row.id || randomUUID();
          row.created_at = row.created_at || nowIso();
          if (table === 'drivers' || table === 'trips') row.updated_at = row.updated_at || nowIso();
        }
        rows.push(row);
        inserted.push(row);
      }
      if (prefer.includes('return=minimal')) return send(res, 201, undefined);
      if (singleObject || (!Array.isArray(body) && wantsObject)) {
        return send(res, 201, inserted[0]);
      }
      return send(res, 201, inserted);
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      const eq = parseFilters(url.searchParams);
      const updated = [];
      for (let i = 0; i < rows.length; i++) {
        if (!Object.entries(eq).every(([k, v]) => String(rows[i][k] ?? '') === String(v))) continue;
        rows[i] = {
          ...rows[i],
          ...body,
          updated_at: table === 'drivers' || table === 'trips' ? nowIso() : rows[i].updated_at,
        };
        updated.push(rows[i]);
      }
      if (prefer.includes('return=minimal')) return send(res, 204, undefined);
      if (singleObject) {
        if (!updated.length) return send(res, 406, { message: 'no rows', code: 'PGRST116' });
        return send(res, 200, updated[0]);
      }
      return send(res, 200, updated);
    }

    if (req.method === 'DELETE') {
      const eq = parseFilters(url.searchParams);
      const kept = [];
      const removed = [];
      for (const row of rows) {
        if (Object.entries(eq).every(([k, v]) => String(row[k] ?? '') === String(v))) removed.push(row);
        else kept.push(row);
      }
      db[table] = kept;
      if (prefer.includes('return=minimal')) return send(res, 204, undefined);
      return send(res, 200, removed);
    }

    return send(res, 405, { message: 'method not allowed' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { message: String(err?.message || err) });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`local-supabase-compat-server listening on http://127.0.0.1:${PORT}`);
  console.log('Demo: company APEX-2024 · driver phone 0729718100');
});
