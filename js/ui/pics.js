import { makeCanvas, Px, sprite } from '../art/paint.js';
import { C, light, mix } from '../art/palette.js';
import { sheet } from '../art/sheets.js';
import { image } from '../core/assets.js';
import { HEROES } from '../data/heroes.js';
import { arm, item, gift, box } from '../art/gear.js';
import { hash } from '../core/util.js';
import { gennady } from '../art/gennady.js';
import { bossArt, dinoArt } from '../art/bossart.js';

/** Which part of a big drawing is the face. */
const HEADS = { gennady: () => [gennady(0), 3, 0, 44], stuffy: () => [bossArt('stuffy', 'talk'), 26, 2, 64],
  troll: () => [bossArt('troll', ''), 28, 6, 74],
  rex: () => [dinoArt('b'), 30, 0, 54] };

/** The logo is the game's own font, thickened, shaded and covered with snow. */
export function logo() {
  return sprite('logo', 250, 62, q => {
    const cv = makeCanvas(250, 62), cx = cv.getContext('2d', { willReadFrequently: true });
    cx.font = '60px mmr';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) cx.fillText('mmr.exe', 14 + i, 50 + j);
    const d = cx.getImageData(0, 0, 250, 62).data;
    for (let y = 0; y < 62; y++) for (let x = 0; x < 250; x++) if (d[(y * 250 + x) * 4 + 3] > 120) q.p(x, y, mix(C.glow, C.teal,
      Math.max(0, (y - 20) / 40)));
    const src = q.d.slice();
    q.bevel(3, 0.4, 0.35);
    for (let x = 0; x < 250; x++) for (let y = 1; y < 62; y++) if (src[y * 250 + x] && !src[(y - 1) * 250 + x]) {
      const n = 1 + Math.round(hash(x >> 2, y) * 2); for (let k = -2; k < n; k++) q.p(x, y + k, k < n - 1 ? C.white : C.frost); }
    q.out(C.line);
    const low = new Px(250, 62);
    low.blit(q, 0, 0);
    for (let y = 61; y > 1; y--) for (let x = 0; x < 250; x++) if (!q.d[y * 250 + x] && q.d[(y - 2) * 250 + x]) low.p(x, y, C.line);
    q.d.set(low.d);
  });
}

/** Head of a character for dialogues, HUD and cards. */
export function face(id, ny = false, size = 124) {
  const cv = makeCanvas(size, size), cx = cv.getContext('2d'), h = HEROES[id];
  const put = im => {
    cx.clearRect(0, 0, size, size);
    if (h?.png) { cx.imageSmoothingQuality = 'high'; const y = ny ? 96 : id === 'punk' || id === 'chroma' ? 92 : h.cd ? 26 : 58,
      s = ny ? 370 : 322;
      cx.drawImage(im, 256 - s / 2, y, s, s, 0, 0, size, size); } else { cx.imageSmoothingEnabled = false; cx.drawImage(im, 8, 14, 48, 48,
      0, 0, size, size); }
  };
  if (HEADS[id]) {
    const [im, x, y, s] = HEADS[id]();
    cx.imageSmoothingEnabled = false;
    cx.drawImage(im, x, y, s, s, 0, 0, size, size);
  } else if (h?.png) {
    const dir = id === 'chroma' ? 'punk' : id;
    image(`sprites/heroes/${dir}${ny ? '_ny' : ''}/idle.png`).then(put, () => {});
  } else put(sheet(id).art.idle);
  return cv;
}
/** Full figure standing still or running: used by the shop, the locker and the crates. */
export function figureCanvas(id, ny, frame = 'idle', k = 3) {
  const cv = makeCanvas(64 * k, 96 * k), cx = cv.getContext('2d'), s = sheet(HEROES[id]?.png && ny ? `${id}_ny` : id);
  cv.paint = (f = frame, dy = 0) => {
    cx.clearRect(0, 0, cv.width, cv.height);
    const src = s.sets ? s.sets[Math.floor(performance.now() / 260) % Math.max(1, s.on.length)] : s, im = src?.art[f] || src?.art.idle;
    if (!im) return false;
    const h = src.h * k;
    cx.imageSmoothingEnabled = src.unit > k;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(im, 0, 95 * k - src.base * k + dy, 64 * k, h);
    return true;
  };
  s.load?.(['idle']).then(() => cv.paint(), () => {});
  cv.paint();
  return cv;
}

const board = (w, h, draw) => sprite(`icon:${draw.name}`, w, h, draw);
export const icons = {
  story: () => board(40, 40, function story(q) { q.e(20, 20, 17, 17, C.gold).e(20, 20, 14, 14, '#f6efcf').l(20, 20, 19, 12, C.line, 3)
    .l(20, 20, 9.5, 16.5, C.line, 2).e(20, 20, 2.5, 2.5, C.red); for (let i = 0; i < 12; i++) q.p(20 + Math.cos(i / 6 * Math.PI) * 11.5,
    20 + Math.sin(i / 6 * Math.PI) * 11.5, C.line); q.out(); }),
  net: () => board(44, 40, function net(q) { q.e(13, 12, 7, 7, '#ff9a9a').rr(4, 20, 18, 16, C.red, 3).e(31, 12, 7, 7, '#a9c8ff').rr(22,
    20, 18, 16, '#3f7fd8', 3).e(22, 8, 4, 4, C.white).out(); }),
  claw: () => board(40, 40, function claw(q) { q.r(18, 0, 4, 12, C.mist).rr(12, 11, 16, 6, C.steel, 1).l(13, 17, 6, 26, C.mist, 4).l(6,
    26, 12, 34, C.mist, 4).l(27, 17, 34, 26, C.mist, 4).l(34, 26, 28, 34, C.mist, 4).r(14, 24, 12, 11, C.red).r(19, 24, 2, 11, C.lemon)
    .r(13, 22, 14, 3, light(C.red)).out(); }),
  run: () => board(44, 40, function run(q) { q.poly([26, 34, 33, 14, 40, 34], C.teal).poly([28, 24, 33, 10, 38, 24], C.mint).r(2, 34, 41,
    4, C.white).e(12, 9, 6, 6, C.skin).rr(7, 15, 11, 10, C.red, 2).l(9, 25, 4, 32, C.navy, 4).l(15, 25, 21, 30, C.navy, 4).r(0, 14, 5, 1,
    C.white).r(0, 19, 4, 1, C.white).out(); }),
};
export const giftPic = (n = 0) => gift(n);
export { arm, item, box, gift };
