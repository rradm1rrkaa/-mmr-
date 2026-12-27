import { clamp, approach, rnd, dist, pick, TAU } from '../core/util.js';
import { EYES, HEROES, skin, VOICE } from '../data/heroes.js';
import { loadClip } from '../core/audio.js';
import { image } from '../core/assets.js';
import { ARMS, USABLES } from '../data/stuff.js';
import { sheet } from '../art/sheets.js';
import { arm, GRIP, putHat, board as boardArt, rainbow } from '../art/gear.js';
import { C } from '../art/palette.js';
import { shoot } from './arms.js';
import { nextLine, throwLine } from './java.js';
import { ULTS } from './ults.js';
import { Pet } from './companions.js';
import { save } from '../core/save.js';
import { HEART, powerOf, runSpeed, statsOf } from './stats.js';

export const G = 1150;
const JUMP = 470, JUMP2 = 415, SLIDE = 0.6; // seconds of a slide
export const IDLE = { left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 0, dash: 0, slide: 0, slideHeld: 0, use: 0, useHeld: 0,
  fire: 0, ult: 0, ult2: 0, item: 0,
  nextItem: 0, board: 0, slot: -1, wheel: 0, aim: null };

export class Hero {
  constructor(world, id, o = {}) {
    this.id = id;
    this.info = HEROES[id];
    this.world = world;
    this.st = statsOf(id, o.wear, o.fair);
    this.wear = o.wear;
    this.fair = !!o.fair;
    this.ny = o.ny ?? false;
    this.sheet = sheet(skin(id, this.ny));
    this.sheet.load().catch(e => world.host.fail?.(e));
    if (this.info.form) { this.second = sheet(skin(id, this.ny, this.info.form)); this.second.load().catch(() => {}); }
    loadClip(this.info.sound); loadClip(this.info.sound2);
    Object.assign(this, { x: o.x || 0, y: o.y || 0, vx: 0, vy: 0, w: 20, h: 60, dir: 1, team: o.team || 'hero', name: o.name
      || this.info.name, remote: !!o.remote });
    this.maxHp = this.st.hearts * HEART;
    this.hp = this.maxHp;
    this.base = id === 'teacher' ? 'java' : 'snow';
    this.slots = [{ kind: this.base, ammo: this.base === 'java' ? 10 : 12 }, null, null];
    this.cur = 0;
    this.aim = 0;
    this.line = nextLine();
    this.nextUp = nextLine(this.line);
    this.ultK = o.fair ? 0 : this.info.cd ? 100 : 40;
    this.ult2K = o.fair ? 0 : 100;
    this.formT = this.castT = 0;
    Object.assign(this, { cool: 0, inv: 0, coyote: 0, buffer: 0, jumps: 1, dashT: 0, dashCd: 0, slideT: 0, slideCd: 0, slideBuf: 0,
      crouch: false, climb: null, stride: 0,
      flash: 0, recoil: 0,
      buffs: {}, shield: 0, onGround: false, lock: 0, hidden: null, gone: false, drop: 0, trail: [], held: 0, santa: 0, compile: 0,
        ride: null, bare: false, boardCd: 0, squash: 0, t: rnd(9) });
    if (this.st.pet && !o.fair) this.pet = new Pet(this, this.st.pet);
  }
  get speed() {
    const b = this.buffs;
    if (this.world.pace) return this.world.pace * (b.fast ? 1.25 : 1) * (this.ride ? 1.2 : 1);
    return runSpeed(this.st.s) * (b.fast?.k || 1) * (this.ride ? 1.55 : this.bare ? 1.12 : 1) * (this.slowT > 0 ? 0.5 : 1);
  }
  get pow() { return powerOf(this.st.p) * (this.buffs.power?.k || 1); }
  get tempo() { return this.buffs.tempo?.k || 1; }
  get muzzleY() { return this.y - (this.crouch ? 20 : 30); }
  get arms() { return this.slots[this.cur] || this.slots[0]; }
  get quiet() { return this.crouch; }
  /** A weaker potion does not spoil a stronger power. */
  buff(name, k, t) { if (!(this.buffs[name]?.k > k)) this.buffs[name] = { k, t, max: t }; }
  has(name) { return !!this.buffs[name]; }

