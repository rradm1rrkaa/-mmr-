// Draws assets/favicon.png with the game's own painter. Run: node tools/build-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { Px } from '../js/art/paint.js';
import { C } from '../js/art/palette.js';

export function png(q, k = 1) {
  const w = q.w * k, h = q.h * k, raw = Buffer.alloc((w * 4 + 1) * h), px = new Uint8Array(q.d.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (Math.floor(y / k) * q.w + Math.floor(x / k)) * 4, o = y * (w * 4 + 1) + 1 + x * 4;
    for (let c = 0; c < 4; c++) raw[o + c] = px[i + c];
  }
  const chunk = (type, data) => {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length, 0);
    b.write(type, 4, 'latin1');
    data.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, {
    level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const q = new Px(32, 32);
q.rr(0, 0, 32, 32, C.navy, 3).e(16, 17, 13, 13, C.line).e(16, 17, 12, 12, C.gold).e(16, 17, 10, 10, '#f6efcf');
for (let i = 0; i < 12; i++) q.p(16 + Math.cos(i / 6 * Math.PI) * 8.5, 17 + Math.sin(i / 6 * Math.PI) * 8.5, C.wine);
q.l(16, 17, 11, 10, C.line, 2).l(16, 17, 15, 12, C.line, 2).r(15, 16, 2, 2, C.red);
q.r(5, 3, 22, 3, C.white).r(8, 2, 16, 2, C.white).r(4, 6, 5, 2, C.white).r(22, 6, 6, 2, C.snow).r(6, 8, 2, 2, C.snow).r(24, 8, 2, 3,
  C.snow);
writeFileSync(new URL('../assets/favicon.png', import.meta.url), png(q, 6));
console.log('favicon.png готов');
