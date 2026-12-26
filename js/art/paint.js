import { C, mix } from './palette.js';
import { hash } from '../core/util.js';

const u32 = new Map();
/** '#rrggbb' or '#rrggbbaa' to the little-endian word ImageData uses. */
export function word(c) {
  let v = u32.get(c);
  if (v === undefined) {
    const n = parseInt(c.slice(1, 7), 16), a = c.length > 7 ? parseInt(c.slice(7, 9), 16) : 255;
    v = ((a << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0;
    u32.set(c, v);
  }
  return v;
}
const unword = v => `#${((v & 255) << 16 | v & 0xff00 | (v >>> 16) & 255).toString(16).padStart(6, '0')}`;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

export function makeCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  return cv;
}

/** A tiny pixel-art painter: every drawing in the game that is not a PNG goes through it. */
export class Px {
  constructor(w, h) {
    this.w = Math.round(w);
    this.h = Math.round(h);
    this.d = new Uint32Array(this.w * this.h);
    this.over = false;
  }
  /** While on, paint lands only on pixels that are already filled: used for shading. */
  atop(on = true) { this.over = on; return this; }
  p(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = y * this.w + x;
    if (this.over && !this.d[i]) return this;
    this.d[i] = c ? word(c) : 0;
    return this;
  }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[y * this.w + x] !== 0; }
  at(x, y) { return this.has(x, y) ? unword(this.d[y * this.w + x]) : null; }
  r(x, y, w, h, c) {
    for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) this.p(i, j, c);
    return this;
  }
  /** Rectangle with the corner pixels cut off: the softest corner pixel art has. */
  rr(x, y, w, h, c, k = 1) {
    for (let j = 0; j < h; j++) {
      const cut = Math.max(0, k - Math.min(j, h - 1 - j));
      this.r(x + cut, y + j, w - cut * 2, 1, c);
    }
    return this;
  }
  e(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.p(x, y, c);
      }
    }
    return this;
  }
  l(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (t <= 1) this.p(Math.round(x), Math.round(y), c);
      else this.r(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c);
    }
    return this;
  }
  poly(pts, c) {
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < pts.length; i += 2) { y0 = Math.min(y0, pts[i]); y1 = Math.max(y1, pts[i]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = [], sy = y + 0.5;
      for (let i = 0; i < pts.length; i += 2) {
        const j = (i + 2) % pts.length, ay = pts[i + 1], by = pts[j + 1];
        if ((ay <= sy) !== (by <= sy)) xs.push(pts[i] + (sy - ay) / (by - ay) * (pts[j] - pts[i]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) this.r(Math.round(xs[k]), y, Math.round(xs[k + 1]) - Math.round(xs[k]), 1, c);
    }
    return this;
  }
  /** Vertical gradient through a list of colours with ordered dithering between the bands. */
  grad(x, y, w, h, cols, soft = 0.6) {
    for (let j = 0; j < h; j++) {
      const f = j / h * (cols.length - 1), k = Math.floor(f), t = (f - k - 0.5) / soft + 0.5;
      for (let i = 0; i < w; i++) this.p(x + i, y + j, cols[Math.min(cols.length - 1, k + (t > bayer(x + i, y + j) ? 1 : 0))]);
    }
    return this;
  }
  /** Random specks: snow glitter, wood grain, dirt. */
  speck(x, y, w, h, c, density, seed = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (hash(x + i, y + j, seed) < density) this.p(x + i, y + j, c);
    return this;
  }
  /** Checker dither over an area with the given density 0..1. */
  dith(x, y, w, h, c, density = 0.5) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bayer(x + i, y + j) < density) this.p(x + i, y + j, c);
    return this;
  }
  /** Mix the pixels already there with a colour. */
  tint(x, y, w, h, c, t) {
    for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, y + h); j++) {
      for (let i = Math.max(0, Math.round(x)); i < Math.min(this.w, x + w); i++) {
        const k = j * this.w + i;
        if (this.d[k]) this.d[k] = word(mix(unword(this.d[k]), c, t));
      }
    }
    return this;
  }
  /** Light from the upper left: bright rim there, shade at the lower right. */
  bevel(depth = 2, lit = 0.22, shade = 0.28) {
    const src = this.d.slice(), solid = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x] !== 0;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (!src[i]) continue;
        if (!solid(x + depth, y) || !solid(x, y + depth)) this.d[i] = word(mix(unword(src[i]), C.line, shade));
        else if (!solid(x - 1, y) || !solid(x, y - 1)) this.d[i] = word(mix(unword(src[i]), C.white, lit));
      }
    }
    return this;
  }
  out(c = C.line) {
    const src = this.d.slice(), v = word(c);
    const solid = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x] !== 0;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!src[y * this.w + x] && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) this.d[y * this.w + x] = v;
      }
    }
    return this;
  }
  /** Snow settles on every surface that looks up. */
  snow(depth = 3, seed = 1, from = 0, to = this.w) {
    const src = this.d.slice();
    for (let x = Math.max(0, from); x < Math.min(this.w, to); x++) {
      for (let y = 0; y < this.h; y++) {
        if (!src[y * this.w + x]) continue;
        const n = depth + Math.round(hash(x >> 1, 0, seed) * 1.6 - 0.6);
        for (let k = -1; k < n; k++) this.p(x, y + k, k < 1 ? C.white : k < n - 1 ? C.snow : C.frost);
        break;
      }
    }
    return this;
  }
  blit(src, ox, oy, flip = false) {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const v = src.d[y * src.w + (flip ? src.w - 1 - x : x)], X = Math.round(ox) + x, Y = Math.round(oy) + y;
        if (v && X >= 0 && Y >= 0 && X < this.w && Y < this.h && !(this.over && !this.d[Y * this.w + X])) this.d[Y * this.w + X] = v;
      }
    }
    return this;
  }
  canvas() {
    const cv = makeCanvas(this.w, this.h), cx = cv.getContext('2d');
    const im = cx.createImageData(this.w, this.h);
    new Uint32Array(im.data.buffer).set(this.d);
    cx.putImageData(im, 0, 0);
    return cv;
  }
}

