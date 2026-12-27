import {
        clamp, approach, rnd, pick, TAU, angleDiff } from '../core/util.js';
import { save } from '../core/save.js';
import { C, alpha } from '../art/palette.js';
import { bossArt, book, thumb, spike, star, staff, dinoArt, cactus, ptero } from '../art/bossart.js';
import { sheet } from '../art/sheets.js';
import { write } from '../core/text.js';
import { G } from './hero.js';

const FORCE = { story: 0.6, easy: 0.85, normal: 1, hard: 1.15 };
export const bossForce = () => FORCE[save.settings.level] || 1;

/** A small thing that flies around and can be shot down: a book, a dislike, an icicle. */
export class Orb {
  constructor(w, kind, x, y, o = {}) {
    Object.assign(this, { kind, x, y, w: 20, h: 22, hp: 14, max: 14, vx: 0, vy: 0, dir: 1, flash: 0, burn: 0, ice: 0, stun: 0, slow: 0,
      charm: 0, fly: true, barren: true, st: '', t: 0,
      id: w.nextId++, d: { name: o.name || '', dmg: o.dmg || 10, mmr: 0, loot: 0, heavy: true }, ...o });
  }
  update(w, dt) {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt * 6);
    this.think?.(w, dt, this);
    if (!this.tame) for (const h of w.heroes) if (Math.abs(h.x - this.x) < (h.w + this.w) / 2 - 3 && h.y > this.y - this.h
      && h.y - h.h < this.y) { if (h.hurt(this.d.dmg, this.x, this.d.name)) this.bit?.(w); }
  }
  draw(cx, w, st) {
    const im = this.art(), x = Math.round(this.x), y = Math.round(this.y);
    cx.globalAlpha = this.flash > 0.5 ? 0.55 : 1;
    cx.drawImage(im, x - (im.width >> 1), y - (this.top ? 0 : im.height) + (this.top ? -this.h : 0));
    cx.globalAlpha = 1;
    this.light?.(st);
  }
}

