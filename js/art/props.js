import { C, dark, light, mix } from './palette.js';
import { sprite } from './paint.js';
import { fir } from './sky.js';
import { Rng, hash } from '../core/util.js';

/**
 * A prop: { w, h, draw(q, o), text(o), lights, anim(cx, x, y, t, o, sky) }.
 * Coordinates start at the upper left corner of the prop; it stands on its bottom edge.
 * A light is [x, y, radius, colour, strength, 'night'|'always'].
 */
export const PROPS = {};
export const prop = (name, w, h, draw, extra = {}) => { PROPS[name] = { name, w, h, draw, ...extra }; };

export function propArt(name, o = {}) {
  const p = PROPS[name], key = `${name}:${JSON.stringify(o)}`, w = o.w || p.w, h = o.h || p.h;
  return sprite(key, w, h, q => p.draw(q, { ...o, w, h }));
}

// ---- building blocks -----------------------------------------------------------------------------
export function pane(q, x, y, w, h, lit = true, frame = '#5a3b2c', cool = false) {
  const a = cool ? '#8fe0ff' : '#f7d66a', b = cool ? '#d8f6ff' : '#ffedb0';
  q.r(x - 2, y - 2, w + 4, h + 4, C.line).r(x - 1, y - 1, w + 2, h + 2, frame).r(x, y, w, h, lit ? a : '#26305a');
  if (lit) q.r(x, y, w, Math.round(h * 0.4), b).r(x, y + h - 2, w, 2, dark(a, 0.2));
  else q.l(x + 1, y + h - 2, x + w - 2, y + 1, '#4a5284').l(x + 3, y + h - 1, x + w - 1, y + 3, '#36427a');
  q.r(x + Math.floor(w / 2), y, 1, h, frame);
  if (h > 12) q.r(x, y + Math.floor(h * 0.42), w, 1, frame);
  q.r(x - 3, y + h + 1, w + 6, 2, C.white).r(x - 3, y + h + 3, w + 6, 1, C.mist);
}
export function siding(q, x, y, w, h, c, step = 8) {
  q.r(x, y, w, h, c);
  for (let j = 0; j < h; j += step) {
    q.r(x, y + j, w, 1, dark(c, 0.38)).r(x, y + j + 1, w, 1, light(c, 0.12));
    for (let i = 0; i < w; i += 5) if (hash(x + i, y + j, 2) < 0.22) q.r(x + i, y + j + 3 + (i % 3), 4, 1, dark(c, 0.15));
  }
  return q;
}
export function bricks(q, x, y, w, h, c) {
  q.r(x, y, w, h, c);
  for (let j = 0; j < h; j += 6) {
    q.r(x, y + j, w, 1, dark(c, 0.32));
    for (let i = (j / 6) % 2 * 6; i < w; i += 12) q.r(x + i, y + j, 1, 6, dark(c, 0.32));
    for (let i = 0; i < w; i += 12) if (hash(x + i, y + j, 4) < 0.24) q.r(x + i + 1, y + j + 1, Math.min(11, w - i - 1), 5, hash(i,
      j) < 0.5 ? dark(c, 0.14) : light(c, 0.1));
  }
  return q;
}
/** Gable roof: `y` is the eaves, snow lies thick and hangs over the edge. */
export function gable(q, x, y, w, h, wall, over = 12, t = 10) {
  const m = x + w / 2;
  q.poly([x, y, m, y - h, x + w, y], wall);
  q.poly([x - over, y + 5, m, y - h - 1, x + w + over, y + 5, x + w + over, y + 9, m, y - h + 5, x - over, y + 9], '#3a2c3a');
  q.poly([x - over - 2, y + 4, m, y - h - t, x + w + over + 2, y + 4, x + w + over, y + 1 + t * 0.4, m, y - h + 1, x - over,
    y + 1 + t * 0.4], C.white);
  q.poly([m, y - h - t + 3, x + w + over + 2, y + 5, x + w + over, y + 1 + t * 0.4, m, y - h + 1], C.frost);
  for (let i = -over; i < w + over; i += 5) {
    const k = Math.abs(i - w / 2) / (w / 2 + over), Y = y - h + (h + 4) * k + 3, n = 2 + hash(i, w) * 7;
    if (k > 0.12) q.l(x + i, Y, x + i, Y + n, n > 6 ? '#bfe6f2' : C.snow, n > 5 ? 2 : 1);
  }
  return q;
}
export function chimney(q, x, y, h, c = '#7a4650') {
  bricks(q, x, y - h, 14, h, c).r(x - 2, y - h - 3, 18, 4, dark(c, 0.3)).r(x - 2, y - h - 7, 18, 4, C.white);
}
export function gate(q, x, y, w, h, c, knob = C.gold) {
  q.r(x - 3, y - 3, w + 6, h + 3, C.line).r(x - 2, y - 2, w + 4, h + 2, light(c, 0.25)).r(x, y, w, h, c);
  q.r(x + 3, y + 3, w - 6, h * 0.38, dark(c, 0.2)).r(x + 3, y + h * 0.52, w - 6, h * 0.4, dark(c, 0.2)).r(x + 3, y + 3, w - 6, 1, dark(c,
    0.45)).r(x + 3, y + h * 0.52, w - 6, 1, dark(c, 0.45));
  q.r(x + w - 6, y + h * 0.48, 3, 3, knob);
}
const smoke = (x, y) => (cx, X, Y, t) => {
  for (let i = 0; i < 7; i++) {
    const u = (t * 0.16 + i / 7) % 1;
    cx.globalAlpha = 0.34 * (1 - u) * Math.min(1, u * 6);
    cx.fillStyle = C.frost;
    const r = 3 + u * 9;
    cx.beginPath();
    cx.arc(Math.round(X + x + Math.sin(u * 5 + i) * 4 + u * 26), Math.round(Y + y - u * 54), r, 0, 7);
    cx.fill();
  }
  cx.globalAlpha = 1;
};
const BULBS = ['#ff6b6b', '#ffd95e', '#6bf29a', '#6bc5ff', '#ff8ae0'];
/** Blinking bulbs along a list of points. */
export function bulbs(cx, pts, t, X = 0, Y = 0) {
  for (let i = 0; i < pts.length; i++) {
    const on = (Math.floor(t * 1.6) + i) % 3 !== 0;
    cx.fillStyle = on ? BULBS[i % 5] : mix(BULBS[i % 5], C.line, 0.55);
    cx.fillRect(Math.round(X + pts[i][0]), Math.round(Y + pts[i][1]), 2, 3);
    if (on) { cx.globalAlpha = 0.25; cx.fillRect(Math.round(X + pts[i][0]) - 1, Math.round(Y + pts[i][1]) - 1, 4, 5); cx.globalAlpha = 1; }
  }
}
export const sag = (x0, y0, x1, y1, drop, n) => Array.from({ length: n }, (_, i) => {
  const k = (i + 0.5) / n;
  return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * drop];
});
const wire = (q, pts, c = '#1f3b33') => { for (let i = 1; i < pts.length; i++) q.l(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c);
  };

