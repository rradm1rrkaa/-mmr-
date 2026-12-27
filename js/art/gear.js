import { C, dark, light, mix, hsl } from './palette.js';
import { sprite } from './paint.js';
import { TAU } from '../core/util.js';

const art = (table, prefix) => (id, ...o) => {
  const d = table[id];
  if (!d) throw new Error(`Нет рисунка ${prefix}:${id}`);
  return sprite(`${prefix}:${id}:${o.join()}`, d[0], d[1], q => { d[2](q, ...o); if (d[3] !== 0) q.out(); });
};

/** Weapons point to the right; the grip is [gx, gy] from the upper left corner. */
const ARMS = {
  snow: [12, 12, q => q.e(6, 6, 4.5, 4.5, C.white).atop().e(8, 8, 3.5, 3.5, C.frost).atop(false)],
  mandarin: [34, 18, q => q.rr(8, 5, 18, 8, '#4a5284', 2).r(24, 4, 8, 10, C.steel).r(30, 3, 3, 12, C.mist).e(14, 5, 5, 4.5, '#f29a2e')
    .r(13, 1, 2, 1, C.teal).r(3, 9, 7, 4, '#8a5a3c').r(12, 12, 4, 5, '#8a5a3c')],
  salute: [38, 18, q => q.r(4, 5, 30, 8, C.red).r(4, 5, 30, 2, light(C.red)).r(9, 5, 3, 8, C.lemon).r(18, 5, 3, 8, C.lemon).r(27, 5, 3, 8,
    C.lemon).r(32, 4, 4, 10, C.gold).r(1, 7, 4, 4, C.gold).r(14, 13, 4, 4, '#8a5a3c')],
  icicle: [40, 16, q => q.poly([14, 3, 38, 7, 14, 11], '#bfe9f7').poly([14, 3, 38, 7, 14, 6], C.white).r(3, 6, 14, 4, '#7a5038').r(11, 1,
    3, 13, C.steel).r(6, 10, 4, 5, '#7a5038')],
  sparkler: [32, 14, q => q.r(3, 6, 15, 2, C.mist).r(16, 5, 11, 4, '#8a7a6a').speck(16, 4, 14, 7, C.lemon, 0.5, 3).e(28, 7, 2.5, 2.5,
    C.white)],
  garland: [36, 18, q => q.r(5, 6, 19, 7, '#2f4a3f').r(5, 6, 19, 2, C.teal).r(24, 4, 3, 11, C.gold).r(28, 3, 2, 4, '#ff6b6b').r(31, 7, 3,
    3, '#ffd95e').r(28, 11, 2, 4, '#6bc5ff').r(9, 13, 4, 4, '#2f4a3f').e(10, 5, 2, 2, '#6bf29a').e(17, 5, 2, 2, '#ff8ae0')],
  mic: [32, 16, q => q.r(3, 7, 17, 4, C.gold).r(3, 7, 17, 1, C.lemon).e(24, 8.5, 6, 6, C.gold).atop().speck(17, 2, 14, 14, C.lemon, 0.45,
    3).e(27, 11, 4, 4, dark(C.gold)).atop(false).r(18, 5, 2, 8, '#8a6a1a')],
  skate: [32, 22, q => q.poly([5, 3, 14, 3, 15, 9, 27, 10, 27, 15, 5, 15], C.white).r(5, 12, 22, 3, C.red).r(3, 18, 27, 2, C.mist).r(8,
    15, 2, 3, C.steel).r(22, 15, 2, 3, C.steel).r(14, 5, 2, 1, C.red).r(15, 7, 2, 1, C.red)],
  blower: [42, 24, q => q.rr(3, 8, 20, 11, C.red, 2).r(3, 8, 20, 2, light(C.red)).r(22, 9, 9, 8, C.steel).poly([30, 6, 40, 3, 40, 21, 30,
    19], C.gold).r(37, 6, 3, 13, dark(C.gold)).r(8, 2, 3, 7, C.slate).r(7, 1, 5, 2, C.slate).r(10, 18, 4, 5, C.line)],
  java: [30, 22, q => q.rr(6, 2, 20, 14, C.mist, 1).r(7, 3, 18, 12, '#0f1830').r(9, 5, 7, 1, C.mint).r(9, 7, 11, 1, C.lemon).r(11, 9, 8,
    1, '#5aa7f2').r(9, 11, 5, 1, '#ff8ae0').poly([3, 16, 29, 16, 27, 20, 1, 20], C.frost).r(6, 17, 18, 1, C.steel)],
};
export const arm = art(ARMS, 'arm');
export const GRIP = { mandarin: [13, 12], salute: [16, 12], icicle: [8, 9], sparkler: [6, 7], garland: [11, 12], mic: [8, 9], skate: [8,
  12], blower: [12, 17], snow: [3, 6], java: [4, 17] };

