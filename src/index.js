import { samples } from './samples.js';

const TYPES = ['Cars', 'SUVs', 'Trucks and vans'];
const SHAPES = ['coupe', 'sedan', 'wagon', 'suv', 'hatch', 'van', 'pickup', 'open'];
const DEFAULTS = { phone: '(555) 555-0142', address: '123 Main Street, Your City', hours: 'Monday to Saturday, 10 AM to 6 PM', live: '0' };
const FIELDS = ['name', 'year', 'miles', 'price', 'type', 'shape', 'paint', 'stage', 'owners', 'mpg', 'seats', 'notes', 'visible', 'sample'];
const SESSION_DAYS = 14;
const MAX_PHOTO = 1_900_000; // D1 stores at most 2 MB in one row
const MAX_PHOTOS = 20;
const MAX_FAILS = 5;
const FAIL_WINDOW = 15 * 60_000;
const MIN_PASSWORD = 12;

class Refusal extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

/* ---------- database ---------- */
let ready;
async function setUp(db) {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS vehicles (id TEXT PRIMARY KEY, name TEXT NOT NULL, year INTEGER NOT NULL, miles INTEGER NOT NULL,
      price INTEGER NOT NULL, type TEXT NOT NULL, shape TEXT NOT NULL, paint TEXT NOT NULL, stage TEXT NOT NULL,
      owners INTEGER, mpg INTEGER, seats INTEGER, notes TEXT NOT NULL DEFAULT '', visible INTEGER NOT NULL DEFAULT 1,
      sample INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, vehicle TEXT NOT NULL, mime TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL,
      cut INTEGER NOT NULL DEFAULT 0, pos INTEGER NOT NULL, data BLOB NOT NULL)`,
    'CREATE INDEX IF NOT EXISTS photos_vehicle ON photos (vehicle, pos)',
    'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, pass TEXT NOT NULL, expires INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS fails (ip TEXT NOT NULL, at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS fails_ip ON fails (ip, at)',
  ].map(q => db.prepare(q)));
  if (await db.prepare("SELECT 1 FROM settings WHERE key = 'seeded'").first()) return;
  // Fixed ids, so two first visits at once cannot add the samples twice.
  await db.batch([
    ...samples.map((v, i) => insertVehicle(db, `sample-${i + 1}`, v, i, 'OR IGNORE')),
    db.prepare("INSERT OR IGNORE INTO settings VALUES ('seeded', '1')"),
  ]);
}
const insertVehicle = (db, id, v, created, or = '') =>
  db.prepare(`INSERT ${or} INTO vehicles (id, ${FIELDS}, created) VALUES (?, ${FIELDS.map(() => '?')}, ?)`)
    .bind(id, ...FIELDS.map(f => v[f]), created);

async function vehicles(db, all) {
  const [list, pics] = await db.batch([
    db.prepare(`SELECT id, ${FIELDS} FROM vehicles ${all ? '' : 'WHERE visible = 1'} ORDER BY sample, created DESC, id`),
    db.prepare('SELECT id, vehicle, w, h, cut FROM photos ORDER BY pos'),
  ]);
  return list.results.map(v => ({
    ...v, photos: pics.results.filter(p => p.vehicle === v.id).map(({ id, w, h, cut }) => ({ id, w, h, cut })),
  }));
}
async function settings(db) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  const saved = Object.fromEntries(results.map(r => [r.key, r.value]));
  return Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, saved[k] ?? DEFAULTS[k]]));
}

/* ---------- checks on what comes in ---------- */
const whole = (v, label, min, max, optional) => {
  if (optional && (v === null || v === undefined || v === '')) return null;
  const n = typeof v === 'string' && v.trim() ? Number(v) : v;
  if (!Number.isInteger(n) || n < min || n > max) throw new Refusal(400, `${label} must be a whole number from ${min} to ${max}.`);
  return n;
};
const words = (v, label, max, required) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new Refusal(400, `${label} is required.`);
  if (s.length > max) throw new Refusal(400, `${label} can be at most ${max} characters.`);
  return s;
};
const oneOf = (v, label, list) => { if (!list.includes(v)) throw new Refusal(400, `${label} is not one of the choices.`); return v; };
const color = (v, label) => { if (!/^#[0-9a-f]{6}$/i.test(v)) throw new Refusal(400, `${label} is not a color.`); return v; };
const readVehicle = b => ({
  name: words(b.name, 'Name', 40, true),
  year: whole(b.year, 'Year', 1900, 2100),
  miles: whole(b.miles, 'Miles', 0, 2_000_000),
  price: whole(b.price, 'Price', 0, 10_000_000),
  type: oneOf(b.type, 'Type', TYPES),
  shape: oneOf(b.shape, 'Drawing', SHAPES),
  paint: color(b.paint, 'Paint'),
  stage: color(b.stage, 'Background'),
  owners: whole(b.owners, 'Previous owners', 0, 99, true),
  mpg: whole(b.mpg, 'Highway mpg', 0, 999, true),
  seats: whole(b.seats, 'Seats', 1, 99, true),
  notes: words(b.notes, 'Notes', 1000),
  visible: b.visible ? 1 : 0,
  sample: 0, // once someone saves it, it is a real vehicle
});
async function body(request) {
  try {
    const b = await request.json();
    if (b && typeof b === 'object') return b;
  } catch { /* refused below */ }
  throw new Refusal(400, 'That request could not be read.');
}
/** The picture's real type, from its first bytes. The type the browser claims is not trusted. */
function imageType(bytes) {
  const at = (i, s) => [...s].every((c, n) => bytes[i + n] === c.charCodeAt(0));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && at(1, 'PNG')) return 'image/png';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  throw new Refusal(400, 'Pictures must be JPG, PNG or WebP.');
}

/* ---------- sign-in ---------- */
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
  .map(b => b.toString(16).padStart(2, '0')).join('');
async function same(a, b) {
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
const cookieName = url => (url.protocol === 'https:' ? '__Host-session' : 'session');
const cookie = (url, value, age) =>
  `${cookieName(url)}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${url.protocol === 'https:' ? '; Secure' : ''}`;
const tokenFrom = (request, url) =>
  (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(cookieName(url) + '='))?.split('=')[1] || '';

async function login(request, env, url) {
  const { user, password } = await body(request);
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < MIN_PASSWORD) {
    throw new Refusal(503, `Sign-in is off until ADMIN_PASSWORD is set to at least ${MIN_PASSWORD} characters.`);
  }
  const ip = request.headers.get('cf-connecting-ip') || 'local', now = Date.now();
  // The attempt is written before it is checked, so many at once cannot slip under the limit.
  const [, , count] = await env.DB.batch([
    env.DB.prepare('DELETE FROM fails WHERE at < ?').bind(now - FAIL_WINDOW),
    env.DB.prepare('INSERT INTO fails VALUES (?, ?)').bind(ip, now),
    env.DB.prepare('SELECT COUNT(*) AS n FROM fails WHERE ip = ?').bind(ip),
  ]);
  if (count.results[0].n > MAX_FAILS) throw new Refusal(429, 'Too many tries. Wait 15 minutes, then try again.');
  const okUser = await same(String(user ?? ''), env.ADMIN_USER || 'admin');
  const okPassword = await same(String(password ?? ''), env.ADMIN_PASSWORD);
  if (!okUser || !okPassword) throw new Refusal(401, 'That username or password is not right.');
  const token = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM fails WHERE ip = ?').bind(ip),
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)')
      .bind(await hash(token), await hash('session:' + env.ADMIN_PASSWORD), now + SESSION_DAYS * 86_400_000),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': cookie(url, token, SESSION_DAYS * 86_400) });
}
/** Changing the password signs everyone out, because each session remembers which password opened it. */
async function signedIn(request, env, url) {
  const token = tokenFrom(request, url);
  if (!token || !env.ADMIN_PASSWORD) return false;
  return !!await env.DB.prepare('SELECT 1 FROM sessions WHERE token = ? AND pass = ? AND expires > ?')
    .bind(await hash(token), await hash('session:' + env.ADMIN_PASSWORD), Date.now()).first();
}

/* ---------- what the admin can do ---------- */
async function admin(request, env, url) {
  const db = env.DB, [, , , what, id, sub] = url.pathname.split('/'), route = `${request.method} ${what}${id ? '/id' : ''}${sub ? '/' + sub : ''}`;
  const mustExist = async () => { if (!await db.prepare('SELECT 1 FROM vehicles WHERE id = ?').bind(id).first()) throw new Refusal(404, 'That vehicle is no longer there.'); };
  switch (route) {
    case 'GET all':
      return json({ vehicles: await vehicles(db, true), settings: await settings(db) });
    case 'POST vehicles': {
      const v = readVehicle(await body(request)), newId = crypto.randomUUID();
      await insertVehicle(db, newId, v, Date.now()).run();
      return json({ id: newId }, 201);
    }
    case 'PUT vehicles/id': {
      const v = readVehicle(await body(request));
      await mustExist();
      await db.prepare(`UPDATE vehicles SET ${FIELDS.map(f => f + ' = ?')} WHERE id = ?`).bind(...FIELDS.map(f => v[f]), id).run();
      return json({ ok: true });
    }
    case 'DELETE vehicles/id':
      await db.batch([db.prepare('DELETE FROM photos WHERE vehicle = ?').bind(id), db.prepare('DELETE FROM vehicles WHERE id = ?').bind(id)]);
      return json({ ok: true });
    case 'DELETE samples':
      await db.batch([
        db.prepare('DELETE FROM photos WHERE vehicle IN (SELECT id FROM vehicles WHERE sample = 1)'),
        db.prepare('DELETE FROM vehicles WHERE sample = 1')]);
      return json({ ok: true });
    case 'POST vehicles/id/photos': {
      await mustExist();
      if (Number(request.headers.get('content-length')) > MAX_PHOTO) throw new Refusal(413, 'That picture is too large.');
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (bytes.length > MAX_PHOTO) throw new Refusal(413, 'That picture is too large.');
      const mime = imageType(bytes), q = url.searchParams;
      const { n, last } = await db.prepare('SELECT COUNT(*) AS n, COALESCE(MAX(pos), 0) AS last FROM photos WHERE vehicle = ?').bind(id).first();
      if (n >= MAX_PHOTOS) throw new Refusal(400, `A vehicle can have at most ${MAX_PHOTOS} pictures.`);
      const photo = crypto.randomUUID();
      await db.prepare('INSERT INTO photos VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(photo, id, mime, whole(q.get('w'), 'Width', 1, 10_000), whole(q.get('h'), 'Height', 1, 10_000), q.get('cut') === '1' ? 1 : 0, last + 1, bytes).run();
      return json({ id: photo }, 201);
    }
    case 'POST photos/id/first':
      await db.prepare('UPDATE photos SET pos = (SELECT MIN(p.pos) - 1 FROM photos p WHERE p.vehicle = photos.vehicle) WHERE id = ?').bind(id).run();
      return json({ ok: true });
    case 'DELETE photos/id':
      await db.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
      return json({ ok: true });
    case 'PUT settings': {
      const b = await body(request), phone = words(b.phone, 'Phone', 30, true);
      if (!/^1?\d{10}$/.test(phone.replace(/\D/g, ''))) throw new Refusal(400, 'Phone must be a 10-digit US number.');
      const next = { phone, address: words(b.address, 'Address', 120), hours: words(b.hours, 'Hours', 120), live: b.live ? '1' : '0' };
      await db.batch(Object.entries(next).map(([k, v]) => db.prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').bind(k, v)));
      return json({ ok: true });
    }
  }
  throw new Refusal(404, 'Not found.');
}

async function handle(request, env) {
  const url = new URL(request.url), path = url.pathname;
  if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('origin') !== url.origin) throw new Refusal(403, 'That request came from another site.');
  ready ??= setUp(env.DB).catch(e => { ready = undefined; throw e; });
  await ready;
  // Until the site is opened to the public, only someone who is signed in can see any of it.
  if (path === '/' || path === '/api/site' || path.startsWith('/photo/')) {
    const open = (await settings(env.DB)).live === '1';
    if (!open && !await signedIn(request, env, url)) {
      if (path === '/') return new Response(null, { status: 302, headers: { location: '/admin', 'cache-control': 'no-store' } });
      throw new Refusal(401, 'Please sign in.');
    }
    if (path === '/api/site' && request.method === 'GET') return json({ vehicles: await vehicles(env.DB), settings: await settings(env.DB) });
    if (path.startsWith('/photo/')) {
      const p = await env.DB.prepare('SELECT mime, data FROM photos WHERE id = ?').bind(path.slice(7)).first();
      if (!p) throw new Refusal(404, 'Not found.');
      return new Response(new Uint8Array(p.data), { headers: { 'content-type': p.mime, 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    }
    if (path === '/') {
      const page = await env.ASSETS.fetch(request), copy = new Response(page.body, page);
      copy.headers.set('cache-control', 'no-store');
      if (!open) copy.headers.set('x-robots-tag', 'noindex');
      return copy;
    }
  }
  if (path === '/api/login' && request.method === 'POST') return login(request, env, url);
  if (path === '/api/logout' && request.method === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await hash(tokenFrom(request, url))).run();
    return json({ ok: true }, 200, { 'set-cookie': cookie(url, '', 0) });
  }
  if (path.startsWith('/api/admin/')) {
    if (!await signedIn(request, env, url)) throw new Refusal(401, 'Please sign in.');
    return admin(request, env, url);
  }
  throw new Refusal(404, 'Not found.');
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      if (e instanceof Refusal) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
};
