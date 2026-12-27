import { C, mix, dark, light } from './palette.js';
import { Px, makeCanvas, sprite, lamp } from './paint.js';
import { clouds, fires, giant as shade, lightning } from './storm.js';
import { TAU, hash, inv, lerp, clamp, Rng } from '../core/util.js';
import { view } from '../core/view.js';

const NIGHT = { c: ['#10142b', '#1a2040', '#283159', '#3d4a7c', '#5a6aa3'], amb: '#7685cf', star: 1 };
const DAY = { c: ['#5d83bf', '#84a9d6', '#abcae3', '#cfe2ee', '#edf6f7'], amb: '#ffffff', star: 0 };
const KEYS = [
  { h: 0, ...NIGHT }, { h: 5.8, ...NIGHT },
  { h: 7, c: ['#1a2040', '#2f3866', '#5a5590', '#a2708f', '#dd8f7c'], amb: '#9d97d0', star: 0.6 },
  { h: 8.2, c: ['#40538c', '#7a86b8', '#c49ab0', '#f0b48a', '#f9e39c'], amb: '#ecc6bd', star: 0.08 },
  { h: 9.6, ...DAY }, { h: 14.2, ...DAY },
  { h: 15.6, c: ['#4a5d9c', '#8f7fae', '#dd9280', '#f4b765', '#faeb9e'], amb: '#ffdcb4', star: 0 },
  { h: 16.9, c: ['#28305c', '#54457f', '#94406a', '#cd5a5c', '#efa063'], amb: '#cf9fbb', star: 0.3 },
  { h: 18.2, c: ['#141836', '#212a50', '#3a427a', '#5d5a92', '#8a719f'], amb: '#8790d4', star: 0.9 },
  { h: 19.5, ...NIGHT }, { h: 24, ...NIGHT },
];
/** The sky of a fight for life: a black top, a burning edge. */
const RAGE = { c: ['#120a18', '#2a1222', '#5c1f24', '#ad4620', '#f08c32'], amb: '#c48a7c' };
/** Everything the picture needs to know about an hour: sky bands, world light, darkness 0..1. `rage` burns it all, from 0 to 1. */
export function skyAt(h, rage = 0) {
  h = ((h % 24) + 24) % 24;
  let i = 0;
  while (KEYS[i + 1].h < h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = inv(a.h, b.h, h), star = lerp(a.star, b.star, t);
  // The far layers are painted anew with every change of colour, so the change goes by a dozen steps and not by every frame.
  const c = a.c.map((v, k) => mix(v, b.c[k], t)), amb = mix(a.amb, b.amb, t), k = Math.round(rage * 12) / 12 * 0.92,
    dark = clamp(star * 1.1, 0, 1);
  if (!k) return { h, c, amb, star, dark };
  return { h, c: c.map((v, q) => mix(v, RAGE.c[q], k)), amb: mix(amb, RAGE.amb, k * 0.85), star: star * (1 - k), dark: Math.max(dark,
    k * 0.85) };
}

let strip = null, stripKey = '';
function gradient(cx, w, h, cols) {
  const key = cols.join() + h;
  if (key !== stripKey) {
    // A sixteen-pixel column is enough: the dither repeats, the rest is a pattern fill.
    const q = new Px(16, h), rows = [];
    for (let k = 0; k < cols.length - 1; k++) rows.push(cols[k], mix(cols[k], cols[k + 1], 0.5));
    rows.push(cols.at(-1));
    q.grad(0, 0, 16, h, rows, 0.32);
    strip = q.canvas();
    stripKey = key;
  }
  cx.fillStyle = cx.createPattern(strip, 'repeat-x');
  cx.fillRect(0, 0, w, h);
}

const moon = () => sprite('moon', 54, 54, q => {
  q.e(27, 27, 24, 24, '#f4f1cf').atop().e(35, 33, 22, 22, '#e4dfb4').e(24, 24, 20, 20, '#f9f6dc');
  for (const [x, y, r] of [[18, 17, 4], [31, 14, 3], [35, 27, 6], [20, 33, 5], [29, 39, 3], [12, 27, 2.5]]) q.e(x, y, r, r, '#d9d3a2')
    .e(x + 1, y + 1, r - 1, r - 1, '#e8e3bd');
});
const sun = () => sprite('sun', 46, 46, q => q.e(23, 23, 20, 20, '#ffe9a0').e(22, 22, 16, 16, '#fff6cf').e(21, 21, 10, 10, '#ffffff'));
const cloud = n => sprite(`cloud${n}`, 110, 34, q => {
  const r = new Rng(n * 77 + 5);
  for (let i = 0; i < 7; i++) q.e(18 + i * 12 + r.range(-4, 4), 20 - Math.sin(i / 6 * Math.PI) * 8, r.range(9, 16), r.range(5, 9), C.white);
  q.atop().r(0, 21, 110, 14, '#c6d3e8').speck(0, 18, 110, 4, '#c6d3e8', 0.5, n).atop(false);
});

/** One tree of flat jagged tiers with snow on the slopes, the shape from the reference. */
export function fir(q, cx, base, h, w, seed, tone = 0) {
  const tiers = Math.max(3, Math.round(h / 17)), body = h * 0.88, tint = c => (tone ? mix(c, '#27406e', tone) : c);
  const A = tint(C.teal), B = tint(C.pine), D = tint('#163f52'), L = tint(C.mint);
  q.r(cx - w * 0.06 - 1, base - h * 0.14, w * 0.12 + 2, h * 0.14, tint('#5a3b2c')).r(cx + 1, base - h * 0.14, w * 0.06, h * 0.14,
    tint('#3c2822'));
  for (let i = tiers - 1; i >= 0; i--) {
    const top = base - h + i * body / tiers * 0.94, th = body / tiers * 1.5, wide = w / 2 * (0.3 + 0.7 * (i + 1) / tiers);
    for (let y = 0; y < th; y++) {
      const t = y / th, half = 1 + (wide - 1) * t ** 0.85, Y = Math.round(top + y);
      for (let x = -Math.ceil(half); x <= half; x++) {
        const edge = half - Math.abs(x), n = hash(Math.round(cx + x), Math.round(y / 2), seed + i);
        if (edge < n * 2.2 * t || (t > 0.86 && n > 1.75 - t)) continue;
        let c = x < -half * 0.25 ? A : x < half * 0.3 ? mix(A, B, 0.55) : B;
        if (t > 0.8) c = D;
        else if (x < 0 && edge < 5 && n > 0.45) c = L;
        if (edge < 2.4 + n * 3.6 * (1 - t * 0.35) && t < 0.84 && (x < 0 || n > 0.38)) c = tint(x < 0 ? C.white : C.frost);
        q.p(cx + x, Y, c);
      }
    }
  }
}

function peaks(w, h, seed) {
  const q = new Px(w, h), r = new Rng(seed), n = Math.round(w / 150);
  const list = [];
  for (let i = 0; i < n; i++) list.push([(i + 0.5) * w / n + r.range(-24, 24), h * r.range(0.62, 0.98), r.range(0.85, 1.25)]);
  list.sort((a, b) => b[1] - a[1]);
  for (const [px, ph, k] of list) for (const wrap of [-w, 0, w]) {
    for (let y = 0; y < ph; y++) {
      const half = y * k + 2, Y = Math.round(h - ph + y), jag = hash(y >> 2, 1, seed) * 5 - 2.5;
      const l = Math.round(px + wrap - half + jag), e = Math.round(px + wrap + half + jag * 0.6),
        ridge = px + wrap + Math.sin(y * 0.09) * 5 + y * 0.12;
      for (let x = l; x < e; x++) {
        const lit = x < ridge, cap = 15 + hash(x >> 2, 3, seed) * 20 + (lit ? 5 : 0);
        q.p(x, Y, y < cap ? (lit ? C.white : C.frost) : lit ? '#6f7fb0' : (x + y) % 9 < 1 ? '#56639a' : '#4d598c');
      }
    }
  }
  return q;
}
function woods(w, h, seed, size, gap, tone) {
  const q = new Px(w, h), r = new Rng(seed);
  for (let x = 0; x < w; x += gap * r.range(0.6, 1.3)) {
    const th = size * r.range(0.62, 1.1), tw = th * 0.52, s = r.int(1, 999), b = h - 4 - r.range(0, 7);
    for (const wrap of [-w, 0, w]) if (x + wrap > -tw && x + wrap < w + tw) fir(q, Math.round(x + wrap), b, th, tw, s, tone);
  }
  for (let x = 0; x < w; x++) q.r(x, h - 9 - Math.sin(x / w * TAU * 3) * 3 - Math.sin(x / w * TAU * 7) * 1.5, 1, 14,
    tone > 0.3 ? '#b4c6df' : '#d3e0ee');
  return q;
}
/** Far town: gable roofs and panel blocks. Windows are kept apart: at night they stay bright. */
function village(w, h, seed) {
  const q = new Px(w, h), win = new Px(w, h), r = new Rng(seed);
  for (let x = 6; x < w - 60;) {
    const block = r.chance(0.35), bw = block ? r.int(44, 74) : r.int(30, 48), bh = block ? r.int(66, 118) : r.int(24, 34), y = h - 8 - bh;
    const c = r.pick(['#4a5a8c', '#53649a', '#5b5288', '#46608a']);
    q.r(x, y, bw, bh, c).r(x + bw - 7, y, 7, bh, dark(c));
    if (block) q.r(x - 1, y - 3, bw + 2, 4, C.snow).r(x + bw * 0.3, y - 12, 2, 10, dark(c)).r(x + bw * 0.3 - 3, y - 11, 8, 1, dark(c));
    else q.poly([x - 6, y + 2, x + bw / 2, y - bw * 0.42, x + bw + 6, y + 2], C.snow).poly([x + bw / 2, y - bw * 0.42, x + bw + 6, y + 2,
      x + bw * 0.62, y + 2], C.frost);
    const cols = Math.floor((bw - 8) / 9), rows = block ? Math.floor((bh - 8) / 12) : 1;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const X = x + 6 + i * 9, Y = y + 7 + j * 12;
      q.r(X, Y, 5, 6, '#33406e');
      if (r.chance(0.55)) win.r(X, Y, 5, 6, r.pick(['#f7d66a', '#ffe9a0', '#f2b45a', '#a9e8ff'])).r(X + 2, Y, 1, 6, '#b98a3c');
    }
    x += bw + r.int(10, 34);
  }
  q.r(0, h - 9, w, 9, '#c3d2e6');
  return { q, win };
}
function rocks(w, h, seed, c, crystals) {
  const q = new Px(w, h), win = new Px(w, h), r = new Rng(seed);
  for (let x = 0; x < w; x++) {
    const u = x / w * TAU, a = h * 0.2 + Math.sin(u * 3 + seed) * 16 + Math.sin(u * 8) * 9 + hash(x >> 3, 0, seed) * 14;
    const b = h * 0.8 + Math.sin(u * 2 + seed * 2) * 18 + Math.sin(u * 9 + 1) * 8 - hash(x >> 3, 5, seed) * 14;
    q.r(x, 0, 1, a, c).r(x, a - 3, 1, 3, light(c, 0.12)).r(x, b, 1, h - b, c).r(x, b, 1, 2, light(c, 0.22));
  }
  q.atop();
  for (let i = 0; i < 260; i++) {
    const x = r.int(0, w), y = r.int(0, h), a = r.int(8, 30);
    q.r(x, y, a, r.int(3, 8), i % 3 ? dark(c, 0.14) : light(c, 0.07)).r(x, y, a, 1, light(c, 0.12));
  }
  q.speck(0, 0, w, h, dark(c, 0.25), 0.04, seed).atop(false);
  for (let i = 0; i < crystals; i++) {
    const x = r.int(20, w - 20), y = h * 0.82 + r.range(-4, 22), s = r.range(8, 20), g = r.pick([C.mint, '#5aa7f2', '#b07cf0']);
    win.poly([x - s * 0.3, y, x - s * 0.1, y - s, x + s * 0.25, y - s * 0.75, x + s * 0.4, y], g).l(x - s * 0.1, y - s, x, y, C.white);
  }
  return { q, win };
}

