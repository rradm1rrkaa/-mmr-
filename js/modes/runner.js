import { app, goto } from '../core/app.js';
import { save, commit } from '../core/save.js';
import { view } from '../core/view.js';
import { input } from '../core/input.js';
import { clamp, rnd, irnd, pick, chance, hash, Rng, fmt } from '../core/util.js';
import { play } from '../core/music.js';
import { sfx, hum } from '../core/audio.js';
import { World } from '../game/world.js';
import { Hero, IDLE } from '../game/hero.js';
import { readControls, crosshair } from '../game/controls.js';
import { Foe } from '../game/foes.js';
import { bakeSolids } from '../art/terrain.js';
import { propArt, PROPS } from '../art/props.js';
import '../art/props_far.js';
import { sprite, rim } from '../art/paint.js';
import { item } from '../art/gear.js';
import { C } from '../art/palette.js';
import { sheet } from '../art/sheets.js';
import { HEROES } from '../data/heroes.js';
import { isSnowDay } from '../data/calendar.js';
import { hud } from '../ui/hud.js';
import { ui, el, btn } from '../ui/dom.js';
import { openPause } from '../ui/menu.js';
import { earn, addGifts } from '../game/progress.js';

const BASE = 300, METER = 16;
/** Four places replace each other every six hundred metres. */
export const ZONES = [
  { name: 'Лес', set: 'forest', m: 'snow', near: ['fir', 'fir', 'bush', 'fir', 'fir', 'lamp'] },
  { name: 'Деревня', set: 'town', m: 'snow', near: ['home', 'lamp', 'fence', 'garland', 'bench', 'lamp', 'snowhut', 'fence'] },
  { name: 'Ледяной перевал', set: 'pass', m: 'ice', near: ['icespike', 'rockbig', 'icespike', 'fir', 'rockbig'] },
  { name: 'Зимний замок', set: 'high', m: 'roof', near: ['castlewall', 'castletower', 'castlewall', 'lamp', 'banner', 'castlewall'] },
];
const ZONE_LEN = 600 * METER;
/** What can stand in the way: size of the body and how much it takes to break it. */
const BLOCKS = {
  snowman: { name: 'Снеговик', w: 26, h: 54, hp: 14, art: () => propArt('snowman', { wave: 1 }) },
  tree: { name: 'Ёлка', w: 26, h: 66, hp: 22, art: () => propArt('fir', { w: 50, h: 82, s: 12 }) },
  ice: { name: 'Ледяная глыба', w: 40, h: 30, hp: 40, art: () => iceBlock() },
  barrier: { name: 'Барьер', w: 52, h: 24, hp: 30, art: () => barrier() },
  icicles: { name: 'Сосульки', w: 54, h: 120, hp: 10, hang: true, art: () => icicles() },
};
const iceBlock = () => sprite('run:ice', 54, 44, q => {
  q.poly([4, 43, 2, 20, 14, 5, 36, 2, 50, 16, 52, 43], '#6fc3dc').atop().poly([2, 20, 14, 5, 24, 14, 20, 43, 4, 43], '#a9e4f2').poly([14,
    5, 36, 2, 24, 14], C.white)
    .poly([36, 2, 50, 16, 52, 43, 38, 43, 24, 14], '#4a9fc8').atop(false).out('#1f4a6b').snow(3, 2);
});
/** Striped road barrier: nobody takes it for decor. */
const barrier = () => sprite('run:barrier', 60, 34, q => {
  q.r(9, 12, 5, 22, '#5a3b2c').r(46, 12, 5, 22, '#5a3b2c').r(2, 8, 56, 13, C.white).atop();
  for (let i = -1; i < 5; i++) q.poly([4 + i * 13, 21, 11 + i * 13, 8, 18 + i * 13, 8, 11 + i * 13, 21], C.red);
  q.atop(false).r(6, 25, 48, 5, '#d8e2f7').r(14, 25, 9, 5, C.red).r(36, 25, 9, 5, C.red).r(12, 3, 6, 6, C.gold).r(42, 3, 6, 6, C.gold)
    .out();
});
const icicles = () => sprite('run:icicles', 66, 132, q => {
  q.r(0, 0, 66, 12, '#5a3b2c').r(0, 0, 66, 5, C.white).r(0, 10, 66, 2, C.line);
  for (let i = 0; i < 6; i++) { const h = 66 + hash(i, 4) * 52, x = 3 + i * 10; q.poly([x, 12, x + 10, 12, x + 5, 12 + h], '#8fd3ea')
    .poly([x, 12, x + 5, 12, x + 5, 12 + h], '#dff6ff'); }
  q.out('#1f4a6b');
});

