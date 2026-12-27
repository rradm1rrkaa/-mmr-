import { app, goto } from '../core/app.js';
import { save, commit } from '../core/save.js';
import { input } from '../core/input.js';
import { play } from '../core/music.js';
import { sfx, hum } from '../core/audio.js';
import { rnd, pick, dist, clamp } from '../core/util.js';
import { Room, cleanCode, MAX } from '../net/room.js';
import { HEROES, HERO_IDS } from '../data/heroes.js';
import { ARMS, PETS, HATS } from '../data/stuff.js';
import { IDLE, Hero } from '../game/hero.js';
import { readControls, crosshair } from '../game/controls.js';
import { earn, addGifts, lose, battlePay } from '../game/progress.js';
import { item } from '../art/gear.js';
import { hud } from '../ui/hud.js';
import { ui, el, btn, closeBtn } from '../ui/dom.js';
import { face } from '../ui/pics.js';
import { openPause } from '../ui/menu.js';
import { openLocker } from '../ui/locker.js';
import { paintLine } from '../game/java.js';
import { ArenaWorld, FOE_KINDS, GOAL, Puppet, SPAWNS, WAVES, arenaLevel, nextDrop, num, packFoe, packHero, packShot, readHero, readShot,
  shadowFoe, spawnFoe, waveList } from './arena.js';

export const PHRASES = ['Привет!', 'Сюда!', 'Помоги!', 'Красиво!', 'Ой.', 'Ещё разок?'];
const MODES = { battle: { name: 'Снежная битва', about: `Каждый за себя, до ${GOAL} побед. Прокачка выключена: всё честно.` }, defend: {
  name: 'Оборона ёлки', about: `Вместе против ${WAVES} волн. Можно и одному.` } };
const nickOf = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14);
const query = new URLSearchParams(location.search);

/** Lobby and match. The host counts points and thinks for the enemies, every player is responsible for their own hero. */
class Net {
  constructor() { this.background = true; }
  get isHost() { return !!this.room?.isHost; }
  get stage() { return app.stage; }
  get hard() { return 1; }
  async enter({ code = '' } = {}) {
    Object.assign(this, { room: null, players: new Map(), mode: 'battle', state: 'home', world: null, note: '' });
    hud.hide();
    play('title');
    this.wind ||= hum(420, 0.5);
    if (code || query.get('room')) { this.join(cleanCode(code || query.get('room'))); return; }
    this.home();
  }
  leave() { this.quit(); this.wind?.(0); hud.hide(); }
  quit() { this.room?.close(); this.room = null; this.world = null; this.screen(null); this.state = 'home'; }
  screen(node, o = {}) { if (this.ui) { ui.hide(this.ui); this.ui = null; } if (node) this.ui = ui.show(node, { id: 'net', pause: false,
    ...o }); }
  get myself() { return [nickOf(save.net.nick) || HEROES[save.hero].name, save.hero, save.ny ? 1 : 0, save.pet, save.hat]; }