const W = 1152;
/** Parallax sets: painter, height, speed, distance from the bottom of the screen, haze. */
const SETS = {
  town: [
    { make: () => ({ q: peaks(W, 170, 3) }), k: 0.05, up: 92, haze: 0.42 },
    { make: () => ({ q: woods(W, 90, 9, 50, 17, 0.45) }), k: 0.12, up: 84, haze: 0.3 },
    { make: () => village(W, 160, 21), k: 0.22, up: 66, haze: 0.2 },
    { make: () => ({ q: woods(W, 120, 14, 84, 74, 0.2) }), k: 0.38, up: 50, haze: 0.08 },
  ],
  forest: [
    { make: () => ({ q: peaks(W, 190, 8) }), k: 0.05, up: 100, haze: 0.45 },
    { make: () => ({ q: woods(W, 120, 31, 84, 20, 0.55) }), k: 0.14, up: 86, haze: 0.36 },
    { make: () => ({ q: woods(W, 170, 32, 128, 38, 0.38) }), k: 0.28, up: 62, haze: 0.2 },
    { make: () => ({ q: woods(W, 230, 33, 190, 96, 0.22) }), k: 0.46, up: 34, haze: 0.08 },
  ],
  pass: [
    { make: () => ({ q: peaks(W, 240, 12) }), k: 0.06, up: 78, haze: 0.4 },
    { make: () => ({ q: peaks(W, 170, 19) }), k: 0.16, up: 58, haze: 0.18 },
    { make: () => ({ q: woods(W, 90, 41, 56, 130, 0.3) }), k: 0.34, up: 42, haze: 0.06 },
  ],
  high: [
    { make: () => ({ q: peaks(W, 150, 3) }), k: 0.02, up: 40, haze: 0.5 },
    { make: () => village(W, 130, 21), k: 0.05, up: 8, haze: 0.3 },
  ],
  cave: [
    { make: () => rocks(W, 400, 2, '#1c2743', 9), k: 0.18, up: 0, haze: 0, cave: true },
    { make: () => rocks(W, 400, 5, '#131a30', 5), k: 0.42, up: -26, haze: 0, cave: true },
  ],
  mine: [
    { make: () => rocks(W, 400, 7, '#2a2233', 4), k: 0.18, up: 0, haze: 0, cave: true },
    { make: () => rocks(W, 400, 9, '#1d1826', 2), k: 0.42, up: -26, haze: 0, cave: true },
  ],
};
const baked = {};
function layersOf(set) {
  return (baked[set] ||= SETS[set].map(s => {
    const { q, win } = s.make();
    return { ...s, img: q.canvas(), win: win?.canvas(), h: q.h, tint: makeCanvas(q.w, q.h), key: '' };
  }));
}
function tile(cx, img, x, y, w) {
  for (let X = -(((x % W) + W) % W); X < w; X += W) cx.drawImage(img, Math.round(X), Math.round(y));
}

