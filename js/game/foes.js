import { clamp, dist, rnd, chance, approach, TAU } from '../core/util.js';
import { C } from '../art/palette.js';
import { foeArt, flashArt } from '../art/foeart.js';
import { rim } from '../art/paint.js';

/** hp, body size, contact damage, MMR and gifts for a win. */
export const FOES = {
  snowball: { name: 'Снежок-злюка', hp: 22, w: 24, h: 26, dmg: 12, mmr: 3, loot: 2 },
  penguin: { name: 'Скользящий пингвин', hp: 32, w: 24, h: 40, dmg: 16, mmr: 4, loot: 2 },
  crow: { name: 'Пикирующая ворона', hp: 16, w: 24, h: 18, dmg: 12, mmr: 4, loot: 2, fly: true },
  rider: { name: 'Курьер-лихач', hp: 46, w: 40, h: 60, dmg: 18, mmr: 6, loot: 4 },
  bat: { name: 'Летучая мышь', hp: 14, w: 22, h: 16, dmg: 10, mmr: 3, loot: 1, fly: true },
  beetle: { name: 'Кристальный жук', hp: 48, w: 44, h: 30, dmg: 16, mmr: 6, loot: 4, heavy: true },
  gunner: { name: 'Снеговик-стрелок', hp: 42, w: 32, h: 66, dmg: 10, mmr: 6, loot: 3, heavy: true },
  mine: { name: 'Ёлочная мина', hp: 8, w: 24, h: 38, dmg: 26, mmr: 3, loot: 2, heavy: true },
};
const G = 1150;

