import { C, dark, light, mix } from './palette.js';
import { sprite } from './paint.js';
import { hash } from '../core/util.js';
import { siding, bricks } from './props.js';

/** Interior backgrounds: one painter per material of the wall. */
const WALLS = {
  paper(q, w, h) {
    q.r(0, 0, w, h, '#5b5f8f');
    for (let x = 0; x < w; x += 16) { q.r(x, 0, 8, h, '#545885'); for (let y = 10 + (x / 16 % 2) * 14; y < h - 40; y += 28) q.r(x + 7, y,
      2, 6, '#6f74a6').r(x + 5, y + 2, 6, 2, '#6f74a6').p(x + 7, y + 2, C.lemon); }
    siding(q, 0, h - 40, w, 40, '#7a5a4c', 13); q.r(0, h - 43, w, 4, '#a07c60').r(0, h - 39, w, 1, C.line).r(0, 0, w, 5, '#6f4a36').r(0,
      5, w, 1, C.line).tint(0, 6, w, 14, C.line, 0.18);
  },
  kitchen(q, w, h) {
    q.r(0, 0, w, h, '#4f7f86');
    for (let y = 0; y < h; y += 14) for (let x = 0; x < w; x += 14) { q.r(x, y, 13, 13, hash(x, y) < 0.2 ? '#5f9aa0' : '#568a91').r(x, y,
      13, 1, '#6fa8ad'); }
    q.r(0, 0, w, 5, '#6f4a36').r(0, h - 10, w, 10, '#38606a').r(0, h - 11, w, 1, C.line).tint(0, 6, w, 14, C.line, 0.18);
  },
  dim(q, w, h) {
    q.r(0, 0, w, h, '#3b3a5e');
    for (let x = 0; x < w; x += 22) { q.r(x, 0, 11, h, '#363557'); for (let y = 16 + (x / 22 % 2) * 18; y < h; y += 36) q.r(x + 10, y, 2,
      8, '#4b4a74').r(x + 8, y + 3, 6, 2, '#4b4a74'); }
    siding(q, 0, h - 34, w, 34, '#4a3a4e', 12); q.r(0, h - 37, w, 4, '#6a5668').r(0, 0, w, 4, '#2b2748').tint(0, 4, w, 18, C.line, 0.3);
  },
  attic(q, w, h) { siding(q, 0, 0, w, h, '#4f3f4c', 11); for (let x = 20; x < w; x += 90) q.r(x, 0, 9, h, '#3c2f3e').r(x, 0, 2, h,
    '#6b5564'); q.tint(0, 0, w, 30, C.line, 0.3); },
  stone(q, w, h) {
    for (let y = 0; y < h; y += 14) for (let x = -(y / 14 % 2) * 14; x < w; x += 28) { const c = mix('#3d4770', '#4a5484', hash(x, y));
      q.r(x, y, 27, 13, c).r(x, y, 27, 1, light(c, 0.14)).r(x, y + 12, 27, 1, dark(c, 0.25)); }
    for (let y = 0; y < h; y += 14) q.r(0, y + 13, w, 1, '#2b3357');
  },
  library(q, w, h) {
    siding(q, 0, 0, w, h, '#4a3a44', 16);
    for (let x = 8; x < w - 30; x += 74) { if (hash(x, 3) < 0.18) continue; q.r(x, 14, 64, h - 24, '#33262e'); for (let y = 40;
      y < h - 14; y += 30) { for (let i = 0; i < 9; i++) { const n = hash(x + i, y), c = ['#7d2a44', '#1f5f6b', '#4a5284', '#8a5a3c',
      '#8a7a2c', '#56348f'][Math.floor(n * 6)]; if (n < 0.94) q.r(x + 3 + i * 6.6, y - 16 - hash(i, y, 2) * 6, 5, 22, mix(c, '#2a2036',
      0.35)); } q.r(x, y + 1, 64, 3, '#5a4650'); } q.r(x - 2, 10, 68, 5, '#5a4650'); }
    q.tint(0, 0, w, 26, C.line, 0.3);
  },
  lab(q, w, h) {
    q.r(0, 0, w, h, '#294a72');
    for (let y = 0; y < h; y += 30) for (let x = 0; x < w; x += 40) q.r(x, y, 39, 29, hash(x, y) < 0.3 ? '#2f5684' : '#2b4f7a').r(x, y,
      39, 1, '#4a7aac').p(x + 3, y + 3, '#6fa0d0').p(x + 35, y + 3, '#6fa0d0');
    for (let x = 30; x < w; x += 150) q.r(x, 0, 6, h, '#1d3656').r(x, 0, 2, h, '#5a8ac0'); q.speck(0, h * 0.6, w, h * 0.4, '#bfe9f7',
      0.02, 4);
  },
  gym(q, w, h) { bricks(q, 0, 0, w, h, '#5e3f58'); q.r(0, h - 34, w, 34, '#3a3154').r(0, h - 35, w, 2, '#ff7ad9').r(0, 0, w, 6,
    '#2a2033'); },
  server(q, w, h) { q.r(0, 0, w, h, '#161d33'); for (let x = 0; x < w; x += 46) q.r(x, 0, 44, h, '#1b2440').r(x, 0, 1, h, '#2c3a63');
    for (let y = 20; y < h; y += 46) q.r(0, y, w, 2, '#111729'); },
  tower(q, w, h) { WALLS.stone(q, w, h); q.tint(0, 0, w, h, '#2a2446', 0.3); },
};
export const wallArt = (style, w, h) => sprite(`wall:${style}:${w}:${h}`, w, h, q => WALLS[style](q, w, h));