/** An obstacle behaves like an enemy for shots and signature moves, but it does not think. */
class Block {
  constructor(w, kind, x) {
    const d = BLOCKS[kind];
    Object.assign(this, { kind, d: { ...d, dmg: 40, loot: 1, heavy: true, mmr: 1 }, x, y: d.hang ? BASE - 47 : BASE, w: d.w, h: d.h,
      hp: d.hp, max: d.hp, vx: 0, vy: 0, flash: 0, burn: 0, ice: 0, stun: 0, slow: 0,
      charm: 0, barren: true, block: true, st: '', id: w.nextId++ });
  }
  update(w, dt) {
    this.flash = Math.max(0, this.flash - dt * 6);
    if (this.burn > 0) { this.burn -= dt; w.damage(this, dt * 8, { quiet: true }); }
    const h = w.me;
    if (!h || h.gone || Math.abs(h.x - this.x) > (h.w + this.w) / 2 - 7 || h.y < this.y - this.h + 7 || h.y - h.h > this.y - 5) return;
    if (h.hurt(40, this.x, this.d.name) || h.has('turbo')) w.kill(this, {});
  }
  draw(cx) {
    const im = rim(this.d.art()), y = this.d.hang ? BASE - 44 - im.height : BASE + 6 - im.height;
    cx.globalAlpha = this.flash > 0.4 ? 0.6 : 1;
    cx.drawImage(im, Math.round(this.x - im.width / 2), Math.round(y));
    cx.globalAlpha = 1;
    if (this.hp < this.max) { cx.fillStyle = C.line; cx.fillRect(this.x - 13, this.y - this.h - 9, 26, 4); cx.fillStyle = C.mint;
      cx.fillRect(this.x - 12, this.y - this.h - 8, Math.max(0, Math.round(24 * this.hp / this.max)), 2); }
  }
}

const strips = {};
const strip = m => (strips[m] ||= bakeSolids(m === 'snow'
  ? { w: 512, h: 190, solids: [], ground: true, groundAt: () => 12 } : { w: 512, h: 190, solids: [{ x: -64, y: 12, w: 640, h: 400,
    m }] })[0].cv);

/** The endless road: the level is generated ahead of the camera and forgotten behind it. */
class Road {
  constructor() {
    Object.assign(this, { id: 'runner', w: 1e9, h: 1e6, endless: true, ground: true, solids: [], plats: [], ladders: [], walls: [],
      props: [], lights: [], uses: [], npcs: [], foes: [], items: [], zones: [],
      tips: [], fakes: [], snow: 0.8, wind: -60, amb: null, sky: 'forest', pits: [], skyY: 0, built: 0 });
  }
  pitAt(x) { return this.pits.find(p => x > p.x && x < p.x + p.w); }
  groundAt(x) { return this.pitAt(x) ? 1e5 : BASE; }
  inside() { return true; }
  zone(x) { return ZONES[Math.floor(Math.max(0, x) / ZONE_LEN) % ZONES.length]; }
  paintGround(cx, x0, x1) {
    for (let x = Math.floor(x0 / 512) * 512; x < x1; x += 512) cx.drawImage(strip(this.zone(x + 256).m), x, BASE - 12);
    for (const p of this.pits) {
      if (p.x > x1 || p.x + p.w < x0) continue;
      const g = cx.createLinearGradient(0, BASE - 2, 0, BASE + 90);
      g.addColorStop(0, '#26335f');
      g.addColorStop(1, '#0a0d1a');
      cx.fillStyle = g;
      cx.fillRect(p.x, BASE - 2, p.w, 200);
      for (let i = 0; i + 9 <= p.w; i += 9) {
        const h = 10 + hash(i, p.x) * 18;
        cx.fillStyle = '#4a9fc8';
        cx.beginPath();
        cx.moveTo(p.x + i, BASE + 60);
        cx.lineTo(p.x + i + 5, BASE + 60 - h);
        cx.lineTo(p.x + i + 9, BASE + 60);
        cx.fill();
      }
      for (const [x, d] of [[p.x, 1], [p.x + p.w, -1]]) {
        cx.fillStyle = C.line;
        cx.fillRect(x - 1, BASE, 3, 200);
        cx.fillStyle = C.white;
        cx.fillRect(d > 0 ? x - 6 : x - 4, BASE - 2, 10, 5);
        cx.fillStyle = '#bfe6f2';
        cx.fillRect(d > 0 ? x + 2 : x - 4, BASE + 3, 2, 9);
      }
    }
  }
}

