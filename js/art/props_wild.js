import { C, dark, light, mix } from './palette.js';
import { sprite } from './paint.js';
import { prop, siding, pane, gate } from './props.js';
import { fir } from './sky.js';
import { hash, TAU } from '../core/util.js';

/** Living flame made of a few square tongues. */
export function flame(cx, x, y, t, k = 1) {
  for (let i = 0; i < 10; i++) {
    const u = (t * 1.5 + i / 10) % 1, s = 8 * k * (1 - u);
    cx.fillStyle = u < 0.3 ? '#fff2a8' : u < 0.6 ? '#ffb347' : '#e8553a';
    cx.fillRect(Math.round(x + Math.sin(i * 9 + t * 5) * 8 * k * (1 - u * 0.5) - s / 2), Math.round(y - u * 26 * k), Math.ceil(s),
      Math.ceil(s));
  }
}

// ---- forest --------------------------------------------------------------------------------------
prop('tall', 150, 480, (q, o) => {
  const h = o.h, m = 75, c = '#5a3b2c';
  q.r(m - 11, 60, 22, h - 60, c).r(m - 11, 60, 5, h - 60, '#7a5240').r(m + 5, 60, 6, h - 60, '#3f2a22');
  for (let y = 70; y < h; y += 9) q.r(m - 9 + hash(y, 1) * 14, y, 5, 2, '#3f2a22');
  for (let y = 110; y < h - 90; y += 74) {
    const s = y % 148 < 74 ? 1 : -1;
    q.l(m, y + 8, m + s * 36, y - 4, c, 4).poly([m + s * 14, y + 6, m + s * 58, y - 14, m + s * 62, y + 2, m + s * 30, y + 16], C.pine)
      .poly([m + s * 16, y - 2, m + s * 58, y - 16, m + s * 54, y - 8], C.white);
  }
  fir(q, m, 150, 146, 140, 5 + h % 7);
  q.r(m - 20, h - 8, 40, 8, C.snow);
});
prop('birch', 46, 190, q => {
  q.r(18, 8, 9, 182, '#dfe4ec').r(24, 8, 3, 182, '#a9b4c8');
  for (let y = 16; y < 186; y += 13) q.r(18 + hash(y, 2) * 4, y, 5, 2, '#3a3a4a');
  for (const [y, s] of [[40, 1], [62, -1], [88, 1], [104, -1]]) q.l(22, y, 22 + s * 18, y - 22, '#b9c2d2', 2).r(22 + s * 12 - 4, y - 24,
    12, 2, C.white);
  q.out('#3a4468');
});
prop('campfire', 62, 40, q => {
  for (const [a, b] of [[6, 34], [48, 34]]) q.e(a + 4, b, 6, 4, C.steel);
  q.l(12, 34, 48, 28, '#6b4a34', 6).l(12, 28, 48, 34, '#8a5a3c', 6).out().r(16, 36, 30, 3, '#3a2a2a');
}, { lights: [[31, 20, 170, '#ff9a4a', 1, 'always']], anim(cx, x, y, t) { flame(cx, x + 31, y + 28, t, 1.2); for (let i = 0; i < 4; i++) {
  const u = (t * 0.4 + i / 4) % 1; cx.fillStyle = '#ffce7a'; cx.fillRect(x + 31 + Math.sin(i * 5 + t) * 12, y + 14 - u * 60, 1, 1); } } });
prop('stump', 52, 44, q => { q.rr(8, 20, 34, 24, '#6b4a34', 2).e(25, 20, 17, 6, '#c9a070').e(25, 20, 11, 4, '#a87c50').e(25, 20, 5, 2,
  '#8a5a3c').l(30, 18, 42, 2, '#8a5a3c', 3).poly([36, 0, 48, 4, 46, 14, 38, 8], C.mist).out().r(8, 16, 12, 3, C.white); });
prop('log', 110, 34, q => { q.rr(4, 8, 102, 24, '#6b4a34', 4).atop().r(4, 8, 102, 5, '#8a6248').r(4, 26, 102, 6, '#4c3126').atop(false)
  .e(10, 20, 8, 11, '#c9a070').e(10, 20, 4, 6, '#a87c50').out().snow(4, 6, 14); });
prop('nest', 60, 28, q => { for (let i = 0; i < 40; i++) q.l(4 + hash(i, 1) * 44, 12 + hash(i, 2) * 12, 14 + hash(i, 3) * 44, 12 + hash(i,
  4) * 13, i % 2 ? '#6b4a34' : '#8a6248', 2); q.out(); });
