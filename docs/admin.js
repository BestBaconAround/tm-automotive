import { api as call, DEMO, photoUrl } from './api.js?v=6';
import { CHECKS, ticked, TOTAL } from './checklist.js?v=6';
import { draw, NAMES } from './draw.js?v=6';
import { frontCar, pays } from './rules.js?v=6';

const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FIELDS = ['name', 'year', 'miles', 'price', 'sale', 'type', 'owners', 'mpg', 'seats', 'stage', 'notes', 'shape', 'paint'];
const BLANK = { name: '', year: new Date().getFullYear() - 5, miles: '', price: '', sale: '', type: 'Cars', owners: '', mpg: '', seats: '', stage: '#ffc933', notes: '', shape: 'sedan', paint: '#1f3fd0', visible: 1, photos: [] };
let cars = [], open = null; // open: the id being edited, or null for a new vehicle

const usd = n => '$' + n.toLocaleString('en-US');
const cost = c => usd(pays(c)) + (pays(c) < c.price ? ` on sale, was ${usd(c.price)}` : '');
const say = (box, text, bad) => { const p = box.querySelector('.msg'); p.textContent = text; p.classList.toggle('bad', !!bad); };
async function api(...request) {
  try { return await call(...request); } catch (e) {
    if (e.status === 401 && request[0] !== 'login') { show(false); throw new Error('Please sign in again.'); }
    throw e;
  }
}
/** Runs one action with its button off, and shows any problem in the given section. */
async function act(box, button, f) {
  if (button) button.disabled = true;
  try { await f(); } catch (e) { say(box, e.message, true); } finally { if (button) button.disabled = false; }
}
/** Deleting takes two presses: the first changes the button to a question, and says so to screen readers. */
function sure(button, question, box) {
  if (button.dataset.sure) return true;
  const before = button.innerHTML;
  button.dataset.sure = 1;
  button.textContent = question;
  button.classList.add('danger');
  say(box, `${question} Press the button again to delete.`);
  setTimeout(() => { if (button.isConnected) { delete button.dataset.sure; button.innerHTML = before; button.classList.remove('danger'); say(box, ''); } }, 8000);
  return false;
}

function show(signedIn) {
  $('signin').hidden = signedIn;
  $('desk').hidden = !signedIn;
  if (!signedIn) $('user').focus();
}
const checks = () => [...$('checks').querySelectorAll('input')];
const days = () => [...$('days').querySelectorAll('input')];
async function load() {
  const data = await api('admin/all');
  cars = data.vehicles;
  for (const k of ['phone', 'hours', 'address']) $(k).value = data.settings[k];
  $('live').checked = data.settings.live === '1';
  for (const box of days()) box.checked = data.settings.days.includes(box.value);
  $('lock').textContent = DEMO ? 'This is a demo. Your changes are saved only in this browser, so nobody else sees them.' : $('live').checked ? 'The site is open to anyone with the address.' : 'The site is locked. Only someone signed in here can see it.';
  front(data.settings.front);
  $('clear').hidden = !cars.some(c => c.sample);
  $('rows').innerHTML = cars.map(c => `<li class="item" data-id="${c.id}"><div class="pic" aria-hidden="true" style="background:${c.stage}">${c.photos.length ? `<img src="${photoUrl(c.photos[0].id)}" alt="">` : draw(c)}</div>
<div><b>${c.year} ${esc(c.name)}</b><br>${cost(c)}, ${c.miles.toLocaleString('en-US')} miles${c.sample ? '<br>Sample' : `<br>Checklist: ${ticked(c.checks).length} of ${TOTAL}`}${c.visible ? '' : '<br>Hidden from the site'}</div>
<div class="acts"><button data-do="edit">Edit<span class="vh"> ${c.year} ${esc(c.name)}</span></button><button data-do="delete">Delete<span class="vh"> ${c.year} ${esc(c.name)}</span></button></div></li>`).join('') || '<li>No vehicles yet.</li>';
  show(true);
}

