import { C, dark, light } from './palette.js';
import { sprite } from './paint.js';

const ink = C.line;
/** Enemy drawings: [w, h, painter(q, frame)], feet on the bottom row, facing right. */
const FOES = {
  snowball: [38, 38, (q, f) => {
    const sq = f === 'crouch' ? 4 : f === 'air' ? -2 : 0, y = 20 + sq;
    // Blue shade, a dark outline and a red scarf: it must be seen on white snow at once.
    q.e(18, y, 14 + sq * 0.6, 14 - sq, '#a9c6ee').atop().e(24, y + 7, 14, 13, '#6f94d6').e(27, y + 11, 11, 9, '#4f6fb4').e(12, y - 6, 7, 5,
      C.white).e(15, y - 9, 7, 3, C.white).speck(5, 6, 20, 14, C.white, 0.05, 5).atop(false);
    q.poly([9, y - 9, 18, y - 5, 18, y - 2, 9, y - 6], ink).poly([31, y - 9, 22, y - 5, 22, y - 2, 31, y - 6], ink).r(12, y - 4, 5, 6,
      ink).r(23, y - 4, 5, 6, ink).r(14, y - 3, 2, 3, '#ff5a4a').r(24, y - 3, 2, 3, '#ff5a4a');
    if (f === 'air' || f === 'crouch') q.rr(13, y + 4, 14, 5, '#5a2a3a', 1).r(15, y + 4, 2, 2, C.white).r(19, y + 4, 2, 2, C.white).r(23,
      y + 4, 2, 2, C.white); else q.r(14, y + 4, 12, 2, '#5a2a3a').r(17, y + 4, 2, 2, C.white).r(22, y + 4, 2, 2, C.white);
    q.poly([5, y + 6, 32, y + 6, 30, y + 11, 8, y + 11], C.red).r(6, y + 6, 26, 1, '#ff8a8a').r(4, y + 8, 6, 8 - sq, C.red).r(4,
      y + 13 - sq, 6, 2,
      C.lemon);
    q.l(4, y - 2, 0, y - 9, '#5a3b2c', 2).l(33, y - 2, 37, y - 9, '#5a3b2c', 2).out(ink);
  }],
  penguin: [44, 46, (q, f) => {
    if (f === 'slide' || f === 'dizzy') {
      q.e(22, 36, 18, 8, '#2b3357').e(24, 39, 15, 5, C.white).e(36, 31, 7, 7, '#2b3357').r(39, 31, 5, 3, '#f29a2e').r(36, 28, 3, 3,
        C.white).p(38, 29, ink).r(0, 34, 6, 3, '#f29a2e').r(1, 39, 6, 3, '#f29a2e').r(30, 36, 5, 5, C.red).l(16, 30, 6, 25, '#2b3357', 4);
      if (f === 'dizzy') q.r(33, 20, 2, 2, C.lemon).r(39, 21, 2, 2, C.lemon).r(36, 18, 2, 2, C.lemon);
    } else {
      const s = f === 'step' ? 1 : 0, w = f === 'warn' ? -9 : 0;
      q.e(21, 29, 12, 15, '#2b3357').e(24, 32, 8, 12, C.white).e(22, 13, 9, 9, '#2b3357').e(26, 15, 5, 5, C.white).r(29, 13, 8, 4,
        '#f29a2e').r(25, 10, 3, 4, ink).p(26, 10, C.white).r(12, 20, 20, 5, C.red).r(12, 24, 5, 9, dark(C.red));
      q.l(11, 24, 6, 34 + w * 2, '#2b3357', 5).l(31, 24, 36, 34 + w * 2, '#2b3357', 5).r(12 + s * 2, 43, 9, 3, '#f29a2e').r(22 - s * 2,
        43, 9, 3, '#f29a2e').r(23, 7, 7, 2, ink);
    }
    q.out();
  }],
  crow: [44, 34, (q, f) => {
    const u = f === 'up';
    if (f === 'dive') q.poly([4, 4, 26, 16, 38, 28, 30, 27, 14, 20], '#2a2a40').poly([26, 14, 34, 18, 40, 27, 30, 26], '#3a3a58')
      .poly([36, 26, 43, 33, 35, 30], C.gold).r(33, 21, 3, 2, C.red);
    else q.poly([20, 18, u ? 6 : 8, u ? 2 : 32, u ? 18 : 20, u ? 10 : 24], '#23233a').e(22, 18, 11, 6, '#2a2a40').poly([12, 17, 1, 14, 3,
      21], '#23233a').e(33, 14, 6, 5.5, '#3a3a58').poly([37, 13, 44, 16, 37, 17], C.gold).r(34, 12, 3, 2, C.red).poly([24, 17,
      u ? 14 : 16, u ? 0 : 33, u ? 28 : 30, u ? 9 : 24], '#3a3a58').r(20, 24, 1, 4, C.gold).r(24, 24, 1, 4, C.gold);
    q.out();
  }],
  rider: [66, 74, (q, f) => {
    q.r(10, 62, 44, 4, C.slate).l(52, 62, 47, 32, C.slate, 3).l(41, 32, 52, 32, ink, 3).e(12, 67, 6, 6, ink).e(12, 67, 3, 3, C.mist).e(54,
      67, 6, 6, ink).e(54, 67, 3, 3, C.mist).r(52, 40, 5, 4, C.lemon);
    q.rr(10, 24, 22, 24, C.mint, 2).r(10, 32, 22, 4, C.white).r(12, 26, 18, 2, light(C.mint));
    q.l(28, 48, 34, 60, '#3a4568', 7).r(29, 58, 11, 5, C.white).rr(24, 28, 14, 22, '#c9742c', 2).r(24, 38, 14, 2, C.lemon).l(34, 32, 46,
      33, '#c9742c', 5).e(47, 33, 3, 3, C.skin);
    q.rr(22, 6, 21, 22, '#f0c39c', 5).rr(20, 2, 24, 13, C.mint, 5).r(28, 13, 18, 7, '#1c2138').r(30, 14, 7, 2, '#8fb0d8').r(26, 23, 12, 2,
      '#7a3b34');
    if (f === 'warn') q.r(56, 34, 3, 3, C.lemon).r(60, 30, 3, 3, C.lemon).r(60, 38, 3, 3, C.lemon);
    q.out();
  }],
  bat: [38, 26, (q, f) => {
    if (f === 'sleep') q.e(19, 14, 6, 9, '#4a3a6a').poly([12, 6, 18, 24, 10, 20], '#6a4a8a').poly([26, 6, 20, 24, 28, 20], '#6a4a8a')
      .r(16, 19, 2, 1, ink).r(21, 19, 2, 1, ink).out();
    else { const y = f === 'up' ? -9 : 7; q.poly([16, 12, 1, 12 + y, 6, 18 + y * 0.5, 10, 14 + y * 0.6, 14, 18], '#6a4a8a').poly([22, 12,
      37, 12 + y, 32, 18 + y * 0.5, 28, 14 + y * 0.6, 24, 18], '#6a4a8a').e(19, 14, 7, 7, '#4a3a6a').poly([13, 9, 14, 2, 18, 8],
      '#4a3a6a').poly([20, 8, 24, 2, 25, 9], '#4a3a6a').r(15, 12, 3, 3, C.lemon).r(21, 12, 3, 3, C.lemon).p(16, 13, ink).p(22, 13, ink)
      .r(16, 18, 1, 2, C.white).r(21, 18, 1, 2, C.white).out(); }
  }],
  beetle: [56, 40, (q, f) => {
    const s = f === 'step' ? 2 : 0;
    for (const x of [14, 24, 34]) q.l(x, 30, x - 4 + s, 38, '#3a2a4a', 3);
    q.e(24, 26, 18, 11, '#4a3a6a').atop().r(4, 30, 44, 10, '#33264a').atop(false);
    q.poly([12, 18, 14, 4, 20, 16], '#7fdcff').poly([19, 16, 25, 0, 30, 15], C.mint).poly([28, 16, 35, 6, 37, 20], '#7fdcff');
    q.poly([36, 14, 52, 18, 54, 32, 42, 36, 36, 32], '#9fe8ff').atop().poly([36, 14, 52, 18, 44, 22], C.white).poly([44, 36, 54, 32, 53,
      24], '#4a9fc8').atop(false).r(45, 24, 4, 4, ink).p(46, 24, C.red);
    q.out();
  }],
  gunner: [54, 76, (q, f) => {
    q.e(26, 58, 19, 17, C.white).e(26, 35, 14, 13, C.white).atop().e(37, 64, 14, 18, C.frost).e(35, 38, 9, 12, C.frost).atop(false).r(24,
      32, 3, 3, ink).r(24, 40, 3, 3, ink).r(14, 44, 24, 5, '#5a4a7a').r(33, 47, 5, 9, '#5a4a7a');
    if (f !== 'headless') q.e(26, 17, 11, 10, C.white).atop().e(33, 20, 7, 9, C.frost).atop(false).r(13, 7, 27, 4, '#4a4a3a').rr(17, 0,
      19, 9, '#6b6b4a', 2).r(22, 13, 4, 3, ink).r(31, 13, 4, 3, ink).l(20, 10, 27, 13, ink).l(36, 10, 30, 13, ink).poly([28, 17, 44, 19,
      28, 21], '#f2902e').r(23, 23, 9, 1, ink);
    if (f === 'aim') q.l(38, 34, 49, 18, '#5a3b2c', 3).e(50, 14, 4.5, 4.5, C.white); else q.l(38, 36, 50, 40, '#5a3b2c', 3);
    q.l(13, 36, 3, 30, '#5a3b2c', 3).out(C.slate);
  }],
  mine: [34, 46, (q, f) => {
    const awake = f !== 'sleep';
    for (let i = 0; i < 3; i++) q.poly([17, 4 + i * 9, 5 - i * 1.5 + 1, 20 + i * 9, 29 + i * 1.5, 20 + i * 9], i % 2 ? C.teal : C.pine)
      .poly([17, 4 + i * 9, 9 - i, 14 + i * 9, 13, 13 + i * 9], C.white);
    q.r(14, 38, 6, 7, '#5a3b2c').e(17, 4, 3, 3, f === 'lit' ? C.white : C.red);
    if (awake) q.r(10, 24, 5, 5, C.lemon).r(19, 24, 5, 5, C.lemon).r(12, 25, 2, 3, ink).r(20, 25, 2, 3, ink).l(9, 21, 14, 23, ink).l(25,
      21, 20, 23, ink).r(12, 32, 10, 3, ink).r(13, 32, 2, 1, C.white).r(18, 32, 2, 1, C.white);
    else q.r(10, 24, 3, 3, C.red).r(21, 30, 3, 3, C.lemon).r(13, 33, 3, 3, '#5aa7f2');
    q.out('#12303c');
  }],
};
export const foeArt = (kind, frame = '') => sprite(`foe:${kind}:${frame}`, FOES[kind][0], FOES[kind][1], q => FOES[kind][2](q, frame));
/** White silhouette for the hit flash. */
export function flashArt(kind, frame) {
  const base = foeArt(kind, frame);
  if (!base.flash) {
    const cv = document.createElement('canvas');
    cv.width = base.width; cv.height = base.height;
    const cx = cv.getContext('2d');
    cx.drawImage(base, 0, 0);
    cx.globalCompositeOperation = 'source-in';
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, cv.width, cv.height);
    base.flash = cv;
  }
  return base.flash;
}
