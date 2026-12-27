import { say, ask, think, mine } from '../ui/talk.js';
import { flag, S, nth, days } from './state.js';
import { drift } from './town.js';
import { bossRoom } from './arena.js';
import { Stuffy, Troll, Rex } from '../game/bosses.js';
import { bossArt } from '../art/bossart.js';
import '../art/props_far.js';
import '../art/props_wild.js';

/** Resting by the fire once a day: full health and a line in the hero's voice. */
function campfire(L, s, x, y) {
  L.prop('campfire', x, y); L.prop('log', x + 84, y);
  const key = `fire${s.place}`;
  L.use(x, y ?? L.groundAt(x), 'погреться', async (w, h) => { if (s.today[key]) {
    await think('Угли ещё тёплые. Второй раз за день согреться не выйдет: день-то один.'); return; } s.today[key] = 1; h.heal(999);
    await think('Тепло. На секунду кажется, что завтра всё-таки будет.'); });
}

export const forest = {
  meta: s => ({ name: 'Еловый лес', w: 4300, h: 980, sky: 'forest', skyY: 620, music: 'forest', snow: s.day % 3 === 2 ? 1.6 : 1, wind: 10,
    time: true, sub: 'Верхом быстрее, но вороны против' }),
  build(L, s) {
    const f = s.flags;
    L.birds = [260, 1450, 2180, 3100, 3850];
    L.terrain(0, 760, 400, 752, 700, 770, 1100, 744, 1500, 764, 1900, 750, 2300, 768, 2600, 744, 2720, 716, 2960, 716, 3150, 740, 3500,
      764, 4300, 760);
    L.door('west', 44, L.groundAt(44), ['town', 'forest'], 'вернуться в город');
    L.prop('sign', 150, undefined, { t: 'БАЗА ОТДЫХА', w: 104 }); L.look(150, L.groundAt(150),
      '«База отдыха „Оленёнок“. Подъём по лесенке. Администрация не отвечает за ворон».', { label: 'табличка' });
    // Ground: groups of enemies in which the order matters
    L.foe('snowball', 500); L.foe('snowball', 590);
    L.foe('penguin', 1010); L.foe('gunner', 1170);
    L.foe('mine', 1630); L.foe('snowball', 1690); L.foe('mine', 1750); if (s.day > 1) L.foe('rider', 1900);
    L.foe('penguin', 2500); L.foe('crow', 2560, 560);
    L.foe('penguin', 3380); L.foe('penguin', 3470); L.foe('mine', 3560); L.foe('gunner', 3660);
    L.gifts(420, 690, 5, 24, 30); L.gifts(1080, 690, 4, 24, 14, 1); L.gifts(2420, 700, 4, 24, 26); L.gifts(3260, 690, 5, 24, 30);
      L.gifts(3820, 700, 4, 24, 24, 1);
    drift(L, 900); drift(L, 3240);
    L.item('arm', 'mandarin', 1290, undefined, { ammo: 14, label: 'Мандариномёт' }); L.item('use', 'cocoa', 3730, undefined, {
      label: 'Какао' });
    campfire(L, s, 1390); L.prop('birch', 1280); L.prop('birch', 2140); L.prop('birch', 3180); L.prop('birch', 3900); L.prop('stump', 330);
    L.look(330, L.groundAt(330), 'Пень. В пне топор. На топорище выжжено: «Д. М., для ёлок». Буквы пытались соскоблить.', { label: 'пень',
      r: 24 });
    // The high way over the trees
    L.ladder(760, 560, 210, 'rope');
    const high = [[700, 560, 130], [880, 520, 110], [1040, 480, 110], [1200, 500, 120], [1370, 450, 110], [1530, 410, 130], [1720, 440,
      110], [1880, 400, 120], [2060, 440, 110], [2220, 390, 160]];
    for (const [x, y, w] of [...high, [548, 500, 96]]) { L.plat(x, y, w, 'branch'); L.prop('tall', x + w / 2 + (x % 7) * 3 - 9, undefined,
      { h: Math.min(480, Math.round((L.groundAt(x) - y + 210) / 10) * 10) }); }
    for (const [i, [x, y, w]] of high.entries()) if (i % 2) L.gifts(x + 20, y - 26, 3, 28, 0, i % 4 === 1 ? 1 : 0);
      else if (i) L.gifts(x + w / 2, y - 40, 1, 0, 0, 3);
    L.item('arm', 'garland', 592, 470, { ammo: 16, label: 'Гирлянда-разрядник' });
    for (const [x, y] of [[1300, 380], [1690, 330], [2080, 330], [2360, 300]]) L.foe('crow', x, y);
    L.ladder(2356, 390, 378, 'rope'); L.prop('nest', 2286, 394, { z: 1 });
    L.spot('bag', 2286, 390);
    if (!s.items.bag && !s.items.key) {
      L.item('bag', 'bag', 2286, 366, { deco: true });
      L.use(2286, 390, 'снять термосумку', async (w) => { s.items.bag = 1; w.host.gain('bag', 'Термосумка Толика'); w.host.reloadUses();
        await think(f.tolik ? 'Сумка Толика. Внутри лёд и записка: «Подвал. Аккуратно. Она спит».' : 'Чья-то жёлтая термосумка. Внутри ' +
        'лёд и записка: «Подвал. Аккуратно. Она спит».'); });
    }
    // Stalls of the reindeer: nine empty places and one more clue
    L.prop('stalls', 2070); L.look(2010, L.groundAt(2010),
      'Девять стойл, девять табличек: «Быстрый», «Гром», «Танцор»… И приписка мелом: «Отпуск. До января». Бедняги отдыхают уже ' +
      'четыреста дней.', { label: 'пустые стойла', r: 30 });
    L.look(2130, L.groundAt(2130), 'В кормушке морковь. Свежая. Кто-то всё ещё их ждёт.', { label: 'кормушка', r: 26 });
    // The hill with the cave
    L.prop('cavemouth', 2840); L.door('cave', 2842, 716, ['cave', 'in'], 'спуститься в пещеру'); L.look(2700, L.groundAt(2700),
      'Кошачьи следы ведут внутрь. И детские. Кошачьи свежие.', { label: 'следы', r: 26 });
    // The archive
    L.prop('archive', 4080); L.door('archive', 4080, 760, ['archive', 'in'], 'войти в архив'); L.prop('lamp', 3880); L.prop('lamp', 4270);
    L.look(3990, L.groundAt(3990), 'Объявление: «Архив работает. Посетителям просьба не спорить». Ниже: «„Просьба не спорить“, а не ' +
      '„просьба ни спорить“. Исправлено. Снова».', { label: 'объявление', r: 26 });
    for (const [x, h, k] of [[230, 150, 1], [640, 120, 2], [980, 170, 3], [1560, 130, 4], [1980, 160, 5], [2480, 140, 6], [3080, 170, 8],
      [3330, 150, 9], [3580, 180, 10], [3780, 140, 11]]) L.prop('fir', x, undefined, { s: k, h, w: Math.round(h * 0.6) });
    for (const [x, k] of [[60, 21], [830, 22], [1820, 23], [2660, 24], [3420, 25], [4210, 26]]) L.prop('bush', x, L.groundAt(x) + 14, {
      z: 2, k });
    L.tip(960, 'Спрыгнуть с ветки: {down} и {jump}', { y: 420 });
    L.tip(500, '{dash}: рывок сквозь удар. На голову тоже можно прыгнуть', { if: () => S().day < 3 });
    L.tip(1110, '{slide} на бегу: скольжение. Сбивает врагов с ног, а снаряды летят над головой', { r: 160, if: () => S().day < 4 });
    L.tip(760, 'Лестница: {up} вверх, {down} вниз', { if: () => !S().items.bag && !S().items.key });
  },
};

