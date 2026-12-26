// Builds assets/mmr.ttf, the game's own pixel font. Run: node tools/build-font.mjs
// A glyph is one digit per row in base 32 (five pixels wide or less) or two hex digits per row after '#'.
import { writeFileSync } from 'node:fs';

const U = 100, EM = 12, BASE = 9;
const G = {};
const add = (chars, w, start, rows) => {
  const bits = rows[0] === '#' ? rows.slice(1).match(/../g).map(h => parseInt(h, 16)) : [...rows].map(c => parseInt(c, 32));
  for (const ch of chars) G[ch] = { w, start, bits };
};
const table = `
AА 5 2 EHHVHHH|BВ 5 2 UHHUHHU|CС 5 2 EHGGGHE|D 5 2 UHHHHHU|EЕ 5 2 VGGUGGV|F 5 2 VGGUGGG|G 5 2 EHGNHHE|HН 5 2 HHHVHHH
I 3 2 7222227|J 4 2 1111996|KК 5 2 HIKOKIH|L 4 2 888888F|MМ 5 2 HRLLHHH|N 5 2 HPLLJHH|OО 5 2 EHHHHHE|PР 5 2 UHHUGGG
Q 5 2 EHHHLID|R 5 2 UHHUKIH|S 5 2 FGGE11U|TТ 5 2 V444444|U 5 2 HHHHHHE|V 5 2 HHHHHA4|W 5 2 HHHLLRH|XХ 5 2 HHA4AHH
Y 5 2 HHA4444|Z 5 2 V1248GV|Б 5 2 VGGUHHU|Г 4 2 F888888|Д 6 2 #0E121212123F21|Ё 5 0 A0VGGUGGV|Ж 7 2 #49492A1C2A4949
З 5 2 EH161HE|И 5 2 HHJLPHH|Й 5 0 A4HHJLPHH|Л 5 2 799999H|П 5 2 VHHHHHH|У 5 2 HHHF11E|Ф 5 2 4ELLLE4
Ц 6 2 #2222222222223F01|Ч 5 2 HHHF111|Ш 5 2 LLLLLLV|Щ 6 2 #2A2A2A2A2A2A3F01|Ъ 6 2 #3010101C12121C|Ы 7 2 #41414179454579
Ь 5 2 GGGUHHU|Э 5 2 EH171HE|Ю 7 2 #4E51517151514E|Я 5 2 FHHF59H
aа 5 4 E1FHF|b 5 2 GGUHHHU|cс 4 4 78887|d 5 2 11FHHHF|eе 5 4 EHVGF|f 4 2 34E4444|g 5 4 FHHHF1E|h 5 2 GGUHHHH|i 1 2 1011111
j 3 2 101111152|k 4 2 889ACA9|l 2 2 2222221|m 5 4 QLLLL|n 5 4 UHHHH|oо 5 4 EHHHE|pр 5 4 UHHHUGG|q 5 4 FHHHF11|r 4 4 BC888
s 5 4 FGE1U|t 4 2 44E4443|u 5 4 HHHHF|v 5 4 HHHA4|w 5 4 LLLLA|xх 5 4 HA4AH|yу 5 4 HHHHF1E|z 5 4 V248V
б 5 2 3CGUHHE|в 5 4 UHUHU|г 4 4 F8888|д 6 4 #0E1212123F21|ё 5 2 A0EHVGF|ж 7 4 #492A1C2A49|з 5 4 U1E1U|и 5 4 HJLPH
й 5 1 A40HJLPH|к 4 4 9ACA9|л 5 4 7999H|м 5 4 HRLHH|н 5 4 HHVHH|п 5 4 VHHHH|т 5 4 V4444|ф 5 3 4ELLLE4|ц 6 4 #222222223F01
ч 5 4 HHF11|ш 5 4 LLLLV|щ 6 4 #2A2A2A2A3F01|ъ 6 4 #30101C121C|ы 7 4 #4141794579|ь 5 4 GGUHU|э 5 4 U171U|ю 7 4 #4E5171514E|я 5 4 FHF9H
0 5 2 EHJLPHE|1 5 2 4C4444E|2 5 2 EH1248V|3 5 2 V2421HE|4 5 2 26AIV22|5 5 2 VGU11HE|6 5 2 68GUHHE|7 5 2 V124888|8 5 2 EHHEHHE
9 5 2 EHHF12C|. 1 8 1|, 2 8 12|: 1 5 1001|; 2 5 10012|! 1 2 1111101|? 5 2 EH12404|- 3 6 7|− 4 6 F|– 4 6 F|— 6 6 #3F
+ 5 4 44V44|= 4 5 F0F|* 3 3 525|/ 5 2 11248GG|\\ 5 2 GG84211|( 2 2 1222221|) 2 2 2111112|[ 2 2 3222223|] 2 2 3111113
{ 3 2 3224223|} 3 2 6221226|< 4 2 1248421|> 4 2 8421248|" 3 2 55|' 1 2 11|« 5 4 5AKA5|» 5 4 KA5AK|% 5 2 PQ248BJ|# 5 2 AAVAVAA
& 5 2 CIK8LID|_ 5 9 V|~ 5 5 8L2|° 3 2 252|× 5 4 HA4AH|… 5 8 L|• 2 5 33|→ 7 4 #04027F0204|← 7 4 #10207F2010|↑ 5 2 4EL4444
↓ 5 2 4444LE4|♥ 7 3 #367F7F3E1C08|★ 7 2 #08087F3E1C3622|✓ 7 3 #0102442810|$ 5 2 4FKE5U4|№ 7 2 #486B6B5B4F4B48|@ 7 2 #3E415D555E403E`;
for (const item of table.trim().split(/[|\n]/)) {
  const [chars, w, start, rows] = item.trim().split(' ');
  add(chars, +w, +start, rows);
}
const pipe = { w: 1, start: 2, bits: [1, 1, 1, 1, 1, 1, 1] };
G['|'] = pipe;

