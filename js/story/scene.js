import { save, commit } from '../core/save.js';
import { app, goto } from '../core/app.js';
import { input, hintKey } from '../core/input.js';
import { Level } from '../game/level.js';
import { World } from '../game/world.js';
import { Hero, IDLE } from '../game/hero.js';
import { readControls, crosshair } from '../game/controls.js';
import { sheet } from '../art/sheets.js';
import { HEROES } from '../data/heroes.js';
import { ARMS } from '../data/stuff.js';
import { hud } from '../ui/hud.js';
import { ui, el, btn } from '../ui/dom.js';
import { talk, think, hush } from '../ui/talk.js';
import { item, arm, gift } from '../art/gear.js';
import { play, music } from '../core/music.js';
import { sfx, hum } from '../core/audio.js';
import { newStory, S, START, EDGE, goals, firstStep, MEMORIES, memories } from './state.js';
import { earn, addGifts } from '../game/progress.js';
import { PLACES } from './places.js';
import { openPause } from '../ui/menu.js';
import { openJournal } from '../ui/journal.js';
import { openShop } from '../ui/shop.js';
import { openLocker } from '../ui/locker.js';
import { fmt, hhmm } from '../core/util.js';
import { isSnowDay } from '../data/calendar.js';
import { egg } from '../game/eggs.js';

const RATE = 17.3 / 840; // a day from 6:30 to 23:48 lasts fourteen minutes
export const LEVELS = { story: { name: 'Просто хочу историю', k: 0.35 }, easy: { name: 'Легко', k: 0.7 }, normal: { name: 'Нормально',
  k: 1 }, hard: { name: 'Больно', k: 1.45 } };

const CALM = ['home', 'town', 'gym'];
/** The story mode: owns the current world, the clock, the errands and everything that happens between places. */
class StoryScene {
  get stage() { return app.stage; }
  get hard() { return LEVELS[save.settings.level]?.k ?? 1; }
  get snowDay() { return isSnowDay(); }
  get giftK() { return this.snowDay ? 2 : 1; }
  get hour() { return S().hour; }
  async enter({ fresh = false, resume = null } = {}) {
    if (!save.story || fresh) save.story = newStory();
    await sheet(HEROES[save.hero].png && save.ny ? `${save.hero}_ny` : save.hero).load();
    this.moving = false;
    this.wind ||= hum(420, 0.5);
    if (resume && this.world) { this.reload(); return; } // from the claw, the gym or mmr.exe: the hero stands where he left
    const at = S().at;
    this.go(S().place, S().spot, true);
    // In quiet places the story goes on from the same spot, not from the last door.
    if (at?.[0] === S().place && CALM.includes(at[0])) { Object.assign(this.world.me, { x: at[1], y: at[2], dir: at[3] });
      this.world.camera(0); }
  }
  leave() { hud.hide(); hush(); this.wind?.(0); }

  // ---- places ------------------------------------------------------------------------------------
  go(place, spot, quiet = false) {
    const s = S(), def = PLACES[place], L = new Level(place, def.meta(s));
    s.place = place;
    if (!s.tour) save.book.places[place] = 1;
    s.spot = spot;
    def.build(L, s, this);
    const got = (s.today.got ||= {}), taken = (got[place] ||= []);
    L.items = L.items.filter((i, n) => { i.key = n; if (i.deco || i.always) return true; return !taken.includes(n); });
    L.foes = L.foes.filter((f, n) => { f.o = { ...f.o, extra: { ...f.o.extra, key: `f${n}` } }; return !taken.includes(`f${n}`); });
    this.taken = taken;
    const w = new World(this, L), at = L.spots[spot] || Object.values(L.spots)[0], h = new Hero(w, save.hero, { x: at.x, y: at.y - 1,
      ny: save.ny });
    s.arms.forEach((a, i) => { h.slots[i + 1] = a ? { ...a } : null; });
    if (h.slots[s.cur]) h.cur = s.cur; // a door does not change what is in the hands
    h.bare = !!s.bare;
    if (s.hp > 0) h.hp = Math.min(h.maxHp, s.hp);
    if (!h.info.cd) h.ultK = s.ult; // a move with a clock of its own is always ready at the start
    w.heroes.push(h);
    this.world = w;
    w.camera(0);
    hud.build(h);
    if (!quiet || !s.flags.woke) hud.place(L.name, L.sub);
    play(L.music);
    this.lastSpot = spot;
    this.wind?.(L.ground ? 0.05 : 0.012, L.ground ? 480 : 200);
    def.start?.(this, w, h);
    commit();
  }
  pack() {
    const h = this.world.me, s = S();
    s.arms = [h.slots[1], h.slots[2]];
    s.cur = h.cur;
    s.bare = h.bare;
    s.at = [s.place, Math.round(h.x), Math.round(h.y), h.dir];
    s.hp = Math.max(1, h.hp);
    s.ult = h.ultK;
  }
  async travel(place, spot) {
    if (this.moving) return;
    this.moving = true;
    sfx('door');
    this.pack();
    const fade = document.getElementById('fade');
    if (!app.manual) { fade.classList.add('on'); await new Promise(ok => setTimeout(ok, 270)); }
    this.go(place, spot);
    fade.classList.remove('on');
    this.moving = false;
  }
  /** Rebuild the place after something changed in it; the hero stays where they are. */
  reload() {
    const { x, y, dir } = this.world.me;
    this.pack();
    this.go(S().place, S().spot, true);
    Object.assign(this.world.me, { x, y, dir });
    this.world.camera(0);
  }
  reloadUses() {
    const L = new Level(S().place, PLACES[S().place].meta(S()));
    PLACES[S().place].build(L, S(), this);
    this.world.uses = L.uses;
    this.world.items = this.world.items.filter(i => !i.deco || L.items.some(j => j.deco && j.x === i.x));
  }

