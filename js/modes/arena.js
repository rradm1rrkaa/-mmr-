import { World } from '../game/world.js';
import { Level } from '../game/level.js';
import { Hero } from '../game/hero.js';
import { Foe } from '../game/foes.js';
import { drift } from '../story/town.js';
import { ARMS, GUNS } from '../data/stuff.js';
import { clamp, damp, dist, pick, rnd } from '../core/util.js';
import { bubble, write } from '../core/text.js';
import { C } from '../art/palette.js';

export const W = 1500, TREE = 750, GOAL = 10, WAVES = 8;
export const SPAWNS = [[150, 560], [1350, 560], [390, 378], [1110, 378]];
export const DROPS = [[185, 436], [390, 360], [755, 320], [1120, 360], [1325, 436], [500, 520], [1010, 520]];

/** One yard for both modes: shelves at two heights, snow at the edges and the city tree in the middle. */
export function arenaLevel(mode) {
  const L = new Level('arena', { name: mode === 'battle' ? 'Снежная битва' : 'Оборона ёлки', w: W, h: 720, sky: 'town', skyY: 360,
    music: 'arena', snow: 1, wind: 14 });
  L.terrain(0, 560, 300, 560, 520, 540, TREE, 548, 980, 540, 1200, 560, W, 560);
  L.solid(-40, -300, 52, 1200, 'rock'); L.solid(W - 12, -300, 52, 1200, 'rock');
  L.prop('citytree', TREE); L.prop('snowhut', 250); L.prop('snowhut', 1250); L.prop('kiosk', 1020); L.prop('claw', 480);
  for (const x of [90, 380, 620, 880, 1130, 1410]) L.prop('lamp', x);
  L.prop('garland', 500, 350, { w: 220 }); L.prop('garland', 1000, 350, { w: 220 }); L.prop('snowman', 700); L.prop('bench', 860);
    L.prop('fir', 40, undefined, { s: 3 }); L.prop('fir', 1460, undefined, { s: 5 });
  for (const [x, y, w] of [[120, 456, 130], [330, 380, 120], [560, 440, 110], [690, 340, 130], [850, 440, 110], [1060, 380, 120], [1260,
    456, 130]]) L.plat(x, y, w, 'snow');
  L.birds = [440, 1090];
  drift(L, 200); drift(L, 1300);
  return L;
}

const KIND = Object.keys(ARMS);
/** A friend from the network: its owner decides where it stands and how healthy it is, here it is only smoothed and drawn. */
export class Puppet extends Hero {
  constructor(world, id, o) {
    super(world, id, { ...o, remote: true });
    this.pid = o.pid;
    this.net = { x: this.x, y: this.y, vx: 0, vy: 0 };
  }
  accept([x, y, vx, vy, bits, aim, hp, kind, ammo]) {
    Object.assign(this.net, { x, y, vx, vy });
    if (dist(this.x, this.y, x, y) > 170) { this.x = x; this.y = y; }
    this.dir = bits & 1 ? 1 : -1;
    this.onGround = !!(bits & 2); this.crouch = !!(bits & 4); this.dashT = bits & 8 ? 0.05 : 0; this.gone = !!(bits & 16);
      this.shield = bits & 32 ? 10 : 0; this.inv = bits & 64 ? 0.2 : 0; this.bare = !!(bits & 128);
    this.dashDir = this.dir;
    this.h = this.crouch ? 42 : 60;
    this.aim = aim; this.hp = hp;
    this.slots[this.cur] = { kind: KIND[kind] || 'snow', ammo };
  }
  update(dt) {
    const n = this.net;
    this.t += dt;
    n.x += n.vx * dt;
    if (!this.onGround) n.y += n.vy * dt;
    this.x = damp(this.x, n.x, 15, dt); this.y = damp(this.y, n.y, 17, dt);
    this.vx = n.vx; this.vy = n.vy;
    // A crouching hero cannot run that fast: a friend who does is sliding.
    this.slideT = this.crouch && this.onGround && Math.abs(n.vx) > 150 ? 0.1 : 0;
    this.stride += Math.abs(n.vx) * dt;
    this.flash = Math.max(0, this.flash - dt * 5); this.recoil = Math.max(0, this.recoil - dt * 9);
    for (const g of this.trail) g.a -= dt * 2.4;
    this.trail = this.trail.filter(g => g.a > 0);
    this.sayT = Math.max(0, (this.sayT || 0) - dt);
    this.castT = Math.max(0, this.castT - dt); this.formT = Math.max(0, this.formT - dt);
  }
  /** Only the owner may take health away. Hits without a flying shell (lightning, a blast) are reported to them. */
  hurt(dmg, x, why, foe, o = {}) {
    if (this.gone || this.inv > 0) return false;
    this.flash = 0.8;
    if (o.owner === this.world.me && (o.kind === 'garland' || !o.kind)) this.world.host.report(this, dmg, o);
    if (o.owner === this.world.me) { this.world.number(this, dmg); this.world.me.charge(dmg * 0.4); }
    return true;
  }
}
/** What a state message carries: see Puppet.accept. */
export function packHero(h) {
  const on = [h.dir > 0, h.onGround, h.crouch, h.dashT > 0, h.gone, h.shield > 0, h.inv > 0.3, h.bare].reduce((n, v,
    i) => n | (v ? 1 << i : 0), 0);
  return [...[h.x, h.y, h.vx, h.vy].map(Math.round), on, Math.round(h.aim * 100) / 100, Math.round(h.hp), KIND.indexOf(h.arms.kind),
    h.arms.ammo];
}
export const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? clamp(v, lo, hi) : d);
export function readHero(m) {
  if (!Array.isArray(m) || m.length < 9 || m.some(v => !Number.isFinite(v))) return null;
  return [num(m[0], 0, W), num(m[1], -400, 900), num(m[2], -900, 900), num(m[3], -900, 900), m[4] & 255, num(m[5], -7, 7), num(m[6], 0,
    400), num(m[7], 0, KIND.length - 1) | 0, num(m[8], 0, 200) | 0];
}