class RunnerWorld extends World {
  camera(dt) {
    const me = this.me, c = this.cam;
    if (!me) return;
    c.x = me.x - view.vw * (view.portrait ? 0.24 : 0.27);
    const y = BASE - view.vh * (view.portrait ? 0.7 : view.touch ? 0.7 : 0.78) + Math.min(0, (me.y - BASE) * 0.16);
    c.y = dt ? c.y + (y - c.y) * Math.min(1, dt * 6) : y;
  }
  floorUnder(x, y) { return y <= BASE + 4 && !this.level.pitAt(x) ? BASE : 1e6; }
}

class Runner {
  async enter({ back = 'title' } = {}) {
    this.back = back;
    await sheet(HEROES[save.hero].png && save.ny ? `${save.hero}_ny` : save.hero).load();
    this.wind ||= hum(500, 0.5);
    this.begin();
    play('runner');
  }
  leave() { this.wind?.(0); hud.hide(); if (this.result) { ui.hide(this.result); this.result = null; } }
  begin() {
    if (this.result) { ui.hide(this.result); this.result = null; }
    const L = new Road(), w = new RunnerWorld(this, L), h = new Hero(w, save.hero, { x: 60, y: BASE, ny: save.ny });
    Object.assign(this, { road: L, world: w, hard: 1, over: false, gifts: 0, mmr: 0, combo: 0, clean: 0, storm: 0, stormIn: rnd(38, 55),
      hour: 15, zoneNow: L.zone(0), white: 0, rng: new Rng(irnd(1, 1e9)), last: '' });
    w.heroes.push(h);
    w.pace = 1;
    w.dust = C.white;
    L.built = 620;
    this.decorated = -300;
    this.v = 215 + (h.st.s - 20) * 2.4;
    this.vMax = 430 + (h.st.s - 20) * 3;
    save.runner.runs++;
    hud.build(h);
    hud.place('Беги!');
    this.taught = save.runner.runs > 3;
    if (!this.taught) L.tips.push({ x: 420, r: 460, text: '{jump}: прыжок. Дважды: выше. Красный контур: опасно' });
    this.extend();
    w.camera(0);
  }
  get metres() { return Math.max(0, (this.world.me.x - 60) / METER); }
  get mult() { return 1 + Math.min(4, Math.floor(this.clean / 250)); }
  get giftK() { return isSnowDay() ? 2 : 1; }

