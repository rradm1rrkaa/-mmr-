import { el, btn, fill, windowOf, pic } from './dom.js';
import { card, coin, mannequin, rareTag, item } from './things.js';
import { KINDS, CRATES, buy, deal, owned, passThing, price, wear } from '../game/loot.js';
import { USABLES } from '../data/stuff.js';
import { RARITY, RARITY_ORDER } from '../art/palette.js';
import { save, commit } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { hud } from './hud.js';
import { openCrates } from './crates.js';
import { openPass } from './pass.js';

const TABS = { ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.name])), use: 'Припасы', crate: 'Ящики' };
const QUIPS = ['Руками не трогать. Ластами можно.', 'Возврату не подлежит. Как вчерашний день.',
  'Скидка настоящая. Я проверял четыреста раз.', 'Бери. Завтра будет то же самое, но ты уже знаешь цену.'];

/** Gennady's stall: tabs, a mannequin that tries the thing on and an honest price. */
export function openShop(back) {
  let tab = save.gifts < 420 ? 'use' : deal().kind, chosen = null; // an empty purse looks at what it can afford
  const money = el('span'), grid = el('div.grid'), side = el('div.try'), tabs = el('div.tabs'), doll = mannequin(270);
  doll.dress({}); // the first tab may be food: the doll still needs somebody to show
  // What the battle pass gives stands at the end: it can be looked at and tried on, but not bought.
  const list = () => (tab === 'use' ? Object.keys(USABLES) : Object.keys(KINDS[tab].table).filter(id => id !== 'teacher').sort((a,
    b) => !!passThing(tab, a) - !!passThing(tab, b)
      || RARITY_ORDER.indexOf(KINDS[tab].table[a].rare) - RARITY_ORDER.indexOf(KINDS[tab].table[b].rare)));
  const pickOne = id => { chosen = id; sfx('hover'); render(); };
  function render() {
    fill(money, coin(save.gifts));
    fill(tabs, ...Object.entries(TABS).map(([k, n]) => btn(n, () => { tab = k; chosen = null; render(); },
      k === tab ? 'go' : 'quiet')));
    if (tab === 'crate') {
      grid.className = 'col';
      fill(grid, ...Object.entries(CRATES).filter(([, c]) => c.coin === 'gifts').map(([k, c]) => el('div.row.line',
        el('b.lemon', c.name), el('span', { style: { flex: 1 } }, c.about), el('span', `Есть: ${save[k]}`), btn([`Купить `, coin(c.cost)],
        () => { if (save.gifts < c.cost) { sfx('deny'); return; } save.gifts -= c.cost; save[k]++; commit(); sfx('gold'); render(); },
        save.gifts >= c.cost ? 'go' : '', { disabled: save.gifts < c.cost }))),
        btn('Открыть ящики', () => openCrates(render), 'warm'));
      fill(side, el('p.dim', 'Шансы показаны рядом с открытием. Вещей из пасса в ящиках нет.'));
      return;
    }
    grid.className = 'grid';
    const d = deal(), ids = list();
    chosen ??= d.kind === tab ? d.id : ids[0];
    fill(grid, ...ids.map(id => {
      const have = tab !== 'use' && owned(tab, id), sale = d.kind === tab && d.id === id;
      return card(tab, id, { on: id === chosen, dim: have, sale: sale && !have, foot: have ? el('span.mint',
        'Есть') : tab !== 'use' && passThing(tab, id) ? el('span.lemon', `Пасс, ур. ${passThing(tab, id).n}`) : tab === 'use' ? el('span',
          el('span.dim', `×${save.bag[id] || 0} `), coin(price(tab, id))) : coin(price(tab, id)),
        onclick: () => pickOne(id) });
    }));
    const t = tab === 'use' ? USABLES[chosen] : KINDS[tab].table[chosen], have = tab !== 'use' && owned(tab, chosen), p = price(tab,
      chosen), pass = tab !== 'use' && passThing(tab, chosen);
    if (tab !== 'use') doll.dress({ [tab]: chosen, ...(tab === 'hero' ? { ny: false } : {}) });
    fill(side, tab === 'use' ? el('div.big', pic(item(chosen))) : doll, el('b.lemon', t.name),
      tab === 'use' ? null : rareTag(t.rare), tab === 'hero' ? el('p.stat',
        `Ранг ${RARITY[t.rare].rank} · С ${t.s} · У ${t.p} · Ж ${t.h}`) : null,
      tab === 'hero' ? el('p.mint', t.ult) : null, el('p', t.about), t.ult2 ? el('p.mint', t.ult2) : null, t.ult2 ? el('p',
        t.about2) : null,
      have ? btn(save[KINDS[tab].on] === chosen ? 'Уже на тебе' : 'Надеть', () => { if (save[KINDS[tab].on] !== chosen) wear(tab, chosen);
        sfx('take'); render(); }, 'go')
        : pass ? btn('Открыть пасс', () => openPass(render), 'warm') : btn(['Купить ', coin(p)], () => { if (!buy(tab, chosen)) {
          sfx('deny'); hud.toast('Не хватает подарков'); return;
          } sfx('quest'); render(); }, save.gifts >= p ? 'go' : '', { disabled: save.gifts < p }),
      pass && !have ? el('p.lemon', `Только в батл-пассе: ${pass.lane === 'prem' ? 'Подписка+, ' : ''}уровень ${pass.n}. Не продаётся.`)
        : save.gifts < p && !have ? el('p.dim', `Не хватает ${p - save.gifts}`) : null);
  }
  render();
  windowOf('Ларёк Геннадия', el('div.shop', el('div.col', tabs, grid), side), { back, wide: true, id: 'shop', extra: [el('span.dim.quip',
    QUIPS[Math.floor(Math.random() * QUIPS.length)]), money] });
}
