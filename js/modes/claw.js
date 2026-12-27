import { app, goto } from '../core/app.js';
import { save, commit } from '../core/save.js';
import { view } from '../core/view.js';
import { input } from '../core/input.js';
import { clamp, approach, rnd, Rng, plural, fmt } from '../core/util.js';
import { play } from '../core/music.js';
import { sfx } from '../core/audio.js';
import { sprite } from '../art/paint.js';
import { C, dark, light, hsl } from '../art/palette.js';
import { bulbs } from '../art/props.js';
import { draw as roll, grant } from '../game/loot.js';
import { earn } from '../game/progress.js';
import { el, btn, ui } from '../ui/dom.js';
import { reveal, oddsTable } from '../ui/crates.js';
import { coin } from '../ui/things.js';
import { hud } from '../ui/hud.js';

export const PRICE = 180;
const W = 280, H = 346, GLASS = { x: 16, y: 42, w: 248, h: 188 }, FLOOR = 226, WALL = 212, RAIL = 56, HOME = 36, CHUTE = 238;
const BUTTON = { x: 66, y: 290, r: 26 }, CROSS = { x: 156, y: 290, r: 27 };
/** How well the prize is held: 1 is dead centre, 0 is the very edge. Nothing else decides the outcome. */
export const HOLD = 0.6;

const LOOKS = [['#c23b47', '#f7ec6a'], ['#3f7fd8', '#f7fbfa'], ['#d4b02c', '#7d2a44'], ['#2f9089', '#8cf5c0'], ['#b07cf0', '#ffe9a0'],
  ['#f7fbfa', '#c23b47']];
const toy = (n, r) => sprite(`toy${n}:${r}`, r * 2 + 8, r * 2 + 8, q => {
  const m = r + 4, k = n % 8;
  if (k < 6) {
    const [a, b] = LOOKS[k], s = Math.round(r * 0.86);
    q.r(m - s, m - s + 3, s * 2, s * 2 - 3, a).atop().r(m + s - 5, m - s, 5, s * 2, dark(a)).r(m - s, m + s - 3, s * 2, 3, dark(a))
      .atop(false).r(m - s - 1, m - s + 1, s * 2 + 2, 5, light(a, 0.18)).r(m - 2, m - s + 1, 5, s * 2 - 1, b).e(m - 4, m - s, 4, 3, b)
      .e(m + 5, m - s, 4, 3, b);
  } else if (k === 6) q.e(m, m + 2, r * 0.82, r * 0.78, '#a8703f').e(m, m - r * 0.35, r * 0.62, r * 0.56, '#a8703f').e(m - r * 0.5,
    m - r * 0.82, 3, 3, '#a8703f').e(m + r * 0.5, m - r * 0.82, 3, 3, '#a8703f').e(m, m - r * 0.2, 4, 3, C.skin).r(m - 4, m - r * 0.45, 2,
    2, C.line).r(m + 3, m - r * 0.45, 2, 2, C.line).e(m, m + 4, r * 0.4, r * 0.42, C.skin);
  else q.e(m, m, r * 0.9, r * 0.9, '#f29a2e').atop().e(m - 3, m - 4, r * 0.4, r * 0.3, '#ffc266').e(m + 4, m + 5, r * 0.6, r * 0.6,
    '#d97a1e').atop(false).r(m - 1, m - r, 2, 4, '#5a3b2c').r(m + 1, m - r + 1, 6, 3, C.teal);
  q.out();
});
const cabinet = () => sprite('claw:cabinet', W, H, q => {
  const c = '#a8324a';
  q.rr(0, 0, W, H, C.line, 5).rr(3, 3, W - 6, H - 6, c, 4).atop().r(W - 14, 3, 11, H - 6, dark(c)).r(3, 3, 4, H - 6, light(c, 0.3))
    .atop(false);
  q.rr(12, 8, W - 24, 28, C.line, 2).rr(15, 11, W - 30, 22, '#2a1a3a', 2);
  q.r(GLASS.x - 4, GLASS.y - 4, GLASS.w + 8, GLASS.h + 8, C.line).r(GLASS.x - 2, GLASS.y - 2, GLASS.w + 4, GLASS.h + 4, C.mist).r(GLASS.x,
    GLASS.y, GLASS.w, GLASS.h, null);
  q.rr(8, 240, W - 16, 98, C.line, 3).rr(10, 242, W - 20, 94, '#8f2636', 3).r(12, 242, W - 24, 3, '#e8707c');
  q.rr(204, 250, 62, 80, C.line, 2).rr(207, 253, 56, 74, '#2a1420', 2).r(207, 253, 56, 12, '#4a2434').r(210, 318, 50, 7, '#4a2434')
    .poly([207, 253, 263, 253, 256, 262, 214, 262], '#1a0c14');
  q.e(BUTTON.x, BUTTON.y + 3, BUTTON.r + 3, BUTTON.r + 2, C.line);
  for (const [x, y] of [[16, 248], [W - 18, 248], [16, 328], [W - 18, 328]]) q.r(x, y, 3, 3, C.mist);
  q.r(6, 0, W - 12, 6, C.white).r(4, 5, W - 8, 2, C.frost);
}, cx => { cx.font = '12px mmr'; cx.fillStyle = '#ffb0c4'; cx.fillText('ЛОТОК', 216, 263); cx.fillText('ЖМИ', 55, 332); });