class Boss {
  constructor(w, name, hp, o) {
    Object.assign(this, { w: 60, h: 92, vx: 0, vy: 0, dir: -1, t: 0, age: 0, st: 'wait', flash: 0, onGround: false, shown: false,
      dead: false, markT: 0, slowK: 0, turn: 0, bite: 16, noPlat: true, held: 0, knee: 0, ...o });
    this.world = w;
    this.name = name;
    this.hp = this.max = Math.round(hp * bossForce());
    this.box = w.level.arena;
  }
  get part() { return this.hp / this.max; }
  begin() { this.shown = true; this.world.awake = true; this.go('idle'); }
  go(st) { this.st = st; this.t = 0; this.did = 0; }
  /** Runs `fn` once when the state timer passes the moment `at`. */
  at(n, at, fn) { if (this.did < n && this.t >= at) { this.did = n; fn(); } }
  armor() { return 1; }
  strike(dmg, o = {}) {
    const w = this.world;
    if (this.dead || !this.shown) return;
    if (o.hold) this.held = Math.max(this.held, o.hold * 0.6);
    // On the knees there is nothing to hide behind.
    const k = this.knee > 0 ? Math.max(1.25, this.armor(dmg, o)) : this.armor(dmg, o);
    if (k <= 0) return;
    this.hp -= dmg * k;
    this.flash = 1;
    w.number(this, dmg * k);
    if (!o.quiet) w.sfx('hit', this.x);
    if (o.owner?.charge && !o.pet) o.owner.charge(dmg * 0.3);
    if (o.slow || o.ice) this.slowK = 1.4;
    if (o.burn) this.burn = 2;
    if (this.hp <= 0) this.fall();
  }
  fall() {
    const w = this.world;
    this.hp = 0;
    this.dead = true;
    this.st = 'over';
    this.vx = 0;
    w.slow = 0.3;
    w.shots = w.shots.filter(s => s.team !== 'foe');
    w.foes = w.foes.filter(f => !f.barren);
    w.sfx('roar', this.x);
    w.shake(1);
    w.flash(0.4);
    for (let i = 0; i < 5; i++) w.later(i * 0.12, () => { w.puff(this.x + rnd(-30, 30), this.y - rnd(80), 16, C.white, 170); w.sfx('kill',
      this.x); });
    w.later(0.7, () => { w.slow = 1; w.loot(this.x, this.y - 50, 14); this.onWin?.(w); });
  }
  update(w, dt) {
    this.age += dt;
    this.flash = Math.max(0, this.flash - dt * 6);
    this.slowK = Math.max(0, this.slowK - dt);
    if (this.dead || !this.shown) { if (!this.float) { this.vy += G * dt; this.vx = approach(this.vx, 0, 400 * dt); w.move(this, dt);
      } return; }
    if (this.burn > 0) { this.burn -= dt; this.burnT = (this.burnT || 0) + dt; if (this.burnT > 0.3) { this.burnT = 0; this.strike(2.4, {
      quiet: true }); } if (this.dead) return; }
    if (this.fling) { w.carry(this, dt); return; }
    if (this.held > 0) {
      this.held -= dt;
      this.knee = Math.max(0, this.knee - dt);
      this.vx = 0;
      if (!this.float) { this.vy += G * dt; w.move(this, dt); }
      return;
    }
    const h = w.nearestHero(this.x, this.y), k = this.slowK > 0 ? 0.62 : 1;
    this.t += dt * k;
    if (!h) { this.vx = approach(this.vx, 0, 500 * dt); return; }
    this[this.st](w, dt * k, h);
    if (!this.float) { this.vy += G * dt; w.move(this, dt * k); }
    if (this.bite && !this.gone && Math.abs(h.x - this.x) < (h.w + this.w) / 2 - 8 && h.y > this.y - this.h + 8
      && h.y - h.h < this.y - 4) h.hurt(this.bite, this.x, this.name);
  }
  /** The wall stops the throw: whatever he was going to do is forgotten, only the weak moments go on. */
  slam() { this.calm(); this.held = Math.max(this.held, 0.9); }
  /** `knee` seconds on the knees out of `hold` seconds without a single move. */
  kneel(knee, hold) { this.calm(); this.knee = knee; this.held = hold; this.vx = 0; }
  calm() {
    if (this.gone) { this.gone = false; if (this.to !== undefined) this.x = this.to; }
    this.beams = null;
    if (!['tired', 'stun', 'rest', 'load', 'wait', 'over'].includes(this.st)) this.go('idle');
  }
  face(h) { this.dir = h.x > this.x ? 1 : -1; }
  waves(w, v = 230, dmg = 14) { for (const s of [-1, 1]) w.shot({ kind: 'floor', team: 'foe', x: this.x + s * 24, y: this.box.floor - 9,
    vx: s * v, vy: 0, r: 9, rw: 13, dmg, life: 2.6, ghost: true, iron: true, name: this.name, draw: drawWave }); }
  sprite(cx, w, im, { sx = 1, sy = 1, dy = 2 } = {}) {
    w.shadow(this.x, this.y, this.w * 0.5);
    cx.save();
    cx.translate(Math.round(this.x), Math.round(this.y + dy));
    if (this.knee > 0) cx.rotate(this.dir * 0.12);
    cx.scale(this.dir * sx * (this.knee > 0 ? 1.06 : 1), sy * (this.knee > 0 ? 0.7 : 1));
    cx.globalAlpha = this.flash > 0.55 ? 0.6 : 1;
    cx.drawImage(im, -im.width >> 1, -im.height);
    cx.restore();
    cx.globalAlpha = 1;
  }
}
function drawWave(cx, s, t) {
  const x = Math.round(s.x), y = Math.round(s.y + 9), d = Math.sign(s.vx);
  for (let i = 0; i < 5; i++) { const h = 24 - i * 4 + Math.sin(t * 20 + i) * 2; cx.fillStyle = i ? C.frost : C.white;
    cx.fillRect(x + d * (8 - i * 7) - 3, y - h, 7, h); }
}
/** A dashed line at the height of a coming attack: where to jump and where to duck. */
function warnLine(w, y, text, box, life = 0.8) {
  w.sfx('warn', undefined);
  w.fx.push({ t: 0, life, draw(cx, f, k, st) {
    if (Math.floor(f.t * 12) % 2) return;
    cx.fillStyle = alpha(C.red, 0.85);
    for (let x = box.x0; x < box.x1; x += 22) cx.fillRect(x, y - 1, 12, 2);
    st.over(m => write(m, text, st.sx((box.x0 + box.x1) / 2), st.sy(y - 12), { color: '#ff9a9a', k: 1.3 }));
  } });
}
/** Words as weapons: they fly along the floor or at the height of the head. */
function flyWord(w, boss, text, high, dir, v) {
  const y = boss.box.floor - (high ? 57 : 11);
  w.shot({ kind: 'saying', team: 'foe', x: dir > 0 ? boss.box.x0 + 14 : boss.box.x1 - 14, y, vx: dir * v, vy: 0, r: 8, rw: 26, dmg: 16,
    life: 6, ghost: true, name: `${boss.name}: «${text}»`,
    draw(cx, s, t, st) { st.over(m => write(m, text, st.sx(s.x), st.sy(s.y + 5), { color: high ? '#8fd0ff' : C.lemon, k: 1.5 }));
      st.light(s.x, s.y, 60, high ? '#8fd0ff' : '#ffe98a', 0.7); } });
}

