/** API de teste isolada em loopback. Não iniciar como backend do produto. */
const http = require('node:http');
const role = process.env.PORTARIA_FIXTURE_ROLE || 'gate_operator';
const eventId = '660000000000000000000002';
const codes = {
  valid: 'a7c3e910b4d85f2069ab13ce4072d861',
  cancelled: 'c9e5a132d6f07b4281cd35ea6294f083',
  wrongEvent: 'daf6b243e7018c5392de46fb7305a194',
};
let used = false;
const origins = new Set(['http://127.0.0.1:3103', 'http://localhost:3103']);

http.createServer(async (req, res) => {
  if (req.headers.origin && !origins.has(req.headers.origin)) {
    res.writeHead(403); return res.end();
  }
  if (req.headers.origin) res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Skip-Auth-Redirect');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Content-Type', 'application/json');
  const send = (status, data) => { res.writeHead(status); res.end(JSON.stringify(data)); };
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://127.0.0.1:3203');
  if (url.pathname === '/api/v1/users/me') {
    return send(200, { id: 'fixture', name: 'Conta de demonstração', email: 'fixture@example.test', role });
  }
  if (url.pathname === '/api/v1/events') {
    return send(200, {
      items: [{ id: eventId, title: 'Festival PassFlow — demonstração', status: 'published', sectors: [{ id: 'pista', name: 'Pista' }] }],
      total: 1, page: Number(url.searchParams.get('page') || 1), limit: Number(url.searchParams.get('limit') || 20),
    });
  }
  if (url.pathname === '/api/v1/tickets/validate' && req.method === 'POST') {
    if (role !== 'gate_operator') return send(403, { message: 'Perfil sem permissão.' });
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) return send(413, {});
    }
    let data;
    try { data = JSON.parse(body); } catch { return send(400, {}); }
    if (data.eventId !== eventId || data.code === codes.wrongEvent) return send(200, { allowed: false, reason: 'wrong_event' });
    if (data.code === codes.cancelled) return send(200, { allowed: false, reason: 'cancelled' });
    if (data.code !== codes.valid) return send(200, { allowed: false, reason: 'not_found' });
    if (used) return send(200, { allowed: false, reason: 'already_used' });
    used = true;
    return send(200, { allowed: true, ticket: { sectorId: 'pista', usedAt: new Date().toISOString() } });
  }
  return send(404, {});
}).listen(3203, '127.0.0.1', () => {
  console.log(`Fixtures de teste em 127.0.0.1:3203; perfil ${role}; sem banco real.`);
  console.log(codes);
});
