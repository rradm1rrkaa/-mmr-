import { IDLE, G } from './hero.js';
import { ARMS } from '../data/stuff.js';

const FLOOR = 300;
/** Would this plan survive the next second? Uses the same numbers as the real hero. */
function survives(scene, plan, horizon) {
  const h = scene.world.me, L = scene.road, dt = 1 / 60, v = scene.v * (h.has('fast') ? 1.25 : 1) * (h.ride ? 1.2 : 1);
  let { x, y, vy, jumps } = h, ground = h.onGround;
  const low = plan.low;
  for (let t = 0; t < horizon; t += dt) {
    if (plan.at?.some(a => t >= a && t < a + dt)) { if (ground) { vy = -470; ground = false; } else if (jumps > 0) { jumps--; vy = -415; } }
    x += v * dt;
    if (!ground) { vy = Math.min(640, vy + (G * (vy > 0 ? 1.22 : 1) + (low && vy > -200 ? 1500 : 0)) * dt); y += vy * dt; }
    if (y >= FLOOR) { if (L.pitAt(x)) { if (y > FLOOR + 12) return false; if (ground) { ground = false; vy = 0; } } else { y = FLOOR;
      vy = 0; ground = true; jumps = 1; } } else if (ground) ground = false;
    if (ground && L.pitAt(x)) { ground = false; vy = 0; }
    const tall = low && ground ? 42 : 60;
    for (const f of scene.world.foes) if (Math.abs(x - f.x - (f.vx || 0) * t) < (20 + f.w) / 2 - 3 && y > f.y - f.h + 2
      && y - tall < f.y - 2) return false;
  }
  return true;
}
// Waiting comes first: an early jump lands right in front of the obstacle.
const PLANS = [{}, { at: [0.4] }, { at: [0.3] }, { at: [0.2] }, { at: [0.1] }, { low: 1 }, { at: [0] }, { at: [0.15, 0.5] }, { at: [0,
  0.5] },
  { at: [0, 0.36] }, { at: [0, 0.22] }];

/** Players for automated tests: they press the same virtual buttons as a person. */
export const bots = {
  /** Plays the classic runner by looking a second ahead. `slip` is the chance to miss a decision: a human is not a machine. */
  runner(scene, slip = 0) {
    const w = scene.world, h = w.me, c = { ...IDLE, jumpHeld: 1 };
    c.fire = Math.floor(w.t * 2) % 2;
    if (bots.sleep > w.t && bots.sleep < w.t + 1) return c;
    if (slip && Math.random() < slip / 60) { bots.sleep = w.t + 0.45; return c; }
    const good = PLANS.find(p => survives(scene, p, 1.35)) || PLANS.find(p => survives(scene, p, 0.7)) || { at: [0] };
    c.down = good.low ? 1 : 0;
    c.jump = good.at?.[0] === 0 && (h.onGround || h.vy > -60) ? 1 : 0;
    return c;
  },
};

