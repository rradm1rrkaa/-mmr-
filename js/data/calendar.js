import { hash } from '../core/util.js';

/** Snow days: three days of every calendar week, the same for everyone, computed from the date alone (UTC). */
export const DAY = 86400000;
export const dayNumber = (ms = Date.now()) => Math.floor(ms / DAY);
/** 1 January 1970 was a Thursday, so weeks here start on Monday. */
export const weekOf = day => Math.floor((day + 3) / 7);
export function snowDaysOf(week) {
  const rest = [0, 1, 2, 3, 4, 5, 6], out = [];
  for (let i = 0; i < 3; i++) out.push(rest.splice(Math.floor(hash(week, i, 31) * rest.length), 1)[0]);
  return out.sort();
}
export const isSnowDay = (day = clock.today()) => snowDaysOf(weekOf(day)).includes((day + 3) % 7);
export const clock = { fake: null, today() { return this.fake ?? dayNumber(); } };