// ---- 1. The know-it-all --------------------------------------------------------------------------
export class Stuffy extends Boss {
  constructor(w, x, y, o = {}) {
    super(w, 'Снеговик-душнила', 640, { x, y, w: 58, h: 104 });
    this.first = o.polite ? 3 : 6;
    this.plan = ['word', 'toss', 'leap', 'word', 'leap', 'toss'];
    this.open = 0;
  }
  begin() { super.begin(); this.summon(this.first); }
  summon(n) {
    const w = this.world;
    this.world.pop(this.x, this.y - 128, 'По пунктам!', C.lemon, 1.3);
    for (let i = 0; i < n; i++) w.foes.push(new Orb(w, 'book', this.x, this.y - 50, { hp: 15, max: 15, dmg: 10, name: 'Книга-щит',
      art: () => book(i), think: (_, dt, o) => {
      const a = this.age * 1.7 + i / n * TAU;
      o.x = approach(o.x, this.x + Math.cos(a) * 70, 520 * dt); o.y = approach(o.y, this.y - 38 + Math.sin(a) * 46, 520 * dt);
    }, fallen: () => { if (!this.books) { w.pop(this.x, this.y - 128, 'Где мои источники?!', '#ff9a9a', 1.3); this.go('tired');
      this.open = 9; } } }));
  }
  get books() { return this.world.foes.filter(f => f.kind === 'book' && !f.dead).length; }
  armor(dmg, o) {
    if (!this.books) return this.st === 'tired' ? 1.5 : 1;
    const w = this.world;
    if (!(this.sayT > w.t)) { this.sayT = w.t + 1.1; w.pop(this.x, this.y - 122, pick(['Источник?', 'Докажи.', 'Это не аргумент.',
      'Пруфы где?']), C.mist, 1.2); }
    if (!o.quiet) w.sfx('block', this.x);
    return 0;
  }
  idle(w, dt, h) {
    this.face(h);
    this.vx = this.dir * 36;
    if (!this.books) { this.open -= dt; if (this.open <= 0) { this.summon(this.part > 0.5 ? 3 : 4); this.open = 9; } }
    if (this.t > (this.part > 0.5 ? 1.25 : 0.9)) this.go(this.plan[this.turn++ % this.plan.length]);
  }
  word(w) {
    this.vx = 0;
    const v = this.part > 0.5 ? 290 : 340, n = this.part > 0.6 ? 1 : this.part > 0.3 ? 2 : 3, low = this.turn % 2 === 0;
    for (let i = 0; i < n; i++) {
      const high = (i % 2 === 0) !== low, start = i * 1.05;
      this.at(i * 2 + 1, start, () => warnLine(w, this.box.floor - (high ? 57 : 11), high ? 'ВООБЩЕ-ТО' : 'ФАКТ', this.box));
      this.at(i * 2 + 2, start + 0.8, () => { flyWord(w, this, high ? 'ВООБЩЕ-ТО' : 'ФАКТ', high, this.dir, v); w.sfx('swing', this.x); });
    }
    if (this.t > n * 1.05 + 0.4) this.go('idle');
  }
  toss(w, dt, h) {
    this.vx = 0;
    this.face(h);
    this.at(1, 0.02, () => w.mark(this, '!'));
    this.at(2, 0.55, () => { for (let i = -2; i <= 2; i++) { const tt = 0.8, x = h.x + i * 62; w.shot({ kind: 'foesnow', team: 'foe',
      x: this.x, y: this.y - 96, vx: (x - this.x) / tt, vy: (h.y - 20 - this.y + 96) / tt - 260 * tt, g: 520, r: 7, dmg: 12, life: 3,
      name: this.name }); } w.sfx('snow', this.x); });
    if (this.t > 1) this.go('idle');
  }
  leap(w, dt, h) {
    if (this.t < 0.6) { this.vx = 0; this.face(h); this.aim = h.x; this.at(1, 0.02, () => w.mark(this, '!')); return; }
    this.at(2, 0.6, () => { this.vy = -560; this.vx = clamp((this.aim - this.x) / 0.95, -330, 330); this.onGround = false; w.sfx('jump',
      this.x, 0.5); });
    if (this.did === 2 && this.t > 0.75 && this.onGround) { this.did = 3; this.vx = 0; this.t = 2; w.shake(0.6); w.sfx('drop', this.x);
      w.puff(this.x, this.y, 26, C.white, 190); this.waves(w); }
    if (this.did === 3 && this.t > 2.6) this.go('idle');
  }
  tired(w) { this.vx = 0; if (this.t > 2.4) this.go('idle'); void w; }
  draw(cx, w, st) {
    const pose = { tired: 'tired', word: 'talk', toss: 'throw' }[this.st], f = this.dead ? 'tired' : pose || (this.onGround ? '' : 'air');
    const sq = this.st === 'leap' && this.did === 1 ? 0.82 : 1 + Math.sin(this.age * 3) * 0.012;
    this.sprite(cx, w, bossArt('stuffy', f), { sy: this.dead ? 0.7 : sq, sx: 2 - sq });
    st.light(this.x, this.y - 60, 130, '#dfe8ff', 0.5);
  }
}

