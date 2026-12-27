import { save } from '../core/save.js';
import { plural } from '../core/util.js';

export const START = 6.5, EDGE = 23.8;
export const newStory = () => ({
  day: 1, hour: START, place: 'home', spot: 'bed', flags: {}, items: {}, memory: {}, gears: {}, arms: [], hp: 0, ult: 40, today: {},
    deaths: 0, lastWhy: '',
  nb: { caught: 0, traps: [], routes: { door: 0, attic: 0, hole: 0 }, wary: 0 }, ending: '',
});
/** The story with every door open and every errand done except the last choice: the presenter jumps from here to any place. */
export const openState = () => {
  const s = newStory(), yes = list => Object.fromEntries(list.split(' ').map(k => [k, true]));
  return Object.assign(s, { day: 7, hour: 9, place: 'town', spot: 'tik', ult: 100, cur: 1, items: { crowbar: 1, key: 1 },
    gears: { a: 1, b: 1, c: 1 }, memory: { photo: 1, drawing: 1, paper: 1, letter: 1, log: 1 }, today: { gun: 1 },
    arms: [{ kind: 'salute', ammo: 12 }, { kind: 'garland', ammo: 32 }],
    flags: { ...yes('woke note sawDed tik gena kid nyura tolik gym catFound mine crack hole house houseTip cellar l1 l2 l3 promise rug ' +
      'rugLook '
      + 'tower hands scooped hint_photo hint_drawing hint_paper hint_letter hint_log hint_key hint_code'), gun: 'mandarin' } });
};
let idle = null;
/** Before the first launch of the story the title still draws the town, so there is always some state to read. */
export const S = () => save.story || (idle ||= newStory());
/** How many times this day has already been lived: one number for everybody who counts. */
export const nth = () => 412 + S().day;
export const days = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
export const flag = (k, v = true) => { S().flags[k] = v; };

export const MEMORIES = {
  photo: { name: 'Фото из-за ковра',
    text: 'Двор, сугробы. Сосед в красной шубе держит за руку девочку в голубом. На обороте: «31 декабря. Наконец-то вместе».',
    hint: 'Дома что-то сквозит из-за ковра, хотя окно закрыто.' },
  drawing: { name: 'Рисунок из пещеры', text: 'Мелом: дед, девочка и ёлка до неба. Подпись печатными буквами: «Я И ДЕДА. НЕ ЗАБЫВАЙТЕ».',
    hint: 'В пещере одна стена ненастоящая. Кот точил об неё когти.' },
  paper: { name: 'Газета с крыши',
    text: '«Снегурочка снова растает в полночь. Дед Мороз отказался от комментариев и заперся в башне». Дата: 31 декабря. Год замазан.',
    hint: 'Митя видел, как газету унесло на крышу панельки.' },
  letter: { name: 'Письмо с чердака',
    text: '«Внученька. Каждый год ты уходишь с двенадцатым ударом. В этот раз ударов не будет. Прости. Д. М.»',
    hint: 'Сосед бормочет про письмо, которое нельзя перечитывать. Оно на чердаке.' },
  log: { name: 'Лог из серверной',
    text: '«01.01 00:00 ОШИБКА: нет подключения к январю. Причина: пользователь ded_m0roz удалил 3 шестерни. Комментарий: она не ' +
      'должна растаять».', hint: 'Стена в шахте треснула, и за ней пищит что-то восьмибитное.' },
};
export const MEMORY_IDS = Object.keys(MEMORIES);
export const memories = () => MEMORY_IDS.filter(k => S().memory[k]).length;
export const gears = () => Object.keys(S().gears).length;

/** Every open errand: [text for the HUD, place, spot], the first one is shown on screen. */
export function goals() {
  const s = S(), f = s.flags, i = s.items, g = s.gears, list = [];
  if (!f.woke) return [['Выключи <будильник>', 'home', 'alarm']];
  if (!f.note) return [['Что за <записка> на холодильнике?', 'home', 'fridge']];
  if (!f.tik) return [['Найди <часовщика> у башни', 'town', 'tik']];
  if (f.dedDown) return [['Реши судьбу часов у <механизма>', 'roof', 'in']];
  if (gears() >= 3 && s.place === 'roof') return [['Останови <соседа>', 'roof', 'boss']];
  if (gears() >= 3) return [[f.tower ? 'Поднимись на <крышу башни>' : 'Верни шестерни в <башню>', f.tower ? 'tower' : 'town',
    f.tower ? 'up' : 'tower']];
  if (!g.a) list.push([s.place === 'archive' ? 'Найди <архивариуса>: первая шестерня' : 'Архив за <лесом>: первая шестерня', 'archive',
    'hall']);
  if (!g.b) {
    if (i.crowbar) list.push([f.mine ? 'Спустись на дно <шахты>: вторая шестерня' : 'Открой ломом <шахту>: вторая шестерня',
      f.mine ? 'mine' : 'town', f.mine ? 'lair' : 'mine']);
    else if (f.catFound) list.push(['Верни кота <бабе Нюре>', 'town', 'nyura']);
    else if (f.nyura) list.push(['Найди кота Шлёпу: <светящаяся пещера> в лесу', 'cave', 'cat']);
    else list.push(['Поговори с <бабой Нюрой> у панельки', 'town', 'nyura']);
  }
  if (!g.c) {
    if (f.cellar) list.push(['Поговори с той, кто живёт в <подвале>', 'cellar', 'snegur']);
    else if (f.house) list.push(['Проберись в <подвал> соседа', 'house', 'cellar']);
    else if (i.key) list.push(['Зайди к <соседу>, пока он не видит', 'town', 'house']);
    else if (i.bag) list.push(['Отдай термосумку <Толику>', 'town', 'tolik']);
    else if (f.tolik) list.push(['Сними термосумку с <деревьев> в лесу', 'forest', 'bag']);
    else list.push(['Спроси курьера <Толика> про соседа', 'town', 'tolik']);
  }
  return list;
}
/** Which places touch each other: used by the arrow that leads to the goal. */
const NEXT = { home: ['town'], town: ['home', 'forest', 'mine', 'house', 'tower', 'gym'], forest: ['town', 'cave', 'archive'],
  cave: ['forest'], archive: ['forest'],
  mine: ['town', 'lair', 'server'], lair: ['mine'], server: ['mine'], house: ['town', 'cellar'], cellar: ['house'], tower: ['town',
    'roof'], roof: ['tower'], gym: ['town'] };
export function firstStep(from, to) {
  if (from === to) return to;
  const queue = [[from, null]], seen = new Set([from]);
  while (queue.length) {
    const [at, first] = queue.shift();
    for (const n of NEXT[at] || []) {
      if (n === to) return first || n;
      if (!seen.has(n)) { seen.add(n); queue.push([n, first || n]); }
    }
  }
  return null;
}
