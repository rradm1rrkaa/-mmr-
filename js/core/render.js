import { view } from './view.js';
import { makeCanvas, lamp } from '../art/paint.js';

const layer = () => {
  const cv = makeCanvas(2, 2);
  return { cv, cx: cv.getContext('2d') };
};
const size = (l, w, h) => {
  if (l.cv.width !== w || l.cv.height !== h) { l.cv.width = w; l.cv.height = h; }
  l.cx.setTransform(1, 0, 0, 1, 0, 0);
  l.cx.globalAlpha = 1;
  l.cx.globalCompositeOperation = 'source-over';
  l.cx.imageSmoothingEnabled = false;
};

/**
 * Frame composition, back to front:
 * sky and parallax -> lit world -> characters in full screen resolution -> lit foreground -> glow.
 * Light is a half-resolution map multiplied over every layer that belongs to the world.
 */
export class Stage {
  constructor() {
    this.sky = layer(); this.back = layer(); this.front = layer(); this.tmp = layer();
    this.map = layer(); this.halo = layer(); this.actor = layer();
    this.lights = []; this.glows = []; this.chars = []; this.after = [];
  }
  begin(cx, cy, ambient = '#ffffff') {
    const S = view.S, w = view.vw + 2, h = view.vh + 2;
    const sx = Math.round(cx * S) / S, sy = Math.round(cy * S) / S;
    this.x = Math.floor(sx); this.y = Math.floor(sy);
    this.fx = sx - this.x; this.fy = sy - this.y;
    this.ambient = ambient;
    for (const l of [this.sky, this.back, this.front, this.tmp]) size(l, w, h);
    size(this.map, Math.ceil(w / 2), Math.ceil(h / 2));
    size(this.halo, Math.ceil(w / 2), Math.ceil(h / 2));
    for (const l of [this.back, this.front, this.halo]) l.cx.clearRect(0, 0, w, h);
    this.back.cx.translate(-this.x, -this.y);
    this.front.cx.translate(-this.x, -this.y);
    this.lights.length = this.glows.length = this.chars.length = this.after.length = 0;
  }
  sees(x, y, r = 0) {
    return x + r > this.x && x - r < this.x + view.vw + 2 && y + r > this.y && y - r < this.y + view.vh + 2;
  }
  light(x, y, r, color = '#ffd9a0', k = 1) { if (k > 0.01 && this.sees(x, y, r)) this.lights.push([x, y, r, color, k]); }
  glow(x, y, r, color = '#ffd9a0', k = 0.5) { if (k > 0.01 && this.sees(x, y, r)) this.glows.push([x, y, r, color, k]); }
  char(c) { this.chars.push(c); }
  /** Drawing in screen resolution after everything else, in world coordinates. */
  over(fn) { this.after.push(fn); }
  sx(x) { return Math.round((x - this.x - this.fx) * view.S); }
  sy(y) { return Math.round((y - this.y - this.fy) * view.S); }

  spots(target, list) {
    const cx = target.cx;
    cx.globalCompositeOperation = 'lighter';
    cx.imageSmoothingEnabled = true;
    for (const [x, y, r, color, k] of list) {
      cx.globalAlpha = Math.min(1, k);
      cx.drawImage(lamp(color), (x - r - this.x) / 2, (y - r - this.y) / 2, r, r);
    }
    cx.globalAlpha = 1;
  }
  lit(l) {
    const { cx, cv } = this.tmp;
    cx.globalCompositeOperation = 'copy';
    cx.drawImage(l.cv, 0, 0);
    cx.globalCompositeOperation = 'multiply';
    cx.imageSmoothingEnabled = true;
    cx.drawImage(this.map.cv, 0, 0, this.map.cv.width * 2, this.map.cv.height * 2);
    cx.imageSmoothingEnabled = false;
    cx.globalCompositeOperation = 'destination-in';
    cx.drawImage(l.cv, 0, 0);
    this.blit(cv, true);
  }
  blit(cv, scrolls) {
    const S = view.S, m = view.cx;
    m.imageSmoothingEnabled = false;
    m.drawImage(cv, scrolls ? -Math.round(this.fx * S) : 0, scrolls ? -Math.round(this.fy * S) : 0, cv.width * S, cv.height * S);
  }
  end() {
    const m = view.cx, S = view.S, map = this.map.cx;
    map.fillStyle = this.ambient;
    map.fillRect(0, 0, this.map.cv.width, this.map.cv.height);
    this.spots(this.map, this.lights);
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalAlpha = 1;
    m.globalCompositeOperation = 'source-over';
    this.blit(this.sky.cv, false);
    this.lit(this.back);
    this.chars.sort((a, b) => (a.z || 0) - (b.z || 0));
    for (const c of this.chars) this.drawChar(m, c);
    this.lit(this.front);
    if (this.glows.length) {
      this.spots(this.halo, this.glows);
      m.globalCompositeOperation = 'lighter';
      m.imageSmoothingEnabled = true;
      const k = 2 * S, hv = this.halo.cv;
      m.drawImage(hv, -Math.round(this.fx * S), -Math.round(this.fy * S), hv.width * k, hv.height * k);
      m.globalCompositeOperation = 'source-over';
    }
    for (const fn of this.after) { m.save(); fn(m, this); m.restore(); }
  }