  // ---- windows -----------------------------------------------------------------------------------
  home(error = '') {
    this.state = 'home';
    const nick = el('input.field', { value: save.net.nick, maxLength: 14, placeholder: 'Как тебя звать?', ariaLabel: 'Ник',
      oninput: e => { save.net.nick = nickOf(e.target.value); commit(); } });
    const code = el('input.field', { maxLength: 5, placeholder: 'КОД', ariaLabel: 'Код комнаты', oninput: e => {
      e.target.value = cleanCode(e.target.value); }, onkeydown: e => { if (e.key === 'Enter'
      && e.target.value.length === 5) this.join(e.target.value); } });
    const back = () => goto('title');
    this.screen(el('div.screen.netbg', el('div.panel.snowy.window', { style: { width: 'min(720px, 100%)' } }, el('div.head', el('h2',
      'Мультиплеер'), closeBtn(back)), error ? el('p.rose', error) : null,
      el('label.set2', el('span', 'Ник'), nick), el('div.two', el('div.col', el('p',
        'Позови до трёх друзей: дашь им короткий код или ссылку.'), btn('Создать комнату', () => this.create(), 'go', {
        'data-first': '' })),
        el('div.col', el('p', 'Есть код от друга?'), code, btn('Войти', () => { if (code.value.length === 5) this.join(code.value); else {
          sfx('deny'); code.focus(); } }))), el('p.dim', 'Игра идёт напрямую между браузерами. Держите вкладки открытыми.'))), { back });
  }
  waiting(text) { const back = () => { this.quit(); this.home(); }; this.screen(el('div.screen.netbg', el('div.panel.snowy.col', {
    style: { textAlign: 'center' } }, el('h2', text), el('div.dots', '…'), btn('Отмена', back))), { back }); }
  events() {
    return { onJoin: id => this.arrived(id), onLeave: id => this.left(id), onMessage: (id, m) => { try { this.take(id, m); } catch (e) {
      console.warn('Сеть:', e.message); } },
      onFail: (why, text) => { this.room = null; this.world = null; hud.hide(); sfx('no'); this.home(text); } };
  }
  async create() {
    this.waiting('Лепим комнату');
    const room = this.room = new Room(this.events(), query.get('net') === 'local');
    this.me = 'host';
    this.players = new Map([['host', { id: 'host', card: this.myself, kills: 0 }]]);
    const code = await room.host();
    if (code && this.room === room) { sfx('ok'); this.lobby(); } // the player may have left while the server was answering
  }
  async join(code) {
    this.waiting(`Стучимся в ${code}`);
    this.room = new Room(this.events(), query.get('net') === 'local');
    this.me = this.room.me;
    this.players = new Map();
    await this.room.join(code);
  }
  lobby() {
    this.state = 'lobby';
    this.world = null;
    hud.hide();
    const code = this.room.code, link = `${location.origin}${location.pathname}?room=${code}`, list = [...this.players.values()];
    const copy = (text, b) => { navigator.clipboard?.writeText(text).then(() => { b.textContent = 'Скопировано'; }, () => {
      b.textContent = text; }); };
    const back = () => { this.quit(); this.home(); };
    this.screen(el('div.screen.netbg', el('div.panel.snowy.window', { style: { width: 'min(860px, 100%)' } }, el('div.head.roomhead',
      el('h2',
      'Комната'), el('span.bigcode', code), btn('Код', e => copy(code, e.target)), btn('Ссылка', e => copy(link, e.target)),
      closeBtn(back, 'Выйти')),
      el('div.body.col', el('div.friends', ...Array.from({ length: MAX }, (_, i) => { const p = list[i];
        return p ? el(`div.friend${p.id === this.me ? '.me' : ''}`, face(p.card[1], !!p.card[2], 96), el('b', p.card[0]), el('span.dim',
        p.id === 'host' ? 'хозяин' : HEROES[p.card[1]].name)) : el('div.friend.empty', el('span.dim', 'ждём друга')); })),
        this.room.offline ? el('p.rose',
          'Сервер знакомств не отвечает: друзья по интернету не увидят комнату. Одному играть можно.') : null,
        el('div.two', ...Object.entries(MODES).map(([k, m]) => { const b = btn([el('b', m.name), el('small', m.about)], () => {
          if (this.isHost) { this.mode = k; this.tell(); this.lobby(); } }, `modebtn ${this.mode === k ? 'go' : 'quiet'}`);
          b.disabled = !this.isHost && this.mode !== k; return b; })),
        el('div.row', btn('Сменить героя', () => openLocker(() => { this.card(); this.lobby(); })), this.isHost ? btn(list.length < 2
          && this.mode === 'battle' ? 'Нужен ещё игрок' : 'Начать', () => this.launch(), 'go', { 'data-first': '',
          disabled: list.length < 2 && this.mode === 'battle' }) : el('span.dim', 'Начинает хозяин комнаты'))))), { back });
  }
  card() { const p = this.players.get(this.me); if (p) p.card = this.myself; if (this.isHost) this.tell(); else this.room?.send('host',
    ['hi', this.myself]); }

