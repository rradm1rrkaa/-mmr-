import { view } from './view.js';
import { C } from '../art/palette.js';

/** Pixel text on the main canvas; the size follows the density of the screen, not the scale of the world. */
export const textScale = () => Math.max(2, Math.round(1.9 * view.dpr), Math.round(view.S * 0.9 - (view.dpr > 1.4 ? 9 : 0)));
export function write(cx, str, x, y, { color = C.white, k = 1, align = 'center', edge = C.line, alpha = 1 } = {}) {
  const px = Math.max(1, Math.round(textScale() * k));
  cx.font = `${12 * px}px mmr`;
  cx.textAlign = 'left';
  cx.textBaseline = 'alphabetic';
  const w = cx.measureText(str).width, X = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x), Y = Math.round(y);
  cx.globalAlpha = alpha;
  if (edge) {
    cx.fillStyle = edge;
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) cx.fillText(str, X + a * px, Y + b * px);
  }
  cx.fillStyle = color;
  cx.fillText(str, X, Y);
  cx.globalAlpha = 1;
  return w;
}
export function wrap(cx, str, max, k = 1) {
  cx.font = `${12 * Math.max(1, Math.round(textScale() * k))}px mmr`;
  const lines = [''];
  for (const word of str.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (cx.measureText(next).width > max && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next;
  }
  return lines;
}
/** Speech balloon in the style of the panels: dark box, light text, a tail down to the speaker. */
export function bubble(cx, str, x, y, { max = 210, color = C.white, alpha = 1 } = {}) {
  const px = textScale(), S = view.S, lines = wrap(cx, str, max * px / 2), lh = 12 * px, p = 5 * px;
  const w = Math.max(...lines.map(l => cx.measureText(l).width)) + p * 2, h = lines.length * lh + p * 1.6;
  const X = Math.round(Math.max(6, Math.min(view.W - w - 6, x - w / 2))), Y = Math.round(Math.max(6, y - h - 7 * px));
  cx.globalAlpha = alpha;
  cx.fillStyle = C.line;
  cx.fillRect(X - px, Y, w + px * 2, h);
  cx.fillRect(X, Y - px, w, h + px * 2);
  cx.fillStyle = C.navy;
  cx.fillRect(X, Y, w, h);
  cx.fillStyle = C.snow;
  cx.fillRect(X, Y - px, w, px * 2);
  cx.fillStyle = C.line;
  for (let i = 0; i < 4; i++) cx.fillRect(Math.round(x) - (4 - i) * px, Y + h + (i + 1) * px, (4 - i) * 2 * px, px);
  cx.fillStyle = color;
  cx.textAlign = 'left';
  cx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => cx.fillText(l, X + p, Y + p * 0.6 + (i + 0.82) * lh));
  cx.globalAlpha = 1;
  return S;
}