prop('stalls', 300, 118, q => {
  siding(q, 8, 40, 284, 78, '#6f4a36', 9);
  q.poly([0, 44, 20, 20, 280, 20, 300, 44], '#3a2c3a').poly([-2, 42, 18, 12, 282, 12, 302, 42, 296, 42, 278, 20, 22, 20, 4, 42], C.white);
  for (let i = 0; i < 4; i++) q.r(24 + i * 68, 54, 48, 64, C.line).r(26 + i * 68, 56, 44, 62, '#1c1620').r(24 + i * 68, 86, 48, 5,
    '#8a6248').r(24 + i * 68, 100, 48, 5, '#8a6248').r(36 + i * 68, 46, 26, 7, C.gold);
}, { text: () => [['ОЛЕНЁНОК', 122, 36, C.lemon]] });
prop('cavemouth', 260, 170, q => {
  q.poly([0, 170, 20, 98, 70, 44, 140, 14, 206, 40, 244, 104, 260, 170], '#46557f').atop();
  for (let i = 0; i < 80; i++) { const x = hash(i, 1) * 260, y = hash(i, 2) * 170; q.r(x, y, 14 + hash(i, 3) * 14, 7, hash(i,
    4) < 0.5 ? '#526290' : '#3b4870').r(x, y, 14, 1, '#6c7dab'); }
  q.atop(false).snow(9, 7);
  q.e(132, 122, 46, 52, C.line).r(86, 122, 92, 48, C.line).e(132, 124, 42, 48, '#123048').r(90, 124, 84, 46, '#123048').e(132, 138, 28,
    32, '#1f6070').r(104, 138, 56, 32, '#1f6070');
  for (const [x, h] of [[96, 16], [110, 24], [150, 20], [166, 13]]) q.poly([x - 4, 80, x + 4, 80, x, 80 + h], '#bfe6f2');
}, { lights: [[132, 136, 120, '#5ff0c8', 0.9, 'always']] });
prop('archive', 330, 250, q => {
  const s = '#6a6f96';
  q.r(20, 96, 290, 154, s);
  for (let y = 96; y < 250; y += 14) for (let x = 20 - (y % 28 ? 0 : 12); x < 310; x += 26) q.r(Math.max(20, x), y, Math.min(25, 310 - x),
    13, mix(s, hash(x, y) < 0.5 ? '#5b6087' : '#7d83ab', 0.6)).r(Math.max(20, x), y + 13, Math.min(26, 310 - x), 1, dark(s, 0.35));
  q.poly([6, 100, 165, 22, 324, 100], '#4d5280').poly([30, 96, 165, 34, 300, 96], '#5e6494').poly([0, 100, 165, 14, 330, 100, 318, 100,
    165, 26, 12, 100], C.white).e(165, 70, 14, 14, C.line).e(165, 70, 12, 12, '#f6efcf').l(165, 70, 160, 62, C.line, 2).l(165, 70, 164,
    63, C.line, 2);
  for (const x of [44, 100, 208, 264]) q.r(x, 110, 22, 140, '#8f95bd').r(x, 110, 5, 140, '#b4b9da').r(x + 17, 110, 5, 140, '#6a6f96')
    .r(x - 4, 104, 30, 8, '#a4aad0').r(x - 4, 242, 30, 8, '#a4aad0').r(x - 4, 102, 30, 3, C.white);
  gate(q, 138, 168, 54, 82, '#5a3b2c'); q.r(164, 168, 2, 82, C.line).r(128, 154, 74, 10, '#4d5280').r(126, 151, 78, 4, C.white);
  pane(q, 74, 132, 18, 34); pane(q, 238, 132, 18, 34, false);
}, { text: () => [['АРХИВ', 149, 163, C.lemon]], lights: [[83, 150, 60, '#ffce7a', 0.9, 'night'], [165, 200, 80, '#ffce7a', 0.6,
  'night']] });

// ---- cave ----------------------------------------------------------------------------------------
prop('crystal', 58, 62, (q, o) => {
  const c = [C.mint, '#5aa7f2', '#b07cf0', '#ff8ae0'][o.c || 0];
  for (const [x, h, w, k] of [[14, 32, 12, -5], [42, 38, 13, 6], [28, 56, 16, 1]]) q.poly([x - w / 2, 61, x + k - w / 2, 66 - h, x + k,
    61 - h, x + k + w / 2, 68 - h, x + w / 2, 61], c).poly([x - w / 2, 61, x + k - w / 2, 66 - h, x + k, 61 - h, x + 1, 61], light(c,
    0.45));
  q.out(dark(c, 0.7));
}, { lights: [[28, 34, 120, '#7fe8d8', 0.85, 'always']], anim(cx, x, y, t) { const u = (t * 0.5 + x * 0.01) % 1; cx.globalAlpha = 1 - u;
  cx.fillStyle = C.white; cx.fillRect(x + 20 + Math.sin(x) * 10, y + 30 - u * 30, 2, 2); cx.globalAlpha = 1; } });
prop('shroom', 40, 36, q => { q.r(17, 18, 7, 18, '#cfe3f0').e(20, 16, 17, 10, '#5aa7f2').atop().r(2, 17, 38, 9, '#cfe3f0').e(12, 12, 3, 2,
  C.white).e(24, 10, 4, 2, C.white).atop(false).r(6, 28, 4, 8, '#cfe3f0').e(8, 27, 7, 4, '#5aa7f2').out('#1f3a66'); }, { lights: [[20, 16,
  80, '#7fbaff', 0.8, 'always']] });
prop('stalactite', 60, 74, q => { for (const [x, h, w] of [[12, 40, 16], [32, 72, 20], [50, 30, 13]]) q.poly([x - w / 2, 0, x + w / 2, 0,
  x, h], '#46557f').poly([x - w / 2, 0, x, 0, x, h], '#6072a2'); q.out('#1a2340'); });
