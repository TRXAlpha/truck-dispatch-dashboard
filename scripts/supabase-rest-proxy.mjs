/**
 * Prefix proxy so clients that call /rest/v1/* reach a local PostgREST.
 * Supabase JS and the Android app use /rest/v1; bare PostgREST does not.
 *
 * Env: PORT (default 54321), UPSTREAM (default http://127.0.0.1:54322)
 */
import http from 'node:http';

const PORT = Number(process.env.PORT || 54321);
const UPSTREAM = process.env.UPSTREAM || 'http://127.0.0.1:54322';

const server = http.createServer(async (req, res) => {
  const requestedHeaders = req.headers['access-control-request-headers'];
  const allowHeaders =
    requestedHeaders ||
    'authorization, apikey, content-type, prefer, accept, accept-profile, content-profile, x-client-info, x-company-code, x-retry-count, range';

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': allowHeaders,
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    });
    return res.end();
  }

  const incoming = req.url || '/';
  const path = incoming.startsWith('/rest/v1')
    ? incoming.replace(/^\/rest\/v1/, '') || '/'
    : incoming;
  const target = new URL(path, UPSTREAM);

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);

  const headers = { ...req.headers, host: target.host };
  delete headers['content-length'];

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method || 'GET') ? undefined : body,
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    const outHeaders = {};
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === 'transfer-encoding') return;
      if (lower.startsWith('access-control-')) return;
      outHeaders[key] = value;
    });
    // Set CORS once. Copying upstream ACAO as well makes the browser reject the response.
    outHeaders['Access-Control-Allow-Origin'] = '*';
    outHeaders['Access-Control-Allow-Headers'] = allowHeaders;
    outHeaders['Access-Control-Allow-Methods'] = 'GET,POST,PATCH,DELETE,OPTIONS';
    res.writeHead(upstream.status, outHeaders);
    res.end(buf);
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ message: String(err?.message || err) }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`supabase-rest-proxy :${PORT} -> ${UPSTREAM} (strips /rest/v1)`);
});