/** Time the whole background by the hour: re-tint a strip only when its colours really changed. */
function drawSet(cx, set, sky, camX, camY, w, h, burn = null) {
  const list = layersOf(set);
  for (const [i, l] of list.entries()) {
    if (i === (list.length > 3 ? 2 : 1)) burn?.();
    const key = l.cave ? 'c' : `${sky.amb}${sky.c[3]}`;
    if (l.key !== key) {
      const t = l.tint.getContext('2d');
      t.globalCompositeOperation = 'copy';
      t.drawImage(l.img, 0, 0);
      if (!l.cave) {
        t.globalCompositeOperation = 'multiply';
        t.fillStyle = sky.amb;
        t.fillRect(0, 0, W, l.h);
        t.globalCompositeOperation = 'source-over';
        t.globalAlpha = l.haze;
        t.fillStyle = sky.c[3];
        t.fillRect(0, 0, W, l.h);
        t.globalAlpha = 1;
        t.globalCompositeOperation = 'destination-in';
        t.drawImage(l.img, 0, 0);
      }
      l.key = key;
    }
    const y = l.cave ? (h - l.h) / 2 - camY * l.k * 0.3 % 40 : h - l.up - l.h * 0.72 - camY * l.k * 0.35;
    tile(cx, l.tint, camX * l.k, y, w);
    if (!l.cave && y + l.h < h) { cx.fillStyle = mix(mix('#c3d2e6', sky.amb, 0.5), sky.c[3], 0.35); cx.fillRect(0, y + l.h - 1, w,
      h - y - l.h + 2); }
    if (l.win) {
      cx.globalAlpha = l.cave ? 0.75 : 0.25 + sky.dark * 0.75;
      tile(cx, l.win, camX * l.k, y, w);
      cx.globalAlpha = 1;
    }
  }
}

