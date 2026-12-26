import { el, windowOf } from './dom.js';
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
    })), el('p.mint', isSnowDay() ? 'Сегодня как раз такой день. Беги!' : 'Сегодня обычный день. Снег копит силы.')), { back,
      id: 'calendar' });
}