  update(dt, ctl) {
    const w = this.world;
    this.t += dt;
    for (const k of ['cool', 'inv', 'dashCd', 'dashBuf', 'slideCd', 'slideBuf', 'ladCd', 'drop', 'santa', 'boardCd', 'slowT',
      'noise']) this[k] = Math.max(0,
      (this[k] || 0) - dt);
    this.flash = Math.max(0, this.flash - dt * 5);
    this.recoil = Math.max(0, this.recoil - dt * 9);
    this.squash = approach(this.squash, 0, dt * 5);
    for (const [k, b] of Object.entries(this.buffs)) if ((b.t -= dt) <= 0) delete this.buffs[k];
    if (this.gone) return;
    const { cd, cd2 } = this.info;
    if (!w.calm || cd) this.ultK = Math.min(100, this.ultK + dt * (cd ? 100 / cd : 2.2));
    if (cd2) this.ult2K = Math.min(100, this.ult2K + dt * 100 / cd2);
    this.castT = Math.max(0, this.castT - dt);
    this.formT = Math.max(0, this.formT - dt);
    const c = this.lock > 0 || this.hidden ? IDLE : this.castT > 0 && !w.pace && ctl ? { ...IDLE, aim: ctl.aim, keepAim: ctl.keepAim }
      : ctl || IDLE;
    this.ctl = c;
    if (this.hidden) { this.vx = this.vy = 0; return; }
    this.arming(dt, c);
    this.walk(dt, c);
    this.effects(dt);
    this.pet?.update(w, dt);
    this.helper?.update(w, dt);
    if (this.helper?.done) this.helper = null;
  }

