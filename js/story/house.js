import { say, ask, think, mine } from '../ui/talk.js';
import { flag, S, memories, nth } from './state.js';
import { plural } from '../core/util.js';
import { Neighbor, trapAt, drawTraps } from '../game/neighbor.js';
import { codeLock } from '../ui/code.js';
import { hud } from '../ui/hud.js';
import { item } from '../art/gear.js';

const F = [650, 450, 250];
const MAP = { floors: F, links: [{ x: 700, a: 0, b: 1 }, { x: 330, a: 1, b: 2 }], closets: [{ x: 800, f: 0 }, { x: 600, f: 1 }, { x: 1080,
  f: 1 }, { x: 560, f: 2 }] };
const ROUTE = { door: 'дверь', attic: 'чердак', hole: 'люк' };

/** Breaking in is loud: everything the hero does here can be heard. */
export const house = {
  meta: () => ({ name: 'Дом соседа', w: 1160, h: 800, amb: '#5f64a0', bg: '#100e18', music: 'house', time: 0.6,
    sub: 'Он видит, слышит и запоминает' }),
  start(scene, w) {
    const s = S(), nb = s.nb, h = w.me, route = ROUTE[s.spot] ? s.spot : 'door';
    flag('house');
    nb.now = route;
    nb.routes[route] = (nb.routes[route] || 0) + 1;
    const n = new Neighbor(w, nb, MAP);
    if (s.spot === 'cellar') Object.assign(n, { x: 420, dir: -1 }); // coming up from the cellar the player gets a moment to look around
    w.bosses.push(n);
    w.nb = n;
    w.noise = (x, y, r, who, loud, why = 'shot') => { if (who === h || !who) n.hear(x, y, r, loud ? 'shot' : why, loud); };
    w.traps = nb.traps.map(t => ({ ...t, shut: false }));
    if (s.today.socks) n.leave(520, 1, 'Комод открыт. Носки не на месте!');
    // He has learned the favourite way in: a bell hangs there now.
    if (nb.bell === route) w.later(0.6, () => { w.sfx('horn', h.x, 2); w.pop(h.x, h.y - 90, 'Дзынь!', '#ff9a9a', 1.4); w.noise(h.x, h.y,
      900, h, false, 'bell'); });
    if (!s.flags.houseTip) { flag('houseTip'); w.later(1, () => hud.toast('Крадись: держи S. В шкафу он тебя не увидит', item('lock'))); }
  },
  update(scene, w, dt) {
    void dt;
    for (const t of w.traps) trapAt(w, t, MAP);
    const s = S(), n = w.nb;
    const mood = n.sus > 0.34 ? 'насторожился' : n.asleep ? 'спит' : 'спокоен';
    scene.stealth = { chase: 'ГОНИТСЯ!', search: 'ищет тебя' }[n.st] || mood;
    if (w.me.hidden) s.hid = 1;
  },
  build(L, s) {
    const f = s.flags;
    for (const [x, y, w, h, st] of [[24, 490, 220, 160, 'attic'], [244, 490, 290, 160, 'kitchen'], [534, 490, 240, 160, 'dim'], [774, 490,
      362, 160, 'dim'], [24, 290, 230, 160, 'lab'], [254, 290, 400, 160, 'dim'], [654, 290, 482, 160, 'paper'], [24, 110, 1112, 140,
      'attic']]) L.wall(x, y, w, h, st);
    const W = 'darkwood';
    L.solid(0, 0, 24, 800, W); L.solid(1136, 0, 24, 800, W); L.solid(0, 0, 1160, 110, W); L.solid(24, 250, 286, 40, W); L.solid(350, 250,
      786, 40, W); L.solid(24, 450, 656, 40, W); L.solid(720, 450, 416, 40, W); L.solid(0, 650, 1160, 150, W);
    L.plat(310, 250, 40, 'plank'); L.plat(680, 450, 40, 'plank'); L.ladder(330, 250, 200); L.ladder(700, 450, 200);
    for (const [x, y] of [[236, 490], [526, 490], [766, 490], [246, 290], [646, 290]]) L.solid(x, y, 14, 62, W);
    for (const [x, y] of [[390, 524], [610, 524], [900, 524], [440, 324], [860, 324], [600, 144]]) L.prop('ceiling', x, y);

    // Ground floor
    L.prop('crate', 150, F[0]); L.prop('crate', 184, F[0]); L.prop('sack', 200, F[0] - 28); L.prop('barrel', 104, F[0]);
    L.prop('fridge', 300, F[0]); L.look(300, F[0], () => { S().flags.hint_code = 1;
      return 'Записка на холодильнике: «Если забуду, посмотрю на время, когда всё остановилось». Внутри только лёд и вторая чашка какао.';
      }, { label: 'холодильник соседа' });
    L.prop('tableset', 420, F[0]); L.look(440, F[0], 'Стол накрыт на двоих. Живёт один. Одна из чашек детская, со снежинкой.', {
      label: 'стол', r: 24 }); L.prop('icebox', 494, F[0]);
    L.prop('coatrack', 560, F[0]); L.look(560, F[0], () => { S().flags.hint_key = 1;
      S().flags.hint_letter = 1;
      return 'Записка в кармане пальто: «Ключ от навесного там же, где носки. Не забыть. Письмо на чердаке не перечитывать. Опять ' +
        'перечитал».'; }, { label: 'пальто', r: 22 });
    L.prop('exit', 610, F[0], { c: '#2f2a4c' }); L.door('door', 610, F[0], ['town', 'house'], 'выйти на улицу', { r: 24 });
    L.prop('closet', 800, F[0]); L.prop('armchair', 880, F[0]); L.prop('tv', 960, F[0], { flip: true }); L.prop('grandclock', 1020, F[0]);
      L.look(1016, F[0], 'Напольные часы. 23:48. Маятник ходит, а стрелки нет.', { label: 'часы', r: 20 });
    // The cellar door with three locks
    const open = f.l1 && f.l2 && f.l3;
    L.prop('cellardoor', 1094, F[0], { a: f.l1 ? 1 : 0, b: f.l2 ? 1 : 0, c: f.l3 ? 1 : 0, open: open ? 1 : 0 }); L.spot('cellar', 1094,
      F[0]);
    L.use(1094, F[0], open ? 'спуститься в подвал' : 'дверь в подвал', cellarDoor, { r: 30 });

    // First floor
    L.prop('icebox', 80, F[1]); L.prop('icebox', 180, F[1]); L.look(130, F[1],
      'Ванная, полная льда. Полотенце одно, маленькое, с вышивкой «С.».', { label: 'ванная', r: 34 });
    L.prop('oldbed', 420, F[1]); L.prop('dresser', 520, F[1], { open: s.items.padlock || f.l2 ? 1 : 0 }); L.prop('portrait', 470,
      F[1] - 70, { veil: f.unveil ? 0 : 1 }); L.prop('closet', 600, F[1]);
    if (!s.items.padlock && !f.l2) L.use(520, F[1], 'порыться в комоде', async (w) => {
      w.sfx('creak'); w.noise(520, F[1], 120, w.me, false, 'pry');
      s.items.padlock = 1; s.today.socks = 1;
      w.host.gain('key', 'Ключ от навесного замка'); w.nb.leave(520, 1, 'Комод открыт. Носки не на месте!');
      w.level.props.find(p => p.name === 'dresser').o.open = 1; w.host.reloadUses();
      await think('Под носками ключ. Носки все красные. С бубенчиками.');
    }, { r: 24 });
    L.use(470, F[1], f.unveil ? 'портрет' : 'приподнять простыню', async (w) => { flag('unveil');
      w.level.props.find(p => p.name === 'portrait').o.veil = 0;
      await think('Под простынёй портрет девочки в голубом кокошнике. Подпись: «Внученьке. 31 декабря». Год стёрт.'); }, { r: 20,
      look: true });
    L.prop('window', 760, F[1] - 60); L.prop('toybox', 860, F[1]); L.look(860, F[1],
      'Детская. Кровать заправлена, на подушке горсть снега. Не тает.', { label: 'детская', r: 28 }); L.prop('oldbed', 970, F[1], {});
      L.prop('closet', 1080, F[1]);

    // Attic
    L.prop('exit', 70, F[2], { c: '#4a4468' }); L.door('attic', 74, F[2], ['town', 'attic'], 'вылезти на крышу'); L.prop('harness', 210,
      F[2] - 60); L.look(210, F[2], 'Упряжь с бубенцами. Девять ремней. Пахнет морковью и дальней дорогой.', { label: 'упряжь' });
    L.prop('sack', 420, F[2]); L.look(420, F[2], 'Красный мешок. Пустой. Пахнет мандаринами и ответственностью.', { label: 'мешок',
      r: 26 }); L.prop('closet', 560, F[2]); L.prop('crate', 700, F[2]); L.prop('crate', 734, F[2]); L.prop('toybox', 800, F[2]);
      L.prop('letters', 900, F[2]); L.prop('nightstand', 1000, F[2]);
    L.look(860, F[2], 'Коробки с письмами за двадцать лет. Каждое вскрыто, прочитано и подписано: «сделано». Последняя пачка пустая.', {
      label: 'письма', r: 26 });
    if (!s.memory.letter) { L.item('page', 'page', 1000, F[2] - 50, { deco: true }); L.use(1000, F[2], 'прочитать письмо', async (w) => {
      w.host.remember('letter'); w.host.reloadUses(); }, { r: 26 }); }
    L.gifts(640, F[2] - 60, 3, 28, 0, 1); L.item('use', 'petard', 760, F[2] - 50, { label: 'Петарда' }); L.item('use', 'petard', 130,
      F[0] - 70, { label: 'Петарда' }); L.item('gift', 2, 1110, F[1] - 40);

    // The coal hatch
    L.prop('exit', 56, F[0], { c: '#5a4a4a' }); L.door('hole', 56, F[0], ['town', 'hole'], 'вылезти через люк', { r: 24 });

    for (const c of MAP.closets) L.use(c.x, F[c.f], 'спрятаться в шкаф', (w, h) => { const n = w.nb.usedClosets; n[c.x] = (n[c.x]
      || 0) + 1; h.x = c.x; h.hidden = { x: c.x }; w.sfx('door', c.x, 1.2, 0.6); }, { r: 26, now: true });
    for (const [i, t] of s.nb.traps.entries()) L.use(t.x + 26, F[t.f], 'обезвредить капкан', (w) => { const q = w.traps[i]; if (q
      && !q.shut) { q.shut = true; w.sfx('lock', t.x); w.pop(t.x, F[t.f] - 40, 'щёлк', '#8cf5c0'); } }, { r: 22, look: true, now: true });
    L.draw = (cx, fr, w) => { drawTraps(cx, w.traps || [], MAP); if (s.nb.bell) { const p = { door: [610, F[0] - 92], attic: [74,
      F[2] - 92], hole: [56, F[0] - 92] }[s.nb.bell]; cx.fillStyle = '#15131f'; cx.fillRect(p[0] - 6, p[1] - 8, 12, 12);
      cx.fillStyle = '#d4b02c'; cx.fillRect(p[0] - 4, p[1] - 6, 8, 8); cx.fillStyle = '#f7ec6a'; cx.fillRect(p[0] - 1, p[1] + 2, 3, 3); } };
  },
};
async function cellarDoor(w) {
  const s = S(), f = s.flags;
  if (!f.l1) {
    if (!s.items.crowbar) { await think('Первый запор: доски. Без лома только ногти ломать. У бабы Нюры был лом.'); return; }
    w.sfx('pry'); w.puff(1094, 610, 18, '#a07148', 130); w.shake(0.3); f.l1 = true;
    w.noise(1094, 650, 420, w.me, false, 'pry'); w.nb.leave(1060, 0, 'Доски! Кто сорвал доски?!');
    refresh(w); await think('Доски долой. Громко вышло. Очень.'); return;
  }
  if (!f.l2) {
    if (!s.items.padlock) { await think(f.hint_key
      || s.items.key ? 'Второй запор: навесной замок. Ключ у него в комоде, к носкам. Комод в спальне, наверху.' : 'Второй запор: ' +
      'навесной замок. Ключ наверняка где-то в доме.'); return; }
    f.l2 = true; s.items.padlock = 0; w.sfx('lock'); refresh(w); await think('Замок открылся. Остался кодовый.'); return;
  }
  if (!f.l3) {
    if (!await codeLock('2348')) { await think('Время, когда всё остановилось… Его в этом городе показывают все часы.'); return; }
    f.l3 = true; w.sfx('secret'); refresh(w); await say('me', '23:48. Ну конечно. Он не код поставил, он дату поставил.'); return;
  }
  w.host.travel('cellar', 'in');
}
function refresh(w) {
  const f = S().flags, p = w.level.props.find(q => q.name === 'cellardoor');
  Object.assign(p.o, { a: f.l1 ? 1 : 0, b: f.l2 ? 1 : 0, c: f.l3 ? 1 : 0, open: f.l1 && f.l2 && f.l3 ? 1 : 0 });
  w.host.reloadUses();
}

