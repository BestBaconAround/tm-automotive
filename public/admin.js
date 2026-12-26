import { draw, NAMES } from '/draw.js';

const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FIELDS = ['name', 'year', 'miles', 'price', 'type', 'owners', 'mpg', 'seats', 'stage', 'notes', 'shape', 'paint'];
const BLANK = { name: '', year: new Date().getFullYear() - 5, miles: '', price: '', type: 'Cars', owners: '', mpg: '', seats: '', stage: '#ffc933', notes: '', shape: 'sedan', paint: '#1f3fd0', visible: 1, photos: [] };
let cars = [], open = null; // open: the id being edited, or null for a new vehicle

const say = (box, text, bad) => { const p = box.querySelector('.msg'); p.textContent = text; p.classList.toggle('bad', !!bad); };
async function api(path, method = 'GET', body, raw) {
  let r;
  try { r = await fetch('/api/' + path, { method, body: raw ? body : body && JSON.stringify(body) }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== 'login') { show(false); throw new Error('Please sign in again.'); }
  if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}
/** Runs one action with its button off, and shows any problem in the given section. */
async function act(box, button, f) {
  if (button) button.disabled = true;
  try { await f(); } catch (e) { say(box, e.message, true); } finally { if (button) button.disabled = false; }
}
/** Deleting takes two presses: the first changes the button to a question. */
function sure(button, question) {
  if (button.dataset.sure) return true;
  const before = button.textContent;
  button.dataset.sure = 1;
  button.textContent = question;
  button.classList.add('danger');
  setTimeout(() => { if (button.isConnected) { delete button.dataset.sure; button.textContent = before; button.classList.remove('danger'); } }, 4000);
  return false;
}

function show(signedIn) {
  $('signin').hidden = signedIn;
  $('desk').hidden = !signedIn;
  if (!signedIn) $('user').focus();
}
async function load() {
  const data = await api('admin/all');
  cars = data.vehicles;
  for (const k of ['phone', 'hours', 'address']) $(k).value = data.settings[k];
  $('live').checked = data.settings.live === '1';
  $('lock').textContent = $('live').checked ? 'The site is open to anyone with the address.' : 'The site is locked. Only someone signed in here can see it.';
  $('clear').hidden = !cars.some(c => c.sample);
  $('rows').innerHTML = cars.map(c => `<div class="item" data-id="${c.id}"><div class="pic" style="background:${c.stage}">${c.photos.length ? `<img src="/photo/${c.photos[0].id}" alt="">` : draw(c)}</div>
<div><b>${c.year} ${esc(c.name)}</b><br>$${c.price.toLocaleString('en-US')}, ${c.miles.toLocaleString('en-US')} miles${c.sample ? '<br>Sample' : ''}${c.visible ? '' : '<br>Hidden from the site'}</div>
<div class="acts"><button data-do="edit">Edit</button><button data-do="delete">Delete</button></div></div>`).join('') || '<p>No vehicles yet.</p>';
  show(true);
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
  $('visible').checked = !!c.visible;
  $('list').hidden = $('shop').hidden = true;
  $('edit').hidden = false;
  $('pictures').hidden = !id;
  say($('vehicle'), id ? '' : 'Save first, then you can add pictures.');
  say($('pictures'), '');
  pictures(c);
  preview();
  scrollTo(0, 0);
}
const pictures = c => {
  $('photos').innerHTML = c.photos.map((p, n) => `<figure data-id="${p.id}"><img src="/photo/${p.id}" alt="Picture ${n + 1}"><div class="acts">${n ? '<button data-do="first">Make first</button>' : ''}<button data-do="delete">Delete</button></div></figure>`).join('');
};
function close() {
  $('edit').hidden = true;
  $('list').hidden = $('shop').hidden = false;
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
  if (sure(b, 'Delete for good?')) act($('list'), b, async () => { await api('admin/vehicles/' + id, 'DELETE'); await load(); say($('list'), 'Vehicle deleted.'); });
};
$('clear').onclick = e => { if (sure(e.target, 'Remove every sample?')) act($('list'), e.target, async () => { await api('admin/samples', 'DELETE'); await load(); say($('list'), 'Samples removed.'); }); };
$('vehicle').oninput = preview;
$('vehicle').onsubmit = e => {
  e.preventDefault();
  act($('vehicle'), e.submitter, async () => {
    const v = Object.fromEntries(FIELDS.map(f => [f, $(f).value]));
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
      await api(`admin/vehicles/${id}/photos?w=${w}&h=${h}&cut=${cut}`, 'POST', blob, true);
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
  const pic = 'admin/photos/' + b.closest('figure').dataset.id;
  if (b.dataset.do === 'delete' && !sure(b, 'Delete picture?')) return;
  act($('pictures'), b, async () => {
    await (b.dataset.do === 'delete' ? api(pic, 'DELETE') : api(pic + '/first', 'POST'));
    await load();
    pictures(cars.find(c => c.id === open));
    say($('pictures'), 'Saved.');
  });
};
$('settings').onsubmit = e => {
  e.preventDefault();
  act($('settings'), e.submitter, async () => {
    await api('admin/settings', 'PUT', { phone: $('phone').value, hours: $('hours').value, address: $('address').value, live: $('live').checked });
    await load();
    say($('settings'), 'Saved.');
  });
};

$('shape').innerHTML = Object.entries(NAMES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
load().catch(e => { if ($('signin').hidden) { show(false); say($('login'), e.message, true); } });