  walk(dt, c) {
    const w = this.world, dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    if (this.onGround) { this.coyote = 0.1; this.jumps = 1; } else this.coyote -= dt;
    this.buffer = c.jump ? 0.13 : this.buffer - dt;
    if (c.board) this.toggleBoard();
    if (c.dash) this.dashBuf = 0.12;
    if (c.slide) this.slideBuf = 0.2; // asked for in the air, it begins with the landing

    const lad = w.ladderAt(this.x, this.y - 22);
    if (!this.climb && lad && (c.up || (c.down && !this.onGround) || (c.down && w.ladderAt(this.x, this.y + 6) && this.onPlat))
      && !this.dashT && !this.ladCd) { this.climb = lad; this.vx = 0; this.ride = null; }
    if (!this.climb && c.down && !lad && w.ladderAt(this.x, this.y + 8) && this.onGround) { this.climb = w.ladderAt(this.x, this.y + 8);
      this.y += 6; }
    // A ladder is left by a dash, by a jump or by holding a side for a moment.
    if (this.climb && this.dashBuf > 0 && this.dashCd <= 0) { this.climb = null; this.ladCd = 0.25; }
    if (this.climb) {
      this.slideT = 0;
      const l = this.climb, v = (c.down ? 1 : 0) - (c.up ? 1 : 0);
      this.sideT = dir && !v ? (this.sideT || 0) + dt : 0;
      if (this.sideT > 0.16) { this.climb = null; this.sideT = 0; this.ladCd = 0.25; this.vx = dir * this.speed * 0.7; this.vy = 0;
        return; }
      this.x = approach(this.x, l.x + l.w / 2, 160 * dt);
      this.vy = v * 118;
      this.vx = 0;
      const top = l.y;
      if (this.y + this.vy * dt < top && v < 0) { this.y = top - 0.5; this.climb = null; this.vy = 0; this.onGround = true; return; }
      this.stride += Math.abs(this.vy) * dt;
      w.move(this, dt);
      if (this.onGround && v > 0) this.climb = null;
      if (this.buffer > 0) { this.climb = null; this.ladCd = 0.25; this.buffer = 0; this.vy = -330; this.vx = dir * 150; w.sfx('jump',
        this.x); }
      if (this.climb && !w.ladderAt(this.x, this.y - 10) && !w.ladderAt(this.x, this.y - 30)) this.climb = null;
      return;
    }

    // From a standstill the key only crouches: there is nothing to slide with yet.
    if (this.slideBuf > 0 && this.onGround && !this.slideT && !this.slideCd && !this.dashT && !this.ride
      && (dir || w.pace || Math.abs(this.vx) > 60)) this.slide(dir || this.dir);
    const wantLow = (c.down || c.slideHeld || this.slideT > 0) && this.onGround && !this.ride;
    if (wantLow || (this.crouch && w.blocked(this.x, this.y, 18, 60))) this.crouch = true; else this.crouch = false;
    this.h = this.crouch ? 42 : 60;

    if (this.dashBuf > 0 && this.dashCd <= 0) {
      this.dashBuf = 0;
      this.dashT = 0.17;
      this.slideT = 0;
      this.dashDir = dir || this.dir;
      this.dashCd = 0.75 * this.st.dash;
      this.inv = Math.max(this.inv, 0.26);
      w.sfx('dash', this.x);
      w.puff(this.x, this.y - 6, 8, C.white, 90);
      w.noise?.(this.x, this.y, 150 * this.st.quiet, this, false, 'step');
    }
    if (this.dashT > 0) {
      this.dashT = Math.max(0, this.dashT - dt); // exactly zero at the end: ladders and aiming wait for it
      this.vx = this.dashDir * Math.max(440, this.speed);
      this.vy = 0;
      this.dir = this.dashDir;
      this.trail.push({ x: this.x, y: this.y, a: 0.5, frame: 'run_1' });
      if (this.dashT <= 0) this.vx = this.dashDir * this.speed;
    } else if (this.slideT > 0) this.glide(dt, dir);
    else {
      const max = this.speed * (this.crouch && !w.pace ? 0.42 : 1), to = dir * max, z = Math.max(1, (this.buffs.fast?.k || 1) / 1.5);
      if (this.flung) { this.vx = this.flung.dir * 760; if ((this.flung.t -= dt) <= 0 || this.hitX) this.flung = null; }
      else this.vx = approach(this.vx, to, z * (dir ? (this.onGround ? 1500 : 1050) : this.onGround ? (w.icy ? 260 : 1900) : 520) * dt);
      if (dir) this.dir = dir;
      if (this.ride) this.vx = approach(this.vx, this.dir * this.speed, 900 * dt);
    }

    if (this.buffer > 0) {
      if (c.down && this.onPlat) { this.drop = 0.22; this.buffer = 0; this.onGround = false; this.vy = 60; this.coyote = 0; }
      else if (this.coyote > 0 && !(this.crouch && w.blocked(this.x, this.y, 18, 60))) this.leap(JUMP, 'jump');
      else if (this.jumps > 0 && this.coyote <= 0) { this.jumps--; this.leap(JUMP2, 'jump2'); w.puff(this.x, this.y, 8, '#bfe3ff', 80); }
    }
    if (w.pace && c.down && !this.onGround && this.vy > -200) this.vy += 1500 * dt; // in the runner "down" in the air means "land faster"
    if (!c.jumpHeld && this.vy < -170 && this.rising) { this.vy *= 0.52; this.rising = false; }
    if (this.dashT <= 0) this.vy = Math.min(640, this.vy + G * (this.vy > 0 ? 1.22 : 1) * dt);

    const fall = this.vy, was = this.onGround;
    w.move(this, dt);
    if (this.onGround && !was && fall > 160) {
      this.squash = Math.min(1, fall / 520);
      w.puff(this.x, this.y, Math.min(12, fall / 50), w.dust, 60);
      w.sfx('land', this.x, 1, Math.min(1, fall / 420));
      if (fall > 300) w.noise?.(this.x, this.y, 170 * this.st.quiet, this, false, 'jump');
    }
    if (this.onGround && Math.abs(this.vx) > 20) {
      this.stride += Math.abs(this.vx) * dt / Math.max(1, (this.buffs.fast?.k || 1) / 2);
      if (Math.floor(this.stride / 34) !== this.stepN) {
        this.stepN = Math.floor(this.stride / 34);
        w.sfx(w.soft ? 'stepWood' : 'step', this.x, this.crouch ? 0.8 : 1, this.crouch ? 0.3 : 0.8);
        if (w.level.ground && !this.ride) w.print(this.x - this.dir * 6, this.y);
        if (!this.crouch) w.noise?.(this.x, this.y, 118 * this.st.quiet, this, false, 'step');
      }
    }
  }
  /** A slide: low, fast and losing speed. Whoever stands in the way is knocked off their feet, shells fly over the head. */
  slide(dir) {
    const w = this.world;
    this.slideBuf = 0;
    this.slideT = SLIDE;
    this.slideDir = this.dir = dir;
    this.slideV = Math.min(1100, Math.max(Math.abs(this.vx), this.speed * 1.75));
    this.slid = new Set();
    w.sfx('slide', this.x);
    w.noise?.(this.x, this.y, 150 * this.st.quiet, this, false, 'step');
    if (this === w.me) w.stat?.('slides', 1);
  }
  glide(dt, dir) {
    const w = this.world, end = this.speed * 0.6;
    this.slideT = Math.max(0, this.slideT - dt);
    this.dir = this.slideDir;
    // In the runner the road sets the speed, everywhere else the slide loses it on the way.
    this.vx = this.slideDir * (w.pace ? this.speed : end + (this.slideV - end) * this.slideT / SLIDE);
    this.spray();
    for (const f of w.targets(this.team)) {
      // Not the obstacles of the runner, and not the neighbour: he is caught by nothing and catches himself.
      if (f.info || f.block || (f.soft && f.kind !== 'mine') || this.slid.has(f) || Math.abs(f.x - this.x) > (f.w + this.w) / 2 + 10
        || f.y < this.y - 30
        || f.y - f.h > this.y) continue;
      this.slid.add(f);
      this.inv = Math.max(this.inv, 0.2);
      w.damage(f, 14 * this.pow, { x: this.x - this.slideDir * 20, y: this.y, kick: 300, stun: 0.6, owner: this, sharp: true });
    }
    // A wall, a step off the edge and the opposite key end it before its time.
    if (this.hitX === this.slideDir || (!this.onGround && this.coyote <= 0) || dir === -this.slideDir) this.slideT = 0;
    if (!this.slideT) this.slideCd = 0.35;
  }
  spray() {
    const w = this.world, n = Math.floor(this.t * 20);
    w.bit(this.x + this.dir * 8, this.y - 2, -this.dir * rnd(30, 140), rnd(-120, -30), w.dust, rnd(0.25, 0.5), pick([2, 2, 3]), 320);
    if (n !== this.sprayN && this.slideT > 0) { this.sprayN = n; this.trail.push({ x: this.x, y: this.y, a: 0.3, frame: 'crouch' }); }
  }
  /** On the endless road crouching looks like sliding too: the legs cannot run when the knees are at the chin. */
  get sliding() { return this.slideT > 0 || (this.world.pace && this.crouch && this.onGround); }
  leap(v, name) {
    // A jump cuts the dash short instead of being eaten by it.
    if (this.dashT > 0) { this.dashT = 0; this.vx = this.dashDir * this.speed; }
    if (this.slideT > 0) { this.slideT = 0; this.slideCd = 0.35; } // the speed of a slide goes into the jump
    this.vy = -v * Math.sqrt(this.st.jump);
    this.rising = true;
    this.buffer = 0;
    this.coyote = 0;
    this.onGround = false;
    this.squash = -0.8;
    this.world.sfx(name, this.x);
    if (this === this.world.me) this.world.stat?.('jumps', 1);
    if (name === 'jump') this.world.puff(this.x, this.y, 5, this.world.dust, 50);
  }