/** Fills the front car choices, and says which car that puts on the stage right now. */
function front(choice) {
  const shown = cars.filter(c => c.visible), now = frontCar(shown, choice), picked = cars.find(c => c.id === choice);
  const option = (value, text) => `<option value="${value}">${esc(text)}</option>`;
  $('front').innerHTML = option('newest', 'The newest car') + option('price', 'The most expensive car') + option('sale', 'The car on sale, biggest savings first')
    + `<optgroup label="Always this car">${cars.map(c => option(c.id, `${c.year} ${c.name}, ${usd(pays(c))}${c.visible ? '' : ' (hidden)'}`)).join('')}</optgroup>`;
  const gone = !['newest', 'price', 'sale'].includes(choice) && !picked;
  $('front').value = gone ? 'price' : choice;
  const why = gone ? 'The car you picked was deleted, so the most expensive one is shown. '
    : picked && !picked.visible ? 'The car you picked is hidden, so the most expensive one is shown. '
    : choice === 'sale' && !shown.some(c => pays(c) < c.price) ? 'Nothing is on sale, so the most expensive car is shown. To start a sale, edit a vehicle and fill in its sale price. ' : '';
  $('front-now').textContent = now ? `${why}Front and center now: ${now.year} ${now.name}, ${cost(now)}.` : 'No vehicles are on the site.';
}

/* ---------- one vehicle ---------- */
function preview() {
  $('preview').style.background = $('stage').value;
  $('preview').innerHTML = draw({ shape: $('shape').value, paint: $('paint').value });
}
function edit(id) {
  open = id;
  const c = cars.find(c => c.id === id) || BLANK;
  $('title').textContent = id ? `Edit ${c.year} ${c.name}` : 'Add a vehicle';
  for (const f of FIELDS) $(f).value = c[f] ?? '';
  // Saving a sample makes it a real vehicle, so its made-up ticks are not carried over.
  const has = c.sample ? [] : ticked(c.checks);
  for (const box of checks()) box.checked = has.includes(box.value);
  $('checks-hint').textContent = `${c.sample ? "This is a sample, so its ticks aren't real. Saving it makes it a real vehicle, starting with empty boxes. " : ''}Tick only what has really been checked on this vehicle. Shoppers see which boxes are ticked and which aren't.`;
  $('visible').checked = !!c.visible;
  $('list').hidden = $('shop').hidden = $('front-box').hidden = true;
  $('edit').hidden = false;
  $('pictures').hidden = !id;
  say($('vehicle'), id ? '' : 'Save first, then you can add pictures.');
  say($('pictures'), '');
  pictures(c);
  preview();
  scrollTo(0, 0);
  $('title').focus();
}
const pictures = c => {
  $('photos').innerHTML = c.photos.map((p, n) => `<li data-id="${p.id}"><img src="${photoUrl(p.id)}" alt="${esc(p.alt || `Picture ${n + 1}, not described yet`)}"><label>Description of picture ${n + 1}<input maxlength="150" value="${esc(p.alt || '')}"></label><div class="acts">${n ? `<button data-do="first">Make first<span class="vh">, picture ${n + 1}</span></button>` : ''}<button data-do="delete">Delete<span class="vh"> picture ${n + 1}</span></button></div></li>`).join('');
};
function close() {
  $('edit').hidden = true;
  $('list').hidden = $('shop').hidden = $('front-box').hidden = false;
  $('top').focus();
}

/** Shrinks a picture to fit the database, and notes whether its background has been removed. */
async function shrink(file) {
  let img;
  try { img = await createImageBitmap(file); } catch { throw new Error(`${file.name} could not be opened. Try saving it as a JPG first.`); }
  for (let side = 1600; side >= 500; side *= .8) {
    const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 128) clear++;
    const cut = clear > d.length / 4 * .02;
    // Safari cannot write WebP and hands back a PNG, so ordinary photos fall back to JPG there.
    const make = type => new Promise(r => c.toBlob(r, type, .85));
    let blob = await make('image/webp');
    if (blob.type !== 'image/webp' && !cut) blob = await make('image/jpeg');
    if (blob.size < 1_800_000) return { blob, w: c.width, h: c.height, cut: cut ? 1 : 0 };
  }
  throw new Error(`${file.name} is too large.`);
}

