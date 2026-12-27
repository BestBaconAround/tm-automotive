// One way to load and save, whichever place the site is running:
// on GitHub Pages there is no server, so demo.js keeps everything in this browser instead.
export const DEMO = location.hostname.endsWith('.github.io');
const demo = DEMO && await import('./demo.js?v=6');

export const photoUrl = id => (demo ? demo.photoUrl(id) : `photo/${id}`);

/** `body` is sent as JSON, or untouched when it is a picture. Throws an error with a `status` and a readable message. */
export async function api(path, method = 'GET', body) {
  if (demo) return demo.handle(path, method, body);
  let r;
  try { r = await fetch('api/' + path, { method, body: body && !(body instanceof Blob) ? JSON.stringify(body) : body }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: r.status });
  return data;
}