  // ---- people and messages ------------------------------------------------------------------------
  arrived(id) { sfx('take'); if (this.isHost) return; this.room.send(id, ['hi', this.myself]); }
  left(id) {
    const p = this.players.get(id);
    this.players.delete(id);
    this.tell();
    sfx('back');
    if (!p) return;
    if (this.state === 'game') {
      const w = this.world;
      w.heroes = w.heroes.filter(h => h.pid !== id);
      hud.toast(`${p.card[0]} уходит из игры`);
      if (this.mode === 'battle' && this.players.size < 2) this.finish('host');
    } else if (this.state === 'lobby') this.lobby();
  }
  tell() { if (this.isHost) this.room.all(['room', this.mode, [...this.players.values()].map(p => [p.id, p.card, p.kills])]); }
  /** Everybody hears everybody through the host. */
  cast(m, sure = true) { if (!this.room) return; if (this.isHost) this.room.all(['@', 'host', m], sure); else this.room.send('host', m,
    sure); }
  readCard(c) {
    if (!Array.isArray(c)) return null;
    return [nickOf(c[0]) || 'Гость', HERO_IDS.includes(c[1]) ? c[1] : 'teacher', c[2] ? 1 : 0, PETS[c[3]] ? c[3] : '',
      HATS[c[4]] ? c[4] : ''];
  }
  take(from, m) {
    if (this.isHost) {
      if (m[0] === 'hi') {
        const card = this.readCard(m[1]);
        if (!card) return;
        const old = this.players.get(from);
        this.players.set(from, { id: from, card, kills: old?.kills || 0 });
        this.tell();
        if (this.state === 'lobby') this.lobby();
        return;
      }
      if (!this.players.has(from)) return;
      if (m[0] !== 'x' && m[0] !== 'd') this.room.all(['@', from, m], m[0] !== 's', from);
      this.event(from, m);
    } else if (m[0] === 'room') {
      if (!MODES[m[1]] || !Array.isArray(m[2])) return;
      this.mode = m[1];
      this.players = new Map(m[2].slice(0, MAX).map(([id, card, kills]) => [String(id), { id: String(id), card: this.readCard(card)
        || ['Гость', 'teacher', 0, '', ''], kills: num(kills, 0, 99) }]));
      if (this.state !== 'game') this.lobby();
    } else if (m[0] === '@' && typeof m[1] === 'string' && Array.isArray(m[2])) this.event(m[1], m[2]);
  }
  event(from, m) {
    const w = this.world, [type, a, b, c, d] = m, boss = from === 'host';
    if (type === 'go' && boss) { this.begin(MODES[a] ? a : 'battle'); return; }
    if (type === 'end' && boss) { this.over(String(a)); return; }
    if (type === 'lobby' && boss) { this.lobby(); return; }
    if (!w || this.state !== 'game') return;
    const who = w.heroes.find(h => h.pid === from);
    if (type === 's') { const s = readHero(a); if (s && who) who.accept(s); } else if (type === 'f') {
      const s = readShot(a);
      if (!s || (!who && !boss)) return;
      const foe = !!b && boss;
      if (!foe && !who) return;
      if (s.code) s.paint = paintLine;
      w.shot({ ...s, team: foe ? 'foe' : who.team, owner: foe ? null : who });
      if (who && !foe) { who.recoil = 1; w.sfx({ word: 'java', mandarin: 'mandarin', salute: 'rocket', icicle: 'ice', mic: 'mic',
        skate: 'skate', blower: 'blower', sparkler: 'spark' }[s.kind] || 'snow', who.x); }
    } else if (type === 'z' && a === this.me && who && w.me && dist(who.x, who.y, w.me.x, w.me.y) < 460) { w.me.lastBy = who;
      if (w.me.hurt(num(b, 0, 90), who.x, who.name) && c) w.me.slowT = num(c, 0, 4); } else if (type === 'zap'
      && Array.isArray(a)) w.fx.push({ kind: 'zap', pts: a.slice(0, 4).map(p => [num(p[0], 0, 1500), num(p[1], -300, 800)]), t: 0,
      life: 0.18 });
    else if (type === 'u' && who) { w.pop(who.x, who.y - 92, who.info.ult, '#f7ec6a', 1.4); w.fx.push({ kind: 'ring', x: who.x,
      y: who.y - 34, r: 90, t: 0, life: 0.45, c: '#f7ec6a' }); w.sfx('ulti', who.x); if (who.id === 'capybara'
      && this.mode === 'battle') w.me.slowT = 4; } else if (type === 'p' && who) this.speak(who, num(a, 0, PHRASES.length - 1) | 0);
    else if (type === 'w' && boss) { if (ARMS[b]) this.drop(num(a, 0, 1e6), b, num(c, 0, 1500), num(d, 0, 700));
      } else if (type === 't') w.items = w.items.filter(i => i.n !== a); else if (type === 'd' && this.isHost) this.scored(from, String(a));
    else if (type === 'k' && boss && Array.isArray(a)) { for (const [id, n] of a) { const p = this.players.get(String(id));
      if (p) p.kills = num(n, 0, 99); } if (b) hud.toast(String(b).slice(0, 60)); } else if (type === 'e' && boss) this.foesFrom(a, b);
      else if (type === 'v' && boss) { const f = w.foes.find(q => q.id === a); if (f) { w.foes = w.foes.filter(q => q !== f); w.puff(f.x,
      f.y - f.h / 2, 18, '#ffffff', 130); w.sfx('kill', f.x); w.loot(f.x, f.y - f.h / 2, f.d.loot); } } else if (type === 'n'
      && boss) this.waveSign(num(a, 0, WAVES), !!b); else if (type === 'x' && this.isHost) this.guestHit(from, m);
  }

