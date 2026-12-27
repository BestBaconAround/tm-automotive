import { api, DEMO, photoUrl } from './api.js?v=6';
import { CHECKS, ticked, TOTAL } from './checklist.js?v=6';
import { draw } from './draw.js?v=6';
import { frontCar, pays } from './rules.js?v=6';

const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SCENE = { studio: 'Studio', night: 'Night road', desert: 'Desert' };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mix = (color, percent, other) => `color-mix(in srgb, ${color}, ${other} ${percent}%)`;
const usd = n => '$' + n.toLocaleString('en-US');
const miles = v => `${v.miles.toLocaleString('en-US')} miles`;

const onSale = v => pays(v) < v.price;
const priceTag = v => usd(pays(v)) + (onSale(v) ? ` <s><span class="vh">was </span>${usd(v.price)}</s>` : '');

const tally = v => { const n = ticked(v.checks).length; return n === TOTAL ? `All ${TOTAL} boxes checked` : `${n} of ${TOTAL} boxes checked`; };
/** Shows only what was ticked for this vehicle. Samples always say that nobody inspected them. */
function checklist(v) {
  const has = ticked(v.checks);
  $('ch').textContent = has.length ? tally(v) : 'First car checklist';
  $('chnote').textContent = !has.length ? "We haven't filled in the checklist for this vehicle yet. Ask us about anything on it."
    : v.sample ? 'Sample checklist, to show how it will look. Nobody has inspected this vehicle.'
    : `What we found when we checked this ${v.name}. It isn't a warranty, so please look for yourself too.`;
  $('chlist').innerHTML = has.length ? CHECKS.map(g => `<div><h3>${g.title}</h3><ul>${g.items.map(([id, label]) =>
    `<li class="${has.includes(id) ? 'yes' : 'no'}"><span class="vh">${has.includes(id) ? 'Checked: ' : 'Not checked: '}</span>${label}</li>`).join('')}</ul></div>`).join('') : '';
}

let CARS = [], shop = {};
const st = { car: 0, view: 0, scene: 'studio', type: '', sort: '' };
const cur = () => CARS[st.car];

const SKY={
studio:()=>`<svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice"><circle cx="800" cy="520" r="470" fill="${mix(cur().stage,35,"#fff")}"/></svg>`,
night:()=>`<svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#251b49"/><stop offset="1" stop-color="#b4476a"/></linearGradient></defs><path d="M0 0H1600V600H0Z" fill="url(#n)"/><circle cx="1130" cy="210" r="60" fill="#ffe9c9"/>${Array.from({length:46},(_,i)=>`<circle cx="${i*347%1600}" cy="${i*131%330}" r="${1+i%3*.7}" fill="#fff4e6"/>`).join('')}<path d="M0 470C200 380 330 440 500 410S860 330 1040 420S1420 370 1600 430V600H0Z" fill="#6b2f63"/><path d="M0 540C260 460 480 530 720 500S1240 450 1600 530V600H0Z" fill="#3b2150"/>${Array.from({length:26},(_,i)=>`<path d="M${i*62+i*i%23} 600V${566-i*37%34}h6V600Z" fill="#1d1830"/>`).join('')}</svg>`,
desert:()=>`<svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffc27a"/><stop offset="1" stop-color="#ffe9c4"/></linearGradient></defs><path d="M0 0H1600V600H0Z" fill="url(#d)"/><circle cx="420" cy="250" r="90" fill="#fff6df"/><path d="M0 480H180L220 380H480L520 470H900L960 340H1250L1300 460H1600V600H0Z" fill="#eea06b"/><path d="M0 540H90L130 420H330L372 540H1080L1130 430H1430L1480 530H1600V600H0Z" fill="#d06b3c"/><path d="M330 420L372 540H290ZM1430 430L1480 530H1380Z" fill="#a94a26"/><path d="M0 575C400 540 900 600 1600 560V600H0Z" fill="#b9512b"/></svg>`};

