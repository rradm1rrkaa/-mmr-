import { C, dark, light } from './palette.js';
import { Px } from './paint.js';

/**
 * Body geometry traced from the PNG heroes, one art pixel to one art pixel, so that drawn characters
 * have the same height, stance and outline. Canvas is 64x96, feet stand on row 95.
 */
const UP = 16;
const POSE = {
  idle: { d: [0, 0], torso: [23, 46, 17, 17], arms: [[25, 49, 21, 54, 21, 59], [39, 49, 43, 54, 44, 59]],
    legs: [[28, 63, 25, 67, 24, 71], [36, 63, 39, 67, 41, 71]], feet: [[17, 71, 11, 8], [36, 71, 11, 8]] },
  run_1: { d: [3, -1], torso: [25, 45, 17, 16], arms: [[27, 48, 21, 53, 19, 57], [41, 48, 45, 54, 50, 50]],
    legs: [[31, 61, 25, 67, 19, 68], [36, 61, 40, 66, 43, 70]], feet: [[14, 65, 6, 10], [39, 70, 11, 8]] },
  run_2: { d: [3, -2], torso: [25, 44, 16, 17], arms: [[41, 48, 43, 53, 43, 57], [26, 48, 23, 53, 25, 58]],
    legs: [[31, 62, 29, 66, 29, 69], [35, 61, 34, 66, 34, 70]], feet: [[26, 66, 6, 6], [29, 70, 11, 8]] },
  run_3: { d: [3, -1], torso: [25, 45, 17, 16], arms: [[41, 48, 44, 53, 42, 57], [27, 48, 31, 53, 38, 50]],
    legs: [[36, 61, 40, 66, 43, 70], [31, 61, 25, 67, 19, 68]], feet: [[39, 70, 11, 8], [14, 65, 6, 10]] },
  run_4: { d: [3, -2], torso: [25, 44, 16, 17], arms: [[40, 48, 42, 53, 39, 58], [26, 48, 24, 54, 29, 58]],
    legs: [[35, 61, 36, 65, 34, 68], [32, 61, 33, 66, 33, 70]], feet: [[29, 65, 11, 6], [30, 70, 11, 8]] },
  jump: { d: [1, -6], torso: [23, 39, 18, 17], arms: [[24, 43, 17, 44, 16, 38], [40, 43, 47, 44, 48, 38]],
    legs: [[27, 56, 18, 57, 19, 62], [37, 56, 46, 57, 43, 61]], feet: [[14, 63, 10, 7], [37, 61, 11, 7]] },
  crouch: { d: [0, 10], torso: [23, 55, 18, 16], arms: [[24, 59, 17, 63, 16, 69], [40, 59, 46, 63, 47, 69]],
    legs: [[28, 70, 18, 68, 18, 72], [36, 70, 45, 68, 46, 72]], feet: [[13, 72, 10, 7], [41, 72, 11, 7]] },
};
POSE.idle_2 = { ...POSE.idle, d: [0, 1], torso: [23, 47, 17, 16] };
POSE.talk = { ...POSE.idle, d: [0, 0], arms: [POSE.idle.arms[0], [39, 49, 45, 53, 48, 47]] };
POSE.point = { ...POSE.idle, d: [1, 0], arms: [POSE.idle.arms[0], [39, 49, 46, 50, 53, 49]] };
export const FRAMES = Object.keys(POSE);

function limb(q, [x0, y0, x1, y1, x2, y2], w, c) {
  q.l(x0, y0 + UP, x1, y1 + UP, c, w).l(x1, y1 + UP, x2, y2 + UP, c, w);
}
function layer(base, draw, shade = 2) {
  const q = new Px(base.w, base.h);
  draw(q);
  if (shade) q.bevel(shade);
  q.out();
  base.blit(q, 0, 0);
}

