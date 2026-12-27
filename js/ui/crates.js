import { el, btn, fill, windowOf, ui, pic } from './dom.js';
import { coin, rareTag, thingPic, badge, box } from './things.js';
import { CRATES, KINDS, PITY, odds, openCrate, wear } from '../game/loot.js';
import { RARITY, RARITY_ORDER } from '../art/palette.js';
import { save } from '../core/save.js';
import { sfx, fanfare } from '../core/audio.js';
import { talk } from './talk.js';

export const oddsTable = (heroOnly = false) => el('div.odds', ...odds(heroOnly).map(([r, chance]) => el('div', { style: {
  color: RARITY[r].color } }, pic(badge(r)),
  el('span', RARITY[r].name), el('b', `${String(Math.round(chance * 10) / 10).replace('.', ',')}%`))));

export function openCrates(back) {
  const body = el('div.col');
  function render() {
    fill(body, el('div.crates', ...Object.entries(CRATES).map(([k, c]) => {
      const free = save[k] > 0, can = free || save[c.coin] >= c.cost;
      return el('div.crate', pic(box(k === 'heroBox' ? RARITY.epic.color : k === 'rankBox' ? RARITY.super.color : RARITY.rare.color)),
        el('b.lemon', c.name), el('p.dim', c.about),
        btn(free ? `Открыть (${save[k]})` : ['Открыть за ', coin(c.cost, c.coin)], () => run(k), can ? 'go' : '', { disabled: !can }));
    })), el('p', `Эпическая вещь или лучше выпадет не позже чем за ${PITY - save.pity} открытий. За повтор вернётся 40% цены.`),
      el('h3.lemon', 'Шансы: ящик и ранговый ящик'), oddsTable(), el('h3.lemon', 'Шансы: ящик героев'), oddsTable(true),
      el('p.dim', 'Героев и вещей из батл-пасса в ящиках нет: они только в пассе.'));
  }
  const run = k => { const r = openCrate(k); if (!r) { sfx('deny'); return; } reveal(r, () => { render(); }, save[k] > 0
    || save[CRATES[k].coin] >= CRATES[k].cost ? () => run(k) : null); };
  render();
  windowOf('Ящики', body, { back, id: 'crates', extra: [coin(save.gifts), coin(save.mmr, 'mmr')] });
}
/**
 * The opening: the box shakes, light of the rarity leaks out, the lid flies off. One tap skips to the end.
 * The same window shows prizes of the claw machine and the pass.
 */
export function reveal(r, done, again = null) {
  if (talk.auto) { done?.(); return; }
  const rare = r.rare, level = RARITY_ORDER.indexOf(rare), color = RARITY[rare].color, art = el('div.stagebox'), text = el('div.col', {
    style: { alignItems: 'center' } }), node = el('div.screen.reveal', { style: { '--rc': color } }, el('div.rays'), art, text);
  let step = 0, timer = 0;
  const end = f => { clearTimeout(timer); ui.hide(s); f?.(); };
  const show = () => {
    if (step === 9) return;
    step = 9;
    clearTimeout(timer);
    node.classList.add('open');
    fanfare(level);
    const p = thingPic(r.kind, r.id);
    p.classList.add('prize');
    art.replaceChildren(p, ...Array.from({ length: 10 + level * 6 }, (_, i) => el('i.spark', { style: {
      '--a': `${i / (10 + level * 6) * 360}deg`, '--d': `${90 + (i * 37) % 110}px`, background: i % 3 ? color : '#f7ec6a' } })));
    fill(text, rareTag(rare), el('h1', r.name), el('p', r.about || ''), r.repeat ? el('p.lemon',
      `Такое уже есть. Вернулось 40% цены: ${r.repeat} подарков`) : el('p.mint',
        KINDS[r.kind].name === 'Герои' ? 'Новый герой!' : 'Новая вещь!'),
      el('div.row', !r.repeat ? btn('Надеть', () => { wear(r.kind, r.id); end(done); }, '') : null, again ? btn('Ещё один',
        () => end(again), 'warm') : null, btn('Дальше', () => end(done), 'go', { 'data-first': '' })));
    text.querySelector('.go').focus({ preventScroll: true });
  };
  node.onclick = e => { if (step !== 9 && !e.target.closest('button')) show(); };
  const shake = () => { step++; art.replaceChildren(pic(box(step > 1 ? color : '#8ea3c4'), `px shake s${step}`));
    sfx(step > 2 ? 'ready' : 'drop', { rate: 0.8 + step * 0.2 }); timer = setTimeout(step >= 3 ? show : shake, step >= 3 ? 520 : 480); };
  text.append(el('p.dim', 'Нажми, чтобы пропустить'));
  const s = ui.show(node, { id: 'reveal', back: () => (step === 9 ? end(done) : show()), focus: false });
  s.free = true;
  shake();
}
