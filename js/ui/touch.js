import { el, pic } from './dom.js';
import { input } from '../core/input.js';
import { view } from '../core/view.js';
import { app } from '../core/app.js';
import { ui } from './dom.js';
import { talk } from './talk.js';
import { item } from '../art/gear.js';
import { clamp } from '../core/util.js';
import { save } from '../core/save.js';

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
const key = (cls, label, action) => hold(el(`button.tb.${cls}`, { type: 'button', ariaLabel: label }, label), action);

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
  n = { zone, fire, jump: key('jump', 'Прыжок', 'jump'), dash: key('dash', 'Рывок', 'dash'), ult: key('ult', 'Приём', 'ult'),
    use: key('use', 'Действие', 'use'), item: key('item', '', 'item'), swap: key('swap', 'Оружие', 'swap'),
    board: key('board', 'Доска', 'board'), low: key('low', 'Присесть', 'down'), pause: key('pause', 'II', 'pause'),
      journal: key('journal', 'Журнал', 'journal'), chat: key('chat', 'Фразы', 'chat') };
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
  set('fire', !w.peace, v => { n.fire.hidden = !v; });
  set('swap', h.slots.filter(Boolean).length > 1 && !w.peace, v => { n.swap.hidden = !v; });
  set('board', !!h.st.board && !w.noBoard, v => { n.board.hidden = !v; });
  set('item', h.item ? `${h.item}${h.bag[h.item]}` : '', v => { n.item.hidden = !v; if (v) n.item.replaceChildren(pic(item(h.item)),
    el('span', `×${h.bag[h.item]}`)); });
  set('extra', mode, v => { n.zone.hidden = v === 'runner'; n.low.hidden = v !== 'runner'; n.journal.hidden = v !== 'story';
    n.chat.hidden = v !== 'net'; });
  set('size', save.settings.buttons, v => box.style.setProperty('--bs', v));
}