const HATS = {
  santa: q => q.poly([4, 15, 9, 4, 21, 2, 28, 12, 26, 16], C.red).atop().poly([18, 2, 28, 12, 26, 16, 17, 16], '#8f2636').l(9, 5, 14, 3,
    light(C.red), 2).atop(false).rr(1, 14, 28, 6, C.white, 2).r(2, 18, 26, 2, C.frost).e(29, 13, 3.5, 3.5, C.white),
  ushanka: q => q.rr(3, 2, 25, 12, '#6b4a34', 3).atop().r(20, 2, 9, 12, '#4c3126').atop(false).rr(1, 10, 29, 7, '#9a7352', 2).speck(1, 10,
    29, 7, '#b8906a', 0.3, 4).r(0, 14, 6, 14, '#6b4a34').r(25, 14, 6, 14, '#4c3126').r(1, 24, 5, 5, '#9a7352').r(25, 24, 5, 5, '#9a7352')
    .e(15.5, 9, 3, 3, C.gold).p(15, 8, C.red),
  cap: q => q.rr(4, 4, 22, 13, '#3f6fb8', 5).atop().r(19, 4, 9, 13, '#2b4f8c').atop(false).r(4, 14, 28, 4, '#2b4f8c').r(22, 14, 11, 2,
    '#6f9be0').r(10, 7, 9, 6, C.white).r(12, 8, 5, 4, C.red),
  crown: q => q.poly([3, 18, 3, 5, 9, 11, 15, 2, 21, 11, 28, 5, 28, 18], C.gold).atop().poly([3, 18, 3, 5, 6, 8, 6, 18], C.lemon).r(24, 4,
    5, 15, dark(C.gold)).atop(false).r(3, 16, 25, 3, '#94631c').e(15.5, 12, 2, 2.5, C.red).r(8, 13, 2, 2, C.mint).r(22, 13, 2, 2,
    '#5aa7f2').p(3, 4, C.white).p(15, 1, C.white).p(28, 4, C.white),
};
const HATART = Object.fromEntries(Object.entries(HATS).map(([k, f]) => [k, [34, 31, f]]));
export const hatArt = art(HATART, 'hat');
/** Row of the hat canvas that lies a few pixels below the top of the head. */
const BRIM = { santa: 19, ushanka: 17, cap: 17, crown: 18 };
export function putHat(id) {
  return (x, S, a) => {
    const im = hatArt(id), k = Math.max(0.84, Math.min(1.12, (a.head.w + 3) / 28)) * S, w = 34 * k, h = 31 * k;
    x.imageSmoothingEnabled = k !== Math.round(k);
    x.drawImage(im, a.head.x * S - w / 2 + (id === 'cap' ? 1.5 * S : 0), a.head.y * S + 7 * S - BRIM[id] * k, w, h);
  };
}