/** One-way platforms. */
const PLATS = {
  plank: (q, w) => q.r(0, 1, w, 6, '#8a5a3c').r(0, 1, w, 2, '#b27c54').r(0, 7, w, 1, C.line).r(0, 0, w, 1, C.line).r(3, 8, 5, 5,
    '#5a3b2c').r(w - 8, 8, 5, 5, '#5a3b2c'),
  snow: (q, w) => q.r(0, 4, w, 5, '#8a5a3c').r(0, 9, w, 1, C.line).rr(0, 0, w, 5, C.white, 1).r(0, 4, w, 1, C.frost),
  branch: (q, w) => { q.r(0, 4, w, 5, '#6b4a34').r(0, 9, w, 1, C.line); for (let x = 0; x < w; x += 5) { const n = hash(x, w) * 7; q.r(x,
    6, 4, 5 + n, x % 3 ? C.pine : C.teal); } q.rr(0, 0, w, 5, C.white, 2).r(2, 4, w - 4, 1, C.frost); },
  metal: (q, w) => { q.r(0, 1, w, 7, C.slate).r(0, 1, w, 2, C.mist).r(0, 0, w, 1, C.line).r(0, 8, w, 1, C.line); for (let x = 4; x < w;
    x += 10) q.r(x, 4, 5, 2, '#2b3357'); },
  shelf: (q, w) => q.r(0, 1, w, 5, '#5a4650').r(0, 1, w, 1, '#8a7080').r(0, 0, w, 1, C.line).r(0, 6, w, 1, C.line),
  ice: (q, w) => { q.rr(0, 0, w, 8, '#8fd3ea', 1).r(0, 0, w, 2, C.white); for (let x = 3; x < w; x += 9) q.r(x, 8, 3, 2 + hash(x, 1) * 7,
    '#bfe9f7'); },
  gear: (q, w) => q.r(0, 1, w, 7, C.gold).r(0, 1, w, 2, C.lemon).r(0, 7, w, 1, '#7a5a14').r(0, 0, w, 1, C.line).r(0, 8, w, 1, C.line)
    .speck(2, 3, w - 4, 4, '#94751c', 0.2, 3),
  pipe: (q, w) => { q.r(0, 1, w, 7, '#3a4c78').r(0, 2, w, 2, '#6f8cc0').r(0, 0, w, 1, C.line).r(0, 8, w, 1, C.line); for (let x = 14;
    x < w; x += 38) q.r(x, 0, 5, 9, C.mist); },
};
export const platArt = (style, w) => (PLATS[style] ? sprite(`plat:${style}:${w}`, w, 20, q => PLATS[style](q, w)) : null);
export const ladderArt = (style, h) => sprite(`ladder:${style}:${h}`, 18, h, q => {
  const c = style === 'metal' ? C.mist : style === 'rope' ? '#c9a070' : C.wood;
  q.r(1, 0, 3, h, c).r(14, 0, 3, h, c).r(3, 0, 1, h, dark(c)).r(16, 0, 1, h, dark(c));
  for (let y = 4; y < h; y += 9) q.r(3, y, 12, 3, c).r(3, y + 2, 12, 1, dark(c, 0.4));
});