// ---- 2. The troll from the comments ----------------------------------------------------------------
export class Troll extends Boss {
  constructor(w, x, y, o = {}) {
    super(w, 'Тролль из комментов', o.fed ? 1100 : 880, { x, y, w: 72, h: 110, bite: 18 });
    this.fed = o.fed;
    this.plan = ['stomp', 'post', 'ram', 'stomp', 'ram', 'post'];
  }
  begin() { super.begin(); for (const x of this.box.spikes) this.hang(x); }
  hang(x) {
    const w = this.world, top = this.box.ceil;
    const s = new Orb(w, 'icicle', x, top + 62, { hp: 6, max: 6, h: 62, w: 22, top: true, tame: true, dmg: 16, name: 'Сосулька',
      art: spike, soft: true, think: (_, dt, o) => { if (o.shiver > 0) { o.shiver -= dt; o.x = x + Math.sin(o.t * 60) * 1.5;
      if (o.shiver <= 0) w.kill(o, {}); } }, fallen: () => this.drop(x) });
    w.foes.push(s);
    return s;
  }
  drop(x) {
    const w = this.world;
    if (this.dead) return;
    w.sfx('ice', x);
    w.shot({ kind: 'fallspike', team: 'none', x, y: this.box.ceil + 40, vx: 0, vy: 40, g: 900, r: 12, dmg: 0, life: 3, iron: true,
      spent: true, draw: (cx, s) => cx.drawImage(spike(), Math.round(s.x) - 15, Math.round(s.y) - 44), steer: (ww, s) => {
      if (Math.abs(s.x - this.x) < 48 && s.y > this.y - this.h && !this.dead) { s.life = 0; ww.puff(s.x, s.y, 20, '#bfe9f7', 160);
        ww.sfx('glass', s.x); this.strike(70, { sharp: true }); if (!this.dead) { this.go('stun'); ww.shake(0.5); ww.pop(this.x,
        this.y - 130, 'БАН!', C.lemon, 1.7); } return; }
      for (const h of ww.heroes) if (Math.abs(h.x - s.x) < 18 && s.y > h.y - h.h && s.y < h.y) h.hurt(16, s.x, 'Сосулька с потолка');
      if (s.y > this.box.floor - 14) { s.life = 0; ww.puff(s.x, this.box.floor, 16, '#bfe9f7', 130); ww.sfx('glass', s.x); }
    } });
    w.later(8, () => { if (!this.dead && this.shown && !w.foes.some(f => f.kind === 'icicle' && Math.abs(f.x - x) < 6)) this.hang(x); });
  }
  get rage() { return this.fed && this.part < 0.4 ? 1.3 : this.part < 0.5 ? 1.12 : 1; }
  idle(w, dt, h) { this.face(h); this.vx = this.dir * 56 * this.rage;
    if (this.t > 1.15 / this.rage) this.go(this.plan[this.turn++ % this.plan.length]); }
  stomp(w, dt, h) {
    const n = this.part < 0.5 ? 2 : 1;
    if (this.t < 0.5) { this.vx = 0; this.face(h); this.at(1, 0.02, () => { w.mark(this, '!'); this.hop = 0; }); return; }
    if (this.did === 1) { this.did = 2; this.vy = -430; this.vx = this.dir * 70; this.onGround = false; w.sfx('jump', this.x, 0.4);
      this.airT = this.t; }
    if (this.did === 2 && this.t > this.airT + 0.15 && this.onGround) {
      this.vx = 0; w.shake(0.55); w.sfx('drop', this.x, 0.7); w.puff(this.x, this.y, 22, '#a9a0b8', 170); this.waves(w, 240 * this.rage);
      if (++this.hop < n) { this.did = 1; this.t = 0.42; } else { this.did = 3; this.t = 2; }
    }
    if (this.did === 3 && this.t > 2.5) this.go('idle');
  }
  post(w, dt, h) {
    this.vx = 0; this.face(h);
    this.at(1, 0.02, () => w.pop(this.x, this.y - 126, pick(['Дизлайк, отписка', 'Не читал, но осуждаю', 'Автор, удали']), '#ff9a9a', 1.2));
    for (let i = 0; i < (this.part < 0.5 ? 4 : 3); i++) this.at(i + 2, 0.6 + i * 0.24, () => {
      w.sfx('beep', this.x);
      w.foes.push(new Orb(w, 'dislike', this.x + this.dir * 40, this.y - 86, { hp: 1, max: 1, dmg: 12, name: 'Дизлайк', w: 18, h: 20,
        art: thumb, vx: this.dir * 60, vy: -120 - i * 26, bit(ww) { ww.kill(this, {}); }, think: (ww, d, o) => {
        const p = ww.nearestHero(o.x, o.y), a = p ? Math.atan2(p.y - 24 - o.y, p.x - o.x) : 0, now = Math.atan2(o.vy, o.vx),
          b = now + clamp(angleDiff(now, a), -2.1 * d, 2.1 * d), v = Math.min(165, 90 + o.t * 40);
        o.vx = Math.cos(b) * v; o.vy = Math.sin(b) * v; o.x += o.vx * d; o.y += o.vy * d;
        if (o.t > 6.5) ww.kill(o, {});
      } }));
    });
    if (this.t > 1.9) this.go('idle');
  }
  ram(w, dt, h) {
    if (this.t < 0.8) { this.face(h); this.vx = -this.dir * 22; this.at(1, 0.02, () => { w.mark(this, '!'); w.sfx('roar', this.x, 1.3,
      0.6); }); if (Math.random() < 0.4) w.puff(this.x - this.dir * 30, this.y, 1, '#a9a0b8', 70); return; }
    if (this.did === 1) { this.did = 2; this.charge = this.dir; }
    this.dir = this.charge;
    this.vx = this.charge * 430 * Math.min(1.15, this.rage);
    if (Math.random() < 0.6) w.puff(this.x - this.dir * 34, this.y, 2, '#a9a0b8', 90);
    const wall = this.charge > 0 ? this.x > this.box.x1 - 44 : this.x < this.box.x0 + 44;
    if (this.hitX || wall) { w.shake(0.9); w.sfx('boom', this.x, 0.8); const up = w.foes.filter(f => f.kind === 'icicle'
      && !(f.shiver > 0)); for (let i = 0; i < 2 && up.length; i++) { const s = up.splice(Math.floor(rnd(up.length)), 1)[0];
      s.shiver = 0.5 + i * 0.3; } this.vx = -this.charge * 120; this.go('stun'); }
    if (this.t > 3) this.go('idle');
  }
  stun(w) { this.vx = approach(this.vx, 0, 12); if (this.t > 1.9) this.go('idle'); void w; }
  armor() { return this.st === 'stun' ? 1.6 : 1; }
  draw(cx, w, st) {
    const pose = { stun: 'stun', post: 'phone', ram: 'ram' }[this.st], step = Math.abs(this.vx) > 10 && Math.floor(this.age * 5) % 2;
    const f = this.dead ? 'stun' : pose || (!this.onGround ? 'air' : step ? 'step' : '');
    this.sprite(cx, w, bossArt('troll', f), { sy: this.dead ? 0.75 : 1 + Math.sin(this.age * 3) * 0.012 });
    st.light(this.x, this.y - 60, 150, '#bfffd0', 0.45);
    if (this.st === 'stun' && !this.dead) for (let i = 0; i < 4; i++) { const a = this.age * 5 + i / 4 * TAU; cx.fillStyle = C.lemon;
      cx.fillRect(this.x + Math.cos(a) * 34, this.y - 126 + Math.sin(a) * 8, 3, 3); }
  }
}