prop('chalk', 130, 70, q => {
  const w = '#cfe3f0';
  q.e(28, 22, 7, 7, w).e(28, 22, 5, 5, '#2b3a5c').l(28, 29, 28, 50, w).l(28, 36, 18, 44, w).l(28, 36, 46, 40, w).l(28, 50, 20, 62, w)
    .l(28, 50, 36, 62, w).poly([22, 28, 34, 28, 30, 40, 26, 40], w).r(20, 13, 16, 2, w);
  q.e(56, 32, 5, 5, w).e(56, 32, 3.6, 3.6, '#2b3a5c').poly([50, 38, 62, 38, 66, 56, 46, 56], w).poly([50, 28, 56, 20, 62, 28], w).l(50,
    42, 46, 40, w);
  for (let i = 0; i < 4; i++) q.l(100, 8 + i * 12, 86 - i * 3, 22 + i * 12, w).l(100, 8 + i * 12, 114 + i * 3, 22 + i * 12, w); q.l(100,
    60, 100, 68, w, 2);
});
prop('scratches', 34, 40, q => { for (let i = 0; i < 4; i++) q.l(6 + i * 7, 4 + i, 2 + i * 7, 34 - i, '#aab8d6', 2); });
prop('pond', 200, 26, q => q.r(0, 6, 200, 20, '#1f6f86').r(0, 6, 200, 2, '#8fe8ff').speck(0, 8, 200, 18, '#2f93a8', 0.12, 3), {
  lights: [[100, 8, 140, '#5fd8f0', 0.6, 'always']],
  anim(cx, x, y, t) { cx.fillStyle = '#bff4ff'; for (let i = 0; i < 9; i++) { const u = (t * 0.2 + i * 0.13) % 1;
    cx.globalAlpha = 0.5 * (1 - u); cx.fillRect(x + 10 + i * 21 - u * 6, y + 9 + (i % 3) * 5, 8 + u * 12, 1); } cx.globalAlpha = 1; } });

// ---- archive -------------------------------------------------------------------------------------
prop('catalog', 70, 88, q => { siding(q, 1, 2, 68, 86, '#7a5038', 200); for (let j = 0; j < 5; j++) for (let i = 0; i < 4;
  i++) q.r(5 + i * 16, 8 + j * 15, 13, 12, '#8f6146').r(5 + i * 16, 8 + j * 15, 13, 1, '#b27c54').r(9 + i * 16, 13 + j * 15, 5, 2,
  C.gold); q.out(); });
prop('bigdesk', 128, 66, q => { q.r(2, 26, 124, 7, '#8a5a3c').r(2, 26, 124, 2, '#b27c54').r(8, 33, 40, 33, '#6f4a36').r(84, 33, 34, 33,
  '#6f4a36').r(12, 38, 32, 11, '#8a5a3c').r(12, 52, 32, 11, '#8a5a3c').r(26, 42, 5, 2, C.gold).r(26, 56, 5, 2, C.gold); q.r(74, 22, 26, 4,
  C.white).r(78, 19, 24, 3, C.snow).r(20, 12, 3, 14, C.gold).rr(10, 4, 26, 9, C.teal, 3).r(14, 24, 16, 2, C.gold).r(46, 20, 16, 6, C.wine)
  .out(); }, { lights: [[23, 18, 110, '#8cf5c0', 0.9, 'always']] });
prop('globe', 44, 60, q => { q.e(22, 20, 17, 17, '#3f7fd8').atop().poly([10, 12, 20, 8, 24, 18, 14, 26], C.teal).poly([24, 24, 36, 18, 34,
  32, 26, 34], C.teal).e(28, 26, 14, 14, '#2f63ac').atop(false).r(20, 38, 4, 14, C.gold).r(12, 52, 20, 5, '#8a5a3c').l(4, 6, 40, 36,
  C.gold).out(); });
prop('paperpile', 56, 24, q => { for (let i = 0; i < 9; i++) q.r(4 + hash(i, 1) * 20, 20 - i * 2, 26 + hash(i, 2) * 8, 3,
  i % 3 ? C.snow : C.frost); q.out(C.slate); });
prop('brokenwindow', 84, 118, q => { q.r(0, 0, 84, 112, C.line).r(3, 3, 78, 106, '#5a4650').grad(8, 8, 68, 96, ['#1c2650', '#3d5088',
  '#7f97c4']).e(58, 28, 8, 8, '#f4f1cf').r(41, 8, 3, 96, '#5a4650').r(8, 52, 68, 3, '#5a4650').poly([8, 104, 8, 70, 24, 90, 36, 78, 40,
  104], '#a9c8e8').poly([76, 8, 76, 34, 60, 14], '#a9c8e8').r(-2, 106, 88, 6, C.white).r(0, 112, 84, 6, C.snow); }, { lights: [[42, 60,
  120, '#9fb8ff', 0.7, 'always']],
  anim(cx, x, y, t) { cx.fillStyle = C.white; for (let i = 0; i < 14; i++) { const u = (t * 0.35 + hash(i, 1)) % 1;
    cx.globalAlpha = 1 - u; cx.fillRect(x + 20 + u * 110 + hash(i, 2) * 20, y + 40 + hash(i, 3) * 40 + u * 60, 2, 2);
    } cx.globalAlpha = 1; } });

// ---- mine ----------------------------------------------------------------------------------------
prop('beam', 150, 150, (q, o) => { const h = o.h; for (const x of [6, 130]) q.r(x, 10, 14, h - 10, '#7a5038').r(x, 10, 3, h - 10,
  '#a87450').r(x + 11, 10, 3, h - 10, '#4c3126'); q.r(0, 0, 150, 14, '#8a5a3c').r(0, 0, 150, 3, '#b27c54').r(0, 11, 150, 3, '#4c3126')
  .l(20, 40, 40, 14, '#6b4a34', 6).l(130, 40, 110, 14, '#6b4a34', 6).out(); });
