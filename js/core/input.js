import { save } from './save.js';
import { view } from './view.js';

export const DEFAULT_KEYS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'],
  slide: ['ControlLeft', 'ControlRight', 'KeyZ'], use: ['KeyE', 'Enter'], ult: ['KeyQ'], ult2: ['KeyV'], item: ['KeyF'], nextItem: ['KeyC'],
  board: ['KeyG'], w1: ['Digit1'], w2: ['Digit2'], w3: ['Digit3'], hands: ['KeyX'], swap: ['KeyR'], journal: ['Tab'], chat: ['KeyT'],
  pause: ['Escape', 'KeyP'], mute: ['KeyM'],
};
export const ACTION_NAMES = {
  left: 'Влево', right: 'Вправо', up: 'Вверх', down: 'Присесть', jump: 'Прыжок', dash: 'Рывок', slide: 'Скольжение',
  use: 'Действие', ult: 'Коронный приём', ult2: 'Второй приём',
  item: 'Предмет', nextItem: 'Другой предмет', board: 'Сноуборд', swap: 'Сменить оружие', hands: 'Пустые руки', journal: 'Журнал',
    chat: 'Фразы', mute: 'Звук',
};
const NICE = {
  Space: 'Пробел', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', Escape: 'Esc', Enter: 'Enter',
    Tab: 'Tab',
  ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
};
export const keyName = code => NICE[code] || (code || '').replace(/^Key|^Digit/, '');

export const input = {
  held: {}, hit: {}, let: {}, mouse: { x: 0, y: 0, seen: false }, aim: null, stick: { x: 0, y: 0 }, device: 'keys', menu: false,
    any: false, wheel: 0,
  down(a) { return !!this.held[a]; },
  pressed(a) { return !!this.hit[a]; },
  released(a) { return !!this.let[a]; },
  set(a, on) {
    if (on && !this.held[a]) { this.hit[a] = true; this.any = true; }
    if (!on && this.held[a]) this.let[a] = true;
    this.held[a] = !!on;
  },
  tap(a) { this.hit[a] = true; this.any = true; },
  clear() { this.held = {}; this.hit = {}; this.let = {}; this.aim = null; this.stick.x = this.stick.y = 0; },
  end() { this.hit = {}; this.let = {}; this.any = false; this.wheel = 0; },
};
export const bound = a => [save.settings.keys[a] || DEFAULT_KEYS[a][0], ...DEFAULT_KEYS[a].slice(1)];
const PAD = { jump: 'A', use: 'X', ult: 'Y', ult2: 'Y', dash: 'RB', slide: 'B', fire: 'RT', item: 'LB', board: 'LT', pause: 'Start',
  journal: 'Back',
  swap: 'R3',
  down: '↓' };
/** What to print in a hint for the device the player holds right now. */
export const hintKey = a => {
  if (input.device === 'pad') return PAD[a] || '';
  if (input.device === 'touch') return '';
  return a === 'fire' ? 'ЛКМ' : keyName(bound(a)[0]);
};

let table = null, tableOf = null;
function actionOf(code) {
  const own = JSON.stringify(save.settings.keys);
  if (tableOf !== own) {
    table = {};
    for (const a of Object.keys(DEFAULT_KEYS)) for (const c of bound(a)) table[c] ||= a;
    tableOf = own;
  }
  return table[code];
}
const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
export const listeners = { key: null };

export function listen(canvas) {
  addEventListener('keydown', e => {
    if (listeners.key) { e.preventDefault(); const f = listeners.key; listeners.key = null; f(e.code); return; }
    if (typing(e) || e.metaKey || e.altKey) return;
    const a = actionOf(e.code);
    // Ctrl is the key of sliding: in the game Ctrl+D and Ctrl+S move the hero, in windows they belong to the browser as usual.
    if (e.ctrlKey && (input.menu || !a)) return;
    if (a || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    input.device = 'keys';
    if (a) input.set(a, true);
  });
  addEventListener('keyup', e => { const a = actionOf(e.code); if (a) input.set(a, false); });
  addEventListener('blur', () => input.clear());
  // Ctrl+W closes the tab and no page can forbid that, but it may ask first: only while the key of sliding is held in the game.
  addEventListener('beforeunload', e => { if (input.held.slide && !input.menu) { e.preventDefault(); e.returnValue = ''; } });
  const at = e => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * view.W / r.width;
    input.mouse.y = (e.clientY - r.top) * view.H / r.height;
  };
  addEventListener('mousemove', e => { at(e); input.mouse.seen = true; if (input.device === 'pad') input.device = 'keys'; });
  canvas.addEventListener('mousedown', e => {
    if (view.touch && e.sourceCapabilities?.firesTouchEvents) return;
    at(e);
    input.device = 'keys';
    input.mouse.seen = true;
    if (e.button === 0) input.set('fire', true);
    if (e.button === 2) input.tap('ult');
  });
  addEventListener('mouseup', e => { if (e.button === 0) input.set('fire', false); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { input.wheel = Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  addEventListener('touchstart', () => {
    if (!view.touch) { view.touch = true; dispatchEvent(new Event('resize')); }
    input.device = 'touch';
  }, { passive: true });
}

const BUTTONS = ['jump', 'slide', 'use', 'ult', 'item', 'dash', 'board', 'fire', 'journal', 'pause', 'chat', 'swap', 'up', 'down', 'swap',
  'nextItem'];
const was = [];
let stickX = 0, stickY = 0;
/** Gamepads have no events: read them once per frame. */
export function pollPad() {
  const pad = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.mapping !== '');
  if (!pad) return;
  pad.buttons.forEach((b, i) => {
    if (b.pressed !== !!was[i]) {
      if (b.pressed) input.device = 'pad';
      // In windows the cross walks between buttons, in the game it changes weapons and items.
      const a = input.menu && i > 13 ? (i === 14 ? 'left' : 'right') : input.menu && i === 1 ? 'pause' : BUTTONS[i];
      if (a) input.set(a, b.pressed);
      was[i] = b.pressed;
    }
  });
  const [x, y, ax = 0, ay = 0] = pad.axes, dir = v => (v > 0.4 ? 1 : v < -0.4 ? -1 : 0);
  if (dir(x) !== stickX) { stickX = dir(x); input.set('right', stickX > 0); input.set('left', stickX < 0);
    if (stickX) input.device = 'pad'; }
  if (dir(y) !== stickY) { stickY = dir(y); input.set('down', stickY > 0); input.set('up', stickY < 0); }
  if (input.device === 'pad') input.aim = Math.hypot(ax, ay) > 0.35 ? { x: ax, y: ay } : null;
}
