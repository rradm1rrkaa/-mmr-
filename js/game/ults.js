import { rnd, dist } from '../core/util.js';
import { C } from '../art/palette.js';
import { Helper } from './companions.js';

const say = (w, h, text, c = C.lemon) => w.pop(h.x, h.y - 92, text, c, 1.4);
/** One signature move per hero. The same functions work in the story, the runner and the arena. */
export const ULTS = {
  teacher(w, h) { h.helper = new Helper(h, 15); say(w, h, 'Помощник, на выход!', C.mint); },
  hoodie(w, h) { say(w, h, 'ТУРБО-ФЛОУ', '#ff7ad9'); h.buff('turbo', 1, 4); h.buff('fast', 1.75, 4); },
  vest(w, h) { say(w, h, 'Брат.', C.lemon); h.buff('power', 3, 6); w.stop(0.18); },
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
  naruto(w, h) {
    w.later(h.info.cast, () => { if (!h.gone) throwIt(w, h, { kind: 'rasengan', r: 15, dmg: 46 * h.pow, life: 1.5, fling: true, sharp: true,
      sweep: true, pierce: 3 }, 620); });
    say(w, h, 'РАСЕНГАН!', '#8fe8ff');
  },
  kaneki(w, h) { awake(w, h, 'ПРОБУЖДЕНИЕ', '#ff3b4a'); },
  arima(w, h) { awake(w, h, 'WAKATA', '#7fc4ff'); },
  /** The boss is on the knees for three seconds and cannot move for five. */
  akashi(w, h) {
    say(w, h, 'АБСОЛЮТ', '#ffb03a');
    w.later(h.info.cast, () => {
      w.flash(0.3); w.shake(0.6);
      w.fx.push({ kind: 'ring', x: h.x, y: h.y - 30, r: 520, t: 0, life: 0.6, c: '#ffb03a' });
      for (const f of w.targets(h.team)) {
        if (dist(f.x, f.y, h.x, h.y) > 640) continue;
        if (f.info) { w.damage(f, 10, { owner: h, ice: 3 }); continue; }
        if (!f.kneel) continue;
        f.kneel(3, 5);
        w.pop(f.x, f.y - f.h - 24, 'НА КОЛЕНИ', '#ffb03a', 1.4);
        w.fx.push({ t: 0, life: 5, draw(cx, q) { if (f.dead) return; cx.strokeStyle = q.t < 3 ? '#ffb03a' : '#f7ec6a'; cx.lineWidth = 2;
          cx.globalAlpha = 0.8; cx.beginPath(); cx.ellipse(f.x, f.y - 2, f.w * 0.8, 9, 0, q.t * 3, q.t * 3 + 5); cx.stroke(); } });
      }
    });
  },
  oldgod(w, h) { say(w, h, 'СТАРЫЙ БОГ ЗДЕСЬ', '#ff5a3a'); },
  ogbuda(w, h) { w.later(0.1, () => { throwIt(w, h, { kind: 'aah', r: 14, rw: 24, dmg: 70 * h.pow, life: 1, pierce: 99, sweep: true,
    kick: 460, sharp: true }, 470); w.shake(0.35); }); },
  ogbuda2(w, h) { w.later(0.1, () => { throwIt(w, h, { kind: 'hold', r: 13, rw: 28, dmg: 58 * h.pow, life: 1.5, pierce: 99, hold: 2.5,
    ghost: true, sharp: true }, 360); w.shake(0.2); }); },
};
function throwIt(w, h, o, v) {
  const a = h.aim, c = Math.cos(a), s = Math.sin(a);
  w.shot({ team: h.team, owner: h, x: h.x + c * 24, y: h.muzzleY + s * 16, vx: c * v, vy: s * v, a, ...o });
  w.sfx('dash', h.x, 0.8);
}
/** Ten times the damage and five times the speed. In a match against friends the same power is honest: twice and one and a half. */
function awake(w, h, text, c) {
  const t = h.info.lasts + h.info.cast;
  say(w, h, text, c);
  h.buff('power', h.fair ? 2 : 10, t);
  h.buff('fast', h.fair ? 1.5 : 5, t);
  for (let i = 0; i < 3; i++) w.later(i * 0.14, () => w.fx.push({ kind: 'ring', x: h.x, y: h.y - 34, r: 90 + i * 50, t: 0, life: 0.5, c }));
}
