import { rnd, dist, pick, TAU } from '../core/util.js';
import { write, textScale } from '../core/text.js';
import { C } from '../art/palette.js';

/**
 * Danila's attack: lines of Java that do what they say. Colour is the syntax highlighting.
 * dmg multiplies the base damage; the other fields are effects understood by World.shot / World.damage.
 */
export const LINES = [
  { code: 'NullPointerException', c: '#ff6b6b', dmg: 1.1, blast: 46, tip: 'взрывается' },
  { code: 'Thread.sleep(1000);', c: '#8fd0ff', dmg: 0.9, slow: 2.4, tip: 'замедляет' },
  { code: 'new Thread().start();', c: '#ffb86b', dmg: 0.6, fork: 3, tip: 'размножается' },
  { code: 'while (true) {}', c: '#c792ea', dmg: 0.8, bounce: 6, pierce: 6, rehit: 0.3, life: 2.6, tip: 'рикошетит' },
  { code: 'return this;', c: '#8cf5c0', dmg: 0.9, back: true, pierce: 99, rehit: 0.5, life: 2.4, tip: 'возвращается' },
  { code: 'System.exit(0);', c: '#ffffff', dmg: 4, speed: 0.8, big: 1.5, kick: 260, tip: 'бьёт сильнее всех' },
  { code: 'catch (Exception e)', c: '#f7ec6a', dmg: 0.9, sweep: true, pierce: 3, big: 1.2, tip: 'ловит вражеские снаряды' },
  { code: 'final int DMG = 14;', c: '#f78c6c', fixed: 14, speed: 1.5, sharp: true, tip: 'пробивает броню' },
  { code: 'i++;', c: '#c3e88d', dmg: 0.55, burst: 3, grow: true, speed: 1.3, tip: 'с каждым попаданием больнее' },
  { code: 'synchronized (snow)', c: '#82aaff', dmg: 0.8, freeze: 1.1, tip: 'замораживает' },
  { code: 'import java.util.*;', c: '#4fd6a8', dmg: 0.8, fetch: true, tip: 'приносит подарки' },
  { code: '// TODO: починить', c: '#7f8fbd', dmg: 1, mine: true, blast: 58, life: 9, tip: 'ложится миной' },
  { code: 'System.gc();', c: '#a9e8a0', dmg: 0.8, vacuum: 90, tip: 'собирает врагов в кучу' },
  { code: 'Optional.empty()', c: '#d8e2f7', dmg: 1, ghost: true, pierce: 99, tip: 'летит сквозь стены' },
  { code: 'super.attack();', c: '#ff8ae0', dmg: 1.1, boost: true, tip: 'следующая строка вдвое сильнее' },
  { code: '@Override', c: '#ffd27a', dmg: 0.8, charm: 3.5, tip: 'переписывает врага на твою сторону' },
  { code: 'StackOverflowError', c: '#ff9a6b', dmg: 0.7, rain: 5, tip: 'падает стопкой сверху' },
];
export const nextLine = last => pick(LINES.filter(l => l !== last));

export const paintLine = (m, s, st) => {
  const big = s.big || 1;
  m.translate(st.sx(s.x), st.sy(s.y));
  let a = Math.atan2(s.vy, s.vx);
  if (Math.abs(a) > Math.PI / 2) a -= Math.sign(a) * Math.PI;
  m.rotate(s.mine && s.still ? 0 : a);
  write(m, s.code, 0, 3.4 * big * textScale(), { color: s.c, k: 0.8 * big });
};

export function throwLine(w, h, a, line, pow, base) {
  const dmg = line.fixed ? line.fixed * Math.max(1, pow) : base * line.dmg * pow * (h.superNext ? 2 : 1);
  h.superNext = !!line.boost;
  const go = (b, extra = {}) => w.shot({
    kind: 'word', team: h.team, owner: h, x: h.x + Math.cos(b) * 22, y: h.muzzleY + Math.sin(b) * 18,
    vx: Math.cos(b) * 380 * (line.speed || 1), vy: Math.sin(b) * 380 * (line.speed || 1), g: line.mine ? 520 : 0, r: 9 * (line.big || 1),
      life: 1.5,
    kick: 60, a: b, ...line, dmg, paint: paintLine, ...extra,
  });
  if (line.burst) for (let i = 0; i < line.burst; i++) w.later(i * 0.09, () => go(a + rnd(-0.05, 0.05)));
  else go(a);
  w.sfx('java', h.x);
}

/** Effects that happen on a hit or in flight and belong only to code. */
export function lineHit(w, s, foe) {
  if (s.fetch) for (const g of w.items) if (g.gift !== undefined && dist(g.x, g.y, s.x, s.y) < 260) g.pull = s.owner;
  if (s.vacuum && !s.used) {
    s.used = true;
    for (const f of w.targets(s.team)) { const d = dist(f.x, f.y, s.x, s.y); if (d < s.vacuum * 1.6 && d > 8) { f.vx += (s.x - f.x) * 3.2;
      f.vy -= 60; } }
    w.fx.push({ kind: 'ring', x: s.x, y: s.y, r: s.vacuum, t: 0, life: 0.35, c: s.c, inward: true });
  }
  if (s.rain && !s.used) {
    s.used = true;
    const x = foe ? foe.x : s.x, y = (foe ? foe.y : s.y) - 150;
    for (let i = 0; i < s.rain; i++) {
      w.later(0.12 + i * 0.09, () => w.shot({ kind: 'word', code: 'at Main.java', team: s.team, owner: s.owner, x: x + rnd(-24, 24),
        y: y - i * 10, vx: 0, vy: 380, g: 200, r: 9,
        dmg: s.dmg * 0.7, life: 1.2, c: s.c, paint: paintLine, kick: 20 }));
    }
  }
  if (s.fork && !s.used) {
    s.used = true;
    for (let i = 0; i < s.fork; i++) {
      const a = i / s.fork * TAU + rnd(0.6);
      w.shot({ kind: 'word', code: 'Thread', team: s.team, owner: s.owner, x: s.x, y: s.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300,
        r: 8, dmg: s.dmg * 0.8, life: 0.6, c: s.c, paint: paintLine, skip: foe, kick: 30 });
    }
  }
  if (s.grow) { s.owner.grown = Math.min(8, (s.owner.grown || 0) + 1); s.dmg += s.owner.grown; w.pop(s.x, s.y - 14,
    `i = ${s.owner.grown}`, C.mint); }
}