// ---- town ----------------------------------------------------------------------------------------
prop('home', 252, 196, q => {
  siding(q, 26, 98, 200, 98, '#8f5b45');
  q.r(26, 188, 200, 8, '#4a5284').r(26, 188, 200, 1, C.steel);
  chimney(q, 168, 62, 40);
  gable(q, 26, 98, 200, 76, '#7a4a3c', 16, 12);
  q.e(126, 66, 13, 13, C.line).e(126, 66, 11, 11, '#f7d66a').e(126, 63, 9, 7, '#ffedb0').r(125, 55, 2, 22, '#5a3b2c').r(115, 65, 22, 2,
    '#5a3b2c');
  pane(q, 44, 122, 34, 32); pane(q, 172, 122, 34, 32);
  gate(q, 104, 118, 40, 74, '#2f6f7b');
  q.e(124, 138, 9, 9, C.teal).e(124, 138, 5, 5, '#2f6f7b').r(122, 145, 4, 4, C.red).p(118, 133, C.red).p(130, 134, C.red).p(124, 129,
    C.lemon);
  q.r(60, 79, 132, 17, C.line).r(62, 81, 128, 13, '#2f5aa8').r(62, 81, 128, 1, '#8fb0e8');
  q.r(94, 188, 60, 8, '#6473a3').r(94, 186, 60, 3, C.white).r(92, 105, 64, 5, '#5a3b2c').poly([88, 106, 124, 94, 160, 106], C.white);
  wire(q, sag(16, 104, 90, 108, 9, 14)); wire(q, sag(158, 108, 236, 104, 9, 14));
}, {
  text: () => [['ул. Династиевская, 31', 65, 92, C.white]],
  lights: [[61, 138, 70, '#ffce7a', 0.95, 'night'], [189, 138, 70, '#ffce7a', 0.95, 'night'], [126, 66, 46, '#ffce7a', 0.8, 'night'],
    [124, 120, 60, '#ffce7a', 0.7, 'night']],
  anim(cx, x, y, t) { bulbs(cx, [...sag(16, 104, 90, 108, 9, 9), ...sag(158, 108, 236, 104, 9, 9)], t, x, y); smoke(175, 12)(cx, x, y, t);
    },
});
prop('neighbor', 356, 330, q => {
  const w = '#4a4468';
  siding(q, 40, 150, 276, 180, w, 9);
  for (const x of [40, 172, 306]) q.r(x, 150, 10, 180, '#37325a').r(x, 150, 2, 180, '#6a6390');
  q.r(40, 232, 276, 6, '#37325a').r(40, 231, 276, 1, '#6a6390');
  chimney(q, 88, 96, 60, '#4e4460');
  gable(q, 40, 150, 276, 112, '#423c60', 20, 15);
  pane(q, 160, 88, 36, 34, true, '#2b2748', true);
  q.r(152, 126, 54, 5, '#37325a').r(152, 124, 54, 3, C.white);
  pane(q, 74, 172, 34, 34, false, '#2b2748'); pane(q, 246, 172, 34, 34, true, '#2b2748');
  for (const [x, y] of [[72, 180], [70, 194]]) q.r(x, y, 40, 5, '#7a5a48').r(x, y, 40, 1, '#a07c60').p(x + 2, y + 2, C.line).p(x + 37,
    y + 2, C.line);
  pane(q, 74, 258, 40, 34, true, '#2b2748'); pane(q, 246, 258, 40, 34, false, '#2b2748');
  gate(q, 158, 252, 42, 74, '#2f2a4c', C.mist);
  for (const y of [262, 276, 290]) q.r(153, y, 11, 5, C.mist).r(155, y + 1, 5, 3, C.line);
  q.r(146, 324, 66, 6, C.steel).r(146, 322, 66, 3, C.white).r(140, 243, 78, 5, '#2b2748').poly([134, 244, 179, 228, 224, 244], C.white);
  q.r(58, 316, 40, 14, C.line).r(60, 318, 36, 12, '#6fd8ff').r(60, 318, 36, 3, '#d8f6ff').r(72, 316, 2, 14, C.line).r(84, 316, 2, 14,
    C.line);
  q.l(300, 150, 312, 328, '#2b2748', 3);
  q.l(212, 262, 212, 270, C.line, 1).l(236, 262, 236, 270, C.line, 1).r(204, 269, 41, 31, C.line).r(206, 271, 37, 27, '#d9cfa8').r(206,
    271, 37, 1, C.white);
}, {
  text: () => [['НЕ', 218, 282, '#7d2a44'], ['БЕСП.', 209, 294, '#7d2a44']],
  lights: [[178, 105, 74, '#7fdcff', 0.9, 'night'], [263, 189, 60, '#ffce7a', 0.75, 'night'], [94, 275, 66, '#ffce7a', 0.8, 'night'], [78,
    322, 60, '#6fd8ff', 1, 'always']],
  anim(cx, x, y, t) {
    smoke(95, 24)(cx, x, y, t);
    // Someone short looks out of the cellar light now and then.
    if (t % 17 > 14.4) { cx.fillStyle = '#2b63a8'; cx.fillRect(x + 76 + Math.sin(t) * 6, y + 321, 7, 8);
      cx.fillRect(x + 78 + Math.sin(t) * 6, y + 319, 3, 3); }
  },
});
prop('clock', 210, 306, q => {
  const s = '#56639a', wall = (x, y, w, h) => {
    q.r(x, y, w, h, s);
    for (let j = 0; j < h; j += 12) for (let i = -(j / 12 % 2) * 11; i < w; i += 22) {
      const X = Math.max(x, x + i), W = Math.min(x + w, x + i + 21) - X;
      if (W > 1) { const c = mix(s, hash(i, j) < 0.5 ? '#4a5284' : '#6473a3', hash(i, j, 2) * 0.7); q.r(X, y + j, W, 11, c).r(X, y + j, W,
        1, light(c, 0.2)).r(X, y + j + 10, W, 1, dark(c, 0.25)); }
    }
  };
  wall(28, 216, 154, 90); wall(34, 96, 142, 118);
  q.r(26, 90, 158, 8, C.slate).r(24, 214, 162, 7, C.slate).r(24, 210, 162, 5, C.white);
  q.poly([20, 92, 105, 4, 190, 92], '#1f5f6b').poly([105, 4, 190, 92, 128, 92], '#174a56');
  for (let i = 0; i < 6; i++) q.l(105, 6, 22 + i * 34, 92, '#2f9089');
  q.poly([14, 94, 105, 0, 105, 14, 30, 94], C.white).poly([105, 0, 196, 94, 184, 94, 105, 14], C.frost).r(103, 0, 4, 8, C.gold);
  q.e(105, 156, 53, 53, C.line).e(105, 156, 50, 50, C.gold).e(105, 156, 45, 45, '#2a2433').e(105, 156, 43, 43, '#e9dcae').e(102, 152, 37,
    37, '#f6efcf').e(99, 148, 30, 30, '#fbf6dd');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; q.l(105 + Math.cos(a) * 34, 156 + Math.sin(a) * 34,
    105 + Math.cos(a) * 40, 156 + Math.sin(a) * 40, '#3a2c3a', i % 3 ? 2 : 4); }
  q.l(105, 156, 105 + Math.sin(-1.2566) * 36, 156 - Math.cos(-1.2566) * 36, C.line, 3).l(105, 156, 105 + Math.sin(-0.1) * 23,
    156 - Math.cos(-0.1) * 23, C.line, 5).e(105, 156, 4, 4, C.red);
  for (const x of [42, 150]) pane(q, x, 244, 18, 28, true, '#2b3357');
  q.e(105, 254, 25, 26, C.line).r(80, 254, 50, 52, C.line).e(105, 254, 21, 22, '#5a3b2c').r(84, 254, 42, 52, '#5a3b2c').r(104, 232, 2, 74,
    C.line); for (const y of [260, 286]) q.r(84, y, 42, 4, C.steel); q.e(105, 266, 6, 6, C.gold).e(105, 266, 3, 3, C.line);
}, {
  lights: [[105, 156, 120, '#ffe7a6', 1, 'night'], [51, 258, 40, '#ffce7a', 0.8, 'night'], [159, 258, 40, '#ffce7a', 0.8, 'night'], [105,
    236, 80, '#ffce7a', 0.6, 'night']],
  anim(cx, x, y, t) {
    // The second hand twitches and falls back: time is stuck.
    const a = -0.4 + (t % 1 < 0.18 ? 0.1 : 0), k = 39;
    cx.strokeStyle = C.red; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x + 105.5, y + 156.5); cx.lineTo(x + 105.5 + Math.sin(a) * k,
      y + 156.5 - Math.cos(a) * k); cx.stroke();
  },
});
prop('panel', 372, 470, q => {
  const a = '#6f7fa8', b = '#5d6c98';
  q.r(16, 34, 340, 436, a).r(338, 34, 18, 436, dark(a, 0.25)).r(16, 34, 2, 436, light(a, 0.2));
  for (let j = 0; j < 5; j++) { q.r(16, 34 + j * 84, 340, 2, dark(a, 0.3)).r(16, 36 + j * 84, 340, 1, light(a, 0.15)); }
  for (let i = 0; i < 5; i++) q.r(16 + i * 68, 34, 1, 436, dark(a, 0.28));
  const r = new Rng(5);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
    const x = 34 + i * 68, y = 56 + j * 84;
    if (j === 4 && i === 2) continue;
    pane(q, x, y, 32, 32, r.chance(0.64), '#dfeaf2', r.chance(0.12));
    if (r.chance(0.4)) q.r(x + 2, y + 18, 5, 12, '#6b4a5a').e(x + 4, y + 16, 3, 3, '#6b4a5a');
    if (r.chance(0.35)) q.r(x + 22, y + 24, 6, 6, C.wine).e(x + 25, y + 21, 5, 5, C.teal);
  }
  q.r(8, 26, 356, 10, C.slate).r(6, 20, 360, 7, C.white).r(6, 26, 360, 2, C.mist);
  for (const [x, y] of [[96, 124], [232, 124], [96, 292], [232, 292], [164, 208]]) {
    q.r(x - 6, y - 4, 64, 4, C.slate).r(x - 6, y - 7, 64, 3, C.white).r(x - 4, y - 32, 60, 2, b);
    for (let i = 0; i < 9; i++) q.r(x - 4 + i * 7, y - 30, 2, 26, b);
    q.r(x - 4, y - 30, 60, 1, light(b, 0.3));
  }
  q.r(162, 384, 62, 86, '#4a5284').r(166, 388, 54, 82, '#3a4270').r(172, 396, 20, 74, '#7a5a48').r(194, 396, 20, 74, '#6b4c3e').r(188,
    430, 3, 6, C.gold).r(196, 430, 3, 6, C.gold).r(150, 370, 86, 15, C.line).r(152, 372, 82, 11, '#2b3357').r(148, 365, 90, 6, C.white);
  q.r(210, 343, 132, 18, C.line).r(212, 345, 128, 14, '#2f5aa8').r(212, 345, 128, 1, '#8fb0e8');
  q.r(300, 2, 3, 24, C.steel).r(292, 5, 20, 2, C.steel).r(295, 11, 14, 2, C.steel).r(46, 6, 26, 16, '#7a4650').r(44, 2, 30, 5, C.white);
}, {
  text: () => [['ул. Династиевская, 33', 214, 356, C.white], ['Подъезд 1', 167, 381, C.lemon]],
  plats: [[90, 117, 64], [226, 117, 64], [90, 285, 64], [226, 285, 64], [158, 201, 64], [6, 20, 360]],
  lights: [[118, 72, 70, '#ffce7a', 0.6, 'night'], [254, 156, 70, '#ffce7a', 0.6, 'night'], [186, 240, 80, '#ffce7a', 0.6, 'night'], [118,
    324, 70, '#ffce7a', 0.6, 'night'], [193, 392, 90, '#ffe2a6', 0.9, 'night']],
});
prop('gym', 236, 168, q => {
  bricks(q, 10, 40, 216, 128, '#8a4a52');
  q.r(4, 32, 228, 10, '#4a2f45').r(2, 26, 232, 7, C.white).r(2, 32, 232, 2, C.frost);
  q.r(34, 46, 168, 24, C.line).r(36, 48, 164, 20, '#2a2033');
  pane(q, 26, 88, 58, 44, true, '#2b2748', true); pane(q, 154, 88, 58, 44, true, '#2b2748', true);
  q.r(38, 112, 34, 3, C.line).r(36, 106, 5, 15, C.line).r(69, 106, 5, 15, C.line).e(183, 104, 5, 5, C.line).r(178, 108, 11, 24, C.line);
  gate(q, 98, 96, 40, 72, '#3a4a78', C.lemon);
}, {
  text: () => [['ЗАЛ «ПУРГА»', 78, 62, '#ff9ae4']],
  lights: [[118, 58, 96, '#ff7ad9', 0.85, 'night'], [55, 110, 60, '#a9e8ff', 0.8, 'night'], [183, 110, 60, '#a9e8ff', 0.8, 'night']],
  anim(cx, x, y, t) { cx.globalAlpha = 0.6 + Math.sin(t * 9) * 0.1 - (t % 5 < 0.12 ? 0.4 : 0); cx.strokeStyle = '#ff7ad9';
    cx.strokeRect(x + 36.5, y + 48.5, 163, 19); cx.globalAlpha = 1; },
});
prop('kiosk', 154, 132, q => {
  siding(q, 12, 46, 130, 86, '#2f6f7b');
  q.r(20, 58, 114, 40, C.line).r(22, 60, 110, 36, '#3a2f4a').r(22, 60, 110, 8, '#54456a');
  for (let i = 0; i < 6; i++) q.r(26 + i * 18, 70, 12, 8, [C.red, C.gold, C.mint, '#5aa7f2', '#b07cf0', C.wood][i]).r(26 + i * 18, 79, 14,
    2, C.wood);
  q.r(14, 98, 126, 8, C.wood).r(14, 98, 126, 2, light(C.wood)).r(14, 105, 126, 1, C.line);
  for (let i = 0; i < 9; i++) q.poly([4 + i * 16, 34, 20 + i * 16, 34, 20 + i * 16, 52, 12 + i * 16, 58, 4 + i * 16, 52],
    i % 2 ? C.white : C.red);
  q.r(2, 26, 150, 9, '#5a3b2c').r(0, 18, 154, 9, C.white).r(0, 26, 154, 2, C.frost).r(48, 4, 60, 18, C.line).r(50, 6, 56, 14, C.navy);
  q.r(24, 112, 28, 16, '#255863').r(58, 112, 28, 16, '#255863').r(92, 112, 28, 16, '#255863');
}, {
  text: () => [['ЛАРЁК', 62, 17, C.lemon]],
  lights: [[78, 74, 100, '#ffd08a', 0.95, 'always'], [78, 12, 50, '#ffd08a', 0.5, 'night']],
  anim(cx, x, y, t) { bulbs(cx, Array.from({ length: 12 }, (_, i) => [6 + i * 12.4, 58 + (i % 2) * 2]), t, x, y); },
});
prop('claw', 84, 124, q => {
  q.rr(4, 6, 76, 118, '#a8324a', 3).atop().r(68, 6, 12, 118, '#7d2a44').r(4, 6, 3, 118, '#d9566a').atop(false).out();
  q.r(11, 24, 62, 54, C.line).r(13, 26, 58, 50, '#223a66').grad(13, 26, 58, 30, ['#2c4f86', '#223a66']);
  const r = new Rng(9);
  for (let i = 0; i < 13; i++) { const x = 14 + r.int(0, 47), y = 60 + r.int(0, 8), c = r.pick([C.red, '#4a7fe0', C.gold, C.mint]); q.r(x,
    y, 9, 8, c).r(x + 4, y, 1, 8, C.white).r(x, y, 9, 1, light(c)); }
  q.r(13, 26, 2, 50, '#6fa8d8').l(56, 28, 68, 50, '#5a8ac0').l(52, 28, 68, 57, '#5a8ac0');
  q.r(8, 82, 68, 26, '#c23b47').r(8, 82, 68, 2, '#e8707c').e(24, 94, 8, 7, C.line).e(24, 93, 6, 5, C.lemon).r(44, 87, 4, 14, C.line).r(39,
    92, 14, 4, C.line).r(60, 88, 12, 16, C.line).r(62, 90, 8, 12, '#3a1c2c');
  q.r(2, 2, 80, 5, C.white);
}, {
  text: () => [['ХВАТАЙ', 22, 20, C.lemon]],
  lights: [[42, 50, 74, '#8fd0ff', 1, 'always'], [42, 14, 40, '#ffd95e', 0.7, 'night']],
  anim(cx, x, y, t) {
    const X = x + 40 + Math.sin(t * 0.9) * 20;
    cx.fillStyle = C.mist; cx.fillRect(x + 13, y + 28, 58, 2); cx.fillRect(X, y + 28, 1, 14 + Math.sin(t * 1.7) * 4);
    cx.fillRect(X - 4, y + 42 + Math.sin(t * 1.7) * 4, 9, 2); cx.fillRect(X - 5, y + 44 + Math.sin(t * 1.7) * 4, 2, 5); cx.fillRect(X + 4,
      y + 44 + Math.sin(t * 1.7) * 4, 2, 5);
    bulbs(cx, Array.from({ length: 6 }, (_, i) => [8 + i * 13, 8]), t * 2, x, y);
  },
});
prop('mine', 240, 190, q => {
  q.poly([0, 190, 14, 96, 58, 34, 122, 6, 186, 30, 228, 92, 240, 190], '#4a4460').atop();
  for (let i = 0; i < 70; i++) { const x = hash(i, 1) * 240, y = hash(i, 2) * 190; q.r(x, y, 12 + hash(i, 3) * 14, 6, hash(i,
    4) < 0.5 ? '#574f70' : '#3f3956').r(x, y, 12, 1, '#6f668c'); }
  q.atop(false).snow(8, 4);
  q.r(66, 74, 108, 116, C.line).r(72, 82, 96, 108, '#0f0d18');
  for (const x of [62, 164]) q.r(x, 70, 14, 120, '#7a5038').r(x, 70, 3, 120, '#a87450').r(x + 11, 70, 3, 120, '#4c3126');
  q.r(54, 62, 132, 15, '#8a5a3c').r(54, 62, 132, 3, '#b27c54').r(54, 74, 132, 3, '#4c3126').r(54, 57, 132, 6, C.white);
}, { text: () => [['ШАХТА «КОММЕНТАРИИ»', 62, 74, C.lemon]], lights: [[120, 60, 70, '#ffd08a', 0.8, 'night']] });
prop('planks', 112, 112, q => {
  for (const [x0, y0, x1, y1] of [[2, 16, 110, 26], [4, 92, 108, 70], [2, 42, 108, 62], [10, 104, 100, 8]]) {
    q.l(x0, y0, x1, y1, C.line, 13).l(x0, y0, x1, y1, '#a07148', 11).l(x0, y0 - 3, x1, y1 - 3, '#c4925f', 2);
    q.r(x0 + 3, y0 - 1, 2, 2, C.line).r(x1 - 6, y1 - 1, 2, 2, C.line);
  }
}, {});
prop('citytree', 176, 262, q => {
  fir(q, 88, 256, 236, 168, 77);
  q.poly([88, 0, 92, 11, 104, 11, 94, 18, 98, 30, 88, 23, 78, 30, 82, 18, 72, 11, 84, 11], C.line).poly([88, 3, 91, 13, 100, 13, 93, 18,
    96, 27, 88, 21, 80, 27, 83, 18, 76, 13, 85, 13], C.lemon);
  q.r(60, 246, 56, 16, '#7a4650').r(60, 246, 56, 3, C.white);
  for (const [x, y, c] of [[30, 250, C.red], [120, 249, '#4a7fe0'], [142, 252, C.gold], [44, 254, C.mint]]) q.r(x, y - 4, 14, 12, c)
    .r(x + 6, y - 4, 2, 12, C.white).r(x, y - 5, 14, 2, light(c)).out;
}, {
  lights: [[88, 14, 60, '#ffe9a0', 1, 'night'], [88, 120, 130, '#ffb0a0', 0.55, 'night'], [88, 200, 130, '#a0e8c0', 0.55, 'night']],
  anim(cx, x, y, t) {
    const pts = [];
    for (let j = 0; j < 6; j++) { const w = 18 + j * 13, Y = 62 + j * 33; pts.push(...sag(88 - w, Y - 8, 88 + w, Y, 9, 5 + j)); }
    bulbs(cx, pts, t, x, y);
  },
});
prop('fir', 90, 150, (q, o) => { fir(q, o.w / 2, o.h - 2, o.h - 4, o.w - 6, o.s || 1); q.out(mix(C.line, C.pine, 0.35)); });
prop('lamp', 34, 104, q => {
  q.r(15, 26, 4, 78, '#2b3357').r(15, 26, 1, 78, C.steel).r(11, 96, 12, 8, '#2b3357').r(11, 95, 12, 2, C.white).r(12, 46, 10, 2, '#2b3357');
  q.poly([9, 10, 25, 10, 22, 27, 12, 27], '#ffe9a0').r(13, 12, 3, 12, C.white).poly([6, 10, 17, 3, 28, 10], '#2b3357').r(11, 26, 12, 2,
    '#2b3357').r(8, 10, 1, 1, C.line);
  q.out().r(7, 6, 20, 3, C.white).r(11, 3, 12, 3, C.white);
}, { lights: [[17, 18, 128, '#ffcf87', 1, 'night']] });
prop('bench', 62, 34, q => { for (const y of [6, 12, 20]) q.r(3, y, 56, 4, C.wood).r(3, y, 56, 1, light(C.wood)); q.r(8, 5, 4, 28,
  C.slate).r(50, 5, 4, 28, C.slate).out().r(3, 17, 56, 3, C.white).r(4, 2, 54, 4, C.white); });
