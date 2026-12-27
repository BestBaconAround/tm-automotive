// The cookie notice. The site sets no tracking cookies, so there is nothing to accept or refuse.
// If analytics or ads are ever added, this must become a real choice, made before they load.
const KEY = 'cookie-notice-seen';
const box = document.getElementById('cookies'), opener = document.getElementById('cookies-open');
box.innerHTML = `<p>No tracking or ad cookies. <a href="privacy.html#cookies-used">What is saved</a></p><button class="btn" type="button">Got it</button>`;
let seen = false;
try { seen = !!localStorage.getItem(KEY); } catch { /* storage is blocked, so the notice shows each time */ }
box.hidden = seen;
box.querySelector('button').onclick = () => {
  try { localStorage.setItem(KEY, '1'); } catch { /* see above */ }
  box.hidden = true;
  if (box.dataset.opened) opener.focus();
};
opener.onclick = () => { box.dataset.opened = 1; box.hidden = false; box.querySelector('button').focus(); };