async function meetCat(w) {
  const s = S();
  w.sfx('meow');
  const n = await ask('floppa', '(Огромный рыжий кот смотрит на тебя, как на задержавшийся ужин.)', ['Кис-кис-кис',
    'Шлёпа, тебя бабушка ждёт', '(молча сесть рядом)'], { name: 'Шлёпа', keep: true });
  await say('floppa', ['Мр? (Кот впервые слышит столь неуважительное обращение.)',
    'Мр! (Слово «бабушка» подействовало. Точнее, слово «пирожки», которое он расслышал.)',
    'Мр-р-р. (Вы посидели. Это был лучший диалог за день.)'][n], { name: 'Шлёпа', keep: true });
  await say('floppa', '(Кот встаёт, потягивается и идёт к выходу так, будто это была его идея.)', { name: 'Шлёпа' });
  flag('catFound');
  s.flags.hint_drawing = 1;
  w.host.quest('Шлёпа найден. Бабе Нюре пора знать');
  w.host.reload();
}

export const cave = {
  meta: () => ({ name: 'Светящаяся пещера', w: 1900, h: 820, sky: 'cave', amb: '#5a6aa8', music: 'cave',
    sub: 'Тут тепло. И кто-то мурлычет' }),
  start(scene, w) { if (!S().flags.catFound) w.later(1.4, () => w.sfx('meow', w.me.x + 300, 0.9, 0.5)); },
  build(L, s) {
    const f = s.flags;
    L.solid(0, 0, 1900, 120); L.solid(0, 0, 24, 820); L.solid(1876, 0, 24, 820); L.solid(300, 120, 210, 56); L.solid(740, 120, 190, 96);
      L.solid(1180, 120, 280, 44); L.solid(1560, 120, 320, 90);
    L.solid(0, 360, 330, 460); L.solid(330, 430, 220, 390); L.solid(550, 500, 260, 320); L.solid(810, 592, 200, 228);
    L.solid(1010, 520, 240, 40); L.solid(1010, 560, 78, 260); L.solid(1088, 640, 162, 180); L.solid(1250, 640, 650, 180); L.solid(1420,
      380, 480, 96);
    L.prop('pond', 910, 598, { z: 1 }); L.plat(836, 528, 62, 'ice'); L.plat(926, 500, 62, 'ice');
    L.zone(812, 588, 196, 40, (w, h) => { h.hurt(12, undefined, 'Ледяная вода'); h.x = 780; h.y = 498; h.vy = 0; w.puff(900, 590, 20,
      '#8fe8ff', 150); }, { once: false, hurts: true });
    L.door('in', 70, 360, ['forest', 'cave'], 'выбраться в лес');
    for (const [x, y, c] of [[200, 360, 0], [420, 430, 1], [700, 500, 2], [1150, 520, 0], [1330, 640, 1], [1560, 640, 2], [1690, 640, 0],
      [1840, 640, 3]]) L.prop('crystal', x, y + 2, { c });
    for (const [x, y] of [[280, 360], [600, 500], [1060, 520], [1450, 640], [1800, 640]]) L.prop('shroom', x, y + 2);
    for (const [x, y] of [[160, 120], [400, 176], [620, 120], [850, 216], [1040, 120], [1300, 164], [1520, 120]]) L.prop('stalactite', x,
      y + 70);
    L.foe('bat', 430, 208); L.foe('bat', 640, 150); L.foe('bat', 1000, 150); L.foe('bat', 1540, 500); L.foe('beetle', 690, 498);
      L.foe('beetle', 1160, 518); L.foe('beetle', 1520, 638);
    L.gifts(360, 380, 4, 30, 16); L.gifts(846, 494, 2, 88, 0, 1); L.gifts(1040, 470, 5, 34, 20); L.gifts(1360, 600, 6, 30, 0);
      L.item('gift', 2, 1640, 600);
    L.item('arm', 'icicle', 610, 470, { ammo: 12, label: 'Сосулькострел' }); L.item('use', 'frost', 1470, 610, { label: 'Мороз-граната' });
    L.ladder(1272, 520, 120, 'rope'); L.plat(1250, 520, 60, 'plank');
    // The secret pocket behind a wall that is only a picture
    L.fake(1224, 560, 28, 80); L.prop('scratches', 1300, 634); L.look(1300, 640, () => { S().flags.hint_drawing = 1;
      return 'Кот точил когти об эту стену. Странно: из стены дует. Стены так не делают.'; }, { label: 'царапины', r: 26 });
    L.prop('chalk', 1160, 632);
    if (!s.memory.drawing) L.use(1150, 640, 'рисунок мелом', w => { w.host.remember('drawing'); w.host.reloadUses(); }); else L.look(1150,
      640, 'Дед, девочка и ёлка до неба. Мел не стёрся. Она рисовала это каждый раз заново.', { label: 'рисунок' });
    L.spot('cat', 1780, 640);
    if (!f.catFound) { L.npc('floppa', 1780, { y: 640, verb: 'поговорить с котом', talk: meetCat, quest: () => (S()
      .flags.nyura ? '!' : '') }); L.light(1780, 600, 150, '#ffcf87', 0.9); }
    L.prop('marks', 140, 356); L.look(140, 360,
      'На стене отметки роста. Самая нижняя подписана: «Внучка, 1 января». Рядом зачёркнуто и поправлено: «31 декабря».', {
      label: 'отметки на стене', r: 22 });
  },
};

