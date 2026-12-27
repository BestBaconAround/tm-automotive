import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ALL, ticked, TOTAL } from '../docs/checklist.js';
import { frontCar } from '../docs/rules.js';

const PORT = 8791, BASE = `http://localhost:${PORT}`, PASSWORD = 'a-long-test-password';
const dir = mkdtempSync(join(tmpdir(), 'tm-'));
let server, session = '';
const call = (path, method = 'GET', body, headers = {}) => fetch(BASE + path, {
  method, redirect: 'manual', body: body && !(body instanceof Uint8Array) ? JSON.stringify(body) : body,
  headers: { ...(method === 'GET' ? {} : { origin: BASE }), cookie: session, ...headers },
});
const car = { name: 'F-150', year: 2012, miles: 142213, price: 12990, type: 'Trucks and vans', shape: 'pickup', paint: '#4a4b52', stage: '#6ec6ff', owners: '', mpg: 21, seats: 6, notes: '<b>hi</b>', visible: true };
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));

before(async () => {
  server = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--persist-to', dir, '--var', `ADMIN_PASSWORD:${PASSWORD}`], { detached: true, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(BASE + '/admin')).ok) return; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('The local site did not start.');
});
after(() => { process.kill(-server.pid); rmSync(dir, { recursive: true, force: true }); });