class Claw {
  async enter({ back = 'title' } = {}) {
    this.from = back;
    this.fill();
    Object.assign(this, { x: HOME, vx: 0, rope: 26, a: 0, va: 0, open: 1, st: 'idle', t: 0, held: null, paid: null, won: null, msg: '',
      msgT: 0, lampT: 0 });
    this.panel();
    this.onTap = e => this.tap(e);
    view.cv.addEventListener('pointerdown', this.onTap);
    this.onUp = () => { this.push = 0; };
    addEventListener('pointerup', this.onUp);
    hud.hide();
    play('claw');
  }
  leave() {
    this.refund();
    view.cv.removeEventListener('pointerdown', this.onTap);
    removeEventListener('pointerup', this.onUp);
    if (this.ui) { ui.hide(this.ui); this.ui = null; }
  }
  fill() {
    const r = new Rng(Math.floor(Math.random() * 1e9));
    this.toys = Array.from({ length: 21 }, (_, i) => { const s = r.int(12, 15); return this.toy(r.range(34, 196), 40 - i * 9, s, r.int(0,
      7)); });
    for (let i = 0; i < 420; i++) this.pile(1 / 60);
  }
  toy(x, y, r, n) { return { x, y, px: x, py: y, r, n, a: rnd(-0.4, 0.4) }; }

