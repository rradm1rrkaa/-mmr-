import { save, commit } from '../core/save.js';
import { HEROES } from '../data/heroes.js';
import { HATS, PETS, BOARDS, SHOES, USABLES } from '../data/stuff.js';
import { RARITY, RARITY_ORDER } from '../art/palette.js';
import { dayNumber, isSnowDay } from '../data/calendar.js';
import { hash } from '../core/util.js';

/** Everything that can be owned: kind -> [table, field of the save, field of what is worn]. */
export const KINDS = {
  hero: { name: 'Герои', table: HEROES, own: 'heroes', on: 'hero' }, hat: { name: 'Шапки', table: HATS, own: 'hats', on: 'hat' },
  pet: { name: 'Питомцы', table: PETS, own: 'pets', on: 'pet' }, board: { name: 'Доски', table: BOARDS, own: 'boards', on: 'board' },
  shoe: { name: 'Обувь', table: SHOES, own: 'shoes', on: 'shoe' },
};
const HERO_COST = { common: 270, rare: 480, super: 840, epic: 1500, myth: 2550, legend: 4500, chroma: 9000 };
/** A repeat gives back forty percent of the price: `repeatOf` is the only place that knows it. */
export const REPEAT = 0.4;
export const CRATES = {
  box: { name: 'Ящик', cost: 330, coin: 'gifts', about: 'Герой, шапка, питомец, доска или обувь.' },
  heroBox: { name: 'Ящик героев', cost: 1200, coin: 'gifts', about: 'Всегда герой.' },
  rankBox: { name: 'Ранговый ящик', cost: 400, coin: 'mmr', about: 'Любая вещь за MMR. Рейтинг уменьшится: такова цена.' },
};
export const PITY = 20;

const things = [];
for (const [kind, k] of Object.entries(KINDS)) for (const [id, t] of Object.entries(k.table)) if (id !== 'teacher') things.push({ kind,
  id, name: t.name, rare: t.rare, about: t.about });
/** What the battle pass gives is not sold and does not drop: `kind:id` -> { lane, n }. Filled below, next to the pass itself. */
const EXCLUSIVE = {};
export const passThing = (kind, id) => EXCLUSIVE[`${kind}:${id}`] || null;
export const pool = (rare, heroOnly) => things.filter(t => t.rare === rare && (!heroOnly || t.kind === 'hero') && !passThing(t.kind, t.id));
/**
 * Some rarities have nothing outside the pass. Their share goes to the nearest simpler one, and when there is none, to all the others.
 * This table is what the player sees and what is rolled.
 */
export function odds(heroOnly = false, from = 0) {
  const share = {};
  let last = null;
  for (const r of RARITY_ORDER.slice(from)) {
    if (pool(r, heroOnly).length) { last = r; share[r] = RARITY[r].chance; } else if (last) share[last] += RARITY[r].chance;
  }
  const all = Object.values(share).reduce((n, c) => n + c, 0);
  return Object.entries(share).map(([r, c]) => [r, c / all * 100]);
}
export const owned = (kind, id) => (id === 'teacher' && kind === 'hero') || !!save[KINDS[kind].own][id];
export function costOf(kind, id) {
  if (kind === 'hero') return HERO_COST[HEROES[id].rare];
  return kind === 'use' ? USABLES[id].cost : KINDS[kind].table[id].cost;
}

/** One roll of the table shown to the player. Nothing else changes the odds except the promise "epic or better by the 20th box". */
export function rollRarity(random = Math.random, from = 0, heroOnly = false) {
  const list = odds(heroOnly, from);
  let x = random() * 100;
  for (const [r, chance] of list) { x -= chance; if (x < 0) return r; }
  return list.at(-1)[0];
}
export function draw(state, heroOnly = false, random = Math.random) {
  state.pity++;
  const epic = RARITY_ORDER.indexOf('epic'), rare = rollRarity(random, state.pity >= PITY ? epic : 0, heroOnly);
  if (RARITY_ORDER.indexOf(rare) >= epic) state.pity = 0;
  const list = pool(rare, heroOnly);
  return list[Math.floor(random() * list.length)];
}
export const repeatOf = (kind, id) => Math.round(costOf(kind, id) * REPEAT);
export function grant(kind, id) {
  if (owned(kind, id)) { const back = repeatOf(kind, id); save.gifts += back; commit(); return { repeat: back }; }
  save[KINDS[kind].own][id] = 1;
  commit();
  return { repeat: 0 };
}
/** Opens a crate the player owns or pays for. Returns null when there is nothing to pay with. */
export function openCrate(type) {
  const c = CRATES[type];
  if (save[type] > 0) save[type]--;
  else if (save[c.coin] >= c.cost) save[c.coin] -= c.cost;
  else return null;
  save.opened++;
  const t = draw(save, type === 'heroBox');
  return { ...t, ...grant(t.kind, t.id) };
}
/** One thing a day costs thirty percent less: the same for everybody, computed from the date. */
export function deal(day = dayNumber()) {
  const list = things.filter(t => t.rare !== 'chroma' && !passThing(t.kind, t.id));
  return { ...list[Math.floor(hash(day, 77) * list.length)], off: 0.3 };
}
export function price(kind, id) {
  const full = costOf(kind, id), d = deal();
  return d.kind === kind && d.id === id ? Math.round(full * (1 - d.off)) : full;
}
export function buy(kind, id) {
  if (passThing(kind, id)) return false;
  const p = price(kind, id);
  if (save.gifts < p || (kind !== 'use' && owned(kind, id))) return false;
  save.gifts -= p;
  if (kind === 'use') save.bag[id] = (save.bag[id] || 0) + 1; else save[KINDS[kind].own][id] = 1;
  commit();
  return true;
}
export function wear(kind, id) {
  const f = KINDS[kind].on;
  save[f] = kind !== 'hero' && save[f] === id ? '' : id;
  commit();
}