export function figure(spec, frame) {
  const p = POSE[frame] || POSE.idle, base = new Px(64, 96), o = { frame, blink: frame === 'idle_2', talk: frame === 'talk' };
  const sleeve = spec.sleeve || spec.top, hand = spec.gloves || spec.skin;
  const arm = i => {
    const a = p.arms[i];
    layer(base, q => { limb(q, a, spec.armW || 6, sleeve); });
    layer(base, q => { q.rr(a[4] - 2, a[5] + UP - 2, 5, 5, hand); }, 1);
  };
  const leg = i => {
    layer(base, q => limb(q, p.legs[i], 7, spec.pants));
    const [x, y, w, h] = p.feet[i];
    layer(base, q => {
      if (w < 8) q.rr(x, y + UP, w, h, spec.shoes);
      else q.rr(x, y + UP, w, h, spec.shoes).r(x, y + UP, 2, 2, null).r(x, y + UP + h - 1, w, 1, dark(spec.shoes, 0.5));
    }, 1);
  };
  if (spec.back) spec.back(base, 32 + p.d[0], 46 + UP + p.d[1], o);
  arm(0);
  if (!spec.robe) { leg(0); leg(1); }
  const [tx, ty, tw, th] = p.torso;
  layer(base, q => {
    if (spec.robe) {
      const low = frame === 'crouch' ? 79 : p.feet[1][1] + 5, sway = frame.startsWith('run') ? 3 : 0;
      q.poly([tx + 1, ty + UP, tx + tw - 1, ty + UP, tx + tw + 5 + sway, low + UP, tx - 5 - sway, low + UP], spec.top);
    } else q.rr(tx, ty + UP, tw, th, spec.top, 2);
    q.atop();
    if (!spec.robe) q.r(tx, ty + UP + th - 1, tw, 1, dark(spec.top, 0.55));
    spec.wear?.(q, tx, ty + UP, tw, th, o);
    q.atop(false);
  });
  arm(1);
  if (spec.hold) spec.hold(base, p.arms[1][4], p.arms[1][5] + UP, o);
  layer(base, q => spec.head(q, 32 + p.d[0], 46 + UP + p.d[1], o), 0);
  return base;
}

// ---- heads ---------------------------------------------------------------------------------------
const eye = (q, x, y, o, c = C.line, w = 3, h = 4) => {
  if (o.blink) return q.r(x, y + 2, w, 1, c);
  return q.r(x, y, w, h, c).p(x + w - 1, y, C.white);
};
const mouth = (q, x, y, o, c = '#7a3b34', w = 5) => (o.talk ? q.rr(x, y - 1, w, 4, c).r(x + 1, y - 1, w - 2, 1, C.white) : q.r(x, y, w, 1,
  c));
/** Round human head with ears, jaw and soft shading; hair and details go on top. */
function head(q, x, y, skin, w = 23, h = 31) {
  const L = x - w / 2, lo = dark(skin, 0.2), hi = light(skin, 0.25);
  q.rr(L - 2, y - h * 0.52, 4, 7, lo).rr(L + w - 2, y - h * 0.52, 4, 7, lo);
  q.rr(L, y - h, w, h * 0.72, skin, 5).poly([L, y - h * 0.42, L + w, y - h * 0.42, L + w - 5, y, L + 5, y], skin);
  q.atop().r(L + w - 5, y - h, 5, h, lo).r(L + 1, y - h + 2, 2, h * 0.5, hi).r(L, y - 3, w, 3, lo).atop(false);
}
const nose = (q, x, y, skin) => q.r(x, y, 3, 4, dark(skin, 0.25)).r(x, y, 1, 3, light(skin, 0.2));

