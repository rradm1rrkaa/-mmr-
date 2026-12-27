import { say, ask, think, mine, talk } from '../ui/talk.js';
import { flag, S, memories, gears } from './state.js';
import { bossRoom } from './arena.js';
import { Ded } from '../game/bosses.js';
import { drift } from './town.js';
import { finale } from './ending.js';
import { TAU } from '../core/util.js';
import { sheet } from '../art/sheets.js';
import { C } from '../art/palette.js';

const loop = (cx, cy, rx, ry, speed, shift = 0) => t => [cx + Math.cos(t * speed + shift) * rx, cy + Math.sin(t * speed + shift) * ry];

export const tower = {
  meta: () => ({ name: 'Часовая башня', w: 700, h: 2040, amb: '#7a78ac', bg: '#16142a', music: 'tower', clock: true,
    sub: 'Механизм просыпается' }),
  start(scene, w, h) {
    if (!S().flags.tower) { flag('tower'); w.sfx('gong'); w.later(0.6,
      () => think('Шестерни встали на места. Башня вдохнула, и всё внутри поехало.')); }
    const c = S().climb;
    if (c && scene.lastSpot !== 'up' && S().spot === 'in') { h.x = c[0]; h.y = c[1]; }
  },
  build(L) {
    L.wall(60, 60, 580, 1860, 'tower');
    L.solid(0, 0, 60, 2040, 'brick'); L.solid(640, 0, 60, 2040, 'brick'); L.solid(0, 0, 700, 60, 'brick'); L.solid(0, 1920, 700, 120,
      'brick');
    for (const [x, y, d] of [[190, 1840, 1], [520, 1560, -1], [180, 1250, 1], [510, 960, 1], [200, 640, -1], [500, 340,
      1]]) L.prop('gears', x, y, { dir: d });
    for (const [x, y] of [[110, 1700], [590, 1420], [110, 1120], [590, 830], [110, 520], [590, 240]]) L.prop('window', x, y);
    L.prop('exit', 110, 1920, { c: '#5a3b2c' }); L.door('in', 110, 1920, ['town', 'tower'], 'выйти на площадь');
    const still = [[190, 1836, 120], [350, 1764, 100], [500, 1690, 130], [80, 1540, 120], [240, 1466, 90], [510, 1300, 120], [350, 1240,
      90], [80, 1040, 130], [250, 976, 90], [470, 910, 150], [80, 772, 120], [500, 590, 120], [330, 526, 90], [150, 460, 110], [490, 300,
      130], [280, 236, 130], [80, 170, 170]];
    for (const [x, y, w] of still) L.plat(x, y, w, 'plank');
    // Parts of the mechanism carry the hero
    const move = (x, y, w, path) => L.plat(x, y, w, 'gear', { path });
    move(280, 1612, 90, loop(290, 1614, 95, 0, 0.7)); move(390, 1400, 80, loop(400, 1392, 0, 62, 0.8)); move(280, 850, 90, loop(290, 846,
      90, 0, 0.75, 1)); move(330, 400, 84, loop(330, 392, 0, 62, 0.8, 2));
    for (let i = 0; i < 3; i++) { move(200, 1140, 64, loop(198, 1142, 74, 62, 0.6, i / 3 * TAU)); move(300, 690, 64, loop(318, 684, 84,
      62, -0.6, i / 3 * TAU)); }
    L.foe('bat', 420, 1600); L.foe('bat', 200, 1390); L.foe('crow', 380, 1100); L.foe('bat', 420, 780); L.foe('gunner', 560, 908);
      L.foe('bat', 250, 560); L.foe('crow', 400, 320); L.foe('mine', 560, 298);
    L.gifts(215, 1806, 3, 30, 0); L.gifts(525, 1660, 3, 30, 0, 1); L.gifts(100, 1510, 3, 30, 0); L.gifts(530, 1270, 3, 30, 0, 1);
      L.gifts(100, 1010, 3, 32, 0); L.gifts(500, 880, 4, 28, 0, 3); L.gifts(100, 742, 3, 30, 0); L.gifts(520, 560, 3, 30, 0, 1);
      L.item('gift', 2, 345, 200);
    L.item('arm', 'icicle', 380, 1734, { ammo: 12, label: 'Сосулькострел' }); L.item('arm', 'garland', 540, 1270, { ammo: 16,
      label: 'Гирлянда-разрядник' }); L.item('arm', 'salute', 130, 742, { ammo: 6, label: 'Салют-7' }); L.item('arm', 'mic', 550, 270, {
      ammo: 9, label: 'Золотой микрофон' });
    L.item('use', 'cocoa', 140, 1010, { label: 'Какао' }); L.item('use', 'plaid', 200, 430, { label: 'Плед' }); drift(L, 560, 1920);
      drift(L, 110, 1040); drift(L, 200, 170);
    for (const [x, y] of [[140, 1536], [140, 1036], [150, 766]]) L.zone(x - 60, y - 60, 120, 64, (w, h) => { S().climb = [x, y];
      w.pop(h.x, h.y - 90, 'Передышка', '#8cf5c0', 1.2); w.sfx('ok'); });
    for (const [y, t] of [[1920, 'Надпись на стене: «Не беги по лестнице. Беги к ней». Ниже ответ: «Лестницу разобрали на шестерни».'],
      [1040, 'На балке выцарапано: «Внучка, 5 лет. Внучка, 5 лет. Внучка, 5 лет».']]) L.look(y === 1920 ? 330 : 180, y, t, {
      label: 'надпись', r: 24 });
    L.prop('exit', 130, 170, { c: '#7d2a44' }); L.door('up', 130, 170, ['roof', 'in'], 'выйти на крышу');
  },
};

