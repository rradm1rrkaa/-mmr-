import { C, mix, dark, light } from './palette.js';
import { word, makeCanvas, bayer } from './paint.js';
import { hash } from '../core/util.js';

const w3 = list => list.map(word);
const ramp = (c, n = 6, to = '#0b0f1c') => Array.from({ length: n }, (_, i) => word(mix(c, to, i / n * 0.85)));
const deep = (cols, d, x, y, step = 22) => cols[Math.min(cols.length - 1, Math.max(0, Math.floor(d / step + bayer(x, y) - 0.5)))];

const [WHITE, SNOW, FROST, MIST] = w3([C.white, C.snow, C.frost, C.mist]);
const TURF = w3([C.mint, C.teal, C.pine]);
const BRICK = [ramp('#2c4a6e'), ramp('#27405f'), ramp('#335577')], SEAM = ramp('#1a2b45'), LIP = ramp('#3f678c');
const ROCK = [ramp('#4a5478', 7), ramp('#414a6c', 7), ramp('#535f86', 7)], ROCKHI = word('#8193bd'), ROCKLO = word('#232a45');
const MINE = [ramp('#54435a', 7), ramp('#4a3b52', 7), ramp('#5f4d62', 7)], MINEHI = word('#96809a'), MINELO = word('#261d30');
const planks = c => ({ base: word(c), hi: word(light(c, 0.18)), lo: word(dark(c, 0.3)), seam: word(dark(c, 0.6)), grain: word(dark(c,
  0.14)) });
const WOOD = planks('#8a5a3c'), DARKWOOD = planks('#4f3a44'), LOG = planks('#6f4a36');
const flat = (c, k = 0.3) => ({ base: word(c), hi: word(light(c, 0.25)), lo: word(dark(c, k)), edge: word(dark(c, 0.62)),
  spot: word(dark(c, 0.12)) });
const CONCRETE = flat('#6f7fa5'), METAL = flat('#5b6c8c'), REDBRICK = flat('#8a4650'), ICE = flat('#8fd3ea', 0.2), SERVER = flat('#2a3350');
const [INK, RIVET, ICEHI, LEAF, LEAF2, LEAFHI] = w3([C.line, '#aebbd6', '#eafcff', C.teal, C.pine, C.mint]);

/** Edge distances of a pixel: how far to the empty space above, below, left and right. */
const SHADE = {
  snow(x, y, u) {
    const wave = 21 + Math.sin(x * 0.11) * 1.6 + Math.sin(x * 0.043 + 1) * 2.8,
      crust = 6 + Math.sin(x * 0.031) * 2.4 + Math.sin(x * 0.09) * 1.2;
    if (u < 2) return WHITE;
    if (u < crust) return hash(x, y, 4) < 0.05 ? WHITE : SNOW;
    if (u < wave - 4) { const n = hash(x >> 2, y >> 1, 6); return n < 0.035 ? WHITE : n < 0.075 ? MIST : deep([SNOW, FROST], u - crust, x,
      y, 9); }
    if (u < wave) return bayer(x, y) < (u - wave + 4) / 5 ? MIST : FROST;
    const hang = wave + 2 + hash(x >> 1, 3) * 7;
    if (u < hang) return TURF[u < wave + 2 ? 0 : u < hang - 2 ? 1 : 2];
    const row = Math.floor(y / 11), bx = (((x + (row % 2) * 13) % 26) + 26) % 26, by = ((y % 11) + 11) % 11;
    if (bx === 0 || by === 0) return deep(SEAM, u - 16, x, y);
    if (by === 1 || bx === 1) return deep(LIP, u - 16, x, y);
    return deep(BRICK[Math.floor(hash(Math.floor((x + (row % 2) * 13) / 26), row) * 3)], u - 16, x, y);
  },
  rock(x, y, u, d, l, r, pal = ROCK, hi = ROCKHI, lo = ROCKLO, snowy = true) {
    const near = Math.min(u, d, l, r);
    if (snowy && u < 3 + hash(x >> 1, 9) * 3) return u < 2 ? WHITE : FROST;
    if (near < 1 + hash(x >> 1, y >> 1, 2)) return u <= l && u <= r ? hi : d <= 1 ? lo : INK;
    const cx = Math.floor(x / 15 + hash(Math.floor(y / 9), 1) * 2), n = hash(cx, Math.floor(y / 9), 3);
    const crack = hash(x >> 2, y >> 1, 7) < 0.05;
    return crack ? deep([lo, lo, INK], near, x, y) : deep(pal[Math.floor(n * 3)], near, x, y, 13);
  },
  mine(x, y, u, d, l, r) { return SHADE.rock(x, y, u, d, l, r, MINE, MINEHI, MINELO, false); },
  wood(x, y, u, d, l, r, p = WOOD) {
    if (Math.min(u, d, l, r) < 1) return INK;
    const row = Math.floor(y / 9), by = ((y % 9) + 9) % 9;
    if (by === 0 || ((x + row * 37) % 71 + 71) % 71 === 0) return p.seam;
    if (by === 1 || u === 1) return p.hi;
    if (by === 8 || d === 1) return p.lo;
    return hash(x >> 3, y, row) < 0.16 ? p.grain : p.base;
  },
  darkwood(x, y, u, d, l, r) { return SHADE.wood(x, y, u, d, l, r, DARKWOOD); },
  log(x, y, u, d, l, r) { return u < 3 ? (u < 2 ? WHITE : FROST) : SHADE.wood(x, y, u - 3, d, l, r, LOG); },
  concrete(x, y, u, d, l, r, p = CONCRETE, snowy = false) {
    if (snowy && u < 5) return u < 2 ? WHITE : u < 4 ? SNOW : FROST;
    if (Math.min(u, d, l, r) < 1) return INK;
    if (u === 1 || l === 1) return p.hi;
    if (d < 3 || r < 3) return p.lo;
    if (x % 48 === 0 || y % 40 === 0) return p.lo;
    return hash(x, y, 6) < 0.05 ? p.spot : p.base;
  },
  roof(x, y, u, d, l, r) { return SHADE.concrete(x, y, u, d, l, r, CONCRETE, true); },
  metal(x, y, u, d, l, r, p = METAL) {
    if (Math.min(u, d, l, r) < 1) return INK;
    if (u === 1 || l === 1) return p.hi;
    if (d < 3) return p.lo;
    if (x % 32 === 4 && (u === 4 || d === 5)) return RIVET;
    return x % 32 === 0 ? p.edge : hash(x >> 2, y, 8) < 0.06 ? p.spot : p.base;
  },
  server(x, y, u, d, l, r) {
    if (u > 3 && d > 3 && x % 12 < 2 && y % 8 === 4 && hash(x >> 3, y >> 3) < 0.5) return hash(x >> 3, y >> 3,
      2) < 0.7 ? TURF[0] : word(C.red);
    return SHADE.metal(x, y, u, d, l, r, SERVER);
  },
  brick(x, y, u, d, l, r) {
    if (Math.min(u, d, l, r) < 1) return INK;
    const row = Math.floor(y / 7), bx = (((x + (row % 2) * 8) % 16) + 16) % 16, by = ((y % 7) + 7) % 7, p = REDBRICK;
    if (bx === 0 || by === 0) return p.edge;
    return by === 1 ? p.hi : hash(Math.floor((x + (row % 2) * 8) / 16), row, 5) < 0.3 ? p.lo : p.base;
  },
  ice(x, y, u, d, l, r) {
    if (Math.min(u, l, r) < 1 || u < 2) return ICEHI;
    if ((x + y * 2) % 37 < 3 || (x + y * 2) % 53 < 1) return ICE.hi;
    return deep([ICE.base, ICE.lo, ICE.edge], Math.min(u, d) - 4, x, y, 16);
  },
  leaf(x, y, u, d) {
    const n = hash(x >> 1, y >> 1, 5);
    if (u < 3 + n * 2) return u < 2 ? WHITE : FROST;
    if (d < n * 7) return 0;
    return d < 5 ? LEAF2 : n < 0.2 ? LEAFHI : n < 0.6 ? LEAF : LEAF2;
  },
};
export const MATERIALS = Object.keys(SHADE);
const CHUNK = 512;
const fakes = {};
/** A piece of rock that looks solid from the right side; the picture is cut out of a bigger block. */
export function fakeWall(w, h, m) {
  return (fakes[`${m}${w}x${h}`] ||= (() => {
    const src = bakeSolids({ w: 90 + w, h: h + 180, solids: [{ x: 0, y: 0, w: 90 + w, h: h + 180, m }] })[0].cv, cv = makeCanvas(w, h);
    cv.getContext('2d').drawImage(src, -90, -90);
    return cv;
  })());
}