prop('fence', 96, 44, (q, o) => {
  const c = o.c || '#7a5038';
  q.r(0, 16, 96, 5, dark(c)).r(0, 30, 96, 5, dark(c));
  for (let i = 0; i < 8; i++) { const h = 38 - (hash(i, o.s || 1) < 0.25 ? 8 : 0); q.r(2 + i * 12, 44 - h, 9, h, c).r(2 + i * 12, 44 - h,
    2, h, light(c, 0.2)).poly([2 + i * 12, 45 - h, 6 + i * 12, 40 - h, 11 + i * 12, 45 - h], c); }
  q.out().snow(3, 2);
});
prop('post', 34, 52, q => { q.r(15, 22, 5, 30, '#6b4a34').rr(4, 6, 26, 18, C.red, 3).r(4, 14, 26, 1, dark(C.red)).r(8, 10, 12, 3, C.line)
  .r(28, 8, 3, 9, C.lemon).out().r(5, 3, 24, 4, C.white); });
prop('letters', 44, 52, q => {
  q.r(19, 22, 5, 30, '#4a4468').rr(6, 6, 30, 18, '#5a5480', 3).r(10, 11, 16, 4, C.line).out();
  for (const [x, y] of [[2, 8], [9, 1], [18, 4], [26, 0], [32, 9], [8, 42], [24, 44], [33, 40]]) q.r(x, y, 11, 8, C.line).r(x + 1, y + 1,
    9, 6, C.white).l(x + 1, y + 1, x + 5, y + 4, C.red).l(x + 9, y + 1, x + 5, y + 4, C.red);
});
prop('drift', 78, 30, q => { q.e(38, 32, 36, 20, C.snow).e(24, 28, 19, 13, C.white).e(54, 30, 17, 11, C.white).atop().e(50, 38, 36, 14,
  C.frost).speck(0, 0, 78, 30, C.white, 0.05, 6).atop(false).out(C.steel); });