  arming(dt, c) {
    const w = this.world;
    if (c.slot >= 0 && this.slots[c.slot]) this.pickSlot(c.slot);
    // The wheel goes through everything the hero carries and through empty hands.
    if (c.wheel) { const list = [0, 1, 2].filter(n => this.slots[n]).concat(-1), at = list.indexOf(this.bare ? -1 : this.cur),
      n = list[(at + (c.wheel > 0 ? 1 : list.length - 1)) % list.length]; if (n < 0) this.putAway(true); else this.pickSlot(n); }
    if (c.hands) this.putAway(!this.bare);
    if (c.fire && this.bare && !w.peace) this.putAway(false); // the first shot takes the weapon out by itself
    if (c.fire && w.armed && this.cool <= 0 && this === w.me) { this.cool = 1.8; w.pop(this.x, this.y - 88, 'Дома не стреляю', C.mist); }
    if (this.slots[0].kind === 'java' && this.slots[0].ammo < ARMS.java.mag) {
      this.compile += dt * (this.held && this.cur === 0 ? 1.1 : 2) * this.tempo;
      if (this.compile > 1) { this.compile = 0; this.slots[0].ammo++; if (this === w.me) w.sfx('compile', this.x); }
    }
    if (c.aim && !this.bare) this.aim = Math.atan2(c.aim.y, c.aim.x);
    else if (!c.keepAim || this.bare) this.aim = this.dir > 0 ? 0 : Math.PI;
    this.held = c.fire;
    if (!this.bare) if (c.fire || Math.abs(Math.cos(this.aim)) > 0.25 && c.aim && !(c.left || c.right)) { if (!this.dashT
      && !this.ride) this.dir = Math.cos(this.aim) >= 0 ? 1 : -1; }
    if (c.fire && this.cool <= 0 && !w.peace) this.fire();
    // One button is enough for two moves: while the first one rests it gives the second.
    if (c.ult) this.ult(this.info.ult2 && this.ultK < 100 ? 2 : 1);
    if (c.ult2) this.ult(2);
    if (c.item) this.useItem();
    if (c.nextItem) this.nextItem();
  }
  pickSlot(n) { if ((n !== this.cur || this.bare) && this.slots[n]) { this.cur = n; this.bare = false; this.world.sfx('click', this.x); } }
  /** Nothing in the hands: running is easier, and the first shot brings the weapon back. */
  putAway(on) { if (this.bare !== on) { this.bare = on; this.world.sfx(on ? 'door' : 'click', this.x, 1.6, 0.4); } }
  fire() {
    const w = this.world, s = this.arms, d = ARMS[s.kind];
    if (s.ammo <= 0) { this.cool = 0.35; if (this === w.me) w.sfx('empty', this.x); if (this === w.me
      && s.kind === 'snow') w.host.hint?.('snow'); return; }
    if (!w.free) s.ammo--;
    this.cool = 1 / (d.rate * this.tempo);
    this.recoil = Math.min(1, d.rate > 8 ? 0.35 : 1);
    if (s.kind === 'java') { throwLine(w, this, this.aim, this.line, this.pow, d.dmg); this.line = this.nextUp;
      this.nextUp = nextLine(this.line); }
    else shoot(w, this, s.kind, this.aim, this.pow);
    w.onFire?.(this, s.kind);
    w.noise?.(this.x, this.y, 300, this, false, 'shot');
    if (s.ammo <= 0 && this.cur > 0) {
      this.slots[this.cur] = null;
      w.pop(this.x, this.y - 84, `${d.name}: всё`, C.mist);
      w.sfx('gone', this.x);
      w.puff(this.x + Math.cos(this.aim) * 14, this.muzzleY, 14, C.mist, 80);
      this.cur = this.slots[1] ? 1 : this.slots[2] ? 2 : 0;
    }
  }
  /** Returns the weapon that had to be dropped, if both slots were taken. */
  take(kind, ammo = ARMS[kind].mag) {
    const same = this.slots.findIndex((s, i) => i && s?.kind === kind);
    if (same > 0) { this.slots[same].ammo = Math.min(ARMS[kind].mag * 2, this.slots[same].ammo + ammo); this.cur = same; return null; }
    let n = this.slots[1] ? (this.slots[2] ? this.cur || 1 : 2) : 1;
    const old = this.slots[n];
    this.slots[n] = { kind, ammo };
    this.cur = n;
    return old;
  }
  refill(n) {
    const s = this.slots[0], max = ARMS[s.kind].mag;
    if (s.ammo >= max) return false;
    s.ammo = Math.min(max, s.ammo + n);
    return true;
  }