const store = new Map();
/** Paint once, reuse forever. */
export function sprite(key, w, h, draw, post) {
  let cv = store.get(key);
  if (!cv) {
    const px = new Px(w, h);
    draw(px);
    cv = px.canvas();
    post?.(cv.getContext('2d'));
    store.set(key, cv);
  }
  return cv;
}

/** Soft round light used by the light map and by glows. */
export function lamp(color, size = 64) {
  const key = `lamp:${color}:${size}`;
  let cv = store.get(key);
  if (!cv) {
    cv = makeCanvas(size, size);
    const cx = cv.getContext('2d'), g = cx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    const [r, gr, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    for (const [at, a] of [[0, 1], [0.22, 0.74], [0.5, 0.3], [0.78, 0.07], [1, 0]]) g.addColorStop(at, `rgba(${r},${gr},${b},${a})`);
    cx.fillStyle = g;
    cx.fillRect(0, 0, size, size);
    store.set(key, cv);
  }
  return cv;
}

const rims = new Map();
/** The same picture with a bright rim: the one sign of danger on the road of the runner. */
export function rim(im, color = '#ff4a5a') {
  if (!rims.has(im)) {
    const cv = makeCanvas(im.width + 6, im.height + 6), cx = cv.getContext('2d');
    for (const [a, b] of [[0, 3], [6, 3], [3, 0], [3, 6], [1, 1], [5, 1], [1, 5], [5, 5]]) cx.drawImage(im, a, b);
    cx.globalCompositeOperation = 'source-in';
    cx.fillStyle = color;
    cx.fillRect(0, 0, cv.width, cv.height);
    cx.globalCompositeOperation = 'source-over';
    cx.drawImage(im, 3, 3);
    rims.set(im, cv);
  }
  return rims.get(im);
}