prop('snowman', 46, 72, (q, o) => {
  q.e(23, 54, 19, 17, C.white).e(23, 31, 14, 13, C.white).e(23, 14, 11, 10, C.white).atop().e(33, 60, 14, 18, C.frost).e(31, 34, 9, 12,
    C.frost).e(29, 16, 7, 9, C.frost).atop(false);
  q.r(12, 0, 22, 4, C.line).r(16, 0, 14, 3, '#3a3a52').r(18, 11, 3, 3, C.line).r(26, 11, 3, 3, C.line).poly([22, 15, 34, 18, 22, 19],
    '#f2902e').r(12, 21, 22, 4, C.red).r(28, 24, 4, 9, C.red).r(22, 31, 2, 2, C.line).r(22, 38, 2, 2, C.line);
  q.l(9, 32, 0, 22, '#5a3b2c', 2).l(36, 32, 45, o.wave ? 14 : 24, '#5a3b2c', 2).out(C.slate);
});
prop('sled', 74, 34, q => { q.l(4, 30, 62, 30, C.steel, 2).l(62, 30, 70, 20, C.steel, 2).r(10, 14, 50, 5, C.red).r(10, 14, 50, 1,
  light(C.red)).r(16, 19, 3, 11, C.wood).r(50, 19, 3, 11, C.wood).out().r(12, 10, 46, 4, C.white); });