  get bag() { return this.world.bag; }
  nextItem() {
    const own = Object.keys(USABLES).filter(k => this.bag[k] > 0);
    if (!own.length) return;
    this.pickItem = own[(own.indexOf(this.item) + 1) % own.length];
    this.world.sfx('click', this.x);
  }
  get item() {
    if (this.pickItem && this.bag[this.pickItem] > 0) return this.pickItem;
    return Object.keys(USABLES).find(k => this.bag[k] > 0) || null;
  }
  useItem() {
    const k = this.item, w = this.world;
    if (!k) { if (this === w.me) w.sfx('empty', this.x); return; }
    if ((k === 'mandarin' || k === 'cocoa') && this.hp >= this.maxHp) { w.pop(this.x, this.y - 84, 'Здоровье полное', C.mint); return; }
    this.bag[k]--;
    this.apply(k);
    w.spent?.(k);
  }
  apply(k) {
    const w = this.world;
    if (k === 'mandarin') this.heal(20);
    if (k === 'cocoa') this.heal(50);
    if (k === 'energy') { this.buff('fast', 1.3, 10); this.buff('tempo', 1.5, 10); w.sfx('ready', this.x); w.pop(this.x, this.y - 84,
      'БОДРОСТЬ', '#8fdc3c'); }
    if (k === 'pelmeni') { this.buff('power', 2, 10); w.sfx('ready', this.x); w.pop(this.x, this.y - 84, 'УРОН ×2', C.lemon); }
    if (k === 'plaid') { this.shield = 60; w.sfx('shield', this.x); w.pop(this.x, this.y - 84, 'УЮТ', '#ff9a9a'); }
    if (k === 'petard' || k === 'frost') {
      const a = this.aim, bomb = { kind: k, team: this.team, owner: this, x: this.x + Math.cos(a) * 14, y: this.muzzleY,
        vx: Math.cos(a) * 300 + this.vx * 0.4, vy: Math.sin(a) * 300 - 150, g: 760, r: 6, dmg: 0, life: 1.15, bomb: k, soft: true,
        bounce: 3 };
      w.shot(bomb);
      w.sfx('swing', this.x);
    }
  }
  heal(n) {
    const got = Math.min(n, this.maxHp - this.hp), w = this.world;
    this.hp += got;
    if (got > 0) { w.pop(this.x, this.y - 78, `+${Math.round(got)}`, C.mint); w.sfx('heal', this.x); for (let i = 0; i < 7;
      i++) w.bit(this.x + rnd(-12, 12), this.y - rnd(60), 0, -40, C.mint, 0.7, 2, -20); }
    return got;
  }
  toggleBoard() {
    const w = this.world;
    if (this.ride) { this.ride = null; w.sfx('back', this.x); return; }
    if (!this.st.board || w.noBoard) return;
    if (this.boardCd > 0) { w.pop(this.x, this.y - 84, `Доска: ${Math.ceil(this.boardCd)} с`, C.mist); return; }
    this.slideT = 0;
    this.ride = { id: this.st.board, t: 10 };
    this.boardCd = 26;
    w.sfx('ready', this.x);
    w.puff(this.x, this.y, 14, C.white, 110);
  }
  breakBoard() {
    const w = this.world, id = this.ride.id;
    this.ride = null;
    this.inv = 1.1;
    w.sfx('pry', this.x);
    w.puff(this.x, this.y - 6, 18, id === 'plywood' ? C.wood : '#9fe8ff', 130);
    w.shake(0.25);
    if (id === 'rocket' || id === 'aurora') w.boom(this.x, this.y - 10, 90, 45 * this.pow, this.team, { owner: this });
  }
  effects(dt) {
    const w = this.world, b = this.ride;
    if (b) {
      b.t -= dt;
      if (b.id === 'rocket' || b.id === 'aurora') w.bit(this.x - this.dir * 26, this.y - 5, -this.dir * 90, rnd(-20, 20),
        pick(b.id === 'aurora' ? [C.mint, '#8a6cf0', '#ff8ae0'] : [C.lemon, '#ff9a4a']), 0.4, 3);
      for (const f of w.targets(this.team)) if (Math.abs(f.x - this.x) < 34 && f.y > this.y - 60 && f.y - f.h < this.y
        && !(f.rammed > w.t)) {
        f.rammed = w.t + 0.7;
        if (b.id !== 'plywood') w.damage(f, b.id === 'edge' ? 10 : 34 * this.pow, { x: this.x, y: this.y, kick: 240,
          ice: b.id !== 'rocket' ? 2 : 0, owner: this });
      }
      if (b.t <= 0) { this.ride = null; w.puff(this.x, this.y, 10, C.white, 80); w.sfx('back', this.x); }
    }
    if (this.has('turbo')) {
      this.trail.push({ x: this.x, y: this.y, a: 0.4, frame: 'run_1', tint: pick(['#ff7ad9', '#5fd9e8', C.lemon]) });
      for (const f of w.targets(this.team)) if (dist(f.x, f.y - f.h / 2, this.x, this.y - 30) < 46 && !(f.rammed > w.t)) {
        f.rammed = w.t + 0.35; w.damage(f, 30 * this.pow, { x: this.x, y: this.y, kick: 320, owner: this, sharp: true }); }
    }
    if (this.formT > 0 && this.castT <= 0) this.power(dt);
    if (this.has('rainbow')) { this.trail.push({ x: this.x, y: this.y, a: 0.34, tint: rainbow(this.t) });
      if (Math.floor(this.t * 2) !== this.rb) { this.rb = Math.floor(this.t * 2); this.hp = Math.min(this.maxHp, this.hp + 3); } }
    for (const g of this.trail) g.a -= dt * 2.4;
    this.trail = this.trail.filter(g => g.a > 0).slice(-12);
  }
  ult(n = 1) {
    const w = this.world, i = this.info, key = n > 1 ? 'ult2K' : 'ultK', name = n > 1 ? i.ult2 : i.ult, cd = n > 1 ? i.cd2 : i.cd;
    if (!name || this.castT > 0) return;
    if (this[key] < 100) { if (this === w.me) { w.sfx('deny', this.x); w.pop(this.x, this.y - 84,
      `${name}: ${cd ? `${Math.ceil((100 - this[key]) / 100 * cd)} с` : `${Math.floor(this[key])}%`}`, C.mist); } return; }
    this[key] = 0;
    this.perform(n);
    w.shake(0.35);
    w.flash(0.22);
    w.fx.push({ kind: 'ring', x: this.x, y: this.y - 34, r: 90, t: 0, life: 0.45, c: C.lemon });
    ULTS[n > 1 ? `${this.id}2` : this.id](w, this);
    w.host.onUlt?.(this, n);
  }
  /** What everybody sees and hears: the pose, the second body and the voice, once per activation. */
  perform(n = 1) {
    const i = this.info, voice = n > 1 ? i.sound2 : i.sound;
    if (i.cast) { this.castN = n; this.castT = this.castLen = i.cast; this.inv = Math.max(this.inv, i.cast + 0.1); }
    if (i.lasts) this.formT = i.lasts + i.cast;
    if (voice) this.world.clip(voice, this.x); else this.world.sfx(i.form ? 'roar' : 'ulti', this.x);
  }
  /** The body of the moment: the second one is worn while the power lasts. */
  get body() { return this.formT > 0 && this.castT <= 0 && this.second?.art.idle ? this.second : this.sheet; }
  /** While the power lasts it works by itself: lasers burn along the look, kagune and lightning reach for those who are near. */
  power(dt) {
    const w = this.world, laser = this.id === 'oldgod';
    this.tickT = (this.tickT || 0) - dt;
    if (this.tickT > 0) return;
    this.tickT = laser ? 0.1 : 0.3;
    if (laser) {
      for (const [x, y, len, a] of this.beams()) for (const f of w.targets(this.team)) {
        const px = f.x - x, py = f.y - f.h / 2 - y, u = px * Math.cos(a) + py * Math.sin(a);
        if (u < 0 || u > len + f.w / 2 || Math.abs(py * Math.cos(a) - px * Math.sin(a)) > Math.max(f.w, f.h * 0.7) / 2 + 3) continue;
        if (f.info) { if (f.laserT > w.t) continue; f.laserT = w.t + 0.6; }
        w.damage(f, (f.info ? 14 : 6) * this.pow, { x: this.x, y: this.y, owner: this, sharp: true, quiet: true, burn: 0.6 });
      }
      w.sfx('spark', this.x);
      return;
    }
    const near = w.targets(this.team).filter(f => !f.block && dist(f.x, f.y - f.h / 2, this.x, this.y - 34) < 110).sort((a, b) =>
      Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
    if (!near) return;
    w.fx.push({ kind: this.id === 'arima' ? 'zap' : 'claw', pts: [[this.x, this.y - 38], [near.x, near.y - near.h / 2]], t: 0, life: 0.2,
      draw: whip });
    w.damage(near, 8 * this.pow, { x: this.x, y: this.y, owner: this, sharp: true, kick: 120 });
    w.sfx(this.id === 'arima' ? 'zap' : 'swing', this.x);
  }
  /** Two rays from the eyes to the first wall: [x, y, length, angle]. */
  beams() {
    const w = this.world, e = EYES[this.frame()] || EYES.idle, a = this.aim, side = Math.cos(a) < 0 ? -1 : 1;
    this.dir = side;
    return [0, 2].map(i => {
      const x = this.x + e[i] * side, y = this.y + e[i + 1];
      let d = 8;
      while (d < 560 && !w.solidAt(x + Math.cos(a) * d, y + Math.sin(a) * d)) d += 8;
      return [x, y, d, a];
    });
  }
  charge(k) { if (this.info.cd) return; const old = this.ultK; this.ultK = Math.min(100, old + k); if (old < 100 && this.ultK >= 100
    && this === this.world.me) {
    this.world.sfx('ready', this.x); this.world.host.hint?.('ult'); } }

  /** `why` is shown on the defeat screen: the player must understand what happened. */
  hurt(dmg, fromX, why = '', foe = null) {
    const w = this.world;
    if (this.inv > 0 || this.gone || this.hidden || this.lock > 0 || w.safe || this.has('turbo')) return false;
    if (save.god && this === w.me && !this.fair) { w.pop(this.x, this.y - 80, 'мимо', C.mint); this.inv = 0.6; return false; }
    if (this.ride) { this.breakBoard(); return false; }
    if (foe && this.st.hat === 'santa' && this.santa <= 0) {
      this.santa = 8; this.inv = 0.8;
      w.pop(this.x, this.y - 88, 'Шапка спасла!', '#ff9a9a'); w.sfx('block', this.x); w.puff(this.x, this.y - 64, 12, C.red, 100);
      return false;
    }
    dmg *= w.host.hard ?? 1;
    if (this.shield > 0) { const s = Math.min(this.shield, dmg); this.shield -= s; dmg -= s; w.sfx('block', this.x); w.pop(this.x,
      this.y - 80, 'щит', '#a9d8ff'); if (dmg <= 0) { this.inv = 0.4; return false; } }
    this.hp -= dmg;
    this.hitAt = w.t;
    this.inv = 0.95;
    this.flash = 1;
    this.climb = null;
    this.slideT = 0;
    const k = fromX === undefined ? 0 : this.x >= fromX ? 1 : -1;
    if (!w.pace) this.vx = k * 210;
    this.vy = w.pace ? Math.min(this.vy, -120) : -190;
    this.onGround = false;
    this.rising = false;
    w.sfx('hurt', this.x);
    w.shake(0.42);
    w.stop(0.06);
    w.pop(this.x, this.y - 78, `−${Math.round(dmg)}`, '#ff8a8a', 1.2);
    if (this === w.me) w.redness = 1;
    if (this === w.me && this.hp > 0 && this.hp <= this.maxHp * 0.34 && !(this.moan > w.t)) { this.moan = w.t + 25; w.pop(this.x,
      this.y - 104, VOICE[this.id].low, '#ffb0b0', 1.1); }
    if (this.hp <= 0) { this.hp = 0; w.fallen(this, why); }
    return true;
  }

  frame() {
    if (this.castT > 0) return `ult${this.castN > 1 ? 2 : ''}_${clamp(Math.ceil((1 - this.castT / this.castLen) * 4), 1, 4)}`;
    if (this.climb) return Math.floor(this.stride / 15) % 2 ? 'run_2' : 'run_4';
    if (this.dashT > 0) return 'run_1';
    if (this.ride) return this.onGround ? 'crouch' : 'jump';
    if (!this.onGround) return 'jump';
    if (this.crouch) return 'crouch';
    if (Math.abs(this.vx) > 18) return `run_${Math.floor(this.stride / 19) % 4 + 1}`;
    return (this.ny || this.info.cast) && Math.floor(this.t * 1.7) % 2 ? 'idle_2' : 'idle';
  }
  draw(st, cx) {
    const w = this.world, f = this.frame(), breath = f.startsWith('idle') ? Math.sin(this.t * 2.6) * 0.012 : 0, sq = this.squash * 0.12;
    if (this.hidden) return;
    w.shadow(this.x, this.y, 15);
    this.pet?.draw(cx, st);
    this.helper?.draw(cx, st);
    if (this.ride) { const b = boardArt(this.ride.id); cx.drawImage(b, Math.round(this.x - 33), Math.round(this.y - 10)); }
    const i = this.info, hot = this.formT > 0 && i.aura;
    for (const g of this.trail) st.char({ sheet: this.body, frame: g.frame || f, x: g.x, y: g.y, flip: this.dir < 0, alpha: g.a,
      tint: [g.tint || '#bfe3ff', 0.75], z: -1 });
    const rot = this.lean();
    const blink = this.inv > 0 && !this.dashT && Math.floor(this.t * 18) % 2 ? 0.45 : 1, hat = this.st.hat && !(this.ny
      && this.info.png) ? putHat(this.st.hat) : null;
    const glow = hot ? [i.aura, 0.1] : this.has('power') ? ['#ffd95e', 0.22] : this.has('rainbow') ? [rainbow(this.t), 0.28] : null;
    if (hot) { st.glow(this.x, this.y - 36, 74 + Math.sin(this.t * 9) * 8, i.aura, 0.55); st.light(this.x, this.y - 36, 150, i.aura, 0.8); }
    if (this.formT > 0 && this.castT <= 0 && this.id === 'oldgod') drawBeams(st, this);
    st.char({ sheet: this.body, frame: f, x: this.x, y: this.y - (this.ride ? 9 : this.sliding ? -3 : 0), flip: this.dir < 0, rot,
      sx: 1 + sq - breath,
      sy: 1 - sq + breath, flash: this.flash, alpha: this.gone ? 0 : blink, hat, tint: glow,
      [Math.sin(this.aim) < -0.3 ? 'under' : 'extra']: (this.climb && !this.held) || (w.peace && !w.armed) || this.gone
        || this.bare ? null : (x,
        S) => this.drawArm(x, S),
        z: this === w.me ? 2 : 1 });
    if (this.shield > 0 || this.has('guard')) { st.over(m => { const k = view(st); m.globalAlpha = 0.5 + Math.sin(this.t * 6) * 0.12;
      m.strokeStyle = '#a9d8ff'; m.lineWidth = 2 * k; m.beginPath(); m.ellipse(st.sx(this.x), st.sy(this.y - 34), 30 * k, 42 * k, 0, 0,
      TAU); m.stroke(); m.globalAlpha = 0.12; m.fillStyle = '#5aa7f2'; m.fill(); }); }
    st.light(this.x, this.y - 40, 92, '#cfd8ff', 0.34);
    if (this.has('rainbow')) st.glow(this.x, this.y - 34, 70, rainbow(this.t), 0.5);
  }
  /** How far the body tilts: this replaces the poses that the PNG sets do not have. */
  lean() {
    if (this.dashT > 0) return 0.3 * this.dashDir;
    if (this.sliding) return -0.36 * this.dir; // feet first
    if (this.climb) return Math.sin(this.stride / 10) * 0.05;
    if (!this.onGround) return clamp(this.vx / 1500, -0.12, 0.12) + (this.flash > 0 ? -0.2 * this.dir : 0);
    return this.ride ? 0.05 * this.dir : clamp(this.vx / 4200, -0.05, 0.05);
  }
  drawArm(x, S) {
    const s = this.arms, k = s.kind, im = arm(k), [gx, gy] = GRIP[k], a = this.aim, back = Math.cos(a) < 0;
    x.save();
    x.translate(Math.cos(a) * (13 - this.recoil * 6) * S, ((this.crouch ? -20 : -28) + Math.sin(a) * 9) * S);
    x.rotate(a - (back ? -1 : 1) * this.recoil * 0.22);
    x.scale(1, back ? -1 : 1);
    if (!(k === 'snow' && s.ammo <= 0)) x.drawImage(im, -gx * S, -gy * S, im.width * S, im.height * S);
    x.restore();
  }
}
/** Pictures of the effects come with the first use. */
const art = {};
export const fxArt = name => { if (!(name in art)) { art[name] = null; image(`sprites/fx/${name}.png`).then(im => { art[name] = im; },
  () => {}); } return art[name]; };
function whip(cx, f, k) {
  const [[x0, y0], [x1, y1]] = f.pts;
  for (const [c, w] of [['#3a060c', 9], ['#b3202c', 6], ['#ff5a62', 2]]) { cx.strokeStyle = c; cx.lineWidth = w * (1 - k * 0.6);
    cx.beginPath(); cx.moveTo(x0, y0); cx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 40 * (1 - k), x1, y1); cx.stroke(); }
}
function drawBeams(st, h) {
  const cx = st.front.cx, n = Math.floor(h.t * 16) % 4 + 1, beam = fxArt(`laser_beam_${n}`), hit = fxArt(`laser_hit_${n}`),
    start = fxArt(`laser_start_${n}`);
  for (const [x, y, len, a] of h.beams()) {
    cx.save(); cx.translate(x, y); cx.rotate(a);
    if (beam) for (let i = 0; i < len; i += 16) cx.drawImage(beam, 0, 0, Math.min(16, len - i), 8, i, -3, Math.min(16, len - i), 6);
    if (start) cx.drawImage(start, -4, -4);
    cx.restore();
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    if (hit) cx.drawImage(hit, Math.round(ex - 9), Math.round(ey - 9), 18, 18);
    for (let d = 20; d < len; d += 90) st.light(x + Math.cos(a) * d, y + Math.sin(a) * d, 60, '#ff5a3a', 0.8);
    st.glow(ex, ey, 34, '#ff5a3a', 0.8);
  }
}
const view = st => (st.sx(1) - st.sx(0));
