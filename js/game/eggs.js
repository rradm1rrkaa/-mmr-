import { save, commit } from '../core/save.js';
import { addGifts } from './progress.js';
import { sfx } from '../core/audio.js';
import { hud } from '../ui/hud.js';
import { item } from '../art/gear.js';

/** Small secrets that nobody tells about. Each one is counted once and paid with thirty-one gifts. */
export const EGGS = {
  konami: 'Читы? На MMR? Держи 31 подарок и больше так не делай. Или делай.',
  moon: 'Луна потрогана. Она всё это время была из сыра. Почти.',
  still: 'Ты стоишь уже полминуты. Геннадий впечатлён: обычно так умеет только он.',
  midnight: 'Сейчас и правда 23:48. Мы тут ни при чём. Наверное.',
  self: 'Ты запустил mmr.exe внутри mmr.exe. Где-то заплакал один сборщик мусора.',
  tree: 'Ёлка мигает: 23… 48… Ты досчитал. Она тебя запомнит.',
};
export function egg(id) {
  if (save.eggs[id]) return false;
  save.eggs[id] = 1;
  addGifts(31);
  commit();
  sfx('secret');
  hud.toast(EGGS[id], item('star'));
  return true;
}
export const eggsFound = () => Object.keys(EGGS).filter(k => save.eggs[k]).length;

const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
let at = 0;
addEventListener('keydown', e => { at = e.code === CODE[at] ? at + 1 : e.code === CODE[0] ? 1 : 0; if (at === CODE.length) { at = 0;
  egg('konami'); } });