  // ---- building the road ---------------------------------------------------------------------------
  extend() {
    const L = this.road, w = this.world, edge = w.me.x + view.vw + 420, r = this.rng;
    while (L.built < edge) {
      const gap = this.v * (1.02 + 0.5 * r.next()) + 40, x = L.built, m = x / METER, zone = L.zone(x);
      const kinds = ['snowman', 'barrier', 'ice', 'tree'];
      if (m > 110) kinds.push('icicles', 'pit');
      if (m > 220) kinds.push('icicles', 'pit', 'crow', 'pair');
      if (m > 420) kinds.push('penguin', 'pair', 'combo', 'crow');
      let k = r.pick(kinds);
      if (k === this.last) k = r.pick(kinds);
      this.last = k;
      this.place(k, x);
      L.built += gap + ({ pair: 60, combo: this.v * 0.75 }[k] || 0);
      // Gifts lead the way: an arc over an obstacle, a row on the ground, a high row for the double jump.
      if (r.chance(0.3)) this.trail(L.built - gap * 0.5, r.pick(['row', 'arc', 'high']), zone);
      if (m > 250 && r.chance(0.035)) w.put({ kind: 'heart', id: 'heart', gold: true, x: L.built - gap * 0.5, y: BASE - 132 });
    }
    while (this.decorated < edge) {
      const z = L.zone(this.decorated), name = z.near[Math.floor(hash(this.decorated, 3) * z.near.length)], n = hash(this.decorated, 5);
      const o = name === 'fir' ? { s: 1 + Math.floor(n * 6), h: 110 + Math.round(n * 5) * 16,
        w: 70 + Math.round(n * 5) * 9 } : name === 'fence' ? { s: 2 } : {};
      const im = propArt(name, o);
      L.props.push({ name, d: PROPS[name], x: Math.round(this.decorated), y: name === 'garland' ? BASE - 130 : BASE + 4 - im.height,
        w: im.width, h: im.height, z: 0, o, dim: 1 });
      this.decorated += im.width + 24 + n * (z.set === 'pass' ? 190 : 90);
    }
    const past = w.cam.x - 700;
    L.props = L.props.filter(p => p.x + p.w > past);
    L.pits = L.pits.filter(p => p.x + p.w > past);
    w.items = w.items.filter(i => i.x > past);
    w.foes = w.foes.filter(f => f.x > past);
    w.prints = w.prints.filter(p => p.x > past);
  }
  place(k, x) {
    const w = this.world, block = (kind, at) => w.foes.push(new Block(w, kind, at));
    if (k === 'icicles' && !this.taught) { this.taught = true; this.road.tips.push({ x: x - 120, r: 420,
      text: 'Сосульки! {down}: пригнись', touch: 'Сосульки! {low}: пригнись' }); }
    if (k === 'pit') { this.road.pits.push({ x: x - 46, w: clamp(this.v * 0.36, 78, 150) }); this.arc(x - 34, 4, 78, 0);
      } else if (k === 'pair') { block('barrier', x); block(pick(['snowman', 'ice']), x + 58); this.arc(x - 6, 3, 100, 0);
      } else if (k === 'combo') { block('ice', x); block('icicles', x + this.v * 0.75); } else if (k === 'crow' || k === 'penguin') {
      const f = new Foe(w, k, x + 160, k === 'crow' ? BASE - 52 : BASE, {});
      f.d = { ...f.d, dmg: 40, loot: 2 };
      f.rimmed = true;
      f[k] = k === 'crow' ? function fly() { this.dir = -1; this.vx = -70; this.vy = Math.sin(this.age * 5) * 16;
        this.frame = Math.floor(this.age * 8) % 2 ? 'up' : ''; }
        : function slide() { this.dir = -1; this.h = 18; this.frame = 'slide'; this.vx = -90; };
      w.foes.push(f);
    } else { block(k, x); if (k !== 'icicles' && chance(0.3)) this.arc(x - 34, 4, k === 'tree' ? 112 : 92, chance(0.12) ? 3 : 0);
      else if (k === 'icicles') if (chance(0.5)) this.gift(x, BASE - 16, 1); }
  }
  gift(x, y, id) { this.world.put({ kind: 'gift', id, x, y }); }
  arc(x, n, h, id) { for (let i = 0; i < n; i++) this.gift(x + i * 24, BASE - 24 - Math.sin(i / (n - 1) * Math.PI) * h, id); }
  trail(x, kind) {
    if (this.road.pitAt(x) || this.road.pitAt(x + 90)) return;
    const id = chance(0.05) ? 2 : chance(0.08) ? 3 : chance(0.12) ? 1 : 0;
    if (kind === 'row') for (let i = 0; i < 3; i++) this.gift(x + i * 24, BASE - 22, id === 2 ? 0 : id);
    if (kind === 'arc') this.arc(x, 4, 70, id === 2 ? 1 : id);
    if (kind === 'high') for (let i = 0; i < 3; i++) this.gift(x + i * 26, BASE - 138, i === 1 ? (id === 2 ? 2 : 1) : 0);
  }

