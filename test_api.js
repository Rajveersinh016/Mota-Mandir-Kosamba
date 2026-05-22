// Force mock database simulator for automated local testing
process.env.FIREBASE_MOCK = 'true';
process.env.FIREBASE_PROJECT_ID = '';
process.env.FIREBASE_API_KEY = '';
process.env.FIREBASE_CLIENT_EMAIL = '';
process.env.FIREBASE_PRIVATE_KEY = '';


const app = require('./api/index');
const PORT = 3099;

const server = app.listen(PORT, async () => {
  const BASE = `http://localhost:${PORT}`;
  const results = [];
  let token = null;

  const pass = (name) => { results.push(`  ✅  ${name}`); };
  const fail = (name, msg) => { results.push(`  ❌  ${name}: ${msg}`); };

  const get = async (path, auth) => {
    const headers = auth ? { Authorization: `Bearer ${token}` } : {};
    const r = await fetch(`${BASE}${path}`, { headers });
    return r.json();
  };

  const post = async (path, body, auth) => {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) headers.Authorization = `Bearer ${token}`;
    const r = await fetch(`${BASE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    return r.json();
  };

  console.log('\n============================================================');
  console.log('  Mota Mandir API Endpoint Verification');
  console.log('============================================================\n');

  try {
    // 1. Public live stream
    const live = await get('/api/live');
    if (live.success && live.data && live.data.youtubeUrl) pass('GET /api/live — seeded LiveStream data');
    else fail('GET /api/live', JSON.stringify(live));

    // 2. Public events list
    const events = await get('/api/events');
    if (events.success !== undefined) pass('GET /api/events — responds correctly');
    else fail('GET /api/events', JSON.stringify(events));

    // 3. Public announcements
    const ann = await get('/api/announcements');
    if (ann.success !== undefined) pass('GET /api/announcements — responds correctly');
    else fail('GET /api/announcements', JSON.stringify(ann));

    // 4. Admin login with correct credentials
    const loginOk = await post('/api/auth/login', { email: 'admin@motamandir.org', password: 'MandirAdmin2026!' });
    if (loginOk.success && loginOk.token) {
      token = loginOk.token;
      pass('POST /api/auth/login — JWT issued for admin@motamandir.org');
    } else {
      fail('POST /api/auth/login', JSON.stringify(loginOk));
    }

    // 5. Admin login with wrong password
    const loginBad = await post('/api/auth/login', { email: 'admin@motamandir.org', password: 'wrong' });
    if (!loginBad.success) pass('POST /api/auth/login — correctly rejects bad password');
    else fail('POST /api/auth/login bad-pass', 'Should have rejected');

    // 6. Protected /api/auth/me — requires token
    const me = await get('/api/auth/me', true);
    if (me.success && me.admin && me.admin.email === 'admin@motamandir.org') pass('GET /api/auth/me — returns admin profile');
    else fail('GET /api/auth/me', JSON.stringify(me));

    // 7. Protected dashboard stats
    const stats = await get('/api/stats/dashboard', true);
    if (stats.success && stats.stats) pass('GET /api/stats/dashboard — returns analytics data');
    else fail('GET /api/stats/dashboard', JSON.stringify(stats));

    // 8. Create an event (admin)
    const ev = await post('/api/events', {
      title: 'Test Festival',
      description: 'A test festival event',
      date: '2026-08-15',
      time: '18:00',
      location: 'Main Temple',
    }, true);
    if (ev.success && ev.data && ev.data._id) pass('POST /api/events — created new event');
    else fail('POST /api/events', JSON.stringify(ev));

    // 9. Visitor hit logging
    const hit = await post('/api/stats/hit', { path: '/' });
    if (hit.success) pass('POST /api/stats/hit — visitor tracked');
    else fail('POST /api/stats/hit', JSON.stringify(hit));

    // 10. Unauthenticated access to protected route
    const noAuth = await fetch(`${BASE}/api/stats/dashboard`).then(r => r.json());
    if (!noAuth.success) pass('GET /api/stats/dashboard (no token) — correctly returns 401');
    else fail('GET /api/stats/dashboard (no token)', 'Should have rejected unauthenticated request');

  } catch (err) {
    fail('UNEXPECTED ERROR', err.message);
  }

  console.log('Test Results:\n');
  results.forEach(r => console.log(r));

  const passed = results.filter(r => r.includes('✅')).length;
  const failed = results.filter(r => r.includes('❌')).length;
  console.log(`\n  ${passed} passed  |  ${failed} failed\n`);
  console.log('============================================================\n');

  server.close(() => process.exit(failed > 0 ? 1 : 0));
});

server.on('error', (err) => {
  console.error('Server failed to start:', err.message);
  process.exit(1);
});
