import { TAU, rnd, clamp, dist, angleDiff } from '../core/util.js';
import { ARMS } from '../data/stuff.js';
import { arm } from '../art/gear.js';
import { C } from '../art/palette.js';
import { sfx } from '../core/audio.js';
import { fxArt } from './hero.js';

/** One trigger pull. `h` is the shooter, `a` the angle, `pow` the damage multiplier. */
export function shoot(w, h, kind, a, pow) {
  const d = ARMS[kind], x = h.x + Math.cos(a) * 20, y = h.muzzleY + Math.sin(a) * 18, cos = Math.cos(a), sin = Math.sin(a);
  const add = o => w.shot({ kind, team: h.team, owner: h, x, y, vx: cos * d.speed, vy: sin * d.speed, g: d.g || 0, r: 5, dmg: d.dmg * pow,
    life: 1.6, a, ...o });
  if (kind === 'snow') { add({ kick: 60 }); w.sfx('snow', x); w.puff(x, y, 4, C.white, 50); }
  if (kind === 'mandarin') {
    for (let i = 0; i < d.pellets; i++) {
      const b = a + (i - 2.5) * 0.075 + rnd(-0.03, 0.03), v = d.speed * rnd(0.88, 1.08);
      add({ vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: 4, life: 0.5, kick: 130, a: b });
    }
    h.vx -= cos * 90;
    w.sfx('mandarin', x); w.puff(x, y, 9, '#f29a2e', 120); w.shake(0.18);
  }
  if (kind === 'salute') { add({ r: 6, life: 2.4, blast: d.blast, breaks: true, kick: 220 }); w.sfx('rocket', x); w.puff(x, y, 10,
    C.lemon, 110); w.shake(0.22); }
  if (kind === 'icicle') { add({ pierce: 99, r: 5, kick: 90 }); w.sfx('ice', x); w.puff(x, y, 5, '#bfe9f7', 90); }
  if (kind === 'sparkler') {
    const b = a + rnd(-0.16, 0.16), v = d.speed * rnd(0.8, 1.25);
    add({ vx: Math.cos(b) * v + h.vx * 0.5, vy: Math.sin(b) * v, r: 6, life: 0.3, pierce: 2, burn: 2.2, kick: 10 });
    w.sfx('spark', x);
  }
  if (kind === 'garland') zap(w, h, x, y, a, d.dmg * pow);
  if (kind === 'mic') { add({ r: 15, life: 0.75, pierce: 99, sweep: true, kick: 330, ghost: true }); w.sfx('mic', x); w.shake(0.12); }
  if (kind === 'skate') { add({ r: 8, life: 2.6, bounce: 3, back: true, pierce: 99, kick: 80, rehit: 0.45 }); w.sfx('skate', x); }
  if (kind === 'blower') {
    const b = a + rnd(-0.07, 0.07);
    add({ vx: Math.cos(b) * d.speed, vy: Math.sin(b) * d.speed, r: 5, life: 0.8, slow: 1.1, kick: 36 });
    h.vx -= cos * 12;
    w.sfx('blower', x);
  }
}

/** Lightning: nearest target in a wide cone, then two jumps to neighbours. */
function zap(w, h, x, y, a, dmg) {
  const hitList = [];
  let px = x, py = y, best = null, score = 1e9;
  for (const f of w.targets(h.team)) {
    const d = dist(x, y, f.x, f.y - f.h / 2), off = Math.abs(angleDiff(a, Math.atan2(f.y - f.h / 2 - y, f.x - x)));
    if (d < 250 && off < 0.75 && d + off * 160 < score && w.clear(x, y, f.x, f.y - f.h / 2)) { best = f; score = d + off * 160; }
  }
  const pts = [[x, y]];
  while (best && hitList.length < 3) {
    hitList.push(best);
    pts.push([best.x, best.y - best.h / 2]);
    w.damage(best, dmg * [1, 0.75, 0.5][hitList.length - 1], { x: px, y: py, kick: 60, stun: 0.25, owner: h, kind: 'garland' });
    [px, py] = pts.at(-1);
    best = null;
    let near = 150;
    for (const f of w.targets(h.team)) { const d = dist(px, py, f.x, f.y - f.h / 2); if (!hitList.includes(f) && d < near) { near = d;
      best = f; } }
  }
  if (pts.length === 1) pts.push([x + Math.cos(a) * 130, y + Math.sin(a) * 130]);
  w.fx.push({ kind: 'zap', pts, t: 0, life: 0.18 });
  w.sfx('zap', x);
  w.shake(0.08);
}

