// Fills in the shared checklist, and remembers a shopper's ticks in their own browser.
import { CHECKS } from './checklist.js?v=6';

const KEY = 'guide-ticks', $ = i => document.getElementById(i);
$('car-list').innerHTML = CHECKS.map(g => `<h3>${g.title}</h3><ul class="ticks">${g.items.map(([id, label, how]) =>
  `<li><label><input type="checkbox" value="${id}"><b>${label}</b></label><p>${how}</p></li>`).join('')}</ul>`).join('');

const boxes = [...document.querySelectorAll('.ticks input')];
const count = () => { $('ticked').textContent = `${boxes.filter(b => b.checked).length} of ${boxes.length} checked`; };
let saved = [];
try { saved = (localStorage.getItem(KEY) || '').split(','); } catch { /* storage is blocked, so ticks last until the page closes */ }
for (const b of boxes) b.checked = saved.includes(b.value);
count();
function save() {
  const on = boxes.filter(b => b.checked).map(b => b.value).join();
  try { on ? localStorage.setItem(KEY, on) : localStorage.removeItem(KEY); } catch { /* see above */ }
  count();
}
$('policy').addEventListener('change', save);
$('reset').onclick = () => { for (const b of boxes) b.checked = false; save(); };
$('print').onclick = () => print();
$('tools').hidden = false;