prop('cart', 84, 58, (q, o) => { q.poly([4, 12, 80, 12, 70, 44, 14, 44], '#5b6c8c').atop().poly([4, 12, 80, 12, 78, 20, 6, 20], '#8fa2c4')
  .r(38, 12, 4, 32, '#3c4a68').atop(false); for (const x of [24, 60]) q.e(x, 48, 8, 8, '#2b3357').e(x, 48, 3, 3, C.mist);
  if (o.full) for (let i = 0; i < 7; i++) q.e(12 + i * 10, 10 - (i % 2) * 4, 6, 6, [C.mint, '#5aa7f2', '#b07cf0'][i % 3]); q.out(); });
prop('rail', 240, 12, q => { for (let x = 2; x < 240; x += 18) q.r(x, 6, 10, 5, '#5a3b2c'); q.r(0, 3, 240, 3, C.steel).r(0, 3, 240, 1,
  C.frost); });
prop('lantern', 24, 40, q => { q.r(11, 0, 2, 14, C.line).rr(4, 14, 16, 20, '#3a3040', 2).r(7, 17, 10, 14, '#ffd98a').r(7, 17, 10, 5,
  '#fff2c4').r(11, 17, 1, 14, '#3a3040').r(6, 11, 12, 3, '#3a3040').out(); }, { lights: [[12, 24, 140, '#ffc27a', 1, 'always']] });
prop('board', 170, 74, q => { q.r(16, 40, 7, 34, '#5a3b2c').r(146, 40, 7, 34, '#5a3b2c'); siding(q, 2, 2, 166, 46, '#7a5a48', 12); q.r(2,
  2, 166, 2, '#a07c60').out(); }, { text: o => (o.t2 ? [[o.t, 10, 22, C.lemon], [o.t2, 10, 38, C.white]] : [[o.t, 10, 30, C.lemon]]) });
prop('dislike', 60, 74, q => { q.r(26, 44, 8, 30, '#5a3b2c').rr(4, 2, 52, 44, '#7d2a44', 4).out(); q.r(16, 10, 9, 18, C.white).rr(26, 8,
  18, 22, C.white, 2).r(26, 28, 9, 12, C.white).r(22, 10, 3, 18, '#7d2a44'); });
prop('monitor', 58, 52, (q, o) => { q.rr(2, 2, 54, 40, '#3a3a52', 2).r(6, 6, 46, 30, '#101a30').r(24, 42, 10, 5, '#2b2b40').r(16, 46, 26,
  4, '#2b2b40').out(); void o; }, { lights: [[29, 22, 66, '#7fe8a8', 0.8, 'always']],
  anim(cx, x, y, t) { cx.fillStyle = C.mint; for (let i = 0; i < 5; i++) cx.fillRect(x + 9, y + 9 + i * 5, 6 + hash(i,
    Math.floor(t * 1.5 + x)) * 30, 2); if (Math.floor(t * 3) % 2) { cx.fillStyle = C.red; cx.fillRect(x + 44, y + 9, 4, 4); } } });
prop('throne', 150, 160, q => {
  q.poly([20, 160, 30, 60, 48, 14, 102, 14, 120, 60, 130, 160], '#3a3a52');
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const x = 26 + i * 17 + (j % 2) * 6, y = 24 + j * 15; if (q.has(x, y)
    && q.has(x + 14, y + 10)) q.r(x, y, 15, 11, hash(i, j) < 0.5 ? '#4f5272' : '#62668a').r(x + 2, y + 2, 11, 5, hash(i, j,
    3) < 0.4 ? C.mint : '#101a30'); }
  q.poly([48, 14, 40, 0, 60, 10, 75, -2, 90, 10, 110, 0, 102, 14], C.gold).r(44, 100, 62, 12, '#7d2a44').out();
}, { lights: [[75, 70, 120, '#7fe8a8', 0.7, 'always']] });

// ---- server room ---------------------------------------------------------------------------------
prop('rack', 58, 140, q => { q.r(2, 2, 54, 138, '#232c48').r(2, 2, 54, 3, '#4a5a86').r(6, 8, 46, 126, '#151c30'); for (let y = 11;
  y < 130; y += 11) q.r(8, y, 42, 8, '#2c3a60').r(8, y, 42, 1, '#46588a').r(12, y + 3, 14, 2, '#151c30'); q.out(); }, { lights: [[29, 70,
  80, '#5ff0c8', 0.55, 'always']],
  anim(cx, x, y, t) { for (let j = 0; j < 11; j++) for (let i = 0; i < 4; i++) { const n = hash(i + x, j, Math.floor(t * 4 + i));
    if (n < 0.7) { cx.fillStyle = n < 0.55 ? C.mint : n < 0.63 ? C.lemon : C.red; cx.fillRect(x + 32 + i * 4, y + 14 + j * 11, 2, 2);
    } } } });
prop('crt', 96, 92, q => { q.rr(4, 4, 88, 66, '#c9c4b0', 4).atop().r(80, 4, 12, 66, '#9f9a86').r(4, 60, 88, 10, '#9f9a86').atop(false)
  .rr(12, 12, 66, 48, '#1a1a1a', 3).r(30, 70, 36, 8, '#9f9a86').rr(18, 78, 60, 12, '#c9c4b0', 1).out(); }, { text: () => [['НЕТ', 34, 30,
  '#cfcfcf'], ['СЕТИ', 32, 46, '#cfcfcf']], lights: [[45, 36, 90, '#dfe8ff', 0.8, 'always']] });
