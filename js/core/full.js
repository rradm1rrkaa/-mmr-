/** Full screen: Safari on a tablet still knows it only under the old name, and an iPhone does not have it at all. */
const root = document.documentElement;
export const canFull = () => !!(root.requestFullscreen || root.webkitRequestFullscreen)
  && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export async function setFull(on) {
  try {
    if (on && !isFull()) await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
    if (!on && isFull()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
  } catch { /* the browser said no: the button simply stays as it was */ }
}
/** Calls `fn` now and after every change, also when the player leaves by Esc; stops by itself when the node is gone. */
export function watchFull(node, fn) {
  const names = ['fullscreenchange', 'webkitfullscreenchange'];
  const run = () => { if (!node.isConnected && node.seen) { for (const n of names) document.removeEventListener(n, run); return; }
    fn(isFull()); };
  for (const n of names) document.addEventListener(n, run);
  setTimeout(() => { node.seen = true; }, 0);
  fn(isFull());
  return node;
}
// Ctrl is a key of the game (sliding), and Ctrl+W must not close it. Chrome gives this key to the page only in full screen.
document.addEventListener('fullscreenchange', () => {
  if (isFull()) navigator.keyboard?.lock?.(['KeyW', 'KeyT', 'KeyN', 'Digit1', 'Digit2', 'Digit3']).catch(() => {});
  else navigator.keyboard?.unlock?.();
});