const ITEMS = {
  hand: [20, 20, q => q.rr(5, 7, 10, 9, C.red, 2).r(5, 4, 2, 5, C.red).r(8, 2, 2, 6, C.red).r(11, 3, 2, 6, C.red).r(14, 5, 2, 5, C.red)
    .r(2, 9, 4, 3, C.red).r(5, 15,
    10, 4, C.white).r(5, 18, 10, 1, C.frost).r(7, 9, 5, 2, light(C.red))],
  mandarin: [18, 18, q => q.e(9, 10, 7, 6.5, '#f29a2e').atop().e(7, 8, 3, 2.5, '#ffc266').e(13, 13, 4, 4, '#d97a1e').atop(false).r(8, 1,
    2, 3, '#5a3b2c').r(10, 2, 4, 2, C.teal)],
  cocoa: [18, 20, q => q.rr(2, 7, 12, 12, C.red, 2).r(3, 7, 10, 3, '#5a3020').r(13, 9, 3, 6, C.red).r(5, 7, 3, 2, C.white).r(9, 8, 2, 2,
    C.white).r(4, 13, 8, 2, C.white).r(5, 1, 1, 4, C.frost).r(9, 2, 1, 4, C.frost)],
  energy: [14, 22, q => q.rr(2, 3, 10, 18, '#8fdc3c', 1).r(2, 3, 10, 2, C.mist).r(2, 19, 10, 2, C.mist).poly([8, 7, 4, 13, 7, 13, 5, 18,
    10, 11, 7, 11], C.line)],
  pelmeni: [24, 16, q => q.e(12, 10, 11, 5.5, C.steel).e(12, 9, 9, 3.5, C.snow).e(7, 8, 3.4, 2.6, '#f7e6cf').e(13, 7, 3.4, 2.6, '#f7e6cf')
    .e(17, 9, 3.2, 2.4, '#f7e6cf').r(6, 7, 2, 1, C.white)],
  plaid: [22, 18, q => { q.rr(2, 3, 18, 13, C.red, 2).atop(); for (let i = 0; i < 4; i++) q.r(4 + i * 5, 3, 1, 13, C.lemon).r(2,
    5 + i * 4, 18, 1, C.navy); q.atop(false); }],
  petard: [16, 22, q => q.r(5, 7, 7, 14, C.red).r(5, 9, 7, 2, C.lemon).r(5, 16, 7, 2, C.lemon).l(8, 6, 11, 2, C.mist).e(12, 2, 1.6, 1.6,
    C.lemon)],
  frost: [18, 20, q => q.e(9, 12, 7, 7, '#6fd0f2').atop().e(7, 10, 3, 3, C.white).l(9, 6, 9, 18, C.white).l(4, 12, 14, 12, C.white)
    .atop(false).r(7, 2, 5, 4, C.steel).r(11, 1, 3, 2, C.mist)],
  heart: [16, 15, (q, gold) => q.e(5, 5, 4, 4, gold ? C.lemon : '#f0506a').e(11, 5, 4, 4, gold ? C.lemon : '#f0506a').poly([1, 6, 15, 6,
    8, 14], gold ? C.lemon : '#f0506a').r(3, 3, 2, 2, C.white)],
  halfheart: [16, 15, q => q.e(5, 5, 4, 4, '#3a4570').e(11, 5, 4, 4, '#3a4570').poly([1, 6, 15, 6, 8, 14], '#3a4570')],
  crowbar: [24, 20, q => q.l(3, 16, 18, 4, C.red, 3).l(18, 4, 21, 8, C.red, 3).l(3, 16, 5, 18, C.mist, 2)],
  key: [22, 14, (q, c = C.gold) => q.e(6, 7, 5, 5, c).e(6, 7, 2, 2, null).r(10, 6, 10, 3, c).r(15, 9, 2, 3, c).r(18, 9, 2, 3, c)],
  bag: [26, 22, q => q.rr(2, 5, 22, 16, C.gold, 2).r(2, 11, 22, 3, C.white).r(2, 5, 22, 2, light(C.gold)).l(6, 5, 13, 1, C.line, 2).l(13,
    1, 20, 5, C.line, 2)],
  gear: [30, 30, (q, c = C.gold) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; q.r(15 + Math.cos(a) * 11 - 2.5,
    15 + Math.sin(a) * 11 - 2.5, 5, 5, c); } q.e(15, 15, 10.5, 10.5, c).atop().e(18, 19, 9, 9, dark(c, 0.2)).e(13, 12, 7, 6, light(c,
    0.2)).atop(false).e(15, 15, 4, 4, null); }],
  photo: [22, 20, q => q.r(1, 1, 20, 18, C.white).r(3, 3, 16, 11, '#7f9fd0').r(5, 7, 5, 7, '#56649a').r(6, 4, 3, 3, C.skin).r(12, 9, 4, 5,
    '#5aa7f2').r(12, 6, 4, 3, '#f0cf7a')],
  token: [16, 16, q => q.e(8, 8, 7, 7, C.gold).e(8, 8, 5, 5, C.lemon).l(8, 4, 8, 8, C.line).l(8, 8, 5, 12, C.line).l(8, 8, 11, 12, C.line)],
  mmr: [18, 18, q => q.poly([9, 1, 17, 7, 14, 16, 4, 16, 1, 7], '#5aa7f2').atop().poly([9, 1, 17, 7, 9, 8, 1, 7], '#a9d8ff').poly([9, 8,
    14, 16, 17, 7], '#2f6fc0').atop(false).r(8, 6, 2, 6, C.white).r(6, 8, 6, 2, C.white)],
  page: [18, 20, q => q.r(2, 1, 14, 18, C.white).r(4, 4, 10, 1, C.steel).r(4, 7, 8, 1, C.steel).r(4, 10, 10, 1, C.steel).r(4, 13, 6, 1,
    C.steel).poly([12, 1, 16, 5, 12, 5], C.frost)],
  shield: [20, 20, q => q.poly([3, 3, 17, 3, 17, 11, 10, 18, 3, 11], '#5aa7f2').poly([5, 5, 10, 5, 10, 15, 5, 10], '#a9d8ff')],
  bolt: [16, 20, q => q.poly([9, 1, 3, 11, 7, 11, 5, 19, 13, 8, 9, 8, 12, 1], C.lemon)],
  lock: [18, 20, q => q.rr(2, 8, 14, 11, C.gold, 1).r(5, 2, 2, 7, C.mist).r(11, 2, 2, 7, C.mist).r(6, 1, 6, 2, C.mist).r(8, 12, 2, 4,
    C.line)],
  dumbbell: [28, 14, q => q.r(5, 5, 18, 4, C.mist).r(2, 1, 5, 12, C.slate).r(21, 1, 5, 12, C.slate)],
  star: [18, 18, q => q.poly([9, 1, 11, 6, 17, 7, 13, 11, 14, 17, 9, 14, 4, 17, 5, 11, 1, 7, 7, 6], C.lemon)],
  trap: [34, 16, (q, shut) => { if (shut) q.r(12, 1, 10, 13, C.steel).r(4, 12, 26, 3, C.slate); else { q.r(3, 12, 28, 3, C.slate);
    for (let i = 0; i < 6; i++) q.poly([4 + i * 5, 12, 6 + i * 5, 6, 8 + i * 5, 12], C.mist); q.r(14, 9, 6, 3, C.red); } }],
};
export const item = art(ITEMS, 'item');
export const hasItem = id => id in ITEMS;

