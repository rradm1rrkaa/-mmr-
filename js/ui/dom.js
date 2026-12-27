import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { makeCanvas, sprite } from '../art/paint.js';
import { C } from '../art/palette.js';
import { hash } from '../core/util.js';

/** el('div.panel.wide', { onclick }, 'text', child) */
export function el(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.'), n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'style') for (const [a, b] of Object.entries(v)) { if (a.startsWith('--')) n.style.setProperty(a, b); else n.style[a] = b;
      } else if (k.startsWith('on')) n[k] = v; else if (k in n && k !== 'list') n[k] = v;
      else n.setAttribute(k, v);
  }
  for (const k of kids.flat(9)) if (k !== null && k !== undefined && k !== false) n.append(k.nodeType ? k : String(k));
  return n;
}
/** Replace the content of a node, skipping empty places. */
export const fill = (n, ...kids) => n.replaceChildren(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false));
export function btn(label, onclick, cls = '', props = {}) {
  return el(`button.btn${cls ? `.${cls.split(' ').join('.')}` : ''}`, { type: 'button', ...props, onclick: e => { sfx('click');
    onclick?.(e); }, onmouseenter: () => sfx('hover') }, label);
}
/** A copy of a sprite as a DOM canvas. */
export function pic(src, cls = 'px') {
  const cv = makeCanvas(src.width, src.height);
  cv.className = cls;
  cv.getContext('2d').drawImage(src, 0, 0);
  return cv;
}

const stack = [];
export const ui = {
  get open() { return stack.length > 0; },
  get top() { return stack.at(-1); },
  has(id) { return stack.some(s => s.id === id); },
  /** `pause` stops the scene behind, `back` is what Esc and the B button do. */
  show(node, { id = '', pause = true, back = null, focus = true } = {}) {
    const s = { node, id, pause, back };
    stack.push(s);
    document.getElementById('ui').append(node);
    if (focus) setTimeout(() => { if (ui.top === s && (input.device !== 'touch')) (node.querySelector('[data-first]')
      || node.querySelector('button:not([disabled])'))?.focus({ preventScroll: true }); }, 0);
    input.clear();
    return s;
  },
  hide(s = stack.at(-1)) {
    const i = stack.indexOf(s);
    if (i < 0) return;
    stack.splice(i, 1);
    s.node.remove();
    input.clear();
  },
  /** Everything goes at once, for example with a change of scene; those who keep state of their own listen to `cleared`. */
  clear() { while (stack.length) stack.pop().node.remove(); for (const f of ui.cleared) f(); },
  cleared: [],
  get paused() { return stack.some(s => s.pause); },
  update() {
    document.documentElement.classList.toggle('keys', input.device === 'pad');
    const s = ui.top;
    input.menu = !!s;
    if (!s) return;
    if (s.keys?.()) return;
    if (input.pressed('pause')) { if (s.back) { sfx('back'); s.back(); } return; }
    for (const [a, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) if (input.pressed(a)) move(s.node, x, y);
    if (input.pressed('jump') || input.pressed('use')) { const f = document.activeElement; if (f && s.node.contains(f)
      && f.tagName !== 'INPUT') f.click(); else if (!s.free) move(s.node, 0, 1); }
  },
};
/** Arrow keys and the d-pad jump to the nearest control in that direction. */
function move(root, dx, dy) {
  const list = [...root.querySelectorAll('button:not([disabled]), input, [tabindex="0"]')].filter(b => b.offsetParent),
    now = document.activeElement;
  if (!list.length) return;
  if (!list.includes(now)) { list[0].focus(); return; }
  if (now.type === 'range' && dx) { now.value = Number(now.value) + dx * Number(now.step || 1); now.dispatchEvent(new Event('input'));
    return; }
  const a = now.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, score = 1e9;
  for (const b of list) {
    if (b === now) continue;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay, along = x * dx + y * dy,
      side = Math.abs(x * dy) + Math.abs(y * dx);
    if (along > 4 && along + side * 2.2 < score) { score = along + side * 2.2; best = b; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); sfx('hover'); }
}

/** On a phone only the cross stays: the word would push it to a line of its own. */
export const closeBtn = (shut, word = 'Назад') => btn(['✕', el('span.word', word)], shut, 'close quiet', { ariaLabel: word });
export function windowOf(title, body, { back, extra = [], cls = '', id = '', pause = true, wide = false } = {}) {
  const node = el('div.screen'), box = el(`div.panel.snowy.window${cls ? `.${cls}` : ''}`, { style: wide ? {
    width: 'min(1240px, 100%)' } : {} });
  const s = { node };
  const shut = () => { ui.hide(s.ref); back?.(); };
  box.append(el('div.head', el('h2', title), ...extra, closeBtn(shut)), el('div.body',
    body));
  node.append(box);
  s.ref = ui.show(node, { back: shut, id, pause });
  s.close = shut;
  s.body = box.querySelector('.body');
  return s;
}
export function confirmBox(text, yes, no = 'Отмена', ok = 'Да') {
  return new Promise(done => {
    const node = el('div.screen'), end = v => { ui.hide(s); done(v); };
    node.append(el('div.panel.snowy.col', { style: { maxWidth: '640px' } }, el('p', text), el('div.row', btn(ok, () => { yes?.();
      end(true); }, 'go', { 'data-first': '' }), btn(no, () => end(false)))));
    const s = ui.show(node, { back: () => end(false) });
  });
}
/** Snow for the top of panels and other pictures that CSS needs as a file. */
export function cssArt() {
  const cap = sprite('ui:snowcap', 96, 14, q => {
    for (let x = 0; x < 96; x++) { const d = 4 + Math.round(Math.sin(x / 96 * Math.PI * 4) * 1.6 + hash(x >> 2, 3) * 3) + (hash(x >> 1,
      9) > 0.86 ? 3 : 0); q.r(x, 0, 1, d, C.white).r(x, d - 1, 1, 1, C.frost).r(x, 0, 1, 1, '#ffffff'); }
  });
  document.documentElement.style.setProperty('--snowcap', `url(${cap.toDataURL()})`);
}