/** Extrapolates everything dangerous for a moment and counts how a plan would end. */
function danger(w, plan, box = w.level.arena, T = 0.72) {
  const h = w.me, dt = 1 / 30, floor = box.floor, v = h.speed * (plan.low ? 0.42 : 1);
  let { x, y, vy, jumps } = h, ground = h.onGround, cost = 0, first = T;
  for (let t = 0; t < T; t += dt) {
    if (plan.at?.some(a => t >= a && t < a + dt)) { if (ground) { vy = -470 * Math.sqrt(h.st.jump); ground = false;
      } else if (jumps > 0) { jumps--; vy = -415; } }
    const dash = plan.dash && t < 0.17;
    x = Math.max(box.x0 + 12, Math.min(box.x1 - 12, x + (plan.dir || 0) * (dash ? 440 : v) * dt));
    if (!ground && !dash) { vy = Math.min(640, vy + G * (vy > 0 ? 1.22 : 1) * dt); y += vy * dt; }
    if (y >= floor) { y = floor; vy = 0; ground = true; }
    if (dash || h.inv > t + 0.05) continue;
    const tall = plan.low && ground ? 42 : 60;
    const hit = (a, b, rw, r, pad) => Math.abs(x - a) < 10 + rw + pad && y > b - r - pad && y - tall < b + r + pad;
    for (const s of w.shots) if (s.team === 'foe' && s.t + t < s.max + 2) { const X = s.x + s.vx * t, Y = s.y + s.vy * t + (s.g
      || 0) * t * t / 2; if (hit(X, Y, s.rw || s.r, s.r, 5)) { cost += 10; first = Math.min(first, t); } }
    for (const s of w.shots) if (s.kind === 'fallspike') { const Y = s.y + s.vy * t + 450 * t * t; if (hit(s.x, Y, 18, 10, 4)) {
      cost += 10; first = Math.min(first, t); } }
    for (const f of w.foes) if (f.kind === 'mine' && f.st === 'lit' && f.t + t > 0.75 && Math.hypot(x - f.x, y - 30 - f.y) < 86) cost += 3;
    for (const f of w.foes) if (!f.tame && hit(f.x + f.vx * t, f.y - f.h / 2 + f.vy * t, f.w / 2, f.h / 2, 3)) { cost += 7;
      first = Math.min(first, t); }
    for (const b of w.bosses) if (b.shown && !b.dead && !b.gone && b.bite && hit(b.x + b.vx * t,
      b.y - b.h / 2 + (b.onGround ? 0 : b.vy * t), b.w / 2, b.h / 2, 8)) { cost += 8; first = Math.min(first, t); }
    for (const f of w.fx) if (f.x !== undefined && f.life === 1.25 && f.t + t > 0.68 && f.t + t < 1.15 && Math.abs(x - f.x) < 34
      && y > floor - 60) { cost += 10; first = Math.min(first, t); }
    for (const b of w.bosses) for (const [bx, by, a, len] of b.beams || []) for (const hy of [12, 34, tall - 8]) { const A = a + 0.8 * t,
      u = (x - bx) * Math.cos(A) + (y - hy - by) * Math.sin(A), d = Math.abs(-(x - bx) * Math.sin(A) + (y - hy - by) * Math.cos(A));
      if (u > 10 && u < len + 8 && d < 15) { cost += 6; first = Math.min(first, t); } }
  }
  return [cost + (T - first) * 8, x, y];
}
const MOVES = [{}, { dir: -1 }, { dir: 1 }, { low: 1 }, { at: [0] }, { at: [0], dir: -1 }, { at: [0], dir: 1 }, { at: [0, 0.25],
  dir: -1 }, { at: [0, 0.25], dir: 1 }, { at: [0, 0.3] }, { dash: 1, dir: -1 }, { dash: 1, dir: 1 }, { at: [0.15] }];

/** Fights a boss: dodges by looking ahead, keeps distance, picks up weapons, eats and uses the signature move. */
bots.fighter = w => {
  const h = w.me, b = w.bosses[0], c = { ...IDLE, jumpHeld: 1, slot: -1 }, box = w.level.arena;
  // Thinking thirty times a second is enough and twice as cheap.
  if (bots.last && bots.lastT > w.t - 0.02 && bots.lastT <= w.t) return { ...bots.last, jump: 0, dash: 0, ult: 0, item: 0, slot: -1 };
  if (!b || h.gone) return c;
  const loot = w.items.filter(i => (i.kind === 'arm' && (!h.slots[1] || !h.slots[2])) || (i.kind === 'heart' && h.hp < h.maxHp * 0.8))
    .sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0];
  const want = loot ? loot.x : b.x + (h.x > b.x ? 1 : -1) * 190, room = Math.max(box.x0 + 40, Math.min(box.x1 - 40, want));
  let best = null, score = 1e9;
  for (const m of MOVES) {
    if (m.dash && h.dashCd > 0) continue;
    if (m.at?.[0] === 0 && !h.onGround && h.jumps < 1) continue;
    const [cost, x] = danger(w, m);
    const s = cost * 40 + Math.abs(x - room) * 0.05 + (m.at ? 1.5 : 0) + (m.dash ? 3 : 0) + (m.low ? 1 : 0);
    if (s < score) { score = s; best = m; }
  }
  c.left = best.dir < 0 ? 1 : 0; c.right = best.dir > 0 ? 1 : 0; c.down = best.low ? 1 : 0; c.dash = best.dash ? 1 : 0;
  c.jump = best.at?.[0] === 0 ? 1 : 0;
  const spikes = w.foes.filter(f => f.kind === 'icicle' && Math.abs(f.x - b.x) < 34), aims = [...w.foes.filter(f => f.barren
    && f.kind !== 'icicle'), ...spikes];
  const target = aims.sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0] || b;
  c.aim = { x: target.x - h.x, y: target.y - target.h / 2 - h.muzzleY };
  c.keepAim = true;
  c.fire = 1;
  if (h.cur === 0 && (h.slots[1] || h.slots[2])) c.slot = h.slots[1] ? 1 : 2;
  if (h.arms.ammo <= 0 && h.cur === 0) { const d = w.uses.find(u => u.hold && Math.abs(u.x - h.x) < u.r); if (d) h.refill(1); }
  if (h.ultK >= 100 && !b.books) c.ult = 1;
  if (h.hp < h.maxHp * 0.55 && (h.bag.mandarin > 0 || h.bag.cocoa > 0)) { h.pickItem = h.bag.cocoa > 0 ? 'cocoa' : 'mandarin'; c.item = 1; }
  bots.last = c;
  bots.lastT = w.t;
  return c;
};

