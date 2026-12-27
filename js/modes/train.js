import { app, goto } from '../core/app.js';
import { save, commit } from '../core/save.js';
import { view } from '../core/view.js';
import { input, hintKey } from '../core/input.js';
import { clamp, damp, rnd, pick, TAU, plural } from '../core/util.js';
import { play, music } from '../core/music.js';
import { sfx } from '../core/audio.js';
import { write, wrap, bubble, textScale } from '../core/text.js';
import { C } from '../art/palette.js';
import { sprite } from '../art/paint.js';
import { propArt } from '../art/props.js';
import '../art/props_wild.js';
import { wallArt } from '../art/rooms.js';
import { sheet } from '../art/sheets.js';
import { item } from '../art/gear.js';
import { person, sleeve, reach, barbell, Slate } from '../art/closeup.js';
import { HEROES } from '../data/heroes.js';
import { Press, Run, RUN_TIME, SETS, finish, maxPress, maxRun, plates, setsLeft } from '../game/gym.js';
import { earn } from '../game/progress.js';
import { ui, el, btn, fill, pic } from '../ui/dom.js';
import { hud } from '../ui/hud.js';

const COACH = {
  hello: ['Ну что, будем жать или стоять?', 'Вес сам себя не поднимет. Я проверял.'],
  go: ['Ну что, побежали?', 'Лента никого не ждёт. Она вообще не умеет ждать.'],
  spot: ['Держу. Жми спокойно.', 'Я тут. Не бойся, дави.'], alone: ['Без страховки? Смело.', 'Сам так сам. Я отвернулся.'],
  rep: ['Раз!', 'Два!', 'Три!', 'Четыре!', 'Пять! Дыши!', 'Шесть!', 'Семь! Локти!', 'Восемь!', 'Девять!', 'Десять! Зверь!', 'Ещё одну!',
    'И ещё!', 'Не верю!', 'Последняя!',
    'Всё, хватит, гриф горячий!'],
  hard: ['Дави-дави-дави!', 'Ещё чуть-чуть!', 'Не бросай!', 'Мёртвая точка, проходи!'], help: ['Беру, беру! Вместе!', 'Поймал. Живём.'],
  crush: ['Живой? Вот поэтому и просят подстраховать.', 'Так… снимаем. Аккуратно.'], heavy: ['Это не вес, это недвижимость.',
    'Он даже не заметил, что ты старался.'],
  rack: ['Чисто. Уважаю.', 'Поставил. Молодец.'], run: ['Колени выше!', 'Дыши носом!', 'Не смотри на цифры!', 'Руками работай!'],
  trip: ['Ноги перепутал!', 'Левая, правая, это не сложно!'], fly: ['Выход найден. Через стену.', 'Дорожка сильнее. Пока что.',
    'Красиво пошёл!'], done: ['Финиш! Попей воды.', 'Добежал! Никуда, но быстро.'], early: ['Уже всё? Лента только разогрелась.',
      'Сошёл сам. Тоже техника.'],
};
const WORDS = [[0.35, 'Разминка: сила от такого не растёт', 'dim'], [0.6, 'Легко. Можно много повторов', 'mint'], [0.86,
  'Рабочий вес, то что надо', 'mint'], [1.001, 'Тяжело. Страховка пригодится', 'lemon'],
  [1.2, 'Больше, чем ты можешь', 'rose'], [99, 'Не сдвинешь, хоть сломай кнопку', 'rose']];
const PACE = [[0.35, 'Прогулка: скорость от такого не растёт', 'dim'], [0.7, 'Лёгкий бег', 'mint'], [0.95,
  'Рабочая скорость, то что надо', 'mint'], [1.05, 'На самом пределе', 'lemon'],
  [99, 'Быстрее, чем ты умеешь. Вылетишь', 'rose']];
const word = (list, k) => list.find(w => k < w[0]);

