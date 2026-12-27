import { save, commit } from '../core/save.js';
import { statsOf } from './stats.js';
import { isSnowDay } from '../data/calendar.js';

export const RANKS = [
  { name: 'Снежок', from: 0 }, { name: 'Саночник', from: 400 }, { name: 'Лыжник', from: 1200 }, { name: 'Метель', from: 2800 },
  { name: 'Вьюга', from: 5500 }, { name: 'Ледник', from: 9000 }, { name: 'Абсолютный ноль', from: 14000 },
];
export const rankOf = n => RANKS.filter(r => n >= r.from).at(-1);
export const watchers = [];

/** A snow battle pays for minutes, hits and the victory: a long match of equals must not be worth less than a quick one. */
export const battlePay = (minutes, kills, won) => Math.round(40 * Math.min(8, minutes) + kills * 5 + (won ? 114 : 0));
/** MMR is a rating and a currency at once. Everything earned also moves the battle pass, even if the rating drops later. */
export function earn(n, why = '') {
  const k = statsOf(save.hero).mmr * (isSnowDay() ? 5 : 1), got = Math.max(1, Math.round(n * k)), before = rankOf(save.mmr);
  save.mmr += got;
  save.earned += got;
  commit();
  const after = rankOf(save.mmr);
  for (const f of watchers) f({ got, why, rank: after !== before && after.from > before.from ? after : null });
  return got;
}
export function lose(n) { const d = Math.min(save.mmr, n); save.mmr -= d; commit(); return d; }
export function addGifts(n) { save.gifts += n; save.stats.gifts += n; commit(); }
export function pay(n) { if (save.gifts < n) return false; save.gifts -= n; commit(); return true; }