  // ---- frame ---------------------------------------------------------------------------------------
  update(dt) {
    const w = this.world, h = w.me, L = this.road;
    if (this.over) {
      w.update(dt * 0.4, IDLE);
      if (this.result && (input.pressed('swap') || (this.overT += dt) > 0.7 && input.pressed('jump'))) this.begin();
      return;
    }
    if (input.pressed('pause')) { openPause(this, { again: () => this.begin(), plain: true, leave: () => this.exit() }); return; }
    this.v = Math.min(this.vMax, this.v + dt * 1.55);
    w.pace = this.v;
    const c = { ...(this.bot ? this.bot(this) : readControls(w)), left: 0, right: 1 }, x0 = h.x;
    if (c.up && !c.jump) c.jumpHeld = 1;
    if (!c.aim) c.aim = { x: 1, y: 0 };
    w.update(dt, c);
    h.dir = 1;
    if (h.y > BASE + 34 && !h.gone) this.fallIn(h);
    const m = (h.x - x0) / METER;
    if (m > 0) { this.clean += m; this.mmr += m * 0.042 * this.mult; }
    const mult = this.mult;
    if (mult > (this.shown || 1)) { hud.toast(`Без единого удара: ×${mult}`, item('star')); sfx('quest'); }
    this.shown = mult;
    this.hour = (this.hour + dt / 7) % 24;
    this.weather(dt);
    const z = L.zone(h.x + view.vw * 0.3);
    if (z !== this.zoneNow) { this.zoneNow = z; this.white = 1; hud.place(z.name); sfx('dash'); }
    if (this.white > 0) { if (this.white > 0.5) L.sky = this.zoneNow.set; this.white = Math.max(0, this.white - dt * 0.9); }
    this.extend();
    hud.update(h, { clock: this.hour,
      goal: [`<${fmt(this.metres)} м>`, this.mult > 1 ? `×${this.mult}` : '', this.stormIn < 3
        && this.storm <= 0 ? 'Метель близко!' : ''].join('  '),
      extra: [`+${this.gifts}`] });
  }
  weather(dt) {
    const L = this.road;
    if (this.storm > 0) { this.storm -= dt; if (this.storm <= 0) this.stormIn = rnd(45, 70); } else {
      const was = this.stormIn;
      this.stormIn -= dt;
      if (was > 3 && this.stormIn <= 3) { hud.toast('Метель! Смотри в оба', item('frost')); sfx('warn'); }
      if (this.stormIn <= 0) this.storm = 11;
    }
    const k = clamp(Math.min(this.storm, 11 - this.storm) * 0.8, 0, 1) * (this.storm > 0 ? 1 : 0);
    this.fog = k;
    L.snow = 0.8 + k * 3.4;
    L.wind = -60 - k * 420;
    this.world.wind = L.wind;
    this.wind?.(0.04 + k * 0.22, 500 + k * 500);
  }
  fallIn(h) {
    const w = this.world, pit = this.road.pitAt(h.x) || this.road.pitAt(h.x - 60);
    h.inv = 0;
    h.ride = null;
    h.hurt(40, h.x, 'Провал');
    if (h.gone) return;
    h.x = (pit ? pit.x + pit.w : h.x) + 50;
    h.y = BASE - 90;
    h.vy = -120;
    h.inv = 1.6;
    w.foes = w.foes.filter(f => f.x < h.x - 40 || f.x > h.x + this.v * 0.9);
    w.puff(h.x, h.y, 16, C.white, 120);
  }
  draw(st, t) {
    const w = this.world;
    w.peaceful = false;
    w.near = null;
    if (this.fog > 0 || this.white > 0) st.fogK = Math.max(this.fog * 0.42, this.white > 0.5 ? (1 - this.white) * 2 : this.white * 2);
      else st.fogK = 0;
    w.draw(st, this.hour, t);
    if (st.fogK > 0) { const m = view.cx; m.globalAlpha = Math.min(0.96, st.fogK); m.fillStyle = '#c9d6ea'; m.fillRect(0, 0, view.W,
      view.H); m.globalAlpha = 1; }
    if (!ui.open) crosshair(w, st); else view.cv.classList.remove('aim');
  }

  // ---- events --------------------------------------------------------------------------------------
  onKill(f) { if (!f.barren) { save.stats.kills++; this.mmr += 1; } }
  onGift(n) { this.gifts += n; addGifts(n); }
  onDeath(h, why) {
    h.gone = true;
    this.over = true;
    this.overT = 0;
    const m = Math.floor(this.metres), record = m > save.runner.best, w = this.world;
    sfx('die');
    w.puff(h.x, h.y - 30, 34, C.white, 190);
    if (record) save.runner.best = m;
    const got = m >= 20 ? earn(Math.max(1, this.mmr), 'раннер') : 0;
    commit();
    hud.update(h, { goal: '' });
    const node = el('div.screen'), box = el('div.panel.snowy.col', { style: { width: 'min(520px, 100%)', textAlign: 'center' } },
      el('h2', record ? 'Новый рекорд!' : 'Приехали'), el('h1.lemon', `${fmt(m)} м`),
      el('p', `Помешал: ${why.toLowerCase()}. Подарков: ${this.gifts}, MMR: +${got}.`), el('p.dim',
        `Лучший забег: ${fmt(save.runner.best)} м`),
      btn('Ещё раз', () => { if (this.overT > 0.6) this.begin(); }, 'go', { 'data-first': '' }),
        btn(this.back === 'story' ? 'Вернуться в историю' : 'В меню',
        () => this.exit()));
    node.append(box);
    this.result = ui.show(node, { id: 'over', pause: false, back: () => this.exit() });
  }
  onUlt() {}
  onFire() {}
  exit() { goto(this.back === 'story' ? 'story' : 'title', { resume: true }); }
  advice() { return pick(['Прыгай. Потом ещё раз прыгай.', 'Сосульки не кусаются, если присесть.',
    `Дистанция: ${Math.floor(this.metres)} м. Держи темп.`]); }
  fail(e) { throw e; }
  hint() {}
}
app.scenes.runner = new Runner();
