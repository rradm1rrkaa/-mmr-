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
const HERO_COST = { common: 540, rare: 960, super: 1680, epic: 3000, myth: 5100, legend: 9000, chroma: 18000 };
/** A repeat turns into gifts: roughly a third of what the thing costs in the stall. */
export const REPEAT = { common: 90, rare: 150, super: 260, epic: 520, myth: 950, legend: 1800, chroma: 3900 };
export const CRATES = {
  box: { name: 'Ящик', cost: 330, coin: 'gifts', about: 'Любая вещь: герой, шапка, питомец, доска или обувь.' },
  heroBox: { name: 'Ящик героев', cost: 900, coin: 'gifts', about: 'Всегда герой.' },
  rankBox: { name: 'Ранговый ящик', cost: 400, coin: 'mmr', about: 'Любая вещь за MMR. Рейтинг уменьшится: такова цена.' },
};
export const PITY = 20;

const things = [];
for (const [kind, k] of Object.entries(KINDS)) for (const [id, t] of Object.entries(k.table)) if (id !== 'teacher') things.push({ kind,
  id, name: t.name, rare: t.rare, about: t.about });
export const pool = (rare, heroOnly) => things.filter(t => t.rare === rare && (!heroOnly || t.kind === 'hero'));
export const owned = (kind, id) => (id === 'teacher' && kind === 'hero') || !!save[KINDS[kind].own][id];
export function costOf(kind, id) {
  if (kind === 'hero') return HERO_COST[HEROES[id].rare];
  return kind === 'use' ? USABLES[id].cost : KINDS[kind].table[id].cost;
}

/** One roll of the table shown to the player. Nothing else changes the odds except the promise "epic or better by the 20th box". */
export function rollRarity(random = Math.random, from = 0) {
  const list = RARITY_ORDER.slice(from), all = list.reduce((n, r) => n + RARITY[r].chance, 0);
  let x = random() * all;
  for (const r of list) { x -= RARITY[r].chance; if (x < 0) return r; }
  return list.at(-1);
}
export function draw(state, heroOnly = false, random = Math.random) {
  state.pity++;
  const epic = RARITY_ORDER.indexOf('epic'), rare = rollRarity(random, state.pity >= PITY ? epic : 0);
  if (RARITY_ORDER.indexOf(rare) >= epic) state.pity = 0;
  const list = pool(rare, heroOnly);
  return list[Math.floor(random() * list.length)];
}
export function grant(kind, id) {
  const rare = KINDS[kind].table[id].rare;
  if (owned(kind, id)) { save.gifts += REPEAT[rare]; commit(); return { repeat: REPEAT[rare] }; }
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
  const list = things.filter(t => t.rare !== 'chroma');
  return { ...list[Math.floor(hash(day, 77) * list.length)], off: 0.3 };
}
export function price(kind, id) {
  const full = costOf(kind, id), d = deal();
  return d.kind === kind && d.id === id ? Math.round(full * (1 - d.off)) : full;
}
export function buy(kind, id) {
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
  free: [g(90), u('mandarin'), b(), t(1), g(120), { pet: 'penguin' }, u('cocoa'), b(), g(150), { hero: 'zaya' }, t(2), u('petard', 3), b(),
    g(180), { board: 'plywood' }, u('energy'), b(), t(2), g(240), { hat: 'cap' },
    u('pelmeni'), b(), g(270), t(3), { shoe: 'kicks' }, b(), u('plaid', 3), g(360), { heroBox: 1 }, { hero: 'blond' }],
  prem: [{ hat: 'ushanka' }, g(180), t(2), b(), { hero: 'vest' }, g(210), u('frost', 3), b(2), { pet: 'fox' }, g(240), { shoe: 'magnets' },
    b(), t(3), g(270), { hero: 'hoodie' }, b(2), g(300), { board: 'edge' }, u('cocoa', 4), { pet: 'dragon' },
    g(360), b(2), { shoe: 'springs' }, g(420), { heroBox: 1 }, { hat: 'crown' }, b(2), g(480), { board: 'rocket' }, { hero: 'punk' }],
};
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
