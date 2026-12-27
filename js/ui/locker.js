import { el, btn, fill, windowOf } from './dom.js';
import { card, mannequin, rareTag } from './things.js';
import { KINDS, owned, passThing, wear } from '../game/loot.js';
import { HEROES, VOICE } from '../data/heroes.js';
import { RARITY_ORDER } from '../art/palette.js';
import { save, commit } from '../core/save.js';
import { sfx, blip } from '../core/audio.js';
import { statsOf, runSpeed, powerOf } from '../game/stats.js';

/** Everything the player owns. What is not found yet is shown as a silhouette with a hint where to get it. */
export function openLocker(back) {
  let tab = 'hero';
  const grid = el('div.grid'), side = el('div.try'), tabs = el('div.tabs.three'), doll = mannequin(290);
  function render() {
    const k = KINDS[tab], ids = Object.keys(k.table).sort((a,
      b) => RARITY_ORDER.indexOf(k.table[a].rare) - RARITY_ORDER.indexOf(k.table[b].rare)), have = ids.filter(id => owned(tab, id));
    fill(tabs, ...Object.entries(KINDS).map(([id, v]) => btn(v.name, () => { tab = id; render(); },
      id === tab ? 'go' : 'quiet')));
    fill(grid, ...ids.map(id => { const own = owned(tab, id), on = save[k.on] === id; return card(tab, id, { on, dim: !own,
      foot: el(`span${on ? '.mint' : '.dim'}`, on ? 'Надето' : own ? 'Есть' : passThing(tab,
        id) ? `Пасс, ур. ${passThing(tab, id).n}` : 'Не найдено'), onclick: () => { if (!own) { sfx('deny');
      return; } wear(tab, id); sfx('take'); if (tab === 'hero') { for (let i = 0; i < 4; i++) setTimeout(() => blip(HEROES[id].voice),
      i * 70); } render(); } }); }));
    const h = HEROES[save.hero], st = statsOf(save.hero), worn = tab !== 'hero' && save[k.on] ? k.table[save[k.on]] : null;
    doll.dress({ board: tab === 'board' ? save.board : '', shoe: save.shoe });
    fill(side, doll, el('b.lemon', h.name), rareTag(h.rare), el('p.dim.extra', h.role),
      el('p.stat', `Скорость ${Math.round(runSpeed(st.s))} · урон ×${powerOf(st.p).toFixed(2)} · сердец ${st.hearts}`), el('p',
        el('span.mint',
        `${h.ult}: `), h.about, h.ult2 ? el('span.mint', ` ${h.ult2}: `) : null, h.ult2 ? h.about2 : null),
          tab === 'hero' ? el('p.dim.extra', `«${VOICE[save.hero].wake}»`) : null,
      h.png ? btn(save.ny ? 'Новогодний наряд: надет' : 'Новогодний наряд: снят', () => { save.ny = !save.ny; commit(); sfx('take');
        render(); }, save.ny ? 'go' : '') : null,
      h.png && save.ny ? el('p.dim', 'Шапка Деда Мороза уже на голове и работает. Другая поверх не надевается.') : null,
      worn ? el('p.lemon', `${worn.name}: ${worn.about}`) : tab !== 'hero' ? el('p.dim',
        have.length ? 'Нажми на вещь, чтобы надеть. Ещё раз: снять.' : 'Пока пусто. Загляни в ящики или ларёк.') : null);
  }
  render();
  windowOf('Шкафчик', el('div.shop', el('div.col', tabs, grid), side), { back, wide: true, id: 'locker' });
}