const deck = () => sprite('gym:deck', 128, 74, q => {
  q.poly([2, 60, 108, 60, 112, 66, 112, 72, 2, 72], '#3a3a52').r(4, 58, 102, 5, '#1c2138').r(2, 66, 110, 2, '#565a80').r(8, 72, 10, 2,
    C.line).r(96, 72, 10, 2, C.line);
  q.l(108, 62, 116, 16, C.steel, 5).l(104, 34, 86, 30, C.steel, 4).rr(98, 4, 28, 20, '#2b3357', 2).r(101, 7, 22, 12, '#0f1830').out();
});
const bench = () => sprite('gym:bench', 92, 34, q => {
  q.r(12, 10, 5, 22, C.slate).r(70, 10, 5, 22, C.slate).r(6, 30, 18, 3, C.steel).r(62, 30, 18, 3, C.steel).r(12, 18, 62, 3, C.slate);
  q.rr(2, 0, 86, 10, '#7d2a44', 2).r(3, 1, 84, 2, '#b34a62').r(3, 8, 84, 2, '#5a1c30').out();
});
const post = () => sprite('gym:post', 16, 74, q => { q.r(5, 4, 5, 68, C.slate).r(5, 4, 1, 68, C.steel).r(1, 70, 14, 3, C.steel).r(8, 12,
  7, 3, C.mist).r(13, 8, 3, 6, C.mist).out(); });

const put = (m, k, im, x, y) => { m.imageSmoothingEnabled = false; m.drawImage(im, Math.round(x * k), Math.round(y * k), im.width * k,
  im.height * k); };
/** The gym seen from close up: the bench where a finger lifts the bar, and the belt where two of them run. */
class Train {
  async enter({ kind = 'bench', back = 'title' } = {}) {
    const g = save.gym;
    this.sheet = sheet(HEROES[save.hero].png && save.ny ? `${save.hero}_ny` : save.hero);
    this.coach = sheet('purga');
    await Promise.all([this.sheet.load(), this.coach.load()]);
    Object.assign(this, { kind, from: back, st: 'setup', t: 0, spot: g.spot ?? false, mid: 0, coachX: 0, words: '', wordsT: 0, drops: [],
      stars: 0, shake: 0, phase: 0, game: null, body: null, wall: -60, deaf: 0,
      kg: clamp(g.kg || Math.floor(maxPress() * 0.55 / 5) * 5, 20, 200), kmh: clamp(g.kmh || Math.floor(maxRun() * 0.7), 3, 30) });
    this.hat = HEROES[save.hero].png && save.ny ? '' : save.hat;
    this.colors = sleeve(this.sheet);
    this.arms = new Slate(90, 90);
    this.onKey = e => this.key(e);
    addEventListener('keydown', this.onKey);
    hud.hide();
    play('gym');
    this.setup();
    this.say(pick(this.bench ? COACH.hello : COACH.go));
  }
  leave() { removeEventListener('keydown', this.onKey); music.heat = 0; if (this.ui) { ui.hide(this.ui); this.ui = null; } }
  exit() { commit(); goto(this.from === 'story' ? 'story' : 'title', { resume: true }); }
  say(text, t = 2.6) { this.words = text; this.wordsT = t; }
  get bench() { return this.kind === 'bench'; }

