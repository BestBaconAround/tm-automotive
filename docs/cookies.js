// The cookie notice. The site sets no tracking cookies, so there is nothing to accept or refuse.
// If analytics or ads are ever added, this must become a real choice, made before they load.
const KEY = 'cookie-notice-seen';
const box = document.getElementById('cookies'), opener = document.getElementById('cookies-open');
box.innerHTML = `<h2>Cookies on this site</h2>
<p>We don't use tracking or advertising cookies. Your browser only saves what the site needs to work, such as closing this notice.</p>
<div class="row"><button class="cta" type="button">Got it</button><a href="privacy.html#cookies-used">What is saved</a></div>`;
let seen = false;
try { seen = !!localStorage.getItem(KEY); } catch { /* storage is blocked, so the notice shows each time */ }
box.hidden = seen;
box.querySelector('button').onclick = () => {
  try { localStorage.setItem(KEY, '1'); } catch { /* see above */ }
  box.hidden = true;
  if (box.dataset.opened) opener.focus();
};
opener.onclick = () => { box.dataset.opened = 1; box.hidden = false; box.querySelector('button').focus(); };
