import { approach, clamp, dist, rnd, damp } from '../core/util.js';
import { pet as petArt } from '../art/gear.js';
import { PETS } from '../data/stuff.js';
import { C } from '../art/palette.js';
import { bubble } from '../core/text.js';

function nearest(w, h, r) {
  let best = null, d0 = r;
  for (const f of w.targets(h.team)) { const d = dist(h.x, h.y - 30, f.x, f.y - f.h / 2); if (d < d0 && !f.soft && w.clear(h.x, h.y - 40,
    f.x, f.y - f.h / 2)) { best = f; d0 = d; } }
  return best;
}

export class Pet {
  constructor(hero, id) {
    Object.assign(this, { hero, id, fly: !!PETS[id].fly, x: hero.x - 30, y: hero.y, vx: 0, vy: 0, w: 14, h: 18, dir: 1, t: rnd(5), cd: 2,
      onGround: false });
  }
  update(w, dt) {
    const h = this.hero, tx = h.x - h.dir * 34;
    this.t += dt;
    this.cd -= dt;
    if (this.fly) {
      this.x = damp(this.x, tx, 4, dt);
      this.y = damp(this.y, h.y - 62 + Math.sin(this.t * 2.4) * 6, 5, dt);
      this.vx = tx - this.x;
    } else {
      const d = tx - this.x;
      this.vx = approach(this.vx, Math.abs(d) > 12 ? clamp(d * 5, -340, 340) : 0, 1400 * dt);
      this.vy = Math.min(600, this.vy + 1150 * dt);
      const was = this.x;
      w.move(this, dt);
      if ((this.hitX || h.y < this.y - 30) && this.onGround && Math.abs(d) > 14) this.vy = -390;
      if (dist(this.x, this.y, h.x, h.y) > 300 || (h.climb && Math.abs(h.y - this.y) > 90)) { this.x = h.x; this.y = h.y; this.vy = 0;
        w.puff(this.x, this.y - 8, 6, C.white, 50); }
      this.moving = Math.abs(this.x - was) > 0.4;
    }
    if (Math.abs(this.vx) > 8) this.dir = this.vx > 0 ? 1 : -1; else this.dir = h.dir;
    this.act?.();
    this[this.id]?.(w, h, dt);
  }
  shoot(w, h, dmg, o = {}) {
    const f = nearest(w, h, 260);
    if (!f) { this.cd = 0.4; return false; }
    const a = Math.atan2(f.y - f.h / 2 - this.y + 12, f.x - this.x);
    w.shot({ kind: 'snow', team: h.team, owner: h, x: this.x, y: this.y - 12, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, g: 0, r: 5,
      dmg, life: 1, kick: 30, pet: true, ...o });
    return true;
  }
  penguin(w, h) { if (this.cd <= 0 && this.shoot(w, h, 6 * h.pow)) this.cd = 1.3; }
  robo(w, h) {
    if (this.cd <= 0 && this.shoot(w, h, 9 * h.pow, { kind: 'wave', a: 0, ghost: false })) this.cd = 0.9;
    this.guard = (this.guard ?? 6) - 1 / 60;
    if (this.guard <= 0) { this.guard = 14; h.shield = Math.max(h.shield, 30); w.sfx('shield', h.x); }
  }
  kitten(w, h) { if (this.cd <= 0) { this.cd = 0.5; for (const i of w.items) if (i.gift !== undefined && dist(i.x, i.y, h.x, h.y) < 190) {
    i.pull = h; break; } } }
  ghost(w, h) { if (this.cd <= 0) { this.cd = 4; if (h.hp < h.maxHp) { h.hp = Math.min(h.maxHp, h.hp + 4); w.bit(h.x, h.y - 40, 0, -40,
    '#cfeeff', 0.8, 3); } } }
  dragon(w, h) {
    if (this.cd > 0) return;
    const f = nearest(w, h, 130);
    this.cd = f ? 0.9 : 0.3;
    if (!f) return;
    w.damage(f, 5 * h.pow, { burn: 2, owner: h, sharp: true });
    for (let i = 0; i < 7; i++) w.bit(this.x + this.dir * 12, this.y - 14, (f.x - this.x) * 2.4 + rnd(-30, 30),
      (f.y - 20 - this.y) * 2.4 + rnd(-30, 30), i % 2 ? C.lemon : '#ff9a4a', 0.35, 3);
    w.sfx('spark', this.x);
  }
  draw(cx, st) {
    const f = this.fly ? (Math.floor(this.t * 6) % 2) : this.moving ? Math.floor(this.t * 9) % 2 : 0;
    const im = this.id === 'dino' ? petArt('dino', f, Math.floor(this.t * 5) % 12 * 30) : petArt(this.id, f);
    cx.save();
    cx.translate(Math.round(this.x), Math.round(this.y));
    if (this.dir < 0) cx.scale(-1, 1);
    cx.drawImage(im, -im.width >> 1, -im.height + 1);
    cx.restore();
    if (this.id === 'ghost' || this.id === 'robo') st.light(this.x, this.y - 12, 44, '#bfe9ff', 0.5);
    if (this.id === 'dragon') st.light(this.x, this.y - 12, 44, '#ffb347', 0.5);
  }
}