/* ---------- buttons ---------- */
$('login').onsubmit = e => {
  e.preventDefault();
  act($('login'), e.submitter, async () => {
    await api('login', 'POST', { user: $('user').value.trim(), password: $('password').value });
    $('password').value = '';
    say($('login'), '');
    await load();
    $('top').focus();
  });
};
$('logout').onclick = e => act($('list'), e.target, async () => { await api('logout', 'POST'); close(); show(false); });
$('add').onclick = () => edit(null);
$('back').onclick = close;
$('rows').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.closest('.item').dataset.id;
  if (b.dataset.do === 'edit') return edit(id);
  if (sure(b, 'Delete for good?', $('list'))) act($('list'), b, async () => { await api('admin/vehicles/' + id, 'DELETE'); await load(); say($('list'), 'Vehicle deleted.'); $('top').focus(); });
};
$('clear').onclick = e => { if (sure(e.target, 'Remove every sample?', $('list'))) act($('list'), e.target, async () => { await api('admin/samples', 'DELETE'); await load(); say($('list'), 'Samples removed.'); $('top').focus(); }); };
$('vehicle').oninput = preview;
$('vehicle').onsubmit = e => {
  e.preventDefault();
  act($('vehicle'), e.submitter, async () => {
    const v = Object.fromEntries(FIELDS.map(f => [f, $(f).value]));
    v.checks = checks().filter(b => b.checked).map(b => b.value).join();
    v.visible = $('visible').checked;
    const isNew = !open, id = open || (await api('admin/vehicles', 'POST', v)).id;
    if (!isNew) await api('admin/vehicles/' + id, 'PUT', v);
    open = id; // so a failed refresh cannot make the next Save add it twice
    await load();
    edit(id);
    say($('vehicle'), isNew ? 'Saved. Add its pictures below.' : 'Saved.');
  });
};
$('files').onchange = async e => {
  const files = [...e.target.files], id = open, problems = [];
  e.target.value = '';
  $('files').disabled = true;
  for (const [n, f] of files.entries()) {
    say($('pictures'), `Adding picture ${n + 1} of ${files.length}`);
    try {
      const { blob, w, h, cut } = await shrink(f);
      await api(`admin/vehicles/${id}/photos?w=${w}&h=${h}&cut=${cut}`, 'POST', blob);
    } catch (err) { problems.push(err.message); }
  }
  $('files').disabled = false;
  await act($('pictures'), null, async () => {
    await load();
    if (open === id) pictures(cars.find(c => c.id === id));
    say($('pictures'), problems.length ? problems.join(' ') : 'Pictures added.', problems.length);
  });
};
$('photos').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const pic = 'admin/photos/' + encodeURIComponent(b.closest('li').dataset.id);
  if (b.dataset.do === 'delete' && !sure(b, 'Delete picture?', $('pictures'))) return;
  act($('pictures'), b, async () => {
    await (b.dataset.do === 'delete' ? api(pic, 'DELETE') : api(pic + '/first', 'POST'));
    await load();
    pictures(cars.find(c => c.id === open));
    say($('pictures'), 'Saved.');
  });
};
$('photos').onchange = e => {
  const id = e.target.closest('li').dataset.id, alt = e.target.value;
  act($('pictures'), null, async () => {
    await api('admin/photos/' + encodeURIComponent(id), 'PUT', { alt });
    await load();
    say($('pictures'), 'Description saved.');
  });
};
$('front-form').onsubmit = e => {
  e.preventDefault();
  act($('front-form'), e.submitter, async () => {
    await api('admin/front', 'PUT', { front: $('front').value });
    await load();
    say($('front-form'), 'Saved.');
  });
};
$('settings').onsubmit = e => {
  e.preventDefault();
  act($('settings'), e.submitter, async () => {
    await api('admin/settings', 'PUT', { phone: $('phone').value, hours: $('hours').value, address: $('address').value, days: days().filter(b => b.checked).map(b => b.value).join(''), live: $('live').checked });
    await load();
    say($('settings'), 'Saved.');
  });
};

$('checks').insertAdjacentHTML('beforeend', CHECKS.map(g => `<div role="group" aria-label="${g.title}"><b>${g.title}</b>${g.items.map(([id, label]) =>
  `<label class="check"><input type="checkbox" value="${id}"> ${label}</label>`).join('')}</div>`).join(''));
$('shape').innerHTML = Object.entries(NAMES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('demo').hidden = !DEMO;
$('live').closest('label').hidden = DEMO;
load().catch(e => { if ($('signin').hidden) { show(false); say($('login'), e.message, true); } });