  // ---- talking and things --------------------------------------------------------------------------
  async run(fn) {
    if (this.running) return;
    this.running = true;
    const h = this.world.me, npc = this.world.near?.npc;
    h.lock = Infinity;
    h.vx = 0;
    if (npc) npc.talking = true;
    try { await fn(this.world, h); } finally {
      this.running = false;
      if (npc) npc.talking = false;
      h.lock = 0;
      if (this.world.me) this.world.me.lock = 0;
      commit();
    }
  }
  look(text) { return think(text); }
  quest(text) { sfx('quest'); hud.toast(text, item('page')); }
  /** Every finished errand is paid: a story played straight earns about as much per minute as the other modes. */
  gain(id, name, n = 40) { sfx('secret'); addGifts(n * this.giftK); earn(35, name); hud.toast(`${name}. +${n * this.giftK} подарков`,
    item(id)); commit(); }
  giveArm(kind) {
    this.world.me.bare = false;
    const old = this.world.me.take(kind);
    hud.toast(ARMS[kind].name, arm(kind));
    sfx('take');
    if (old) this.dropArm(this.world, old, this.world.me);
  }
  dropArm(w, a, h) { w.put({ kind: 'arm', id: a.kind, ammo: a.ammo, label: ARMS[a.kind].name, x: h.x, y: h.y - 30, vx: -h.dir * 90,
    vy: -160, fall: true, wait: true, key: -1 }); }
  remember(id) {
    if (S().memory[id]) return;
    S().memory[id] = 1;
    save.book.memories[id] = 1;
    save.stats.secrets++;
    sfx('secret');
    this.world.flash(0.3);
    hud.toast(`Воспоминание ${memories()} из 5: ${MEMORIES[id].name}`, item('photo'));
    addGifts(25 * this.giftK);
    earn(40, 'воспоминание');
    think(MEMORIES[id].text);
    commit();
  }
  advice() { const g = goals()[0]; return g ? `Цель: ${g[0].replace(/[<>]/g, '')}.` : ''; }
  shop() { this.pack(); openShop(() => this.refresh()); }
  locker() { this.pack(); openLocker(() => this.refresh()); }
  claw() { this.pack(); goto('claw', { back: 'story' }); }
  /** The bench or the treadmill, seen from close up. Robots in tests have no fingers for it. */
  train(kind) { if (talk.auto) return; this.pack(); goto('train', { kind, back: 'story' }); }
  runnerInside() { egg('self'); this.pack(); goto('runner', { back: 'story' }); }
  refresh() { this.reload(); }
  /** Caught: out on the street, and a trap waits where it happened. */
  caught(n, why) {
    const s = S(), nb = s.nb, h = this.world.me, f = n.floorOf(h.y);
    nb.caught++;
    nb.wary = Math.min(5, nb.wary + 1);
    nb.traps = [...nb.traps.filter(t => t.f !== f || Math.abs(t.x - h.x) > 60), { x: Math.round(h.x), f }].slice(-4);
    const top = Object.entries(nb.routes).sort((a, b) => b[1] - a[1])[0];
    if (nb.caught > 1 && top[1] > 1) nb.bell = top[0];
    sfx('no');
    n.speak('Попался!');
    h.lock = Infinity;
    music.heat = 0;
    this.world.later(app.manual ? 0 : 0.7, async () => {
      await this.travel('town', nb.now === 'attic' ? 'house' : nb.now === 'hole' ? 'hole' : 'house');
      hud.toast(`Сосед ${why} и выставил тебя за дверь`, item('trap'));
      think(nb.bell ? 'Там, где поймал, теперь капкан. А на твоём любимом входе висит колокольчик. Он учится.' : 'Там, где поймал, ' +
        'теперь стоит капкан. Он всё запоминает.');
    });
  }
  hint(kind) {
    if (this.hinted?.[kind]) return;
    (this.hinted ||= {})[kind] = 1;
    if (kind === 'snow') hud.toast(`Снежки кончились. Ищи сугроб и держи ${hintKey('use') || '«Действие»'}`, arm('snow'));
  }