/** Walk the borders of the filled cells so a glyph is a few polygons, not dozens of squares. */
function contours({ w, start, bits }) {
  const on = (x, y) => y >= 0 && y < bits.length && x >= 0 && x < w && (bits[y] >> (w - 1 - x)) & 1;
  const edges = new Map(), put = (x0, y0, x1, y1) => {
    const k = `${x0},${y0}`;
    if (!edges.has(k)) edges.set(k, []);
    edges.get(k).push([x1, y1]);
  };
  for (let y = 0; y < bits.length; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) continue;
    if (!on(x, y - 1)) put(x, y, x + 1, y);
    if (!on(x + 1, y)) put(x + 1, y, x + 1, y + 1);
    if (!on(x, y + 1)) put(x + 1, y + 1, x, y + 1);
    if (!on(x - 1, y)) put(x, y + 1, x, y);
  }
  const loops = [];
  while (edges.size) {
    const first = edges.keys().next().value;
    let key = first, dir = null;
    const loop = [];
    do {
      const outs = edges.get(key), [x, y] = key.split(',').map(Number);
      // At a corner where two cells touch diagonally keep turning right, so loops do not cross.
      let i = 0;
      if (dir && outs.length > 1) i = Math.max(0, outs.findIndex(([a, b]) => dir[0] * (b - y) - dir[1] * (a - x) > 0));
      const [nx, ny] = outs.splice(i, 1)[0], nd = [nx - x, ny - y];
      if (!outs.length) edges.delete(key);
      if (!dir || nd[0] !== dir[0] || nd[1] !== dir[1]) loop.push([x, y]);
      dir = nd;
      key = `${nx},${ny}`;
    } while (key !== first);
    loops.push(loop.map(([x, y]) => [x * U, (BASE - start - y) * U]));
  }
  return loops;
}

const chars = [' ', '\u00a0', ...Object.keys(G)].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const glyphs = [{ adv: 6, loops: contours({ w: 5, start: 2, bits: [31, 17, 17, 17, 17, 17, 31] }) }];
for (const ch of chars) glyphs.push(G[ch] ? { adv: G[ch].w + 1, loops: contours(G[ch]) } : { adv: 4, loops: [] });

const buf = n => Buffer.alloc(n);
const i16 = list => { const b = buf(list.length * 2); list.forEach((v, i) => b.writeInt16BE(v, i * 2)); return b; };
const u16 = list => { const b = buf(list.length * 2); list.forEach((v, i) => b.writeUInt16BE(v & 0xffff, i * 2)); return b; };
const u32 = list => { const b = buf(list.length * 4); list.forEach((v, i) => b.writeUInt32BE(v >>> 0, i * 4)); return b; };

