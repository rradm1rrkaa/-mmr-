import { input } from '../core/input.js';
import { view } from '../core/view.js';
import { save } from '../core/save.js';
import { app } from '../core/app.js';
import { dist, damp, angleDiff } from '../core/util.js';
import { C } from '../art/palette.js';

/** Turns the state of the devices into the wishes of the hero. */
export function readControls(w) {
  const h = w.me, i = input, atLadder = w.ladderAt(h.x, h.y - 22), slots = ['w1', 'w2', 'w3'];
  const c = {
    left: i.down('left'), right: i.down('right'), up: i.down('up'), down: i.down('down'), jump: i.pressed('jump') || (i.pressed('up')
      && !atLadder && i.device !== 'pad'),
    jumpHeld: i.down('jump') || (i.down('up') && !atLadder), dash: i.pressed('dash'),
      // On a phone the thumb pulled down on the run means the same as the button.
      slide: i.pressed('slide') || (i.device === 'touch' && i.pressed('down') && Math.abs(i.stick.x) > 0.35), slideHeld: i.down('slide'),
      use: i.pressed('use'), useHeld: i.down('use'),
      fire: i.down('fire'), ult: i.pressed('ult'), ult2: i.pressed('ult2'),
    item: i.pressed('item'), nextItem: i.pressed('nextItem'), board: i.pressed('board'), slot: slots.findIndex(s => i.pressed(s)),
      wheel: i.wheel || (i.pressed('swap') ? 1 : 0), hands: i.pressed('hands'), aim: null,
  };
  if (i.stick.x) { c.left = i.stick.x < -0.3; c.right = i.stick.x > 0.3; }
  if (Math.abs(i.stick.y) > 0.5) { c.down = i.stick.y > 0.5; c.up = i.stick.y < -0.5; }
  if (i.device === 'keys' && i.mouse.seen && !save.settings.autoAim) {
    const x = w.cam.x + i.mouse.x / view.S, y = w.cam.y + i.mouse.y / view.S;
    c.aim = { x: x - h.x, y: y - h.muzzleY };
  } else if (i.aim) c.aim = i.aim;
  else c.aim = autoAim(w, h, i.device === 'keys' ? 260 : 330);
  c.keepAim = !!c.aim;
  return c;
}
/** For touch, gamepad and the "help me aim" setting: the nearest visible enemy, preferring the side we face. */
export function autoAim(w, h, r) {
  let best = null, d0 = r;
  for (const f of w.targets(h.team)) {
    if (f.soft && f.kind !== 'mine') continue;
    const d = dist(h.x, h.y - 30, f.x, f.y - f.h / 2) * ((f.x - h.x) * h.dir < 0 ? 1.35 : 1);
    if (d < d0 && w.clear(h.x, h.muzzleY, f.x, f.y - f.h / 2)) { d0 = d; best = f; }
  }
  if (!best) { h.softAim = undefined; return null; }
  const a = Math.atan2(best.y - best.h / 2 - h.muzzleY, best.x - h.x);
  h.softAim = h.softAim === undefined ? a : h.softAim + angleDiff(h.softAim, a) * (1 - damp(1, 0, 18, 1 / 60));
  return { x: Math.cos(h.softAim), y: Math.sin(h.softAim), target: best };
}
let spin = 0;
export function crosshair(w, st) {
  const cv = view.cv, on = input.device === 'keys' && input.mouse.seen && !w.peace && !w.me?.bare && !save.settings.autoAim;
  cv.classList.toggle('aim', on);
  if (!on || !w.me || w.me.gone) return;
  const m = view.cx, k = Math.max(2, Math.round(view.dpr * 2)), x = Math.round(input.mouse.x), y = Math.round(input.mouse.y),
    g = (4 + w.me.recoil * 4) * k;
  spin = app.time;
  for (const [c, o] of [[C.line, k], [w.me.arms.ammo > 0 ? C.lemon : C.red, 0]]) {
    m.fillStyle = c;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.fillRect(x + a * g - (a ? (a < 0 ? 4 * k : 0) : k / 2) - o / 2,
      y + b * g - (b ? (b < 0 ? 4 * k : 0) : k / 2) - o / 2, (a ? 4 * k : k) + o, (b ? 4 * k : k) + o);
  }
  m.fillStyle = C.lemon;
  m.fillRect(x - k / 2, y - k / 2, k, k);
  return st && spin;
}