  // ---- the match ----------------------------------------------------------------------------------
  launch() { if (this.mode === 'battle' && this.players.size < 2) return; for (const p of this.players.values()) p.kills = 0;
    this.room.busy = true; this.cast(['go', this.mode]); this.begin(this.mode); }
  begin(mode) {
    this.mode = mode;
    this.state = 'game';
    this.screen(null);
    const L = arenaLevel(mode), w = new ArenaWorld(this, L, mode), fair = mode === 'battle', ids = [...this.players.keys()];
    this.world = w;
    const place = id => { const [x, y] = mode === 'battle' ? SPAWNS[ids.indexOf(id) % 4] : [690 + ids.indexOf(id) * 45, 540]; return { x,
      y: y - 2 }; };
    const [, hero, ny] = this.players.get(this.me)?.card || this.myself;
    const me = new Hero(w, hero, { ...place(this.me), ny: !!ny, fair, team: fair ? this.me : 'hero' });
    me.pid = this.me;
    if (fair) { me.base = 'snow'; me.slots = [{ kind: 'snow', ammo: 12 }, null, null]; w.bag = {}; }
    w.heroes.push(me);
    for (const p of this.players.values()) if (p.id !== this.me) { const [nick, id, pny, pet, hat] = p.card; w.heroes.push(new Puppet(w,
      id, { ...place(p.id), ny: !!pny, fair, team: fair ? p.id : 'hero', pid: p.id, name: nick, wear: { hat: fair ? '' : hat,
      pet: fair ? '' : pet, ny: pny } })); }
    this.remoteFoes = !this.isHost && mode === 'defend' ? (f, dmg, o) => { f.flash = 1; w.number(f, dmg);
      if (!o.pet) me.charge(dmg * 0.4); this.room.send('host', ['x', f.id, Math.round(dmg * 10) / 10, Math.round(o.x ?? f.x), o.kick || 0,
      o.slow || 0, o.burn || 0, o.stun || 0, o.ice || 0, o.blast || o.sharp ? 1 : 0]); } : null;
    Object.assign(this, { sendT: 0, dropT: 2, dropN: 1, wave: 0, rest: 3, queue: [], foeT: 0, gifts: 0, dead: 0, chatOpen: null, clean: 0,
      waved: 0 });
    hud.build(me);
    hud.place(MODES[mode].name, mode === 'battle' ? `До ${GOAL} побед` : 'Не дай тронуть ёлку');
    play('arena');
    w.camera(0);
  }
  drop(n, kind, x, y) { this.world.put({ kind: 'arm', id: kind, ammo: ARMS[kind].mag, label: ARMS[kind].name, x, y, n });
    this.world.puff(x, y, 10, '#f7ec6a', 70); }
  speak(h, n) { h.say = PHRASES[n]; h.sayT = 2.6; sfx('hover'); }
  /** Damage without a shell: lightning and blasts. The victim checks and applies it. */
  report(h, dmg, o) { this.cast(['z', h.pid, Math.round(dmg), o.ice ? 2 : 0]); }
  onShot(s) { if (s.net || !this.room || this.state !== 'game') return; const mine = s.owner === this.world.me, foe = this.isHost
    && s.team === 'foe'; if (mine || foe) this.cast(['f', packShot(s), foe ? 1 : 0]); }
  onFire(h, kind) { if (kind === 'garland') { const z = this.world.fx.filter(f => f.kind === 'zap').at(-1); if (z) this.cast(['zap',
    z.pts.map(p => p.map(Math.round))]); } }
  onUlt() { this.cast(['u']); }
  onArm(i) { if (i.n) this.cast(['t', i.n]); }
  dropArm() {}
  onGift(n) { this.gifts += n; addGifts(n); }
  onKill(f) { if (!this.isHost || this.mode !== 'defend') return; earn(f.d.mmr * 0.5); this.cast(['v', f.id]); }
  guestHit(from, [, id, dmg, x, kick, slow, burn, stun, ice, sharp]) {
    const f = this.world.foes.find(q => q.id === id), who = this.world.heroes.find(h => h.pid === from);
    if (f && who && dist(f.x, f.y, who.x, who.y) < 900) this.world.damage(f, num(dmg, 0, 160), { x: num(x, 0, 1500), kick: num(kick, 0,
      500), slow: num(slow, 0, 5), burn: num(burn, 0, 5), stun: num(stun, 0, 3), ice: num(ice, 0, 5), sharp: !!sharp });
  }
  onDeath(h) {
    h.gone = true;
    this.dead = this.mode === 'battle' ? 2.6 : 9;
    this.world.puff(h.x, h.y - 30, 30, '#ffffff', 170);
    sfx('die');
    const by = h.lastBy?.pid || '';
    h.lastBy = null;
    if (this.mode === 'battle') { if (this.isHost) this.scored(this.me, by); else this.room.send('host', ['d', by]); }
  }
  scored(victim, killer) {
    const k = this.players.get(killer), v = this.players.get(victim);
    if (!v || this.state !== 'game') return;
    if (k && k !== v) k.kills++;
    const text = k && k !== v ? `${k.card[0]} укладывает в сугроб: ${v.card[0]}` : `${v.card[0]}: самострел`;
    this.cast(['k', [...this.players.values()].map(p => [p.id, p.kills]), text]);
    hud.toast(text);
    if (k && k.kills >= GOAL) this.finish(k.id);
  }
  finish(id) { if (!this.isHost || this.state !== 'game') return; this.cast(['end', id]); this.over(id); }
  over(id) {
    if (this.state !== 'game') return;
    this.state = 'over';
    const battle = this.mode === 'battle', won = battle ? id === this.me : id === 'win', p = this.players.get(id), wave = this.wave;
    let gifts, mmr;
    if (battle) {
      const kills = this.players.get(this.me)?.kills || 0;
      gifts = battlePay(this.world.t / 60, kills, won);
      mmr = won ? earn(200, 'битва') : earn(kills * 14 + 6, 'битва') - lose(15);
      if (won) save.net.wins++;
    } else { gifts = wave * 5 + (won ? 30 : 0); mmr = earn(4 + wave * 3 + (won ? 20 : 0), 'оборона');
      save.net.best = Math.max(save.net.best, won ? WAVES : wave - 1); }
    addGifts(gifts);
    commit();
    if (this.isHost) this.room.busy = false;
    sfx(won ? 'crowd' : 'no');
    const rows = [...this.players.values()].sort((a, b) => b.kills - a.kills);
    this.screen(el('div.screen', el('div.panel.snowy.col', { style: { width: 'min(600px, 100%)', textAlign: 'center' } }, el('h1.lemon',
      battle ? (won ? 'Победа!' : `Победа: ${p?.card[0] || 'никто'}`) : won ? 'Ёлка стоит!' : 'Ёлка упала'),
      battle ? el('div.col', ...rows.map(r => el('div.row.line', face(r.card[1], !!r.card[2], 44), el('span', { style: { flex: 1,
        textAlign: 'left' } }, r.card[0]), el('b.lemon', String(r.kills))))) : el('p',
        won ? `Все ${WAVES} волн отбиты.` : `Дошли до волны ${wave} из ${WAVES}.`),
      el('p.mint', `Подарков +${gifts}, MMR ${mmr >= 0 ? '+' : '−'}${Math.abs(mmr)}`), this.isHost ? btn('В комнату', () => {
        this.cast(['lobby']); this.tell(); this.lobby(); }, 'go', { 'data-first': '' }) : el('p.dim',
        'Хозяин сейчас вернёт всех в комнату'), btn('Выйти', () => goto('title')))), { back: () => goto('title') });
  }