/** The mark over a head: a quest, an answer or an alarm. */
export const bang = kind => sprite(`bang${kind}`, 14, 20, q => {
  if (kind === '?') q.r(3, 3, 8, 3, C.lemon).r(8, 5, 3, 5, C.lemon).r(5, 8, 4, 4, C.lemon).r(5, 14, 4, 3, C.lemon).r(2, 4, 3, 3, C.lemon);
  else q.poly([4, 2, 10, 2, 9, 12, 5, 12], C.lemon).r(5, 14, 4, 3, C.lemon);
  q.atop().r(8, 0, 6, 20, C.gold).atop(false).out();
});
const GIFTS = [['#c23b47', '#f7ec6a'], ['#3f7fd8', '#f7fbfa'], ['#d4b02c', '#c23b47'], ['#2f9089', '#8cf5c0']];
export const GIFT_VALUE = [1, 2, 5, 3];
export const gift = n => sprite(`gift${n}`, 18, 18, q => {
  const [a, b] = GIFTS[n];
  q.r(2, 7, 14, 10, a).atop().r(12, 7, 4, 10, dark(a)).r(2, 15, 14, 2, dark(a)).atop(false).r(1, 5, 16, 4, a).r(1, 5, 16, 1, light(a,
    0.4)).r(8, 5, 3, 12, b).e(6, 3, 3, 2, b).e(12, 3, 3, 2, b).out();
});
export const box = (rare = '#8ea3c4', open = 0) => sprite(`box${rare}${open}`, 64, 60, q => {
  const d = dark(rare, 0.35), r = C.lemon;
  q.r(6, 24, 52, 34, rare).atop().r(44, 24, 14, 34, d).r(6, 52, 52, 6, d).r(6, 24, 52, 4, d).atop(false).r(27, 24, 10, 34, r).r(34, 24, 3,
    34, C.gold);
  if (open) q.r(6, 22, 52, 4, C.line).r(8, 22, 48, 3, '#fff6cf').out();
  else q.rr(2, 13, 60, 13, light(rare, 0.12), 1).r(2, 13, 60, 2, light(rare, 0.45)).r(27, 13, 10, 13, r).e(23, 8, 8, 5, r).e(41, 8, 8, 5,
    r).e(23, 8, 4, 2, C.gold).e(41, 8, 4, 2, C.gold).e(32, 10, 4, 4, C.gold).out();
});

