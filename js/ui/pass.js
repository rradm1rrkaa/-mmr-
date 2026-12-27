import { el, btn, fill, windowOf, pic } from './dom.js';
import { coin, thingPic, item, gift, box } from './things.js';
import { KINDS, LEVELS, PASS, PREMIUM, PLAYED, SEASON, STEP, canClaim, claim, passLevel, playedEnough, subscribe,
  waiting } from '../game/loot.js';
import { USABLES } from '../data/stuff.js';
import { RARITY } from '../art/palette.js';
import { save } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { hud } from './hud.js';
import { span } from '../core/util.js';

export const passReady = () => waiting() > 0;
function rewardOf(r) {
  if (r.gifts) return [pic(gift(0)), `${r.gifts}`, '#8ea3c4'];
  if (r.tokens) return [pic(item('token')), `Жетоны ×${r.tokens}`, '#d4b02c'];
  if (r.box) return [pic(box(RARITY.rare.color)), r.box > 1 ? `Ящики ×${r.box}` : 'Ящик', RARITY.rare.color];
  if (r.heroBox) return [pic(box(RARITY.epic.color)), 'Ящик героев', RARITY.epic.color];
  if (r.use) return [pic(item(r.use)), `${USABLES[r.use].name} ×${r.n}`, '#6473a3'];
  const k = Object.keys(KINDS).find(q => r[q]), t = KINDS[k].table[r[k]];
  return [thingPic(k, r[k]), t.name, RARITY[t.rare].color];
}
/** Thirty levels, two lanes. Progress is the sum of all earned MMR: losing rating does not take levels back. */
export function openPass(back) {
  const body = el('div.col');
  let track = null;
  function render(keep) {
    const at = track?.scrollLeft, lv = passLevel(), part = lv >= LEVELS ? 1 : save.earned % STEP / STEP;
    const cell = (lane, n) => {
      const [im, name, c] = rewardOf(PASS[lane][n - 1]), got = save.claimed[lane][n], can = canClaim(lane, n);
      return el(`button.prize-cell${got ? '.got' : ''}${can ? '.can' : ''}${lane === 'prem' && !save.premium ? '.shut' : ''}`, {
        type: 'button', style: { '--rc': c }, ariaLabel: `Уровень ${n}: ${name}`, onclick: () => {
        const r = claim(lane, n);
        if (!r) { sfx('deny'); if (lane === 'prem' && !save.premium && n <= lv) hud.toast('Это награда по Подписке+'); return; }
        sfx('quest');
        if (r.repeat) hud.toast(`Уже есть. Вместо этого ${r.repeat} подарков`);
        render(true);
      } }, el('div.shot', im), el('span', name), got ? el('i.tick', '✓') : null);
    };
    track = el('div.track', ...Array.from({ length: LEVELS }, (_, i) => el('div.lvl', cell('free', i + 1), el(`b${i < lv ? '.done' : ''}`,
      String(i + 1)), cell('prem', i + 1))));
    fill(body, el('div.row', el('b.lemon', `Уровень ${lv}`), el('div.bar', { style: { flex: 1, height: '22px',
      width: 'auto' } }, el('i', { style: { width: `${part * 100}%` } })), el('span',
      lv >= LEVELS ? 'Пройден!' : `${save.earned % STEP} из ${STEP} MMR`)),
      el('div.lanes', el('div.side2', el('b', 'Бесплатно'), el('b.lemon', 'Подписка+')), track),
      el('div.row', waiting() ? btn(`Забрать всё (${waiting()})`, () => { for (let n = 1; n <= LEVELS; n++) for (const l of ['free',
        'prem']) claim(l, n); sfx('quest'); render(true); }, 'go') : null,
        save.premium ? el('span.mint', 'Подписка+ открыта') : !playedEnough() ? el('span.lemon',
          `Подписка+ откроется, когда наиграешь 2 часа. Осталось ${span(PLAYED - save.played)}`) : btn(['Подписка+ за ', coin(PREMIUM)],
          () => { if (!subscribe()) { sfx('deny'); return; } sfx('secret'); render(true); }, save.gifts >= PREMIUM ? 'warm' : '', {
          disabled: save.gifts < PREMIUM }),
        el('span.dim', 'Только за подарки из игры. Настоящих денег тут нет. Героев и вещей из пасса нет ни в ларьке, ни в ящиках.')));
    // The level reached last stands second, so that both what is done and what is next are in sight.
    requestAnimationFrame(() => { track.scrollLeft = keep ? at : (track.children[Math.max(0, lv - 2)]?.offsetLeft
      || 0) - track.offsetLeft; });
  }
  render();
  windowOf(`Батл-пасс. ${SEASON}`, body, { back, wide: true, id: 'pass', extra: [coin(save.gifts)] });
}
