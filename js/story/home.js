import { say, ask, think, paper, mine } from '../ui/talk.js';
import { flag, S } from './state.js';
import { save } from '../core/save.js';

const NOTES = [
  ['Ты уже просыпался. Не верь часам.', '(Почерк твой. Ты этого не писал. Или писал?)'],
  ['Второй раз? Третий? Я сбился. Часовщик помнит, спроси его.', 'P.S. Мандарины на столе настоящие.'],
  ['Сосед не злой. Кажется. Проверь ещё раз.', '(Ниже зачёркнуто: «проверил, лучше не надо»)'],
  ['Почему я всё время смотрю на ковёр?', '(Буквы кривые. Писал явно в спешке.)'],
  ['Если читаешь это, значит, вчера опять не вышло. Сегодня выйдет.', '(Рядом нарисован пингвин. Он показывает большой ласт.)'],
];
const TV = [
  '«С вами утренние новости. Сегодня 31 декабря, и синоптики обещают… 31 декабря».',
  '«Сегодня 31 декабря. Кажется, я это уже говорила. Кажется, я в этом же платье».',
  '«Главная новость: новостей нет. Четыреста с лишним дней подряд. Не знаю, почему я сказала „четыреста“».',
  '«Ведущая вяжет шарф. Шарф уже не помещается в кадр. Прогноз: снег».',
  '«Если вы меня слышите, позвоните в студию. Мне кажется, из нас двоих телевизор — я».',
];