prop('car', 138, 62, q => {
  q.rr(4, 26, 130, 26, '#3f6fb8', 4).poly([26, 28, 42, 8, 94, 8, 114, 28], '#3f6fb8').poly([44, 12, 66, 12, 66, 27, 32, 27], '#a9c8e8')
    .poly([70, 12, 91, 12, 106, 27, 70, 27], '#a9c8e8');
  q.atop().r(4, 42, 130, 10, dark('#3f6fb8')).r(4, 26, 130, 2, light('#3f6fb8')).r(68, 28, 1, 22, C.line).atop(false).r(128, 32, 6, 6,
    C.lemon).r(4, 32, 5, 6, C.red);
  for (const x of [32, 106]) q.e(x, 52, 10, 10, C.line).e(x, 52, 5, 5, C.mist);
  q.out().rr(38, 0, 60, 9, C.white, 3).r(6, 22, 24, 5, C.white).r(112, 23, 20, 4, C.white);
}, { lights: [] });
prop('busstop', 118, 104, q => {
  q.r(8, 20, 4, 84, C.slate).r(106, 20, 4, 84, C.slate).r(12, 26, 94, 58, '#5f86b8').tint(12, 26, 94, 58, C.white, 0.12).l(20, 82, 54, 28,
    '#a9c8e8').l(28, 82, 62, 28, '#a9c8e8');
  q.r(18, 78, 80, 5, C.wood).r(24, 83, 3, 21, C.line).r(90, 83, 3, 21, C.line).r(74, 34, 26, 34, C.white).r(76, 36, 22, 14, C.red).r(2,
    14, 114, 7, C.line).r(4, 15, 110, 5, C.teal).r(1, 6, 116, 9, C.white);
}, { text: () => [['ЁЛКИ', 78, 47, C.white], ['31.12', 77, 62, C.line]], lights: [[60, 40, 60, '#cfe4ff', 0.6, 'night']] });
prop('barrel', 32, 40, q => { q.rr(3, 8, 26, 32, '#5a4a4a', 2).r(3, 16, 26, 2, C.line).r(3, 30, 26, 2, C.line).r(3, 8, 3, 32, '#7a6464')
  .out(); }, {
  lights: [[16, 2, 110, '#ff9a4a', 1, 'always']],
  anim(cx, x, y, t) {
    for (let i = 0; i < 9; i++) { const u = (t * 1.6 + i / 9) % 1, s = 7 * (1 - u);
      cx.fillStyle = u < 0.3 ? '#fff2a8' : u < 0.6 ? '#ffb347' : '#e8553a';
      cx.fillRect(Math.round(x + 16 + Math.sin(i * 9 + t * 5) * 7 * (1 - u * 0.5) - s / 2), Math.round(y + 8 - u * 24), Math.ceil(s),
      Math.ceil(s)); }
  },
});
prop('sign', 74, 58, (q, o) => { q.r(34, 26, 6, 32, '#6b4a34').rr(2, 6, 70, 24, '#8a5a3c', 2).r(4, 8, 66, 1, '#b27c54').out().r(3, 3, 68,
  4, C.white); if (o.dir) q.poly(o.dir > 0 ? [66, 10, 73, 18, 66, 26] : [8, 10, 1, 18, 8, 26], '#8a5a3c'); }, { text: o => [[o.t, o.tx
  || 9, 22, C.lemon]] });