// ---- 3. The dinosaur without a connection ------------------------------------------------------------
export class Rex extends Boss {
  constructor(w, x, y) { super(w, 'T-Rex из браузера', 900, { x, y, w: 50, h: 84, bite: 18, dir: -1 }); this.home = x; this.score = 0;
    this.plan = ['cacti', 'hop', 'birds', 'dash', 'cacti', 'birds', 'load']; }
  get inv() { return this.part < 0.66 && this.part > 0.33; }
  idle(w, dt) { this.dir = -1; this.vx = clamp((this.home - this.x) * 3, -160, 160);
    if (this.t > 0.75) this.go(this.plan[this.turn++ % this.plan.length]); }
  obstacle(w, high) {
    const v = 250 + (1 - this.part) * 90;
    if (high === undefined) { const n = Math.random() < 0.4 ? 1 : 0; w.shot({ kind: 'cactus', team: 'foe', x: this.box.x1 + 20,
      y: this.box.floor - 20, vx: -v, vy: 0, r: 18, rw: n ? 13 : 8, dmg: 16, life: 6, ghost: true, iron: true, name: 'Кактус', draw: (cx,
      s) => { const im = cactus(n); cx.drawImage(im, Math.round(s.x) - 20, this.box.floor - 55); } }); } else w.shot({ kind: 'ptero',
      team: 'foe', x: this.box.x1 + 20, y: (this.level || this.box.floor) - (high ? 58 : 18), vx: -v * 1.1, vy: 0, r: 8, rw: 15, dmg: 14,
        life: 6,
      ghost: true, iron: true, name: 'Птеродактиль', draw: (cx, s, t) => cx.drawImage(ptero(Math.floor(t * 8) % 2), Math.round(s.x) - 23,
      Math.round(s.y) - 17) });
  }
  cacti(w) { this.vx = 0; const n = this.part < 0.5 ? 4 : 3; for (let i = 0; i < n; i++) { this.at(i * 2 + 1, i * 0.95,
    () => w.sfx('beep')); this.at(i * 2 + 2, 0.3 + i * 0.95, () => this.obstacle(w)); } if (this.t > n * 0.95 + 0.5) this.go('idle'); }
  /** Birds fly at the height where the hero stands: a shelf is no place to sit the fight out. */
  birds(w, dt, h) { this.vx = 0; for (let i = 0; i < 3; i++) { const high = (i + this.turn) % 2 === 0; this.at(i * 2 + 1, i * 1.1,
    () => { this.level = h.y < this.box.floor - 30 ? (h.onGround ? h.y : h.y + 20) : this.box.floor;
      warnLine(w, this.level - (high ? 58 : 18), high ? 'ПРИГНИСЬ' : 'ПРЫГАЙ', this.box, 0.6); }); this.at(i * 2 + 2, 0.55 + i * 1.1,
    () => this.obstacle(w, high)); } if (this.t > 3.8) this.go('idle'); }
  hop(w, dt, h) {
    if (this.t < 0.45) { this.vx = 0; this.at(1, 0.01, () => { w.mark(this, '!'); this.aim = h.x; }); return; }
    this.at(2, 0.45, () => { this.vy = -520; this.vx = clamp((this.aim - this.x) / 0.9, -420, 420); this.onGround = false; w.sfx('jump',
      this.x, 0.7); });
    if (this.did === 2 && this.t > 0.62 && this.onGround) { this.did = 3; this.t = 2; this.vx = 0; w.shake(0.5); w.sfx('drop', this.x);
      this.waves(w, 250); }
    if (this.did === 3 && this.t > 2.5) this.go('idle');
  }
  dash(w, dt, h) {
    if (this.t < 0.85) { this.vx = 30; this.at(1, 0.01, () => { warnLine(w, this.box.floor - 30, 'РЫВОК ИЛИ ПОЛКА', this.box, 0.85);
      w.sfx('roar', this.x, 1.6, 0.6); }); return; }
    this.vx = -470; this.dir = -1;
    if (this.x < this.box.x0 + 36 || this.hitX || this.t > 2.6) { w.shake(0.4); this.vx = 0; this.go('idle'); } void h;
  }
  /** "Loading": an honest pause. The spinner turns and the dinosaur takes extra damage. */
  load(w) { this.vx = 0; this.at(1, 0.01, () => w.pop(this.x, this.y - 112, 'Загрузка января…', C.white, 1.3));
    if (this.t > 3) this.go('idle'); }
  armor() { return this.st === 'load' ? 1.6 : 1; }
  update(w, dt) { super.update(w, dt); if (this.shown && !this.dead) this.score += dt * 10; }
  draw(cx, w, st) {
    const f = this.dead ? 'dead' : this.st === 'dash'
      && this.t < 0.85 ? 'roar' : !this.onGround ? '' : this.st === 'load' ? '' : Math.floor(this.age * 9) % 2 ? 'a' : 'b';
    this.sprite(cx, w, dinoArt(f, this.inv));
    st.light(this.x, this.y - 40, 150, '#ffffff', 0.6);
    if (this.st === 'load') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cx.globalAlpha = ((i - this.age * 10) % 8 + 8) % 8 / 8;
      cx.fillStyle = C.white; cx.fillRect(this.x + Math.cos(a) * 14 - 2, this.y - 112 + Math.sin(a) * 14, 4, 4); cx.globalAlpha = 1; }
    if (this.shown) st.over(m => write(m, `HI 00413  ${String(Math.floor(this.score)).padStart(5, '0')}`, st.sx(this.box.x1 - 90),
      st.sy(this.box.ceil + 24), { color: '#cfcfd4', k: 1 }));
  }
}

