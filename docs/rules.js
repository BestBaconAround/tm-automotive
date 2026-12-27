// What a vehicle and the contact details may contain. The server and the browser demo both use this.
import { ticked } from './checklist.js?v=6';

const TYPES = ['Cars', 'SUVs', 'Trucks and vans'];
const SHAPES = ['coupe', 'sedan', 'wagon', 'suv', 'hatch', 'van', 'pickup', 'open'];
export const DEFAULTS = { phone: '(555) 555-0142', address: '123 Main Street, Your City', hours: 'Monday to Saturday, 10 AM to 6 PM', days: '123456', live: '0', front: 'newest' };

export class Refusal extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const whole = (v, label, min, max, optional) => {
  if (optional && (v === null || v === undefined || v === '')) return null;
  const n = typeof v === 'string' && v.trim() ? Number(v) : v;
  if (!Number.isInteger(n) || n < min || n > max) throw new Refusal(400, `${label} must be a whole number from ${min} to ${max}.`);
  return n;
};
export const words = (v, label, max, required) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new Refusal(400, `${label} is required.`);
  if (s.length > max) throw new Refusal(400, `${label} can be at most ${max} characters.`);
  return s;
};
const oneOf = (v, label, list) => { if (!list.includes(v)) throw new Refusal(400, `${label} is not one of the choices.`); return v; };
const color = (v, label) => { if (!/^#[0-9a-f]{6}$/i.test(v)) throw new Refusal(400, `${label} is not a color.`); return v; };
const readSale = (sale, price) => {
  const n = whole(sale, 'Sale price', 1, 10_000_000, true);
  if (n !== null && n >= price) throw new Refusal(400, 'Sale price must be lower than the price.');
  return n;
};
export const readVehicle = b => ({
  name: words(b.name, 'Name', 40, true),
  year: whole(b.year, 'Year', 1900, 2100),
  miles: whole(b.miles, 'Miles', 0, 2_000_000),
  price: whole(b.price, 'Price', 0, 10_000_000),
  sale: readSale(b.sale, Number(b.price)),
  type: oneOf(b.type, 'Type', TYPES),
  shape: oneOf(b.shape, 'Drawing', SHAPES),
  paint: color(b.paint, 'Paint'),
  stage: color(b.stage, 'Background'),
  owners: whole(b.owners, 'Previous owners', 0, 99, true),
  mpg: whole(b.mpg, 'Highway mpg', 0, 999, true),
  seats: whole(b.seats, 'Seats', 1, 99, true),
  notes: words(b.notes, 'Notes', 1000),
  checks: ticked(b.checks).join(),
  visible: b.visible ? 1 : 0,
  sample: 0, // once someone saves it, it is a real vehicle
});
/** The weekdays the dealership is open, as digits from 0 for Sunday to 6 for Saturday. */
function readDays(days = DEFAULTS.days) {
  if (typeof days !== 'string' || !/^0?1?2?3?4?5?6?$/.test(days)) throw new Refusal(400, 'Open days are not valid.');
  if (!days) throw new Refusal(400, 'Pick at least one day you are open.');
  return days;
}
export function readSettings(b) {
  const phone = words(b.phone, 'Phone', 30, true);
  if (!/^1?\d{10}$/.test(phone.replace(/\D/g, ''))) throw new Refusal(400, 'Phone must be a 10-digit US number.');
  return { phone, address: words(b.address, 'Address', 120), hours: words(b.hours, 'Hours', 120), days: readDays(b.days), live: b.live ? '1' : '0' };
}

/* ---------- the front and center car ---------- */
const FRONT = ['newest', 'price', 'sale']; // or the id of one vehicle
export const readFront = (b, cars) => oneOf(b.front, 'Front car', [...FRONT, ...cars.map(c => c.id)]);
/** What a buyer pays today. */
export const pays = v => v.sale ?? v.price;
/** `cars` are the ones on the site, newest first. With nothing on sale, or the chosen car gone, the most expensive one steps in. */
export function frontCar(cars, front) {
  if (!cars.length || front === 'newest') return cars[0];
  const most = score => cars.reduce((a, b) => (score(b) > score(a) ? b : a));
  const saving = v => v.price - pays(v), deal = most(saving);
  if (front === 'sale' && saving(deal)) return deal;
  return cars.find(c => c.id === front) || most(pays);
}
