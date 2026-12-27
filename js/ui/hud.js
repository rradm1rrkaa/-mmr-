import { el, pic } from './dom.js';
import { face, item, gift, arm } from './pics.js';
import { save } from '../core/save.js';
import { fmt, hhmm } from '../core/util.js';
import { ARMS } from '../data/stuff.js';
import { HEART } from '../game/stats.js';
import { sprite } from '../art/paint.js';
import { C } from '../art/palette.js';
import { view } from '../core/view.js';
import { hintKey, input } from '../core/input.js';

const heartArt = q => sprite(`hud:heart${q}`, 16, 15, p => {
  const shape = c => p.e(5, 5, 4, 4, c).e(11, 5, 4, 4, c).poly([1, 6, 15, 6, 8, 14], c);
  shape('#3a4570');
  if (q > 0) { const full = sprite('hud:full', 16, 15, () => {}); void full; p.atop(); p.r(0, 0, Math.round(q * 4), 15, '#f0506a');
    if (q > 0) p.r(3, 3, 2, 2, C.white); p.atop(false); }
  p.out();
});

const root = () => document.getElementById('hud');
/** A phone has no room for nine digits: 999 999 999 becomes "999 млн". */
const brief = v => (view.touch && v >= 1e6 ? `${fmt(Math.floor(v / 1e6))} млн` : fmt(v));
let n = null, was = {};
const queue = [];
export const hud = {
  build(hero) {
    was = {};
    n = {
      hearts: el('div.hearts'), ult: el('i'), buffs: el('div.hud-buffs'), gifts: el('span'), mmr: el('span'), clock: el('span'),
        goal: el('div.hud-goal'),
      arms: el('div.hud-arms'), line: el('div.hud-line'), items: el('div.hud-items'), toasts: el('div.toasts'), boss: el('div.boss', {
        hidden: true }), extra: el('div'), friends: el('div.pals'),
    };
    n.bar = el('div.bar', n.ult);
    n.dash = el('i');
    n.dashBar = el('div.bar.dash', { title: 'Рывок' }, n.dash);
    n.clockRow = el('div.n', n.clock);
    root().replaceChildren(
      el('div.hud-me', el('div.mug', face(hero.id, hero.ny)), n.hearts, n.bar, n.dashBar, n.buffs),
      el('div.hud-top', el('div.n', n.gifts, pic(gift(0))), el('div.n', n.mmr, pic(item('mmr'))), n.clockRow, n.extra),
      n.goal, n.friends, n.line, n.arms, n.items, n.boss, n.toasts,
    );
    root().hidden = false;
  },
  hide() { root().hidden = true; queue.length = 0; },
  set(key, value, fn) { const s = JSON.stringify(value); if (was[key] !== s) { was[key] = s; fn(value); } },
  update(hero, info) {
    if (!n || !hero) return;
    if (queue.length) this.pump();
    this.set('tip', !!hero.world.tipping, v => root().classList.toggle('tipping', v));
    this.set('hp', [Math.ceil(hero.hp / HEART * 4), hero.maxHp], ([q, max]) => {
      n.hearts.replaceChildren(...Array.from({ length: Math.round(max / HEART) }, (_, i) => pic(heartArt(Math.max(0, Math.min(4,
        q - i * 4))))));
      n.hearts.setAttribute('aria-label', `Здоровье ${Math.round(hero.hp)} из ${max}`);
    });
    this.set('ult', Math.floor(hero.ultK), v => { n.ult.style.width = `${v}%`; n.bar.classList.toggle('full', v >= 100); });
    this.set('dash', Math.round((1 - Math.min(1, hero.dashCd / (0.75 * hero.st.dash))) * 10), v => { n.dash.style.width = `${v * 10}%`; });
    // On a phone the button of the signature move shines by itself.
    this.set('buffs', [hero.ultK >= 100 && !view.touch ? hintKey('ult') : '', hero.info.ult2 && hero.ult2K >= 100
      && !view.touch ? hintKey('ult2') : '', ...Object.entries(hero.buffs).map(([k,
      b]) => `${{ fast: b.k >= 2 ? `скорость ×${b.k}` : 'скорость', tempo: 'темп', power: `урон ×${b.k}`, turbo: 'турбо', guard:
      'щит', rainbow: 'радуга' }[k]} ` +
        `${Math.ceil(b.t)}`)], ([ready, two, ...l]) => {
      n.buffs.replaceChildren(...(ready ? [el('span.mint', `${ready}: ${hero.info.ult}!`)] : []), ...(two ? [el('span.mint',
        `${two}: ${hero.info.ult2}!`)] : []), ...l.map(t => el('span.lemon', t)));
    });
    this.set('gifts', save.gifts, v => { n.gifts.textContent = brief(v); });
    this.set('mmr', save.mmr, v => { n.mmr.textContent = view.touch ? brief(v) : `${fmt(v)} MMR`; });
    this.set('clock', info.clock === undefined ? '' : Math.floor(info.clock * 12), v => { n.clockRow.hidden = v === '';
      if (v !== '') n.clock.textContent = info.clockText || hhmm(Math.floor(info.clock * 12) / 12); });
    this.set('goal', info.goal || '', v => { n.goal.replaceChildren(...String(v).split(/(<.*?>)/).map(s => (s[0] === '<' ? el('b',
      s.slice(1, -1)) : s))); });
    this.set('peace', !!info.unarmed, v => { n.arms.hidden = v; });
    this.set('arms', [hero.bare ? -1 : hero.cur, ...hero.slots.map(s => s && [s.kind, s.ammo])], ([cur, ...slots]) => {
      n.arms.replaceChildren(...slots.map((s, i) => (s ? el(`div.slot${i === cur ? '.on' : ''}`, {
        onpointerdown: e => { e.preventDefault(); input.tap(`w${i + 1}`); } }, el('span.kb', String(i + 1)),
        pic(arm(s[0])), el('span.am', String(s[1]))) : el('div.slot.none', el('span.kb', String(i + 1))))),
        el(`div.slot.hand${cur < 0 ? '.on' : ''}`, el('span.kb', hintKey('hands')), pic(item('hand'))));
    });
    this.set('line', hero.base === 'java' && hero.cur === 0 && !hero.bare && !info.unarmed ? [hero.line.code, hero.line.tip,
      hero.line.c] : null, v => {
      n.line.replaceChildren(...(v ? [el('span', { style: { color: v[2] } }, v[0]), el('span.dim', ` ${v[1]}`)] : [])); });
    const it = hero.item;
    this.set('item', [it, it && hero.bag[it], hero.st.board && Math.ceil(hero.boardCd)], ([k, c, b]) => {
      n.items.replaceChildren(
        ...(hero.st.board && !info.unarmed ? [el(`div.slot${b ? '' : '.on'}`, el('span.kb', hintKey('board')), el('span',
          b ? String(b) : 'доска'))] : []),
        ...(k ? [el('div.slot.on', el('span.kb', hintKey('item')), pic(item(k)), el('span.am', `×${c}`))] : []));
    });
    this.set('boss', info.boss || null, v => { n.boss.hidden = !v; if (v) n.boss.replaceChildren(el('div', v[0]), el('div.bar', el('i', {
      style: { width: `${v[1]}%` } }))); });
    this.set('friends', info.friends || [], v => n.friends.replaceChildren(...v.map(([name, id, hp, score]) => el('div.pal', face(id,
      false, 40), el('div', el('span', name), el('div.bar', el('i', { style: { width: `${hp}%` } }))), el('b.lemon', String(score))))));
    this.set('extra', info.extra || '', v => n.extra.replaceChildren(...(v ? [].concat(v).map(t => el('div.n', t)) : [])));
  },
  /** Notifications wait in a line: one at a time, not over a talk and not over a fight with a boss. */
  toast(text, icon, cls = '') {
    if (!n || queue.some(q => q.text === text)) return;
    queue.push({ text, icon, cls });
    if (queue.length > 6) queue.shift();
    this.pump();
  },
  pump() {
    if (!n || !queue.length || n.toasts.firstChild || document.documentElement.classList.contains('talking') || !n.boss.hidden
      || (view.portrait && root().querySelector('.place'))) return;
    const { text, icon, cls } = queue.shift(), t = el(`div.toast${cls ? `.${cls}` : ''}`, icon ? pic(icon) : null, el('span', text));
    n.toasts.append(t);
    setTimeout(() => { t.remove(); this.pump(); }, (queue.length ? 1500 : 2400) + text.length * 28);
  },
  place(name, sub) {
    if (!n) return;
    root().querySelector('.place')?.remove();
    view.sign = performance.now() + 2800; // the world keeps its lessons back while the name of the place is shown
    const p = el('div.place', name, sub ? el('small', sub) : null);
    root().append(p);
    setTimeout(() => p.remove(), 2800);
  },
  get ammoOf() { return ARMS; },
};