/** Sneaks through the neighbour's house: `way` is a list of [x, floor] points. Hides when hunted, creeps when he is near. */
bots.sneak = (w, way) => {
  const h = w.me, n = w.nb, c = { ...IDLE, jumpHeld: 0 }, F = n.map.floors, at = n.floorOf(h.y + 2), hunted = n.st === 'chase'
    || n.st === 'search' || (n.st === 'check' && n.floor === at && Math.abs(n.x - h.x) < 330);
  bots.memo ||= {};
  if (h.lock > 0 || h.gone) return c;
  if (h.hidden) { const to = way[0]?.[1] ?? at, next = to === at ? at : to > at ? at + 1 : at - 1; if (!hunted && (n.asleep
    || (n.floor !== at && n.floor !== next && !n.climb))) h.hidden = null; return c; }
  const goTo = (x, f) => {
    if (h.climb) { const y = F[bots.memo.to]; c.up = h.y > y ? 1 : 0; c.down = h.y < y - 1 ? 1 : 0; return false; }
    if (f !== at) {
      const next = f > at ? at + 1 : at - 1, l = n.map.links.find(q => (q.a === at && q.b === next) || (q.b === at && q.a === next));
      if (Math.abs(h.x - l.x) < 7) { bots.memo.to = next; if (next > at) c.up = 1; else c.down = 1; return false; }
      x = l.x;
    }
    if (Math.abs(h.x - x) < 6) return f === at;
    c.left = h.x > x ? 1 : 0; c.right = h.x < x ? 1 : 0;
    return false;
  };
  if (hunted) {
    const box = n.map.closets.filter(q => q.f === at).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    if (box && (n.lost > 0.25 || Math.abs(n.x - h.x) > 120)) { if (goTo(box.x, box.f) || Math.abs(h.x - box.x) < 20) { h.x = box.x;
      h.hidden = { x: box.x }; } } else { c.left = n.x > h.x ? 1 : 0; c.right = n.x > h.x ? 0 : 1; c.dash = h.dashCd <= 0 ? 1 : 0; }
    return c;
  }
  const [x, f] = way[0], busy = floor => (n.climb ? n.climb.to === floor || n.floor === floor : n.floor === floor) && !n.asleep,
    close = n.floor === at && Math.abs(n.x - h.x) < 420 && !n.asleep;
  for (const t of w.traps) if (!t.shut && t.f === at && Math.abs(t.x - h.x) < 40) t.shut = true;
  // The floor of the next errand is his now: sit in a closet until he goes away or falls asleep.
  const there = f !== at ? (f > at ? at + 1 : at - 1) : at;
  if (!h.climb && busy(there) && !(there === at && (n.x - h.x) * (x - h.x) < 0 && (h.x - n.x) * n.dir < 0)) {
    const box = n.map.closets.filter(q => q.f === at && !(close && (n.x - h.x) * (q.x - h.x) > 0 && Math.abs(n.x - q.x) < 130)).sort((a,
      b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    if (box) { if (goTo(box.x, at) || Math.abs(h.x - box.x) < 16) { h.x = box.x; h.hidden = { x: box.x }; } } else if (close) {
      c.left = n.x > h.x ? 1 : 0; c.right = n.x > h.x ? 0 : 1; }
    if (close) c.down = 1;
    return c;
  }
  if (goTo(x, f)) way.shift();
  if (close) c.down = h.climb || c.up ? c.down : 1;
  return c;
};

/** Walks to a place like a person in a hurry: jumps over what is in the way, shoots at what is near, picks gifts up on the road. */
bots.walker = (w, x) => {
  const h = w.me, c = { ...IDLE, jumpHeld: 1 }, d = x - h.x, dir = Math.sign(d);
  c.left = dir < 0 ? 1 : 0; c.right = dir > 0 ? 1 : 0;
  const gift = w.items.find(i => i.gift !== undefined && Math.abs(i.x - h.x) < 90 && (i.x - h.x) * dir > 0 && i.y < h.y - 60),
    foe = w.targets('hero').filter(f => !f.soft && Math.hypot(f.x - h.x, f.y - h.y) < 280).sort((a,
    b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  if ((h.hitX || gift || (foe && Math.abs(foe.x - h.x) < 70)) && (h.onGround || h.vy > 40)) c.jump = 1;
  if (foe) { c.aim = { x: foe.x - h.x, y: foe.y - foe.h / 2 - h.muzzleY }; c.fire = 1; if (Math.abs(foe.x - h.x) < 120) {
    c.left = c.right = 0; } }
  if (h.slots[1] || h.slots[2]) c.slot = h.slots[1] ? 1 : 2;
  if (h.ultK >= 100 && foe) c.ult = 1;
  return c;
};

/** The flat piece of ground around the hero: ordinary fights happen on it. */
function ledge(w) {
  const h = w.me, L = w.level;
  const top = (x, y0, y1) => { let best = Infinity;
    if (L.ground) { const g = L.groundAt(x); if (g >= y0 && g <= y1) best = g; }
    for (const s of [...L.solids, ...L.plats]) if (!s.off && x > s.x && x < s.x + s.w && s.y >= y0 && s.y <= y1) best = Math.min(best, s.y);
    return best; };
  const floor = top(h.x, h.y - 6, h.y + 400), box = { floor: floor < Infinity ? floor : h.y, x0: h.x, x1: h.x };
  for (const d of [-1, 1]) {
    let y = box.floor, x = h.x;
    for (let i = 0; i < 26; i++) { const n = x + d * 12, t = top(n, y - 12, y + 12);
      if (t === Infinity || n < 10 || n > L.w - 10 || w.solidAt(n, y - 20) || w.solidAt(n, y - 50)) break; x = n; y = t; }
    if (d < 0) box.x0 = x - 6; else box.x1 = x + 6;
  }
  return box;
}
/** An ordinary fight: keeps a distance, looks a moment ahead, aims with a lead and goes around armour. */
bots.scout = (w, foe) => {
  const h = w.me, c = { ...IDLE, jumpHeld: 1, slot: -1 }, plain = h.cur === 0;
  if (bots.last && bots.lastT > w.t - 0.02 && bots.lastT <= w.t) return { ...bots.last, jump: 0, dash: 0, ult: 0, item: 0, slot: -1 };
  const box = ledge(w), dx = foe.x - h.x, side = -Math.sign(dx) || 1, shell = foe.kind === 'beetle' && dx * foe.dir < 0
    && h.arms.kind !== 'salute';
  const want = shell ? foe.x - foe.dir * 74 : foe.x + side * (h.arms.kind === 'sparkler' ? 60 : foe.kind === 'mine' ? 160 : 140);
  const room = Math.max(box.x0 + 14, Math.min(box.x1 - 14, want));
  let best = MOVES[0], score = 1e9;
  for (const m of MOVES) {
    if (m.dash && h.dashCd > 0) continue;
    if (m.at?.[0] === 0 && !h.onGround && h.jumps < 1) continue;
    const [cost, x] = danger(w, m, box), n = cost * 40 + Math.abs(x - room) * 0.05 + (m.at ? 1.5 : 0) + (m.dash ? 3 : 0) + (m.low ? 1 : 0);
    if (n < score) { score = n; best = m; }
  }
  c.left = best.dir < 0 ? 1 : 0; c.right = best.dir > 0 ? 1 : 0; c.down = best.low ? 1 : 0; c.dash = best.dash ? 1 : 0;
  c.jump = best.at?.[0] === 0 ? 1 : 0;
  const d = ARMS[h.arms.kind], v = d.speed || 900;
  let X = foe.x, Y = foe.y - foe.h / 2;
  for (let i = 0; i < 3; i++) { const t = Math.hypot(X - h.x, Y - h.muzzleY) / v; X = foe.x + foe.vx * t;
    Y = foe.y - foe.h / 2 + (foe.fly ? foe.vy * t : 0) - (d.g || 0) * t * t / 2; }
  c.aim = { x: X - h.x, y: Y - h.muzzleY }; c.keepAim = true; c.fire = shell && plain ? 0 : 1;
  if (plain && (h.slots[1] || h.slots[2])) c.slot = h.slots[1] ? 1 : 2;
  if (h.ultK >= 100) c.ult = 1;
  if (h.hp < h.maxHp * 0.5) { const k = ['cocoa', 'mandarin', 'plaid'].find(q => h.bag[q] > 0); if (k) { h.pickItem = k; c.item = 1; } }
  bots.last = c; bots.lastT = w.t;
  return c;
};