const describe = (v, n) => `${v.year} ${v.name}, ${v.photos[n].alt || `picture ${n + 1} of ${v.photos.length}`}`;
/* A cut-out stands on the stage. Any other photo is shown as a framed print. */
const photo = (v, n) => {
  const p = v.photos[n];
  return `<img src="${photoUrl(p.id)}" width="${p.w}" height="${p.h}" class="${p.cut ? 'cut' : 'print'}" alt="${esc(describe(v, n))}">`;
};
const small = v => (v.photos.length ? photo(v, 0) : draw(v));
const onStage = v => {
  if (!v.photos.length) return draw(v);
  const p = v.photos[st.view], shape = p.w / p.h;
  return `<div class="shot ${p.cut ? '' : 'print'}" style="width:${Math.min(92, (p.cut ? 40 : 44) * shape)}%">${photo(v, st.view)}</div>`;
};

function park(dir) {
  const lot = $('lot'), old = lot.lastElementChild, el = document.createElement('div');
  el.className = 'car';
  el.innerHTML = onStage(cur());
  [...lot.children].slice(0, -1).forEach(e => e.remove());
  if (calm.matches || !dir) return lot.replaceChildren(el);
  const spin = (e, a, b, o) => e.querySelectorAll('.wheel').forEach(w => w.animate([{ transform: `rotate(${a}deg)` }, { transform: `rotate(${b}deg)` }], o));
  if (old) {
    const o = { duration: 480, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' };
    old.animate([{ transform: 'none' }, { transform: `translateX(${dir * 110}vw)` }], o).onfinish = () => old.remove();
    spin(old, 0, dir * 600, o);
  }
  const o = { duration: 1050, delay: old ? 260 : 0, easing: 'cubic-bezier(.12,.75,.25,1)', fill: 'backwards' };
  lot.append(el);
  el.animate([{ transform: `translateX(${dir * -110}vw)` }, { transform: 'none' }], o);
  spin(el, dir * -900, 0, o);
  $('name').animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 200, fill: 'backwards', easing: 'ease-out' });
}

function lineup() {
  const list = CARS.map((c, n) => [c, n]).filter(([c]) => !st.type || c.type === st.type), k = st.sort;
  if (k) { const by = v => (k === 'price' ? pays(v) : v[k]); list.sort(([a], [b]) => (by(a) - by(b)) * (k === 'year' ? -1 : 1)); }
  $('types').innerHTML = ['', ...new Set(CARS.map(c => c.type))].map(t =>
    `<button data-t="${esc(t)}" aria-pressed="${st.type === t}">${esc(t) || 'All'} (${CARS.filter(c => !t || c.type === t).length})</button>`).join('');
  $('count').textContent = `${list.length} vehicles shown`;
  $('cards').innerHTML = list.map(([c, n]) =>
    `<li><button data-n="${n}"><span class="big">${esc(c.name)}</span><span>${c.year}, ${miles(c)}</span><strong>${priceTag(c)}${onSale(c) ? ' <span class="tag">Sale</span>' : ''}</strong>${ticked(c.checks).length ? `<span class="tally${ticked(c.checks).length === TOTAL ? ' yes' : ''}">${tally(c)}${c.sample ? ' (sample)' : ''}</span>` : ''}<span class="pic" aria-hidden="true">${small(c)}</span></button></li>`).join('');
}

const angles = v => v.photos.map((p, n) => `<button data-v="${n}" aria-pressed="${n === st.view}" aria-label="${esc(p.alt || `Picture ${n + 1}`)}"><img src="${photoUrl(p.id)}" alt=""></button>`).join('');