export const archive = {
  meta: () => ({ name: 'Архив', w: 2080, h: 460, amb: '#6b6a98', bg: '#15131f', music: 'archive', sub: 'Соблюдайте тишину и орфографию' }),
  start(scene, w) { if (!S().gears.a) w.bosses.push(new Stuffy(w, 1840, 378)); },
  build(L, s) {
    const f = s.flags;
    L.wall(20, 90, 1240, 290, 'library').wall(1260, 90, 800, 290, 'library');
    L.solid(0, 380, 2080, 80, 'darkwood'); L.solid(0, 0, 2080, 90, 'darkwood'); L.solid(0, 0, 20, 460, 'darkwood'); L.solid(2060, 0, 20,
      460, 'darkwood'); L.solid(1246, 90, 20, 190, 'darkwood');
    L.prop('exit', 60, 380, { c: '#5a3b2c' }); L.door('in', 60, 380, ['forest', 'archive'], 'выйти в лес');
    L.prop('brokenwindow', 170, 300); L.prop('catalog', 280, 380); L.prop('bigdesk', 480, 380); L.prop('globe', 390, 380);
      L.prop('paperpile', 600, 380); L.prop('catalog', 760, 380); L.prop('paperpile', 880, 380); L.prop('brokenwindow', 960, 300);
      L.prop('catalog', 1130, 380);
    L.look(280, 380, 'Каталог. Буква «Д»: «Давление», «Дача», «Дед…». Карточка вырвана с мясом. Остался уголок: «…оз».', {
      label: 'каталог', r: 28 });
    L.look(480, 380, 'Подшивка газет за год. Все номера за 31 декабря. Кроссворд везде решён, и везде неправильно.', { label: 'газеты',
      r: 30 });
    L.look(760, 380, 'Личное дело: «Снегурочка. Состояние: тает. Лечение: помнить». Подчёркнуто красным карандашом. Три раза.', {
      label: 'личное дело', r: 28 });
    L.look(1130, 380, () => { S().flags.hint_log = 1;
      return 'Схема города. Под шахтой карандашом: «Серверная №1. Вход через треснувшую стену. Не кормить динозавра».'; }, {
      label: 'схема', r: 28 });
    for (const [x, y, w] of [[200, 300, 130], [400, 236, 120], [620, 300, 120], [830, 244, 140], [1050, 300, 100]]) L.plat(x, y, w,
      'shelf');
    L.foe('snowball', 430); L.foe('gunner', 660); L.foe('gunner', 900, 242); L.foe('snowball', 820); L.foe('mine', 1050); L.foe('crow',
      560, 150);
    L.gifts(220, 270, 4, 28, 0); L.gifts(420, 206, 3, 28, 0, 1); L.gifts(850, 214, 3, 30, 0, 1); L.item('gift', 2, 900, 200); L.gifts(980,
      350, 3, 28, 0);
    L.item('arm', 'mic', 470, 210, { ammo: 9, label: 'Золотой микрофон' }); L.item('use', 'plaid', 1090, 270, { label: 'Плед' });
    drift(L, 180, 380);
    // The hall of the know-it-all
    L.plat(1340, 300, 110, 'shelf'); L.plat(1880, 300, 110, 'shelf'); L.plat(1600, 236, 130, 'shelf'); drift(L, 1330, 380); drift(L, 2010,
      380); L.prop('bigdesk', 1665, 380); L.light(1665, 200, 240, '#ffd9a0', 0.7);
    L.spot('boss', 1190, 380).spot('hall', 1665, 380);
    L.boss = ['archive', 'boss'];
    if (s.gears.a) { L.look(1665, 380,
      'Душнила сидит в углу и тихо читает словарь. Увидел тебя и показал большой палец. Молча. Это прогресс.', {
      label: 'стол архивариуса', r: 40 }); return; }
    L.tip(1190, 'Дальше начнутся возражения. Книги-щиты сбиваются', {});
    bossRoom(L, { box: { x0: 1268, x1: 2058, floor: 380, ceil: 90 }, zone: [1320, 200], gates: [L.gate(1248, 280, 16, 100)], song: 'doc',
      mmr: 40,
      async before(w, b) {
        await say('stuffy', `Кхм. Вы опоздали на ${days(nth())}.` + ' И дверь надо закрывать, а не «закрыть».', { keep: true });
        const n = await ask('stuffy', 'Вы, вероятно, за шестернёй. Так вот, технически это зубчатое колесо.', ['Ты прав',
          'Отдай шестерню, душнила']);
        f.polite = n === 0;
        if (n === 0) { await say('stuffy', 'Я… что? Подождите. Со мной ещё никто не… (Из лап выпадают три книги из шести.)'); b.first = 3;
          } else await say('stuffy', '«Отдай» это повелительное наклонение. А повелевать тут буду я! Все шесть источников, ко мне!');
      },
      again(w, b) { if (f.polite) b.first = 3; return say('stuffy', 'На чём мы остановились? Ах да. Вы неправы. Пункт второй.'); },
      async after(w) {
        const kind = 'Ладно. Формально… это ты с самого начала говорил дело, а не я. Уф. Оказывается, признавать не больно.';
        await say('stuffy', f.polite ? kind : 'Хорошо. Допустим. Гипотетически. Вы… ты прав. Мне надо присесть.', { keep: true });
        await say('stuffy', 'Держи зубчатое ко… шестерню. Её мне принёс старик в синем пальто. Просил спрятать и плакал. Ледяшками.');
        S().gears.a = 1;
        w.host.gain('gear', `Шестерня ${Object.keys(S().gears).length} из 3`);
        await say('me', mine('win'));
        w.host.reload();
      } });
  },
};