function aurora(cx, w, t, k) {
  cx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 2; b++) {
    const img = sprite(`aurora${b}`, 4, 110, q => {
      for (let y = 0; y < 110; y++) q.r(0, y, 4, 1,
        `${b ? '#8a6cf0' : C.mint}${Math.round(Math.sin(y / 110 * Math.PI) ** 1.5 * 150).toString(16).padStart(2, '0')}`);
    });
    for (let x = 0; x < w; x += 4) {
      const u = x * 0.012 + b * 2.4, y = 26 + b * 16 + Math.sin(u + t * 0.11) * 20 + Math.sin(u * 2.7 - t * 0.19) * 9;
      cx.globalAlpha = k * clamp(0.32 + Math.sin(u * 1.7 + t * 0.23) * 0.3 + Math.sin(x * 0.09 + t * 0.6) * 0.1, 0, 0.7);
      cx.drawImage(img, x, Math.round(y - 30 + Math.sin(x * 0.05 + t * 0.4) * 5));
    }
  }
  cx.globalAlpha = 1;
  cx.globalCompositeOperation = 'source-over';
}

/** Sky, sun, moon, stars, clouds and parallax. `t` is real time in seconds, `h` is the hour in the game. */
export function drawSky(cx, { set, h, t, camX = 0, camY = 0, glitch = 0, rage = 0, bolt = 0, bolts = 0, giant = null }) {
  const w = view.vw + 2, H = view.vh + 2, sky = skyAt(h, rage);
  if (set === 'cave' || set === 'mine') {
    cx.fillStyle = set === 'cave' ? '#101830' : '#19141f';
    cx.fillRect(0, 0, w, H);
    const c = set === 'cave' ? '#16203e' : '#211a29';
    for (let y = 0; y < H + 30; y += 26) for (let x = -(y / 26 % 2) * 22; x < w + 44; x += 44) {
      const k = hash(Math.floor((x + camX * 0.08) / 44), y, 3);
      if (k < 0.55) { cx.fillStyle = c; cx.fillRect(Math.round(x - (camX * 0.08) % 44), y, 22 + k * 30, 18); }
    }
    drawSet(cx, set, sky, camX, camY, w, H);
    return sky;
  }
  gradient(cx, w, H, sky.c);
  if (sky.star > 0.02) {
    for (let i = 0; i < 110; i++) {
      const x = (hash(i, 1) * 1400 - camX * 0.01) % w, y = hash(i, 2) ** 1.4 * H * 0.62, tw = 0.55 + 0.45 * Math.sin(t * (0.6 + hash(i,
        3) * 2) + i);
      cx.globalAlpha = sky.star * tw;
      cx.fillStyle = i % 9 ? C.white : C.lemon;
      cx.fillRect(Math.round(x < 0 ? x + w : x), Math.round(y), i % 17 === 0 ? 2 : 1, 1);
    }
    cx.globalAlpha = 1;
    if (h > 18.5 || h < 6) aurora(cx, w, t, sky.star * inv(18.5, 21, h < 6 ? 24 : h));
    const shot = t % 23;
    if (shot < 0.7) { cx.fillStyle = C.white; for (let i = 0; i < 9; i++) cx.fillRect(Math.round(w * 0.75 - shot * 260 + i * 4),
      Math.round(24 + shot * 90 - i * 1.4), 2, 1); }
  }
  const arc = (img, from, to, color) => {
    const k = (h - from) / (to - from);
    if (k < -0.05 || k > 1.05) return;
    const x = lerp(w * 0.08, w * 0.92, k), y = H * 0.56 - Math.sin(clamp(k, 0, 1) * Math.PI) * H * 0.42;
    cx.globalAlpha = 0.45 * (1 - rage * 0.8);
    cx.drawImage(lamp(color), Math.round(x - 80), Math.round(y - 80), 160, 160);
    cx.globalAlpha = 1 - rage * 0.8;
    cx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
    cx.globalAlpha = 1;
  };
  arc(sun(), 7.6, 17, '#ffd98a');
  arc(moon(), h < 12 ? -7.5 : 16.5, h < 12 ? 9 : 33, '#cfd8ff');
  for (let i = 0; i < 5; i++) {
    const x = ((i * 263 + t * (2 + i % 3) - camX * 0.03) % (w + 160) + w + 160) % (w + 160) - 130;
    cx.globalAlpha = lerp(0.85, 0.2, sky.dark) * (1 - rage);
    cx.drawImage(cloud(i), Math.round(x), Math.round(24 + hash(i, 9) * H * 0.26));
  }
  cx.globalAlpha = 1;
  if (rage > 0.02) {
    if (bolt > 0) { cx.globalAlpha = bolt * 0.3; cx.fillStyle = '#cbb8ff'; cx.fillRect(0, 0, w, H); cx.globalAlpha = 1; }
    if (giant && bolt > 0.05) shade(cx, w, H, giant, bolts, bolt);
    clouds(cx, w, t, camX, rage, bolt);
    if (bolt > 0.15) lightning(cx, w, H, bolts, bolt);
  }
  drawSet(cx, set, sky, camX, camY, w, H, rage > 0.02 ? () => fires(cx, w, H, t, camX, rage) : null);
  if (glitch > 0) for (let i = 0; i < 12; i++) if (hash(i, Math.floor(t * 20)) < glitch) { cx.globalAlpha = 0.35;
    cx.fillStyle = i % 2 ? C.mint : '#ff7ad9'; cx.fillRect(0, hash(i, 7, Math.floor(t * 20)) * H, w, 2); cx.globalAlpha = 1; }
  return sky;
}
