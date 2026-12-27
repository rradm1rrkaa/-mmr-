import { el, btn, windowOf, confirmBox } from './dom.js';
import { save, commit, wipe } from '../core/save.js';
import { volumes, sfx } from '../core/audio.js';
import { ACTION_NAMES, DEFAULT_KEYS, bound, keyName, listeners } from '../core/input.js';
import { canFull, isFull, setFull, watchFull } from '../core/full.js';
import { LEVELS } from '../story/scene.js';

export function applySettings() {
  document.documentElement.classList.toggle('big', save.settings.big);
  volumes();
  dispatchEvent(new Event('mmr-settings'));
}
const change = () => { applySettings(); commit(); };

function slider(name, key) {
  const out = el('span.lemon', `${Math.round(save.settings[key] * 100)}%`);
  const input = el('input', { type: 'range', min: 0, max: 100, step: 5, value: save.settings[key] * 100, ariaLabel: name,
    oninput: e => { save.settings[key] = Number(e.target.value) / 100; out.textContent = `${e.target.value}%`; change();
      if (key === 'sfx') sfx('gift'); } });
  return el('label.set', el('span', name), input, out);
}
function toggle(name, get, set, on = 'Да', off = 'Нет') {
  const b = btn(get() ? on : off, () => { set(!get()); b.textContent = get() ? on : off; b.classList.toggle('go', get()); change(); },
    get() ? 'go' : '');
  return el('div.set', el('span', name), b);
}
/** The label follows the real state: the browser may refuse, and Esc leaves full screen without asking the button. */
function fullRow() {
  const b = btn('Нет', () => setFull(!isFull()));
  watchFull(b, on => { b.textContent = on ? 'Да' : 'Нет'; b.classList.toggle('go', on); });
  return el('div.set', el('span', 'Во весь экран'), b);
}
export function openSettings(back) {
  const s = save.settings, keys = el('div.keys-list');
  const drawKeys = () => keys.replaceChildren(...Object.keys(ACTION_NAMES).map(a => {
    const b = btn(keyName(bound(a)[0]), () => {
      b.textContent = 'Жми клавишу…';
      listeners.key = code => {
        if (code !== 'Escape') {
          for (const k of Object.keys(DEFAULT_KEYS)) if (k !== a && bound(k)[0] === code) s.keys[k] = bound(a)[0];
          if (DEFAULT_KEYS[a][0] === code) delete s.keys[a]; else s.keys[a] = code;
        }
        commit();
        drawKeys();
      };
    }, 'quiet');
    return el('div.set', el('span', ACTION_NAMES[a]), b);
  }));
  drawKeys();
  const levels = el('div.row'), drawLevels = () => levels.replaceChildren(...Object.entries(LEVELS).map(([k, v]) => btn(v.name, () => {
    s.level = k; change(); drawLevels(); }, s.level === k ? 'go' : '')));
  drawLevels();
  windowOf('Настройки', el('div.col',
    slider('Музыка', 'music'), slider('Эффекты', 'sfx'),
    toggle('Звук', () => !s.mute, v => { s.mute = !v; }, 'Включён', 'Выключен'),
    el('div.col', el('span', 'Сложность истории'), levels),
    toggle('Крупный текст', () => s.big, v => { s.big = v; }),
    toggle('Тряска экрана', () => s.shake > 0, v => { s.shake = v ? 1 : 0; }),
    toggle('Вспышки и пульс', () => s.flash, v => { s.flash = v; }),
    toggle('Помогать целиться', () => s.autoAim, v => { s.autoAim = v; }),
    canFull() ? fullRow() : el('p.dim', 'Чтобы играть во весь экран на iPhone: «Поделиться», потом «На экран Домой».'),
    el('h3.lemon', 'Управление'), el('p.dim',
      'Нажми на клавишу, чтобы поменять. Мышь: прицел и огонь, правая кнопка: коронный приём, колесо: оружие.'), keys,
    btn('Вернуть клавиши как было', () => { s.keys = {}; commit(); drawKeys(); }),
    btn('Стереть весь прогресс', async () => {
      if (await confirmBox('Герои, подарки, MMR и сюжет пропадут навсегда. Настройки останутся. Точно?', null, 'Оставить', 'Стереть')) {
      wipe(); location.reload(); } }, 'quiet')),
  { back, id: 'settings' });
}
