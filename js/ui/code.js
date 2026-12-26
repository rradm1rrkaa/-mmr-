import { el, btn, ui } from './dom.js';
import { talk } from './talk.js';
import { sfx } from '../core/audio.js';

/** A four-digit lock. Resolves to true when the code is right, false when the player walks away. */
export function codeLock(answer) {
  if (talk.auto) return Promise.resolve(talk.auto([answer, 'уйти'], 'code') === 0);
  return new Promise(done => {
    const digits = [0, 0, 0, 0], cells = digits.map(() => el('b')), note = el('p.dim', 'Четыре цифры. Кнопки ледяные.');
    const draw = () => cells.forEach((c, i) => { c.textContent = digits[i]; });
    const end = v => { ui.hide(s); done(v); };
    const turn = (i, d) => { digits[i] = (digits[i] + d + 10) % 10; sfx('spin'); draw(); };
    const node = el('div.screen', el('div.panel.snowy.col', { style: { width: 'min(460px, 100%)', textAlign: 'center' } }, el('h2',
      'Кодовый замок'), note,
      el('div.code', ...digits.map((_, i) => el('div.col', btn('▲', () => turn(i, 1), 'quiet', { ariaLabel: `Цифра ${i + 1} больше` }),
        cells[i], btn('▼', () => turn(i, -1), 'quiet', { ariaLabel: `Цифра ${i + 1} меньше` })))),
      btn('Открыть', () => { if (digits.join('') === answer) { sfx('ok'); end(true); } else { sfx('no');
        note.textContent = 'Щёлк. Не то. Какое время помнит весь город?'; } }, 'go'), btn('Отойти', () => end(false))));
    draw();
    const s = ui.show(node, { back: () => end(false) });
  });
}
