import { say, talk } from '../ui/talk.js';
import { S } from './state.js';
import { save, commit } from '../core/save.js';
import { app, goto } from '../core/app.js';
import { ui, el, btn } from '../ui/dom.js';
import { hud } from '../ui/hud.js';
import { sfx } from '../core/audio.js';
import { play } from '../core/music.js';
import { earn } from '../game/progress.js';
import { rnd, pick, TAU } from '../core/util.js';
import { HEROES } from '../data/heroes.js';
import { C } from '../art/palette.js';

export const ENDINGS = {
  january: { name: 'Январь', text: 'Город проснулся. Каждую зиму кто-то лепит у башни снежную девочку. Никто не помнит почему, но ' +
    'никто и не спорит.' },
  loop: { name: 'Вечное 31-е', text: 'Ещё один день. Потом ещё один. Записка на холодильнике, кстати, твоя.' },
  remember: { name: 'Первое января',
    text: 'Никто не растаял. Снегурочек зовут по имени, и тогда они остаются. Дед Мороз вышел на работу, олени вышли из отпуска.' },
};
const wait = (w, t) => (app.manual ? Promise.resolve() : new Promise(ok => w.later(t, ok)));
const M = { name: 'Дед Мороз' };

/** The last scene plays in the real town square with everybody who lives there. */
export async function finale(scene, kind) {
  const s = S();
  save.fork = JSON.parse(JSON.stringify(s)); // the point of the choice stays: the other endings are one button away
  s.ending = kind;
  commit();
  if (kind === 'loop') await loop(scene); else await square(scene, kind);
  const first = !save.endings[kind];
  save.endings[kind] = (save.endings[kind] || 0) + 1;
  if (first) { save.heroBox++; earn(150, 'концовка'); }
  const days = s.day;
  save.story = null;
  commit();
  await card(kind, first, days);
}
async function square(scene, kind) {
  scene.go('town', 'tower', true);
  const w = scene.world, stay = kind === 'remember', G = 640;
  w.peace = w.calm = w.peaceful = true;
  w.level.time = false; w.level.uses = w.uses = []; w.level.tips = []; w.foes = []; w.items = [];
  w.level.hour = 23.9;
  hud.hide();
  play('end');
  const people = [['tik', 2440], ['nyura', 2150], ['tolik', 2080], ['kid', 2330], ['streamer', 2010], ['janitor', 2500], ['floppa', 2190]];
  w.npcs = w.npcs.filter(n => n.id === 'gennady');
  for (const [id, x] of people) w.npcs.push(w.makeNpc({ id, x, y: G }));
  const girl = w.makeNpc({ id: 'snegur', x: 2270, y: G, look: false, dir: 1 }), ded = w.makeNpc({ id: 'ded', sheet: 'moroz', x: 2394,
    y: G, look: false, dir: -1 });
  w.npcs.push(girl, ded);
  Object.assign(w.me, { x: 2230, y: G, dir: 1 });
  w.camTo = { x: 2270, y: G, dir: 1 };
  w.camera(0);
  w.level.draw = () => { if (w.level.hour < 1 && Math.random() < 0.05) firework(w); };
  const T = (who, text, o = {}) => { const n = w.npcs.find(q => q.id === who); if (n) n.talking = true; return say(who, text, o)
    .then(() => { if (n) n.talking = false; }); };
  if (stay) {
    await T('nyura', 'Внучка… Снегурочка! Господи, я же ей варежки вязала. Каждый год!');
    await T('tolik', 'Так это она пела! А я думал, холодильник.');
    await T('kid', 'Я ей письма писал! Ей и деду! Рука помнила, а я нет!');
    await T('janitor', 'Маленькие следы рядом с большими. Вот оно что. А я мёл, дурак.');
    await T('tik', 'Дед Мороз. Вот кем он работал. Двадцать лет знаю человека, а профессию забыл.');
    await T('gennady', 'Я всегда помнил. Но меня никто не спрашивал. Обычно спрашивают только цену.');
  } else await T('tik', 'Пошли. Слышите? Пошли! Я уж забыл, как это звучит.');
  for (let i = 0; i < 4; i++) { sfx('gong'); w.shake(0.25); await wait(w, 0.9); }
  w.level.hour = 0.02;
  sfx('crowd');
  if (stay) {
    await T('snegur', 'Двенадцать. Деда… я считала. Двенадцать. А я тут.');
    await T('ded', 'Тут. (Дед Мороз ощупывает её варежку, как будто проверяет подарок.) Тут!', M);
    for (let i = 0; i < 40 && !app.manual; i++) { w.level.hour = 0.02 + i * 0.2; await wait(w, 0.1); }
    w.level.hour = 8.2;
    await T('snegur', 'Смотри, деда. Это же завтра.');
    await T('floppa', 'Мр.', { name: 'Шлёпа' });
  } else {
    await T('snegur', 'Снег первого января… Он такой же. Но он уже завтрашний.');
    await T('snegur', 'Не плачь, деда. Ты меня проводил. Как обещал.');
    for (let i = 0; i <= 10; i++) { girl.alpha = 1 - i / 10; if (i % 2) w.puff(girl.x, girl.y - 40, 8, '#bfe3ff', 60); await wait(w,
      0.14); }
    girl.away = true;
    await T('ded', 'Проводил…', M);
    await T('kid', 'А кто это был?');
    await T('nyura', 'Не помню, милок. А плачу почему-то.');
  }
  await say('me', stay ? 'С Новым годом. Наконец-то с новым.' : 'С Новым годом. Правда, с новым.');
}
async function loop(scene) {
  scene.newDay();
  hud.hide();
  const w = scene.world;
  w.peaceful = true;
  play('home');
  sfx('alarm');
  await say('me', '6:30. 31 декабря. Это был мой выбор. Кажется.');
  w.me.x = 842;
  w.camera(0);
  await say('me', 'Надо записать, пока помню. (Ты берёшь стикер и пишешь: «Ты уже просыпался. Не верь часам».)');
  await say('me', 'Почерк мой. Чернила свежие. А, ну да.');
}
function firework(w) {
  const x = 2000 + rnd(560), y = 300 + rnd(120), c = pick([C.lemon, '#ff8ae0', C.mint, '#5aa7f2', '#ff9a4a']);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, v = rnd(70, 130); w.bit(x, y, Math.cos(a) * v, Math.sin(a) * v, c, rnd(0.7, 1.3),
    2, 60); }
  w.sfx('boom', x, 1.5, 0.25);
}
function card(kind, first, days) {
  const e = ENDINGS[kind], n = Object.keys(save.endings).length;
  if (talk.auto) { talk.log.push(`ending: ${kind}`); return goto('title'); }
  return new Promise(ok => {
    const end = () => { ui.hide(s); ok(goto('title')); };
    const node = el('div.screen', el('div.panel.snowy.col', { style: { width: 'min(720px, 100%)', textAlign: 'center' } }, el('p.dim',
      `Концовка ${n} из 3`), el('h1.lemon', e.name), el('p', e.text),
      el('p.dim', `Дней прожито: ${days}. Герой: ${HEROES[save.hero].name}.`), first ? el('p.mint', 'Награда: ящик героев и MMR.') : null,
        n < 3 ? el('p', 'У этой истории есть и другие финалы: кнопка «Другая концовка» в меню вернёт к выбору.') : el('p.mint',
        'Ты видел все три финала. Геннадий аплодирует. Одним ластом.'), btn('В меню', end, 'go', { 'data-first': '' })));
    const s = ui.show(node, { id: 'ending', back: end });
  });
}
