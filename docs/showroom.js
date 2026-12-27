// The optional 3D showroom, made in Spline. Nothing 3D is downloaded until someone presses the button,
// and the button stays hidden in browsers that cannot draw it.
const VIEWER = 'https://cdn.spline.design/@splinetool/viewer@2.0.259/build/spline-viewer.js';
const SCENE = 'https://prod.spline.design/x3OZp62-PE51OQbc/scene.splinecode';
const PATIENCE = 45_000;

const $ = i => document.getElementById(i);
const room = $('room'), say = $('room-say');

function canDraw() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

let visit = 0, timer;
async function enter() {
  const mine = ++visit, current = () => mine === visit;
  say.textContent = 'Loading the 3D showroom…';
  room.showModal();
  const fail = why => {
    if (!current()) return;
    console.error('3D showroom', why);
    clearTimeout(timer);
    clear();
    say.textContent = 'The 3D showroom could not be loaded here. Every vehicle is still on the main page.';
  };
  timer = setTimeout(() => fail('timed out'), PATIENCE);
  try {
    await import(VIEWER);
    if (!current()) return;
    const viewer = document.createElement('spline-viewer');
    // The scene was published for WebGPU, which many browsers lack. This asks for ordinary WebGL instead.
    // Only the full viewer build obeys it: spline-viewer.webgl.js shows a "requires WebGPU" notice.
    viewer.setAttribute('renderer', 'webgl');
    viewer.setAttribute('loading', 'eager');
    viewer.addEventListener('load-complete', () => {
      if (!current() || !viewer.isConnected) return viewer.unload(); // closed while it was loading
      clearTimeout(timer);
      say.textContent = '';
    });
    viewer.setAttribute('url', SCENE);
    $('room-view').replaceChildren(viewer);
  } catch (e) { fail(e); }
}

// Removing the viewer is not enough: Spline would keep drawing unseen and drain the battery.
// unload() is not in its documentation, so check that it still works before changing the viewer version.
function clear() {
  $('room-view').querySelector('spline-viewer')?.unload();
  $('room-view').replaceChildren();
}
function leave() { visit++; clearTimeout(timer); clear(); }
room.addEventListener('cancel', leave);
room.addEventListener('close', leave);
$('room-close').onclick = () => { leave(); room.close(); };
$('show3d').onclick = enter;
$('show3d').hidden = !canDraw();
