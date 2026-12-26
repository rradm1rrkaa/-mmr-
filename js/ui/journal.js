import { el, windowOf, pic } from './dom.js';
import { item, arm } from './pics.js';
import { goals, S, MEMORIES, MEMORY_IDS, memories, gears } from '../story/state.js';
import { ARMS } from '../data/stuff.js';
import { sfx } from '../core/audio.js';
import { eggsFound } from '../game/eggs.js';

const THINGS = { crowbar: 'Лом бабы Нюры', key: 'Ключ от дома соседа', bag: 'Термосумка Толика', padlock: 'Ключ от навесного замка' };
/** Goals, things and memories. Undiscovered memories show the hint that the world has already given. */
export function openJournal() {
  const s = S();
  sfx('take');
  const things = Object.keys(THINGS).filter(k => s.items[k]);
  windowOf('Журнал', el('div.journal',
    el('section.col', el('h3.lemon', 'Дела'), ...goals().map(([t], i) => el('p', { className: i ? '' : 'mint' },
      `${i ? '•' : '→'} ${t.replace(/[<>]/g, '')}`)),
      el('h3.lemon', 'Вещи'), el('div.row', ...Array.from({ length: 3 }, (_, i) => pic(item('gear',
        i < gears() ? undefined : '#36406b'))), ...things.map(k => el('span.coins', pic(item(k === 'padlock' ? 'key' : k)), THINGS[k]))),
      s.arms.some(Boolean) ? el('div.row', ...s.arms.filter(Boolean).map(a => el('span.coins', pic(arm(a.kind)),
        `${ARMS[a.kind].name} ×${a.ammo}`))) : null,
      el('p.dim', `День ${s.day}. Поражений: ${s.deaths}. Пасхалок: ${eggsFound()}.`)),
    el('section.col', el('h3.lemon', `Воспоминания: ${memories()} из 5`), ...MEMORY_IDS.map(k => el(`div.memo${s.memory[k] ? '.on' : ''}`,
      el('b', s.memory[k] ? MEMORIES[k].name : '???'), el('p', s.memory[k] ? MEMORIES[k].text : (s.flags[`hint_${k}`] || s.day > 1
      || s.flags.tik) ? MEMORIES[k].hint : 'Пока ничего. Смотри по сторонам.'))))),
  { id: 'journal' });
}