function render(dir) {
  const v = cur(), stage = $('stage'), studio = st.scene === 'studio';
  stage.dataset.scene = st.scene;
  for (const [k, c] of [['--stage', v.stage], ['--floor', mix(v.stage, 12, '#000')]]) studio ? stage.style.setProperty(k, c) : stage.style.removeProperty(k);
  $('sky').innerHTML = SKY[st.scene]();
  $('name').textContent = v.name;
  $('name').style.setProperty('--n', Math.max(3, v.name.length));
  $('full').textContent = `${v.year} ${v.name}, ${onSale(v) ? 'fixed sale price' : 'fixed price'}`;
  $('price').innerHTML = priceTag(v);
  $('yr').textContent = v.year;
  $('mi').textContent = v.miles.toLocaleString('en-US');
  $('say').textContent = $('dnote').textContent = v.sample ? 'Sample vehicle, not for sale' : '';
  $('go').textContent = 'Text to book';
  $('ask').textContent = 'Ask a question';
  $('ask').href = smsLink(question());
  $('asked').textContent = '';
  $('scenes').querySelector('.row').innerHTML = Object.entries(SCENE).map(([k, t]) => `<button type="button" class="btn" data-k="${k}" aria-pressed="${k === st.scene}">${t}</button>`).join('');
  $('angles').hidden = $('closes').hidden = v.photos.length < 2;
  $('angles').innerHTML = angles(v);
  $('closes').innerHTML = angles(v);
  $('zoom').innerHTML = v.photos.length ? photo(v, st.view) : draw(v, '590 60 400 300');
  $('dh').textContent = `About this ${v.name}`;
  $('specs').innerHTML = [['Previous owners', v.owners], ['Highway mpg', v.mpg], ['Seats', v.seats]]
    .filter(([, n]) => n !== null).map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('');
  $('notes').textContent = v.notes;
  checklist(v);
  $('sum').textContent = `${v.year} ${v.name}, ${miles(v)}, ${usd(pays(v))}${onSale(v) ? ` on sale, was ${usd(v.price)}` : ''}`;
  $('mini').innerHTML = small(v);
  $('now').textContent = `Vehicle ${st.car + 1} of ${CARS.length}: ${v.year} ${v.name}, ${usd(pays(v))} ${onSale(v) ? `fixed sale price, was ${usd(v.price)}` : 'fixed price'}, ${miles(v)}${v.photos.length > 1 ? `. Showing ${v.photos[st.view].alt || `picture ${st.view + 1}`}` : ''}`;
  compose();
  park(dir);
}

function pick(n, dir = 1) {
  n = (n + CARS.length) % CARS.length;
  if (n === st.car) return;
  st.car = n;
  st.view = 0;
  history.replaceState(null, '', '#v-' + cur().id);
  render(dir);
}
function face(n, box) {
  const len = cur().photos.length;
  if (len < 2) return;
  st.view = (n + len) % len;
  render(0);
  if (box) $(box).children[st.view].focus({ preventScroll: true });
}

/* ---------- text to book ---------- */
function compose() {
  const v = cur(), who = $('who').value.trim(), day = $('day').value, time = $('time').value;
  $('day-box').classList.toggle('empty', !day);
  let when = '';
  if (day) {
    const [y, m, d] = day.split('-').map(Number);
    when = ' on ' + new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }
  if (time) when += ' at ' + time;
  const text = `Hi TM Automotive${who ? ', this is ' + who : ''}. I'd like to book an appointment to see the ${v.year} ${v.name} at ${usd(pays(v))}${when}.`;
  $('text').textContent = text;
  $('sms').textContent = 'Text ' + shop.phone;
  $('sms').href = smsLink(text);
}
const smsLink = text => `sms:+1${shop.phone.replace(/\D/g, '').slice(-10)}${text ? '?&body=' + encodeURIComponent(text) : ''}`;
const question = () => `Hi TM Automotive. I have a question about the ${cur().year} ${cur().name} at ${usd(pays(cur()))}: `;

