import { HEROES } from '../data/heroes.js';
import { save, commit } from '../core/save.js';
import { clamp, approach } from '../core/util.js';
import { statsOf } from './stats.js';

/** Numbers of the gym: what a hero can lift and how fast he can run. No pictures here, so tests can check the rules. */
export const SETS = 3, TOP = 10;
const today = () => new Date().toISOString().slice(0, 10);
/** Muscles grow three sets a day; after that one can still train for a record. */
export function setsLeft() {
  const g = save.gym;
  if (g.day !== today()) { g.day = today(); g.left = SETS; }
  return g.left;
}
/** A gain for one set, `score` is from 0 to 5: up to half a level, slower near the ceiling. */
export const gain = (score, now) => Math.round(Math.max(0, Math.min(TOP - now, score / 5 * 0.5 * (now > 6 ? 0.6 : 1))) * 100) / 100;

/** The heaviest bar the hero can press once today, kg. A beginner has about 50: no speed of fingers will lift 150. */
export function maxPress(g = save.gym) {
  const own = statsOf(save.hero, { ...save, gym: { power: 0, speed: 0 } }).p;
  return Math.round(40 + own * 10 + g.power * 9);
}
/** The top speed the hero can hold on the belt, km/h. */
export function maxRun(g = save.gym) {
  const own = statsOf(save.hero, { ...save, gym: { power: 0, speed: 0 } }).s;
  return Math.round((9 + (own - 17) * 0.7 + g.speed * 0.9) * 10) / 10;
}
/** Plates for one side of a twenty-kilo bar, the biggest first. */
export function plates(kg) {
  let side = (kg - 20) / 2;
  const list = [];
  for (const p of [25, 20, 15, 10, 5, 2.5]) while (side >= p - 0.01) { list.push(p); side -= p; }
  return list;
}

// ---- the bench -------------------------------------------------------------------------------------
/** About seven presses a second is full effort; a faster finger adds nothing, only a stronger hero does. */
const PUSH = 0.16, TIRE = 1.05, FULL = 1.25;
export class Press {
  constructor(weight, max, spotter = false) {
    Object.assign(this, { weight, max, spotter, h: 1, v: 0, e: 0, reps: 0, st: 'top', t: 0, idle: 0, stuck: 0, helped: false,
      crushed: false, over: false });
  }
  /** Every repetition takes a little: after ten of them the muscles hold a quarter less. */
  get power() { return this.max / (1 + this.reps / 30); }
  /** Which share of the full effort only keeps the bar in the air. */
  get need() { return this.weight / this.power; }
  go(st) { this.st = st; this.t = 0; this.stuck = 0; this.event = st; }
  tap() {
    this.e = Math.min(FULL, this.e + PUSH);
    this.idle = 0;
    if (this.st === 'top' && this.t > 0.15) this.go('down');
  }
  /** Leaves the bar on the rack: only from straight arms, otherwise the set simply goes on. */
  rack() { if (this.st === 'top') this.go('rack'); }
  update(dt) {
    this.event = '';
    this.t += dt;
    this.idle += dt;
    this.e *= Math.exp(-dt * TIRE);
    if (this.st === 'top') { this.h = 1; this.v = 0; if (this.idle > 1.7 && this.t > 1.7) this.go('rack'); }
    else if (this.st === 'down') { this.h = Math.max(0, 1 - this.t / 0.75); if (this.h <= 0) { this.v = 0; this.go('push'); } }
    else if (this.st === 'push') this.push(dt);
    else if (this.st === 'help') { this.h = approach(this.h, 1, dt / 1.2); if (this.h >= 1 && this.t > 1.3) this.go('rack'); }
    else if (this.st === 'crush') { this.h = approach(this.h, 0, dt * 3); if (this.t > 2.4) this.over = true; }
    else if (this.st === 'rack' && this.t > 0.8) this.over = true;
    return this.event;
  }
  push(dt) {
    // The famous dead point is a little below the middle.
    const dead = 0.06 * Math.exp(-(((this.h - 0.42) / 0.16) ** 2)), to = clamp((this.e / this.need - 1 - dead) * 2.6, -1.4, 1.15);
    this.v = this.h <= 0 && to < 0 ? 0 : approach(this.v, to, 6 * dt);
    this.h = clamp(this.h + this.v * dt, 0, 1);
    this.stuck = this.h < 0.03 ? this.stuck + dt : 0;
    if (this.h >= 1) { this.reps++; this.go('top'); this.event = 'rep'; if (this.reps >= 15) this.go('rack'); return; }
    if (this.t > 8 || this.stuck > 2.8) { this.helped = this.spotter; this.crushed = !this.spotter;
      this.go(this.spotter ? 'help' : 'crush'); }
  }
  /** Many repetitions with a serious weight are worth more than one record; under a third of the maximum is only a warm-up. */
  get score() {
    const k = this.weight / this.max;
    if (k < 0.35) return 0;
    return Math.min(5, this.reps * k * k * 1.3) * (this.crushed ? 0.4 : 1) * (this.spotter ? 0.85 : 1);
  }
}

