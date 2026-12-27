import { el, btn, fill, windowOf } from './dom.js';
import { FEATS, GROUPS, done, look, part, percent } from '../game/book.js';
import { save, commit } from '../core/save.js';
import { fmt, span } from '../core/util.js';

const show = (f, n) => (f.id === 'hours' ? span(n) : fmt(n));
/** The book of progress: what is done, what is left and the way to a hundred percent. */
export function openBook(back) {
  look();
  save.book.unread = 0;
  commit();
  let group = '';
  const body = el('div.col');
  const row = f => {
    const ok = done(f), now = Math.min(f.need, Math.floor((f.now(save) || 0) * 10) / 10);
    return el(`div.feat${ok ? '.on' : ''}`, el('i.box', ok ? '✓' : ''), el('div', el('b', f.name), el('p', f.about),
      ok || f.need === 1 ? null : el('div.row.tight', el('div.bar', el('i', { style: { width: `${part(f) * 100}%` } })),
        el('span.dim', `${show(f, now)} из ${show(f, f.need)}`))));
  };
  function render() {
    const all = FEATS.filter(f => !group || f.group === group), ready = FEATS.filter(done).length, p = percent();
    const tab = (id, name) => btn(`${name}: ${percent(id)}%`, () => { group = id; render(); }, id === group ? 'go' : 'quiet');
    fill(body, el('div.total', el('h1.lemon', `${p}%`), el('div', el('div.bar.long', el('i', { style: { width: `${p}%` } })),
      el('p', p === 100 ? 'Полное прохождение! Геннадий встал и поклонился.' : `Выполнено ${ready} из ${FEATS.length}. До полного ` +
        `прохождения ${100 - p}%`))),
    el('div.tabs.three', tab('', 'Всё'), ...Object.entries(GROUPS).map(([id, n]) => tab(id, n))),
    el('div.feats', ...[...all].sort((a, b) => done(b) - done(a) || part(b) - part(a)).map(row)));
  }
  render();
  windowOf('Книжка прогресса', body, { back, id: 'book' });
}
