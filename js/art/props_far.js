import { C, dark, light, mix } from './palette.js';
import { prop, pane, siding, gable } from './props.js';
import { hash } from '../core/util.js';

// Scenery of the runner and of the wild places.
prop('snowhut', 190, 130, q => { siding(q, 24, 62, 142, 68, '#46708a'); gable(q, 24, 62, 142, 50, '#3a5f78', 13, 11); pane(q, 44, 80, 28,
  26); pane(q, 118, 80, 28, 26); q.r(82, 78, 28, 52, C.line).r(84, 80, 24, 50, '#7d2a44').r(102, 104, 3, 3, C.gold); }, {
  lights: [[58, 92, 60, '#ffce7a', 0.9, 'night'], [132, 92, 60, '#ffce7a', 0.9, 'night']] });
prop('icespike', 84, 130, q => {
  for (const [x, h, w] of [[16, 70, 22], [58, 86, 26], [36, 124, 34]]) q.poly([x - w / 2, 129, x - w * 0.12, 129 - h, x + w / 2, 129],
    '#7cc9e2').poly([x - w / 2, 129, x - w * 0.12, 129 - h, x, 129], '#c9f0fa').poly([x + w * 0.2, 129, x - w * 0.08, 129 - h * 0.92,
    x + w / 2, 129], '#4a94bc');
  q.out('#1f4a6b');
}, { lights: [[38, 80, 70, '#8fe0ff', 0.35, 'night']] });
prop('rockbig', 120, 78, q => {
  q.poly([4, 78, 12, 36, 34, 12, 66, 4, 98, 22, 116, 78], '#56638f').atop().poly([12, 36, 34, 12, 48, 30, 40, 78, 4, 78], '#7281b0')
    .poly([66, 4, 98, 22, 116, 78, 84, 78], '#414c78');
  for (let i = 0; i < 16; i++) q.l(hash(i, 1) * 120, hash(i, 2) * 78, hash(i, 1) * 120 + 9, hash(i, 2) * 78 + 5, '#36406b');
  q.atop(false).out().snow(7, 5);
});
prop('castlewall', 230, 176, q => {
  const s = '#5f6fa6';
  q.r(0, 34, 230, 142, s);
  for (let y = 34; y < 176; y += 13) for (let x = -(y % 2) * 13; x < 230; x += 27) q.r(x, y, 26, 12, mix(s, hash(x,
    y) < 0.5 ? '#4d5b90' : '#7180b6', hash(x, y, 2) * 0.7)).r(x, y, 26, 1, light(s, 0.18)).r(x, y + 12, 27, 1, dark(s, 0.35)).r(x + 26, y,
    1, 13, dark(s, 0.3));
  for (let x = 0; x < 230; x += 38) q.r(x, 14, 24, 21, s).r(x, 14, 24, 1, light(s, 0.3)).r(x + 21, 14, 3, 21, dark(s, 0.3)).r(x - 1, 8,
    26, 7, C.white);
  for (let x = 24; x < 230; x += 38) q.r(x, 30, 14, 5, C.white);
  for (const x of [46, 160]) { q.e(x + 12, 92, 13, 14, C.line).r(x - 1, 92, 26, 36, C.line).e(x + 12, 92, 11, 12, '#f7d66a').r(x + 1, 92,
    22, 34, '#f7d66a').r(x + 11, 80, 2, 46, '#4a3a5a').r(x + 1, 102, 22, 2, '#4a3a5a'); }
  q.poly([96, 60, 132, 60, 132, 128, 114, 116, 96, 128], C.red).poly([114, 72, 120, 84, 114, 98, 108, 84], C.lemon).r(94, 57, 40, 4,
    C.gold);
}, { lights: [[58, 104, 70, '#ffce7a', 0.9, 'night'], [172, 104, 70, '#ffce7a', 0.9, 'night']] });
prop('castletower', 116, 292, q => {
  const s = '#6776ae';
  q.r(14, 92, 88, 200, s);
  for (let y = 92; y < 292; y += 13) for (let x = 14 - (y % 2) * 11; x < 102; x += 23) q.r(Math.max(14, x), y, Math.min(22, 102 - x), 12,
    mix(s, hash(x, y) < 0.5 ? '#52609a' : '#7a89be', hash(x, y, 2) * 0.7)).r(Math.max(14, x), y + 12, Math.min(23, 102 - x), 1, dark(s,
      0.35));
  q.tint(84, 92, 18, 200, C.line, 0.24).r(6, 82, 104, 13, '#52609a').r(4, 76, 108, 7, C.white).poly([8, 78, 58, 8, 108, 78], '#7d2a44')
    .poly([58, 8, 108, 78, 74, 78], '#5a1e34').poly([4, 80, 58, 2, 58, 16, 16, 80], C.white).r(57, 0, 2, 12, C.gold);
  for (const y of [122, 192]) q.e(58, y, 11, 12, C.line).r(47, y, 22, 26, C.line).e(58, y, 9, 10, '#f7d66a').r(49, y, 18, 24, '#f7d66a')
    .r(57, y - 9, 2, 33, '#4a3a5a');
}, { lights: [[58, 132, 60, '#ffce7a', 0.9, 'night'], [58, 202, 60, '#ffce7a', 0.9, 'night']],
  anim(cx, x, y, t) { cx.fillStyle = C.red; for (let i = 0; i < 18; i++) cx.fillRect(x + 59 + i,
    Math.round(y + 1 + Math.sin(t * 5 + i * 0.4) * 1.6), 1, 8); } });
prop('banner', 44, 116, q => q.r(20, 4, 4, 112, '#5a3b2c').r(6, 6, 32, 4, C.gold).poly([8, 10, 36, 10, 36, 66, 22, 56, 8, 66], '#2f6f7b')
  .poly([22, 20, 28, 32, 22, 46, 16, 32], C.lemon).out().r(18, 0, 8, 5, C.white));
