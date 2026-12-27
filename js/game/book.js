import { save, commit } from '../core/save.js';
import { HEROES } from '../data/heroes.js';
import { HATS, PETS, BOARDS, SHOES } from '../data/stuff.js';
import { STEP } from './loot.js';

const size = o => Object.keys(o || {}).length;
const boss = place => s => s.book.bosses[place] || 0, end = kind => s => Math.min(1, s.endings[kind] || 0);
export const GROUPS = { story: 'История', modes: 'Режимы', things: 'Коллекция', secret: 'Мелочи жизни' };
/** Everything there is to do in the game: id, group, name, what to do, how much is done and how much is needed. */
const list = [
  ['out', 'story', 'Доброе утро', 'Проснись и выйди на улицу', s => s.book.places.town, 1],
  ['stuffy', 'story', 'Источник найден', 'Победи Снеговика-душнилу в архиве', boss('archive'), 1],
  ['troll', 'story', 'Комментарий удалён', 'Победи Тролля на дне шахты', boss('lair'), 1],
  ['rex', 'story', 'Нажмите пробел', 'Найди серверную и победи T-Rex', boss('server'), 1],
  ['cellar', 'story', 'Что в подвале?', 'Проберись в подвал соседа', s => s.book.places.cellar, 1],
  ['ded', 'story', 'По-соседски', 'Победи Деда Отмороза на крыше башни', boss('roof'), 1],
  ['memory', 'story', 'Город вспомнил', 'Собери пять воспоминаний', s => size(s.book.memories), 5],
  ['places', 'story', 'Все адреса', 'Побывай во всех местах города', s => size(s.book.places), 13],
  ['january', 'story', 'Январь', 'Запусти часы', end('january'), 1],
  ['loop', 'story', 'Вечное 31-е', 'Оставь всё как есть', end('loop'), 1],
  ['remember', 'story', 'Первое января', 'Покажи деду всё, что город забыл', end('remember'), 1],
  ['run1', 'modes', 'Разминка', 'Пробеги в раннере 500 м', s => s.runner.best, 500],
  ['run2', 'modes', 'Марафон в валенках', 'Пробеги в раннере 2000 м', s => s.runner.best, 2000],
  ['claw1', 'modes', 'Цепкие лапы', 'Достань приз из хватайки', s => s.claw.wins, 1],
  ['claw2', 'modes', 'Гроза автоматов', 'Достань из хватайки 10 призов', s => s.claw.wins, 10],
  ['tree1', 'modes', 'Ёлка, держись', 'Отбей 3 волны в обороне ёлки', s => s.net.best, 3],
  ['tree2', 'modes', 'Ёлка стоит', 'Отбей все 8 волн', s => s.net.best, 8],
  ['press', 'modes', 'Жму не себя', 'Пожми в зале 70 кг', s => s.gym.best, 70],
  ['belt', 'modes', 'Не вылетел', 'Разгонись на дорожке до 13 км/ч', s => s.gym.run, 13],
  ['heroes', 'things', 'Вся компания', 'Собери всех героев', s => size(s.heroes), size(HEROES)],
  ['hats', 'things', 'Шляпный салон', 'Собери все шапки', s => size(s.hats), size(HATS)],
  ['pets', 'things', 'Живой уголок', 'Собери всех питомцев', s => size(s.pets), size(PETS)],
  ['boards', 'things', 'Четыре доски', 'Собери все сноуборды', s => size(s.boards), size(BOARDS)],
  ['shoes', 'things', 'Есть в чём ходить', 'Собери всю обувь', s => size(s.shoes), size(SHOES)],
  ['crates', 'things', 'Распаковка', 'Открой 25 ящиков', s => s.opened, 25],
  ['pass1', 'things', 'Пасс: треть пути', 'Дойди до 10 уровня батл-пасса', s => Math.floor(s.earned / STEP), 10],
  ['pass2', 'things', 'Пасс закрыт', 'Дойди до 30 уровня батл-пасса', s => Math.floor(s.earned / STEP), 30],
  ['gifts', 'things', 'Мешок без дна', 'Собери 2000 подарков', s => s.stats.gifts, 2000],
  ['kills1', 'secret', 'Снежный бой', 'Победи 50 врагов', s => s.stats.kills, 50],
  ['kills2', 'secret', 'Гроза сугробов', 'Победи 400 врагов', s => s.stats.kills, 400],
  ['slides', 'secret', 'С ветерком', 'Проскользи 50 раз', s => s.stats.slides, 50],
  ['jumps', 'secret', 'Прыг-скок', 'Подпрыгни 1000 раз', s => s.stats.jumps, 1000],
  ['talks', 'secret', 'Душа компании', 'Заведи 60 разговоров и дел', s => s.stats.talks, 60],
  ['hours', 'secret', 'Два часа 31 декабря', 'Наиграй 2 часа', s => s.played, 7200],
  ['egg1', 'secret', 'Что-то нашлось', 'Найди пасхалку', s => size(s.eggs), 1],
  ['egg6', 'secret', 'Пасхальный декабрь', 'Найди все шесть пасхалок', s => size(s.eggs), 6],
];
export const FEATS = list.map(([id, group, name, about, now, need]) => ({ id, group, name, about, now, need }));

/** From 0 to 1. What was once done stays done, even if the rating or the wardrobe is emptied later. */
export const done = f => !!save.book.feats[f.id];
export const part = f => (done(f) ? 1 : Math.max(0, Math.min(1, (f.now(save) || 0) / f.need)));
/** Every line of the book weighs the same, half-done ones count by their share; a hundred appears only when all are done. */
export function percent(group = '') {
  const l = FEATS.filter(f => !group || f.group === group), sum = l.reduce((n, f) => n + part(f), 0) / l.length;
  return l.every(done) ? 100 : Math.min(99, Math.floor(sum * 100));
}
/** Returns the lines that have just been finished. */
export function look() {
  const news = FEATS.filter(f => !done(f) && (f.now(save) || 0) >= f.need);
  for (const f of news) { save.book.feats[f.id] = 1; save.book.unread++; }
  if (news.length) commit();
  return news;
}
/** Saves older than the book: what is known from the story and the endings is written down at once and without fanfares. */
export function catchUp() {
  const b = save.book, s = save.story;
  if (size(save.endings)) for (const k of ['archive', 'lair', 'roof']) b.bosses[k] = 1;
  if (save.endings.remember) for (const k of ['photo', 'drawing', 'paper', 'letter', 'log']) b.memories[k] = 1;
  if (s && !s.tour) {
    if (s.gears?.a) b.bosses.archive = 1;
    if (s.gears?.b) b.bosses.lair = 1;
    if (s.flags?.dedDown) b.bosses.roof = 1;
    for (const k of Object.keys(s.memory || {})) if (s.memory[k]) b.memories[k] = 1;
    if (s.gears?.c || s.flags?.cellar) b.places.cellar = 1;
    if (s.place) b.places[s.place] = 1;
  }
  if (size(save.endings)) for (const k of ['home', 'town', 'forest', 'archive', 'mine', 'lair', 'house', 'cellar', 'tower',
    'roof']) b.places[k] = 1;
  if (b.memories.log) { b.bosses.server = 1; b.places.server = 1; }
  if (b.memories.drawing) b.places.cave = 1;
  const old = b.unread;
  look();
  b.unread = old;
}
