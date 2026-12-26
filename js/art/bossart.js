import { C, dark, light } from './palette.js';
import { sprite } from './paint.js';

const ink = C.line;
const ART = {
  /** The know-it-all snowman: mortarboard, glasses, bow tie and a pointer. */
  stuffy: [120, 126, (q, f) => {
    const air = f === 'air', sad = f === 'tired', m = 58;
    q.e(m, 98, 32, 27, C.white).e(m, 62, 23, 20, C.white).e(m, 34, 19, 18, C.white).atop().e(m + 19, 106, 25, 28, C.frost).e(m + 14, 68,
      16, 18, C.frost).e(m + 12, 38, 12, 15, C.frost).speck(20, 60, 80, 66, C.mist, 0.02, 3).atop(false);
    q.poly([m - 27, 15, m, 5, m + 27, 15, m, 25], '#2b2f4a').rr(m - 14, 17, 28, 9, '#1c2036', 1).l(m, 14, m + 23, 20, C.gold).r(m + 21,
      20, 5, 11, C.gold);
    for (const s of [-1, 1]) q.e(m + 1 + s * 9, 34, 8, 8, C.gold).e(m + 1 + s * 9, 34, 6, 6, '#e8f6ff').r(m + s * 9, 32, 3, sad ? 2 : 5,
      ink);
    q.r(m - 1, 33, 5, 2, C.gold);
    if (sad) q.l(m - 14, 22, m - 5, 25, ink, 2).l(m + 7, 25, m + 16, 22, ink, 2); else q.l(m - 14, 25, m - 5, 22, ink, 2).l(m + 7, 21,
      m + 16, 24, ink, 2);
    q.poly([m, 38, m + 23, 42, m, 46], '#f2902e');
    if (f === 'talk' || sad) q.rr(m - 6, 46, 13, 6, '#5a2a3a', 1); else q.r(m - 6, 48, 13, 2, '#5a2a3a');
    q.poly([m - 13, 53, m, 57, m - 13, 62], C.wine).poly([m + 13, 53, m, 57, m + 13, 62], C.wine).r(m - 2, 55, 5, 5, C.red);
    for (const y of [68, 76, 92, 102]) q.r(m - 1, y, 3, 3, ink);
    if (air || f === 'throw') q.l(m - 20, 60, m - 44, 38, '#5a3b2c', 4).l(m + 20, 60, m + 46, 34, '#5a3b2c', 4).l(m + 46, 34, m + 58, 18,
      C.wood, 2);
    else q.l(m - 20, 62, m - 42, 76, '#5a3b2c', 4).rr(m - 54, 68, 18, 22, C.teal, 1).r(m - 52, 72, 13, 2, C.white).l(m + 20, 60, m + 42,
      54, '#5a3b2c', 4).l(m + 42, 54, m + 58, 32, C.wood, 2);
    q.out('#3a4470');
  }],
  troll: [140, 134, (q, f) => {
    const skin = '#5f9a72', lo = '#3f6f56', hi = '#86c08e', step = f === 'step' ? 4 : 0, up = f === 'air' ? -5 : 0, m = 62;
    q.rr(m - 30 + step, 112 + up, 24, 20, lo, 3).rr(m + 8 - step, 112 + up, 24, 20, lo, 3);
    q.e(m, 82, 40, 38, skin).atop().e(m + 22, 94, 30, 40, lo).e(m - 14, 66, 14, 10, hi).atop(false);
    q.rr(m - 28, 66, 56, 40, '#3a3560', 5).atop().r(m + 14, 66, 16, 40, '#2a2648').atop(false);
    q.rr(m - 24, 14, 58, 50, skin, 9).atop().r(m + 22, 14, 14, 50, lo).e(m - 8, 22, 14, 6, hi).atop(false).poly([m - 24, 34, m - 40, 22,
      m - 24, 24], skin).poly([m + 34, 34, m + 48, 22, m + 34, 24], lo);
    q.rr(m - 30, 8, 68, 13, '#2a2648', 4).r(m - 34, 16, 9, 22, C.red).r(m + 33, 16, 9, 22, C.red);
    if (f === 'stun') { for (const dx of [-12, 12]) q.l(m + dx - 2, 32, m + dx + 8, 42, ink, 2).l(m + dx + 8, 32, m + dx - 2, 42, ink, 2);
      } else q.poly([m - 16, 30, m + 1, 36, m - 16, 38], C.lemon).poly([m + 28, 30, m + 11, 36, m + 28, 38], C.lemon).r(m - 9, 33, 4, 4,
      ink).r(m + 16, 33, 4, 4, ink).l(m - 18, 27, m + 2, 34, ink, 3).l(m + 30, 27, m + 10, 34, ink, 3);
    q.e(m + 6, 45, 11, 9, hi).atop().e(m + 11, 48, 7, 7, skin).atop(false).r(m - 14, 55, 40, f === 'roar' || f === 'air' ? 8 : 3,
      '#3a1c2c').poly([m - 12, 58, m - 6, 58, m - 9, 47], C.white).poly([m + 18, 58, m + 24, 58, m + 21, 47], C.white);
    if (f === 'phone') q.l(m + 30, 78, m + 52, 50, skin, 13).rr(m + 44, 26, 18, 30, '#1c2138', 2).r(m + 47, 30, 12, 20, '#8fd0ff');
    else if (f === 'ram') q.l(m + 30, 74, m + 56, 80, skin, 15).l(m - 30, 80, m - 50, 94, lo, 13);
    else { q.l(m + 32, 74, m + 48, 96, skin, 14).l(m - 32, 76, m - 46, 98, lo, 13); q.l(m + 46, 100, m + 66, 40, '#3a3a52', 16).l(m + 46,
      100, m + 66, 40, '#565a7c', 12); for (let i = 0; i < 6; i++) q.r(m + 46 + i * 3, 88 - i * 9, 5, 4, i % 2 ? C.white : C.mint)
      .r(m + 53 + i * 3, 89 - i * 9, 5, 4, C.white); }
    q.out('#16241f');
  }, (f) => [['АХА', 48, 92, f === 'stun' ? C.mist : C.lemon]]],
};
export function bossArt(kind, f) {
  const [w, h, draw, text] = ART[kind];
  return sprite(`boss:${kind}:${f}`, w, h, q => draw(q, f), text && (cx => { cx.font = '12px mmr'; for (const [s, x, y, c] of text(f)) {
    cx.fillStyle = c; cx.fillText(s, x, y); } }));
}