async function snegur(w) {
  const s = S(), f = s.flags, T = (t, o = { keep: true }) => say('snegur', t, o);
  if (s.gears.c) { await say('snegur',
    memories() === 5 ? 'Пять воспоминаний! Покажи их дедушке. Не мне. Я-то себя помню.' : ['Как там снег наверху? Хрустит?',
    'Дедушка думает, что я не знаю, что он плачет. Ледышки по трубам стучат.',
    `Люди вспоминают, если им показать. У тебя ${memories()} из 5.`][s.day % 3]); return; }
  await T('Ты не дедушка. Дедушка топает тяжелее.');
  const a = await ask('snegur', 'Здесь никого не бывает. Только лёд приносят.', ['Кто ты?', 'Тебя тут держат?'], { keep: true });
  await T(a === 0 ? 'Снегурочка. Настоящая. Можешь потрогать, только недолго: ты тёплый.' : 'Меня не держат. Меня берегут. Это холоднее.');
  await T('Каждый год я таю. С двенадцатым ударом. Дедушка всегда провожал меня до порога. А в этот раз не смог. Вынул шестерни и ' +
    'остановил всё.');
  await T(`Я прожила этот день ${nth()} ${plural(nth(), 'раз', 'раза', 'раз')}.` + ' Знаю, в котором часу Семёныч чихнёт. А как ' +
    'выглядит первое января, не знаю.');
  const b = await ask('snegur', 'Запусти часы. Пожалуйста.', ['Но ты же растаешь', 'Запущу. Обещаю'], { keep: true });
  await T(b === 0 ? 'Знаешь, что я поняла, пока считала зарубки? Мы таем не от тепла. Мы таем, когда нас забывают.' : 'Спасибо. И не ' +
    'бойся за меня. Мы ведь таем не от тепла. Мы таем, когда нас забывают.');
  await T('Баба Нюра ещё помнит, что в пещере рисовала какая-то внучка. Завтра забудет и это. Если бы город вспомнил…');
  const c = await ask('snegur', 'Вот третья шестерня, она у меня в музыкальной шкатулке была. Только… не обижай дедушку сильно. Ладно?',
    ['Обещаю, буду мягко', 'Это как пойдёт'], { keep: true });
  f.promise = c === 0;
  await T(c === 0 ? 'Тогда и я тебе помогу. Когда станет совсем трудно, ищи сердечки. Они от меня.' : 'Честно. Тогда просто ' +
    'возвращайся живым.', {});
  s.gears.c = 1;
  w.host.gain('gear', `Шестерня ${Object.keys(s.gears).length} из 3`);
  await say('me', mine('neighbor'));
}
export const cellar = {
  meta: () => ({ name: 'Подвал', w: 1040, h: 430, amb: '#7f90c8', bg: '#0f1830', music: 'cellar', sub: 'Минус сорок и колыбельная' }),
  start() { flag('cellar'); },
  build(L, s) {
    L.wall(20, 90, 1000, 260, 'lab'); L.solid(0, 350, 1040, 80, 'metal'); L.solid(0, 0, 1040, 90, 'metal'); L.solid(0, 0, 20, 430,
      'metal'); L.solid(1020, 0, 20, 430, 'metal');
    L.prop('exit', 60, 350, { c: '#3a3558' }); L.door('in', 60, 350, ['house', 'cellar'], 'наверх, к соседу'); L.spot('snegur', 800, 350);
    L.prop('freezer', 210, 350); L.prop('icepod', 330, 350); L.prop('icepod', 430, 350); L.prop('freezer', 550, 350); L.prop('tally', 740,
      230); L.prop('nook', 860, 350); L.prop('snowglobe', 700, 350); L.prop('toybox', 960, 350);
    L.look(220, 350, 'Морозильная установка «Север-31». Стоит на минус сорок. Рядом инструкция, исписанная заботливым почерком: «Не ' +
      'остановить. НЕ ОСТАНОВИТЬ».', { label: 'установка', r: 34 });
    L.look(700, 350, 'Снежный шар с городом внутри. В нём всё ещё идёт снег. В нём уже есть первое января.', { label: 'снежный шар',
      r: 24 });
    L.look(740, 350, 'Зарубки на стене. По пять. Много. Последняя ещё свежая.', { label: 'зарубки', r: 18 });
    L.npc('snegur', 800, { y: 350, talk: snegur, quest: () => (!S().gears.c ? '!' : ''), verb: s.gears.c ? 'поговорить' : 'заговорить' });
      L.light(800, 300, 170, '#bfe3ff', 0.9);
  },
};