prop('crate', 34, 32, q => { siding(q, 1, 1, 32, 31, '#a07148', 10); q.r(1, 1, 32, 3, '#c4925f').r(1, 1, 3, 31, '#c4925f').r(30, 1, 3, 31,
  '#7a5038').r(1, 29, 32, 3, '#7a5038').l(4, 28, 29, 4, '#7a5038', 3).out(); });
prop('ice', 40, 34, q => { q.rr(1, 4, 38, 30, '#9fdcf0', 2).atop().r(1, 4, 38, 3, '#eafcff').r(30, 4, 9, 30, '#6fb8d8').l(6, 30, 24, 8,
  '#d8f6ff', 2).atop(false).out('#2b63a8'); });
prop('coat', 96, 80, q => {
  q.r(4, 8, 3, 72, '#6b4a34').r(88, 8, 3, 72, '#6b4a34').l(5, 12, 90, 12, C.mist);
  q.poly([34, 12, 62, 12, 74, 40, 66, 42, 64, 66, 30, 66, 30, 42, 22, 40], '#56649a').r(30, 60, 34, 6, C.frost).r(45, 12, 5, 50, C.frost);
  q.poly([62, 60, 66, 42, 70, 62, 66, 68], C.red).r(28, 62, 5, 5, C.red).p(24, 40, C.red).p(25, 41, C.red).out();
});
prop('sleigh', 150, 66, q => {
  q.poly([12, 50, 20, 16, 50, 8, 120, 14, 138, 50], '#6473a3').atop().poly([20, 16, 50, 8, 60, 50, 12, 50], '#7f8fbd').l(74, 12, 80, 50,
    '#4a5284', 2).l(104, 14, 112, 50, '#4a5284', 2).atop(false);
  q.l(8, 60, 128, 60, C.gold, 3).l(128, 60, 144, 44, C.gold, 3).l(144, 44, 140, 38, C.gold, 3).r(26, 50, 4, 10, C.gold).r(104, 50, 4, 10,
    C.gold).r(126, 46, 10, 6, C.red).out().snow(4, 3);
});
prop('bell', 26, 22, q => q.e(13, 10, 8, 9, C.gold).r(4, 14, 18, 3, C.gold).r(11, 17, 4, 3, C.line).out());
prop('bush', 58, 30, q => { q.e(18, 22, 17, 12, C.pine).e(38, 20, 18, 14, C.pine).atop().speck(0, 0, 58, 30, C.teal, 0.35, 3).speck(0, 10,
  58, 20, C.red, 0.05, 5).atop(false).out('#12303c').snow(4, 7); });