const HEAD = {
  hare(q, x, y, o) {
    const w = '#eef1f6', lean = o.frame.startsWith('run') ? -5 : o.frame === 'jump' ? 3 : 0;
    for (const s of [-1, 1]) {
      q.poly([x + s * 4 - 4, y - 24, x + s * 4 + 4, y - 24, x + s * 6 + 3 + lean, y - 47, x + s * 6 - 3 + lean, y - 47], w);
      q.poly([x + s * 4 - 2, y - 26, x + s * 4 + 2, y - 26, x + s * 6 + 1 + lean, y - 44, x + s * 6 - 1 + lean, y - 44], '#f0a7ad');
    }
    q.e(x, y - 15, 14, 14, w).atop().r(x + 8, y - 30, 8, 32, '#c9d3e6').e(x + 1, y - 8, 7, 5, C.white).atop(false);
    eye(q, x - 7, y - 18, o, '#2b3357', 4, 6);
    eye(q, x + 5, y - 18, o, '#2b3357', 4, 6);
    q.r(x, y - 11, 3, 2, '#e4707c').r(x - 1, y - 8, 2, 1, C.slate).r(x + 2, y - 8, 2, 1, C.slate).r(x, y - 6, 3, o.talk ? 4 : 2, C.white);
    q.r(x - 11, y - 11, 4, 2, '#f4b9bd').r(x + 9, y - 11, 4, 2, '#f4b9bd');
  },
  madk1d(q, x, y, o) {
    const s = '#eec39a', hair = '#5fd9e8';
    head(q, x, y, s, 22, 30);
    q.rr(x - 13, y - 35, 26, 13, '#2b2f4a', 4).r(x - 13, y - 25, 26, 4, '#4a5284').r(x - 3, y - 34, 6, 6, C.mint);
    for (const [dx, h] of [[-12, 6], [-9, 8], [-5, 5], [4, 5], [8, 7], [11, 5]]) q.r(x + dx, y - 21, 3, h, hair).p(x + dx, y - 21 + h,
      dark(hair));
    q.r(x - 10, y - 17, 9, 6, C.line).r(x + 2, y - 17, 9, 6, C.line).r(x - 1, y - 16, 3, 1, C.line);
    q.r(x - 9, y - 16, 7, 2, '#ff7ad9').r(x + 3, y - 16, 7, 2, '#ff7ad9').r(x - 9, y - 14, 3, 1, C.white).r(x + 3, y - 14, 3, 1, C.white);
    nose(q, x, y - 11, s);
    if (o.talk) mouth(q, x - 2, y - 5, o); else q.r(x - 2, y - 5, 7, 1, '#7a3b34').p(x + 5, y - 6, '#7a3b34');
    q.rr(x - 16, y - 21, 5, 11, C.red).rr(x + 12, y - 21, 5, 11, C.red).l(x - 14, y - 22, x - 8, y - 36, C.line, 2).l(x + 14, y - 22,
      x + 8, y - 36, C.line, 2);
  },
  capybara(q, x, y, o) {
    const f = '#a8703f', lo = '#7c4e2c';
    q.rr(x - 12, y - 31, 6, 6, lo, 2).rr(x + 5, y - 31, 6, 6, lo, 2);
    q.rr(x - 13, y - 28, 26, 26, f, 5).rr(x - 5, y - 18, 21, 17, '#b9824e', 4);
    q.atop().r(x + 9, y - 30, 8, 30, lo).speck(x - 14, y - 29, 24, 27, '#c08a55', 0.12, 5).r(x - 13, y - 4, 30, 4, lo).atop(false);
    q.r(x + 8, y - 17, 7, 5, C.line).r(x + 9, y - 17, 2, 1, '#6b5a55').r(x + 2, y - 6, 11, 1, C.line).r(x + 11, y - 11, 1, 5, C.line);
    if (o.talk) q.r(x + 3, y - 6, 9, 3, '#5a2a2a');
    q.r(x - 7, y - 20, 6, 2, C.line).r(x - 7, y - 21, 6, 1, lo);
    q.e(x - 1, y - 34, 6.5, 5.5, '#f29a2e').atop().e(x - 3, y - 36, 2.5, 1.6, '#ffd27a').atop(false).r(x - 2, y - 41, 2, 3, '#3f7a3c')
      .r(x, y - 41, 4, 2, C.teal);
  },
  macan(q, x, y, o) {
    const s = '#d9a578', hair = '#1d1a26';
    head(q, x, y, s, 23, 31);
    q.rr(x - 12, y - 34, 24, 11, hair, 4).r(x - 12, y - 25, 3, 8, hair).r(x + 9, y - 25, 3, 8, hair).r(x - 8, y - 24, 16, 1, '#3a3347');
    q.atop().r(x - 12, y - 11, 4, 10, hair).r(x + 8, y - 11, 4, 10, hair).r(x - 9, y - 4, 18, 5, hair).r(x - 5, y - 9, 11, 2, hair)
      .atop(false);
    q.r(x - 9, y - 20, 7, 2, hair).r(x + 3, y - 20, 7, 2, hair);
    eye(q, x - 7, y - 17, o); eye(q, x + 4, y - 17, o);
    nose(q, x, y - 14, s);
    mouth(q, x - 2, y - 6, o, '#8a4438', 6);
  },
  floppa(q, x, y, o) {
    const f = '#d98a3f', lo = '#a45f28', hi = '#f0b36a';
    for (const s of [-1, 1]) q.poly([x + s * 13, y - 20, x + s * 3, y - 27, x + s * 11, y - 40], f).poly([x + s * 11, y - 24, x + s * 6,
      y - 27, x + s * 10, y - 35], '#5a3020');
    for (const s of [-1, 1]) q.l(x + s * 11, y - 39, x + s * 13, y - 45, C.line, 2);
    q.e(x, y - 15, 15, 14, f).atop().r(x + 9, y - 30, 8, 32, lo).e(x + 1, y - 7, 8, 6, '#f7e6cf').r(x - 3, y - 29, 2, 6, lo).r(x + 1,
      y - 29, 2, 7, lo).r(x + 5, y - 29, 2, 6, lo);
    q.r(x - 14, y - 14, 5, 1, lo).r(x - 14, y - 11, 4, 1, lo).e(x - 7, y - 25, 4, 2, hi).atop(false);
    if (o.blink) q.r(x - 9, y - 15, 6, 1, C.line).r(x + 4, y - 15, 6, 1, C.line);
    else for (const dx of [-9, 4]) q.rr(x + dx, y - 18, 6, 5, '#f7ec6a').r(x + dx + 2, y - 18, 2, 5, C.line).r(x + dx - 1, y - 19, 7, 1,
      C.line);
    q.r(x - 1, y - 12, 4, 2, '#c4565c').r(x - 2, y - 8, 2, 1, C.line).r(x + 2, y - 8, 2, 1, C.line).r(x, y - 10, 1, 2, C.line);
    if (o.talk) q.r(x - 1, y - 7, 4, 3, '#7a2f35');
    q.r(x - 17, y - 9, 7, 1, C.white).r(x + 10, y - 9, 7, 1, C.white).r(x - 16, y - 6, 6, 1, C.white).r(x + 10, y - 6, 6, 1, C.white);
  },
  tik(q, x, y, o) {
    const s = '#e8bb93', g = '#d6dbe6';
    head(q, x, y, s, 23, 30);
    q.rr(x - 11, y - 46, 22, 18, '#3a2f4a', 2).r(x - 15, y - 30, 30, 4, '#3a2f4a').r(x - 11, y - 33, 22, 3, C.gold).e(x + 4, y - 32, 4, 4,
      C.lemon).r(x + 3, y - 34, 1, 3, C.line).r(x + 3, y - 32, 3, 1, C.line);
    q.r(x - 13, y - 26, 4, 11, g).r(x + 9, y - 26, 4, 11, g).r(x - 9, y - 20, 7, 2, g).r(x + 3, y - 21, 7, 2, g);
    eye(q, x - 7, y - 17, o, '#3a2f4a', 3, 3);
    q.e(x + 6, y - 15.5, 5, 5, C.gold).e(x + 6, y - 15.5, 3.6, 3.6, '#cfe8ea');
    eye(q, x + 5, y - 17, o, '#3a2f4a', 3, 3);
    q.l(x + 11, y - 14, x + 13, y - 2, C.gold);
    q.rr(x - 1, y - 14, 5, 6, '#e39a83', 2);
    // The moustache shows the hour hand and the minute hand: 23:48.
    q.poly([x + 1, y - 9, x - 15, y - 13, x - 13, y - 9, x + 1, y - 5], g).poly([x + 2, y - 9, x + 13, y - 11, x + 11, y - 6, x + 2,
      y - 5], g);
    if (o.talk) q.r(x - 1, y - 5, 5, 3, '#7a3b34');
    q.rr(x - 5, y - 3, 12, 5, g, 2);
  },
  nyura(q, x, y, o) {
    const s = '#eebb98', k = '#c23b47';
    q.rr(x - 15, y - 34, 30, 34, k, 8).atop().r(x + 9, y - 34, 6, 36, dark(k)).atop(false);
    for (const [a, b] of [[-11, -29], [-2, -32], [7, -29], [-13, -20], [11, -18], [-12, -8], [10, -7]]) q.e(x + a, y + b, 2, 2, C.lemon)
      .p(x + a, y + b, C.white);
    q.rr(x - 9, y - 25, 19, 23, s, 5).atop().r(x + 6, y - 25, 4, 23, dark(s, 0.15)).atop(false).rr(x - 8, y - 27, 17, 5, '#d6dbe6', 2);
    q.e(x - 4, y - 15, 5, 4.6, C.gold).e(x + 6, y - 15, 5, 4.6, C.gold).e(x - 4, y - 15, 3.8, 3.4, '#dff1f2').e(x + 6, y - 15, 3.8, 3.4,
      '#dff1f2');
    eye(q, x - 5, y - 17, o, C.line, 2, 3); eye(q, x + 5, y - 17, o, C.line, 2, 3);
    q.rr(x, y - 13, 4, 4, '#e39a83').r(x - 7, y - 10, 3, 2, '#f0a08e').r(x + 7, y - 10, 3, 2, '#f0a08e');
    mouth(q, x - 1, y - 6, o, '#9a4038', 6);
    q.poly([x - 6, y - 2, x + 8, y - 2, x + 12, y + 5, x + 1, y + 2, x - 9, y + 5], k);
  },
  tolik(q, x, y, o) {
    const s = '#f0c39c';
    head(q, x, y, s, 22, 30);
    q.rr(x - 13, y - 35, 25, 13, C.gold, 4).r(x - 13, y - 25, 32, 4, dark(C.gold)).r(x - 4, y - 33, 9, 6, C.white).r(x - 2, y - 32, 5, 4,
      C.red);
    for (const dx of [-12, 9]) q.r(x + dx, y - 21, 3, 6, '#8a4b2a');
    eye(q, x - 6, y - 18, o); eye(q, x + 5, y - 18, o);
    q.r(x - 7, y - 21, 5, 1, '#8a4b2a').r(x + 4, y - 22, 5, 1, '#8a4b2a');
    nose(q, x, y - 14, s);
    for (const [a, b] of [[-7, -12], [-5, -10], [5, -12], [8, -11], [7, -9]]) q.p(x + a, y + b, '#c98052');
    mouth(q, x - 3, y - 6, o, '#7a3b34', 8);
  },
  purga(q, x, y, o) {
    const s = '#d99a72', hair = '#4a3426';
    head(q, x, y, s, 25, 32);
    q.rr(x - 13, y - 36, 26, 10, hair, 4).r(x - 13, y - 29, 26, 5, C.red).r(x - 13, y - 27, 26, 1, C.white).r(x + 12, y - 28, 5, 3, C.red)
      .r(x + 14, y - 26, 4, 4, C.red);
    q.r(x - 9, y - 21, 7, 3, hair).r(x + 3, y - 21, 7, 3, hair);
    eye(q, x - 7, y - 17, o); eye(q, x + 5, y - 17, o);
    q.rr(x - 1, y - 14, 5, 5, dark(s, 0.2), 1).rr(x - 9, y - 9, 20, 5, hair, 2).r(x - 10, y - 7, 4, 5, hair).r(x + 8, y - 7, 4, 5, hair);
    if (o.talk) q.r(x - 2, y - 4, 7, 3, '#6a2f2a');
    q.l(x - 8, y, x + 2, y + 7, C.mint).e(x + 3, y + 7, 3, 2.4, C.lemon);
  },
  ded(q, x, y, o) {
    const s = '#c9c1cf', b = '#dfeaf2', coat = '#56649a', mad = o.mad;
    q.rr(x - 14, y - 37, 28, 15, coat, 6).atop().r(x + 6, y - 37, 9, 15, dark(coat)).atop(false).rr(x - 16, y - 27, 32, 7, '#8ea3c4', 2)
      .speck(x - 16, y - 27, 32, 7, C.white, 0.2, 3);
    q.r(x - 11, y - 21, 22, 13, s).atop().r(x + 6, y - 21, 5, 13, dark(s)).atop(false);
    q.poly([x - 12, y - 20, x - 1, y - 16, x - 1, y - 13, x - 12, y - 17], b).poly([x + 12, y - 20, x + 2, y - 16, x + 2, y - 13, x + 12,
      y - 17], b);
    const e = mad ? '#8cf5ff' : '#4a5284';
    if (o.blink) q.r(x - 7, y - 13, 4, 1, C.line).r(x + 4, y - 13, 4, 1, C.line);
    else q.r(x - 7, y - 14, 4, 3, C.white).r(x - 5, y - 14, 2, 3, e).r(x + 4, y - 14, 4, 3, C.white).r(x + 4, y - 14, 2, 3, e);
    q.rr(x - 2, y - 13, 6, 7, '#b99bb0', 2);
    q.poly([x - 14, y - 11, x - 3, y - 8, x + 1, y - 6, x + 4, y - 8, x + 14, y - 11, x + 12, y + 6, x + 4, y + 17, x - 4, y + 16, x - 11,
      y + 6], b);
    q.atop();
    for (let i = -10; i < 12; i += 4) q.l(x + i, y - 5, x + i * 0.6, y + 14, '#b9cbe0');
    q.r(x + 7, y - 8, 8, 24, '#8ea3c4').atop(false);
    if (o.talk) q.r(x - 1, y - 4, 5, 3, '#5a3a55');
  },
  snegur(q, x, y, o) {
    const s = '#fbe3d6', hair = '#f0cf7a', k = '#5aa7f2';
    q.rr(x - 13, y - 29, 26, 27, hair, 6).l(x + 11, y - 8, x + 13, y + 14, hair, 6).r(x + 9, y + 12, 8, 3, k).l(x + 12, y + 15, x + 14,
      y + 20, hair, 4);
    q.atop().r(x + 8, y - 28, 5, 24, dark(hair, 0.18)).atop(false);
    q.rr(x - 9, y - 24, 19, 23, s, 5).atop().r(x + 6, y - 24, 4, 24, dark(s, 0.1)).r(x - 9, y - 24, 19, 3, hair).atop(false);
    q.poly([x - 14, y - 25, x - 10, y - 37, x, y - 45, x + 10, y - 37, x + 14, y - 25], k).poly([x - 10, y - 27, x - 7, y - 36, x, y - 41,
      x + 7, y - 36, x + 10, y - 27], light(k, 0.35));
    q.e(x, y - 33, 3, 4, C.white).p(x - 6, y - 31, C.white).p(x + 6, y - 31, C.white).r(x - 14, y - 27, 28, 4, C.white);
    for (const dx of [-6, 4]) { eye(q, x + dx, y - 17, o, '#2b63a8', 4, 5); q.r(x + dx - 1, y - 18, 5, 1, C.line); }
    q.p(x + 1, y - 11, '#e7a99b').r(x - 8, y - 11, 3, 2, '#f7b4b0').r(x + 7, y - 11, 3, 2, '#f7b4b0');
    mouth(q, x - 1, y - 7, o, '#c9566a', 5);
  },
  kid(q, x, y, o) {
    const s = '#f4cba6';
    q.rr(x - 11, y - 24, 22, 23, s, 5).atop().r(x + 6, y - 24, 6, 24, dark(s, 0.15)).atop(false);
    q.rr(x - 13, y - 31, 26, 13, C.teal, 5).r(x - 13, y - 21, 26, 4, C.mint).e(x, y - 33, 4, 4, C.white).r(x - 14, y - 19, 4, 14, C.teal)
      .r(x + 10, y - 19, 4, 14, C.teal);
    eye(q, x - 6, y - 14, o, C.line, 3, 5); eye(q, x + 4, y - 14, o, C.line, 3, 5);
    q.p(x, y - 8, '#d98a72').r(x - 9, y - 8, 3, 2, '#f29a8e').r(x + 7, y - 8, 3, 2, '#f29a8e');
    mouth(q, x - 1, y - 5, o, '#9a4038', 5);
  },
  streamer(q, x, y, o) {
    const s = '#edc4a4', hair = '#b07cf0';
    head(q, x, y, s, 22, 29);
    q.rr(x - 13, y - 34, 26, 12, hair, 5).r(x - 13, y - 26, 5, 12, hair).poly([x - 8, y - 23, x + 11, y - 23, x + 4, y - 17], hair)
      .rr(x - 15, y - 22, 5, 10, C.line).rr(x + 11, y - 22, 5, 10, C.line).l(x - 13, y - 22, x, y - 37, C.line, 2).l(x + 13, y - 22, x,
      y - 37, C.line, 2);
    eye(q, x - 6, y - 16, o); eye(q, x + 5, y - 16, o);
    nose(q, x, y - 12, s);
    mouth(q, x - 2, y - 5, o, '#7a3b34', 6);
    q.l(x + 13, y - 13, x + 7, y - 4, C.line).r(x + 4, y - 5, 3, 3, C.red);
  },
  janitor(q, x, y, o) {
    const s = '#d8a88a';
    head(q, x, y, s, 23, 30);
    q.rr(x - 13, y - 35, 26, 13, '#6b4a34', 5).r(x - 13, y - 25, 26, 4, '#8f6a4c').r(x - 16, y - 23, 5, 14, '#6b4a34').r(x + 11, y - 23,
      5, 14, '#6b4a34');
    eye(q, x - 6, y - 17, o); eye(q, x + 5, y - 17, o);
    q.rr(x - 1, y - 14, 5, 5, '#d98a72', 1).rr(x - 7, y - 9, 16, 4, '#9a9aa8', 1);
    if (o.talk) q.r(x - 1, y - 5, 5, 3, '#6a2f2a');
    q.atop().dith(x - 11, y - 8, 22, 8, '#a98a80', 0.4).atop(false);
  },
};

