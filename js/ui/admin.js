import { el, btn, fill, ui, windowOf } from './dom.js';
import { app, goto } from '../core/app.js';
import { save, commit, isAdmin } from '../core/save.js';
import { ownAll, ownNothing, startTour, topUp } from '../game/admin.js';
import { newStory, openState } from '../story/state.js';
import { PLACES } from '../story/places.js';
import { startFight } from '../story/arena.js';
import { ENDINGS, finale } from '../story/ending.js';
import { story } from '../story/scene.js';
import { talk } from './talk.js';
import { sfx } from '../core/audio.js';

/** The remote control of the presenter: any boss, any scene, any place, one click away. */
export const BOSSES = {
  archive: ['Снеговик-душнила', s => { delete s.gears.a; }], lair: ['Тролль из комментов', s => { delete s.gears.b; }],
  server: ['T-Rex', s => { delete s.memory.log; }], roof: ['Дед Отмороз', () => {}],
};
const early = (...flags) => Object.assign(newStory(), { hour: 9, flags: Object.fromEntries(flags.map(f => [f, true])) });
const SCENES = {
  wake: ['Первое утро', () => [Object.assign(newStory(), { place: 'home', spot: 'bed' })]],
  ice: ['Сосед несёт лёд', () => [Object.assign(early('woke', 'note'), { place: 'town', spot: 'home' })]],
  tik: ['Знакомство с часовщиком', () => [Object.assign(early('woke', 'note', 'sawDed'), { place: 'town', spot: 'tik' }), 'tik']],
  nyura: ['Баба Нюра ищет кота', () => [Object.assign(early('woke', 'note', 'sawDed', 'tik'), { place: 'town', spot: 'nyura' }), 'nyura']],
  cat: ['Кот Шлёпа в пещере', () => [Object.assign(early('woke', 'note', 'sawDed', 'tik', 'nyura'), { place: 'cave', spot: 'cat' }),
    'floppa']],
  tolik: ['Курьер Толик и лёд', () => [Object.assign(early('woke', 'note', 'sawDed', 'tik'), { place: 'town', spot: 'tolik' }), 'tolik']],
  snegur: ['Снегурочка в подвале', () => { const s = openState(); delete s.gears.c; return [Object.assign(s, { place: 'cellar',
    spot: 'snegur' }), 'snegur']; }],
};
async function enter(s) {
  ui.clear();
  startTour(s);
  await goto('story');
  return story.world;
}
export async function toBoss(place, quick) {
  const s = openState();
  BOSSES[place][1](s);
  const w = await enter(Object.assign(s, { place, spot: 'boss' })), box = w.level.arena;
  Object.assign(w.me, { x: box.x0 + 130, y: box.floor - 1, dir: 1 });
  w.camera(0);
  for (const z of w.zones) z.in = z.done = true; // the zone at the door must not begin the same fight again
  startFight(w, quick);
}
export async function toScene(id) {
  const [s, who] = SCENES[id][1](), w = await enter(s), n = who && w.npcs.find(q => q.id === who);
  if (!n) return;
  Object.assign(w.me, { x: n.x - 46, dir: 1 });
  w.camera(0);
  story.run(() => n.talk(w, w.me));
}
export async function toEnding(kind) {
  const s = openState();
  s.flags.dedDown = true;
  await enter(Object.assign(s, { place: 'roof', spot: 'boss' }));
  await story.run(() => finale(story, kind));
}
export const toPlace = place => enter(Object.assign(openState(), { place, spot: 'in' }));

export function openAdmin(back) {
  if (!isAdmin() || ui.has('admin') || talk.busy || story.running) return;
  const body = el('div.col'), me = () => (app.name === 'story' || app.name === 'runner' ? app.scene.world?.me : null);
  const part = (title, ...kids) => el('div.col.line', el('b.lemon', title), ...kids);
  const act = (name, fn, cls = '') => btn(name, () => { fn(); commit(); sfx('ok'); render(); }, cls);
  function render() {
    const h = me();
    fill(body,
      part('Бой с боссом', ...Object.entries(BOSSES).map(([id, [name]]) => el('div.row', el('span', { style: { flex: '1 1 200px' } }, name),
        btn('Сразу в бой', () => toBoss(id, true), 'go'), btn('Со сценой', () => toBoss(id, false))))),
      part('Сцены', el('div.row', ...Object.entries(SCENES).map(([id, [name]]) => btn(name, () => toScene(id))))),
      part('Концовки', el('div.row', ...Object.entries(ENDINGS).map(([id, e]) => btn(e.name, () => toEnding(id), 'warm')))),
      part('Перейти в любое место', el('div.row', ...Object.entries(PLACES).map(([id, p]) => btn(p.meta(openState()).name,
        () => toPlace(id), 'quiet')))),
      part('Герой', el('div.row', act(`Неуязвимость: ${save.god ? 'да' : 'нет'}`, () => { save.god = !save.god; }, save.god ? 'go' : ''),
        h ? act('Оставить полсердца', () => { h.hp = 20; h.hitAt = h.world.t; }) : null, h ? act('Полное здоровье', () => {
          h.hp = h.maxHp; }) : null,
        h ? act('Зарядить приём', () => { h.ultK = 100; }) : null)),
      part('Кошелёк и вещи', el('div.row', act('Пополнить до 999 999 999', topUp), act('Открыть все вещи', ownAll),
        act('Убрать все вещи', ownNothing)), el('p.dim',
          'Убери вещи, чтобы показать ящики и покупки с нуля. Проценты в книжке останутся.')),
      el('p.dim', 'Твоя собственная история не пропадёт: она вернётся, как только выйдешь в меню. Пульт открывается и клавишей F2.'));
  }
  render();
  windowOf('Пульт показа', body, { back, id: 'admin' });
}
addEventListener('keydown', e => {
  if (e.code !== 'F2' || !isAdmin()) return;
  e.preventDefault();
  if (['title', 'story', 'runner'].includes(app.name)) openAdmin();
});