prop('garland', 220, 40, (q, o) => wire(q, sag(0, 3, o.w, 3, 26, 24)), { anim(cx, x, y, t, o) { bulbs(cx, sag(0, 5, o.w || 220, 5, 26,
  Math.round((o.w || 220) / 14)), t, x, y); } });
prop('podium', 120, 26, q => q.rr(2, 8, 116, 18, '#56639a', 2).r(2, 8, 116, 2, C.steel).out().r(3, 4, 114, 5, C.white));

// ---- hero's home ---------------------------------------------------------------------------------
prop('bed', 118, 54, q => {
  q.r(2, 10, 6, 44, '#7a5038').r(110, 20, 6, 34, '#7a5038').r(6, 34, 106, 12, '#8a5a3c').rr(8, 24, 102, 13, C.white, 3).rr(10, 16, 26, 12,
    C.snow, 3).rr(34, 20, 78, 18, '#3f6fb8', 3);
  q.atop().r(34, 20, 78, 3, '#6f9be0'); for (let i = 0; i < 6; i++) q.e(46 + i * 12, 30 + (i % 2) * 3, 2, 2, C.white); q.atop(false).out();
});
prop('nightstand', 34, 40, q => { q.r(2, 14, 30, 26, '#8a5a3c').r(2, 14, 30, 3, '#b27c54').r(5, 21, 24, 7, '#6f4a36').r(5, 30, 24, 7,
  '#6f4a36').r(15, 24, 4, 2, C.gold).r(15, 33, 4, 2, C.gold).rr(8, 2, 18, 12, C.red, 2).r(11, 5, 12, 6, '#16202e').out(); }, {
  anim(cx, x, y, t, o) { cx.fillStyle = Math.floor(t * 2) % 2 || !o.ring ? C.mint : C.lemon; for (const [a, b] of [[12, 6], [14, 6], [17,
    6], [20, 6], [22, 6], [12, 9], [14, 9], [18, 9], [20, 9]]) cx.fillRect(x + a, y + b, 1, 2); },
});
prop('fridge', 48, 108, q => { q.rr(2, 2, 44, 106, '#dfeaf2', 3).atop().r(36, 2, 10, 106, C.frost).r(2, 40, 44, 2, C.steel).atop(false)
  .r(8, 18, 3, 14, C.steel).r(8, 50, 3, 18, C.steel).out().r(17, 52, 17, 21, '#f7ec6a').r(17, 52, 17, 2, '#d4b02c').r(20, 57, 11, 1,
  C.slate).r(20, 61, 9, 1, C.slate).r(20, 65, 11, 1, C.slate).r(24, 49, 4, 4, C.red).r(18, 12, 8, 8, C.red).e(32, 18, 4, 4, C.mint).r(30,
  26, 9, 6, '#5aa7f2'); });
prop('stove', 54, 64, q => { q.r(2, 14, 50, 50, C.snow).r(44, 14, 8, 50, C.frost).r(8, 30, 34, 26, '#2a2433').r(11, 33, 28, 18, '#4a3444')
  .r(6, 20, 4, 4, C.line).r(14, 20, 4, 4, C.line).r(22, 20, 4, 4, C.line).r(0, 11, 54, 4, C.slate).rr(12, 0, 22, 12, C.red, 2).r(33, 3, 6,
  3, C.red).r(20, -1, 5, 2, C.line).out(); });
prop('table', 92, 46, q => { q.r(2, 14, 88, 6, C.wood).r(2, 14, 88, 2, light(C.wood)).r(8, 20, 5, 26, '#8a5a3c').r(79, 20, 5, 26,
  '#8a5a3c').out(); q.e(28, 9, 8, 6, '#f29a2e').e(38, 10, 6, 5, '#ffb347').e(20, 11, 5, 4, '#f29a2e').rr(56, 4, 14, 10, C.white, 1).r(69,
  6, 4, 5, C.white).r(58, 4, 10, 2, '#7a4a30'); });
prop('chair', 32, 50, q => q.r(3, 0, 5, 50, '#8a5a3c').r(3, 26, 26, 5, C.wood).r(24, 31, 5, 19, '#8a5a3c').r(3, 6, 5, 3, light(C.wood))
  .out());