  // ---- events of the world -------------------------------------------------------------------------
  onKill(f) { if (f.barren) return; save.stats.kills++; earn(f.d?.mmr || 5); if (f.key) this.taken.push(f.key); }
  onGift(n, h, i) {
    if (!save.stats.gifts) hud.toast('Подарки тут вместо денег. Тратить можно в ларьке у Геннадия', gift(0));
    addGifts(n); if (i.key >= 0) this.taken.push(i.key); }
  onArm(i) { if (i.key >= 0) this.taken.push(i.key); }
  onUse(i) { if (i.key >= 0) this.taken.push(i.key); }
  onItem(i) { if (i.key >= 0) this.taken.push(i.key); }
  onDeath(h, why) {
    const s = S(), w = this.world, boss = w.level.boss;
    h.gone = true;
    s.deaths++;
    save.stats.deaths++;
    s.lastWhy = why || 'день';
    w.slow = 0.35;
    sfx('die');
    w.puff(h.x, h.y - 30, 30, '#ffffff', 160);
    const lost = this.hard < 0.5 ? 0 : Math.min(save.mmr, 8);
    save.mmr -= lost;
    if (app.manual) this.lost(why, lost, boss); else setTimeout(() => this.lost(why, lost, boss), 1100);
  }
  lost(why, mmr, boss) {
    if (this.over) return;
    this.over = true;
    const s = S(), door = boss || (['home', 'town', 'gym'].includes(s.place) ? null : [s.place, this.lastSpot]);
    const node = el('div.screen'), end = near => { ui.hide(r); this.over = false; this.newDay(near ? door : null); };
    node.append(el('div.panel.snowy.col', { style: { maxWidth: '620px', textAlign: 'center' } }, el('h2', 'День начинается заново'),
      el('p', why ? `Тебя победил: ${why}.` : 'Так бывает.'), el('p.dim',
        mmr ? `−${mmr} MMR. Найденное оружие осталось во вчера, всё остальное с тобой.` : 'Найденное оружие осталось во вчера, всё ' +
          'остальное с тобой.'),
      s.deaths >= 3 && save.settings.level !== 'story' ? el('p.mint', 'Тяжело? В настройках есть сложность «Просто хочу историю».') : null,
      door ? btn(boss ? 'Очнуться у двери босса' : 'Очнуться у входа', () => end(true), 'go', { 'data-first': '' }) : null,
        btn('Проснуться в 6:30',
        () => end(false), door ? '' : 'go')));
    const r = ui.show(node, { id: 'lost' });
    if (talk.auto) end(!!boss);
  }
  /** The loop: a new morning, the same 31 December. `door` lets the hero wake up next to a boss. */
  newDay(door) {
    const s = S();
    Object.assign(s, { at: null, day: s.day + 1, hour: START, arms: [], hp: 0, today: {}, ult: Math.max(s.ult, 40) });
    s.nb.wary = Math.max(0, s.nb.wary - 1);
    this.hinted = {};
    sfx('rewind');
    if (door) { s.arms = [{ kind: s.flags.gun || 'mandarin', ammo: ARMS[s.flags.gun || 'mandarin'].mag }, null]; s.hour = Math.max(START,
      s.hour); s.today.gun = 1; this.go(door[0], door[1], true); hud.toast('Тик-Тихоныч сунул тебе оружие', arm(s.arms[0].kind)); return; }
    this.go('home', 'bed', true);
    hud.place(`День ${s.day}`, '31 декабря. Снова.');
    sfx('alarm');
  }