  // ---- windows ------------------------------------------------------------------------------------
  show(node, o = {}) { if (this.ui) ui.hide(this.ui); this.ui = ui.show(node, { id: 'train', pause: false, ...o }); return this.ui; }
  /** A window after a set: a finger that is still tapping must not press its buttons, so for a moment it is deaf. */
  panel(node, deaf) { this.deaf = deaf; const s = this.show(node, { focus: false, back: () => this.exit() });
    s.keys = () => this.deaf > 0; node.classList.add('deaf'); }
  setup() {
    this.st = 'setup';
    this.game = this.body = null;
    const big = el('b.big'), note = el('p.note'), info = el('p.dim'), spotter = btn('', () => { this.spot = !this.spot;
      save.gym.spot = this.spot; this.say(pick(this.spot ? COACH.spot : COACH.alone)); draw(); }, 'quiet');
    const add = d => btn(`${d > 0 ? '+' : '−'}${Math.abs(d)}`, () => { if (this.bench) this.kg = clamp(this.kg + d, 20, 200);
      else this.kmh = clamp(this.kmh + d, 3, 30); sfx(d > 0 ? 'lock' : 'click'); draw(); }, 'quiet');
    const draw = () => {
      const max = this.bench ? maxPress() : maxRun(), now = this.bench ? this.kg : this.kmh, w = word(this.bench ? WORDS : PACE,
        now / max), left = setsLeft(), g = save.gym;
      big.textContent = `${now} ${this.bench ? 'кг' : 'км/ч'}`;
      note.className = `note ${w[2]}`;
      note.textContent = w[1];
      fill(info, `Твой максимум сейчас: ${max} ${this.bench ? 'кг' : 'км/ч'}. Рекорд: ${(this.bench ? g.best : g.run) || 0}. `,
        left ? `${this.bench ? 'Сила' : 'Скорость'} вырастет ещё за ${left} ` +
        `${plural(left, 'подход', 'подхода', 'подходов')} сегодня.` : 'На сегодня мышцы выросли, дальше только за рекорд.');
      spotter.textContent = this.spot ? 'Страховка: тренер рядом' : 'Попросить тренера страховать';
      spotter.classList.toggle('on', this.spot);
    };
    const step = this.bench ? [-20, -5, 5, 20] : [-3, -1, 1, 3];
    const go = btn(this.bench ? 'Лечь под штангу' : 'Встать на дорожку', () => this.start(), 'go', { 'data-first': '' });
    draw();
    this.panel(el('div.screen.clear.train', el('div.panel.snowy.col.trainbox.choose', el('h2', this.bench ? 'Жим лёжа' : 'Беговая дорожка'),
      el('div.kg', add(step[0]), add(step[1]), big, add(step[2]), add(step[3])), note, info,
      el('p', this.how()), this.bench ? spotter : null, go, btn('Назад в зал', () => this.exit(), 'quiet'))), 0.3);
  }
  /** One line about the rules for the device in the player's hands. */
  how() {
    const d = input.device;
    if (this.bench) return d === 'touch' ? 'Штанга опустится сама. Вверх: быстро-быстро жми на экран, можно двумя пальцами.' : `Штанга ` +
      `опустится сама. Вверх: очень быстро жми ${d === 'pad' ? 'A' : 'пробел'}. Перестал ` +
      'жать наверху, подход закончен.';
    return d === 'touch' ? 'Беги, нажимая по очереди левую и правую половину экрана.' : d === 'pad' ? 'Беги, нажимая по очереди LB и ' +
      'RB. Крестовина меняет скорость.' : 'Беги, нажимая по очереди D и L. W и S меняют скорость.';
  }
  start() {
    const touch = view.touch, stop = btn(this.bench ? 'На стойки' : 'Стоп', e => { e.stopPropagation(); this.stop(); }, 'quiet stop');
    this.st = 'play';
    this.t = 0;
    this.shown = 0;
    if (this.bench) { save.gym.kg = this.kg; this.game = new Press(this.kg, maxPress(), this.spot); this.st = 'unrack'; sfx('lock');
      this.say(pick(this.spot ? COACH.spot : COACH.alone), 1.6); } else {
      save.gym.kmh = this.kmh; this.game = new Run(this.kmh, maxRun()); sfx('beep'); }
    const pads = !touch ? [] : this.bench ? [el('div.tap.wide', 'ЖМИ!')] : [el('div.tap.lft', 'ЛЕВАЯ'), el('div.tap.rgt', 'ПРАВАЯ')];
    const faster = !this.bench && touch ? el('div.speed', btn('−', e => { e.stopPropagation(); this.game.change(-1); }, 'quiet'), btn('+',
      e => { e.stopPropagation(); this.game.change(1); }, 'quiet')) : null;
    const node = el('div.screen.clear.trainplay', ...pads, faster, stop);
    node.addEventListener('pointerdown', e => {
      if (e.target.closest('.btn')) return;
      e.preventDefault();
      const right = e.clientX > innerWidth / 2;
      if (touch) { const p = pads[this.bench ? 0 : right ? 1 : 0]; p.classList.add('on'); setTimeout(() => p.classList.remove('on'), 90); }
      if (this.bench) this.tap(); else this.foot(right ? 'r' : 'l');
    });
    this.show(node, { focus: false, back: () => this.stop() }).keys = () => { if (input.pressed('pause')) this.stop(); return true; };
  }
  stop() {
    if (!this.game || this.game.over || this.st === 'fall') return;
    if (this.st === 'unrack' || this.game.st === 'count') { this.setup(); return; } // nothing has begun yet
    if (this.bench && this.game.st !== 'top') { this.say('Дожми, потом поставишь!', 1.4); return; }
    if (this.bench) this.game.rack(); else { this.game.st = 'done'; this.game.over = true; }
  }