// ---- the treadmill ---------------------------------------------------------------------------------
export const RUN_TIME = 20;
const CADENCE = 8;
export class Run {
  constructor(speed, max) {
    Object.assign(this, { speed, max, belt: 0, pos: 0.55, cad: 0, since: 9, side: '', steps: 0, trip: 0, st: 'count', t: 3, dist: 0,
      over: false, thrown: false, legsV: 0 });
  }
  /** Legs get tired, and the sooner the faster the belt runs. */
  get legs() { return this.max * (1 - 0.0045 * (this.st === 'run' ? this.t : 0) * Math.min(1.2, this.belt / this.max)); }
  get pace() { return Math.min(this.cad, 1 / Math.max(0.05, this.since)); }
  /** How many steps a second the belt asks for right now. */
  get need() { return this.belt / this.legs * CADENCE; }
  /** Left and right in turn. The same foot twice is a stumble. */
  step(side) {
    if (this.st !== 'run') return '';
    if (side === this.side) { this.trip = 0.4; this.cad *= 0.55; return 'trip'; }
    const now = Math.min(11, 1 / Math.max(0.05, this.since));
    this.cad = this.steps ? this.cad + (now - this.cad) * 0.4 : 3;
    this.since = 0;
    this.side = side;
    this.steps++;
    return 'step';
  }
  change(d) { this.speed = clamp(this.speed + d, 3, 30); }
  update(dt) {
    if (this.st === 'count') { this.t -= dt; if (this.t <= 0) { this.st = 'run'; this.t = 0; } return; }
    if (this.st !== 'run') return;
    this.t += dt;
    this.since += dt;
    this.trip = Math.max(0, this.trip - dt);
    this.belt = approach(this.belt, this.speed, Math.max(3, this.speed / 2.4) * dt);
    this.legsV = this.legs * Math.min(1.04, this.pace / CADENCE) * (this.trip > 0 ? 0.5 : 1);
    this.pos = Math.min(1, this.pos + (this.legsV - this.belt) * 0.042 * dt);
    this.dist += this.belt / 3.6 * dt;
    if (this.pos <= 0) { this.st = 'fly'; this.thrown = true; this.over = true; } else if (this.t >= RUN_TIME) { this.st = 'done';
      this.over = true; }
  }
  /** The average speed of the belt decides, and flying off costs a half. */
  get score() {
    const k = this.t > 1 ? this.dist / this.t * 3.6 / this.max : 0, held = Math.min(1, this.t / RUN_TIME);
    return k < 0.35 ? 0 : Math.min(5, 5 * k * 1.2) * held * (this.thrown ? 0.5 : 1);
  }
}

/** Writes the result of a set down and tells what has changed. */
export function finish(kind, score, record) {
  const g = save.gym, key = kind === 'bench' ? 'power' : 'speed', counts = setsLeft() > 0 && score > 0, d = counts ? gain(score,
    g[key]) : 0, top = kind === 'bench' ? 'best' : 'run';
  const was = kind === 'bench' ? maxPress() : maxRun(), fresh = record > (g[top] || 0);
  if (counts) g.left--;
  g[key] = Math.round((g[key] + d) * 100) / 100;
  if (fresh) g[top] = record;
  commit();
  return { d, was, now: kind === 'bench' ? maxPress() : maxRun(), fresh, name: HEROES[save.hero].name };
}
