import { el, pic } from './dom.js';
import { input } from '../core/input.js';
import { view } from '../core/view.js';
import { app } from '../core/app.js';
import { ui } from './dom.js';
import { talk } from './talk.js';
import { item } from '../art/gear.js';
import { clamp } from '../core/util.js';
import { save } from '../core/save.js';
import { sprite } from '../art/paint.js';
import { C } from '../art/palette.js';

/** On-screen controls: a stick that appears under the left thumb and buttons for the right one. */
let box = null, n = null, mode = '', seen = {};
const hold = (b, action) => {
  const off = e => { if (b.pid !== undefined && e.pointerId !== b.pid) return; b.pid = undefined; b.classList.remove('on');
    input.set(action, false); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.pid = e.pointerId; b.classList.add('on'); input.device = 'touch';
    input.set(action, true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off);
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
};
/** Lying on its side a phone has no room for words in the top row, so these two buttons turn into pictures. */
const book = () => sprite('ui:book', 18, 16, q => { q.r(1, 2, 8, 12, C.white).r(9, 2, 8, 12, C.snow).r(8, 1, 2, 14, C.steel);
  for (const y of [5, 8, 11]) q.r(3, y, 4, 1, C.mist).r(11, y, 4, 1, C.mist); q.out(); });
const cloud = () => sprite('ui:bubble', 18, 16, q => { q.rr(1, 1, 16, 10, C.white, 2).poly([4, 10, 9, 10, 4, 15], C.white);
  for (const x of [5, 8, 11]) q.r(x, 5, 2, 2, C.steel); q.out(); });
const key = (cls, label, action, art) => hold(el(`button.tb.${cls}`, { type: 'button', ariaLabel: label },
  art ? [pic(art()), el('span.word', label)] : label), action);

function build() {
  box = document.getElementById('touch');
  const base = el('div.stick', { hidden: true }, el('i')), zone = el('div.zone', base);
  let id = null, ox = 0, oy = 0;
  const move = e => {
    if (e.pointerId !== id) return;
    const R = 46, dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), k = Math.min(1, R / (d || 1));
    base.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    input.stick.x = clamp(dx / R, -1, 1);
    input.stick.y = clamp(dy / R, -1, 1);
    // The stick upwards works for ladders and doors, downwards for ducking: the same as on the keyboard.
    input.set('down', input.stick.y > 0.55);
    input.set('up', input.stick.y < -0.6);
  };
  const end = e => { if (e.pointerId !== id) return; id = null; base.hidden = true; input.stick.x = input.stick.y = 0; input.set('down',
    false); input.set('up', false); };
  zone.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture(id);
    const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; base.hidden = false; base.style.left = `${ox - r.left}px`;
    base.style.top = `${oy - r.top}px`; input.device = 'touch'; move(e); });
  zone.addEventListener('pointermove', move);
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);

  // The fire button aims by itself; pull the finger away from it to aim by hand.
  const fire = key('fire', 'Огонь', 'fire');
  let fx = 0, fy = 0;
  fire.addEventListener('pointerdown', e => { fx = e.clientX; fy = e.clientY; fire.setPointerCapture(e.pointerId); });
  fire.addEventListener('pointermove', e => { if (fire.pid !== e.pointerId) return; const dx = e.clientX - fx, dy = e.clientY - fy;
    input.aim = Math.hypot(dx, dy) > 16 ? { x: dx, y: dy } : null; });
  for (const t of ['pointerup', 'pointercancel']) fire.addEventListener(t, () => { input.aim = null; });
  n = { zone, fire, jump: key('jump', 'Прыжок', 'jump'), dash: key('dash', 'Рывок', 'dash'), slide: key('slide', 'Скользи', 'slide'),
    ult: key('ult', 'Приём', 'ult'), ult2: key('ult2', 'Hold on', 'ult2'),
    use: key('use', 'Действие', 'use'), item: key('item', '', 'item'), swap: key('swap', 'Оружие', 'swap'),
    board: key('board', 'Доска', 'board'), low: key('low', 'Присесть', 'down'), pause: key('pause', 'II', 'pause'),
      journal: key('journal', 'Журнал', 'journal', book), chat: key('chat', 'Фразы', 'chat', cloud) };
  box.replaceChildren(...Object.values(n));
}
const set = (k, v, f) => { if (seen[k] !== v) { seen[k] = v; f(v); } };
/** Which controls make sense right now. Buttons that would do nothing are not shown. */
export function touchFrame() {
  const s = app.scene, w = s?.world, h = w?.me, play = view.touch && !!h && !ui.open && !talk.busy && ['story', 'runner',
    'net'].includes(app.name);
  if (!box) { if (!view.touch) return; build(); }
  set('play', play, v => { box.hidden = !v; if (!v) { input.stick.x = input.stick.y = 0; } });
  document.documentElement.classList.toggle('playing', play);
  if (!play) return;
  set('mode', app.name, v => { mode = v; box.className = `mode-${v}`; });
  const near = mode !== 'runner' && w.near;
  set('use', near ? near.label : '', v => { n.use.hidden = !v; n.use.textContent = v; });
  set('ult', h.ultK >= 100, v => n.ult.classList.toggle('ready', v));
  set('two', !!h.info.ult2, v => { n.ult2.hidden = !v; n.ult.textContent = v ? 'Ааахъ' : 'Приём'; });
  set('ult2', h.ult2K >= 100, v => n.ult2.classList.toggle('ready', v));
  set('fire', !w.peace, v => { n.fire.hidden = !v; });
  set('swap', !w.peace || !!w.armed, v => { n.swap.hidden = !v; });
  set('board', !!h.st.board && !w.noBoard, v => { n.board.hidden = !v; });
  set('item', h.item ? `${h.item}${h.bag[h.item]}` : '', v => { n.item.hidden = !v; if (v) n.item.replaceChildren(pic(item(h.item)),
    el('span', `×${h.bag[h.item]}`)); });
  set('extra', mode, v => { n.zone.hidden = n.slide.hidden = v === 'runner'; n.low.hidden = v !== 'runner';
    n.journal.hidden = v !== 'story';
    n.chat.hidden = v !== 'net'; });
  set('size', `${save.settings.buttons} ${view.epoch}`, () => box.style.setProperty('--u', `${unit()}px`));
}
/**
 * One unit of the button layout in CSS pixels: the whole fan of buttons shrinks on a small phone, but never below the size of a finger.
 * 256 units is its height in portrait; lying down it must leave the hero in the middle uncovered.
 */
function unit() {
  const w = innerWidth, h = innerHeight, room = view.portrait ? (h - view.H / view.dpr - 62) / 256 : Math.min(h / 330, w / 700);
  return Math.round(clamp(Math.min(save.settings.buttons, room), 0.72, 1.3) * 100) / 100;
}
