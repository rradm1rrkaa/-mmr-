import { clamp, approach, rnd, pick, chance } from '../core/util.js';
import { save } from '../core/save.js';
import { sheet } from '../art/sheets.js';
import { item } from '../art/gear.js';
import { C } from '../art/palette.js';
import { bubble } from '../core/text.js';
import { music } from '../core/music.js';

const EASE = { story: 0.7, easy: 0.85, normal: 1, hard: 1.12 };
/** What he does all day. Every line is also a clue. */
const TASKS = [
  { id: 'window', x: 612, f: 0, t: 6, dir: -1, say: ['Ходят. Смотрят. Праздника хотят.', 'Раньше я этот праздник сам и носил.'] },
  { id: 'tv', x: 860, f: 0, t: 12, dir: 1, sit: true, say: ['«Сегодня 31 декабря…» Знаю. Сам устроил.',
    'Опять она в этом платье. И я в этом кресле.'] },
  { id: 'ice', x: 1040, f: 0, t: 7, dir: 1, ice: true, say: ['Ещё льда, внученька? Тс-с…', 'Минус сорок. Держись, родная.'] },
  { id: 'tea', x: 410, f: 0, t: 7, dir: -1, say: ['Опять две чашки достал. Зачем две…', 'Чай остыл. Ну и правильно.'] },
  { id: 'bed', x: 380, f: 1, t: 12, dir: 1, sleep: true, say: ['Хр-р… двенадцатый удар… не надо… хр-р…', 'Хр-р… олени… отпуск… хр-р…'] },
  { id: 'nursery', x: 880, f: 1, t: 8, dir: 1, say: ['Всё как было. Кукла тут. Санки тут.', 'Подрастёт… Не подрастёт. Ну и пусть.'] },
  { id: 'letter', x: 985, f: 2, t: 8, dir: 1, say: ['Не перечитывать. Не перечитывать… Перечитал.', 'Письмо. На чердаке. Не читать.'] },
];
/** How the last alarm began: the player always learns why they were noticed. */
const WHY = { step: 'услышал шаги', jump: 'услышал прыжок', shot: 'услышал выстрел', pry: 'услышал, как трещат доски',
  bell: 'услышал колокольчик на входе', trap: 'услышал капкан',
  see: 'увидел тебя', mess: 'заметил беспорядок', closet: 'заглянул в шкаф', snow: 'обиделся на снежок' };

export class Neighbor {
  constructor(w, nb, map) {
    Object.assign(this, { world: w, nb, map, x: 860, y: map.floors[0], w: 26, h: 78, dir: 1, st: 'walk', t: 0, age: rnd(9),
      sus: Math.min(0.3, nb.wary * 0.06), turn: 1, sayT: 0, said: '', lost: 0, slowT: 0, climb: null,
      soft: true, away: false, dead: false, shown: false, name: 'Сосед', why: 'step', goal: null, stride: 0, mess: [],
        usedClosets: nb.closets || (nb.closets = {}), flash: 0, markT: 0 });
    this.sheet = sheet('ded');
    this.task = TASKS[this.turn];
  }
  get floor() { let best = 0; this.map.floors.forEach((y, i) => {
    if (Math.abs(y - this.y) < Math.abs(this.map.floors[best] - this.y)) best = i; }); return best; }
  floorOf(y) { let best = 0; this.map.floors.forEach((v, i) => { if (Math.abs(v - y) < Math.abs(this.map.floors[best] - y)) best = i; });
    return best; }
  get ease() { return EASE[save.settings.level] || 1; }
  get calm() { return this.st === 'task' || this.st === 'walk'; }
  speak(text, t = 2.6) { this.said = text; this.sayT = t; }
  go(st) { this.st = st; this.t = 0; this.arrived = false; }

