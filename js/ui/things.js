import { el, pic } from './dom.js';
import { figureCanvas, item, gift, box } from './pics.js';
import { makeCanvas } from '../art/paint.js';
import { RARITY } from '../art/palette.js';
import { hatArt, pet, board, shoe, putHat, rainbow } from '../art/gear.js';
import { HEROES } from '../data/heroes.js';
import { USABLES } from '../data/stuff.js';
import { KINDS } from '../game/loot.js';
import { sheet } from '../art/sheets.js';
import { save } from '../core/save.js';
import { app } from '../core/app.js';
import { fmt } from '../core/util.js';
import { sprite } from '../art/paint.js';
import { C } from '../art/palette.js';

/** Picture of any thing: a hero stands in full height, the rest is drawn from the gear sheet. */
export function thingPic(kind, id) {
  if (kind === 'hero') return figureCanvas(id, false, 'idle', 2);
  if (kind === 'use') return pic(item(id));
  return pic({ hat: hatArt, pet: i => pet(i, 0), board, shoe }[kind](id));
}
/** The badge differs in shape as well as in colour, so rarity is readable without colour vision. */
export const badge = rare => sprite(`rare:${rare}`, 22, 22, q => {
  const c = RARITY[rare].color, d = RARITY[rare].dark;
  ({ common: () => q.e(11, 11, 7, 7, c), rare: () => q.poly([11, 2, 20, 11, 11, 20, 2, 11], c), super: () => q.poly([3, 3, 19, 3, 19, 12,
    11, 20, 3, 12], c), epic: () => q.poly([6, 2, 16, 2, 21, 11, 16, 20, 6, 20, 1, 11], c),
    myth: () => q.poly([11, 1, 17, 9, 19, 14, 14, 21, 7, 21, 3, 14, 6, 9, 8, 12], c), legend: () => q.poly([11, 1, 13, 8, 21, 8, 15, 13,
      17, 21, 11, 16, 5, 21, 7, 13, 1, 8, 9, 8], c),
    chroma: () => q.poly([2, 19, 2, 6, 7, 11, 11, 2, 15, 11, 20, 6, 20, 19], c) })[rare]();
  q.atop().r(0, 14, 22, 8, d).atop(false).p(8, 7, C.white).out();
});
export function rareTag(rare) { return el('span.rare', { style: { color: RARITY[rare].color } }, pic(badge(rare)), RARITY[rare].name); }
export const coin = (n, kind = 'gifts') => el('span.coins',
  pic(kind === 'mmr' ? item('mmr') : kind === 'tokens' ? item('token') : gift(0)), fmt(n));

export function card(kind, id, { onclick, foot, on = false, dim = false, sale = false } = {}) {
  const t = kind === 'use' ? { ...USABLES[id], rare: 'common' } : KINDS[kind].table[id];
  return el(`button.card${on ? '.on' : ''}${dim ? '.dim2' : ''}`, { type: 'button', onclick, style: {
    '--rc': kind === 'use' ? '#6473a3' : RARITY[t.rare].color } },
    sale ? el('i.sale', '−30%') : null, el('div.shot', thingPic(kind, id)), el('b', t.name), foot || null);
}

/** A living mannequin: the hero runs with everything that is being tried on. */
export function mannequin(size = 300) {
  const S = 3, cv = makeCanvas(116 * S, 118 * S), cx = cv.getContext('2d'), look = {};
  cv.className = 'mannequin';
  cv.style.width = `${size}px`;
  let t = 0;
  const paint = dt => {
    if (!cv.isConnected && t > 0.2) { app.before.splice(app.before.indexOf(paint), 1); return; }
    t += dt;
    const h = HEROES[look.hero], ny = look.ny && h.png, s = sheet(ny ? `${look.hero}_ny` : look.hero), run = t % 7 > 2.4,
      f = run ? `run_${Math.floor(t * 8) % 4 + 1}` : t % 7 > 2.1 ? 'crouch' : t % 7 > 1.5 ? 'jump' : 'idle';
    const src = s.sets ? s.sets[Math.floor(t * 4) % Math.max(1, s.on.length)] : s, im = src?.art[f] || src?.art.idle, x0 = 62 * S,
      y0 = 106 * S;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.fillStyle = 'rgba(12,14,30,.35)';
    cx.fillRect(x0 - 17 * S, y0 - S, 34 * S, 3 * S);
    if (!im) return;
    const k = src.unit, up = f === 'jump' ? 10 : 0;
    cx.save();
    cx.translate(x0, y0 - (look.board ? 8 * S : 0) - up * S);
    if (look.board) { cx.imageSmoothingEnabled = false; cx.drawImage(board(look.board), -33 * S, -1 * S, 66 * S, 16 * S); }
    cx.imageSmoothingEnabled = k > S;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(im, -32 * S, -src.base * S, 64 * S, src.h * S);
    cx.imageSmoothingEnabled = false;
    if (look.hat && !ny) putHat(look.hat)(cx, S, { head: src.head(src.art[f] ? f : 'idle') });
    if (look.shoe) cx.drawImage(shoe(look.shoe), 22 * S, -22 * S, 28 * S, 24 * S);
    cx.restore();
    if (look.pet) { const p = look.pet === 'dino' ? pet('dino', Math.floor(t * 6) % 2, Math.floor(t * 5) % 12 * 30) : pet(look.pet,
      Math.floor(t * 6) % 2), fly = ['ghost', 'dragon', 'robo'].includes(look.pet); cx.drawImage(p, 2 * S,
      y0 - p.height * S - (fly ? 44 * S + Math.sin(t * 3) * 5 * S : 0), p.width * S, p.height * S); }
    if (look.hero === 'chroma') { cx.globalAlpha = 0.18; cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = rainbow(t);
      cx.fillRect(0, 0, cv.width, cv.height); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
  };
  cv.dress = o => {
    Object.assign(look, { hero: save.hero, ny: save.ny, hat: save.hat, pet: save.pet, board: '', shoe: '' }, o);
    const s = sheet(look.ny && HEROES[look.hero].png ? `${look.hero}_ny` : look.hero);
    s.load().then(() => paint(0.001), () => {});
    paint(0.001);
  };
  app.before.push(paint);
  return cv;
}
export { box, gift, item };