prop('cables', 180, 60, q => { for (let i = 0; i < 6; i++) { const c = ['#2f9089', '#7d2a44', '#4a5284', '#94751c'][i % 4];
  for (let x = 0; x < 180; x += 2) q.r(x, 8 + Math.sin(x / 180 * Math.PI) * (20 + i * 6) + i * 2, 2, 2, c); } });

// ---- the neighbour's house -----------------------------------------------------------------------
prop('armchair', 72, 64, q => { q.rr(8, 2, 48, 44, '#5a4a7a', 5).rr(2, 26, 14, 34, '#6b5a90', 3).rr(54, 26, 14, 34, '#6b5a90', 3).rr(12,
  34, 46, 18, '#7a68a4', 3).r(8, 58, 6, 6, C.line).r(56, 58, 6, 6, C.line).atop().r(12, 6, 40, 3, '#7a68a4').atop(false).out(); });
prop('icebox', 86, 50, q => { q.rr(2, 8, 82, 42, '#c9d8e8', 2).atop().r(2, 8, 82, 5, C.white).r(70, 8, 14, 42, '#8ea3c4').atop(false).r(0,
  4, 86, 6, '#8ea3c4').r(36, 14, 16, 4, C.steel).out().r(10, 48, 20, 2, '#8fe0ff'); }, { lights: [[43, 24, 60, '#8fe0ff', 0.5,
  'always']] });
prop('dresser', 82, 58, (q, o) => { q.r(2, 6, 78, 48, '#6b4a5a').r(2, 6, 78, 3, '#93708a'); for (let j = 0; j < 3; j++) for (let i = 0;
  i < 2; i++) { const pull = o.open && j === 0 && i === 1 ? 5 : 0; q.r(6 + i * 37, 13 + j * 13 + (pull ? 2 : 0), 34, 11,
  pull ? '#a8829a' : '#7d5a70').r(20 + i * 37, 17 + j * 13, 6, 2, C.gold); if (pull) q.r(48, 9, 20, 5, C.white).r(52, 7, 6, 4, C.red);
  } q.r(6, 54, 6, 4, C.line).r(70, 54, 6, 4, C.line).out(); });
prop('closet', 70, 118, q => { siding(q, 2, 2, 66, 112, '#54466a', 60); q.r(2, 2, 66, 4, '#7a6a94').r(34, 6, 2, 108, C.line);
  for (let y = 16; y < 60; y += 6) q.r(9, y, 20, 2, '#3a2f4c').r(41, y, 20, 2, '#3a2f4c'); q.r(30, 60, 3, 9, C.mist).r(37, 60, 3, 9,
  C.mist).r(6, 114, 8, 4, C.line).r(56, 114, 8, 4, C.line).out(); });
prop('oldbed', 120, 56, q => { q.r(2, 4, 6, 52, '#4a3a5a').r(112, 22, 6, 34, '#4a3a5a').r(6, 36, 108, 12, '#5a4a6e').rr(8, 26, 104, 13,
  '#b9cbe0', 3).rr(10, 16, 28, 13, C.snow, 3).rr(38, 22, 74, 18, '#3a4570', 3).out(); });
prop('portrait', 44, 54, (q, o) => { q.r(0, 0, 44, 54, C.gold).r(3, 3, 38, 48, '#2b3357'); if (o.veil) q.poly([0, 0, 44, 0, 46, 44, 30,
  50, 14, 44, -2, 48], '#8ea3c4').l(12, 4, 10, 40, '#6473a3').l(28, 4, 30, 44, '#6473a3'); else q.e(22, 28, 9, 10, '#fbe3d6').poly([11,
  24, 22, 6, 33, 24], '#5aa7f2').r(12, 38, 20, 13, '#5aa7f2').r(18, 27, 2, 3, C.line).r(25, 27, 2, 3, C.line); q.out(); });
prop('harness', 80, 40, q => { q.l(4, 6, 40, 30, '#7a4a30', 4).l(40, 30, 76, 6, '#7a4a30', 4); for (let i = 0; i < 7; i++) q.e(8 + i * 11,
  10 + Math.sin(i / 6 * Math.PI) * 20, 4, 4, C.gold).p(8 + i * 11, 12 + Math.sin(i / 6 * Math.PI) * 20, C.line); q.out(); });
prop('grandclock', 48, 128, q => { q.rr(4, 8, 40, 118, '#5a3b2c', 2).poly([2, 10, 24, 0, 46, 10], '#7a5038').e(24, 28, 14, 14, C.gold)
  .e(24, 28, 11, 11, '#f6efcf').l(24, 28, 16, 25, C.line, 2).l(24, 28, 23, 21, C.line, 2).r(12, 50, 24, 62, '#2a1c1c').out(); }, {
  anim(cx, x, y, t) { const a = Math.sin(t * 3) * 0.24; cx.strokeStyle = C.gold; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x + 24,
  y + 52); cx.lineTo(x + 24 + Math.sin(a) * 40, y + 52 + Math.cos(a) * 40); cx.stroke(); cx.fillStyle = C.lemon;
  cx.fillRect(Math.round(x + 21 + Math.sin(a) * 42), Math.round(y + 89 + Math.cos(a) * 4), 7, 7); } });
prop('sack', 62, 66, q => { q.e(31, 40, 27, 25, C.red).poly([18, 20, 44, 20, 38, 6, 24, 6], C.red).atop().e(42, 48, 18, 20, '#8f2636')
  .atop(false).r(17, 18, 28, 4, C.gold).out(); });