const DINO = ['...........########.', '..........##########', '..........#.########', '..........##########', '..........##########',
  '..........#####.....', '..........########..', '#........#####......',
  '#......#######......', '##....##########....', '###..#########.#....', '##############......', '##############......',
    '.############.......', '..###########.......', '...#########........', '....#######.........', '....###.##..........',
    '....##...#..........', '....#....#..........', '....##...##.........'];
/** The browser dinosaur: one colour, big square pixels, on purpose. */
export const dinoArt = (f, inv = false) => sprite(`dino:${f}:${inv}`, 84, 92, q => {
  const c = inv ? '#3a3a3a' : '#e8e8ea';
  DINO.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '#') return;
    if (y > 17 && ((f === 'a' && x < 8) || (f === 'b' && x > 7))) return;
    q.r(2 + x * 4, 4 + y * 4, 4, 4, c);
  }));
  if (f === 'roar') q.r(62, 24, 22, 4, null).r(58, 28, 22, 4, c);
  if (f === 'dead') q.r(42, 8, 12, 12, c).r(44, 10, 3, 3, ink).r(49, 15, 3, 3, ink).r(49, 10, 3, 3, ink).r(44, 15, 3, 3, ink);
  q.out(inv ? '#cfcfd4' : '#1a1a22');
});
export const cactus = n => sprite(`cactus${n}`, 40, 56, q => {
  const c = '#e8e8ea', put = (x, h) => q.r(x, 56 - h, 8, h, c).r(x - 8, 56 - h * 0.62, 4, h * 0.3, c).r(x - 8, 56 - h * 0.38, 10, 4, c)
    .r(x + 12, 56 - h * 0.75, 4, h * 0.3, c).r(x + 8, 56 - h * 0.5, 8, 4, c);
  if (n) { put(10, 36); put(24, 46); } else put(16, 46);
  q.out('#1a1a22');
});
export const ptero = f => sprite(`ptero${f}`, 46, 36, q => { const c = '#e8e8ea'; q.r(8, 14, 28, 6, c).r(2, 12, 8, 4, c).r(0, 14, 5, 3, c)
  .r(34, 12, 10, 4, c); if (f) q.poly([14, 14, 26, 14, 24, 0], c); else q.poly([14, 20, 26, 20, 18, 35], c); q.out('#1a1a22'); });
export const book = n => sprite(`book${n}`, 26, 30, q => { const c = [C.red, C.teal, '#5aa7f2', C.gold, '#b07cf0', C.wood][n % 6]; q.r(3,
  3, 20, 24, c).r(3, 3, 4, 24, dark(c)).r(20, 5, 3, 20, C.white).r(9, 8, 9, 2, C.lemon).r(9, 12, 7, 1, C.white).r(3, 3, 20, 1, light(c))
  .out(); });
export const thumb = () => sprite('thumbdown', 26, 28, q => q.r(3, 4, 6, 12, '#5aa7f2').rr(9, 3, 13, 14, '#f0506a', 2).r(10, 15, 6, 10,
  '#f0506a').r(20, 5, 2, 10, '#a83050').out());
export const spike = () => sprite('spike', 30, 62, q => q.poly([4, 0, 26, 0, 15, 60], '#8fd3ea').poly([4, 0, 15, 0, 15, 60], '#dff6ff')
  .out('#1f4a6b'));
export const star = () => sprite('icestar', 22, 22, q => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; q.l(11, 11,
  11 + Math.cos(a) * 9, 11 + Math.sin(a) * 9, '#dff6ff', 3); } q.e(11, 11, 4, 4, C.white).out('#2b63a8'); });
export const staff = () => sprite('staff', 26, 100, q => q.r(11, 20, 4, 78, '#6473a3').r(11, 20, 1, 78, C.frost).poly([13, 0, 23, 12, 13,
  26, 3, 12], '#8fe8ff').poly([13, 0, 13, 26, 3, 12], C.white).out());