export class Foe {
  constructor(w, kind, x, y, o = {}) {
    const d = FOES[kind];
    Object.assign(this, { kind, d, x, y, w: d.w, h: d.h, vx: 0, vy: 0, hp: d.hp * (o.hp || 1), max: d.hp * (o.hp || 1), dir: o.dir || -1,
      st: 'idle', t: rnd(0.6),
      home: x, homeY: y, onGround: false, flash: 0, slow: 0, burn: 0, stun: 0, ice: 0, charm: 0, frame: '', age: rnd(9), id: w.nextId++,
        dead: false, ...o.extra });
    this.y0 = y;
    this.fly = !!d.fly;
    if (this.big) { this.w *= this.big; this.h *= this.big; }
  }
  /** Shared part: statuses, target choice, gravity, contact damage. */
  update(w, dt) {
    this.age += dt;
    this.flash = Math.max(0, this.flash - dt * 6);
    this.stun = Math.max(0, this.stun - dt);
    this.ice = Math.max(0, this.ice - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.charm = Math.max(0, this.charm - dt);
    this.knee = Math.max(0, (this.knee || 0) - dt);
    if (this.fling) { w.carry(this, dt); return; }
    if (this.burn > 0) {
      this.burn -= dt;
      this.burnT = (this.burnT || 0) + dt;
      if (this.burnT > 0.3) { this.burnT = 0; w.damage(this, 2.4, { quiet: true, owner: this.burner }); w.puff(this.x,
        this.y - this.h * 0.6, 2, '#ff9a4a', 40); }
      if (this.dead) return;
    }
    const still = this.ice > 0 || this.stun > 0, k = still ? 0 : this.slow > 0 ? 0.4 : 1;
    this.prey = this.charm > 0 ? w.nearestFoe(this) : w.nearestHero(this.x, this.y);
    if (!still) this[this.kind](w, dt * k, this.prey, k);
    if (!this.fly || still) this.vy += G * dt;
    if (still && this.onGround) this.vx = approach(this.vx, 0, 900 * dt);
    const vx = this.vx, vy = this.vy;
    if (k > 0 && k < 1) { this.vx *= 0.5; if (this.fly) this.vy *= 0.5; }
    if (this.fly && !still) { this.x += this.vx * dt; this.y += this.vy * dt; } else w.move(this, dt);
    if (k > 0 && k < 1) { if (this.vx) this.vx = vx; if (this.fly) this.vy = vy; }
    if (this.y > w.level.h + 60) { this.dead = true; return; }
    if (!still && !this.soft) {
      if (this.charm > 0) {
        const p = this.prey;
        if (p && this.touches(p) && !(this.biteT > 0)) { this.biteT = 0.5; w.damage(p, this.d.dmg, { x: this.x, y: this.y, kick: 160 }); }
        this.biteT = Math.max(0, (this.biteT || 0) - dt);
      } else for (const h of w.heroes) if (this.touches(h) && !this.stomped(w, h, dt)) h.hurt(this.d.dmg, this.x, this.d.name, this);
    }
  }
  /** What a throw into a wall and a look of an emperor do to it. */
  slam() { this.go('idle'); }
  kneel(knee, hold) { this.knee = knee; this.stun = Math.max(this.stun, hold); this.vx = 0; }
  touches(o) { return Math.abs(o.x - this.x) < (o.w + this.w) / 2 - 3 && o.y > this.y - this.h + 3 && o.y - o.h < this.y - 3; }
  /** Landing on a head hurts the enemy and tosses the hero up. Crystals are the exception: they are sharp. */
  stomped(w, h, dt) {
    // What counts is where the feet were a frame ago: above the head it is a jump on it, however fast the fall was.
    const feet = h.y - h.vy * dt, top = this.y - this.h - (this.fly ? this.vy * dt : 0);
    if (this.kind === 'beetle' || w.pace || h.remote || h.vy < 40 || feet > top + 9) return false;
    h.vy = -350;
    h.rising = false;
    h.jumps = 1;
    h.inv = Math.max(h.inv, 0.25);
    w.sfx('jump2', this.x, 0.8);
    w.puff(this.x, this.y - this.h, 10, C.white, 110);
    w.pop(this.x, this.y - this.h - 22, 'Бум!', C.lemon);
    w.damage(this, 14 * h.pow, { x: this.x, y: this.y, owner: h, sharp: true, stun: 0.3 });
    return true;
  }
  sees(w, p, r = 270) { return p && !p.gone && dist(this.x, this.y, p.x, p.y) < r && w.clear(this.x, this.y - this.h * 0.7, p.x,
    p.y - p.h * 0.6); }
  go(st) { this.st = st; this.t = 0; }

  snowball(w, dt, p) {
    this.t += dt;
    if (this.onGround) this.vx = approach(this.vx, 0, 700 * dt);
    if (this.st === 'idle') {
      this.frame = '';
      if (this.sees(w, p) && this.onGround) { this.dir = p.x > this.x ? 1 : -1; if (this.t > 0.7) this.go('crouch'); }
      else if (this.t > 2.2 && this.onGround) { this.dir = Math.abs(this.x - this.home) > 60 ? Math.sign(this.home - this.x) : -this.dir;
        this.vx = this.dir * 70; this.vy = -130; this.t = 0; }
    } else if (this.st === 'crouch') {
      this.frame = 'crouch';
      if (this.t > 0.36) { this.vx = this.dir * clamp(Math.abs(p ? p.x - this.x : 90) * 1.25, 90, 190); this.vy = -330; this.go('air');
        w.sfx('jump', this.x, 0.5); }
    } else {
      this.frame = 'air';
      if (this.onGround && this.t > 0.1) { w.puff(this.x, this.y, 7, C.white, 70); w.sfx('land', this.x, 0.7); this.go('idle'); }
    }
  }
  penguin(w, dt, p) {
    this.t += dt;
    if (this.st === 'idle') {
      this.h = 40;
      this.frame = Math.floor(this.age * 5) % 2 ? 'step' : '';
      if (this.sees(w, p, 250) && Math.abs(p.y - this.y) < 46) { this.dir = p.x > this.x ? 1 : -1; this.vx = 0; w.mark(this, '!');
        w.sfx('squeak', this.x); this.go('warn'); } else {
        if (Math.abs(this.x - this.home) > 80) this.dir = Math.sign(this.home - this.x);
        this.vx = this.dir * 34;
        if (this.hitX) this.dir *= -1;
      }
    } else if (this.st === 'warn') { this.frame = 'warn'; this.vx = -this.dir * 24; if (this.t > 0.46) { this.vx = this.dir * 350;
      this.go('slide'); w.sfx('dash', this.x, 0.7); } }
    else if (this.st === 'slide') {
      this.h = 18; this.frame = 'slide';
      this.vx = approach(this.vx, 0, 190 * dt);
      if (chance(dt * 40)) w.puff(this.x - this.dir * 14, this.y - 2, 1, C.white, 50);
      if (this.hitX || Math.abs(this.vx) < 60 || this.t > 1.5) { if (this.hitX) w.shake(0.1); this.go('dizzy'); }
    } else { this.frame = 'dizzy'; this.h = 18; this.vx = approach(this.vx, 0, 600 * dt); if (this.t > 0.85) this.go('idle'); }
  }
  crow(w, dt, p) {
    this.t += dt;
    if (this.st === 'idle') {
      const tx = p ? p.x + Math.sin(this.age * 0.9) * 120 : this.home, ty = Math.min(this.homeY + 40,
        (p ? p.y : this.y) - 128 + Math.sin(this.age * 2) * 12);
      const far = !p || dist(this.x, this.y, p.x, p.y) > 420, gx = far ? this.home + Math.sin(this.age * 0.6) * 60 : tx,
        gy = far ? this.homeY : ty;
      this.vx = approach(this.vx, clamp((gx - this.x) * 1.8, -150, 150), 420 * dt);
      this.vy = approach(this.vy, clamp((gy - this.y) * 2, -130, 130), 420 * dt);
      this.dir = this.vx > 0 ? 1 : -1;
      this.frame = Math.floor(this.age * 7) % 2 ? 'up' : '';
      if (!far && this.t > 1.9 && this.sees(w, p, 260)) { this.go('warn'); w.sfx('caw', this.x); w.mark(this, '!'); }
    } else if (this.st === 'warn') {
      this.vx *= 0.9; this.vy = -30; this.frame = Math.floor(this.age * 16) % 2 ? 'up' : '';
      if (p) this.dir = p.x > this.x ? 1 : -1;
      if (this.t > 0.5 && p) { const a = Math.atan2(p.y - 30 - this.y, p.x - this.x); this.vx = Math.cos(a) * 350;
        this.vy = Math.sin(a) * 350; this.go('dive'); }
    } else if (this.st === 'dive') {
      this.frame = 'dive';
      if (this.t > 0.62 || w.solidAt(this.x, this.y + 4)) { if (w.solidAt(this.x, this.y + 4)) { this.y -= 6; w.puff(this.x, this.y, 5,
        C.white, 60); } this.go('idle'); this.vy = -160; }
    }
  }
  rider(w, dt, p) {
    this.t += dt;
    if (this.st === 'idle') {
      this.vx = approach(this.vx, this.dir * 70, 300 * dt);
      if (this.hitX || Math.abs(this.x - this.home) > 170) this.dir = this.hitX ? -this.dir : Math.sign(this.home - this.x);
      this.frame = '';
      if (this.sees(w, p, 330) && Math.abs(p.y - this.y) < 70) { this.dir = p.x > this.x ? 1 : -1; this.go('warn'); w.sfx('horn', this.x);
        w.mark(this, '!'); }
    } else if (this.st === 'warn') { this.frame = Math.floor(this.age * 14) % 2 ? 'warn' : ''; this.vx = approach(this.vx, -this.dir * 30,
      500 * dt); if (this.t > 0.55) this.go('ride'); }
    else if (this.st === 'ride') {
      this.frame = 'warn';
      this.vx = approach(this.vx, this.dir * 290, 620 * dt);
      if (this.t > 0.55 && !this.thrown && p && Math.abs(p.x - this.x) < 200) {
        this.thrown = true;
        w.shot({ kind: 'parcel', team: this.charm > 0 ? 'ally' : 'foe', x: this.x, y: this.y - 50, vx: this.dir * 150, vy: -260, g: 700,
          r: 8, dmg: 12, life: 2, name: 'Посылка', draw: drawParcel });
      }
      if (this.hitX) { w.shake(0.2); w.sfx('hit', this.x); w.puff(this.x + this.dir * 20, this.y - 20, 8, C.white, 90); this.stun = 0.9;
        this.thrown = false; this.dir *= -1; this.go('idle'); } else if (this.t > 1.5) { this.thrown = false; this.home = this.x;
        this.go('idle'); }
    }
  }
  bat(w, dt, p) {
    this.t += dt;
    if (this.st === 'idle') { this.frame = 'sleep'; this.vx = this.vy = 0; this.soft = true; if (p && dist(this.x, this.y, p.x,
      p.y - 30) < 170 * (p.quiet ? 0.5 : 1)) { this.soft = false; this.go('fly'); w.sfx('squeak', this.x, 0.7); } } else {
      this.frame = Math.floor(this.age * 10) % 2 ? 'up' : '';
      const a = p ? Math.atan2(p.y - 34 - this.y, p.x - this.x) : 0, v = this.st === 'rest' ? -70 : 120;
      this.vx = approach(this.vx, Math.cos(a) * v, 300 * dt) + Math.cos(this.age * 6) * 3;
      this.vy = approach(this.vy, Math.sin(a) * v + Math.sin(this.age * 7) * 90, 460 * dt);
      this.dir = this.vx > 0 ? 1 : -1;
      if (w.solidAt(this.x + this.vx * dt * 2, this.y - 8)) this.vx *= -0.8;
      if (w.solidAt(this.x, this.y + this.vy * dt * 2)) this.vy = -Math.abs(this.vy) * 0.8;
      if (this.st === 'fly' && this.t > 2.6) this.go('rest');
      if (this.st === 'rest' && this.t > 0.9) this.go('fly');
    }
  }
  beetle(w, dt, p) {
    this.t += dt;
    this.frame = Math.floor(this.age * 4) % 2 ? 'step' : '';
    const want = p && dist(this.x, this.y, p.x, p.y) < 260 ? Math.sign(p.x - this.x)
      || 1 : Math.abs(this.x - this.home) > 70 ? Math.sign(this.home - this.x) : this.dir;
    // Turning takes time: that is the window to run behind it.
    if (want !== this.dir) { this.turn = (this.turn || 0) + dt; this.vx = 0; if (this.turn > 0.75) { this.dir = want; this.turn = 0;
      } } else { this.turn = 0; this.vx = this.dir * 46; }
    if (this.hitX) this.dir *= -1;
    if (this.t > 3.4 && this.sees(w, p, 230)) {
      this.t = 0;
      w.sfx('ice', this.x);
      for (let i = -1; i <= 1; i++) w.shot({ kind: 'shard', team: this.charm > 0 ? 'ally' : 'foe', x: this.x, y: this.y - 34,
        vx: this.dir * 70 + i * 80, vy: -250, g: 520, r: 5, dmg: 10, life: 2, name: this.d.name });
    }
  }
  gunner(w, dt, p) {
    this.t += dt;
    if (p) this.dir = p.x > this.x ? 1 : -1;
    if (this.st === 'idle') { this.frame = ''; if (this.t > 1.3 && this.sees(w, p, 340)) { this.go('aim'); w.mark(this, '!');
      } } else if (this.st === 'aim') {
      this.frame = 'aim';
      if (this.t > 0.55) {
        for (let i = 0; i < 3; i++) w.later(i * 0.17, () => {
          if (this.dead || this.stun > 0 || this.ice > 0 || !this.prey) return;
          const q = this.prey, dx = q.x + q.vx * 0.35 - this.x, tt = clamp(Math.abs(dx) / 260, 0.35, 1.05), y0 = this.y - 58;
          w.shot({ kind: 'foesnow', team: this.charm > 0 ? 'ally' : 'foe', x: this.x + this.dir * 14, y: y0, vx: dx / tt,
            vy: (q.y - 36 - y0) / tt - 260 * tt, g: 520, r: 6, dmg: 10, life: 2, name: this.d.name });
          w.sfx('snow', this.x);
        });
        this.go('idle');
      }
    }
  }
  mine(w, dt, p) {
    this.t += dt;
    this.soft = true;
    if (this.st === 'idle') { this.frame = this.age % 3 < 0.2 ? 'awake' : 'sleep'; if (p && Math.abs(p.x - this.x) < 62
      && Math.abs(p.y - this.y) < 80) { this.go('lit'); w.mark(this, '!'); } } else {
      this.frame = Math.floor(this.t * 14) % 2 ? 'lit' : 'awake';
      if (Math.floor(this.t * 9) !== this.beep) { this.beep = Math.floor(this.t * 9); w.sfx('beep', this.x); }
      if (this.t > 0.85) { this.dead = true; w.boom(this.x, this.y - 18, 70, this.d.dmg, 'all', { name: this.d.name }); }
    }
  }

  draw(cx, w, st) {
    const f = this.flash > 0.5 ? flashArt : foeArt, im = this.rimmed ? rim(f(this.kind, this.frame || '')) : f(this.kind, this.frame
      || ''), x = Math.round(this.x), y = Math.round(this.y);
    w.shadow(this.x, this.y, this.w * 0.5, this.fly);
    cx.save();
    cx.translate(x + (this.st === 'lit' ? Math.round(Math.sin(this.age * 60)) : 0), y + (this.kind === 'bat' ? 6 : 1));
    cx.scale((this.dir < 0 ? -1 : 1) * (this.big || 1), (this.big || 1) * (this.knee > 0 ? 0.72 : 1));
    cx.drawImage(im, -im.width >> 1, -im.height + (this.rimmed ? 3 : 0));
    cx.restore();
    if (this.kind === 'beetle') { st.light(x, y - 24, 70, '#8fe8ff', 0.7); st.glow(x, y - 26, 26, '#4fd6a8', 0.4); }
    if (this.st === 'lit') st.glow(x, y - 40, 24, '#ff6b6b', 0.7);
    if (this.ice > 0) { cx.globalAlpha = 0.6; cx.fillStyle = '#9fdcf0'; cx.fillRect(x - this.w / 2 - 4, y - this.h - 4, this.w + 8,
      this.h + 4); cx.fillStyle = C.white; cx.fillRect(x - this.w / 2 - 4, y - this.h - 4, this.w + 8, 2); cx.fillRect(x - this.w / 2,
      y - this.h, 2, this.h * 0.5); cx.globalAlpha = 1; }
    if (this.stun > 0.2) for (let i = 0; i < 3; i++) { const a = this.age * 6 + i / 3 * TAU; cx.fillStyle = C.lemon;
      cx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y - this.h - 6 + Math.sin(a) * 4), 2, 2); }
    if (this.charm > 0) { cx.fillStyle = '#ff8ae0'; cx.fillRect(x - 3, y - this.h - 12, 2, 2); cx.fillRect(x + 1, y - this.h - 12, 2, 2);
      cx.fillRect(x - 3, y - this.h - 10, 6, 2); cx.fillRect(x - 1, y - this.h - 8, 2, 2); }
    if (this.hp < this.max) { const k = clamp(this.hp / this.max, 0, 1); cx.fillStyle = C.line; cx.fillRect(x - 13, y - this.h - 9, 26,
      4); cx.fillStyle = k > 0.5 ? C.mint : k > 0.25 ? C.gold : C.red; cx.fillRect(x - 12, y - this.h - 8, Math.round(24 * k), 2); }
  }
}
function drawParcel(cx, s, t) {
  cx.save(); cx.translate(Math.round(s.x), Math.round(s.y)); cx.rotate(Math.round(t * 8) * 0.4);
  cx.fillStyle = C.line; cx.fillRect(-8, -8, 16, 16); cx.fillStyle = C.wood; cx.fillRect(-7, -7, 14, 14); cx.fillStyle = C.lemon;
    cx.fillRect(-1, -7, 3, 14); cx.restore();
}
