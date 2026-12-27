// Stands in for the server on GitHub Pages. This is a DEMO: anyone can read this file, sign-in protects
// nothing, and every change stays in the browser that made it.
import { ALL } from './checklist.js?v=6';
import { prototypes } from './prototype.js?v=6';
import { DEFAULTS, Refusal, readFront, readSettings, readVehicle, words } from './rules.js?v=6';
import { samples } from './samples.js?v=6';

const USER = 'admin', PASSWORD = 'admin';
const urls = new Map();
export const photoUrl = id => id.startsWith('prototype-photos/') ? id : urls.get(id) || '';

const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const opening = indexedDB.open('tm-automotive', 1);
opening.onupgradeneeded = () => opening.result.createObjectStore('kv');
const db = done(opening);
const get = async k => done((await db).transaction('kv').objectStore('kv').get(k));
const change = async f => {
  const t = (await db).transaction('kv', 'readwrite'), saved = new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  f(t.objectStore('kv'));
  await saved;
};

async function read() {
  const data = await get('data') || {
    vehicles: [...structuredClone(prototypes), ...samples.map((v, i) => ({ ...v, id: `sample-${i + 1}`, photos: [] }))], settings: { ...DEFAULTS },
  };
  data.settings = { ...DEFAULTS, ...data.settings }; // a browser may hold data from before a setting existed
  for (const v of data.vehicles) v.checks ??= v.sample ? ALL : ''; // the same goes for vehicles saved before the checklist
  for (const p of data.vehicles.flatMap(v => v.photos)) {
    if (!urls.has(p.id)) { const blob = await get(p.id); if (blob) urls.set(p.id, URL.createObjectURL(blob)); }
  }
  return data;
}
const save = data => change(s => s.put(data, 'data'));

export async function handle(path, method, body) {
  const url = new URL(path, 'https://demo.invalid/'), [area, what, id, sub] = url.pathname.slice(1).split('/').map(decodeURIComponent);
  if (area === 'login') {
    if (body.user !== USER || body.password !== PASSWORD) throw new Refusal(401, 'That username or password is not right.');
    sessionStorage.setItem('demo-admin', '1');
    return {};
  }
  if (area === 'logout') { sessionStorage.removeItem('demo-admin'); return {}; }
  const data = await read();
  if (area === 'site') return { ...data, vehicles: data.vehicles.filter(v => v.visible) };
  if (!sessionStorage.getItem('demo-admin')) throw new Refusal(401, 'Please sign in.');

  const at = data.vehicles.findIndex(v => v.id === (what === 'photos' ? data.vehicles.find(v => v.photos.some(p => p.id === id))?.id : id)), car = data.vehicles[at];
  if (id && !car) throw new Refusal(404, 'That is no longer there.');
  const drop = photos => change(s => photos.forEach(p => s.delete(p.id)));
  switch (`${method} ${what}${id ? '/id' : ''}${sub ? '/' + sub : ''}`) {
    case 'GET all': return data;
    case 'POST vehicles': {
      const v = { ...readVehicle(body), id: crypto.randomUUID(), photos: [] };
      data.vehicles.unshift(v);
      await save(data);
      return { id: v.id };
    }
    case 'PUT vehicles/id': Object.assign(car, readVehicle(body)); break;
    case 'DELETE vehicles/id': data.vehicles.splice(at, 1); await drop(car.photos); break;
    case 'DELETE samples': data.vehicles = data.vehicles.filter(v => !v.sample); break;
    case 'POST vehicles/id/photos': {
      const q = url.searchParams, p = { id: crypto.randomUUID(), w: +q.get('w'), h: +q.get('h'), cut: +q.get('cut'), alt: '' };
      await change(s => s.put(body, p.id));
      car.photos.push(p);
      break;
    }
    case 'POST photos/id/first': car.photos.sort((a, b) => (b.id === id) - (a.id === id)); break;
    case 'PUT photos/id': car.photos.find(p => p.id === id).alt = words(body.alt, 'Description', 150); break;
    case 'DELETE photos/id': car.photos = car.photos.filter(p => p.id !== id); await drop([{ id }]); break;
    case 'PUT settings': Object.assign(data.settings, readSettings(body)); break;
    case 'PUT front': data.settings.front = readFront(body, data.vehicles); break;
    default: throw new Refusal(404, 'Not found.');
  }
  await save(data);
  return {};
}
