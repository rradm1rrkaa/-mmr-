import { sprite } from '../art/paint.js';
import { C } from '../art/palette.js';
import { rnd, hash } from '../core/util.js';

const art = f => sprite(`finch${f}`, 14, 12, q => {
  if (f === 'fly0') q.poly([7, 6, 1, 0, 4, 7], '#3a3a52').poly([7, 6, 13, 1, 10, 7], '#3a3a52');
  if (f === 'fly1') q.poly([7, 5, 2, 11, 5, 5], '#3a3a52').poly([7, 5, 12, 11, 9, 5], '#3a3a52');
  q.e(7, 6.5, 4, 3.4, '#d9566a').r(4, 3, 5, 3, '#2a2a40').r(2, 6, 3, 2, '#3a3a52').p(10, 5, C.gold).p(8, 4, C.white);
  if (!f.startsWith('fly')) q.p(6, 10, C.wood).p(8, 10, C.wood);
  q.out();
});
/** Bullfinches hop on the snow and take off when somebody comes too close. */
export class Birds {
  constructor(level, spots) { this.list = spots.flatMap((x, i) => Array.from({ length: 2 + i % 2 }, (_, k) => ({ home: x + k * 16 - 14,
    x: x + k * 16 - 14, y: level.groundAt(x + k * 16), dir: k % 2 ? 1 : -1, t: rnd(4), st: 'sit', vx: 0, vy: 0 }))); this.level = level; }
  update(w, dt) {
    for (const b of this.list) {
      b.t += dt;
      const near = w.heroes.some(h => Math.abs(h.x - b.x) < 62 && Math.abs(h.y - b.y) < 90);
      if (b.st === 'sit') {
        if (near) { b.st = 'fly'; b.t = 0; b.dir = w.me && w.me.x > b.x ? -1 : 1; b.vx = b.dir * rnd(70, 120); b.vy = -rnd(90, 140);
          w.sfx('squeak', b.x, 1.6, 0.25); } else if (b.t > 1.4 + hash(b.home, 3) * 2) { b.t = 0; b.dir = Math.random() < 0.5 ? -1 : 1;
          b.x += b.dir * 4; b.hop = 0.18; }
        b.hop = Math.max(0, (b.hop || 0) - dt);
      } else if (b.t < 4) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 14 * dt;
        } else if (!w.heroes.some(h => Math.abs(h.x - b.home) < 420)) { b.st = 'sit'; b.t = 0; b.x = b.home;
        b.y = this.level.groundAt(b.home); }
    }
  }
  draw(cx, st, t) {
    for (const b of this.list) {
      if (!st.sees(b.x, b.y, 20) || (b.st === 'fly' && b.t > 4)) continue;
      const im = art(b.st === 'fly' ? `fly${Math.floor(t * 14 + b.home) % 2}` : '');
      cx.save(); cx.translate(Math.round(b.x), Math.round(b.y - (b.hop > 0 ? 3 : 0)) + 1); if (b.dir < 0) cx.scale(-1, 1);
        cx.drawImage(im, -7, -12); cx.restore();
    }
  }
}