const parts = [], loca = [0];
let points = 0, loopsMax = 0;
for (const g of glyphs) {
  const pts = g.loops.flat();
  if (pts.length) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), ends = [];
    let n = -1;
    for (const l of g.loops) ends.push(n += l.length);
    g.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const d = k => pts.map((p, i) => p[k] - (i ? pts[i - 1][k] : 0));
    let b = Buffer.concat([i16([g.loops.length, ...g.box]), u16(ends), u16([0]), Buffer.alloc(pts.length, 1), i16(d(0)), i16(d(1))]);
    if (b.length % 4) b = Buffer.concat([b, buf(4 - b.length % 4)]);
    parts.push(b);
    points = Math.max(points, pts.length);
    loopsMax = Math.max(loopsMax, g.loops.length);
    loca.push(loca.at(-1) + b.length);
  } else { g.box = [0, 0, 0, 0]; loca.push(loca.at(-1)); }
}
const n = chars.length + 1, seg = n, pow = 2 ** Math.floor(Math.log2(seg));
const codes = chars.map(c => c.codePointAt(0));
const sub = u16([4, 16 + seg * 8, 0, seg * 2, pow * 2, Math.log2(pow), (seg - pow) * 2, ...codes, 0xffff, 0,
  ...codes, 0xffff, ...codes.map((c, i) => i + 1 - c), 1, ...Array(seg).fill(0)]);
const cmap = Buffer.concat([u16([0, 1, 3, 1]), u32([12]), sub]);
const advMax = Math.max(...glyphs.map(g => g.adv)) * U;
const head = Buffer.concat([u32([0x10000, 0x10000, 0, 0x5f0f3cf5]), u16([3, EM * U]), u32([0, 0, 0, 0]),
  i16([0, -300, 900, 1000]), u16([0, 8]), i16([2, 1, 0])]);
const hhea = Buffer.concat([u32([0x10000]), i16([BASE * U, (BASE - EM) * U, 0]), u16([advMax]), i16([0, 0, 700, 1, 0, 0, 0, 0, 0, 0, 0]),
  u16([n])]);
const maxp = Buffer.concat([u32([0x10000]), u16([n, points, loopsMax, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0])]);
const os2 = Buffer.concat([u16([4]), i16([550]), u16([400, 5, 0]), i16([700, 600, 0, 100, 700, 600, 0, 400, 50, 500, 0]), buf(10),
  u32([0x201, 0, 0, 0]), Buffer.from('MMR '), u16([0x40, codes[0], codes.at(-1)]), i16([BASE * U, (BASE - EM) * U, 0]),
  u16([BASE * U, (EM - BASE) * U]), u32([5, 0]), i16([500, 700]), u16([0, 32, 1])]);
const names = [[1, 'mmr pixel'], [2, 'Regular'], [3, 'mmr pixel 1'], [4, 'mmr pixel'], [5, 'Version 1.0'], [6, 'mmr-pixel']];
let off = 0;
const strings = names.map(([, s]) => Buffer.from(s, 'utf16le').swap16());
const name = Buffer.concat([u16([0, names.length, 6 + names.length * 12]),
  ...names.map(([id], i) => { const b = u16([3, 1, 0x409, id, strings[i].length, off]); off += strings[i].length; return b; }),
    ...strings]);
const post = Buffer.concat([u32([0x30000, 0]), i16([-100, 100]), u32([0, 0, 0, 0, 0])]);
const tables = { 'OS/2': os2, cmap, glyf: Buffer.concat(parts), head, hhea, hmtx: Buffer.concat(glyphs.map(g => i16([g.adv * U,
  g.box[0]]))),
  loca: u32(loca), maxp, name, post };
const sum = b => {
  const p = Buffer.concat([b, buf((4 - b.length % 4) % 4)]);
  let s = 0;
  for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0;
  return s;
};
const tags = Object.keys(tables).sort(), k = tags.length, p2 = 2 ** Math.floor(Math.log2(k));
let at = 12 + k * 16;
const dir = [u32([0x10000]), u16([k, p2 * 16, Math.log2(p2), k * 16 - p2 * 16])], body = [];
for (const t of tags) {
  const b = tables[t], pad = buf((4 - b.length % 4) % 4);
  dir.push(Buffer.from(t.padEnd(4)), u32([sum(b), at, b.length]));
  body.push(b, pad);
  at += b.length + pad.length;
}
const font = Buffer.concat([...dir, ...body]);
const headAt = font.readUInt32BE(12 + tags.indexOf('head') * 16 + 8);
font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, headAt + 8);
writeFileSync(new URL('../assets/mmr.ttf', import.meta.url), font);
console.log(`mmr.ttf: ${glyphs.length} glyphs, ${font.length} bytes`);
