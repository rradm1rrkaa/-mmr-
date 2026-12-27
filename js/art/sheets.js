import { image } from '../core/assets.js';
import { view } from '../core/view.js';
import { HEADS } from '../data/heads.js';
import { HEROES } from '../data/heroes.js';
import { CAST, FRAMES, figure } from './rig.js';
import { makeCanvas } from './paint.js';

const PNG_FRAMES = ['idle', 'run_1', 'run_2', 'run_3', 'run_4', 'jump', 'crouch'], four = name => [1, 2, 3, 4].map(n => `${name}_${n}`);
/** Heroes with a pose for their move have more pictures; a second body has the usual ones and breathes. */
function framesOf(folder) {
  const [id, form] = folder.replace('_ny', '').split('_'), h = HEROES[id];
  return [...PNG_FRAMES, ...(folder.endsWith('_ny') || h?.cast ? ['idle_2'] : []), ...(h?.cast && !form ? four('ult') : []),
    ...(h?.ult2 && !form ? four('ult2') : [])];
}

/** Frames of one character, rescaled once per screen size and then drawn one to one. */
class Sheet {
  constructor(id, { w, h, base, unit }) {
    Object.assign(this, { id, w, h, base, unit, art: {}, ready: {}, epoch: -1, cache: {} });
  }
  get(frame) {
    if (this.epoch !== view.epoch) { this.cache = {}; this.epoch = view.epoch; }
    const name = this.art[frame] ? frame : this.art.idle ? 'idle' : null;
    if (!name) return null;
    return (this.cache[name] ||= this.scale(name));
  }
  scale(name) {
    const S = view.S, cv = makeCanvas(this.w * S, this.h * S), cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = this.unit > S;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(this.art[name], 0, 0, cv.width, cv.height);
    return { cv, ax: 32 * S, ay: this.base * S, head: this.head(name) };
  }
}

class PngSheet extends Sheet {
  constructor(folder) {
    const ny = folder.endsWith('_ny');
    super(folder, { w: 64, h: ny ? 96 : 80, base: ny ? 95 : 79, unit: 8 });
    this.ny = ny;
  }
  load(frames = framesOf(this.id)) {
    return Promise.all(frames.map(f => (this.ready[f] ||= image(`sprites/heroes/${this.id}/${f}.png`)
      .then(im => { this.art[f] = im; }, e => { delete this.ready[f]; throw e; }))));
  }
  /** Where a hat goes: centre, height above the feet, width. */
  head(name) {
    const h = HEADS[this.id.replace('_ny', '')]?.[name];
    return h ? { x: h[0] - 32, y: h[1] - 79, w: h[2] } : { x: 0, y: -70, w: 22 };
  }
}

const SHIFT = { idle: [0, 0], idle_2: [0, 1], run_1: [3, -1], run_2: [3, -2], run_3: [3, -1], run_4: [3, -2], jump: [1, -6], crouch: [0,
  10] };
class DrawnSheet extends Sheet {
  constructor(id) {
    super(id, { w: 64, h: 96, base: 95, unit: 1 });
    this.spec = CAST[id];
    for (const f of FRAMES) Object.defineProperty(this.art, f, { get: () => this.paint(f), enumerable: true });
    this.drawn = {};
  }
  paint(f) { return (this.drawn[f] ||= figure(this.spec, f).canvas()); }
  load() { return Promise.resolve(); }
  head(name) {
    const [dx, dy] = SHIFT[name] || [0, 0], [x, top, w] = this.spec.hat || [0, 33, 24];
    return { x: x + dx, y: dy - 33 - top, w };
  }
}

/** Chroma Punk: eight colour sets of the same frames that replace each other. More colours arrive as they load. */
class ChromaSheet {
  constructor(ny) {
    this.id = 'chroma';
    this.sets = ['punk', ...[1, 2, 3, 4, 5, 6, 7].map(n => `chroma${n}`)].map(n => sheet(ny ? `${n}_ny` : n));
    this.on = [];
    this.ny = ny;
  }
  get base() { return this.sets[0].base; }
  load() {
    if (!this.busy) {
      this.busy = this.sets[0].load().then(() => { this.on.push(this.sets[0]); });
      this.busy.then(async () => {
        for (const s of this.sets.slice(1)) await s.load().then(() => this.on.push(s), () => {});
      }, () => { this.busy = null; });
    }
    return this.busy;
  }
  get(frame) {
    if (!this.on.length) return null;
    return this.on[Math.floor(performance.now() / 260) % this.on.length].get(frame);
  }
}

const sheets = new Map();
export function sheet(id) {
  if (!sheets.has(id)) {
    const name = id.replace('_ny', '');
    sheets.set(id, CAST[name] ? new DrawnSheet(name) : name === 'chroma' ? new ChromaSheet(id.endsWith('_ny')) : new PngSheet(id));
  }
  return sheets.get(id);
}