const PETS = {
  penguin: [24, 26, (q, f) => q.e(12, 14, 8, 10, '#2b3357').e(13, 16, 5.5, 7.5, C.white).r(9, 8, 2, 2, C.white).r(14, 8, 2, 2, C.white)
    .p(10, 9, C.line).p(15, 9, C.line).r(11, 11, 4, 2, '#f29a2e').r(6 + f, 23, 5, 2, '#f29a2e').r(14 - f, 23, 5, 2, '#f29a2e').r(3,
    12 - f, 3, 8, '#2b3357').r(19, 12 - f, 3, 8, '#2b3357').r(7, 13, 11, 3, C.red)],
  kitten: [28, 24, (q, f) => q.e(12, 16, 8, 5.5, '#f0b36a').e(19, 10, 6.5, 6, '#f0b36a').poly([13, 7, 15, 1, 18, 5], '#f0b36a').poly([20,
    5, 24, 1, 25, 7], '#f0b36a').l(4, 15, 1, 7 + f, '#d98a3f', 3).r(7 + f, 20, 3, 4, '#f7e6cf').r(15 - f, 20, 3, 4, '#f7e6cf').r(17, 9, 2,
    3, C.line).r(22, 9, 2, 3, C.line).p(20, 12, C.red).r(9, 11, 2, 4, '#d98a3f')],
  fox: [32, 26, (q, f) => q.e(13, 16, 9, 6, '#e8743a').e(22, 11, 7, 6, '#e8743a').poly([15, 7, 17, 0, 21, 6], '#e8743a').poly([23, 6, 28,
    0, 28, 8], '#e8743a').e(24, 14, 4, 3, C.white).p(28, 13, C.line).r(20, 9, 2, 3, C.line).r(25, 9, 2, 3, C.line).l(6, 16, 1, 9 - f,
    '#e8743a', 5).r(0, 6 - f, 4, 4, C.white).r(8 + f, 21, 3, 5, '#5a2c1c').r(17 - f, 21, 3, 5, '#5a2c1c')],
  ghost: [24, 28, (q, f) => q.e(12, 11, 9, 9, '#cfeeff').poly([3, 11, 21, 11, 22, 24, 17, 21 + f, 12, 26, 7, 21 + f, 2, 24], '#cfeeff')
    .r(8, 9, 2, 4, '#2b63a8').r(14, 9, 2, 4, '#2b63a8').r(10, 15, 4, 2, '#7fb8e0').r(5, 13, 2, 1, '#f7b4b0').r(17, 13, 2, 1, '#f7b4b0')],
  dragon: [36, 28, (q, f) => q.poly([12, 12, 4, 2 + f * 3, 20, 9], '#8f2f5c').e(16, 17, 9, 7, '#e0506a').e(26, 11, 7, 6, '#e0506a').r(29,
    11, 6, 4, '#e0506a').poly([22, 6, 21, 0, 25, 5], C.lemon).poly([27, 5, 29, 0, 30, 6], C.lemon).r(26, 9, 3, 3, C.lemon).p(28, 10,
    C.line).e(17, 20, 5, 3, '#ffc0a0').l(8, 18, 1, 23 - f, '#e0506a', 3).r(11, 23, 3, 4, '#a83050').r(19, 23, 3, 4, '#a83050')],
  deer: [32, 36, (q, f) => q.e(13, 22, 9, 6, '#a8703f').r(19, 10, 5, 12, '#a8703f').e(24, 11, 6, 5, '#a8703f').l(21, 6, 17, 0, '#6b4a34',
    2).l(25, 6, 28, 0, '#6b4a34', 2).r(16, 2, 4, 1, '#6b4a34').e(29, 12, 2, 2, C.red).r(24, 9, 2, 3, C.line).r(7 + f, 27, 3, 8, '#7c4e2c')
    .r(16 - f, 27, 3, 8, '#7c4e2c').r(3, 19, 3, 3, C.white).r(18, 16, 7, 3, C.teal)],
  robo: [26, 28, (q, f) => q.rr(4, 8, 18, 14, C.mist, 2).r(6, 10, 14, 8, '#0f1830').r(8, 12, 3, 3 - f, C.mint).r(15, 12, 3, 3 - f, C.mint)
    .r(12, 3, 2, 5, C.steel).e(13, 2, 2, 2, C.red).r(7, 22, 4, 4, C.steel).r(15, 22, 4, 4, C.steel).r(1, 11, 3, 6, C.steel).r(22, 11, 3,
    6, C.steel)],
  dino: [36, 36, (q, f, hue = 0) => { const c = hsl(hue, 0.75, 0.62); q.rr(17, 3, 16, 12, c, 1).r(12, 12, 13, 14, c).poly([12, 14, 1, 10,
    4, 18, 12, 25], c).r(23, 15, 5, 2, c).r(13 + f, 26, 4, 8, dark(c)).r(20 - f, 26, 4, 8, dark(c)).r(21, 6, 3, 3, C.line).p(21, 6,
    C.white).r(26, 12, 7, 1, dark(c, 0.5)).r(14, 24, 11, 2, dark(c)); }],
};
export const pet = art(PETS, 'pet');