  // ---- senses --------------------------------------------------------------------------------------
  sees(h) {
    if (!h || h.gone || h.hidden || this.climb || this.asleep) return false;
    const dx = h.x - this.x, range = 260 * this.ease * (h.crouch ? 0.6 : 1);
    if (Math.abs(dx) > range || Math.abs(h.y - this.y) > 62 || (dx * this.dir < 0 && Math.abs(dx) > 26)) return false;
    return this.world.clear(this.x + this.dir * 8, this.y - 62, h.x, h.y - h.h * 0.8);
  }
  hear(x, y, r, why, loud) {
    if (this.st === 'chase') return;
    const d = Math.abs(x - this.x) + Math.abs(y - this.y) * 1.5;
    if (d > r * this.ease * (this.asleep ? 0.5 : 1)) return;
    this.why = why;
    this.asleep = false;
    this.sus = Math.min(loud ? 0.75 : 0.9, this.sus + (loud ? 0.5 : why === 'step' ? 0.16 : 0.34));
    if (this.sus > 0.34) {
      if (this.st !== 'check') { this.world.mark(this, '?'); this.world.sfx('spot', this.x, 0.6, 0.6);
        this.speak(pick(loud ? ['Кто там стреляет хлопушками?!'] : ['Хм? Кто тут?', 'Показалось?', 'Я всё слышу.'])); }
      this.goal = { x, f: this.floorOf(y), stay: loud ? 6 : 2.4 };
      this.go('check');
    }
  }
  /** Things out of place that he may notice while passing by. */
  leave(x, f, text) { this.mess.push({ x, f, text }); }

  // ---- movement ------------------------------------------------------------------------------------
  /** Walks along a floor and through the stairs. True when the point is reached. */
  walk(dt, x, f, v) {
    if (this.slowT > 0) v *= 0.45;
    if (this.climb) {
      const c = this.climb, to = this.map.floors[c.to];
      this.x = approach(this.x, c.x, 120 * dt);
      this.y = approach(this.y, to, v * 0.95 * dt);
      this.stride += v * dt * 0.6;
      if (this.y === to) this.climb = null;
      return false;
    }
    const here = this.floor;
    let tx = x, link = null;
    if (here !== f) { const up = f > here ? here + 1 : here - 1; link = this.map.links.find(l => (l.a === here && l.b === up)
      || (l.b === here && l.a === up)); tx = link.x; link = { x: link.x, to: up }; }
    if (Math.abs(tx - this.x) < 5) { if (link) { this.climb = link; return false; } this.x = tx; return true; }
    this.dir = Math.sign(tx - this.x);
    this.x = approach(this.x, tx, v * dt);
    this.stride += v * dt;
    if (Math.floor(this.stride / 40) !== this.stepN) { this.stepN = Math.floor(this.stride / 40); this.world.sfx('stepWood', this.x, 0.6,
      0.7); }
    return false;
  }
  update(w, dt) {
    const h = w.me;
    this.age += dt; this.t += dt; this.sayT -= dt; this.flash = Math.max(0, this.flash - dt * 4);
    this.slowT = Math.max(0, this.slowT - dt);
    if (this.away || w.safe) return;
    if (w.chill > 0) dt *= 0.45;
    const seen = this.sees(h), near = h ? Math.abs(h.x - this.x) : 999;
    if (seen) {
      this.lost = 0;
      this.last = { x: h.x, f: this.floorOf(h.y) };
      this.sus = Math.min(1, this.sus + dt * (this.st === 'chase' ? 9 : 2.1 - 1.4 * near / 260) * (h.crouch ? 0.6 : 1) * this.ease);
      if (this.sus >= 1 && this.st !== 'chase') { this.why = 'see'; this.chase(w); } else if (this.calm && this.sus > 0.3) { w.mark(this,
        '?'); this.speak('Стой-ка…'); this.goal = { x: h.x, f: this.floorOf(h.y), stay: 1.6 }; this.go('check'); }
    } else { this.lost += dt; if (this.st !== 'chase') this.sus = Math.max(Math.min(0.3, this.nb.wary * 0.06), this.sus - dt * 0.11); }
    STATES[this.st].call(this, w, dt, h);
    for (const m of this.mess) if (!m.seen && m.f === this.floor && Math.abs(m.x - this.x) < 60 && this.calm && !this.asleep) {
      m.seen = true; this.why = 'mess'; this.sus = Math.max(this.sus, 0.55); w.mark(this, '!'); w.sfx('spot', this.x, 0.8, 0.7);
      this.speak(m.text, 3); this.goal = { x: 1040, f: 0, stay: 5 }; this.go('check'); }
    if (h && !h.gone && !h.hidden && this.st === 'chase' && near < 24 && Math.abs(h.y - this.y) < 46 && !(h.inv > 0.6
      && h.dashT > 0)) this.grab(w);
    music.heat = this.st === 'chase' ? 1 : Math.max(0, music.heat - dt);
  }
  chase(w) {
    if (this.st === 'chase') return;
    this.go('chase');
    this.asleep = false;
    w.sfx('spot', this.x);
    w.mark(this, '!');
    w.shake(0.2);
    this.speak(pick(['А НУ СТОЯТЬ!', 'Вор! Нет… хуже! Любопытный!', 'Уходи! Не смотри туда!']));
  }