  // ---- fingers --------------------------------------------------------------------------------------
  key(e) {
    if (e.repeat || !this.game || this.bench || this.st !== 'play') return;
    if (e.code === 'KeyD' || e.code === 'ArrowLeft') this.foot('l');
    if (e.code === 'KeyL' || e.code === 'ArrowRight') this.foot('r');
  }
  tap() {
    const g = this.game;
    if (!g || g.over || this.st !== 'play') return;
    g.tap();
    if (g.st === 'push') { this.shake = Math.min(1, this.shake + 0.25); sfx('tick', { vol: 0.5, rate: 0.7 + g.e * 0.7 }); }
  }
  foot(side) {
    const r = this.game?.step(side);
    if (r === 'step') { this.phase += 1; sfx('stepWood', { vol: 0.9, rate: 0.9 + this.game.belt / 40 }); }
    if (r === 'trip') { sfx('no', { vol: 0.6 }); if (this.wordsT <= 0) this.say(pick(COACH.trip), 1.3); }
  }

  // ---- time -----------------------------------------------------------------------------------------
  update(dt) {
    this.t += dt;
    this.wordsT -= dt;
    if (this.deaf > 0 && (this.deaf -= dt) <= 0) { this.ui?.node.classList.remove('deaf');
      if (input.device !== 'touch') this.ui?.node.querySelector('[data-first]')?.focus({ preventScroll: true }); }
    this.shake = Math.max(0, this.shake - dt * 3);
    this.stars = Math.max(0, this.stars - dt);
    const g = this.game, away = this.st !== 'setup' && this.st !== 'result';
    // On a low screen the window takes more of the width, so the bench moves further to the left.
    const side = view.portrait ? 0.5 : view.touch ? 0.32 : 0.36;
    this.mid = damp(this.mid || side, away ? 0.5 : side, 5, dt);
    this.coachX = damp(this.coachX, this.bench ? (this.spot ? 1 : 0) : away ? 1 : 0, 5, dt);
    for (const d of this.drops) { d.t -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 220 * dt; }
    this.drops = this.drops.filter(d => d.t > 0);
    if (!g || !away) return;
    if (this.bench) this.benchTime(g, dt); else this.beltTime(g, dt);
  }
  benchTime(g, dt) {
    if (this.st === 'unrack') { if (this.t > 0.9) { this.st = 'play'; g.idle = 0; } return; }
    if (this.st === 'under') { if (this.t > 2.6) this.done(); return; }
    if (input.pressed('jump') || input.pressed('fire')) this.tap();
    const ev = g.update(dt);
    music.heat = g.st === 'push' ? clamp(g.e / Math.max(1, g.need), 0, 1) : 0;
    if (g.st === 'push' && Math.random() < dt * 9 * g.need) this.sweat();
    if (g.st === 'push' && g.t > 1.6 && this.wordsT <= 0) this.say(g.need > 1.35 ? COACH.heavy[0] : pick(COACH.hard), 1.4);
    if (ev === 'rep' || (ev === 'rack' && g.reps === 15 && this.shown < 15)) { this.shown = g.reps; sfx('ok', {
      rate: 0.9 + g.reps * 0.03 }); this.say(COACH.rep[g.reps - 1], 1); }
    if (ev === 'help') { sfx('no'); this.say(pick(COACH.help), 2); }
    if (ev === 'crush') { sfx('drop'); sfx('hurt'); this.shake = 1; this.stars = 2.6; this.st = 'under'; this.t = 0;
      this.say(pick(COACH.crush), 2.6); return; }
    if (ev === 'rack') { sfx('lock'); if (g.reps && !g.helped) this.say(pick(COACH.rack), 1.4); }
    if (g.over) this.done();
  }
  beltTime(g, dt) {
    if (this.st === 'fall') { this.fall(dt); return; }
    if (input.pressed('item') || input.pressed('board')) this.foot('l');
    if (input.pressed('dash') && input.device === 'pad' || input.pressed('fire') && input.device === 'pad') this.foot('r');
    if (input.pressed('up')) { g.change(1); sfx('hover'); }
    if (input.pressed('down')) { g.change(-1); sfx('hover'); }
    const was = Math.ceil(g.t), st = g.st;
    g.update(dt);
    if (st === 'count' && (Math.ceil(g.t) !== was || g.st === 'run')) sfx(g.st === 'run' ? 'ready' : 'beep');
    music.heat = clamp(g.belt / g.max, 0, 1);
    if (g.st === 'run' && g.belt > g.max * 0.6 && Math.random() < dt * 7) this.sweat();
    if (g.st === 'run' && g.t > 4 && this.wordsT <= -2) this.say(pick(COACH.run), 1.5);
    if (g.thrown) { this.st = 'fall'; this.t = 0; this.body = { x: 0, y: 0, vx: -90 - g.belt * 5, vy: -130 - g.belt * 3, rot: 0,
      spin: -8 - g.belt * 0.3, down: false }; sfx('dash'); sfx('hurt'); this.say(pick(COACH.fly), 3); return; }
    if (g.over) { sfx('quest'); this.say(pick(g.t < RUN_TIME - 0.1 ? COACH.early : COACH.done), 2.4); this.done(); }
  }
  /** Off the belt, head over heels, into the mats and flat on the floor. */
  fall(dt) {
    const b = this.body, ground = 36;
    if (!b.down) {
      b.vy += 520 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
      if (b.x < this.wall && b.vx < 0) { b.x = this.wall; b.vx *= -0.2; b.spin *= -0.4; this.shake = 1; sfx('drop'); }
      if (b.y > ground) {
        b.y = ground;
        sfx('land');
        if (b.vy > 110) { b.vy *= -0.34; b.vx *= 0.6; b.spin *= 0.5; } else { b.down = true;
          b.end = Math.round((b.rot + Math.PI / 2) / TAU) * TAU - Math.PI / 2; }
      }
    } else b.rot = damp(b.rot, b.end, 12, dt);
    if (this.t > 2.9) this.done();
  }
  sweat() { this.drops.push({ x: rnd(-6, 6), y: rnd(-4, 2), vx: rnd(-30, 30), vy: rnd(-70, -20), t: 0.7 }); }