prop('toybox', 70, 46, q => { q.r(4, 18, 62, 28, '#c98a52').r(4, 18, 62, 3, light(C.wood)).r(4, 30, 62, 2, '#8a5a3c').e(18, 14, 8, 8,
  '#a8703f').e(13, 7, 3, 3, '#a8703f').e(23, 7, 3, 3, '#a8703f').p(16, 13, C.line).p(20, 13, C.line).r(34, 6, 12, 12, '#5aa7f2').poly([50,
  18, 56, 4, 62, 18], C.mint).out(); });
prop('coatrack', 48, 112, q => { q.r(22, 4, 4, 104, '#5a3b2c').r(12, 106, 24, 5, '#5a3b2c').r(10, 14, 28, 3, '#5a3b2c').poly([8, 18, 22,
  18, 24, 66, 4, 66], '#56649a').r(4, 60, 20, 6, C.frost).poly([28, 18, 38, 18, 40, 40, 28, 40], '#5aa7f2').r(28, 36, 12, 4, C.white)
  .out(); });
prop('cellardoor', 74, 104, (q, o) => { gate(q, 8, 8, 58, 96, '#3a3558', C.mist); q.r(14, 88, 46, 4, '#8fe0ff'); if (!o.open) {
  if (!o.a) q.l(2, 30, 72, 46, C.line, 12).l(2, 30, 72, 46, '#a07148', 10).l(2, 58, 72, 42, C.line, 12).l(2, 58, 72, 42, '#a07148', 10);
  if (!o.b) q.rr(28, 62, 18, 15, C.gold, 2).r(32, 54, 2, 9, C.mist).r(40, 54, 2, 9, C.mist).r(33, 53, 8, 2, C.mist).r(36, 67, 3, 5,
  C.line); q.r(50, 70, 13, 17, '#1c2138').r(52, 72, 9, 5, o.c ? C.mint : C.red).r(52, 79, 2, 2, C.mist).r(55, 79, 2, 2, C.mist).r(58, 79,
  2, 2, C.mist).r(52, 83, 2, 2, C.mist).r(55, 83, 2, 2, C.mist); } }, { lights: [[37, 92, 76, '#8fe0ff', 0.9, 'always']] });
prop('tableset', 100, 48, q => { q.r(2, 16, 96, 6, '#5a4a6e').r(10, 22, 5, 26, '#463a58').r(84, 22, 5, 26, '#463a58').rr(20, 8, 12, 8,
  C.white, 1).rr(62, 8, 12, 8, '#5aa7f2', 1).r(40, 12, 16, 4, C.gold).out(); });

// ---- cellar ------------------------------------------------------------------------------------
prop('icepod', 90, 132, q => { q.rr(10, 6, 70, 120, '#9fe0f4', 8).atop().r(10, 6, 14, 120, '#dff8ff').r(62, 6, 18, 120, '#5fb0d0').l(30,
  110, 60, 30, '#dff8ff', 3).atop(false).out('#1f4a6b').r(4, 122, 82, 10, '#3a4c78').r(4, 122, 82, 2, '#6f8cc0').r(14, 0, 62, 8,
  '#3a4c78'); }, { lights: [[45, 66, 110, '#8fe8ff', 0.8, 'always']] });
prop('freezer', 130, 118, q => { q.rr(4, 14, 122, 100, '#4a5f8c', 3).atop().r(4, 14, 122, 5, '#7f9ac8').r(108, 14, 18, 100, '#36486e')
  .atop(false).rr(14, 28, 52, 40, '#101a30', 2).r(76, 28, 24, 8, C.red).r(76, 42, 24, 8, C.mint).e(88, 66, 11, 11, C.white).e(88, 66, 9,
  9, '#dfeaf2').r(12, 80, 88, 26, '#36486e'); for (let i = 0; i < 9; i++) q.r(16 + i * 9, 84, 5, 18, '#1d2a48'); q.r(20, 0, 10, 16,
  C.steel).r(94, 4, 10, 12, C.steel).out(); }, { text: () => [['−40°', 22, 54, C.mint]], lights: [[40, 48, 80, '#7fe8c0', 0.7, 'always']],
  anim(cx, x, y, t) { const a = -2.2 + Math.sin(t * 1.3) * 0.7; cx.strokeStyle = C.red; cx.lineWidth = 2; cx.beginPath();
    cx.moveTo(x + 88, y + 66); cx.lineTo(x + 88 + Math.cos(a) * 8, y + 66 + Math.sin(a) * 8); cx.stroke(); cx.fillStyle = C.white;
    for (let i = 0; i < 6; i++) { const u = (t * 0.5 + i / 6) % 1; cx.globalAlpha = 0.4 * (1 - u); cx.fillRect(x + 20 + i * 14,
    y + 104 + u * 14, 5, 3); } cx.globalAlpha = 1; } });
prop('tally', 220, 110, q => { const w = '#dff3ff'; for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const x = 6 + i * 18,
  y = 6 + j * 15; if (j * 12 + i > 82) break; for (let k = 0; k < 4; k++) q.r(x + k * 3, y, 1, 10, w); if (j * 12 + i < 82) q.l(x - 2,
  y + 9, x + 11, y + 1, w); } });