const COMMENTS = [['«Первый!»', '(написано первым)'], ['«Раньше было', 'лучше»'], ['«Где пруфы?»', 'Ответов: 0'], ['«Комментарий',
  'удалён»'], ['«Я на Java такое', 'за вечер напишу»'], ['«Кто в 2026', 'читает?»'], ['«Автор не прав,', 'но я не читал»']];
export const mine_ = {
  meta: () => ({ name: 'Шахта «Комментарии»', w: 2300, h: 1180, sky: 'mine', amb: '#6a5f8c', music: 'mine',
    sub: 'Не спускайся ниже третьего ответа' }),
  build(L, s) {
    const M = 'mine';
    L.solid(0, 0, 2300, 150, M); L.solid(0, 0, 24, 1180, M); L.solid(2276, 0, 24, 1180, M);
    L.solid(24, 300, 820, 60, M); L.solid(940, 300, 900, 60, M); L.solid(1930, 300, 346, 60, M); L.solid(120, 580, 900, 60, M);
      L.solid(1110, 580, 1166, 60, M);
    L.solid(24, 860, 1500, 60, M); L.solid(1620, 860, 656, 60, M); L.solid(0, 1100, 2300, 80, M);
    L.ladder(892, 300, 280); L.ladder(1885, 300, 280); L.ladder(1065, 580, 280); L.ladder(72, 580, 280); L.ladder(1572, 860, 240);
    for (const [x, y] of [[844, 300], [1840, 300], [1020, 580], [24, 580], [1524, 860]]) L.plat(x, y, 96, 'plank');
    for (const [x, y, w] of [[400, 500, 110], [620, 456, 110], [1300, 500, 110], [1500, 450, 110], [300, 780, 110], [800, 770, 120],
      [1120, 736, 110], [1800, 780, 110], [600, 1010, 120], [980, 1000, 110]]) L.plat(x, y, w, 'plank');
    L.prop('exit', 66, 300, { c: '#5a3b2c' }); L.door('in', 66, 300, ['town', 'mine'], 'подняться в город');
    for (const [x, y, h] of [[260, 300, 150], [640, 300, 150], [1120, 300, 150], [1620, 300, 150], [260, 580, 220], [760, 580, 220],
      [1420, 580, 220], [1880, 580, 220], [420, 860, 220], [980, 860, 220], [1760, 860, 220], [300, 1100, 180], [900, 1100, 180], [1500,
      1100, 180], [2000, 1100, 180]]) { L.prop('beam', x, y, { h }); L.prop('lantern', x + (h > 150 ? 0 : 60), y - h + 52); }
    [[380, 300], [1300, 300], [500, 580], [1700, 580], [700, 860], [1950, 860], [1200, 1100]].forEach(([x, y], i) => L.prop('board', x, y,
      { t: COMMENTS[i][0], t2: COMMENTS[i][1] }));
    for (const [x, y] of [[1480, 300], [2060, 860], [420, 1100], [2100, 1100]]) L.prop('dislike', x, y);
    for (const [x, y, c] of [[480, 300, 2], [1220, 580, 1], [140, 860, 3], [1380, 860, 2], [640, 1100, 1], [1700, 1100,
      2]]) L.prop('crystal', x, y + 2, { c });
    for (const [x, y, full] of [[760, 300, 1], [1560, 580, 0], [1240, 860, 1], [1040, 1100, 0]]) { L.prop('rail', x, y + 2);
      L.prop('cart', x, y, { full }); }
    L.foe('beetle', 560, 298); L.foe('bat', 700, 180); L.foe('rider', 1300, 298); L.foe('bat', 1540, 180); L.foe('rider', 460, 578);
      L.foe('bat', 700, 400); L.foe('mine', 1240, 578); L.foe('beetle', 1420, 578); L.foe('bat', 1600, 400);
    L.foe('beetle', 520, 858); L.foe('gunner', 1000, 858); L.foe('bat', 1200, 680); L.foe('rider', 1900, 858); L.foe('mine', 1700, 1098);
      L.foe('beetle', 1500, 1098); L.foe('gunner', 1850, 1098); L.foe('bat', 700, 960);
    L.gifts(420, 470, 3, 30, 0); L.gifts(640, 426, 3, 30, 0, 1); L.gifts(1320, 470, 3, 30, 0); L.gifts(320, 750, 3, 30, 0); L.gifts(820,
      740, 3, 30, 0, 1); L.gifts(1140, 706, 3, 28, 0, 3); L.gifts(1990, 270, 6, 28, 0); L.item('gift', 2, 2180, 262);
    L.item('arm', 'salute', 150, 836, { ammo: 6, label: 'Салют-7' }); L.item('arm', 'blower', 2100, 276, { ammo: 130,
      label: 'Снегоуборщик' }); L.item('arm', 'garland', 1850, 750, { ammo: 16, label: 'Гирлянда-разрядник' });
    L.item('use', 'petard', 2220, 836, { label: 'Петарда' }); L.item('use', 'mandarin', 640, 980, { label: 'Мандарин' });
    drift(L, 220, 300); drift(L, 2000, 1100);
    // The cracked wall and the old server room behind it
    L.solid(2030, 360, 30, 220, M, { crack: true, off: !!s.flags.crack, onBreak: (w) => { flag('crack'); w.sfx('secret');
      think('За стеной зелёный свет и писк. Как будто кто-то бесконечно прыгает через кактусы.'); } });
    L.look(1990, 580, () => { S().flags.hint_log = 1; return S()
      .flags.crack ? 'Пролом. Из него дует девяностыми.' : 'Стена треснула. За ней пищит: пик… пик… пик-пик. Нужен хороший взрыв, ' +
      'руками тут не помочь.'; }, { label: 'треснувшая стена', r: 30 });
    L.light(2170, 520, 150, '#cfcfd4', 0.9); L.prop('rack', 2110, 580); L.prop('exit', 2200, 580, { c: '#3a3a52' }); L.door('server',
      2200, 580, ['server', 'in'], 'войти в серверную');
    // Down to the troll
    L.prop('exit', 2200, 1100, { c: '#7d2a44' }); L.door('lair', 2200, 1100, ['lair', 'in'], 'войти в логово'); L.prop('board', 2080,
      1100, { t: 'ТРОЛЛЕЙ', t2: 'НЕ КОРМИТЬ' });
    L.look(700, 860, 'Под досками шахтёрские каски с надписью «модератор». Все сбежали.', { label: 'каски', r: 26 });
  },
};