  // ---- states --------------------------------------------------------------------------------------
  searching(w, dt) {
    if (this.climb || !this.arrived) { this.arrived = this.walk(dt, this.last.x, this.last.f, 118 * this.ease); this.t = 0; return; }
    this.dir = Math.floor(this.t * 1.3) % 2 ? 1 : -1;
    // Closets near the place where the hero vanished: the more often one was used, the likelier he opens it.
    if (!this.peeked && this.t > 1.2) {
      this.peeked = true;
      const c = this.map.closets.filter(q => q.f === this.floor && Math.abs(q.x - this.x) < 190).sort((a,
        b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
      if (c && chance(0.12 + 0.24 * (this.usedClosets[c.x] || 0) + (this.sawHide === c.x ? 1 : 0))) this.peek = c;
    }
    if (this.peek) {
      this.t = 1.3;
      if (this.walk(dt, this.peek.x, this.peek.f, 100)) {
        const c = this.peek;
        this.peek = null;
        this.speak('Та-ак. А тут у нас…');
        w.sfx('creak', this.x);
        if (w.me.hidden && Math.abs(w.me.x - c.x) < 20) { this.why = 'closet'; this.grab(w); return; }
        this.t = 3;
      }
      return;
    }
    if (this.t > 5) { this.speak(pick(['Померещилось. В моём-то возрасте.', 'Ушёл. И хорошо. Для всех.'])); this.sawHide = null;
      this.nb.wary = Math.min(5, this.nb.wary + 1); this.next(); }
  }
  next() { this.turn = (this.turn + 1) % TASKS.length; this.task = TASKS[this.turn]; this.asleep = false; this.go('walk'); }
  grab(w) {
    if (this.caught) return;
    this.caught = true;
    w.host.caught(this, WHY[this.why] || WHY.see);
  }
  /** Shots do not hurt him, they only slow him down and make him angry. */
  strike(dmg, o) {
    const w = this.world;
    this.slowT = o.ice ? 4 : 2.2;
    this.flash = 1;
    w.sfx('hit', this.x, 0.8);
    if (!(this.hitSay > w.t)) { this.hitSay = w.t + 1.5; w.pop(this.x, this.y - 96, pick(['Холодно? Мне-то?', 'Спасибо, освежил',
      'Не поможет']), '#bfe9f7', 1.1); }
    if (this.st !== 'chase') { this.why = 'snow'; this.sus = 1; this.last = { x: w.me.x, f: this.floorOf(w.me.y) }; this.chase(w); }
  }
  draw(cx, w, st, fr) {
    if (this.away) return;
    w.shadow(this.x, this.y, 18);
    const run = this.st === 'chase', moving = Math.abs(this.stride - (this.oldStride || 0)) > 0.2;
    this.oldStride = this.stride;
    // The cone of sight on the floor in front of him.
    if (!this.climb && !this.asleep) {
      const r = 260 * this.ease, c = run ? '#ff6b6b' : this.sus > 0.3 ? '#ffd95e' : '#a9c8ff', y = this.y - 62;
      const g = fr.createLinearGradient(this.x, 0, this.x + this.dir * r, 0);
      g.addColorStop(0, `${c}3c`);
      g.addColorStop(1, `${c}00`);
      fr.fillStyle = g;
      fr.beginPath(); fr.moveTo(this.x + this.dir * 8, y); fr.lineTo(this.x + this.dir * r, this.y - 92); fr.lineTo(this.x + this.dir * r,
        this.y - 2); fr.closePath(); fr.fill();
    }
    const rests = this.asleep || (this.st === 'task' && this.task.sit), walks = `run_${Math.floor(this.stride / 20) % 4 + 1}`;
    const still = rests ? 'crouch' : this.age % 3 < 0.14 ? 'idle_2' : 'idle', climbs = Math.floor(this.stride / 16) % 2 ? 'run_2' : 'run_4';
    const frame = this.climb ? climbs : moving ? walks : still;
    st.char({ sheet: this.sheet, frame, x: this.x, y: this.y, flip: this.dir < 0, sy: 1.04 + Math.sin(this.age * 2) * 0.012, sx: 1.04,
      flash: this.flash * 0.7, z: 1,
      extra: this.st !== 'chase' && this.task.ice && this.calm ? (m, S) => { m.fillStyle = C.line; m.fillRect(-17 * S, -31 * S, 34 * S,
        22 * S); m.fillStyle = '#9fdcf0'; m.fillRect(-15 * S, -29 * S, 30 * S, 18 * S); m.fillStyle = C.white; m.fillRect(-15 * S,
        -29 * S, 30 * S, 3 * S); } : null });
    // The eye above the head shows how close he is to noticing the hero.
    const x = Math.round(this.x), y = Math.round(this.y - 98), k = clamp(this.sus, 0, 1);
    if (k > 0.04 || run) { fr.fillStyle = C.line; fr.fillRect(x - 15, y - 7, 30, 13); fr.fillStyle = '#3a4570'; fr.fillRect(x - 13, y - 5,
      26, 9); fr.fillStyle = run ? C.red : k > 0.5 ? '#ffb347' : C.lemon; fr.fillRect(x - 13, y - 5, Math.round(26 * (run ? 1 : k)), 9);
      fr.fillStyle = C.line; fr.fillRect(x - 3, y - 4, 7, 7); fr.fillStyle = C.white; fr.fillRect(x - 1, y - 3, 2, 2); }
    if (this.asleep) for (let i = 0; i < 3; i++) { const u = (this.age * 0.5 + i / 3) % 1; fr.globalAlpha = 1 - u; fr.fillStyle = C.white;
      const a = x + 14 + u * 18, b = y + 10 - u * 26; fr.fillRect(a, b, 6, 1); fr.fillRect(a + 2, b + 2, 2, 2); fr.fillRect(a, b + 5, 6,
      1); fr.globalAlpha = 1; }
    if (this.sayT > 0) st.over(m => bubble(m, this.said, st.sx(this.x), st.sy(this.y - 104), { alpha: Math.min(1, this.sayT * 3) }));
  }
}
/** States live in a table because `walk` is both a verb (go somewhere) and a state (go to the next errand). */
const STATES = {
  walk(w, dt) { if (this.walk(dt, this.task.x, this.task.f, 74)) { this.go('task'); this.dir = this.task.dir;
    this.asleep = !!this.task.sleep; this.speak(pick(this.task.say), 3.4); } },
  task(w, dt) { void dt; this.asleep = !!this.task.sleep; if (this.t > this.task.t) this.next(); },
  check(w, dt) {
    if (!this.arrived) { this.arrived = this.walk(dt, this.goal.x, this.goal.f, 104 * this.ease); if (!this.arrived) { this.t = 0; return;
      } }
    this.dir = Math.floor(this.t * 1.1) % 2 ? 1 : -1;
    if (this.t > this.goal.stay) { this.speak(pick(['Мыши. Наверное, мыши.', 'Никого. А жаль. Иногда жаль.'])); this.next(); }
  },
  chase(w, dt, h) {
    if (h.hidden) { if (this.lost < 0.35) this.sawHide = h.x; } else if (this.lost < 1.4) this.last = { x: h.x, f: this.floorOf(h.y) };
    this.walk(dt, this.last.x, this.last.f, Math.min(206, 162 + this.nb.wary * 5 + this.t * 5) * this.ease);
    if (this.lost > 2.4) { this.arrived = false; this.peeked = false; this.peek = null; this.sus = 0.6;
      this.speak('Где ты?.. Я же слышал.'); this.go('search'); }
  },
  search: Neighbor.prototype.searching,
};

/** A trap on the floor where the hero was caught before. */
export function trapAt(w, t, map) {
  const y = map.floors[t.f], h = w.me;
  if (t.shut || !h || h.hidden || Math.abs(h.x - t.x) > 13 || Math.abs(h.y - y) > 4 || h.dashT > 0) return;
  t.shut = true;
  h.lock = 1.2;
  h.vx = 0;
  w.sfx('lock', t.x, 0.6);
  w.shake(0.3);
  w.pop(t.x, y - 80, 'Капкан!', '#ff9a9a', 1.3);
  h.hp = Math.max(1, h.hp - 8);
  w.noise(t.x, y, 620, h, false, 'trap');
}
export const drawTraps = (cx, list, map) => { for (const t of list) { const im = item('trap', t.shut || false); cx.drawImage(im,
  Math.round(t.x) - 17, map.floors[t.f] - 15); } };
