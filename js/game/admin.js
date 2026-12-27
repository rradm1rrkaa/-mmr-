import { save, fresh, commit } from '../core/save.js';
import { KINDS, LEVELS, STEP } from './loot.js';
import { USABLES } from '../data/stuff.js';
import { EGGS } from './eggs.js';
import { openState } from '../story/state.js';
import { FEATS } from './book.js';
import { HERO_IDS } from '../data/heroes.js';

/** The account of the presenter: everything is finished and paid for, so every screen can be shown at once. */
export const RICH = 999999999;
export function adminSave() {
  const s = fresh();
  Object.assign(s, { gifts: RICH, mmr: RICH, earned: LEVELS * STEP, premium: true, tokens: 999, box: 99, heroBox: 99, rankBox: 99,
    played: 7200, god: false, endings: { january: 1, loop: 1, remember: 1 }, bag: Object.fromEntries(Object.keys(USABLES).map(k => [k,
      99])),
    eggs: Object.fromEntries(Object.keys(EGGS).map(k => [k, 1])), runner: { best: 4150, runs: 31 }, claw: { tries: 31, wins: 12 },
    story: openState() });
  for (const k of Object.values(KINDS)) for (const id of Object.keys(k.table)) s[k.own][id] = 1;
  s.book = { bosses: { archive: 1, lair: 1, server: 1, roof: 1 }, memories: { ...s.story.memory }, places: {},
    feats: Object.fromEntries(FEATS.map(f => [f.id, 1])), unread: 0 };
  s.net.best = 8;
  Object.assign(s.stats, { kills: 412, bosses: 4, gifts: 2348, jumps: 3112, talks: 100, time: 7200, secrets: 5 });
  return s;
}
/** Heroes that come with an update belong to the presenter at once. What was put away by hand stays away. */
export function newcomers() {
  for (const id of HERO_IDS) if (!save.roster[id]) save.heroes[id] = save.roster[id] = 1;
  commit();
}
/** The purse is full again, whatever has been bought during the show. */
export function topUp() {
  Object.assign(save, { gifts: RICH, mmr: RICH, tokens: 999, box: 99, heroBox: 99, rankBox: 99 });
  for (const k of Object.keys(USABLES)) save.bag[k] = 99;
  commit();
}
/** A walk of the presenter: another story is put on for a while, the own one waits in the save and comes back on the title. */
export function startTour(story) {
  save.tour ||= { story: save.story, fork: save.fork || null };
  save.story = Object.assign(story, { tour: true });
  commit();
}
export function endTour() {
  if (!save.tour) return;
  save.story = save.tour.story;
  save.fork = save.tour.fork;
  save.tour = null;
  commit();
}
export function ownAll() { for (const k of Object.values(KINDS)) for (const id of Object.keys(k.table)) save[k.own][id] = 1; commit(); }
/** Back to one hero and no things: purchases, crates and repeats can be shown from the start. */
export function ownNothing() {
  for (const [kind, k] of Object.entries(KINDS)) { save[k.own] = kind === 'hero' ? { teacher: 1 } : {};
    save[k.on] = kind === 'hero' ? 'teacher' : ''; }
  save.claimed = { free: {}, prem: {} };
  save.pity = 0;
  commit();
}
