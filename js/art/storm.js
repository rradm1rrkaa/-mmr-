import { view } from '../core/view.js';
import { hash } from '../core/util.js';
import { lamp, makeCanvas, sprite } from './paint.js';

/**
 * The end of the world as the hero sees it: heavy clouds lit from below, a glow of fires behind the roofs, smoke, lightning and embers.
 * Everything is drawn from the clock and from repeatable noise, so the picture never touches the dice of the game.
 */
const mod = (v, n) => ((v % n) + n) % n;
const cloud = (n, lit) => sprite(`storm${n}${lit ? 'lit' : ''}`, 250, 84, q => {
  const [top, mid, low, rim] = lit ? ['#8f7fc0', '#c9bdf0', '#f2ecff', '#ffffff'] : ['#150c18', '#241320', '#3f1c26', '#8a3a26'];
  const lumps = Array.from({ length: 15 }, (_, i) => [24 + i * 14.5 + hash(i, n, 1) * 10, 40 - Math.sin(i / 14 * Math.PI) * 16 + hash(i, n,
    2) * 10, 15 + hash(i, n, 3) * 15, 11 + hash(i, n, 4) * 11]);
  for (const [x, y, a, b] of lumps) q.e(x, y + 5, a, b, rim);
  for (const [x, y, a, b] of lumps) q.e(x, y + 2, a, b, low);
  for (const [x, y, a, b] of lumps) q.e(x - 1, y - 2, a, b, mid);
  for (const [x, y, a, b] of lumps) q.e(x - 3, y - 7, a * 0.9, b * 0.85, top);
});
/** Two rows of clouds crawl at different speeds; `flash` is how brightly the lightning lights them right now. */
export function clouds(cx, w, t, camX, k, flash) {
  for (const [row, speed, y0, far] of [[0, 9, -30, 0.02], [1, 17, 2, 0.05]]) for (let i = 0; i < Math.ceil(w / 150) + 2; i++) {
    const span = (Math.ceil(w / 150) + 2) * 150, x = Math.round(mod(i * 150 + row * 70 + t * speed - camX * far, span) - 250),
      y = Math.round(
      y0 + hash(i, row, 9) * 16), n = (i + row * 2) % 4;
    cx.globalAlpha = k * (row ? 0.85 : 1);
    cx.drawImage(cloud(n, false), x, y);
    if (flash > 0.02) { cx.globalAlpha = flash * 0.75 * k; cx.drawImage(cloud(n, true), x, y); }
  }
  cx.globalAlpha = 1;
}
const smoke = () => sprite('smoke', 64, 40, q => { for (let i = 0; i < 9; i++) q.e(14 + i * 4.6, 20 + (hash(i, 5) - 0.5) * 14, 9 + hash(i,
  6) * 6,
  7 + hash(i, 7) * 5, i % 2 ? '#1a1018' : '#241620'); });