// ---- battle pass ---------------------------------------------------------------------------------
export const SEASON = 'Сезон 1: Вечная зима', LEVELS = 30, STEP = 520, PREMIUM = 2300;
const g = n => ({ gifts: n }), b = (n = 1) => ({ box: n }), t = n => ({ tokens: n }), u = (id, n = 2) => ({ use: id, n });
export const PASS = {
  free: [g(90), u('mandarin'), b(), t(1), g(120), { pet: 'penguin' }, u('cocoa'), b(), g(150), { heroBox: 1 }, t(2), u('petard', 3), b(),
    g(180), { board: 'plywood' }, u('energy'), b(), t(2), g(240), { hat: 'cap' },
    u('pelmeni'), b(), g(270), t(3), { shoe: 'kicks' }, b(), u('plaid', 3), g(360), { heroBox: 1 }, { hero: 'blond' }],
  prem: [{ hat: 'ushanka' }, g(180), t(2), b(), { hero: 'vest' }, g(210), u('frost', 3), b(2), { pet: 'fox' }, g(240), { shoe: 'magnets' },
    b(), t(3), g(270), { hero: 'hoodie' }, b(2), g(300), { board: 'edge' }, u('cocoa', 4), { pet: 'dragon' },
    g(360), b(2), { shoe: 'springs' }, g(420), { heroBox: 1 }, { hat: 'crown' }, b(2), g(480), { board: 'rocket' }, { hero: 'punk' }],
};
for (const lane of ['free', 'prem']) PASS[lane].forEach((r, i) => { for (const k of Object.keys(KINDS)) if (r[k]) EXCLUSIVE[
  `${k}:${r[k]}`] = { lane, n: i + 1 }; });
/** The second lane is for those who really play: it can be opened only after two hours in the game. */
export const PLAYED = 7200;
export const playedEnough = () => save.played >= PLAYED;
export function subscribe() {
  if (save.premium || !playedEnough() || save.gifts < PREMIUM) return false;
  save.gifts -= PREMIUM;
  save.premium = true;
  commit();
  return true;
}
export const passLevel = () => Math.min(LEVELS, Math.floor(save.earned / STEP));
export const canClaim = (lane, n) => n <= passLevel() && !save.claimed[lane][n] && (lane === 'free' || save.premium);
export function claim(lane, n) {
  if (!canClaim(lane, n)) return null;
  save.claimed[lane][n] = 1;
  const r = PASS[lane][n - 1], out = { reward: r, repeat: 0 };
  if (r.gifts) save.gifts += r.gifts;
  if (r.box) save.box += r.box;
  if (r.heroBox) save.heroBox += r.heroBox;
  if (r.tokens) save.tokens += r.tokens;
  if (r.use) save.bag[r.use] = (save.bag[r.use] || 0) + r.n;
  for (const k of Object.keys(KINDS)) if (r[k]) out.repeat = grant(k, r[k]).repeat;
  commit();
  return out;
}
export const waiting = () => { let n = 0; for (let i = 1; i <= passLevel(); i++) for (const l of ['free', 'prem']) if (canClaim(l,
  i)) n++; return n; };
/** Snow day bonus: once a day a free box and a token for coming in. */
export const snowWaits = () => isSnowDay() && save.seenSnow !== String(dayNumber());
export function snowGift() {
  if (!snowWaits()) return false;
  save.seenSnow = String(dayNumber());
  save.box++;
  save.tokens += 2;
  commit();
  return true;
}