// ---- outfits -------------------------------------------------------------------------------------
const scarf = (q, x, y, w, c) => q.r(x + 1, y, w - 2, 4, c).r(x + w - 7, y + 3, 4, 8, dark(c, 0.15)).r(x + w - 7, y + 10, 4, 1, light(c));
const buttons = (q, x, y, n, c) => { for (let i = 0; i < n; i++) q.r(x, y + i * 4, 2, 2, c); };

export const CAST = {
  zaya: { skin: '#eef1f6', top: '#3f6fb8', pants: '#2b3357', shoes: C.white, head: HEAD.hare, hat: [0, 29, 22],
    wear(q, x, y, w) { scarf(q, x, y, w, C.red); q.r(x + 4, y + 9, w - 8, 5, light('#3f6fb8', 0.2)); },
    back(q, x, y) { q.e(x - 11, y + 13, 4, 4, C.white); } },
  madk1d: { skin: '#eec39a', top: '#8fdc3c', sleeve: '#8fdc3c', pants: '#23273f', shoes: '#ff7ad9', head: HEAD.madk1d, hat: [0, 35, 26],
    wear(q, x, y, w) { q.r(x + 6, y, 1, 8, C.white).r(x + 10, y, 1, 8, C.white).r(x + 3, y + 10, w - 6, 4, '#5fa524').r(x + 6, y + 3, 5,
      5, C.line).r(x + 7, y + 4, 3, 3, C.lemon); } },
  capybara: { skin: '#a8703f', top: '#e9dfc9', pants: '#8f5c33', shoes: '#5a3a26', head: HEAD.capybara, hat: [-1, 39, 24],
    wear(q, x, y, w, h) { q.poly([x + 4, y, x + w - 4, y, x + w / 2, y + 10], '#a8703f').r(x, y + h - 6, w, 3, C.mint).r(x + 10,
      y + h - 6, 3, 6, C.teal); } },
  macan: { skin: '#d9a578', top: '#1f1f2b', pants: '#2a2c3d', shoes: '#e8e8ee', head: HEAD.macan, hat: [0, 34, 24],
    wear(q, x, y, w, h) { q.r(x + 4, y, 9, h, '#3a3c50').r(x + 8, y, 1, h, C.mist).l(x + 5, y, x + 8, y + 7, C.gold).l(x + 12, y, x + 9,
      y + 7, C.gold).e(x + 8.5, y + 8, 2, 2, C.lemon); } },
  floppa: { skin: '#d98a3f', top: '#d98a3f', pants: '#c47732', shoes: '#f7e6cf', gloves: '#f7e6cf', head: HEAD.floppa, hat: [0, 30, 24],
    wear(q, x, y, w, h) { q.e(x + w / 2, y + h * 0.62, 6, 8, '#f7e6cf').r(x + 2, y, w - 4, 3, C.red).e(x + 8.5, y + 4, 2, 2, C.lemon); },
    back(q, x, y, o) { const s = o.blink ? 3 : 0; q.l(x - 8, y + 16, x - 17, y + 11 - s, C.line, 6).l(x - 17, y + 11 - s, x - 18,
      y + 2 - s, C.line, 6).l(x - 8, y + 16, x - 17, y + 11 - s, '#d98a3f', 4).l(x - 17, y + 11 - s, x - 18, y + 2 - s, '#a45f28', 4); } },
  tik: { skin: '#e8bb93', top: '#5a4a6e', pants: '#3a3a52', shoes: '#2a2433', head: HEAD.tik, name: 'Тик-Тихоныч', pitch: 0.7,
    wear(q, x, y, w, h) { q.r(x + 5, y, 7, h, C.white).r(x + 7, y, 3, 4, C.red).r(x + 5, y + 6, 1, h, C.gold).l(x + 1, y + 11, x + 6,
      y + 12, C.gold).e(x + 13, y + 12, 3, 3, C.gold).p(x + 13, y + 11, C.line); } },
  nyura: { skin: '#eebb98', top: '#6a4a8a', pants: '#4a3a5a', shoes: '#4a4a55', robe: true, head: HEAD.nyura, name: 'Баба Нюра',
    pitch: 1.25,
    wear(q, x, y) { q.r(x - 8, y + 14, 40, 3, '#8a68aa').poly([x + 2, y + 9, x + 15, y + 9, x + 18, y + 30, x - 1, y + 30], '#dfeaf2')
      .speck(x - 1, y + 10, 20, 18, C.red, 0.06, 8); } },
  tolik: { skin: '#f0c39c', top: C.gold, pants: '#3a4568', shoes: C.white, head: HEAD.tolik, name: 'Курьер Толик', pitch: 1.1,
    wear(q, x, y, w, h) { q.r(x, y + 8, w, 3, C.white).r(x + 8, y, 1, h, dark(C.gold)).l(x, y, x + 9, y + h, '#7d4a1c', 2); } },
  purga: { skin: '#d99a72', top: '#c23b47', sleeve: '#d99a72', pants: '#2b3357', shoes: '#dfeaf2', armW: 9, head: HEAD.purga,
    name: 'Тренер Пурга', pitch: 0.55,
    wear(q, x, y, w) { q.r(x + 3, y, 3, 5, '#d99a72').r(x + w - 6, y, 3, 5, '#d99a72').r(x + 5, y + 7, 7, 5, C.white).r(x + 6, y + 9, 5,
      1, C.red); } },
  ded: { skin: '#c9c1cf', top: '#56649a', gloves: '#2b3357', pants: '#2b3357', shoes: '#1c2138', robe: true, armW: 8, head: HEAD.ded,
    name: 'Сосед', pitch: 0.45,
    wear(q, x, y, w) { q.r(x + 6, y, 6, 50, '#8ea3c4').speck(x + 6, y, 6, 50, C.white, 0.25, 4).r(x - 9, y + 13, w + 18, 4, '#2b3357')
      .r(x + 7, y + 12, 5, 6, C.mist).r(x - 10, y + 32, w + 20, 6, '#8ea3c4').speck(x - 10, y + 32, w + 20, 6, C.white, 0.25, 6); } },
  snegur: { skin: '#fbe3d6', top: '#5aa7f2', gloves: C.white, pants: '#3f6fb8', shoes: C.white, robe: true, head: HEAD.snegur,
    name: 'Снегурочка', pitch: 1.6,
    wear(q, x, y, w) { q.r(x + 6, y, 5, 50, C.white).r(x - 10, y + 31, w + 20, 5, C.white).r(x - 8, y + 12, w + 16, 2, '#2b63a8');
      buttons(q, x + 7, y + 4, 5, '#8fd0ff'); q.speck(x - 9, y, w + 18, 36, '#bfe3ff', 0.05, 9); } },
  kid: { skin: '#f4cba6', top: C.red, gloves: C.lemon, pants: '#3a4568', shoes: '#4a5284', head: HEAD.kid, name: 'Митя', pitch: 1.8,
    wear(q, x, y, w, h) { q.r(x + 8, y, 1, h, C.white).r(x, y + 9, w, 2, C.wine); } },
  streamer: { skin: '#edc4a4', top: '#2b2f4a', pants: '#4a5284', shoes: C.mint, head: HEAD.streamer, name: 'Стримерша Лада', pitch: 1.4,
    wear(q, x, y, w) { q.r(x + 4, y + 5, 9, 6, '#b07cf0').r(x + 6, y + 7, 2, 2, C.white).r(x + 10, y + 7, 2, 2, C.white).r(x, y, w, 2,
      '#b07cf0'); } },
  janitor: { skin: '#d8a88a', top: '#c9742c', pants: '#4a4a55', shoes: '#2a2433', head: HEAD.janitor, name: 'Дворник Семёныч', pitch: 0.65,
    wear(q, x, y, w, h) { q.r(x, y + 9, w, 3, C.lemon).r(x + 3, y, 2, h, C.lemon).r(x + w - 5, y, 2, h, C.lemon); },
    hold(q, x, y, o) { if (o.frame.startsWith('idle') || o.talk) q.l(x + 3, y - 26, x + 5, 86, C.line, 4).l(x + 3, y - 26, x + 5, 86,
      C.wood, 2).rr(x - 2, 82, 15, 12, C.line).rr(x - 1, 83, 13, 10, C.mist); } },
};
/** The same man in the coat turned the right way out. */
CAST.moroz = { ...CAST.ded, top: '#c23b47', gloves: C.white, name: 'Дед Мороз', wear(q, x, y, w) {
  q.r(x + 6, y, 6, 50, C.white).r(x - 9, y + 13, w + 18, 4, C.gold).r(x + 7, y + 12, 5, 6, C.lemon).r(x - 10, y + 32, w + 20, 6, C.white);
}, head(q, x, y, o) {
  HEAD.ded(q, x, y, o);
  q.rr(x - 14, y - 37, 28, 11, '#c23b47', 5).atop().r(x + 6, y - 37, 9, 11, '#8f2636').atop(false).rr(x - 16, y - 27, 32, 7, C.white, 2);
} };