  /**
   * A character: { sheet, frame, x, y, flip, rot, sx, sy, flash, alpha, hat, extra, tint, boost }.
   * Drawn on its own small canvas so that light can be multiplied over it without touching the background.
   */
  drawChar(m, c) {
    const S = view.S, art = c.sheet.get(c.frame);
    if (!art || !this.sees(c.x, c.y - 40, 90)) return;
    const w = 128 * S, h = 144 * S, a = this.actor, x = a.cx;
    if (a.cv.width !== w || a.cv.height !== h) { a.cv.width = w; a.cv.height = h; }
    const paint = () => {
      x.setTransform(1, 0, 0, 1, w / 2, 112 * S);
      if (c.rot) { x.translate(0, -34 * S); x.rotate(c.rot); x.translate(0, 34 * S); }
      x.scale((c.flip ? -1 : 1) * (c.sx || 1), c.sy || 1);
      x.imageSmoothingEnabled = !!(c.rot || c.sx || c.sy);
      x.drawImage(art.cv, -art.ax, -art.ay);
      if (c.hat) c.hat(x, S, art);
    };
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, w, h);
    if (c.under) { x.setTransform(1, 0, 0, 1, w / 2, 112 * S); c.under(x, S); }
    paint();
    if (c.extra) { x.setTransform(1, 0, 0, 1, w / 2, 112 * S); x.imageSmoothingEnabled = false; c.extra(x, S); }
    const dx = this.sx(c.x) - w / 2, dy = this.sy(c.y) - 112 * S;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    if (c.tint) { x.globalAlpha = c.tint[1]; x.fillStyle = c.tint[0]; x.fillRect(0, 0, w, h); }
    // Shade by the light map: 1 - light is painted as darkness, which keeps transparent pixels intact.
    const lum = this.lum(c.x, c.y - 36), k = Math.max(0, 1 - lum.v) * 0.72;
    if (k > 0.02) { x.globalAlpha = k; x.fillStyle = lum.shade; x.fillRect(0, 0, w, h); }
    if (c.flash > 0) { x.globalAlpha = Math.min(1, c.flash); x.fillStyle = c.flashColor || '#ffffff'; x.fillRect(0, 0, w, h); }
    x.globalAlpha = 1;
    m.globalAlpha = c.alpha ?? 1;
    m.imageSmoothingEnabled = false;
    m.drawImage(a.cv, dx, dy);
    m.globalAlpha = 1;
  }
  /** Brightness at a point, from the ambient colour and the lights of this frame. */
  lum(x, y) {
    const a = [1, 3, 5].map(i => parseInt(this.ambient.slice(i, i + 2), 16));
    let v = (a[0] * 0.3 + a[1] * 0.5 + a[2] * 0.2) / 255;
    for (const [lx, ly, r, , k] of this.lights) {
      const d = Math.hypot(x - lx, y - ly) / r;
      if (d < 1) v += k * (1 - d) ** 1.6;
    }
    return { v: Math.min(1, v), shade: a[2] > a[0] ? '#141a3c' : '#2a1624' };
  }
}