export function drawShot(cx, s, t, st) {
  const x = Math.round(s.x), y = Math.round(s.y);
  const spin = (img, a) => { cx.save(); cx.translate(x, y); cx.rotate(a); cx.drawImage(img, -img.width >> 1, -img.height >> 1);
    cx.restore(); };
  switch (s.kind) {
    case 'snow': case 'foesnow': cx.drawImage(arm('snow'), x - 6, y - 6); break;
    case 'mandarin': cx.fillStyle = C.line; cx.fillRect(x - 3, y - 3, 7, 6); cx.fillStyle = '#f29a2e'; cx.fillRect(x - 2, y - 2, 5, 4);
      cx.fillStyle = '#ffd27a'; cx.fillRect(x - 1, y - 2, 3, 1); break;
    case 'salute': cx.save(); cx.translate(x, y); cx.rotate(Math.atan2(s.vy, s.vx)); cx.fillStyle = C.line; cx.fillRect(-8, -4, 17, 8);
      cx.fillStyle = C.red; cx.fillRect(-7, -3, 12, 6); cx.fillStyle = C.lemon; cx.fillRect(5, -3, 3, 6); cx.fillRect(-3, -3, 2, 6);
      cx.restore(); st.light(x, y, 70, '#ffcf87', 0.9); st.glow(x, y, 22, '#ffb347', 0.8); break;
    case 'icicle': case 'shard': cx.save(); cx.translate(x, y); cx.rotate(Math.atan2(s.vy, s.vx)); cx.fillStyle = '#4a9fc8';
      cx.fillRect(-9, -2, 16, 5); cx.fillStyle = '#dff6ff'; cx.fillRect(-8, -1, 17, 2); cx.fillRect(8, 0, 4, 1); cx.restore(); st.glow(x,
      y, 16, '#8fdcff', 0.5); break;
    case 'sparkler': { const u = s.life / 0.3; cx.fillStyle = u > 0.6 ? C.white : u > 0.3 ? C.lemon : '#ff9a4a';
      const z = u > 0.4 ? 3 : 2; cx.fillRect(x - 1, y - 1, z, z); st.light(x, y, 46, '#ffd98a', 0.3); break; }
    case 'mic': { const k = 1 - s.life / 0.75; cx.save(); cx.translate(x, y); cx.rotate(s.a); cx.strokeStyle = C.lemon; for (let i = 0;
      i < 3; i++) { cx.globalAlpha = (1 - k) * (1 - i * 0.28); cx.lineWidth = 3 - i; cx.beginPath(); cx.arc(-14 - i * 7, 0, 16 + k * 10,
      -0.95, 0.95); cx.stroke(); } cx.restore(); cx.globalAlpha = 1; st.glow(x, y, 40, '#ffe9a0', 0.4 * (1 - k)); break; }
    case 'skate': spin(arm('skate'), t * 22); break;
    case 'blower': cx.fillStyle = C.frost; cx.fillRect(x - 3, y - 3, 6, 6); cx.fillStyle = C.white; cx.fillRect(x - 3, y - 3, 4, 4); break;
    case 'carrot': cx.save(); cx.translate(x, y); cx.rotate(Math.atan2(s.vy, s.vx)); cx.fillStyle = C.line; cx.fillRect(-9, -4, 17, 8);
      cx.fillStyle = '#f2902e'; cx.fillRect(-7, -3, 11, 6); cx.fillRect(4, -2, 4, 4); cx.fillStyle = C.mint; cx.fillRect(-10, -3, 3, 6);
      cx.restore(); break;
    case 'wave': cx.strokeStyle = s.c || C.mint; cx.lineWidth = 2; cx.globalAlpha = clamp(s.life * 2, 0, 1); cx.beginPath(); cx.arc(x, y,
      7, s.a - 1.1, s.a + 1.1); cx.stroke(); cx.globalAlpha = 1; st.glow(x, y, 14, C.mint, 0.4); break;
    case 'rasengan': { const im = fxArt('rasengan'); cx.save(); cx.translate(x, y); cx.rotate(t * 14); cx.imageSmoothingEnabled = true;
      if (im) cx.drawImage(im, -21, -21, 42, 42); cx.restore(); cx.imageSmoothingEnabled = false; st.light(x, y, 120, '#8fe8ff', 1);
      st.glow(x, y, 46, '#5ad0ff', 0.8); break; }
    case 'aah': case 'hold': { const k = clamp(Math.ceil((1 - s.life / s.max) * 6), 1, 4), im = fxArt(`${s.kind}_${k}`);
      if (im) cx.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); st.light(x, y, 90, s.kind === 'aah' ? '#ffb347' : '#8a7cff',
        0.9);
      break; }
    case 'word': st.over((m) => s.paint(m, s, st)); st.light(x, y, 46, s.c, 0.5); break;
    default: s.draw?.(cx, s, t, st);
  }
}
export const ring = (w, h, n, make) => { for (let i = 0; i < n; i++) make(i / n * TAU, i); sfx('mic'); };