const BOARDS = { plywood: ['#c98a52', '#8a5a3c', C.lemon], edge: ['#8fd3ea', '#4a9fc8', C.white], rocket: [C.red, '#7d2a44', C.lemon],
  aurora: [C.mint, '#8a6cf0', '#ff8ae0'] };
export const board = id => sprite(`board:${id}`, 66, 16, q => {
  const [a, b, c] = BOARDS[id];
  q.poly([1, 2, 8, 8, 58, 8, 65, 2, 62, 11, 56, 13, 10, 13, 4, 11], a).atop().r(0, 11, 66, 4, b).r(14, 8, 38, 1, c).r(20, 5, 4, 8, c)
    .r(42, 5, 4, 8, c).atop(false);
  if (id === 'rocket') q.r(0, 8, 6, 4, C.steel);
  q.out();
});
const SHOES = { valenki: ['#8f8f9c', '#6b6b78'], kicks: [C.white, C.red], springs: ['#5aa7f2', C.mist], magnets: [C.red, C.mist],
  golden: [C.gold, C.lemon] };
export const shoe = id => sprite(`shoe:${id}`, 28, 24, q => {
  const [a, b] = SHOES[id];
  q.poly([5, 2, 15, 2, 16, 11, 25, 13, 25, 18, 5, 18], a).atop().r(5, 2, 11, 3, b).r(5, 15, 21, 3, b).atop(false);
  if (id === 'springs') q.r(7, 19, 4, 1, b).r(6, 21, 6, 1, b).r(18, 19, 4, 1, b).r(17, 21, 6, 1, b);
  if (id === 'golden') q.r(4, 21, 23, 1, C.mist).r(8, 18, 2, 3, C.mist).r(21, 18, 2, 3, C.mist);
  if (id === 'magnets') q.r(19, 19, 3, 4, C.mist).r(8, 19, 3, 4, C.mist);
  q.out();
});
export const rainbow = t => hsl((t * 160) % 360, 0.85, 0.66);
export { mix };