const LIMIT = { x: [-50, W + 50], y: [-400, 900], vx: [-900, 900], vy: [-900, 900], g: [0, 1400], r: [1, 40], rw: [1, 40], dmg: [0, 95],
  life: [0, 10], blast: [0, 130], pierce: [0, 99], bounce: [0, 9], slow: [0, 5], burn: [0, 5], freeze: [0, 5], hold: [0, 3],
  kick: [0, 500], a: [-7, 7], rehit: [0, 2], big: [0.5, 3], rain: [0, 8], fork: [0, 5], vacuum: [0, 200], charm: [0, 5], fixed: [0, 30] };
const FLAGS = ['back', 'ghost', 'sweep', 'breaks', 'sharp', 'mine', 'soft', 'iron', 'grow', 'boost', 'fetch', 'fling'];
/** Shells travel as plain numbers from a known list; anything else in the message is ignored. */
export function packShot(s) {
  const o = { kind: s.kind };
  for (const k of Object.keys(LIMIT)) if (s[k]) o[k] = Math.round(s[k] * 100) / 100;
  for (const k of FLAGS) if (s[k] === true) o[k] = 1;
  if (s.code) { o.code = s.code; o.c = s.c; }
  if (s.bomb) o.bomb = s.bomb;
  if (s.name) o.name = s.name;
  return o;
}
export function readShot(m) {
  if (!m || typeof m !== 'object' || typeof m.kind !== 'string') return null;
  const o = { kind: m.kind.slice(0, 12), net: true };
  for (const [k, [lo, hi]] of Object.entries(LIMIT)) if (m[k] !== undefined) o[k] = num(m[k], lo, hi);
  for (const k of FLAGS) if (m[k]) o[k] = true;
  if (typeof m.code === 'string') { o.code = m.code.slice(0, 26); o.c = /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#ffffff'; }
  if (m.bomb === 'petard' || m.bomb === 'frost') o.bomb = m.bomb;
  if (typeof m.name === 'string') o.name = m.name.slice(0, 30);
  o.life ||= 1; o.r ||= 6; o.dmg ||= 0;
  return o;
}

export class ArenaWorld extends World {
  constructor(host, level, mode) {
    super(host, level);
    Object.assign(this, { mode, awake: true, noBoard: true, regen: 0 });
    if (mode === 'defend') this.tree = { x: TREE, y: 548, w: 60, h: 190, hp: 700, max: 700, flash: 0 };
  }
  nearestHero(x, y) {
    const h = super.nearestHero(x, y);
    if (!this.tree || (h && dist(x, y, h.x, h.y) < 230)) return h;
    return { x: this.tree.x, y: this.level.groundAt(this.tree.x), h: 60, w: 40, vx: 0, vy: 0 };
  }
  update(dt, c) {
    const me = this.me;
    if (this.mode === 'battle' && me && !me.gone) { this.regen += dt; if (this.regen > 0.75) { this.regen = 0; const s = me.slots[0];
      if (s.kind === 'snow' && s.ammo < 14) s.ammo++; } }
    super.update(dt, c);
    const t = this.tree;
    if (!t) return;
    t.flash = Math.max(0, t.flash - dt * 4);
    if (!this.host.isHost) return;
    for (const f of this.foes) {
      f.home += clamp(t.x - f.home, -1, 1) * dt * (f.kind === 'gunner' ? 0 : 52);
      if (f.kind === 'gunner' && Math.abs(f.x - t.x) > 250 && f.st === 'idle') f.x += Math.sign(t.x - f.x) * 30 * dt;
      if (Math.abs(f.x - t.x) < 42 + f.w / 2 && f.y > t.y - 190) this.hitTree(f.d.dmg * 0.5 * dt * (f.big || 1));
    }
    for (const s of this.shots) if (s.team === 'foe' && s.life > 0 && Math.abs(s.x - t.x) < 36 && s.y > t.y - 170) { s.life = 0;
      s.spent = true; this.hitTree(s.dmg); this.puff(s.x, s.y, 6, C.white, 80); }
  }
  hitTree(n) { const t = this.tree; t.hp = Math.max(0, t.hp - n); if (n > 1) t.flash = 1; }
  overlay(st, t) {
    super.overlay(st, t);
    st.over(m => {
      for (const h of this.heroes) {
        if (h.gone) continue;
        const x = st.sx(h.x), y = st.sy(h.y - 80);
        if (h !== this.me) {
          write(m, h.name, x, y - 8, { color: h.team === this.me?.team ? C.glow : '#ff9a9a', k: 0.8 });
          const w = st.sx(34) - st.sx(0), k = clamp(h.hp / h.maxHp, 0, 1);
          m.fillStyle = C.line; m.fillRect(x - w / 2 - 2, y - 4, w + 4, 8); m.fillStyle = k > 0.4 ? C.mint : C.red; m.fillRect(x - w / 2,
            y - 2, w * k, 4);
        }
        if (h.sayT > 0) bubble(m, h.say, x, y - 22, { alpha: Math.min(1, h.sayT * 3) });
      }
    });
  }
}

const PLAN = [{ snowball: 4 }, { snowball: 4, penguin: 2 }, { penguin: 3, crow: 2 }, { gunner: 2, snowball: 4 }, { rider: 2, crow: 3 }, {
  beetle: 2, penguin: 3, bat: 3 }, { rider: 2, gunner: 2, crow: 3, snowball: 3 }, { snowball: 5, penguin: 3 }];
/** Enemies of one wave: more friends, more enemies. The last wave brings one snowball the size of a house. */
export function waveList(n, players) {
  const list = Object.entries(PLAN[n - 1]).flatMap(([k, c]) => Array(Math.round(c * (1 + 0.55 * (players - 1)))).fill(k))
    .sort(() => Math.random() - 0.5);
  return n === WAVES ? ['boss', ...list] : list;
}
export function spawnFoe(w, kind, side) {
  const x = side > 0 ? W - 60 - rnd(40) : 60 + rnd(40), fly = kind === 'crow' || kind === 'bat',
    y = fly ? 330 + rnd(60) : w.level.groundAt(x) - 4;
  const f = kind === 'boss' ? w.spawn('snowball', x, y, { hp: 26, extra: { big: 2.6 } }) : w.spawn(kind, x, y, {});
  if (kind === 'bat') f.go('fly');
  f.dir = -side;
  return f;
}
export const nextDrop = w => { const free = DROPS.filter(([x, y]) => !w.items.some(i => Math.abs(i.x - x) < 30
  && Math.abs(i.y - y) < 60)); return free.length ? [pick(GUNS), ...pick(free)] : null; };

export const FOE_KINDS = ['snowball', 'penguin', 'crow', 'rider', 'bat', 'beetle', 'gunner', 'mine'];
export const packFoe = f => [f.id, FOE_KINDS.indexOf(f.kind), Math.round(f.x), Math.round(f.y), f.dir, f.frame || '',
  Math.round(f.hp / f.max * 100), (f.ice > 0 ? 1 : 0) | (f.stun > 0 ? 2 : 0), f.big || 0];
/** An enemy seen by a guest: the host thinks for it, here it only moves and may touch the local hero. */
export function shadowFoe(w, [id, kind, x, y]) {
  const f = new Foe(w, FOE_KINDS[kind], x, y, {});
  Object.assign(f, { id, nx: x, ny: y, barren: false, update(ww, dt) {
    this.age += dt; this.flash = Math.max(0, this.flash - dt * 6);
    this.x = damp(this.x, this.nx, 12, dt); this.y = damp(this.y, this.ny, 12, dt);
    const h = ww.me;
    if (h && !h.gone && !(this.ice > 0) && !(this.stun > 0) && this.touches(h)) h.hurt(this.d.dmg, this.x, this.d.name, this);
  } });
  return f;
}