prop('carpet', 118, 74, q => {
  q.r(0, 0, 118, 74, '#7d2a44').r(4, 4, 110, 66, '#c98a52').r(7, 7, 104, 60, '#8f2f44');
  for (let i = 0; i < 3; i++) q.poly([28 + i * 31, 18, 42 + i * 31, 37, 28 + i * 31, 56, 14 + i * 31, 37], i % 2 ? '#1f5f6b' : C.navy)
    .poly([28 + i * 31, 25, 36 + i * 31, 37, 28 + i * 31, 49, 20 + i * 31, 37], C.gold).e(28 + i * 31, 37, 4, 5, C.red);
  for (let i = 0; i < 24; i++) q.r(1 + i * 5, 72, 2, 2, C.snow);
  q.r(0, 0, 118, 2, '#a84a5c');
});
prop('hole', 60, 46, q => q.rr(0, 0, 60, 46, '#1a1424', 4).rr(3, 3, 54, 40, '#2a2036', 4));
prop('tv', 74, 74, q => { q.r(6, 48, 62, 26, '#7a5038').r(6, 48, 62, 3, '#a87450').r(12, 56, 22, 14, '#5a3b2c').r(40, 56, 22, 14,
  '#5a3b2c').rr(8, 8, 58, 40, '#4a3a4a', 3).r(13, 13, 40, 29, C.line).r(57, 15, 5, 5, C.mist).r(57, 24, 5, 5, C.mist).l(30, 8, 22, 0,
  C.mist).l(38, 8, 48, 0, C.mist).out(); }, {
  lights: [[33, 27, 76, '#8fd0ff', 0.9, 'always']],
  anim(cx, x, y, t) {
    cx.fillStyle = '#5a86c8'; cx.fillRect(x + 14, y + 14, 38, 27); cx.fillStyle = '#efd3a8'; cx.fillRect(x + 29, y + 20, 9, 10);
      cx.fillStyle = C.gold; cx.fillRect(x + 28, y + 17, 11, 5); cx.fillStyle = C.wine; cx.fillRect(x + 24, y + 30, 19, 11);
    cx.fillStyle = C.line; cx.fillRect(x + 31, y + 24, 1, 2); cx.fillRect(x + 35, y + 24, 1, 2); cx.fillRect(x + 32, y + 28, 3,
      Math.sin(t * 14) > 0 ? 2 : 1);
    cx.fillStyle = C.red; cx.fillRect(x + 14, y + 36, 38, 5); cx.globalAlpha = 0.16; cx.fillStyle = C.white; cx.fillRect(x + 14,
      y + 14 + (t * 30) % 27, 38, 2); cx.globalAlpha = 1;
  },
});
prop('wardrobe', 76, 122, q => { siding(q, 2, 4, 72, 114, '#7a5038', 40); q.r(2, 4, 72, 4, '#a87450').r(37, 8, 2, 110, C.line).r(8, 14,
  24, 98, '#8f6146').r(44, 14, 24, 98, '#8f6146').r(8, 14, 24, 1, '#a87450').r(44, 14, 24, 1, '#a87450').r(33, 58, 3, 9, C.gold).r(40, 58,
  3, 9, C.gold).r(6, 118, 8, 4, C.line).r(62, 118, 8, 4, C.line).out(); });
prop('desk', 104, 78, q => {
  q.r(2, 40, 100, 6, '#8a5a3c').r(2, 40, 100, 2, '#b27c54').r(6, 46, 26, 32, '#6f4a36').r(92, 46, 6, 32, '#6f4a36').r(9, 50, 20, 8,
    '#8a5a3c').r(9, 62, 20, 8, '#8a5a3c').r(17, 53, 4, 2, C.gold).r(17, 65, 4, 2, C.gold);
  q.rr(34, 6, 46, 30, '#2a2f45', 2).r(37, 9, 40, 23, '#0f1830').r(54, 36, 7, 3, '#2a2f45').r(46, 38, 22, 2, '#2a2f45').r(30, 37, 14, 3,
    C.frost).r(84, 32, 9, 8, C.red).r(92, 34, 3, 4, C.red).out();
}, {
  text: () => [['mmr.exe', 40, 22, C.mint]], lights: [[57, 20, 64, '#7fe8c0', 0.8, 'always']],
  anim(cx, x, y, t) { if (Math.floor(t * 2) % 2) { cx.fillStyle = C.mint; cx.fillRect(x + 40, y + 26, 5, 1); } cx.globalAlpha = 0.4;
    for (let i = 0; i < 3; i++) { cx.fillStyle = C.white; cx.fillRect(x + 87 + Math.sin(t * 2 + i) * 1.5, y + 28 - ((t * 5 + i * 4) % 12),
    1, 2); } cx.globalAlpha = 1; },
});
prop('window', 62, 66, (q, o) => { q.r(0, 0, 62, 60, C.line).r(2, 2, 58, 56, o.c || C.white).r(6, 6, 50, 48, o.see || '#2b3f78');
  q.grad(6, 6, 50, 48, ['#26356a', '#4a6098', '#8aa4cc']).e(42, 18, 6, 6, '#f4f1cf').poly([6, 54, 6, 42, 20, 36, 34, 44, 56, 38, 56, 54],
  C.snow).poly([14, 42, 20, 24, 26, 42], C.pine).r(29, 6, 3, 48, o.c || C.white).r(6, 26, 50, 2, o.c || C.white).r(0, 58, 62, 5, C.snow)
  .r(0, 62, 62, 1, C.steel); }, { lights: [[31, 30, 60, '#9fb8ff', 0.45, 'always']] });
prop('radiator', 60, 34, q => { for (let i = 0; i < 7; i++) q.rr(3 + i * 8, 2, 7, 28, C.snow, 2).r(8 + i * 8, 3, 2, 26, C.mist); q.r(0, 8,
  60, 2, C.frost).out(C.slate); });
prop('ceiling', 40, 34, q => { q.r(19, 0, 2, 16, C.line).poly([6, 28, 14, 14, 26, 14, 34, 28], C.red).r(6, 27, 28, 2, dark(C.red)).e(20,
  29, 5, 4, '#ffe9a0').out(); }, { lights: [[20, 30, 190, '#ffd9a0', 0.9, 'always']] });
prop('bookshelf', 72, 70, q => { q.r(0, 0, 72, 70, '#6f4a36').r(3, 3, 66, 64, '#3f2a26'); const r = new Rng(12); for (const y of [20, 42,
  64]) { for (let x = 5; x < 64;) { const w = r.int(4, 7), h = r.int(11, 16), c = r.pick([C.red, C.teal, '#5aa7f2', C.gold, C.wine,
  C.mint, '#b07cf0']); q.r(x, y - h, w, h, c).r(x, y - h, 1, h, light(c)).r(x + 1, y - h + 3, w - 2, 1, C.white); x += w + r.int(0, 2);
  } q.r(3, y, 66, 3, '#8a5a3c'); } q.out(); });
prop('poster', 40, 52, (q, o) => { q.r(0, 0, 40, 52, o.c || C.navy).r(2, 2, 36, 48, light(o.c || C.navy, 0.12)).r(8, 14, 24, 20, C.gold)
  .poly([20, 12, 32, 34, 8, 34], C.lemon); }, { text: o => [[o.t || 'MMR', (o.t || 'MMR').length > 4 ? 2 : 9, 46, C.white]] });
prop('exit', 50, 92, (q, o) => gate(q, 5, 5, 40, 87, o.c || '#2f6f7b'));
prop('wallclock', 34, 34, q => q.e(17, 17, 15, 15, C.line).e(17, 17, 13, 13, C.white).l(17, 17, 7.5, 14, C.line, 2).l(17, 17, 16, 10,
  C.line, 2).e(17, 17, 2, 2, C.red));