  // ---- the result -----------------------------------------------------------------------------------
  done() {
    const g = this.game, bench = this.bench, record = bench ? (g.reps > 0 ? g.weight : 0) : g.thrown
      || g.t < RUN_TIME - 0.1 ? 0 : Math.floor(g.dist / g.t * 3.6 + 0.5), counted = setsLeft() > 0, r = finish(this.kind, g.score, record);
    this.st = 'result';
    music.heat = 0;
    if (r.fresh) { earn(10, 'рекорд в зале'); sfx('secret'); } else sfx(r.d > 0 ? 'quest' : 'no');
    const unit = bench ? 'кг' : 'км/ч', name = bench ? 'Сила' : 'Скорость';
    const lift = g.crushed ? 'Придавило' : g.reps ? `${g.reps} × ${g.weight} кг` : 'Не пошло';
    const title = bench ? lift : g.thrown ? 'Вылет с дорожки' : g.t < RUN_TIME - 0.1 ? 'Сошёл сам' : 'Добежал!';
    const story = bench ? (g.crushed ? 'Штанга осталась на груди. Со страховкой такого не будет.' : g.helped ? 'Последний повтор ' +
      'вытянул тренер, он не считается.' : g.reps ? 'Штанга на стойках, всё чисто.' : 'Ни одного повтора.')
      : `${Math.round(g.dist)} м за ${Math.round(g.t)} с${g.thrown ? '. Ноги не успели за лентой.' : '.'}`;
    const grow = r.d > 0 ? el('p.mint',
      `${name} +${r.d.toFixed(2)}. Максимум: ${r.was === r.now ? r.now : `${r.was} → ${r.now}`} ${unit}`) : el('p.dim',
      !counted ? 'Сегодня мышцы уже выросли, приходи завтра. Рекорды считаются всегда.' : g.score > 0
      ? 'Выше некуда: это потолок.' : `Прироста нет: ${bench ? 'нужен вес посерьёзнее и хотя бы один повтор' : 'беги быстрее и дольше'}.`);
    this.panel(el('div.screen.clear.train', el('div.panel.snowy.col.trainbox', el('h2', title), el('p', story), grow,
      r.fresh ? el('p.lemon', pic(item('dumbbell')), ` Новый рекорд: ${record} ${unit}!`) : null,
      el('p.dim', `Подходов с приростом сегодня: ${setsLeft()} из ${SETS}`), btn('Ещё подход', () => this.setup(), 'go', {
        'data-first': '' }), btn('Назад в зал', () => this.exit(), 'quiet'))), 1.1);
  }