/* ---------- controls ---------- */
const on = (id, tag, f) => $(id).addEventListener('click', e => { const b = e.target.closest(tag); if (b) f(b); });
$('next').onclick = () => pick(st.car + 1);
$('prev').onclick = () => pick(st.car - 1, -1);
$('stage').addEventListener('keydown', e => { if (e.key === 'ArrowRight') pick(st.car + 1); if (e.key === 'ArrowLeft') pick(st.car - 1, -1); });
on('cards', 'button', b => { $('stage').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); pick(+b.dataset.n); $('name').focus({ preventScroll: true }); });
on('angles', 'button', b => face(+b.dataset.v, 'angles'));
on('closes', 'button', b => face(+b.dataset.v, 'closes'));
on('scenes', 'button', b => { st.scene = b.dataset.k; render(0); $('scenes').querySelector(`[data-k=${st.scene}]`).focus({ preventScroll: true }); });
on('types', 'button', b => { st.type = b.dataset.t; lineup(); [...$('types').children].find(x => x.dataset.t === st.type).focus({ preventScroll: true }); });
$('sort').onchange = e => { st.sort = e.target.value; lineup(); };
let grab = null;
$('lot').onpointerdown = e => { if (cur().photos.length > 1) { grab = e.clientX; $('lot').setPointerCapture(e.pointerId); e.preventDefault(); } };
$('lot').onpointermove = e => { if (grab === null) return; const d = e.clientX - grab; if (Math.abs(d) > 70) { face(st.view + (d > 0 ? 1 : -1)); grab = e.clientX; } };
$('lot').onpointerup = $('lot').onpointercancel = () => { grab = null; };
function dayProblem(day) {
  if (!day) return 'Pick a day for your visit.';
  if (day < $('day').min) return 'Pick today or a later day.';
  const [y, m, d] = day.split('-').map(Number), date = new Date(y, m - 1, d);
  return shop.days.includes(date.getDay()) ? '' : `We're closed on ${date.toLocaleDateString('en-US', { weekday: 'long' })}s. Pick another day.`;
}
/** Puts a message beside each field that needs fixing, and moves to the first one. */
function check() {
  const problems = [
    ['who', $('who').value.trim() ? '' : 'Enter your name so we know who is coming.'],
    ['day', dayProblem($('day').value)],
  ];
  for (const [id, text] of problems) {
    $(id + '-bad').textContent = text;
    $(id).setAttribute('aria-invalid', !!text);
  }
  const first = problems.find(([, text]) => text);
  if (first) $(first[0]).focus();
  return !first;
}
$('form').oninput = e => {
  const bad = $(e.target.id + '-bad');
  if (bad) { bad.textContent = ''; e.target.removeAttribute('aria-invalid'); }
  compose();
};
$('form').onsubmit = e => { e.preventDefault(); if (check()) $('sms').click(); };
$('sms').onclick = e => { if (!check()) e.preventDefault(); };
// Phones open their messaging app. Most computers can't text, so there the message is copied instead.
$('ask').onclick = async e => {
  if (matchMedia('(any-pointer: coarse)').matches) return;
  e.preventDefault();
  let copied = '';
  try { await navigator.clipboard.writeText(question()); copied = ' Your message is copied.'; } catch { /* the number is enough */ }
  $('asked').textContent = `Text us at ${shop.phone}.${copied}`;
};
$('copy').onclick = async () => {
  if (!check()) return;
  try { await navigator.clipboard.writeText($('text').textContent); $('done').textContent = 'Copied'; }
  catch { $('done').textContent = 'Could not copy. Select the message above instead.'; }
};

/* ---------- start ---------- */
try {
  const data = await api('site');
  $('proto').hidden = !DEMO;
  CARS = data.vehicles;
  shop = data.settings;
  for (const k of ['address', 'phone', 'hours']) $(k).textContent = shop[k];
  $('phone').href = smsLink();
  const today = new Date(), two = n => String(n).padStart(2, '0');
  $('day').min = `${today.getFullYear()}-${two(today.getMonth() + 1)}-${two(today.getDate())}`;
  if (CARS.length) {
    // A link to one vehicle opens on it. Everyone else starts with the car the admin put front and center.
    const linked = CARS.findIndex(c => '#v-' + c.id === location.hash);
    st.car = linked < 0 ? CARS.indexOf(frontCar(CARS, shop.front)) : linked;
    $('empty').hidden = true;
    $('site').hidden = false;
    lineup();
    render(1);
  } else $('empty').textContent = `No vehicles on the lot right now. Text ${shop.phone} to ask what's coming in.`;
} catch (e) {
  if (e.status === 401) location.href = 'admin';
  console.error(e);
  $('empty').textContent = 'The lot could not be loaded. Please refresh the page.';
}
