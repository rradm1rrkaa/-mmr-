import { view } from '../core/view.js';
import { clamp, damp, dist, rnd, hash, pick, TAU, easeOut } from '../core/util.js';
import { clip, sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { drawSky, skyAt } from '../art/sky.js';
import { bakeSolids, fakeWall } from '../art/terrain.js';
import { propArt, PROPS } from '../art/props.js';
import { wallArt, platArt, ladderArt } from '../art/rooms.js';
import { sprite, makeCanvas } from '../art/paint.js';
import { arm, gift, GIFT_VALUE, item, bang } from '../art/gear.js';
import { sheet } from '../art/sheets.js';
import { C, mix } from '../art/palette.js';
import { write, bubble, textScale } from '../core/text.js';
import { hintKey, input } from '../core/input.js';
import { Foe } from './foes.js';
import { drawShot } from './arms.js';
import { ARMS, GUNS } from '../data/stuff.js';
import { lineHit } from './java.js';
import { Birds } from './birds.js';
import {
        feel, isLow, quiet, show } from './rage.js';
import { embers } from '../art/storm.js';

const drawn = new Map();
const faded = new Map();
/** Decor that must not be taken for an obstacle: the same picture, farther and calmer. */
function fade(cv) {
  if (!faded.has(cv)) {
    const c = makeCanvas(cv.width, cv.height), cx = c.getContext('2d');
    cx.drawImage(cv, 0, 0);
    cx.globalCompositeOperation = 'source-atop';
    cx.globalAlpha = 0.58;
    cx.fillStyle = '#36457c';
    cx.fillRect(0, 0, c.width, c.height);
    faded.set(cv, c);
  }
  return faded.get(cv);
}
/** Lettering of signs without half-transparent edges: blown up three times they would look like soap. */
function letters(s, color) {
  const cv = makeCanvas(s.length * 10 + 6, 17), cx = cv.getContext('2d', { willReadFrequently: true });
  cx.font = '12px mmr';
  cx.fillText(s, 1, 12);
  const im = cx.getImageData(0, 0, cv.width, cv.height);
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0;
  cx.putImageData(im, 0, 0);
  cx.globalCompositeOperation = 'source-in';
  cx.fillStyle = color;
  cx.fillRect(0, 0, cv.width, cv.height);
  return cv;
}
/** Names of the buttons on the screen of a phone. */
const BUTTONS = { jump: 'Прыжок', fire: 'Огонь', use: 'Действие', dash: 'Рывок', slide: 'Скользи', ult: 'Приём', low: 'Присесть',
  up: 'палец вверх',
  down: 'палец вниз' };
/** Prop picture with its lettering; the text needs the font, so it is added once after painting. */
function picture(p) {
  const cv = propArt(p.name, p.o);
  if (!drawn.has(cv)) {
    drawn.set(cv, 1);
    const list = PROPS[p.name].text?.(p.o) || [];
    const cx = cv.getContext('2d');
    for (const [s, x, y, c] of list) cx.drawImage(letters(s, c), x - 1, y - 12);
  }
  return p.dim ? fade(cv) : cv;
}
const crackArt = (w, h) => sprite(`crack${w}x${h}`, w, h, q => {
  q.r(0, 0, w, h, '#4a5072');
  for (let y = 0; y < h; y += 12) for (let x = -(y / 12 % 2) * 9; x < w; x += 18) q.r(x + 1, y + 1, 16, 10, hash(x,
    y) < 0.5 ? '#5a618a' : '#525980').r(x + 1, y + 1, 16, 1, '#7a83ad');
  let x = w / 2;
  for (let y = 0; y < h; y += 3) { const n = hash(y, w) * 6 - 3; q.l(x, y, x + n, y + 3, C.line, 2); if (hash(y, 3) < 0.4) q.l(x, y,
    x + (hash(y, 5) - 0.5) * w, y + 10, C.line); x = clamp(x + n, 4, w - 4); }
});

export class World {
  constructor(host, level) {
    Object.assign(this, { host, level, t: 0, foes: [], shots: [], items: [], bits: [], pops: [], fx: [], marks: [], prints: [],
      heroes: [], npcs: [], timers: [], nextId: 1,
      hold: 0, slow: 1, shaking: 0, flashK: 0, redness: 0, wind: level.wind, cam: { x: 0, y: 0, look: 0 }, near: null,
        bag: save.bag, bosses: [], rage: 0, beat: 0, bolt: 0 });
    level.world = this;
    this.dust = level.ground ? C.white : '#8a90b0';
    this.soft = !level.ground;
    this.chunks = level.endless ? [] : bakeSolids(level);
    level.solids.filter(s => s.crack).forEach(s => { s.ghost = true; });
    for (const f of level.foes) this.spawn(f.kind, f.x, f.y, f.o);
    for (const i of level.items) this.put(i);
    this.uses = level.uses;
    this.birds = level.birds ? new Birds(level, level.birds) : null;
    this.zones = level.zones.map(z => ({ ...z }));
    for (const n of level.npcs) this.npcs.push(this.makeNpc(n));
  }
  get me() { return this.heroes[0]; }
  makeNpc(n) {
    return { dir: -1, t: rnd(9), rest: rnd(3), frame: 'idle', w: 20, h: 60, say: '', sayT: 0, ...n,
      sheet: n.sheet === null ? null : sheet(n.sheet
      || n.id) };
  }
  spawn(kind, x, y, o) { const f = new Foe(this, kind, x, y, o); this.foes.push(f); return f; }
  put(i) {
    const o = { ...i, vx: i.vx || 0, vy: i.vy || 0, t: rnd(6), age: 0, w: 12, h: 12 };
    if (i.kind === 'gift') o.gift = i.id;
    this.items.push(o);
    return o;
  }
    stat(k, n) { save.stats[k] = (save.stats[k] || 0) + n; }
  later(t, fn) { this.timers.push({ t, fn }); }

  // ---- physics -----------------------------------------------------------------------------------
  blocked(x, y, w, h, skip) {
    for (const s of this.level.solids) if (s !== skip && !s.off && x + w / 2 > s.x && x - w / 2 < s.x + s.w && y - 0.5 > s.y
      && y - h < s.y + s.h) return s;
    return null;
  }
  /** One step of a body. What is very fast goes in several short steps, otherwise it would fly through a thin wall. */
  move(e, dt) {
    if (e.on && (e.on.dx || e.on.dy)) { e.x += e.on.dx; e.y += e.on.dy; }
    const n = Math.min(12, Math.max(1, Math.ceil(Math.abs(e.vx) * dt / 12)));
    let hit = 0;
    for (let i = 0; i < n; i++) { this.step(e, dt / n); hit ||= e.hitX; }
    e.hitX = hit;
  }
  step(e, dt) {
    const hw = e.w / 2, L = this.level, was = e.onGround;
    e.hitX = 0;
    let nx = e.x + e.vx * dt;
    for (const s of L.solids) {
      if (s.off || e.y <= s.y + 0.01 || e.y - e.h >= s.y + s.h - 0.01 || nx + hw <= s.x || nx - hw >= s.x + s.w) continue;
      if (was && e.y - s.y <= 10 && !this.blocked(nx, s.y, e.w, e.h, s)) { e.y = s.y; continue; }
      const left = e.x < s.x + s.w / 2;
      nx = left ? s.x - hw : s.x + s.w + hw;
      e.hitX = left ? 1 : -1;
      if (e.vx * e.hitX > 0) e.vx = 0;
    }
    e.x = clamp(nx, hw + 2, L.w - hw - 2);
    let ny = e.y + e.vy * dt;
    e.onGround = false; e.onPlat = false; e.on = null; e.hitY = 0;
    if (e.vy >= 0) {
      let best = Infinity, on = null, plat = false;
      for (const s of L.solids) if (!s.off && e.x + hw > s.x + 0.01 && e.x - hw < s.x + s.w - 0.01 && e.y <= s.y + 1 && ny >= s.y
        && s.y < best) { best = s.y; on = s; }
      if (!(e.drop > 0) && !e.noPlat) for (const p of L.plats) if (!p.off && e.x + hw * 0.7 > p.x && e.x - hw * 0.7 < p.x + p.w
        && e.y <= p.y + 2.5 + Math.abs(p.dy) && ny >= p.y - 0.01 && p.y < best) { best = p.y; on = p; plat = true; }
      if (L.ground) {
        const g = L.groundAt(e.x), reach = was ? 7 + Math.abs(e.vx) * dt * 1.6 : 0;
        if ((ny >= g || (was && g - e.y <= reach && best === Infinity)) && g <= best) { best = g; on = null; plat = false; }
      }
      if (best < Infinity) { ny = best; e.vy = 0; e.onGround = true; e.on = on; e.onPlat = plat; }
    } else {
      for (const s of L.solids) if (!s.off && e.x + hw > s.x + 0.01 && e.x - hw < s.x + s.w - 0.01 && e.y - e.h >= s.y + s.h - 1
        && ny - e.h < s.y + s.h) { ny = s.y + s.h + e.h; e.vy = 0; e.hitY = 1; }
    }
    e.y = ny;
  }
  ladderAt(x, y) { return this.level.ladders.find(l => !l.off && x > l.x - 5 && x < l.x + l.w + 5 && y > l.y - 4 && y < l.y + l.h); }
  solidAt(x, y) {
    if (this.level.ground && y > this.level.groundAt(x)) return true;
    for (const s of this.level.solids) if (!s.off && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s;
    return false;
  }
  clear(x0, y0, x1, y1) {
    const n = Math.ceil(dist(x0, y0, x1, y1) / 9);
    for (let i = 1; i < n; i++) if (this.solidAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    return true;
  }

  // ---- targets and damage ------------------------------------------------------------------------
  targets(team) {
    const list = team === 'foe' ? [] : [...this.foes.filter(f => !f.dead), ...this.bosses.filter(b => !b.dead && !b.away)];
    for (const h of this.heroes) if (!h.gone && h.team !== team && !(team === 'ally' && h.team === 'hero')) list.push(h);
    return list;
  }
  nearestHero(x, y) {
    let best = null, d0 = 1e9;
    for (const h of this.heroes) if (!h.gone && !h.hidden) { const d = dist(x, y, h.x, h.y); if (d < d0) { d0 = d; best = h; } }
    return best;
  }
  nearestFoe(me) {
    let best = null, d0 = 420;
    for (const f of this.foes) if (f !== me && !f.dead && !(f.charm > 0)) { const d = dist(me.x, me.y, f.x, f.y); if (d < d0) { d0 = d;
      best = f; } }
    return best;
  }
  damage(f, dmg, o = {}) {
    if (f.dead || f.gone) return;
    if (f.hurt && f.info) { this.hitHero(f, dmg, o); return; }
    if (f.strike) { f.strike(dmg, o); return; }
    if (this.host.remoteFoes) { this.host.remoteFoes(f, dmg, o); return; }
    if (f.kind === 'beetle' && o.x !== undefined && !o.sharp && !o.blast && (o.x - f.x) * f.dir > 6) {
      this.sfx('block', f.x); this.pop(f.x + f.dir * 20, f.y - 40, 'броня', '#a9e8ff'); this.puff(f.x + f.dir * 22, f.y - 18, 4,
        '#bfe9f7', 90);
      return;
    }
    f.hp -= dmg;
    f.flash = 1;
    f.soft = f.kind === 'mine' ? f.soft : false;
    if (f.st === 'idle' && f.kind === 'bat') f.go('fly');
    if (o.kick && !f.d.heavy) { const k = Math.sign(f.x - (o.x ?? f.x)) || 1; f.vx += k * o.kick; f.vy -= o.kick * 0.35; }
    if (o.slow) f.slow = Math.max(f.slow, o.slow);
    if (o.burn) { f.burn = Math.max(f.burn, o.burn); f.burner = o.owner; }
    if (o.stun) f.stun = Math.max(f.stun, o.stun);
    if (o.ice) f.ice = Math.max(f.ice, o.ice);
    if (o.charm) { f.charm = o.charm; this.pop(f.x, f.y - f.h - 12, '@Override', '#ffd27a'); }
    this.number(f, dmg);
    if (o.owner?.charge && !o.pet) o.owner.charge(dmg * 0.4);
    if (!o.quiet) this.sfx('hit', f.x);
    if (f.hp <= 0) this.kill(f, o);
  }
  hitHero(h, dmg, o) { h.lastBy = o.owner; h.hurt(dmg, o.x, o.owner?.name || '', null, o); }
  /** A blow that carries its victim to the very wall, whichever way it was thrown. */
  hurl(f, dir, dmg, owner) {
    if (f.dead || f.gone) return;
    if (f.info) { if (!f.remote) f.flung = { dir, t: 0.9 }; return; }
    if (f.slam) f.fling = { dir, t: 4, dmg, owner, v: 900 };
  }
  carry(f, dt) {
    const g = f.fling, half = f.w / 2 + 6, [x0, x1] = f.box ? [f.box.x0, f.box.x1] : [0, this.level.w];
    g.t -= dt;
    f.vx = g.dir * g.v;
    f.vy = f.fly ? 0 : Math.min(60, f.vy);
    this.move(f, dt);
    if (Math.random() < 0.8) this.bit(f.x - g.dir * 14, f.y - rnd(f.h), -g.dir * rnd(60, 200), rnd(-40, 40), pick(['#8fe8ff', C.white,
      '#5aa7f2']), rnd(0.2, 0.5), pick([2, 3]));
    if (!f.hitX && f.x < x1 - half && f.x > x0 + half && g.t > 0) return;
    f.fling = null;
    f.vx = -g.dir * 70;
    this.shake(0.7);
    this.sfx('boom', f.x);
    this.fx.push({ kind: 'ring', x: f.x + g.dir * f.w / 2, y: f.y - f.h / 2, r: 80, t: 0, life: 0.35, c: '#8fe8ff' });
    this.puff(f.x + g.dir * f.w / 2, f.y - f.h / 2, 22, '#bfe9f7', 210);
    f.slam();
    this.damage(f, g.dmg, { owner: g.owner, sharp: true, stun: 1.2 });
  }
  /** Many small hits on one enemy melt into a single growing number. */
  number(f, dmg) {
    const p = f.numb;
    if (p && p.life > 0.45) { p.sum += dmg; p.text = String(Math.max(1, Math.round(p.sum))); p.life = 0.8; p.k = Math.min(1.5,
      1 + p.sum / 90); } else {
      f.numb = this.pop(f.x + rnd(-8, 8), f.y - f.h - 10, String(Math.max(1, Math.round(dmg))), dmg > 30 ? C.lemon : C.white,
        dmg > 30 ? 1.3 : 1);
      f.numb.sum = dmg;
    }
  }
  kill(f, o) {
    f.dead = true;
    this.sfx('kill', f.x);
    this.stop(0.04);
    this.shake(0.12);
    this.puff(f.x, f.y - f.h / 2, 18, f.kind === 'beetle' ? '#7fdcff' : f.kind === 'crow' ? '#3a3a58' : C.white, 130);
    f.fallen?.(this);
    if (!f.barren) this.loot(f.x, f.y - f.h / 2, f.d.loot);
    this.host.onKill?.(f, o);
  }
  loot(x, y, n) {
    for (let i = 0; i < n; i++) this.put({ kind: 'gift', id: Math.random() < 0.12 ? 2 : Math.random() < 0.3 ? 1 : 0, x, y, vx: rnd(-110,
      110), vy: rnd(-260, -120), fall: true });
    if (Math.random() < 0.13) this.put({ kind: 'heart', id: 'heart', x, y, vx: rnd(-60, 60), vy: -200, fall: true });
  }
  shot(o) { const s = { t: 0, max: o.life, hits: new Map(), pierce: 0, ...o }; this.shots.push(s); this.host.onShot?.(s); return s; }
  boom(x, y, r, dmg, team, o = {}) {
    this.sfx('boom', x);
    this.shake(0.55);
    this.fx.push({ kind: 'boom', x, y, r, t: 0, life: 0.42 });
    for (let i = 0; i < 26; i++) { const a = rnd(TAU), v = rnd(60, 260); this.bit(x, y, Math.cos(a) * v, Math.sin(a) * v - 40,
      pick([C.lemon, '#ff9a4a', '#ffe9a0', C.mist]), rnd(0.3, 0.8), pick([2, 3, 4]), 260); }
    const near = f => dist(x, y, f.x, f.y - f.h / 2) < r + f.w / 2;
    if (dmg > 0) {
      for (const f of this.targets(team === 'all' ? 'nobody' : team)) if (near(f)) {
        if (f.info) { f.lastBy = o.owner; f.hurt(dmg, x, o.name || 'Взрыв'); } else this.damage(f, dmg, { x, y, kick: 260, blast: true,
          owner: o.owner });
      }
    }
    for (const s of this.level.solids) if (s.crack && !s.off && x + r > s.x && x - r < s.x + s.w && y + r > s.y
      && y - r < s.y + s.h) this.breakWall(s);
    for (const f of this.foes) if (f.kind === 'mine' && !f.dead && f.st === 'idle' && near(f)) f.go('lit');
    this.noise?.(x, y, 460, o.owner);
  }
  breakWall(s) {
    s.off = true;
    this.sfx('boom', s.x);
    for (let i = 0; i < 40; i++) this.bit(s.x + rnd(s.w), s.y + rnd(s.h), rnd(-160, 160), rnd(-220, 60), pick(['#5a618a', '#7a83ad',
      '#4a5072']), rnd(0.5, 1.1), pick([3, 4, 5]), 620);
    s.onBreak?.(this);
  }
  fallen(h, why) { this.host.onDeath?.(h, why); }

  // ---- small effects -----------------------------------------------------------------------------
  sfx(name, x, rate = 1, vol = 1) {
    const mid = this.cam.x + view.vw / 2, d = x === undefined ? 0 : (x - mid) / view.vw;
    if (Math.abs(d) < 1.3) sfx(name, { rate, vol: vol * clamp(1.25 - Math.abs(d), 0, 1), pan: clamp(d, -0.7, 0.7) });
  }
  /** The recorded voice of a hero, heard from the place where the hero stands. */
  clip(name, x) {
    const d = (x - this.cam.x - view.vw / 2) / view.vw;
    if (Math.abs(d) < 1.3) clip(name, { vol: clamp(1.3 - Math.abs(d), 0, 1), pan: clamp(d, -0.6, 0.6) });
  }
  bit(x, y, vx, vy, c, life = 0.5, s = 2, g = 0) { if (this.bits.length < 520) this.bits.push({ x, y, vx, vy, c, life, max: life, s, g }); }
  puff(x, y, n, c, v) { for (let i = 0; i < n; i++) { const a = rnd(TAU); this.bit(x + rnd(-5, 5), y + rnd(-4, 2), Math.cos(a) * rnd(v),
    Math.sin(a) * rnd(v) * 0.7 - v * 0.3, c, rnd(0.25, 0.6), pick([2, 2, 3]), 180); } }
  pop(x, y, text, c = C.white, k = 1) { const p = { x, y, text, c, k, life: 0.95 }; this.pops.push(p);
    if (this.pops.length > 26) this.pops.shift(); return p; }
  mark(f, text) { f.markT = 0.6; f.mark = text; }
  shake(k) { this.shaking = Math.min(1, this.shaking + k); }
  stop(t) { this.hold = Math.max(this.hold, t); }
  flash(k) { if (save.settings.flash) this.flashK = Math.max(this.flashK, k); }
  print(x, y) { this.prints.push({ x: Math.round(x), y: Math.round(y), t: this.t }); if (this.prints.length > 140) this.prints.shift(); }
  shadow(x, y, r, fly) { this.shade ||= []; this.shade.push([x, y, r, fly]); }

  // ---- frame -------------------------------------------------------------------------------------
  update(dt, controls) {
    if (this.hold > 0) { this.hold -= dt; dt *= 0.06; }
    dt *= this.slow;
    this.t += dt;
    this.shaking = Math.max(0, this.shaking - dt * 1.7);
    this.flashK = Math.max(0, this.flashK - dt * 2);
    this.redness = Math.max(0, this.redness - dt * 1.6);
    this.movers();
    this.heroes.forEach((h, i) => h.update(dt, h.brain ? h.brain(this, h, dt) : i === 0 ? controls : h.ctl));
    const mid = this.cam.x + view.vw / 2, midY = this.cam.y + view.vh / 2;
    for (const f of this.foes) if (this.awake || f.fling || (Math.abs(f.x - mid) < view.vw / 2 + 170
      && Math.abs(f.y - midY) < view.vh / 2 + 260)) f.update(this, dt);
    for (const b of this.bosses) b.update(this, dt);
    for (const f of [...this.foes, ...this.bosses]) if (f.markT > 0) f.markT -= dt; // by the clock of the game, not by frames
    this.supply(dt);
    this.foes = this.foes.filter(f => !f.dead);
    for (const n of this.npcs) { n.t += dt; n.sayT -= dt; n.tick?.(this, n, dt); if (n.route && !n.away) this.stroll(n, dt); }
    this.updateShots(dt);
    this.updateItems(dt);
    for (const b of this.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 1 - dt * 1.5; }
    this.bits = this.bits.filter(b => b.life > 0);
    for (const p of this.pops) { p.life -= dt; p.y -= dt * (p.life > 0.6 ? 46 : 14); }
    this.pops = this.pops.filter(p => p.life > 0);
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter(f => f.t < f.life);
    const due = this.timers.filter(t => (t.t -= dt) <= 0);
    if (due.length) { this.timers = this.timers.filter(t => t.t > 0); due.forEach(t => t.fn()); }
    const me = this.me;
    if (me && !me.gone) {
      for (const z of this.zones) {
        const inn = me.x > z.x && me.x < z.x + z.w && me.y > z.y && me.y - me.h < z.y + z.h;
        if (inn && !z.in && !z.done && (!z.if || z.if())) { z.in = true; if (z.once) z.done = true; z.fn(this, me); }
        if (!inn) z.in = false;
      }
      this.findUse(me);
    }
    this.birds?.update(this, dt);
    this.level.tick?.(this, dt);
    feel(this, dt);
    this.camera(dt);
  }
    /** Residents have small routines: `route(hour)` is the stretch where they are now. They walk, stop, and wait for the hero. */
  stroll(n, dt) {
    const me = this.me, near = me && Math.abs(me.x - n.x) < 100 && Math.abs(me.y - n.y) < 90;
    if (near || n.talking || this.speech || (n.rest -= dt) > 0) { n.frame = 'idle'; return; }
    const [a, b] = n.route(this.host.hour ?? 18);
    if (!(n.goal >= a && n.goal <= b)) n.goal = rnd(a, b);
    const d = n.goal - n.x;
    if (Math.abs(d) < 2) { n.frame = 'idle'; n.rest = rnd(1.5, 5); n.goal = rnd(a, b); return; }
    n.dir = Math.sign(d);
    n.x += n.dir * Math.min(Math.abs(d), 32 * dt);
    n.y = this.level.groundAt(n.x);
    n.frame = `run_${Math.floor(n.t * 5) % 4 + 1}`;
  }
  /** Platforms that follow a path; whoever stands on one is carried by World.move. */
  movers() {
    for (const p of this.level.plats) if (p.path) { const [x, y] = p.path(this.t); p.dx = x - p.x; p.dy = y - p.y; p.x = x; p.y = y; }
  }
  get fight() { return this.bosses.find(b => b.shown && !b.dead); }
  findUse(me) {
    let best = null, d0 = 1e9;
    for (const u of this.uses) {
      if (u.off || (u.if && !u.if())) continue;
      const dx = Math.abs(u.x - me.x), dy = Math.abs(u.y - me.y);
      if (dx < u.r && dy < (u.ry || 46) && dx + dy * 0.6 + (u.look ? 14 : 0) < d0) { best = u; d0 = dx + dy * 0.6 + (u.look ? 14 : 0); }
    }
    for (const n of this.npcs) if (n.talk && !n.away) { const d = Math.abs(n.x - me.x); if (d < 46 && Math.abs(n.y - me.y) < 40
      && d < d0) { best = { x: n.x, y: n.y, label: n.verb || 'поговорить', fn: n.talk, npc: n }; d0 = d; } }
    for (const i of this.items) if (i.kind === 'arm' && dist(i.x, i.y, me.x, me.y - 20) < 40 && d0 > 20) { best = { x: i.x, y: i.y + 14,
      label: `взять: ${i.label}`, fn: () => this.grabArm(i, me, true), arm: i }; d0 = 20; }
    this.near = me.lock > 0 || me.hidden ? null : best;
  }
  grabArm(i, h, force) {
    if (i.taken || (!force && h.slots[1] && h.slots[2] && !h.slots.some(s => s?.kind === i.id))) return;
    i.taken = true;
    if (force) h.bare = false;
    const old = h.take(i.id, i.ammo);
    this.sfx('take', h.x);
    this.pop(h.x, h.y - 86, i.label, C.lemon, 1.1);
    if (old) this.host.dropArm?.(this, old, h);
    this.host.onArm?.(i, h);
  }

  /** Boss fights never leave the hero empty-handed: a new weapon lands every dozen seconds. */
  supply(dt) {
    const a = this.level.arena;
    if (!a || !this.bosses.some(b => b.shown && !b.dead)) return;
    this.supplyT = (this.supplyT ?? 3) - dt;
    if (this.supplyT > 0 || this.items.filter(i => i.kind === 'arm').length > 1) return;
    this.supplyT = 11;
    const id = pick(a.guns || GUNS), x = rnd(a.x0 + 60, a.x1 - 60);
    this.put({ kind: 'arm', id, ammo: ARMS[id].mag, label: ARMS[id].name, x, y: a.ceil + 20, fall: true, key: -1 });
    if (Math.random() < 0.55) this.put({ kind: 'heart', id: 'heart', x: rnd(a.x0 + 60, a.x1 - 60), y: a.ceil + 20, fall: true });
    this.puff(x, a.ceil + 24, 12, C.lemon, 90);
  }
  updateShots(dt) {
    for (const s of this.shots) {
      s.t += dt;
      s.life -= dt;
      if (s.still) {
        if (s.life <= 0 || this.targets(s.team).some(f => dist(f.x, f.y - f.h / 2, s.x, s.y) < 40)) { s.life = 0; this.boom(s.x, s.y - 4,
          s.blast, s.dmg * 1.6, s.team, { owner: s.owner }); }
        continue;
      }
      if (s.back && s.t > (s.turn || 0.5) && s.owner) {
        const o = s.owner, a = Math.atan2(o.y - 34 - s.y, o.x - s.x), v = Math.min(640, 360 + s.t * 160);
        s.vx = damp(s.vx, Math.cos(a) * v, 7, dt); s.vy = damp(s.vy, Math.sin(a) * v, 7, dt); s.home = true;
        if (dist(o.x, o.y - 34, s.x, s.y) < 24) { s.life = 0; s.caught = true; continue; }
      }
      s.steer?.(this, s, dt);
      s.vy += (s.g || 0) * dt;
      const n = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy) * dt / 9));
      for (let i = 0; i < n && s.life > 0; i++) {
        const px = s.x, py = s.y;
        s.x += s.vx * dt / n; s.y += s.vy * dt / n;
        if (!s.ghost && !s.home) { const wall = this.solidAt(s.x, s.y); if (wall) { this.shotWall(s, wall, px, py); if (s.life <= 0
          || s.still) break; } }
        this.shotHits(s);
      }
      if (s.sweep) for (const q of this.shots) if (q.team !== s.team && q !== s && q.life > 0 && !q.iron && dist(q.x, q.y, s.x,
        s.y) < s.r + q.r + 12) { q.life = 0; this.puff(q.x, q.y, 5, C.lemon, 80); this.sfx('block', q.x); }
      if (s.life <= 0 && !s.spent && !s.caught) this.shotEnd(s);
      if (!this.level.inside(s.x, clamp(s.y, 0, this.level.h))) s.life = 0;
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }
  shotWall(s, wall, px, py) {
    if (wall.crack && s.breaks) { this.breakWall(wall); }
    if (s.mine) { s.x = px; s.y = py; s.still = true; s.vx = s.vy = 0; this.sfx('beep', s.x); return; }
    if (s.bounce > 0) {
      s.bounce--;
      const flipX = this.solidAt(s.x, py), flipY = this.solidAt(px, s.y), k = s.soft ? 0.5 : 1;
      if (flipX || !flipY) s.vx *= -k;
      if (flipY || !flipX) s.vy *= -k;
      s.x = px; s.y = py;
      if (!s.soft) { this.puff(px, py, 4, s.c || C.white, 90); this.sfx('skate', px, 1.2, 0.5); s.hits.clear(); }
      return;
    }
    s.life = 0; s.spent = true;
    if (s.fling) { this.fx.push({ kind: 'ring', x: px, y: py, r: 54, t: 0, life: 0.3, c: '#8fe8ff' }); this.sfx('drop', px);
      this.shake(0.3); }
    if (s.blast) this.boom(px, py, s.blast, s.dmg, s.team, { owner: s.owner, name: s.name }); else { this.puff(px, py, 5, s.c
      || (s.kind === 'mandarin' ? '#f29a2e' : C.white), 80); if (s.kind === 'snow') this.sfx('splat', px, 1, 0.5); }
    if (s.rain || s.vacuum || s.fork) lineHit(this, s, null);
  }
  shotHits(s) {
    for (const f of this.targets(s.team)) {
      if (f === s.skip || f.y < s.y - s.r || f.y - f.h > s.y + s.r || Math.abs(f.x - s.x) > f.w / 2 + (s.rw || s.r)) continue;
      const seen = s.hits.get(f);
      if (seen !== undefined && !(s.rehit && s.t - seen > s.rehit)) continue;
      if (f.info && (f.inv > 0 || f.hidden)) continue;
      s.hits.set(f, s.t);
      if (s.bomb) { s.life = 0; return; }
      const o = { x: s.x - s.vx * 0.05, y: s.y, kick: s.kick, slow: s.slow, burn: s.burn, ice: s.freeze, charm: s.charm, sharp: s.sharp,
        owner: s.owner, pet: s.pet, kind: s.kind, stun: s.hold, hold: s.hold };
      if (s.blast && !s.mine) { s.life = 0; s.spent = true; this.boom(s.x, s.y, s.blast, s.dmg, s.team, { owner: s.owner, name: s.name });
        return; }
      if (f.info && s.team === 'foe') f.hurt(s.dmg, s.x - s.vx, s.name || 'Снаряд'); else this.damage(f, s.dmg, o);
      if (s.kind === 'word') lineHit(this, s, f);
      if (s.hold && f.info && !f.remote) f.slowT = s.hold;
      if (s.fling) this.hurl(f, Math.sign(s.vx) || 1, s.dmg * 0.8, s.owner);
      this.puff(s.x, s.y, 4, s.c || C.white, 90);
      if (s.pierce-- <= 0) { s.life = 0; s.spent = true; return; }
    }
  }
  shotEnd(s) {
    if (s.bomb === 'petard') { this.boom(s.x, s.y, 76, 42, s.team, { owner: s.owner }); this.noise?.(s.x, s.y, 700, s.owner, true); }
    if (s.bomb === 'frost') {
      this.sfx('freeze', s.x); this.fx.push({ kind: 'ring', x: s.x, y: s.y, r: 110, t: 0, life: 0.5, c: '#bfe9f7' });
      for (const f of this.targets(s.team)) if (dist(f.x, f.y - f.h / 2, s.x, s.y) < 116) { if (f.info) f.slowT = 3; else this.damage(f,
        8, { ice: 3, owner: s.owner, sharp: true }); }
      this.onFrost?.(s.x, s.y);
      this.puff(s.x, s.y, 26, '#bfe9f7', 190);
    }
    if (s.blast && !s.mine) this.boom(s.x, s.y, s.blast, s.dmg, s.team, { owner: s.owner, name: s.name });
  }

  updateItems(dt) {
    const me = this.me;
    for (const i of this.items) {
      i.age += dt;
      if (i.fall && !i.pull) {
        i.vy = Math.min(420, i.vy + 700 * dt);
        const vy = i.vy;
        this.move(i, dt);
        if (i.onGround) { i.vy = vy > 90 ? -vy * 0.42 : 0; i.vx *= 0.72; }
      }
      for (const h of this.heroes) {
        if (h.gone || h.remote) continue;
        const d = dist(i.x, i.y, h.x, h.y - 26), reach = i.kind === 'gift' ? Math.max(52, h.st.magnet) : 0;
        if (d < reach && i.age > 0.35) i.pull = h;
        if (i.pull === h) { const v = 260 + i.age * 120, a = Math.atan2(h.y - 26 - i.y, h.x - i.x); i.x += Math.cos(a) * v * dt;
          i.y += Math.sin(a) * v * dt; }
        if (d < (i.kind === 'gift' ? 26 : 24) + (h.crouch ? 6 : 0) && i.age > 0.25 && !i.taken) this.collect(i, h);
      }
    }
    this.items = this.items.filter(i => !i.taken && i.y < this.level.h + 80);
    return me;
  }
  collect(i, h) {
    if (i.kind === 'arm') { if (!i.wait) this.grabArm(i, h, false); return; }
    if (i.kind === 'heart' && h.hp >= h.maxHp && !i.gold) return;
    i.taken = true;
    if (i.kind === 'gift') {
      const n = GIFT_VALUE[i.gift] * h.st.double * (this.host.giftK || 1);
      this.host.onGift?.(n, h, i);
      this.pop(i.x, i.y - 8, `+${n}`, ['#ff9a9a', '#a9c8ff', C.lemon, C.glow][i.gift]);
      this.sfx(i.gift === 2 ? 'gold' : 'gift', i.x, 1 + Math.min(0.6, (this.combo = this.t - (this.lastGift || 0) < 0.9 ? (this.combo
        || 0) + 0.06 : 0)));
      this.lastGift = this.t;
      this.puff(i.x, i.y, 7, C.lemon, 90);
    } else if (i.kind === 'heart') h.heal(i.gold ? 999 : 20);
    else if (i.kind === 'use') { this.bag[i.id] = (this.bag[i.id] || 0) + (i.n || 1); this.pop(i.x, i.y - 10, `+ ${i.label || ''}`,
      C.glow); this.sfx('take', i.x); this.host.onUse?.(i); } else this.host.onItem?.(i, h);
    i.onTake?.(this, h);
  }

  camera(dt) {
    const me = this.camTo || this.me, L = this.level, c = this.cam, { vw, vh } = view;
    if (!me) return;
    c.look = damp(c.look, this.camTo ? 0 : me.dir * 34 + clamp((me.vx || 0) * 0.16, -40, 40), 2.6, dt || 1);
    // In a boss fight the picture leans towards the boss so that both stay in sight.
    const foe = this.camTo ? null : this.fight, lean = foe ? clamp((foe.x - me.x) * 0.45, -vw * 0.27, vw * 0.27) : c.look;
    // While people talk they stand above the window, not behind it.
    const speech = this.speech && !(view.touch && view.portrait);
    const share = speech ? 0.54 : view.touch && !view.portrait ? 0.64 : L.ground ? 0.8 : 0.72, low = L.h - vh + (speech ? 150 : 0);
    const tx = me.x + lean - vw / 2, duck = me.ctl?.down && me.onGround ? 24 : 0;
    const ty = L.h <= vh && !speech ? (L.h - vh) / (L.ground || L.sky ? 1 : 2) : clamp(me.y - vh * share + duck, Math.min(0, low),
      Math.max(0,
      low));
    const first = c.cold === undefined;
    c.cold = 0;
    c.x = first ? tx : damp(c.x, tx, this.camTo?.slow || 7, dt);
    c.y = first ? ty : damp(c.y, ty, !me.onGround && me.vy > 240 ? 12 : me.onGround || me.climb || speech ? 6 : 3.2, dt);
    c.x = L.w <= vw ? (L.w - vw) / 2 : clamp(c.x, 0, L.w - vw);
  }

  draw(st, hour, real) {
    const L = this.level, k = save.settings.shake * this.shaking ** 2 * 7;
    const cx0 = this.cam.x + (k ? Math.sin(real * 71) * k : 0), cy0 = this.cam.y + (k ? Math.cos(real * 83) * k : 0);
    const { rage } = this, sky = skyAt(hour, rage), dark = L.sky && L.sky !== 'cave' && L.sky !== 'mine' ? sky.dark : 1;
    // Light of the fires on everything, a knock of light with every beat, and for an instant the white of the lightning.
    let amb = L.amb ? mix(L.amb, '#c0705c', rage * 0.5) : sky.amb;
    if (rage && !quiet()) amb = mix(mix(amb, '#ffb08a', rage * this.beat * 0.2), '#f6eeff', this.bolt * 0.65);
    st.begin(cx0, cy0, amb);
    if (L.sky) drawSky(st.sky.cx, { set: L.sky, h: hour, t: real, camX: st.x, camY: st.y - (L.skyY || 0), glitch: this.host.glitch || 0,
      rage,
      bolt: this.bolt, bolts: this.bolts, giant: this.fight?.giant });
    else { st.sky.cx.fillStyle = L.bg; st.sky.cx.fillRect(0, 0, view.vw + 2, view.vh + 2); }
    const cx = st.back.cx, fr = st.front.cx, x0 = st.x - 4, x1 = st.x + view.vw + 6, y0 = st.y - 4, y1 = st.y + view.vh + 6;
    const inView = o => o.x < x1 && o.x + o.w > x0 && o.y < y1 && o.y + (o.h || 20) > y0;
    this.dark = dark;
    this.shade = [];
    for (const w of L.walls) if (inView(w)) cx.drawImage(wallArt(w.style, w.w, w.h), w.x, w.y);
    const prop = (c, p) => {
      if (!inView(p) || p.off) return;
      const im = picture(p);
      if (p.flip) { c.save(); c.translate(p.x + p.w, p.y); c.scale(-1, 1); c.drawImage(im, 0, 0); c.restore(); } else c.drawImage(im, p.x,
        p.y);
      p.d.anim?.(c, p.x, p.y, real, p.o, this);
      for (const [lx, ly, r, col, q, when] of p.d.lights || []) {
        const kk = when === 'night' ? q * dark : q, X = p.x + (p.flip ? p.w - lx : lx);
        st.light(X, p.y + ly, r, col, kk);
        if (r < 140) st.glow(X, p.y + ly, r * 0.45, col, kk * 0.22);
      }
    };
    for (const p of L.props) if (p.z < 1) prop(cx, p);
    for (const l of L.ladders) if (!l.off && inView(l)) cx.drawImage(ladderArt(l.style, l.h), l.x, l.y);
    for (const p of L.plats) if (!p.off && p.style !== 'none' && inView({ ...p, h: 20 })) { const im = platArt(p.style, p.w);
      if (im) cx.drawImage(im, Math.round(p.x), Math.round(p.y) - 1); }
    for (const c of this.chunks) if (c.x < x1 && c.x + c.cv.width > x0) { const sy = clamp(y0, 0, L.h), h = clamp(y1, 0, L.h) - sy;
      if (h > 0) cx.drawImage(c.cv, 0, sy, c.cv.width, h, c.x, sy, c.cv.width, h); }
    // During a talk the picture may go lower than the level: there is only darkness of the foundation.
    if (!L.endless && y1 > L.h) { cx.fillStyle = '#191420'; cx.fillRect(Math.floor(x0), L.h - 1, Math.ceil(x1 - x0) + 2,
      Math.ceil(y1 - L.h) + 4); }
    L.paintGround?.(cx, x0, x1, st);
    for (const s of L.solids) if (s.crack && !s.off && inView(s)) cx.drawImage(crackArt(s.w, s.h), s.x, s.y);
    for (const s of L.solids) if (s.gate && !s.off && inView(s)) this.drawGate(cx, s);
    for (const p of L.props) if (p.z === 1) prop(cx, p);
    for (const p of this.prints) { const a = 1 - (this.t - p.t) / 22; if (a > 0 && p.x > x0 && p.x < x1) { cx.globalAlpha = a * 0.5;
      cx.fillStyle = C.mist; cx.fillRect(p.x - 3, p.y, 5, 2); } }
    cx.globalAlpha = 1;
    for (const [x, y, r, col, q, when] of L.lights) st.light(x, y, r, col, when === 'night' ? q * dark : q);
    this.birds?.draw(cx, st, real);
    for (const i of this.items) this.drawItem(cx, st, i, real);
    for (const f of this.foes) if (st.sees(f.x, f.y, 80)) { f.draw(cx, this, st); this.drawMark(st, f); }
    for (const b of this.bosses) { b.draw(cx, this, st, fr); this.drawMark(st, b); }
    for (const n of this.npcs) if (!n.away && st.sees(n.x, n.y, 90)) this.drawNpc(cx, st, n);
    for (const h of this.heroes) h.draw(st, cx);
    L.draw?.(cx, fr, this, st, real);
    for (const [x, y, r, fly] of this.shade) {
      let gy = y;
      if (fly || (!L.ground && true)) gy = this.floorUnder(x, y);
      const a = clamp(1 - (gy - y) / 130, 0, 1) * 0.32;
      if (a > 0.02) { cx.globalAlpha = a; cx.fillStyle = '#0c1022'; cx.fillRect(Math.round(x - r), Math.round(gy) - 1, Math.round(r * 2),
        3); cx.fillRect(Math.round(x - r * 0.7), Math.round(gy) + 2, Math.round(r * 1.4), 1); }
    }
    cx.globalAlpha = 1;
    for (const s of this.shots) drawShot(fr, s, this.t, st);
    for (const b of this.bits) { fr.globalAlpha = clamp(b.life / b.max * 1.6, 0, 1); fr.fillStyle = b.c; fr.fillRect(Math.round(b.x),
      Math.round(b.y), b.s, b.s); }
    fr.globalAlpha = 1;
    this.drawFx(fr, st);
    for (const p of L.props) if (p.z > 1) prop(fr, p);
    for (const f of L.fakes) if (inView(f)) this.drawFake(fr, f);
    if (L.snow) this.weather(fr, st, real, L.snow);
    if (rage > 0.03) embers(fr, st, real, rage);
    this.overlay(st, real);
    st.end();
    this.finish(view.cx);
  }
  drawGate(cx, s) {
    cx.fillStyle = C.line;
    cx.fillRect(s.x, s.y, s.w, s.h);
    for (let y = 2; y < s.h - 2; y += 14) { cx.fillStyle = '#8a4650'; cx.fillRect(s.x + 2, s.y + y, s.w - 4, 11);
      cx.fillStyle = '#c25a5f'; cx.fillRect(s.x + 2, s.y + y, s.w - 4, 2); }
  }
  /** A wall that is only a picture: it melts when the hero steps behind it. */
  drawFake(cx, f) {
    const me = this.me, inside = me && me.x > f.x - 4 && me.x < f.x + f.w + 6 && me.y > f.y && me.y - me.h < f.y + f.h;
    f.a = damp(f.a ?? 1, inside || f.found ? 0 : 1, 6, 1 / 60);
    if (inside) f.found = true;
    if (f.a < 0.02) return;
    cx.globalAlpha = f.a;
    cx.drawImage(fakeWall(f.w, f.h, f.m), f.x, f.y);
    cx.globalAlpha = 1;
  }
  floorUnder(x, y) {
    let g = this.level.ground ? this.level.groundAt(x) : this.level.h;
    for (const s of this.level.solids) if (!s.off && x > s.x && x < s.x + s.w && s.y >= y - 3 && s.y < g) g = s.y;
    for (const p of this.level.plats) if (!p.off && x > p.x && x < p.x + p.w && p.y >= y - 3 && p.y < g) g = p.y;
    return g;
  }
  drawItem(cx, st, i, t) {
    const y = Math.round(i.y + (i.fall ? 0 : Math.sin(t * 2.6 + i.t) * 2.5)), x = Math.round(i.x);
    if (!st.sees(x, y, 40)) return;
    const im = i.kind === 'gift' ? gift(i.gift) : i.kind === 'arm' ? arm(i.id) : i.kind === 'heart' ? item('heart',
      i.gold) : i.art ? i.art() : item(i.id);
    cx.drawImage(im, x - (im.width >> 1), y - (im.height >> 1) - (i.fall ? 3 : 0));
    if (i.kind === 'gift') { st.glow(x, y, 15, '#ffe9a0', 0.24); if ((t * 0.8 + i.t) % 3 < 0.12) { cx.fillStyle = C.white;
      cx.fillRect(x + 4, y - 8, 1, 5); cx.fillRect(x + 2, y - 6, 5, 1); } } else { st.light(x, y, 44, '#ffe9a0', 0.8); st.glow(x, y, 26,
      '#ffe08a', 0.4 + Math.sin(t * 4) * 0.12); }
  }
  drawMark(st, f) {
    if (!(f.markT > 0)) return;
    const im = bang(f.mark), y = Math.round(f.y - f.h - 16 - Math.sin(f.markT * 14) * 3);
    st.front.cx.drawImage(im, Math.round(f.x) - (im.width >> 1), y - (im.height >> 1));
    st.glow(f.x, y, 18, C.lemon, 0.4);
  }
  drawNpc(cx, st, n) {
    if (n.draw) { n.draw(cx, st, n, this); return; }
    if (n.look !== false && this.me && Math.abs(this.me.x - n.x) < 160) n.dir = this.me.x > n.x ? 1 : -1;
    const mouth = n.talking && Math.floor(n.t * 8) % 2 ? 'talk' : 'idle', br = Math.sin(n.t * 2.2) * 0.012;
    const f = n.frame !== 'idle' ? n.frame : n.t % 3.4 < 0.14 ? 'idle_2' : mouth;
    this.shadow(n.x, n.y, 14);
    st.char({ sheet: n.sheet, frame: f, x: n.x, y: n.y, flip: n.dir < 0, sy: (1 + br) * (n.scale || 1), sx: (1 - br) * (n.scale || 1),
      alpha: n.alpha, z: n.z || 0 });
    const q = n.quest?.();
    if (q) {
      const y = Math.round(n.y - 104 * (n.scale || 1) + Math.sin(n.t * 3) * 3), im = bang(q);
      cx.drawImage(im, Math.round(n.x) - (im.width >> 1), y - (im.height >> 1));
      st.glow(n.x, y, 22, C.lemon, 0.35);
    }
    if (n.sayT > 0) st.over(m => bubble(m, n.say, st.sx(n.x), st.sy(n.y - 80 * (n.scale || 1)), { alpha: Math.min(1, n.sayT * 3) }));
  }
  drawFx(cx, st) {
    for (const f of this.fx) {
      const k = f.t / f.life;
      if (f.kind === 'boom') {
        const r = f.r * easeOut(k);
        cx.globalAlpha = 1 - k; cx.fillStyle = k < 0.25 ? C.white : '#ffb347'; cx.beginPath(); cx.arc(f.x, f.y, r * 0.72, 0, 7); cx.fill();
        cx.strokeStyle = C.lemon; cx.lineWidth = 3; cx.beginPath(); cx.arc(f.x, f.y, r, 0, 7); cx.stroke();
        st.light(f.x, f.y, f.r * 3, '#ffcf87', 1 - k); st.glow(f.x, f.y, f.r * 1.5, '#ffb347', (1 - k) * 0.7);
      } else if (f.kind === 'ring') {
        const r = f.r * (f.inward ? 1 - easeOut(k) : easeOut(k));
        cx.globalAlpha = (1 - k) * 0.9; cx.strokeStyle = f.c; cx.lineWidth = 3 * (1 - k) + 1; cx.beginPath(); cx.arc(f.x, f.y, Math.max(1,
          r), 0, 7); cx.stroke();
      } else if (f.kind === 'zap') {
        cx.strokeStyle = Math.floor(f.t * 60) % 2 ? C.white : '#8fe0ff'; cx.lineWidth = 2; cx.beginPath();
        for (let i = 1; i < f.pts.length; i++) { const [ax, ay] = f.pts[i - 1], [bx, by] = f.pts[i]; cx.moveTo(ax, ay); for (let j = 1;
          j < 7; j++) cx.lineTo(ax + (bx - ax) * j / 7 + rnd(-6, 6), ay + (by - ay) * j / 7 + rnd(-6, 6)); cx.lineTo(bx, by); st.light(bx,
          by, 80, '#8fe0ff', 1 - k); st.glow(bx, by, 34, '#8fe0ff', 0.6); }
        cx.stroke();
      } else f.draw?.(cx, f, k, st);
      cx.globalAlpha = 1;
    }
  }
  weather(cx, st, t, k) {
    const n = Math.round(130 * k), w = view.vw + 60, h = view.vh + 30;
    for (let i = 0; i < n; i++) {
      const z = 0.4 + hash(i, 3) * 1.1, sp = 24 + z * 34, x = (hash(i,
        1) * w + t * this.wind * z + Math.sin(t * 0.8 + i) * 9 - st.x * z * 0.8) % w, y = (hash(i, 2) * h + t * sp - st.y * z * 0.8) % h;
      cx.globalAlpha = 0.35 + z * 0.4;
      cx.fillStyle = this.rage > 0.4 ? '#dcb9ab' : C.white; // in the light of a fire snow looks like ash
      const s = z > 1.25 ? 3 : z > 0.8 ? 2 : 1;
      cx.fillRect(Math.round(st.x + (x < 0 ? x + w : x) - 30), Math.round(st.y + (y < 0 ? y + h : y) - 15), s, s);
    }
    cx.globalAlpha = 1;
  }
  overlay(st, t) {
    st.over((m) => {
      for (const p of this.pops) write(m, p.text, st.sx(p.x), st.sy(p.y), { color: p.c, k: p.k * (p.life > 0.85 ? 1.25 : 1),
        alpha: clamp(p.life * 3, 0, 1) });
      const u = this.near, me = this.me;
      if (me && !this.peaceful && !this.fight && !(view.touch && !view.portrait && view.sign > performance.now())) {
        const far = q => Math.abs(me.x - q.x), tip = this.level.tips.filter(q => far(q) < (q.r || 200) && (!q.if || q.if())).sort((a,
          b) => far(a) - far(b))[0];
        this.tipping = !!tip;
        if (tip) this.drawTip(m, tip, clamp(1.6 - far(tip) / (tip.r || 200) * 1.55, 0, 1));
      }
      const hot = !this.calm && me && this.foes.some(f => !f.barren && !f.soft && dist(f.x, f.y, me.x, me.y) < 220);
      // On a phone the same words are already on the green button.
      if (u && !this.peaceful && !(hot && (u.hold || u.look)) && input.device !== 'touch') {
        const key = hintKey('use'), y = st.sy(u.y - (u.npc ? u.npc.tall || 92 * (u.npc.scale || 1) + 16 : u.h || 88) + Math.sin(t * 4) * 2),
          px = textScale(), label = u.label;
        m.font = `${12 * px}px mmr`;
        const w = m.measureText(label).width, kw = key ? m.measureText(key).width + 8 * px : 0, x = Math.max(kw + 8,
          Math.min(view.W - w - 8, st.sx(u.x) - (w - kw) / 2));
        m.fillStyle = 'rgba(18, 21, 44, .74)';
        m.fillRect(x - (key ? kw + 7 * px : 5 * px), y - 12 * px, w + (key ? kw + 13 * px : 10 * px), 18 * px);
        if (key) { m.fillStyle = C.line; m.fillRect(x - kw - 5 * px, y - 10 * px, kw + 2 * px, 14 * px); m.fillStyle = C.mint;
          m.fillRect(x - kw - 4 * px, y - 9 * px, kw, 11 * px); m.fillStyle = C.teal; m.fillRect(x - kw - 4 * px, y + 2 * px, kw, px);
          m.fillStyle = C.line; m.fillText(key, x - kw, y); }
        write(m, label, x, y, { align: 'left' });
      }
    });
  }
  /** Lessons always appear in the same place under the goal, on a dark plate, wrapped to the width of the screen. */
  drawTip(m, tip, a) {
    // On a phone lying on its side the left corner belongs to the weapons, so the plate moves to the right of them.
    const side = view.touch && !view.portrait, mid = view.W * (side ? 0.575 : 0.5);
    const px = textScale(), max = Math.min(view.W * (side ? 0.56 : 0.92), 330 * px), text = tip[input.device] || tip.text;
    m.font = `${12 * px}px mmr`;
    m.textAlign = 'left';
    m.textBaseline = 'alphabetic';
    const lines = [{ w: 0, list: [] }];
    for (const s of text.split(/(\{\w+\})/)) for (const t of /^\{\w+\}$/.test(s) ? [s] : s.split(/(?<= )/)) {
      if (!t) continue;
      const key = t[0] === '{' && (hintKey(t.slice(1, -1)) || BUTTONS[t.slice(1, -1)]), w = m.measureText(key || t)
        .width + (key ? 8 * px : 0);
      if (lines.at(-1).w + w > max && lines.at(-1).w) lines.push({ w: 0, list: [] });
      lines.at(-1).list.push({ key, s: t, w });
      lines.at(-1).w += w;
    }
    const W = Math.max(...lines.map(l => l.w)) + 16 * px, H = lines.length * 17 * px + 7 * px, X = Math.round(mid - W / 2);
    let y = view.portrait && view.touch ? Math.round(182 * view.dpr) : Math.round(view.H * (view.portrait ? 0.3 : 0.235));
    m.globalAlpha = a * 0.8;
    m.fillStyle = C.line;
    m.fillRect(X - 2 * px, y - 2 * px, W + 4 * px, H + 4 * px);
    m.fillStyle = C.night;
    m.fillRect(X, y, W, H);
    m.globalAlpha = a;
    y += 15 * px;
    for (const l of lines) {
      let x = Math.round(mid - l.w / 2);
      for (const k of l.list) {
        if (k.key) { m.fillStyle = C.line; m.fillRect(x, y - 10 * px, k.w - 2 * px, 14 * px); m.fillStyle = C.mint; m.fillRect(x + px,
          y - 9 * px,
          k.w - 4 * px, 11 * px); m.fillStyle = C.line; m.fillText(k.key, x + 3 * px, y); } else { m.fillStyle = C.white; m.fillText(k.s,
            x, y); }
        x += k.w;
      }
      y += 17 * px;
    }
    m.globalAlpha = 1;
  }
  finish(m) {
    const { W, H } = view;
    if (this.flashK > 0) { m.globalAlpha = this.flashK; m.fillStyle = C.white; m.fillRect(0, 0, W, H); }
    if (isLow(this.me) && !this.peace && !quiet()) this.redness = Math.max(this.redness, 0.12 + this.beat * 0.34);
    if (this.redness > 0 && save.settings.flash) { m.globalAlpha = this.redness * 0.24; m.fillStyle = '#c23b47'; m.fillRect(0, 0, W, H); }
    m.globalAlpha = 1;
    show(this);
  }
}