  // ---- pictures -------------------------------------------------------------------------------------
  draw(st, time) {
    const z = clamp(Math.floor(Math.min(view.vw / 145, view.vh / 130)), 1, 2), k = z * view.S, w = view.W / k, h = view.H / k,
      floor = Math.round(h * (view.portrait ? 0.76 : 0.8)), x0 = Math.round(this.mid * w);
    st.begin(this.shake > 0.05 ? Math.sin(time * 70) * this.shake * 1.6 : 0, 0, '#c3b9e6');
    const b = st.back.cx;
    b.save();
    b.scale(z, z);
    this.room(b, Math.ceil(w) + 2, floor, h, x0);
    b.restore();
    for (const lx of [x0 - 70, x0 + 40, x0 + 130]) st.light(lx * z, 6 * z, 150 * z, '#ffe6d0', 0.55);
    st.light(x0 * z, (floor - 40) * z, 120 * z, '#fff2e0', 0.5);
    if (!view.portrait && !view.touch) st.glow((x0 - 90) * z, 42 * z, 80 * z, '#ff7ad9', 0.3);
    st.over(m => {
      m.setTransform(1, 0, 0, 1, 0, 0);
      const px = textScale();
      if (!view.portrait && !view.touch) write(m, this.bench ? 'ЖМИ' : 'БЕГИ', (x0 - 90) * k, 46 * k, { color: '#ff9ae4', k: 2,
        edge: '#5a1c44' });
      if (this.bench) this.benchArt(m, k, x0, floor, time); else this.beltArt(m, k, x0, floor, time);
      if (this.st === 'play' || this.st === 'unrack') this.gauges(m, k, px, time);
    });
    st.end();
    view.cv.classList.remove('aim');
  }
  room(b, w, floor, h, x0) {
    b.drawImage(wallArt('gym', 640, 200), Math.round(x0 - 320), floor - 200);
    b.fillStyle = '#2a2033';
    if (x0 - 320 > 0) b.fillRect(0, 0, x0 - 320, floor);
    b.fillRect(0, 0, w, Math.max(0, floor - 200));
    b.drawImage(propArt('mirror', {}), x0 + 86, floor - 128);
    b.drawImage(propArt('weights', {}), x0 + 78, floor - 58);
    if (this.bench) b.drawImage(propArt('treadmill', {}), x0 - 190, floor - 90); else b.drawImage(propArt('barbell', {}), x0 + 190,
      floor - 84);
    b.fillStyle = '#241c33';
    b.fillRect(0, floor, w, h - floor + 4);
    b.fillStyle = '#3a2f50';
    b.fillRect(0, floor, w, 2);
    for (let x = ((x0 % 26) + 26) % 26 - 26; x < w; x += 26) { b.fillStyle = '#2e2440'; b.fillRect(x, floor + 6, 14, 2);
      b.fillRect(x + 12, floor + 18, 16, 2); }
  }
  /** Lies on the bench; real arms push the bar. */
  benchArt(m, k, x0, floor, time) {
    const g = this.game, ox = x0 - 42, axis = floor - 42, lying = this.st !== 'setup' && this.st !== 'result',
      under = this.st === 'under', help = !!g && (g.st === 'help' || under);
    const list = plates(this.kg), racked = [ox + 36, axis - 30], up = [ox + 49, axis - 36], low = [ox + 50, axis - 13], mix = (a, b,
      t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      ease = t => t * t * (3 - 2 * t);
    let bar = racked;
    if (lying && g) {
      bar = this.st === 'unrack' ? mix(racked, up, ease(clamp(this.t / 0.8, 0, 1))) : g.st === 'rack' ? mix(up, racked,
        ease(clamp(g.t / 0.7, 0, 1))) : mix(low, up, g.h);
      // The heavier the bar the more it shakes on the way up.
      bar = [bar[0] + (g.st === 'push' ? Math.sin(time * 46) * 0.5 * clamp(g.need, 0.4, 1.2) : 0), bar[1] + (under ? 4 : 0)];
    }
    const cx = help ? bar[0] - 22 : ox - 48 + this.coachX * 40;
    const coach = () => person(m, this.coach, help ? 'point' : this.wordsT > 0
      && Math.floor(time * 8) % 2 ? 'talk' : time % 3.4 < 0.14 ? 'idle_2' : 'idle', { x: cx, y: floor + 1, k });
    put(m, k, post(), ox + 26, floor - 74);
    coach();
    put(m, k, bench(), ox + 2, floor - 33);
    if (lying) person(m, this.sheet, under ? 'idle' : 'jump', { x: ox + 82, y: axis + (under ? 2 : 0), k, rot: -Math.PI / 2,
      hat: this.hat, sx: (under ? 0.84 : 1) + Math.sin(time * 3) * 0.01, noArm: !under });
    else person(m, this.sheet, time % 5 < 0.12 ? 'idle_2' : 'idle', { x: ox + 104, y: floor + 1, k, flip: true, hat: this.hat,
      sy: 1 + Math.sin(time * 2.6) * 0.012 });
    const q = this.arms.clear(), X = ox + 5, Y = axis - 68;
    if (lying && !under) reach(q, ox + 45 - X, axis - 8 - Y, bar[0] - 1 - X, bar[1] + 1 - Y, 15, this.colors);
    barbell(q, Math.round(bar[0] - X), Math.round(bar[1] - Y), list);
    this.arms.draw(m, X, Y, k);
    if (!view.portrait || this.st !== 'setup') write(m, `${this.kg} кг`, bar[0] * k, (bar[1] - 20 - list.length) * k, { color: C.lemon });
    this.wet(m, k, ox + 14, axis - 16);
    if (this.stars > 0) this.dizzy(m, k, ox + 14, axis - 22, time);
    this.speak(m, k, cx + (help ? 0 : 4), floor - 74);
  }
  beltArt(m, k, x0, floor, time) {
    const g = this.game, ox = x0 - 62, top = floor - 14, on = g && this.st !== 'setup' && this.st !== 'result', mats = Math.max(3, ox - 88);
    // How far the hero can fly before the mats on the wall.
    this.wall = Math.min(-10, mats + 28 - ox - 12);
    for (let i = 0; i < 3; i++) { m.fillStyle = C.line; m.fillRect(Math.round(mats * k), Math.round((floor - 66 + i * 22) * k), 12 * k,
      22 * k); m.fillStyle = i % 2 ? '#3f6fd8' : C.red;
      m.fillRect(Math.round((mats + 1) * k), Math.round((floor - 65 + i * 22) * k), 10 * k, 20 * k); }
    const cx = ox - 18 + this.coachX * 170;
    person(m, this.coach, this.wordsT > 0 && Math.floor(time * 8) % 2 ? 'talk' : time % 3.4 < 0.14 ? 'idle_2' : 'idle', { x: cx,
      y: floor + 1, k, flip: this.coachX > 0.5 });
    put(m, k, deck(), ox, floor - 74);
    const belt = g ? g.dist * 26 : 0;
    m.fillStyle = '#565a80';
    for (let i = 0; i < 9; i++) { const x = 5 + ((i * 11 - belt) % 99 + 99) % 99; m.fillRect(Math.round((ox + x) * k),
      Math.round((floor - 15) * k), 3 * k, 2 * k); }
    write(m, `${g ? Math.round(g.belt) : this.kmh}`, (ox + 112) * k, (floor - 57) * k, { color: C.mint, k: 1.4, edge: null });
    const x = ox + 12 + (on ? g.pos : 0.55) * 78, still = { hat: this.hat, sy: 1 + Math.sin(time * 2.6) * 0.012 };
    if (this.body && (this.st === 'fall' || this.st === 'result')) {
      const b = this.body;
      person(m, this.sheet, b.down ? 'idle' : 'jump', { x: ox + 12 + b.x, y: top + b.y, k, rot: b.rot, pivot: 34, hat: this.hat });
      if (b.down) this.dizzy(m, k, ox - 16 + b.x, top + b.y - 52, time);
    } else if (on && g.st === 'run') {
      const n = this.phase + Math.min(1, g.since * Math.max(2, g.pace)) * 0.5;
      person(m, this.sheet, g.trip > 0 ? 'crouch' : g.belt < 0.5 ? 'idle' : `run_${Math.floor(n * 2) % 4 + 1}`, { x,
        y: top - (g.trip > 0 ? 0 : Math.abs(Math.sin(n * Math.PI)) * 2), k,
        rot: g.trip > 0 ? -0.22 : clamp((0.5 - g.pos) * 0.2, -0.05, 0.14), hat: this.hat });
      this.wet(m, k, x - 12, top - 56);
    } else person(m, this.sheet, time % 5 < 0.12 ? 'idle_2' : 'idle', { x, y: top, k, ...still });
    this.speak(m, k, cx, floor - 74);
  }
  wet(m, k, x, y) { m.fillStyle = '#bfe9ff'; for (const d of this.drops) m.fillRect(Math.round((x + d.x) * k), Math.round((y + d.y) * k),
    k, 2 * k); }
  speak(m, k, x, y) { if (this.wordsT > 0) bubble(m, this.words, clamp(x * k, view.W * 0.12, view.W * 0.88), y * k, { alpha: Math.min(1,
    this.wordsT * 4) }); }
  dizzy(m, k, x, y, t) { for (let i = 0; i < 4; i++) { const a = t * 5 + i / 4 * TAU; m.fillStyle = C.lemon;
    m.fillRect(Math.round((x + Math.cos(a) * 14) * k), Math.round((y + Math.sin(a) * 5) * k), 3 * k, 3 * k); } }

  /** What the fingers must know: how hard they work, how hard they have to, and what to press. */
  gauges(m, k, px, time) {
    const g = this.game, W = Math.min(view.W * 0.62, 250 * px), H = 13 * px, x = Math.round((view.W - W) / 2),
      y = Math.round(view.H * (view.portrait ? 0.24 : 0.13)), top = 1.3;
    const bar = (v, need, label) => {
      m.fillStyle = C.line; m.fillRect(x - 2 * px, y - 2 * px, W + 4 * px, H + 4 * px);
      m.fillStyle = C.night; m.fillRect(x, y, W, H);
      const ok = v >= need, n = clamp(need / top, 0, 1);
      m.fillStyle = '#5a2434'; m.fillRect(x, y, W * n, H);
      m.fillStyle = ok ? C.mint : C.gold; m.fillRect(x, y + 2 * px, W * clamp(v / top, 0, 1), H - 4 * px);
      m.fillStyle = need > top ? C.red : C.white; m.fillRect(Math.min(x + W - 2 * px, x + W * n - px), y - 4 * px, 2 * px, H + 8 * px);
      write(m, label, view.W / 2, y + H + 14 * px, { color: ok ? C.mint : C.lemon });
    };
    if (this.bench) {
      write(m, `Повторов: ${g.reps}`, view.W / 2, y - 8 * px, { k: 1.5, color: C.white });
      const key = input.device === 'touch' ? 'Жми!' : `${input.device === 'pad' ? 'A' : hintKey('jump') || 'Пробел'}!`,
        hot = g.st === 'push' && Math.floor(time * 9) % 2;
      if (this.st === 'unrack') write(m, 'Снимаем…', view.W / 2, y + H, {});
      else if (g.st === 'push') bar(g.e, g.need * 1.05,
        g.need > top ? 'Такой вес тебе пока не по силам' : hot ? `${key} ${key} ${key}`
          : g.e >= g.need * 1.05 ? 'Идёт! Не сбавляй' : 'Быстрее!');
      else if (g.st === 'top' && !(input.device === 'touch' && this.wordsT > 0)) for (const [i, l] of wrap(m, g.reps
        ? `Ещё повтор: ${key} Хватит: просто подожди` : `${key} Начинай, штанга пойдёт вниз`, view.W * 0.94).entries()) write(m, l,
        view.W / 2, y + H + i * 14 * px, { color: C.lemon });
      else if (g.st === 'down') write(m, 'Вниз… готовься жать', view.W / 2, y + H, {});
      return;
    }
    if (g.st === 'count') { write(m, `${Math.ceil(g.t)}`, view.W / 2, y + H + 6 * px, { k: 3, color: C.lemon }); return; }
    write(m, `Ещё ${Math.max(0, Math.ceil(RUN_TIME - g.t))} с   ${g.speed} км/ч   ${Math.round(g.dist)} м`, view.W / 2, y - 8 * px, {
      k: 1.2,
      color: C.white });
    bar(g.pace / 8, g.need / 8, g.pos < 0.22 ? 'Тебя уносит! Быстрее!' : g.pace >= g.need ? 'Держишь темп' : 'Быстрее!');
    if (input.device === 'touch') return;
    const names = input.device === 'pad' ? ['LB', 'RB'] : ['D', 'L'], next = g.side === 'l' ? 1 : 0;
    names.forEach((s, i) => {
      const on = i === next, X = view.W / 2 + (i ? 1 : -1) * 34 * px,
        Y = Math.round(view.H * 0.9) + (on ? Math.round(Math.sin(time * 18) * px) : 0), w = 30 * px;
      m.fillStyle = C.line; m.fillRect(X - w / 2 - px, Y - 17 * px, w + 2 * px, 25 * px);
      m.fillStyle = on ? C.mint : C.slate; m.fillRect(X - w / 2, Y - 16 * px, w, 22 * px);
      m.fillStyle = on ? C.teal : C.navy; m.fillRect(X - w / 2, Y + 3 * px, w, 3 * px);
      write(m, s, X, Y - px, { color: on ? C.line : C.frost, edge: null });
    });
  }
}
app.scenes.train = new Train();