  // ---- frame ---------------------------------------------------------------------------------------
  update(dt) {
    const w = this.world, s = S();
    if (!w) return;
    const h = w.me;
    if (h.lock > 0 && h.lock !== Infinity) h.lock = Math.max(0, h.lock - dt);
    w.safe = talk.busy || this.running;
    w.speech = talk.busy;
    const free = !talk.busy && !ui.open && !this.moving && !this.running;
    if (free) {
      if (input.pressed('pause')) { this.pack(); openPause(this); return; }
      if (input.pressed('journal')) { openJournal(); return; }
      if (h.hidden && ['use', 'jump', 'left', 'right', 'up', 'down'].some(a => input.pressed(a))) { h.hidden = null; sfx('door');
        input.hit = {}; }
      const u = w.near;
      if (u && (u.hold ? input.down('use') : input.pressed('use'))) { if (u.hold) { this.holdT = (this.holdT || 0) - dt;
        if (this.holdT <= 0) { this.holdT = 0.11; u.fn(w, h); } } else { hush(); if (u.now) u.fn(w, h); else { save.stats.talks++;
          this.run(u.fn); } } }
    }
    if (this.world !== w) return; // the action has just moved the hero to another place
    w.update(dt, free ? readControls(w) : IDLE);
    if (this.world !== w) return;
    save.stats.time += dt;
    if (h.bare) s.flags.hands = 1;
    const c = h.ctl || {};
    this.calmT = free && s.place === 'town' && !c.left && !c.right && !c.jump && !c.fire ? (this.calmT || 0) + dt : 0;
    if (this.calmT > 31) egg('still');
    if (w.level.time && !talk.busy && !this.running) {
      s.hour += dt * RATE * (w.level.time === true ? 1 : w.level.time);
      const left = (EDGE - s.hour) / RATE;
      if (left < 125 && !this.warned) { this.warned = 1;
        hud.toast('Вечереет. В 23:48 день начнётся заново: оружие пропадёт, сюжет останется', item('token')); }
      if (left < 25 && this.warned === 1) { this.warned = 2; hud.toast('До 23:48 меньше минуты', item('token')); }
      if (s.hour >= EDGE) { this.warned = 0; s.lastWhy = ''; this.newDay();
        think('23:48. Всё мигнуло, и опять утро. Оружие осталось во вчера, а память и дела ' +
        'со мной.'); return; }
      if (s.hour < 20) this.warned = 0;
      this.glitch = Math.max(0, (s.hour - 23.6) * 2.4);
    }
    PLACES[s.place].update?.(this, w, dt);
    this.showHud(h);
  }
  showHud(h) {
    const s = S(), w = this.world, b = w.bosses.find(q => q.shown && !q.dead);
    hud.update(h, { clock: s.hour, goal: b ? '' : this.goalText(), boss: b ? [b.name, Math.max(0, Math.round(b.hp / b.max * 100))] : null,
      extra: [this.snowDay ? 'ДЕНЬ СНЕГА' : '', s.place === 'house' ? `Сосед ${this.stealth || ''}` : ''].filter(Boolean),
        unarmed: !!w.peace && !w.armed,
      clockText: w.level.clock ? '23:48' : hhmm(s.hour) });
  }
  goalText() {
    const g = goals()[0];
    if (!g) return '';
    const hop = firstStep(S().place, g[1]), L = this.world.level, to = hop === S().place ? L.spots[g[2]] : Object.values(L.doors)
      .find(d => d.to[0] === hop) || L.spots[hop];
    if (!to) return g[0];
    const dx = to.x - this.world.me.x, dy = to.y - this.world.me.y, m = Math.round(Math.hypot(dx, dy) / 16);
    return m < 5 ? g[0] : `${Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? '→' : '←') : dy > 0 ? '↓' : '↑'} ${m} м  ${g[0]}`;
  }
  draw(st, t) {
    const w = this.world;
    if (!w) return;
    w.peaceful = ui.open || talk.busy;
    w.draw(st, w.level.hour ?? S().hour, t);
    if (!ui.open && !talk.busy) crosshair(w, st); else document.getElementById('cv').classList.remove('aim');
  }
  get money() { return fmt(save.gifts); }
  get tune() { return music.now; }
}
export const story = new StoryScene();
