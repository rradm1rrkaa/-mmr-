import { rnd, dist, TAU } from '../core/util.js';
import { C } from '../art/palette.js';
import { Helper } from './companions.js';

const say = (w, h, text, c = C.lemon) => w.pop(h.x, h.y - 92, text, c, 1.4);
/** One signature move per hero. The same functions work in the story, the runner and the arena. */
export const ULTS = {
  teacher(w, h) { h.helper = new Helper(h, 15); say(w, h, 'Помощник, на выход!', C.mint); },
  zaya(w, h) {
    say(w, h, 'Морковь!', '#f2902e');
    for (let i = 0; i < 7; i++) { const a = h.aim + (i - 3) * 0.16; w.shot({ kind: 'carrot', team: h.team, owner: h, x: h.x, y: h.muzzleY,
      vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, g: 80, r: 7, dmg: 24 * h.pow, life: 1.4, pierce: 2, kick: 140 }); }
  },
  madk1d(w, h) { say(w, h, 'ТУРБО-ФЛОУ', '#ff7ad9'); h.buff('turbo', 1, 4); h.buff('fast', 1.75, 4); },
  capybara(w, h) {
    say(w, h, 'Чилл…', C.mint);
    w.chill = 7;
    for (let i = 0; i < 5; i++) w.later(i * 1.1, () => { if (!h.gone) h.heal(12); });
    w.fx.push({ kind: 'ring', x: h.x, y: h.y - 30, r: 260, t: 0, life: 1.1, c: C.mint });
  },
  vest(w, h) {
    say(w, h, 'Застегнись!', '#a9d8ff');
    h.shield = 90;
    h.buff('guard', 1, 5);
    w.later(5, () => { h.shield = Math.min(h.shield, 0); });
    blast(w, h, 120, 26, 420);
  },
  macan(w, h) { say(w, h, 'Брат.', C.lemon); h.buff('power', 3, 6); w.stop(0.18); },
  hoodie(w, h) {
    say(w, h, 'РАЗ-РАЗ!', C.mint);
    for (let k = 0; k < 3; k++) w.later(k * 0.28, () => {
      w.sfx('mic', h.x);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + k * 0.13; w.shot({ kind: 'wave', team: h.team, owner: h, x: h.x,
        y: h.y - 32, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290, r: 9, dmg: 13 * h.pow, life: 0.75, a, ghost: true, pierce: 3,
        sweep: true, kick: 120, c: ['#4fd6a8', '#5aa7f2', '#b07cf0'][k] }); }
    });
  },
  floppa(w, h) { say(w, h, 'ШЛЁП', '#f0b36a'); w.fx.push({ kind: 'paw', x: h.x, y: h.y, t: 0, life: 0.5 }); w.later(0.16, () => { blast(w,
    h, 135, 48, 380, 1.6); w.shake(0.7); w.sfx('boom', h.x); }); },
  blond(w, h) {
    say(w, h, 'Второе дыхание!', '#f0a050');
    h.slots.forEach(s => { if (s) s.ammo = Math.max(s.ammo, { snow: 30, java: 10, mandarin: 14, salute: 6, icicle: 12, sparkler: 150,
      garland: 16, mic: 9, skate: 18, blower: 130 }[s.kind]); });
    h.buff('tempo', 1.8, 6);
  },
  fur(w, h) {
    say(w, h, 'МИНУС СОРОК', '#bfe9f7');
    w.sfx('freeze', h.x);
    for (const f of w.targets(h.team)) if (dist(f.x, f.y, h.x, h.y) < 420) w.damage(f, 14 * h.pow, { ice: 4, owner: h, sharp: true });
    for (const i of w.items) if (i.gift !== undefined && dist(i.x, i.y, h.x, h.y) < 460) i.pull = h;
    w.fx.push({ kind: 'ring', x: h.x, y: h.y - 30, r: 420, t: 0, life: 0.8, c: '#bfe9f7' });
  },
  punk(w, h) {
    say(w, h, 'ПЯТЬ! РАКЕТ!', C.red);
    for (let i = 0; i < 5; i++) w.later(i * 0.12, () => { const a = h.aim + rnd(-0.12, 0.12); w.shot({ kind: 'salute', team: h.team,
      owner: h, x: h.x + Math.cos(a) * 16, y: h.muzzleY, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, g: 30, r: 6, dmg: 40 * h.pow,
      blast: 56, life: 2, kick: 200, breaks: true }); w.sfx('rocket', h.x); w.shake(0.2); });
  },
  chroma(w, h) { say(w, h, 'РАДУГА!', '#ff7ad9'); h.buff('rainbow', 1, 8); h.buff('power', 1.6, 8); h.buff('fast', 1.3, 8); h.heal(30); },
};
function blast(w, h, r, dmg, kick, stun = 0) {
  for (const f of w.targets(h.team)) if (dist(f.x, f.y - f.h / 2, h.x, h.y - 30) < r + f.w / 2) w.damage(f, dmg * h.pow, { x: h.x, y: h.y,
    kick, stun, owner: h, sharp: true });
  for (const s of w.shots) if (s.team === 'foe' && dist(s.x, s.y, h.x, h.y - 30) < r) s.life = 0;
  w.fx.push({ kind: 'ring', x: h.x, y: h.y - 30, r, t: 0, life: 0.4, c: C.white });
}
