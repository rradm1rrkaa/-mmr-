import { Px, makeCanvas } from './paint.js';
import { putHat } from './gear.js';
import { C, dark } from './palette.js';

/** Pictures for scenes where the camera stands close. Everything is measured in units; `k` is how many screen pixels one unit takes. */

/** A small sheet of pixels that is painted anew every frame. */
export class Slate {
  constructor(w, h) {
    this.q = new Px(w, h);
    this.cv = makeCanvas(w, h);
    this.cx = this.cv.getContext('2d');
    this.im = this.cx.createImageData(w, h);
    this.px = new Uint32Array(this.im.data.buffer);
  }
  clear() { this.q.d.fill(0); this.q.over = false; return this.q; }
  /** Puts the sheet on the screen with its corner at (x, y). */
  draw(m, x, y, k) {
    this.px.set(this.q.d);
    this.cx.putImageData(this.im, 0, 0);
    m.imageSmoothingEnabled = false;
    m.drawImage(this.cv, Math.round(x * k), Math.round(y * k), this.cv.width * k, this.cv.height * k);
  }
}

/** The raised arms of the jump frame, in rows of the PNG sets: on the bench real moving arms take their place. */
const ARMS = [[41, 40, 45, 39.5, 46.5, 36, 46.5, 30, 56, 30, 56, 50, 41, 50], [23, 40, 19, 39.5, 17.5, 36, 17.5, 30, 8, 30, 8, 50, 23, 50]],
  /** The punk's cheeks are as wide as his hands, so there the cut stops lower. */
  SHORT = [[41, 40, 45, 39.5, 44.5, 36, 56, 36, 56, 50, 41, 50], [23, 40, 19, 39.5, 19.5, 36, 8, 36, 8, 50, 23, 50]];
/**
 * A figure of any size and turn. (x, y) is the point between the feet, `rot` turns around it, `pivot` lifts the centre of the turn.
 * The picture itself is never redrawn; `noArm` only leaves out the arm that is drawn separately.
 */
export function person(m, sh, frame, { x, y, k, rot = 0, flip = false, hat = '', pivot = 0, sx = 1, sy = 1, noArm = false, alpha = 1 }) {
  const src = sh.sets ? sh.on[Math.floor(performance.now() / 260) % Math.max(1, sh.on.length)] : sh, im = src?.art[frame] || src?.art.idle;
  if (!im) return;
  m.save();
  m.globalAlpha = alpha;
  m.translate(Math.round(x * k), Math.round((y - pivot) * k));
  m.rotate(rot);
  m.scale((flip ? -1 : 1) * sx, sy);
  m.translate(0, pivot * k);
  m.imageSmoothingEnabled = src.unit > k || !!(rot % (Math.PI / 2)) || sx !== 1 || sy !== 1;
  m.imageSmoothingQuality = 'high';
  m.save();
  if (noArm) {
    m.beginPath();
    m.rect(-40 * k, -120 * k, 80 * k, 130 * k);
    for (const a of src.head('jump').w < 18 ? SHORT : ARMS) { for (let i = 0; i < a.length;
      i += 2) m[i ? 'lineTo' : 'moveTo']((a[i] - 32) * k, (a[i + 1] - 79) * k);
      m.closePath(); }
    m.clip('evenodd');
  }
  m.drawImage(im, -32 * k, -src.base * k, 64 * k, src.h * k);
  m.restore();
  if (hat) putHat(hat)(m, k, { head: src.head(src.art[frame] ? frame : 'idle') });
  m.restore();
}

const seen = new Map();
/** Colours of the sleeve and of the hand, taken from the hero himself. */
export function sleeve(sh) {
  const src = sh.sets ? sh.sets[0] : sh;
  if (src.spec) return { arm: src.spec.sleeve || src.spec.top, hand: src.spec.gloves || src.spec.skin };
  if (seen.has(src.id)) return seen.get(src.id);
  const im = src.art.idle;
  if (!im) return { arm: '#4a5284', hand: C.skin };
  const cv = makeCanvas(1, 1), cx = cv.getContext('2d', { willReadFrequently: true }), up = src.ny ? 16 : 0;
  // The lightest of a few spots: the outline is dark and would spoil the average.
  const look = spots => { let best = null, top = -1; for (const [ax, ay] of spots) { cx.clearRect(0, 0, 1, 1); cx.drawImage(im, ax * 8,
    (ay + up) * 8, 8, 8, 0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data, v = d[0] + d[1] + d[2]; if (d[3] > 200 && v > top) { top = v; best = d; } }
  return best ? `#${[0, 1, 2].map(i => best[i].toString(16).padStart(2, '0')).join('')}` : null; };
  const out = { arm: look([[21, 52], [22, 53], [21, 55], [42, 53], [43, 55]]) || '#4a5284', hand: look([[20, 59], [21, 60], [43, 59], [44,
    60]]) || C.skin };
  seen.set(src.id, out);
  return out;
}

/** An arm of two bones from the shoulder to the bar; the elbow goes out to the side of the feet. */
export function reach(q, x0, y0, x1, y1, bone, colors) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.max(1, Math.hypot(dx, dy)), a = Math.min(1, d / (bone * 2)), side = Math.sqrt(Math.max(0,
    1 - a * a)) * bone;
  const ex = x0 + dx / 2 - dy / d * side, ey = y0 + dy / 2 + dx / d * side, lo = dark(colors.arm, 0.28);
  for (const [w, c] of [[9, C.line], [7, colors.arm]]) q.l(x0, y0, ex, ey, c, w).l(ex, ey, x1, y1, c, w);
  q.l(x0 + 2, y0, ex + 2, ey, lo, 2).l(ex + 2, ey, x1 + 2, y1, lo, 2);
  q.rr(x1 - 4, y1 - 4, 8, 8, C.line).rr(x1 - 3, y1 - 3, 6, 6, colors.hand);
}

const PLATE = { 25: [15, '#c23b47'], 20: [14, '#3f6fd8'], 15: [12, '#d4b02c'], 10: [10, '#2f9089'], 5: [8, '#dfe8f4'], 2.5: [6,
  '#8a4650'] };
/** The bar seen from its end: discs one behind another, the lightest in front, like on a real bar. */
export function barbell(q, x, y, list) {
  const far = list.length;
  q.l(x + far * 2 + 5, y - far - 3, x - 3, y + 1, C.line, 4).l(x + far * 2 + 5, y - far - 3, x - 3, y + 1, C.mist, 2);
  list.forEach((p, i) => {
    const [r, c] = PLATE[p], n = far - 1 - i, X = x + n * 2 + 1, Y = y - n;
    q.e(X, Y, r + 1, r + 1, C.line).e(X, Y, r, r, c).e(X, Y, r - 2, r - 2, dark(c, 0.16)).e(X - 1, Y - 1, r - 4, r - 4, c).e(X, Y, 3.5,
      3.5, C.line);
  });
  q.e(x, y, 3.5, 3.5, C.line).e(x, y, 2.5, 2.5, C.frost).p(x - 1, y - 1, C.white);
}