/**
 * Paint everything solid into canvases 512 pixels wide.
 * `ground(x)` is the snow line of an outdoor level, solids are rectangles with a material `m`.
 */
export function bakeSolids(level) {
  const chunks = [], H = level.h;
  for (let ox = 0; ox < level.w; ox += CHUNK) {
    const W = Math.min(CHUNK, level.w - ox), mat = new Uint8Array(W * H);
    if (level.ground) {
      for (let x = 0; x < W; x++) {
        const g = Math.round(level.groundAt(ox + x));
        for (let y = Math.max(0, g); y < H; y++) mat[y * W + x] = 1;
      }
    }
    for (const s of level.solids) {
      if (s.ghost || s.x > ox + W || s.x + s.w < ox) continue;
      const m = MATERIALS.indexOf(s.m || 'rock') + 1;
      const x0 = Math.max(0, Math.round(s.x - ox)), x1 = Math.min(W, Math.round(s.x + s.w - ox));
      for (let y = Math.max(0, Math.round(s.y)); y < Math.min(H, Math.round(s.y + s.h)); y++) mat.fill(m, y * W + x0, y * W + x1);
    }
    const up = new Uint16Array(W * H), left = new Uint16Array(W * H), cv = makeCanvas(W, H), cx = cv.getContext('2d');
    const im = cx.createImageData(W, H), out = new Uint32Array(im.data.buffer);
    // Outside the level counts as solid, so borders of the map get no false edges.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!mat[i]) continue;
      up[i] = y ? (mat[i - W] ? Math.min(999, up[i - W] + 1) : 0) : 400;
      left[i] = x ? (mat[i - 1] ? Math.min(999, left[i - 1] + 1) : 0) : 60;
    }
    const down = new Uint16Array(W).fill(400);
    let any = false;
    for (let y = H - 1; y >= 0; y--) {
      let right = 60;
      for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x, m = mat[i];
        if (!m) { right = 0; down[x] = 0; continue; }
        const v = SHADE[MATERIALS[m - 1]](ox + x, y, up[i], down[x], left[i], right);
        if (v) { out[i] = v; any = true; }
        right++;
        down[x]++;
      }
    }
    if (any) { cx.putImageData(im, 0, 0); chunks.push({ x: ox, cv }); }
  }
  return chunks;
}