const CHATTER = ['Как языковая модель, я считаю: стреляй.', 'Отличный вопрос! Пригнись.', 'Я нашёл 3 способа. Все через прыжок.',
  'Баг найден: он перед тобой.', 'Готово! Проверьте результат.', 'Извините за путаницу. Лечу.', 'Кратко: беги. Подробно: быстро беги.'];
/** The AI assistant: shoots, heals and gives a hint about the current goal. */
export class Helper {
  constructor(hero, life) { Object.assign(this, { hero, life, x: hero.x, y: hero.y - 60, t: 0, cd: 0.4, heal: 1, text: '', textT: 0,
    said: 0 }); }
  update(w, dt) {
    const h = this.hero;
    this.life -= dt; this.t += dt; this.cd -= dt; this.heal -= dt; this.textT -= dt;
    this.x = damp(this.x, h.x + h.dir * 30, 5, dt);
    this.y = damp(this.y, h.y - 78 + Math.sin(this.t * 3) * 7, 5, dt);
    if (this.life <= 0 || h.gone) { this.done = true; w.puff(this.x, this.y, 16, C.mint, 90); w.sfx('back', this.x); return; }
    if (this.cd <= 0) {
      const f = nearest(w, h, 330);
      this.cd = f ? 0.42 : 0.2;
      if (f) { const a = Math.atan2(f.y - f.h / 2 - this.y, f.x - this.x); w.shot({ kind: 'wave', team: h.team, owner: h, x: this.x,
        y: this.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 6, dmg: 9 * h.pow, life: 0.9, a, c: C.mint, sharp: true });
        w.sfx('java', this.x); }
    }
    if (this.heal <= 0) { this.heal = 1.5; if (h.hp < h.maxHp) h.heal(6); }
    if (this.textT < -1.4 && this.said < 3) { this.said++; this.textT = 3; this.text = this.said === 1 ? (w.host.advice?.()
      || CHATTER[0]) : CHATTER[Math.floor(rnd(CHATTER.length))]; }
  }
  draw(cx, st) {
    const x = Math.round(this.x), y = Math.round(this.y);
    cx.fillStyle = C.line; cx.fillRect(x - 13, y - 9, 26, 19); cx.fillRect(x - 11, y - 11, 22, 23);
    cx.fillStyle = '#dfeaf2'; cx.fillRect(x - 11, y - 9, 22, 18); cx.fillStyle = '#0f1830'; cx.fillRect(x - 9, y - 6, 18, 11);
    cx.fillStyle = C.mint; const b = this.t % 2.4 < 0.12 ? 1 : 4; cx.fillRect(x - 6, y - 3, 3, b); cx.fillRect(x + 3, y - 3, 3, b);
      cx.fillRect(x - 3, y + 2, 6, 1);
    cx.fillStyle = C.line; cx.fillRect(x - 1, y - 17, 2, 6); cx.fillStyle = Math.floor(this.t * 4) % 2 ? C.mint : C.lemon;
      cx.fillRect(x - 2, y - 19, 4, 4);
    st.light(x, y, 80, '#8cf5c0', 0.7); st.glow(x, y, 26, C.mint, 0.45);
    if (this.textT > 0) st.over(m => bubble(m, this.text, st.sx(this.x), st.sy(this.y - 18), { color: C.glow, alpha: Math.min(1,
      this.textT * 2) }));
  }
}