export const lair = {
  meta: () => ({ name: 'Логово Тролля', w: 880, h: 450, amb: '#6a6090', bg: '#15101c', music: 'mine', sub: '' }),
  start(scene, w) { if (!S().gears.b) w.bosses.push(new Troll(w, 640, 368)); },
  build(L, s) {
    const f = s.flags;
    L.wall(20, 100, 840, 270, 'stone'); L.solid(0, 370, 880, 80, 'mine'); L.solid(0, 0, 880, 100, 'mine'); L.solid(0, 0, 20, 450, 'mine');
      L.solid(860, 0, 20, 450, 'mine');
    L.plat(110, 288, 100, 'plank'); L.plat(670, 288, 100, 'plank'); L.prop('throne', 440, 370); L.prop('monitor', 250, 370);
      L.prop('monitor', 310, 370); L.prop('monitor', 580, 370); L.prop('dislike', 200, 370); L.prop('lantern', 90, 150); L.prop('lantern',
      790, 150);
    drift(L, 90, 370); drift(L, 800, 370);
    L.prop('exit', 50, 370, { c: '#7d2a44' }); L.door('in', 50, 370, ['mine', 'lair'], 'обратно в шахту', { if: () => {
      const b = L.world?.bosses[0]; return !b || !b.shown || b.dead; } });
    L.spot('boss', 60, 370); L.boss = ['lair', 'boss'];
    if (s.gears.b) { L.npc('troll', 560, { sheet: null, y: 370, look: false, verb: 'поговорить с Троллем', talk: () => say('troll',
      'О! Живой человек, и не в капсе. Я теперь отзывы пишу. Хорошие. Три звезды из пяти.'), draw(cx, st, n) {
        const im = bossArt('troll', n.talking ? 'roar' : '');
        cx.save(); cx.translate(n.x, n.y + 2); cx.scale(-1, 1); cx.drawImage(im, -im.width >> 1, -im.height); cx.restore();
      } }); return; }
    L.tip(150, 'Сосульки над головой держатся на честном слове', { y: 240 });
    bossRoom(L, { box: { x0: 22, x1: 858, floor: 370, ceil: 100, spikes: [180, 310, 440, 570, 700] }, zone: [190, 200], gates: [],
      song: 'troll', mmr: 60,
      again(w, b) { b.fed = f.fed; b.hp = b.max = Math.round(b.max / 880 * (f.fed ? 1100 : 880)); return say('troll',
        'О, второй заход! Закреплю этот комментарий.'); },
      async before(w, b) {
        await say('troll', 'ПЕРВЫЙ! А, это ты. Твоя шапка баян, твой стиль вчерашний, а твой MMR я на завтрак ем.', { keep: true });
        const n = await ask('troll', 'Ну? Чего молчишь? Ответить нечего? Ответь! Ну ответь!', ['Сам ты баян!', '(не кормить тролля)']);
        f.fed = n === 0;
        const full = f.fed ? 1100 : 880;
        b.fed = f.fed;
        b.hp = b.max = Math.round(b.max / 880 * full);
        await say('troll', f.fed ? 'ОН ОТВЕТИЛ! ЕДА! ВСЕ СЮДА, ОН ОТВЕЧАЕТ!' : 'Эй. Эй! Так нечестно. Скажи хоть что-нибудь. Ну ' +
          'пожалуйста… Ладно, тогда буду бить. Но без вдохновения.');
      },
      async after(w) {
        await say('troll', 'Слушай… А спасибо, что зашёл. Сюда никто не заходит. Только пишут.', { keep: true });
        await say('troll', 'Шестерню забирай. Дед в синем просил сторожить, говорил: «К тебе никто не сунется». Обидно, но логично.');
        S().gears.b = 1;
        w.host.gain('gear', `Шестерня ${Object.keys(S().gears).length} из 3`);
        await say('me', mine('win'));
        w.host.reload();
      } });
  },
};

