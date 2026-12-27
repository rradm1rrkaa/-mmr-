/** Several versions of the game live on one domain: every key starts with the repository name from `git remote`. */
export const NS = '-mmr-';
const KEY = `${NS}:save`, SPARE = `${NS}:save-spare`;

export const fresh = () => ({
  v: 1, born: Date.now(), hero: 'teacher', ny: false,
  heroes: { teacher: 1 }, hats: {}, hat: '', pets: {}, pet: '', boards: {}, board: '', shoes: {}, shoe: '',
  gifts: 240, mmr: 0, earned: 0, premium: false, claimed: { free: {}, prem: {} },
  tokens: 3, box: 2, heroBox: 1, rankBox: 0, pity: 0, opened: 0, bag: { mandarin: 1 },
  gym: { day: '', left: 3, power: 0, speed: 0, best: 0, run: 0, kg: 0, kmh: 0, spot: false }, seenSnow: '',
  runner: { best: 0, runs: 0 }, claw: { tries: 0, wins: 0 }, net: { nick: '', wins: 0, best: 0 },
  stats: { kills: 0, deaths: 0, gifts: 0, bosses: 0, jumps: 0, talks: 0, time: 0, secrets: 0 },
  eggs: {}, endings: {}, story: null,
  settings: {
    music: 0.6, sfx: 0.8, mute: false, shake: 1, flash: true, big: false, level: 'normal', keys: {}, autoAim: false, buttons: 1,
  },
});

export let save = fresh();

/** Take from the stored data only what has the expected shape: an old or damaged save must not break the game. */
function adopt(base, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return base;
  for (const k of Object.keys(data)) {
    if (k === '__proto__' || k === 'constructor') continue;
    const b = base[k], d = data[k];
    if (b === undefined || b === null) base[k] = d;
    else if (typeof b === 'number') { if (Number.isFinite(d)) base[k] = d; }
    else if (typeof b === 'object') { if (d && typeof d === 'object') base[k] = adopt(b, d); }
    else if (typeof d === typeof b) base[k] = d;
  }
  return base;
}

const read = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};

export function load() {
  const data = read(KEY) || read(SPARE);
  save = adopt(fresh(), data);
  return !!data;
}

let timer = 0, blocked = false;
export function flush() {
  clearTimeout(timer);
  timer = 0;
  if (blocked) return;
  try {
    const old = localStorage.getItem(KEY);
    if (old) localStorage.setItem(SPARE, old);
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch { blocked = true; }
}
export function commit() { if (!timer) timer = setTimeout(flush, 400); }
export const storageBroken = () => blocked;

export function wipe() {
  const { settings } = save;
  save = fresh();
  save.settings = settings;
  flush();
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