export const roof = {
  meta: () => ({ name: 'Часовая площадка', w: 960, h: 500, sky: 'high', skyY: 60, music: 'tower', snow: 1.3, wind: 40, hour: 23.8,
    clock: true, sub: '23:48' }),
  start(scene, w) {
    const b = new Ded(w, 720, 398);
    w.bosses.push(b);
    if (S().flags.dedDown) { b.sheet = sheet('moroz'); b.dead = true; b.hp = 0; b.st = 'over'; }
    if (S().flags.promise) w.later(4, function gift() { const q = w.bosses[0]; if (q.shown && !q.dead) { w.put({ kind: 'heart',
      id: 'heart', x: 200 + Math.random() * 560, y: 120, fall: true }); w.pop(480, 190, '♥ от Снегурочки', '#bfe3ff'); } w.later(13,
      gift); });
  },
  build(L, s) {
    const f = s.flags;
    L.solid(0, 400, 960, 100, 'roof'); L.solid(-30, 0, 50, 500, 'roof', { ghost: true }); L.solid(940, 0, 50, 500, 'roof', { ghost: true });
    L.prop('bigface', 480, 430, { z: 0 }); L.prop('parapet', 110, 402); L.prop('parapet', 850, 402); L.prop('mechanism', 480, 402, {
      n: gears(), run: 0.12 }); L.prop('bellbig', 480, 232); L.prop('lamp', 60, 402); L.prop('lamp', 900, 402);
    L.plat(120, 312, 120, 'snow'); L.plat(720, 312, 120, 'snow'); drift(L, 110, 400); drift(L, 850, 400);
    L.prop('exit', 180, 400, { c: '#7d2a44' }); L.door('in', 180, 400, ['tower', 'up'], 'спуститься', { if: () => {
      const b = L.world?.bosses[0]; return !b || !b.shown || b.dead; } }); L.spot('boss', 180, 400); L.boss = ['roof', 'boss'];
    if (f.dedDown) { L.use(480, 400, 'механизм часов', w => choice(w), { r: 60 }); return; }
    bossRoom(L, { box: { x0: 22, x1: 938, floor: 400, ceil: 120 }, zone: [330, 140], gates: [], song: 'final', mmr: 120,
      async before(w, b) {
        await say('ded', 'Нашёл, значит. И её нашёл. И шестерни. Упрямый.', { keep: true });
        await say('ded', '(Сосед снимает пальто и выворачивает его. Оно красное.) Двадцать лет я вручал чужим детям чудеса. А своей ' +
          'внучке каждый год вручал полночь.', { name: 'Дед Отмороз', keep: true });
        b.sheet = sheet('moroz'); w.flash(0.4); w.sfx('secret'); w.puff(b.x, b.y - 40, 26, C.red, 150);
        const n = await ask('ded', 'Я не злой. Я просто не могу ещё раз.', ['Она хочет увидеть январь', 'Верни людям время'], {
          name: 'Дед Отмороз', keep: true });
        await say('ded', n === 0 ? 'Она и мороженого зимой хочет. Она ребёнок! А я дед. Моё дело не пускать.' : 'Люди своё время в ' +
          'телефон сливают. А у меня его было по одному дню в году.', { name: 'Дед Отмороз', keep: true });
        await say('ded', 'Уходи. Последний раз по-соседски прошу.', { name: 'Дед Отмороз' });
        await say('me', mine('boss'));
      },
      quick: (w, b) => { b.sheet = sheet('moroz'); },
      again: (w, b) => { b.sheet = sheet('moroz'); return say('ded', 'Опять ты. Упрямый, весь в меня. Ну, держись.', {
        name: 'Дед Отмороз' }); },
      async after(w) {
        flag('dedDown');
        await say('ded', 'Всё… Устал. Четыреста дней стрелки держать, руки-то не железные.', { name: 'Дед Отмороз', keep: true });
        await say('ded', 'Решай ты. Механизм перед тобой. Я уже нарешал.', { name: 'Дед Отмороз' });
        w.host.reload();
        await choice(w.host.world);
      } });
  },
};
/** The choice. The third way opens only with all five memories; without them there is a way back to look for more. */
async function choice(w) {
  const m = memories(), full = m === 5, list = ['Запустить часы: пусть наступит январь', 'Оставить вечное 31 декабря',
    full ? 'Показать деду все пять воспоминаний' : `Ещё не время (воспоминаний: ${m} из 5)`];
  const n = await ask('ded', full ? 'Что у тебя в руках? Это же… Откуда?' : 'Ну? Январь или вечность? Третьего пути я не нашёл. Хотя ' +
    'чего-то в этой истории не хватает.', list, { name: 'Дед Отмороз' });
  if (n === 2 && !full) { await think('Шестерни стоят, дед сидит, снег идёт. Можно спуститься и поискать то, что город забыл.'); return; }
  // The end of a story is never a slip of the finger; robots in tests have no fingers.
  if (!talk.auto && await ask('me', ['Запустить часы? Снегурочка сказала, что растает. Но город проснётся в январе.',
    'Оставить всё как есть? Снегурочка останется, а завтра снова будет 31 декабря.', 'Показать деду всё, что город забыл?'][n],
      ['Ещё подумаю',
    'Да, решено']) === 0) { await choice(w); return; }
  await finale(w.host, ['january', 'loop', 'remember'][n]);
}