prop('nook', 150, 96, q => { q.r(6, 86, 138, 8, '#7d2a44').r(6, 86, 138, 2, '#c25a74').rr(12, 60, 60, 28, '#5aa7f2', 4).rr(14, 50, 24, 16,
  C.white, 3).r(92, 40, 4, 48, C.gold).poly([80, 40, 88, 22, 100, 22, 108, 40], '#ffd98a').r(116, 58, 24, 30, '#8a5a3c'); for (let i = 0;
  i < 4; i++) q.r(118 + i * 5, 62, 4, 22, [C.red, C.mint, C.lemon, '#b07cf0'][i]); q.out(); }, { lights: [[94, 36, 130, '#ffd9a0', 0.95,
  'always']] });
prop('snowglobe', 44, 50, q => { q.e(22, 22, 18, 18, '#cfeeff').atop().r(4, 30, 36, 12, C.white).poly([18, 32, 24, 14, 30, 32], C.teal)
  .e(14, 12, 4, 3, C.white).atop(false).rr(8, 38, 28, 10, '#8a5a3c', 1).out(); });

// ---- tower, roof, gym ----------------------------------------------------------------------------
export function drawGear(cx, x, y, r, a, c = C.gold) {
  const im = sprite(`gear:${r}:${c}`, r * 2 + 10, r * 2 + 10, q => {
    const m = r + 5, n = Math.max(8, Math.round(r / 5));
    for (let i = 0; i < n; i++) { const b = i / n * TAU; q.r(m + Math.cos(b) * r - 4, m + Math.sin(b) * r - 4, 8, 8, c); }
    q.e(m, m, r - 1, r - 1, c).atop().e(m - r * 0.2, m - r * 0.25, r * 0.7, r * 0.6, light(c, 0.12)).atop(false).e(m, m, r * 0.62,
      r * 0.62, dark(c, 0.35)).e(m, m, r * 0.52, r * 0.52, null);
    for (let i = 0; i < 4; i++) { const b = i / 4 * Math.PI; q.l(m + Math.cos(b) * r * 0.6, m + Math.sin(b) * r * 0.6,
      m - Math.cos(b) * r * 0.6, m - Math.sin(b) * r * 0.6, c, Math.max(3, r / 8)); }
    q.e(m, m, r * 0.18, r * 0.18, dark(c, 0.3)).out();
  });
  cx.save();
  cx.translate(Math.round(x), Math.round(y));
  cx.rotate(a);
  cx.drawImage(im, -im.width / 2, -im.height / 2);
  cx.restore();
}
prop('gears', 260, 260, () => {}, { anim(cx, x, y, t, o) { const s = o.dir || 1; drawGear(cx, x + 92, y + 150, 78, t * 0.25 * s,
  '#8a6a3a'); drawGear(cx, x + 194, y + 84, 48, -t * 0.4 * s, '#a8843a'); drawGear(cx, x + 200, y + 190, 30, t * 0.66 * s, '#6f7fa8'); } });
prop('bellbig', 96, 100, q => { q.r(44, 0, 8, 14, C.slate).poly([26, 78, 32, 24, 48, 12, 64, 24, 70, 78], C.gold).atop().poly([56, 12, 70,
  78, 58, 78], '#94751c').r(34, 28, 4, 44, C.lemon).atop(false).r(18, 76, 60, 8, C.gold).e(48, 88, 6, 6, '#94751c').out(); });
prop('mechanism', 190, 150, q => { q.r(10, 128, 170, 22, '#3a4468').r(10, 128, 170, 3, '#6473a3').r(30, 30, 10, 100, '#4a5284').r(150, 30,
  10, 100, '#4a5284').r(24, 24, 142, 10, '#4a5284').r(24, 24, 142, 2, C.steel).out(); }, { anim(cx, x, y, t, o) { for (const [i, gx, gy,
  r] of [[0, 62, 92, 26], [1, 100, 62, 22], [2, 132, 96, 24]]) if (o.n > i) drawGear(cx, x + gx, y + gy, r,
  t * (i % 2 ? -0.7 : 0.6) * (o.run || 0.12), C.gold); else { cx.strokeStyle = '#6473a3'; cx.setLineDash([4, 4]); cx.beginPath();
  cx.arc(x + gx, y + gy, r - 4, 0, 7); cx.stroke(); cx.setLineDash([]); } } });
prop('bigface', 330, 330, q => { q.e(165, 165, 162, 162, C.line).e(165, 165, 158, 158, '#94751c').e(165, 165, 146, 146, '#e9dcae').atop()
  .e(150, 140, 120, 116, '#f6efcf').atop(false); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; q.l(165 + Math.cos(a) * 118,
  165 + Math.sin(a) * 118, 165 + Math.cos(a) * 136, 165 + Math.sin(a) * 136, '#3a2c3a', i % 3 ? 5 : 10); } }, { lights: [[165, 165, 260,
  '#ffe9b0', 0.8, 'always']] });
prop('parapet', 200, 36, q => { q.r(0, 14, 200, 22, '#56639a').r(0, 14, 200, 2, C.steel); for (let x = 4; x < 200; x += 28) q.r(x, 2, 16,
  14, '#56639a').r(x, 0, 16, 4, C.white); q.r(0, 34, 200, 2, C.line); });
prop('barbell', 130, 84, q => { q.r(30, 46, 70, 8, '#7d2a44').r(36, 54, 5, 30, C.slate).r(90, 54, 5, 30, C.slate).r(20, 20, 4, 64,
  C.slate).r(106, 20, 4, 64, C.slate).r(4, 22, 122, 4, C.mist).rr(4, 8, 8, 32, C.red, 1).rr(13, 12, 6, 24, C.navy, 1).rr(118, 8, 8, 32,
  C.red, 1).rr(111, 12, 6, 24, C.navy, 1).out(); });
