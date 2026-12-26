import { clamp, lerp } from '../core/util.js';
import { PROPS } from '../art/props.js';

/** A level is plain data collected by this builder: solids, platforms, props, things to use, creatures. */
export class Level {
  constructor(id, o) {
    Object.assign(this, { id, name: '', w: 1000, h: 400, sky: null, amb: null, bg: '#15131f', music: 'home', snow: 0, wind: 0,
      time: false, hums: [], ...o });
    this.solids = []; this.plats = []; this.ladders = []; this.walls = []; this.props = []; this.lights = []; this.uses = [];
      this.doors = {};
    this.npcs = []; this.foes = []; this.items = []; this.zones = []; this.spots = {}; this.floor = o.floor ?? this.h; this.tips = [];
      this.fakes = [];
  }
  /** Snow line of an outdoor level: [x, y, x, y, ...]. */
  terrain(...pts) { this.ground = pts; return this; }
  groundAt(x) {
    const p = this.ground;
    if (!p) return this.floor;
    if (x <= p[0]) return p[1];
    for (let i = 2; i < p.length; i += 2) {
      if (x <= p[i]) {
        const t = (x - p[i - 2]) / (p[i] - p[i - 2]);
        return lerp(p[i - 1], p[i + 1], t * t * (3 - 2 * t));
      }
    }
    return p.at(-1);
  }
  solid(x, y, w, h, m = 'rock', o = {}) { const s = { x, y, w, h, m, ...o }; this.solids.push(s); return s; }
  plat(x, y, w, style = 'plank', o = {}) { const p = { x, y, w, style, dx: 0, dy: 0, ...o }; this.plats.push(p); return p; }
  ladder(x, y, h, style = 'wood') { this.ladders.push({ x: x - 9, y, w: 18, h, style }); return this; }
  wall(x, y, w, h, style) { this.walls.push({ x, y, w, h, style }); return this; }
  spot(id, x, y) { this.spots[id] = { x, y: y ?? this.groundAt(x) }; return this; }
  /** A door that a fight or a story can shut: solid only while `off` is false. */
  gate(x, y, w, h, o = {}) { return this.solid(x, y, w, h, 'metal', { gate: true, ghost: true, off: true, ...o }); }
  fake(x, y, w, h, m = 'rock') { this.fakes.push({ x, y, w, h, m }); return this; }
  /** `x` is the centre, `y` the bottom edge; without `y` the prop stands on the ground, sunk a little into the snow. */
  prop(name, x, y, o = {}) {
    const d = PROPS[name];
    if (!d) throw new Error(`Нет декорации ${name}`);
    const w = o.w || d.w, h = o.h || d.h, base = y ?? this.groundAt(x) + (this.ground ? 4 : 0), { z = 0, flip = false, near, ...rest } = o;
    const p = { name, d, x: Math.round(x - w / 2), y: Math.round(base - h), w, h, z, flip, near, o: rest };
    this.props.push(p);
    for (const [px, py, pw] of d.plats || []) this.plat(p.x + px, p.y + py, pw, 'none');
    return p;
  }
  light(x, y, r, color = '#ffd9a0', k = 1, when = 'always') { this.lights.push([x, y, r, color, k, when]); return this; }
  /** Something the action key works on. `fn(world, hero)` may be async: the hero waits for it. */
  use(x, y, label, fn, o = {}) { const u = { x, y, r: 34, label, fn, ...o }; this.uses.push(u); return u; }
  look(x, y, text, o = {}) { return this.use(x, y, o.label || 'осмотреть', w => w.host.look(typeof text === 'function' ? text() : text,
    o), { look: true, ...o }); }
  door(id, x, y, to, label, o = {}) {
    this.spot(id, x, y);
    this.doors[id] = { x, y, to };
    return this.use(x, y, label, w => w.host.travel(...to), { r: 30, door: true, ...o });
  }
  npc(id, x, o = {}) { this.npcs.push({ id, x, y: o.y ?? this.groundAt(x), ...o }); return this; }
  foe(kind, x, y, o = {}) { this.foes.push({ kind, x, y: y ?? this.groundAt(x) - 2, o }); return this; }
  item(kind, id, x, y, o = {}) { this.items.push({ kind, id, x, y: y ?? this.groundAt(x) - 14, ...o }); return this; }
  gifts(x, y, n, dx = 22, arc = 0, kind = 0) {
    for (let i = 0; i < n; i++) this.item('gift', kind, x + i * dx, y - Math.sin(n > 1 ? i / (n - 1) * Math.PI : 0) * arc);
    return this;
  }
  zone(x, y, w, h, fn, o = {}) { this.zones.push({ x, y, w, h, fn, once: true, ...o }); return this; }
  tip(x, text, o = {}) { this.tips.push({ x, y: o.y ?? this.groundAt(x) - 104, text, ...o }); return this; }
  inside(x, y) { return x === clamp(x, 0, this.w) && y === clamp(y, 0, this.h); }
}