test('a visitor who is not signed in sees nothing', async () => {
  const home = await call('/');
  assert.equal(home.status, 302);
  assert.equal(home.headers.get('location'), '/admin');
  assert.equal((await call('/api/site')).status, 401);
  assert.equal((await call('/api/admin/all')).status, 401);
  assert.equal((await call('/api/admin/vehicles', 'POST', car)).status, 401);
});
test('prototype files are never sent to the real site', async () => {
  for (const p of ['demo.js', 'prototype.js', 'samples.js', 'showroom.js', 'showroom.css', 'showroom-test', 'showroom-test.html', 'prototype-photos/f150-1.webp', 'prototype-photos/gti-1.webp']) {
    assert.equal((await call('/' + p)).status, 404, p);
  }
  for (const p of ['admin', 'privacy', 'terms', 'guide', 'checklist.js', 'app.js', 'rules.js']) assert.equal((await call('/' + p)).status, 200, p);
});
test('every style and script link carries the same version', () => {
  const docs = new URL('../docs/', import.meta.url), versions = new Set();
  for (const f of readdirSync(docs).filter(f => /\.(html|js)$/.test(f))) {
    for (const [link, v] of readFileSync(new URL(f, docs), 'utf8').matchAll(/(?:(?:href|src)="|(?:from |import\()'\.\/)[\w-]+\.(?:css|js)(?:\?v=(\d+))?["']/g)) {
      assert.ok(v, `${f} has no version on ${link}`);
      versions.add(v);
    }
  }
  assert.equal(versions.size, 1, `found versions ${[...versions]}`);
});
test('sign-in refuses wrong details and other sites', async () => {
  assert.equal((await call('/api/login', 'POST', { user: 'admin', password: 'admin' })).status, 401);
  assert.equal((await call('/api/login', 'POST', { user: 'admin', password: PASSWORD }, { origin: 'https://evil.example' })).status, 403);
});
test('sign-in works and opens the site with its samples', async () => {
  const r = await call('/api/login', 'POST', { user: 'admin', password: PASSWORD });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  session = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/')).status, 200);
  assert.equal((await (await call('/api/site')).json()).vehicles.length, 10);
});
test('a vehicle can be added, changed, hidden and deleted', async () => {
  const { id } = await (await call('/api/admin/vehicles', 'POST', car)).json();
  const find = async p => (await (await call(p)).json()).vehicles.find(v => v.id === id);
  assert.deepEqual([(await find('/api/site')).price, (await find('/api/site')).owners, (await find('/api/site')).sample], [12990, null, 0]);
  assert.equal((await call('/api/admin/vehicles/' + id, 'PUT', { ...car, price: 11990, visible: false })).status, 200);
  assert.equal(await find('/api/site'), undefined);
  assert.equal((await find('/api/admin/all')).price, 11990);

  const up = await call(`/api/admin/vehicles/${id}/photos?w=1&h=1&cut=1`, 'POST', png);
  assert.equal(up.status, 201);
  const second = await (await call(`/api/admin/vehicles/${id}/photos?w=1&h=1&cut=0`, 'POST', png)).json();
  await call(`/api/admin/photos/${second.id}/first`, 'POST');
  assert.equal((await find('/api/admin/all')).photos[0].id, second.id);
  await call('/api/admin/photos/' + second.id, 'PUT', { alt: 'front corner' });
  assert.equal((await find('/api/admin/all')).photos[0].alt, 'front corner');
  const pic = await call('/photo/' + second.id);
  assert.equal(pic.headers.get('content-type'), 'image/png');
  assert.deepEqual(new Uint8Array(await pic.arrayBuffer()), png);
  assert.equal((await call('/photo/' + second.id, 'GET', undefined, { cookie: '' })).status, 401);
  assert.equal((await call(`/api/admin/vehicles/${id}/photos?w=1&h=1`, 'POST', new TextEncoder().encode('<svg onload=alert(1)>'))).status, 400);

  assert.equal((await call('/api/admin/vehicles/' + id, 'DELETE')).status, 200);
  assert.equal(await find('/api/admin/all'), undefined);
  assert.equal((await call('/photo/' + second.id)).status, 404);
});
test('bad details are refused with a reason', async () => {
  for (const bad of [{ name: ' ' }, { price: -1 }, { year: 'soon' }, { miles: 1.5 }, { type: 'Boats' }, { stage: 'red;x' }, { sale: car.price }, { sale: 0 }]) {
    const r = await call('/api/admin/vehicles', 'POST', { ...car, ...bad });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.ok((await r.json()).error);
  }
});
test('a vehicle shows only the checklist boxes the admin ticked', async () => {
  const find = async id => (await (await call('/api/site')).json()).vehicles.find(v => v.id === id);
  assert.equal(ticked((await find('sample-1')).checks).length, TOTAL, 'samples are fully ticked');
  const { id } = await (await call('/api/admin/vehicles', 'POST', car)).json();
  assert.equal((await find(id)).checks, '', 'a new vehicle starts with nothing ticked');
  await call('/api/admin/vehicles/' + id, 'PUT', { ...car, checks: 'brakes,made-up,title' });
  assert.equal((await find(id)).checks, 'title,brakes');
  await call('/api/admin/vehicles/' + id, 'PUT', { ...car, checks: ALL });
  assert.equal((await find(id)).checks, ALL);
  await call('/api/admin/vehicles/' + id, 'DELETE');
});
test('the admin chooses the front and center car', async () => {
  const site = async () => (await call('/api/site')).json();
  const set = front => call('/api/admin/front', 'PUT', { front });
  assert.equal((await site()).settings.front, 'newest');
  assert.equal((await set('cheapest')).status, 400);
  assert.equal((await set('sale')).status, 200);
  const { id } = await (await call('/api/admin/vehicles', 'POST', { ...car, sale: 11990 })).json();
  const { vehicles, settings } = await site();
  assert.deepEqual([frontCar(vehicles, settings.front).id, frontCar(vehicles, 'sale').sale], [id, 11990]);
  assert.equal((await set(id)).status, 200);
  await call('/api/admin/settings', 'PUT', { phone: '(555) 555-0142', address: '', hours: '' });
  assert.equal((await site()).settings.front, id, 'saving contact details keeps the choice');
  await call('/api/admin/vehicles/' + id, 'DELETE');
});
test('the front car is sensible in every case', () => {
  const cars = [{ id: 'new', price: 9000 }, { id: 'top', price: 30000, sale: null }, { id: 'small', price: 31000, sale: 29500 }, { id: 'big', price: 20000, sale: 17000 }];
  const front = (choice, list = cars) => frontCar(list, choice)?.id;
  assert.deepEqual(['newest', 'price', 'sale', 'small', 'deleted'].map(c => front(c)), ['new', 'top', 'big', 'small', 'top']);
  assert.equal(front('sale', cars.slice(0, 2)), 'top', 'nothing on sale');
  assert.equal(front('sale', []), undefined);
});
test('the site opens to the public only when the admin says so', async () => {
  const s = { phone: '(555) 555-0142', address: 'A', hours: 'B' };
  assert.equal((await call('/api/admin/settings', 'PUT', { ...s, phone: '12' })).status, 400);
  assert.equal((await call('/api/admin/settings', 'PUT', { ...s, days: '' })).status, 400, 'closed every day');
  assert.equal((await call('/api/admin/settings', 'PUT', { ...s, days: '7' })).status, 400);
  assert.equal((await call('/api/admin/settings', 'PUT', { ...s, days: '06' })).status, 200);
  assert.equal((await (await call('/api/site')).json()).settings.days, '06');
  assert.equal((await call('/api/admin/settings', 'PUT', { ...s, live: true })).status, 200);
  assert.equal((await call('/api/site', 'GET', undefined, { cookie: '' })).status, 200);
  await call('/api/admin/settings', 'PUT', { ...s, live: false });
  assert.equal((await call('/api/site', 'GET', undefined, { cookie: '' })).status, 401);
});
test('signing out ends the session, and guessing is cut off', async () => {
  await call('/api/logout', 'POST');
  assert.equal((await call('/api/admin/all')).status, 401);
  const tries = [];
  for (let i = 0; i < 6; i++) tries.push((await call('/api/login', 'POST', { user: 'admin', password: 'guess' + i })).status);
  assert.deepEqual(tries, [401, 401, 401, 401, 401, 429]);
  assert.equal((await call('/api/login', 'POST', { user: 'admin', password: PASSWORD })).status, 429);
});