prop('treadmill', 118, 92, q => { q.poly([4, 80, 100, 70, 112, 70, 112, 82, 4, 90], '#3a3a52').poly([10, 80, 98, 71, 98, 75, 10, 84],
  '#6473a3').l(100, 72, 108, 16, C.steel, 5).rr(88, 6, 26, 18, '#2b3357', 2).r(92, 9, 18, 9, C.mint).l(96, 40, 80, 36, C.steel, 4).out();
  });
prop('punchbag', 50, 206, () => {}, { anim(cx, x, y, t, o, w) {
  const a = Math.sin(t * 2) * 0.02 + (w.bagHit || 0) * Math.sin(t * 16) * 0.22;
  cx.save();
  cx.translate(x + 25, y);
  cx.rotate(a);
  cx.fillStyle = C.line; cx.fillRect(-1, 0, 2, 96); cx.fillRect(-19, 94, 38, 96);
  cx.fillStyle = C.red; cx.fillRect(-17, 96, 34, 92);
  cx.fillStyle = '#8f2636'; cx.fillRect(7, 96, 10, 92);
  cx.fillStyle = C.lemon; cx.fillRect(-17, 114, 34, 4); cx.fillRect(-17, 164, 34, 4);
  cx.restore();
} });
prop('mirror', 90, 104, q => q.r(0, 0, 90, 104, C.steel).grad(4, 4, 82, 96, ['#7f97c4', '#5a6fa4', '#45588c']).l(10, 70, 50, 10,
  '#a9c8e8', 3).l(24, 84, 78, 12, '#a9c8e8', 2).out());
prop('weights', 110, 60, q => { q.r(2, 20, 106, 5, C.slate).r(2, 46, 106, 5, C.slate).r(6, 16, 5, 44, C.slate).r(99, 16, 5, 44, C.slate);
  for (let i = 0; i < 4; i++) q.r(16 + i * 22, 8, 5, 12, C.line).r(28 + i * 22, 8, 5, 12, C.line).r(20 + i * 22, 12, 9, 4, C.mist)
  .e(24 + i * 22, 38, 7, 7, [C.red, C.teal, C.gold, '#5aa7f2'][i]); q.out(); });
/** The roof of the hero's house seen from the side: snow, a beam and a chimney with smoke. */
prop('roof', 960, 80, q => {
  q.r(776, 6, 34, 46, '#8a4650').r(772, 2, 42, 8, '#a85560').r(772, 0, 42, 4, C.white);
  for (let y = 12; y < 50; y += 7) for (let x = 776 + (y / 7 % 2 | 0) * 6; x < 808; x += 12) q.r(x, y, 11, 1, '#5e2e3a').r(x, y, 1, 7,
    '#5e2e3a');
  q.r(0, 58, 960, 20, '#5f4250').r(0, 58, 960, 2, '#7c5a68').r(0, 74, 960, 4, '#3a2a38').r(0, 78, 960, 1, C.line);
  for (let x = 0; x < 960; x += 58) q.r(x, 60, 1, 14, '#3a2a38');
  const top = x => 40 + Math.sin(x * 0.021) * 5 + Math.sin(x * 0.053 + 2) * 2.4;
  for (let x = 0; x < 960; x++) { const t = Math.round(top(x)), b = 61 + Math.round(Math.sin(x * 0.13) * 1.6 + Math.sin(x * 0.047) * 2);
    q.r(x, t, 1, b - t, C.snow).r(x, t, 1, 2, C.white).r(x, b - 5, 1, 5, C.frost).r(x, b - 1, 1, 1, C.mist); }
  for (let x = 14; x < 950; x += 23 + (x * 7) % 19) { const h = 5 + (x * 13) % 9; q.poly([x, 60, x + 5, 60, x + 2.5, 62 + h], '#cfeaf6'); }
}, { anim(cx, x, y, t) {
  for (let i = 0; i < 5; i++) { const k = (t * 0.16 + i / 5) % 1; cx.globalAlpha = 0.4 * (1 - k); cx.fillStyle = C.frost;
    const s = Math.round(4 + k * 9); cx.fillRect(Math.round(x + 790 + Math.sin(t * 0.7 + i * 2) * 5 * k + k * 16),
      Math.round(y - 4 - k * 52), s, s); }
  cx.globalAlpha = 1;
} });
/** Things that change from day to day in the hero's street, and the wall in the cave where somebody was measured. */
prop('notches', 92, 26, q => {
  for (let i = 0; i < 5; i++) { for (let k = 0; k < 4; k++) q.l(4 + i * 18 + k * 3, 4, 4 + i * 18 + k * 3, 18, '#e9dfc9', 2);
    q.l(1 + i * 18, 16, 16 + i * 18, 6, '#e9dfc9', 2); }
});
prop('snownote', 150, 18, () => {}, { text: () => [['привет, это снова ты', 6, 13, '#4f6fb4']] });
prop('marks', 44, 92, q => {
  q.r(20, 4, 2, 86, '#cfe0f7');
  for (const [y, w] of [[86, 14], [72, 18], [58, 14], [44, 18], [30, 14], [16, 20]]) q.r(21 - w / 2, y, w, 2, C.white);
  q.r(6, 10, 28, 2, '#ff8a8a').e(36, 86, 3, 3, C.lemon);
});