// ---- 4. Grandfather Frostbite --------------------------------------------------------------------------
export class Ded extends Boss {
  constructor(w, x, y) {
    super(w, 'Дед Отмороз', 1650, { x, y, w: 40, h: 84, bite: 12 });
    this.sheet = sheet('ded');
    this.phase = 1;
    this.plan = { 1: ['stars', 'tele', 'spikes', 'tele', 'stars', 'rest'], 2: ['hands', 'tele', 'stars', 'spikes', 'rest'], 3: ['stop',
      'tele', 'stars', 'hands', 'spikes', 'stop', 'rest'] };
    this.hold = 0;
  }
  idle(w, dt, h) {
    this.face(h);
    this.vx = this.dir * 40;
    const p = this.part > 0.66 ? 1 : this.part > 0.33 ? 2 : 3;
    if (p !== this.phase) { this.phase = p; this.turn = 0; w.icy = p > 1; w.flash(0.3); w.sfx('freeze', this.x); w.pop(this.x,
      this.y - 120, p === 2 ? 'Пол, замёрзни.' : 'Время, стой!', '#bfe9f7', 1.6); this.onPhase?.(p); }
    if (this.t > 0.7) { const list = this.plan[this.phase]; this.go(list[this.turn++ % list.length]); }
  }
  /** In the light of a lightning his shadow fills half of the sky. */
  get giant() { return this.sheet.art?.idle; }
  /** Leaning on the staff, out of breath: the window for the player. */
  rest(w) { this.vx = 0; this.at(1, 0.02, () => w.pop(this.x, this.y - 112, pick(['Уф…', 'Возраст…', 'Сейчас… минуту…']), C.mist, 1.2));
    if (this.t > 2.1) this.go('idle'); }
  armor() { return this.st === 'rest' ? 1.5 : this.gone ? 0 : 1; }
  tele(w, dt, h) {
    this.vx = 0;
    this.at(1, 0.02, () => { this.to = clamp(h.x + pick([-1, 1]) * rnd(150, 230), this.box.x0 + 50, this.box.x1 - 50); w.puff(this.x,
      this.y - 40, 26, '#bfe3ff', 160); w.sfx('dash', this.x, 0.6); this.gone = true; });
    if (this.gone && Math.random() < 0.7) w.bit(this.to + rnd(-18, 18), this.y - rnd(80), 0, -50, '#bfe3ff', 0.5, 3);
    this.at(2, 0.75, () => { this.x = this.to; this.gone = false; w.puff(this.x, this.y - 40, 26, C.white, 170); w.sfx('freeze', this.x,
      1.3, 0.5); });
    if (this.t > 1) this.go('idle');
  }
  star(w, x, y, a, v, o = {}) { return w.shot({ kind: 'icestar', team: 'foe', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 8,
    dmg: 14, life: 4, ghost: true, name: 'Ледяная звезда', draw: drawStar, ...o }); }
  stars(w, dt, h) {
    this.vx = 0; this.face(h);
    this.at(1, 0.02, () => w.mark(this, '!'));
    const n = this.phase > 1 ? 7 : 5, sets = this.phase > 2 ? 2 : 1;
    for (let k = 0; k < sets; k++) this.at(k + 2, 0.6 + k * 0.6, () => { const a = Math.atan2(h.y - 30 - this.y + 70, h.x - this.x);
      for (let i = 0; i < n; i++) this.star(w, this.x + this.dir * 16, this.y - 70, a + (i - (n - 1) / 2) * 0.22 + k * 0.11, 250);
      w.sfx('ice', this.x); });
    if (this.t > 0.9 + sets * 0.55) this.go('idle');
  }
  spikes(w, dt, h) {
    this.vx = 0; this.face(h);
    const n = this.phase > 1 ? 4 : 3;
    for (let i = 0; i < n; i++) this.at(i + 1, 0.05 + i * 0.42, () => { const x = clamp(h.x + h.vx * 0.3, this.box.x0 + 20,
      this.box.x1 - 20), floor = this.box.floor; w.sfx('beep', x); w.fx.push({ t: 0, life: 1.25, x, draw(cx, f) { if (f.t < 0.7) {
      if (Math.floor(f.t * 16) % 2) { cx.fillStyle = '#ff8a8a'; cx.fillRect(x - 20, floor - 3, 40, 3); } } else { const u = Math.min(1,
      (f.t - 0.7) * 9) * (f.t > 1.1 ? Math.max(0, 1 - (f.t - 1.1) * 7) : 1); cx.save(); cx.translate(x, floor); cx.scale(1, -u);
      for (const [dx, s] of [[-13, 0.75], [0, 1], [13, 0.7]]) cx.drawImage(spike(), dx - 13, 0, 26, 62 * s); cx.restore(); } } });
      w.later(0.7, () => { w.sfx('ice', x); w.shake(0.2); for (const q of w.heroes) if (Math.abs(q.x - x) < 27
      && q.y > floor - 54) q.hurt(18, x, 'Ледяные шипы'); }); });
    if (this.t > n * 0.42 + 0.9) this.go('idle');
  }
  /** The hands of the clock sweep the roof: the short one is slower than the long one. */
  hands(w, dt, h) {
    this.vx = 0; this.face(h);
    this.at(1, 0.02, () => { this.ha = -Math.PI / 2 - 0.25; w.sfx('gong', this.x); w.pop((this.box.x0 + this.box.x1) / 2,
      this.box.floor - 210, 'СТРЕЛКИ', C.lemon, 1.5); });
    const cx = (this.box.x0 + this.box.x1) / 2, cy = this.box.floor - 120;
    if (this.t > 1.2) this.ha += dt * (this.phase > 2 ? 0.85 : 0.68);
    this.beams = [[cx, cy, this.ha, 380], [cx, cy, this.ha * 0.5 + 2.1, 230]];
    if (this.t > 1.2 && this.t < 7.2) for (const [x, y, a, len] of this.beams) for (const q of w.heroes) for (const hy of [12, 34,
      q.h - 8]) { const px = q.x - x, py = q.y - hy - y, u = px * Math.cos(a) + py * Math.sin(a),
      d = Math.abs(-px * Math.sin(a) + py * Math.cos(a)); if (u > 16 && u < len && d < 9) q.hurt(16, q.x - Math.cos(a) * 10,
      'Стрелка часов'); }
    if (this.t > 7.4) { this.beams = null; this.go('idle'); }
  }
  /** Time stands still: a ring of stars with one gap is set around the hero, then everything moves again. */
  stop(w, dt, h) {
    this.vx = 0;
    this.at(1, 0.02, () => { w.sfx('tock', this.x); w.sfx('gong', this.x, 0.6); this.hold = 1.15; w.frozen = 1.15; h.lock = 0;
      // The way out is always to a side or up: a gap that looks into the floor is no way out.
      const gap = pick([0, Math.PI, -Math.PI / 2, -Math.PI / 4, -Math.PI * 3 / 4]) + rnd(-0.12, 0.12) + 0.17, n = 14, y = h.y - 32;
        this.ring = []; for (let i = 0; i < n; i++) {
      const a = gap + (i / n) * (TAU - 1.5) + 0.75, s = this.star(w, h.x + Math.cos(a) * 128, y + Math.sin(a) * 104, a + Math.PI, 0, {
      life: 7, dmg: 14 }); s.a0 = a; this.ring.push(s); } });
    this.at(2, 1.2, () => { w.sfx('tick', this.x); for (const s of this.ring || []) { s.vx = -Math.cos(s.a0) * 118;
      s.vy = -Math.sin(s.a0) * 96; s.life = 2.1; } });
    if (this.t > 2.9) this.go('idle');
  }
  fall() { super.fall(); this.gone = false; this.beams = null; this.world.icy = false; }
  draw(cx, w, st) {
    if (this.beams) for (const [x, y, a, len] of this.beams) { const on = this.t > 1.2; cx.save(); cx.translate(x, y); cx.rotate(a);
      cx.globalAlpha = on ? 1 : 0.35 + Math.sin(this.t * 30) * 0.2; cx.fillStyle = C.line; cx.fillRect(0, -8, len, 16);
      cx.fillStyle = C.gold; cx.fillRect(2, -6, len - 4, 12); cx.fillStyle = C.lemon; cx.fillRect(2, -6, len - 4, 4);
      cx.fillStyle = C.line; cx.beginPath(); cx.arc(0, 0, 15, 0, 7); cx.fill(); cx.fillStyle = C.red; cx.beginPath(); cx.arc(0, 0, 11, 0,
      7); cx.fill(); cx.restore(); cx.globalAlpha = 1; if (on) st.light(x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6, 120,
      '#ffe98a', 0.5); }
    if (this.gone || this.away) return;
    w.shadow(this.x, this.y, 22);
    const down = this.dead || this.st === 'rest' || this.knee > 0, up = !down && ( this.st === 'stars' || this.st === 'stop'
      || this.st === 'hands');
    const stand = Math.abs(this.vx) > 10 ? `run_${Math.floor(this.age * 6) % 4 + 1}` : 'idle';
    st.char({ sheet: this.sheet, frame: down ? 'crouch' : up ? 'point' : stand, x: this.x, y: this.y, flip: this.dir < 0, sx: 1.18,
      sy: 1.18 + Math.sin(this.age * 2.5) * 0.012, flash: this.flash * 0.8, z: 1,
      extra: (m, S) => { const im = staff(); m.save(); m.translate(this.dir * (up ? 36 : 30) * S, (up ? -58 : -18) * S);
        if (down) m.rotate(this.dir * 0.25); m.drawImage(im, -13 * S, -50 * S, 26 * S, 100 * S); m.restore(); } });
    st.light(this.x, this.y - 60, 170, '#9fdcff', 0.7);
    st.glow(this.x + this.dir * 32, this.y - (up ? 110 : 66), 30, '#8fe8ff', 0.6);
  }
}
function drawStar(cx, s, t, st) { const im = star(); cx.save(); cx.translate(Math.round(s.x), Math.round(s.y)); cx.rotate(t * 5);
  cx.drawImage(im, -11, -11); cx.restore(); st.light(s.x, s.y, 44, '#8fe8ff', 0.6); }