export default {
  meta: () => ({ name: 'Дом', w: 960, h: 350, sky: 'town', skyY: 60, amb: '#8f84a8', bg: '#15131f', music: 'home', time: true,
    floor: 290 }),
  /** At home nobody shoots, but everything the hero owns stays in sight. */
  start(scene, w) { w.peace = w.calm = w.armed = true; },
  build(L, s) {
    const f = s.flags, floor = 290;
    L.wall(20, 78, 470, 212, 'paper').wall(490, 78, 450, 212, 'kitchen');
    L.solid(0, floor, 960, 60, 'wood'); L.solid(0, 0, 960, 78, 'darkwood', { ghost: true }); L.solid(0, 62, 20, 290, 'darkwood');
      L.solid(940,
      62, 20, 290, 'darkwood');
    L.prop('roof', 480, 82, { z: 1 });
    L.prop('garland', 130, 120, { w: 200 }); L.prop('garland', 372, 120, { w: 216 }); L.prop('garland', 620, 120, { w: 220 });
      L.prop('garland', 838,
      120, { w: 190 });
    L.prop('ceiling', 200, 112); L.prop('ceiling', 700, 112);
    L.prop('window', 250, 206); L.prop('radiator', 250, floor);
    L.prop('bed', 92, floor); L.prop('nightstand', 176, floor, { ring: f.woke ? 0 : 1 });
    L.prop('poster', 160, 190, { t: 'MMR' }); L.prop('bookshelf', 340, 186); L.prop('desk', 338, floor); L.prop('wardrobe', 442, floor);
    const rug = L.prop('carpet', 566, 210); if (f.rug) { L.prop('hole', 566, 198, { z: 0 }); rug.y += 74; rug.z = 1; }
    L.prop('tv', 566, floor); L.prop('table', 668, floor); L.prop('chair', 730, floor, { flip: true });
    L.prop('wallclock', 668, 168); L.prop('stove', 782, floor); L.prop('fridge', 842, floor); L.prop('window', 750, 206); L.prop('exit',
      908, floor);
    L.spot('bed', 104, floor).spot('alarm', 176, floor).spot('fridge', 842, floor);

    L.use(176, floor, f.woke ? 'будильник' : 'выключить будильник', async (w) => {
      if (!f.woke) { flag('woke'); w.sfx('lock'); w.level.props.find(p => p.name === 'nightstand').o.ring = 0; await say('me',
        mine('wake')); await think('6:30. 31 декабря. За окном темно, а у соседа уже горит подвал.');
        } else await think('Будильник заведён на 6:30. Крутишь стрелки, а они возвращаются назад.');
    });
    L.use(842, floor, 'прочитать записку', async () => {
      await paper('Записка на холодильнике', NOTES[Math.min(s.day, NOTES.length) - 1]);
      if (!f.note) { flag('note'); await say('me', s.day === 1 ? 'Почерк мой. Чернила свежие. А я этого не писал.' : mine('loop')); }
    });
    L.look(250, floor, () => ['Сосед опять тащит в подвал лёд. На улице минус двадцать. Зачем ему ещё лёд?',
      'У соседа во дворе на верёвке пальто. Синее, а подкладка красная. С белым мехом.',
      'В подвальном окне соседа мелькнуло что-то маленькое и голубое.'][(s.day - 1) % 3], { label: 'выглянуть в окно' });
    L.look(566, floor, TV[(s.day - 1) % TV.length], { label: 'посмотреть новости', r: 24 });
    if (!s.memory.photo) L.use(620, floor, 'ковёр на стене', async (w) => {
      if (!f.rugLook) { flag('rugLook'); flag('hint_photo'); await think('Ковёр колышется. Окно закрыто, дверь закрыта, а он колышется.');
        return; }
      if (await ask('me', 'За ковром сквозит. Это не ковёр, это крышка.', ['Отодвинуть ковёр', 'Оставить: бабушка расстроится']) === 0) {
        flag('rug'); w.sfx('creak'); w.host.remember('photo'); w.host.reload(); }
    }, { r: 26 }); else L.look(620, floor, 'Тайник пуст. Ковёр обиженно лежит на полу.', { label: 'тайник', r: 26 });
    L.use(338, floor, 'включить mmr.exe', async (w) => {
      if (await ask('me', 'На рабочем столе один ярлык: mmr.exe. «Классический раннер. Рекорд: ' + Math.round(save.runner.best) + ' м».',
        ['Запустить', 'Потом']) === 0) w.host.runnerInside();
    });
    L.use(442, floor, 'открыть шкафчик', w => w.host.locker());
    if (!s.today.fruit) L.use(668, floor, 'взять мандарин', w => { s.today.fruit = 1; w.bag.mandarin = (w.bag.mandarin || 0) + 1;
      w.sfx('take'); w.host.reloadUses(); return think('Мандарин. По одному в день, как витамины и надежда.'); }, { r: 24 });
    L.look(782, floor, () => { S().flags.hint_photo = 1;
      return 'Чайник тёплый. Кто-то ставил его до тебя. И сквозит откуда-то: окно закрыто, а ковёр на стене шевелится.'; }, {
      label: 'чайник', r: 22 });
    L.look(92, floor, s.day === 1 ? 'Кровать ещё тёплая. Соблазнительно, но сюжет сам себя не пройдёт.' : `Просыпаешься тут уже ` +
      `${s.day}-й раз. Матрас помнит больше, чем ты.`, { label: 'кровать', r: 24, if: () => !!S().flags.woke });
    // The first morning teaches two things; the door waits until both are done.
    const ready = () => !!S().flags.woke && !!S().flags.note;
    L.door('door', 908, floor, ['town', 'home'], 'выйти на улицу', { if: ready });
    L.use(908, floor, 'выйти на улицу', () => think(S()
      .flags.woke ? 'На холодильнике записка. Почерк мой. Сначала прочитать.' : 'Будильник орёт ' +
      'на весь дом. Сначала выключить его.'), { if: () => !ready(), r: 30 });
    L.tip(150, 'Ходить: A D или стрелки. Дойди до будильника и нажми {use}', { if: () => !S().flags.woke,
      touch: 'Веди пальцем слева. Дойди до будильника и жми {use}', pad: 'Ходить: левый стик. Дойди до будильника и нажми {use}' });
    L.tip(330, 'Прыжок: {jump}, рывок: {dash}. Записка на холодильнике справа', { r: 260, if: () => S().flags.woke && !S().flags.note,
      });
    L.tip(800, 'Холодильник смотрит на тебя. {use}', { if: () => S().flags.woke && !S().flags.note });
  },
};