export const server = {
  meta: () => ({ name: 'Серверная №1', w: 900, h: 430, amb: '#6f78a8', bg: '#0f1424', music: 'claw', sub: 'Нет подключения к январю' }),
  start(scene, w) { if (!S().memory.log) w.bosses.push(new Rex(w, 740, 348)); },
  build(L, s) {
    L.wall(20, 90, 860, 260, 'server'); L.solid(0, 350, 900, 80, 'server'); L.solid(0, 0, 900, 90, 'server'); L.solid(0, 0, 20, 430,
      'server'); L.solid(880, 0, 20, 430, 'server');
    for (const x of [130, 200, 330, 400, 520, 590, 700, 820]) L.prop('rack', x, 350); L.prop('cables', 270, 150); L.prop('cables', 640,
      150); L.prop('crt', 460, 350);
    L.plat(120, 262, 110, 'metal'); L.plat(640, 262, 110, 'metal'); drift(L, 90, 350);
    L.prop('exit', 50, 350, { c: '#3a3a52' }); L.door('in', 50, 350, ['mine', 'server'], 'обратно в шахту', { if: () => {
      const b = L.world?.bosses[0]; return !b || !b.shown || b.dead; } });
    L.spot('boss', 60, 350); L.boss = ['server', 'boss'];
    if (s.memory.log) { L.look(460, 350, 'На экране динозавр машет лапкой. Коротенькой. Подключение к январю: «ожидание».', {
      label: 'монитор', r: 40 }); return; }
    bossRoom(L, { box: { x0: 22, x1: 878, floor: 350, ceil: 90, guns: ['icicle', 'salute', 'garland', 'skate', 'mandarin'] }, zone: [230,
      200], gates: [], song: 'trex', mmr: 70,
      async before() {
        await say('rex', '«Нет подключения к январю. Попробуйте: проверить кабель, перезагрузить год, победить динозавра».', {
          keep: true });
        if (await ask('rex', '«Нажмите ПРОБЕЛ, чтобы начать».', ['Нажать пробел', 'Не сейчас']) === 1) { await say('me', mine('no'));
          L.world.zones.forEach(z => {
          z.done = false; }); return false; }
        return true;
      },
      async after(w) {
        await say('rex', '«GAME OVER. Вы победили. Обычно бывает наоборот. Распечатываю последний лог…»');
        w.host.remember('log');
        w.host.reload();
      } });
  },
};