/** What burns behind the horizon. Drawn between the far and the near layers, so roofs and trees stand black against it. */
export function fires(cx, w, h, t, camX, k) {
  const span = w + 360;
  for (let i = 0; i < 6; i++) {
    const x = Math.round(mod(hash(i, 41) * 70 + i * span / 6 - camX * 0.18, span) - 180), wide = 70 + hash(i, 44) * 90,
      y = Math.round(h * 0.76 - hash(i, 43) * 16), f = 0.74 + 0.16 * Math.sin(t * (4 + i) + i) + 0.1 * Math.sin(t * 11.3 + i * 5);
    if (i % 2 === 0) for (let j = 0; j < 9; j++) { const u = mod(j * 20 + t * 11, 180); cx.globalAlpha = k * 0.42 * (1 - u / 180);
      cx.drawImage(smoke(), Math.round(x - 32 + u * 0.55 + Math.sin(u * 0.06 + i) * 7), Math.round(y - 20 - u), 64 + u * 0.45,
        40 + u * 0.25); }
    // A low and wide glow: a round one would look like a second sun.
    cx.globalCompositeOperation = 'lighter';
    cx.globalAlpha = Math.min(1, k * 0.62 * f);
    cx.drawImage(lamp('#ff5a1e'), Math.round(x - wide * 1.5), Math.round(y - wide * 0.62), wide * 3, wide * 1.1);
    cx.globalAlpha = Math.min(1, k * 0.42 * f);
    cx.drawImage(lamp('#ffb45a'), Math.round(x - wide * 0.8), Math.round(y - wide * 0.24), wide * 1.6, wide * 0.42);
    cx.globalCompositeOperation = 'source-over';
    cx.globalAlpha = k;
    for (let j = -wide * 0.36; j < wide * 0.36; j += 3) {
      const up = (1 - Math.abs(j) / (wide * 0.42)) * (9 + 13 * hash(Math.floor(j), Math.floor(t * 9 + hash(Math.floor(j), i) * 4), i));
      cx.fillStyle = '#e8481c'; cx.fillRect(Math.round(x + j), Math.round(y - up), 3, Math.ceil(up) + 6);
      cx.fillStyle = '#ffa63c'; cx.fillRect(Math.round(x + j), Math.round(y - up * 0.6), 3, Math.ceil(up * 0.6) + 6);
      if (up > 11) { cx.fillStyle = '#ffeaa0'; cx.fillRect(Math.round(x + j), Math.round(y - up * 0.28), 3, Math.ceil(up * 0.28) + 6); }
    }
  }
  cx.globalAlpha = 1;
}
/** `n` is the number of the strike: every lightning has a shape of its own. */
export function lightning(cx, w, h, n, k) {
  const path = (x, y, end, seed, step) => { const p = [[x, y]]; for (let i = 1; y < end; i++) { y += step; x += (hash(i, n,
    seed) - 0.5) * 34;
    p.push([Math.round(x), Math.round(y)]); } return p; };
  const main = path(w * (0.12 + 0.76 * hash(n, 3)), 30, h * 0.6, 21, 13), from = main[4 + n % 3] || main[0];
  for (const [line, thin] of [[main, 1], [path(from[0], from[1], from[1] + 62, 22, 9), 0.6]]) for (const [color, width, a] of [['#9a7cff',
    7, 0.35],
    ['#ffffff', 2, 1]]) {
    cx.globalAlpha = Math.min(1, k * 1.6) * a * thin;
    cx.strokeStyle = color;
    cx.lineWidth = width * thin;
    cx.beginPath();
    line.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
    cx.stroke();
  }
  cx.globalAlpha = 1;
}
const shades = new WeakMap();
/** Somebody enormous stands behind the clouds, and only the lightning shows him: now on the left, now on the right. */
export function giant(cx, w, h, art, n, k) {
  if (!shades.has(art)) {
    const cv = makeCanvas(art.width, art.height), c = cv.getContext('2d');
    c.drawImage(art, 0, 0);
    // Not quite black: the hat and the beard are still guessed, otherwise it is only a rock.
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.74;
    c.fillStyle = '#0a0510';
    c.fillRect(0, 0, cv.width, cv.height);
    shades.set(art, cv);
  }
  const S = 4, im = shades.get(art), left = n % 2, x = Math.round(left ? w * 0.03 : w * 0.97 - im.width * S), y = Math.round(h * 0.98
    - im.height * S);
  cx.globalAlpha = Math.min(1, k * 1.3) * 0.86;
  cx.save();
  cx.translate(left ? x : x + im.width * S, y);
  cx.scale(left ? S : -S, S);
  cx.drawImage(im, 0, 0);
  cx.restore();
  cx.globalAlpha = 1;
}
/** Sparks go up where the snow comes down. */
export function embers(cx, st, t, k) {
  const n = Math.round(110 * k), w = view.vw + 60, h = view.vh + 40;
  for (let i = 0; i < n; i++) {
    const z = 0.5 + hash(i, 11), x = Math.round(st.x - 30 + mod(hash(i,
      12) * w + t * 20 * z + Math.sin(t * 1.4 + i) * 15 - st.x * z * 0.7, w)),
      y = Math.round(st.y + h - 20 - mod(hash(i, 13) * h + t * (24 + z * 48) + st.y * z * 0.7, h)), s = z > 1.3 ? 3 : z > 0.85 ? 2 : 1;
    cx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 5 + i * 1.7));
    cx.fillStyle = i % 5 === 0 ? '#ffeaa0' : i % 2 ? '#ff9a3c' : '#ff5a2a';
    cx.fillRect(x, y, s, s);
    if (i % 9 === 0) st.glow(x, y, 13, '#ff8a3c', 0.4);
  }
  cx.globalAlpha = 1;
}
