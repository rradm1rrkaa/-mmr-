import { el, btn, windowOf } from './dom.js';
import { snowGift, snowWaits } from '../game/loot.js';
import { sfx } from '../core/audio.js';
import { clock, isSnowDay, weekOf, DAY } from '../data/calendar.js';

const NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export function openCalendar(back) {
  const today = clock.today(), first = weekOf(today) * 7 - 3;
  windowOf('День снега', el('div.col', el('p',
    'Три дня в неделю, у всех одновременно: подарки и бонусы ×2, MMR ×5. Дни считаются по дате, никакой случайности.'),
    el('div.cal', ...NAMES.map(n => el('b.dim', n)), ...Array.from({ length: 28 }, (_, i) => {
      const d = first + i, on = isSnowDay(d);
      return el(`div.day${on ? '.on' : ''}${d === today ? '.now' : ''}${d < today ? '.past' : ''}`, el('span', String(new Date(d * DAY)
        .getUTCDate())), on ? el('small', 'снег') : null);
    })), el('p.mint', isSnowDay() ? 'Сегодня как раз такой день. Беги!' : 'Сегодня обычный день. Снег копит силы.'),
    snowWaits() ? btn('Забрать подарок дня: ящик и два жетона', e => {
      if (snowGift()) sfx('quest');
      e.currentTarget.replaceWith(el('p.mint', 'Забрано! Ящик ждёт в меню.'));
    }, 'go', { 'data-first': '' }) : null), { back,
      id: 'calendar' });
}