  // ---- the pile: circles that push each other apart ----------------------------------------------
  pile(dt) {
    const list = this.toys;
    for (const g of list) {
      if (g === this.held) continue;
      const vx = (g.x - g.px) * 0.985, vy = (g.y - g.py) * 0.995;
      g.px = g.x; g.py = g.y;
      g.x += Math.abs(vx) < 0.012 ? 0 : vx;
      g.y += vy + 760 * dt * dt;
      g.a += vx / g.r * 0.8;
    }
    for (let k = 0; k < 7; k++) {
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a === this.held || b === this.held) continue;
        // Only a toy that the claw has let go of may cross the glass wall: nothing falls into the tray by itself.
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, over = a.r + b.r - d;
        if (over <= 0) continue;
        const nx = dx / d * over * 0.5, ny = dy / d * over * 0.5;
        a.x -= nx; a.y -= ny; b.x += nx; b.y += ny;
      }
      for (const g of list) {
        if (g === this.held) continue;
        const inside = g.loose && g.x > WALL + 2;
        if (!g.loose) g.x = Math.min(g.x, WALL - g.r);
        if (g.loose && g.x < WALL && g.y > FLOOR - g.r * 2.4) g.loose = false;
        if (g.y > FLOOR - g.r) { if (inside) { g.y = Math.min(g.y, FLOOR + 40); } else { g.y = FLOOR - g.r; g.px += (g.x - g.px) * 0.3; } }
        if (inside) g.x = clamp(g.x, Math.min(WALL + 4 + g.r, CHUTE), Math.max(GLASS.x + GLASS.w - g.r, CHUTE));
        else { g.x = Math.max(g.x, GLASS.x + g.r); if (g.y > 150 - g.r * 0.4) g.x = Math.min(g.x, WALL - g.r); }
      }
    }
  }
  get tip() { return { x: this.x + Math.sin(this.a) * this.rope, y: RAIL + Math.cos(this.a) * this.rope }; }

  // ---- the game -----------------------------------------------------------------------------------
  say(text, t = 2.4) { this.msg = text; this.msgT = t; }
  pay() {
    if (save.tokens > 0) { save.tokens--; this.paid = 'token'; } else if (save.gifts >= PRICE) { save.gifts -= PRICE; this.paid = 'gifts';
      } else { sfx('deny'); this.say('Нужен жетон или подарки'); return false; }
    save.claw.tries++;
    commit();
    sfx('gold');
    this.panel();
    return true;
  }
  /** Left without lowering the claw: the fee comes back. */
  refund() {
    if (!this.paid || this.st !== 'aim') return;
    if (this.paid === 'token') save.tokens++; else save.gifts += PRICE;
    save.claw.tries--;
    this.paid = null;
    commit();
  }
  press() {
    if (this.st === 'idle') { if (this.pay()) { this.go('aim'); this.say('Двигай, дождись покоя и жми', 4);
      } } else if (this.st === 'aim') { this.go('drop'); sfx('motor'); }
  }
  go(st) { this.st = st; this.t = 0; }
  /** Which toy is under the fingers and how close to its centre they closed. */
  grab() {
    const p = this.tip;
    let best = null, q = 0;
    for (const g of this.toys) { const dx = Math.abs(g.x - p.x) / g.r, dy = g.y - p.y; if (dx < 1 && dy > -6 && dy < g.r + 10
      && 1 - dx > q) { q = 1 - dx; best = g; } }
    this.grip = q;
    return best;
  }
  update(dt) {
    this.t += dt; this.msgT -= dt; this.lampT += dt;
    if (input.pressed('pause') && !ui.has('reveal')) { this.exit(); return; }
    const was = this.vx, step = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0) || this.push
      || (input.stick.x > 0.3 ? 1 : input.stick.x < -0.3 ? -1 : 0);
    if (!ui.has('reveal') && (input.pressed('jump') || input.pressed('use') || input.pressed('down'))) this.press();
    let to = 0;
    if (this.st === 'aim') to = step * 74;
    if (this.st === 'carry') to = Math.abs(CHUTE - this.x) < 2 ? 0 : Math.sign(CHUTE - this.x) * 62;
    if (this.st === 'back') to = Math.abs(HOME - this.x) < 2 ? 0 : Math.sign(HOME - this.x) * 96;
    this.vx = approach(this.vx, to, 230 * dt);
    this.x = clamp(this.x + this.vx * dt, 28, 250);
    if ((this.x === 28 || this.x === 250) && this.st === 'aim') this.vx = 0;
    if (Math.abs(this.vx) > 8 && Math.floor(this.t * 9) !== this.hum) { this.hum = Math.floor(this.t * 9); sfx('motor', { vol: 0.6 }); }
    // The rope is a pendulum: the carriage jerks, the claw swings.
    const acc = (this.vx - was) / dt;
    this.va += (-520 / this.rope * Math.sin(this.a) - acc / this.rope * Math.cos(this.a)) * dt;
    this.va *= 1 - (this.st === 'drop' ? 3.4 : 1.7) * dt;
    this.a = clamp(this.a + this.va * dt, -0.7, 0.7);
    this[this.st]?.(dt);
    if (this.held) { const p = this.tip; this.held.px = this.held.x; this.held.py = this.held.y; this.held.x = p.x + this.off * 0.6;
      this.held.y = p.y + this.held.r + 1; this.held.a = this.a * 0.8 + this.tilt; }
    this.pile(dt);
    for (const g of [...this.toys]) if (g.loose && g.y > FLOOR + 30 && g.x > WALL) this.prize(g);
  }
  drop(dt) {
    this.open = approach(this.open, 1, dt * 4);
    this.rope += 104 * dt;
    const p = this.tip, touch = this.toys.some(g => Math.hypot(g.x - p.x, g.y - p.y) < g.r + 2 && Math.abs(g.x - p.x) < g.r)
      || p.y > FLOOR - 8;
    if (touch) { this.go('close'); sfx('drop'); }
  }
  close(dt) {
    this.open = approach(this.open, 0, dt * 3);
    if (this.t < 0.42) return;
    this.held = this.grab();
    if (this.held) { this.off = this.held.x - this.tip.x; this.tilt = this.off * 0.02; sfx('lock');
      this.slip = this.grip >= HOLD ? Infinity : 0.35 + this.grip * 2.4;
      this.say(this.grip >= HOLD ? 'Крепко взял!' : 'С краю… держись…'); } else { sfx('empty'); this.say('Мимо. Воздух тоже подарок'); }
    this.go('lift');
  }
  loosen(dt) {
    if (!this.held) return;
    this.slip -= dt;
    this.tilt += Math.sign(this.off || 1) * dt * (this.slip === Infinity ? 0 : 0.5);
    if (this.slip <= 0) { this.held.px = this.held.x; this.held.py = this.held.y - 0.4; this.held.loose = true; this.held = null;
      this.open = 0.5; sfx('no');
      this.say('Соскользнул! Целься в самую середину'); }
  }
  lift(dt) { this.loosen(dt); this.rope = approach(this.rope, 26, 92 * dt); if (this.rope <= 26) this.go(this.held ? 'carry' : 'back'); }
  carry(dt) { this.loosen(dt); if (!this.held) { this.go('back'); return; } if (Math.abs(this.x - CHUTE) < 3 && Math.abs(this.vx) < 6
    && this.t > 0.4) this.go('let'); }
  let() { this.open = Math.min(1, this.t * 4); if (this.t > 0.2 && this.held) { this.held.px = this.held.x = clamp(this.held.x, WALL + 18,
    248); this.held.py = this.held.y; this.held.loose = true; this.held = null; sfx('swing'); } if (this.t > 0.8) this.go('back'); }
  back() { this.open = Math.min(1, this.open + 0.03); if (Math.abs(this.x - HOME) < 3 && Math.abs(this.vx) < 6) { this.paid = null;
    this.go('idle'); this.x = HOME; } }
  prize(g) {
    this.toys.splice(this.toys.indexOf(g), 1);
    save.claw.wins++;
    const t = roll(save), r = { ...t, ...grant(t.kind, t.id) };
    save.opened++;
    earn(6, 'хватайка');
    commit();
    this.last = r;
    sfx('quest');
    this.say('Есть!');
    reveal(r, () => { this.panel(); });
    if (this.toys.length < 15) for (let i = 0; i < 6; i++) this.toys.push(this.toy(rnd(40, 190), 40 - i * 26, Math.round(rnd(12, 15)),
      Math.floor(rnd(8))));
  }
  exit() { goto(this.from === 'story' ? 'story' : 'title', { resume: true }); }

  // ---- pointer: the buttons on the machine are real buttons -----------------------------------------
  /** On a low screen the sign may go under the edge, but the button and the cross never do. */
  spot() { return { x: Math.round((view.vw - W) / 2), y: Math.round(Math.min(view.vh - BUTTON.y - 32, Math.max(view.portrait ? 40 : 2,
    (view.vh - H) / 2))) }; }
  tap(e) {
    const r = view.cv.getBoundingClientRect(), o = this.spot(), x = (e.clientX - r.left) * view.W / r.width / view.S - o.x,
      y = (e.clientY - r.top) * view.H / r.height / view.S - o.y;
    if (Math.hypot(x - BUTTON.x, y - BUTTON.y) < BUTTON.r + 6) { this.pressed = 0.15; this.press();
      } else if (Math.abs(x - CROSS.x) < CROSS.r + 10 && Math.abs(y - CROSS.y) < CROSS.r + 10) this.push = x > CROSS.x ? 1 : -1;
    else if (x > GLASS.x && x < GLASS.x + GLASS.w && y > GLASS.y && y < GLASS.y + GLASS.h
      && this.st === 'aim') this.push = x > this.x ? 1 : -1;
  }
  panel() {
    if (this.ui) ui.hide(this.ui);
    const n = save.tokens, node = el('div.screen.clear.clawui', el('div.clawside', el('h2', 'Хватайка'), el('div.row', coin(save.tokens,
      'tokens'), coin(save.gifts)),
      el('p', n ? `Попытка: жетон. Осталось ${n} ${plural(n, 'жетон', 'жетона', 'жетонов')}` : `Попытка: ${PRICE} подарков`), el('p.dim',
        'Взял по центру: донесёт. С краю: соскользнёт. Уйдёшь, не опустив клешню, плата вернётся.'),
      el('p.dim', `Призов: ${fmt(save.claw.wins)} из ${fmt(save.claw.tries)}`),
        btn(this.from === 'story' ? 'Вернуться в город' : 'В меню', () => this.exit(), 'quiet')), el('div.clawodds', el('b.lemon',
        'Что внутри'), oddsTable()));
    this.ui = ui.show(node, { id: 'claw', pause: false, focus: false, back: () => this.exit() });
    this.ui.keys = () => true;
  }

  draw(st, t) {
    st.begin(0, 0, '#c9cdf0');
    const o = this.spot(), cx = st.back.cx, sk = st.sky.cx, w = view.vw + 2, h = view.vh + 2;
    sk.fillStyle = '#141026'; sk.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 34) { sk.fillStyle = (x / 34) % 2 ? '#1a1430' : '#17122b'; sk.fillRect(x, 0, 34, h); }
    sk.fillStyle = '#2a2046'; sk.fillRect(0, h - 40, w, 40); sk.fillStyle = '#ff7ad9'; sk.fillRect(0, h - 42, w, 2);
      sk.fillStyle = '#4fd6a8'; sk.fillRect(0, 30, w, 1);
    for (const [i, x] of [o.x - 78, o.x + W + 14].entries()) { sk.fillStyle = '#0f0b1c'; sk.fillRect(x, h - 190, 64, 160);
      sk.fillStyle = hsl((t * 24 + i * 140) % 360, 0.35, 0.2 + Math.sin(t * 3 + i) * 0.03); sk.fillRect(x + 8, h - 172, 48, 40);
      sk.fillStyle = '#2a2046'; sk.fillRect(x + 4, h - 122, 56, 8); }
    cx.save();
    cx.translate(o.x, o.y);
    const g = cx.createLinearGradient(0, GLASS.y, 0, FLOOR);
    g.addColorStop(0, '#20305c'); g.addColorStop(1, '#3a5a98');
    cx.fillStyle = g; cx.fillRect(GLASS.x, GLASS.y, GLASS.w, GLASS.h);
    cx.fillStyle = '#2b4478'; for (let i = 0; i < 7; i++) cx.fillRect(GLASS.x + 12 + i * 36, GLASS.y, 2, GLASS.h);
    cx.fillStyle = '#17203f'; cx.fillRect(WALL + 4, 150, 48, 82); cx.fillStyle = C.gold; for (let i = 0; i < 4;
      i++) cx.fillRect(WALL + 10 + i * 11, 156 + (Math.floor(t * 4) + i) % 4 * 6, 6, 3);
    cx.fillStyle = C.white; cx.fillRect(GLASS.x, FLOOR, WALL - GLASS.x, 6); cx.fillStyle = C.mist; cx.fillRect(GLASS.x, FLOOR + 4,
      WALL - GLASS.x, 2);
    cx.fillStyle = C.line; cx.fillRect(GLASS.x, RAIL - 8, GLASS.w, 6); cx.fillStyle = C.mist; cx.fillRect(GLASS.x, RAIL - 7, GLASS.w, 2);
    const p = this.tip;
    if (this.st === 'aim') { cx.globalAlpha = 0.25; cx.fillStyle = C.lemon; for (let y = p.y + 14; y < FLOOR;
      y += 9) cx.fillRect(Math.round(p.x), y, 1, 4); cx.globalAlpha = 1; }
    for (const s of this.toys) { const im = toy(s.n, s.r); cx.save(); cx.translate(Math.round(s.x), Math.round(s.y));
      cx.rotate(Math.round(s.a * 8) / 8); cx.drawImage(im, -im.width / 2, -im.height / 2); cx.restore(); }
    // Carriage, rope and two fingers, like in the sketch.
    cx.fillStyle = C.line; cx.fillRect(this.x - 11, RAIL - 12, 22, 12); cx.fillStyle = C.red; cx.fillRect(this.x - 9, RAIL - 10, 18, 8);
    cx.strokeStyle = C.line; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(this.x, RAIL); cx.lineTo(p.x, p.y - 8); cx.stroke();
      cx.strokeStyle = C.frost; cx.lineWidth = 1; cx.stroke();
    cx.save(); cx.translate(p.x, p.y - 4); cx.rotate(this.a);
    for (const s of [-1, 1]) for (const [c, w2] of [[C.line, 7], [C.mist, 4]]) { cx.strokeStyle = c; cx.lineWidth = w2; cx.beginPath();
      cx.moveTo(0, -2); cx.lineTo(s * (8 + this.open * 8), 8); cx.lineTo(s * (4 + this.open * 13), 22); cx.stroke(); }
    cx.fillStyle = C.line; cx.fillRect(-9, -9, 18, 11); cx.fillStyle = C.lemon; cx.fillRect(-7, -7, 14, 7); cx.restore();
    cx.fillStyle = 'rgba(185,215,255,.35)'; cx.fillRect(WALL, 150, 4, FLOOR - 146); cx.fillStyle = C.white; cx.fillRect(WALL - 1, 148, 6,
      3);
    cx.globalAlpha = 0.1; cx.fillStyle = C.white; cx.beginPath(); cx.moveTo(40, GLASS.y); cx.lineTo(86, GLASS.y); cx.lineTo(30,
      FLOOR + 4); cx.lineTo(GLASS.x, FLOOR + 4); cx.lineTo(GLASS.x, 110); cx.fill(); cx.globalAlpha = 1;
    cx.drawImage(cabinet(), 0, 0);
    const down = (this.pressed = Math.max(0, (this.pressed || 0) - 1 / 60)) > 0 || input.down('jump') ? 3 : 0, lit = this.st === 'idle'
      || this.st === 'aim' ? Math.sin(t * 6) > -0.3 : false;
    cx.fillStyle = '#94751c'; cx.beginPath(); cx.arc(BUTTON.x, BUTTON.y + 4, BUTTON.r, 0, 7); cx.fill();
      cx.fillStyle = lit ? C.lemon : C.gold; cx.beginPath(); cx.arc(BUTTON.x, BUTTON.y - 1 + down, BUTTON.r - 2, 0, 7); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.5)'; cx.beginPath(); cx.arc(BUTTON.x - 7, BUTTON.y - 9 + down, 6, 0, 7); cx.fill();
    for (const [c, r, k] of [[C.line, 27, 11], [C.steel, 24, 8]]) { cx.fillStyle = c; cx.fillRect(CROSS.x - r, CROSS.y - k, r * 2, k * 2);
      cx.fillRect(CROSS.x - k, CROSS.y - r, k * 2, r * 2); }
    cx.fillStyle = (this.push < 0 || input.down('left')) ? C.lemon : C.white; cx.beginPath(); cx.moveTo(CROSS.x - 21, CROSS.y);
      cx.lineTo(CROSS.x - 12, CROSS.y - 6); cx.lineTo(CROSS.x - 12, CROSS.y + 6); cx.fill();
    cx.fillStyle = (this.push > 0 || input.down('right')) ? C.lemon : C.white; cx.beginPath(); cx.moveTo(CROSS.x + 21, CROSS.y);
      cx.lineTo(CROSS.x + 12, CROSS.y - 6); cx.lineTo(CROSS.x + 12, CROSS.y + 6); cx.fill();
    bulbs(cx, [...Array.from({ length: 19 }, (_, i) => [14 + i * 14, 37]), ...Array.from({ length: 13 }, (_, i) => [9, 48 + i * 14]),
      ...Array.from({ length: 13 }, (_, i) => [W - 12, 48 + i * 14])], t * (this.st === 'let' ? 4 : 1.4));
    cx.font = '12px mmr'; cx.textAlign = 'center'; cx.fillStyle = this.msgT > 0 ? C.lemon : '#ff9ae4';
      cx.fillText(this.msgT > 0 ? this.msg : 'Х В А Т А Й К А', W / 2, 26); cx.textAlign = 'left';
    cx.restore();
    st.light(o.x + 140, o.y + 130, 230, '#ffffff', 0.6);
    st.glow(o.x + BUTTON.x, o.y + BUTTON.y, 46, '#ffe08a', lit ? 0.5 : 0.1);
    st.glow(o.x + 140, o.y + 22, 120, '#ff7ad9', 0.28);
    st.end();
    view.cv.classList.remove('aim');
  }
}
app.scenes.claw = new Claw();