  // ---- defence: the host leads the waves ------------------------------------------------------------
  waves(dt) {
    const w = this.world;
    if (this.queue.length) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = 0.85; spawnFoe(w, this.queue.shift(),
      Math.random() < 0.5 ? 1 : -1); } } else if (!w.foes.length) {
      if (this.wave >= WAVES && this.waved) { this.finish('win'); return; }
      if (this.waved) { this.waved = 0; this.rest = 5; this.cast(['n', this.wave, 1]); this.waveSign(this.wave, true); }
      this.rest -= dt;
      if (this.rest <= 0) { this.wave++; this.waved = 1; this.queue = waveList(this.wave, this.players.size); this.spawnT = 0.5;
        this.cast(['n', this.wave, 0]); this.waveSign(this.wave, false); }
    }
    this.foeT -= dt;
    if (this.foeT <= 0) { this.foeT = 0.08; this.cast(['e', w.foes.slice(0, 40).map(packFoe), Math.round(w.tree.hp)], false); }
    if (w.tree.hp <= 0 || w.heroes.every(h => h.gone)) this.finish('lost');
  }
  waveSign(n, cleared) {
    this.wave = n;
    if (cleared) { const h = this.world.me; if (h.gone) this.revive(h); h.heal(40); sfx('quest'); hud.toast(`Волна ${n} отбита`,
      item('star')); } else { hud.place(n === WAVES ? 'Последняя волна' : `Волна ${n}`, n === WAVES ? 'Большой Ком уже катится' : '');
      sfx('horn'); }
  }
  foesFrom(list, tree) {
    if (!Array.isArray(list) || !this.world.tree) return;
    const w = this.world, seen = new Set();
    for (const q of list.slice(0, 40)) {
      if (!Array.isArray(q) || !FOE_KINDS[q[1]] || !Number.isFinite(q[2]) || !Number.isFinite(q[3])) continue;
      seen.add(q[0]);
      let f = w.foes.find(p => p.id === q[0]);
      if (!f) { f = shadowFoe(w, q); if (q[8]) { f.big = num(q[8], 1, 4); f.w *= f.big; f.h *= f.big; } w.foes.push(f); }
      Object.assign(f, { nx: q[2], ny: q[3], dir: q[4] < 0 ? -1 : 1, frame: String(q[5]).slice(0, 10), hp: f.max * num(q[6], 0,
        100) / 100, ice: q[7] & 1 ? 0.3 : 0, stun: q[7] & 2 ? 0.3 : 0 });
    }
    w.foes = w.foes.filter(f => seen.has(f.id));
    w.tree.hp = num(tree, 0, w.tree.max);
  }
  revive(h) {
    const w = this.world, far = this.mode === 'battle' ? [...SPAWNS].sort((a, b) => this.space(b) - this.space(a))[0] : [TREE_X + rnd(-60,
      60), 520];
    Object.assign(h, { gone: false, hp: h.maxHp, x: far[0], y: far[1] - 4, vx: 0, vy: 0, inv: 1.8, lock: 0, climb: null });
    if (this.mode === 'battle') { h.slots = [{ kind: 'snow', ammo: 12 }, null, null]; h.cur = 0; }
    w.puff(h.x, h.y - 20, 20, '#bfe3ff', 130);
    sfx('ready');
  }
  space([x, y]) { return Math.min(...this.world.heroes.filter(h => h !== this.world.me && !h.gone).map(h => dist(h.x, h.y, x, y)), 2000); }

  update(dt) {
    const w = this.world;
    if (!w) return;
    const me = w.me, play1 = this.state === 'game' && !ui.open;
    if (play1 && input.pressed('pause')) { openPause(this, { plain: true, exit: 'Покинуть матч', leave: () => goto('title') }); }
    if (play1 && input.pressed('chat')) this.chat();
    w.update(dt, play1 ? (this.bot ? this.bot(w) : readControls(w)) : IDLE);
    for (const h of w.heroes) if (h === me) h.sayT = Math.max(0, (h.sayT || 0) - dt);
    if (this.state !== 'game') return;
    if (me.y > w.level.h + 30) { me.y = 300; me.x = 750; }
    if (me.gone) { this.dead -= dt; if (this.dead <= 0) this.revive(me); }
    this.sendT -= dt;
    if (this.sendT <= 0) { this.sendT = 1 / 18; this.cast(['s', packHero(me)], false); }
    if (this.isHost) {
      this.dropT -= dt;
      if (this.dropT <= 0) { this.dropT = this.mode === 'battle' ? 6 : 9; const d = nextDrop(w); if (d) { const n = this.dropN++;
        this.drop(n, d[0], d[1], d[2]); this.cast(['w', n, ...d]); } }
      if (this.mode === 'defend') this.waves(dt);
    }
    const mine = this.players.get(this.me);
    hud.update(me, { goal: this.mode === 'battle' ? `Победы: <${mine?.kills || 0}> из ${GOAL}` : this.wave ? `Волна <${this.wave}> из ` +
      `${WAVES}` : 'Готовься', boss: w.tree ? ['Ёлка', Math.round(w.tree.hp / w.tree.max * 100)] : null,
      friends: [...this.players.values()].filter(p => p.id !== this.me).map(p => { const h = w.heroes.find(q => q.pid === p.id);
        return [p.card[0], p.card[1], Math.round(clamp((h?.gone ? 0 : h?.hp || 0) / (h?.maxHp || 1), 0, 1) * 100),
        this.mode === 'battle' ? p.kills : '']; }) });
  }
  chat() {
    const shut = () => ui.hide(s), say = n => { shut(); this.speak(this.world.me, n); this.cast(['p', n]); };
    const s = ui.show(el('div.screen.clear', { onclick: e => { if (e.target === e.currentTarget) shut(); } },
      el('div.panel.snowy.phrases', ...PHRASES.map((t, i) => btn(`${i + 1}. ${t}`, () => say(i), i ? '' : 'go')))), { id: 'chat',
      pause: false, back: shut });
    s.keys = () => { for (const [i, a] of ['w1', 'w2', 'w3'].entries()) if (input.pressed(a)) { say(i); return true;
      } if (input.pressed('chat')) { shut(); return true; } return false; };
  }
  draw(st, t) {
    const w = this.world;
    if (!w) { app.scenes.title.draw(st, t); return; }
    w.peaceful = ui.open;
    w.draw(st, this.mode === 'battle' ? 20.5 : 17 + this.wave * 0.7, t);
    if (!ui.open) crosshair(w, st); else document.getElementById('cv').classList.remove('aim');
  }
  advice() { return pick(['Держись рядом с ёлкой.', 'Сначала стрелков, потом остальных.', 'Подбирай оружие на полках.']); }
  hint() {}
  look() {}
  fail(e) { throw e; }
}
const TREE_X = 750;
app.scenes.net = new Net();
