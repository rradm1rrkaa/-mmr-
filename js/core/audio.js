import { save } from './save.js';
import { clamp } from './util.js';

let ac = null, broken = false, out, musicBus, sfxBus, hall, noise;
export const audio = { get ctx() { return ac; }, get music() { return musicBus; }, get hall() { return hall; }, muffle: null, log: null,
  /** Called when the sound had to be built anew: everything that played on the old device starts again. */
  reborn: [] };

function impulse(seconds) {
  const n = Math.floor(ac.sampleRate * seconds), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6;
  }
  return b;
}

/** Browsers allow sound only after a gesture, so this runs from the first key or click. */
export function unlock() {
  if (ac && !broken) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const again = !!ac;
  if (again) ac.close().catch(() => {});
  ac = new Ctx({ latencyHint: 'interactive' });
  broken = false;
  // Headphones pulled out or a driver that gave up: the next key press builds the sound anew.
  ac.addEventListener('error', () => { broken = true; });
  const squeeze = ac.createDynamicsCompressor();
  squeeze.threshold.value = -14;
  squeeze.ratio.value = 5;
  out = ac.createGain();
  out.connect(squeeze).connect(ac.destination);
  audio.muffle = ac.createBiquadFilter();
  audio.muffle.type = 'lowpass';
  audio.muffle.frequency.value = 18000;
  musicBus = ac.createGain();
  sfxBus = ac.createGain();
  hall = ac.createConvolver();
  hall.buffer = impulse(2.4);
  const wet = ac.createGain();
  wet.gain.value = 0.5;
  hall.connect(wet).connect(audio.muffle);
  musicBus.connect(audio.muffle).connect(out);
  sfxBus.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  volumes();
  if (again) for (const f of audio.reborn) f();
}
export function volumes() {
  if (!ac) return;
  const s = save.settings, t = ac.currentTime;
  out.gain.setTargetAtTime(s.mute ? 0 : 1, t, 0.02);
  musicBus.gain.setTargetAtTime(s.music ** 1.5 * 0.9, t, 0.05);
  sfxBus.gain.setTargetAtTime(s.sfx ** 1.5, t, 0.02);
}
export function muffled(on) { if (ac) audio.muffle.frequency.setTargetAtTime(on ? 700 : 18000, ac.currentTime, 0.15); }

/** One synthesised voice. `to` lets music and effects share the code. */
export function tone(o, to = sfxBus) {
  const t = o.at ?? ac.currentTime + (o.delay || 0), g = ac.createGain(), a = o.attack ?? 0.004, end = t + o.len;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol, t + a);
  if (o.hold) g.gain.setValueAtTime(o.vol, t + Math.max(a, o.len * o.hold));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  let head;
  if (o.type === 'noise') {
    head = ac.createBufferSource();
    head.buffer = noise;
    head.loop = true;
    head.loopStart = Math.random() * 0.5;
    const f = ac.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.Q.value = o.q ?? 0.8;
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), end);
    head.connect(f).connect(g);
  } else {
    head = ac.createOscillator();
    head.type = o.type;
    head.frequency.setValueAtTime(o.f, t);
    if (o.f2) head.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.bend || o.len));
    if (o.detune) head.detune.value = o.detune;
    if (o.fm) {
      const m = ac.createOscillator(), mg = ac.createGain();
      m.frequency.value = o.f * o.fm[0];
      mg.gain.setValueAtTime(o.f * o.fm[1], t);
      mg.gain.exponentialRampToValueAtTime(0.01, t + o.len * 0.7);
      m.connect(mg).connect(head.frequency);
      m.start(t);
      m.stop(end + 0.02);
    }
    if (o.vibrato) {
      const v = ac.createOscillator(), vg = ac.createGain();
      v.frequency.value = 5.5;
      vg.gain.value = o.f * 0.008;
      v.connect(vg).connect(head.frequency);
      v.start(t + 0.12);
      v.stop(end + 0.02);
    }
    if (o.cut) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.cut, t);
      if (o.cut2) f.frequency.exponentialRampToValueAtTime(o.cut2, end);
      head.connect(f).connect(g);
    } else head.connect(g);
  }
  let tail = g;
  if (o.pan && ac.createStereoPanner) {
    tail = ac.createStereoPanner();
    tail.pan.value = clamp(o.pan, -1, 1);
    g.connect(tail);
  }
  tail.connect(to);
  if (o.wet) { const s = ac.createGain(); s.gain.value = o.wet; tail.connect(s).connect(hall); }
  head.start(t);
  head.stop(end + 0.03);
}

// [wave, from Hz, to Hz, seconds, volume, delay]; noise uses the numbers as a filter sweep.
const S = 'square', T = 'triangle', N = 'noise', W = 'sawtooth', I = 'sine';
const SFX = {
  click: [[S, 660, 880, 0.05, 0.08]], hover: [[T, 520, 560, 0.03, 0.05]], back: [[S, 520, 330, 0.07, 0.07]], deny: [[S, 180, 130, 0.16,
    0.1]],
  jump: [[S, 230, 470, 0.13, 0.08], [N, 900, 2200, 0.08, 0.05]], jump2: [[S, 340, 760, 0.14, 0.08], [N, 1600, 3600, 0.1, 0.05]],
  land: [[N, 700, 180, 0.09, 0.16]], step: [[N, 2400, 1300, 0.05, 0.05]], stepWood: [[N, 420, 220, 0.05, 0.12]], dash: [[N, 700, 4200,
    0.2, 0.17]],
  snow: [[N, 1500, 500, 0.1, 0.14], [T, 420, 260, 0.08, 0.06]], scoop: [[N, 900, 2600, 0.16, 0.14]], splat: [[N, 2200, 400, 0.13, 0.17]],
  java: [[S, 880, 660, 0.05, 0.05], [S, 1320, 990, 0.05, 0.04, 0.04]], compile: [[S, 990, 990, 0.03, 0.025]],
  mandarin: [[N, 900, 220, 0.16, 0.26], [T, 260, 90, 0.13, 0.2]], rocket: [[N, 500, 3000, 0.4, 0.2], [W, 160, 420, 0.3, 0.06]],
  boom: [[N, 900, 60, 0.55, 0.5], [I, 120, 34, 0.5, 0.5]], ice: [[T, 1900, 2600, 0.09, 0.12], [N, 5200, 2600, 0.08, 0.1]],
  spark: [[N, 6200, 3800, 0.05, 0.045]], zap: [[W, 1500, 260, 0.12, 0.1], [N, 4200, 900, 0.1, 0.12]],
  mic: [[T, 330, 660, 0.25, 0.16], [S, 495, 990, 0.22, 0.05]], skate: [[T, 1300, 900, 0.09, 0.12], [N, 6000, 3000, 0.07, 0.08]],
  blower: [[N, 620, 420, 0.07, 0.11], [W, 95, 80, 0.06, 0.06]], empty: [[S, 140, 120, 0.05, 0.08]], gone: [[S, 520, 130, 0.28, 0.08], [N,
    2000, 300, 0.2, 0.1]],
  hit: [[S, 300, 150, 0.06, 0.1], [N, 1800, 700, 0.05, 0.1]], block: [[T, 2100, 1700, 0.1, 0.14]], crit: [[S, 760, 1500, 0.1, 0.1]],
  kill: [[S, 420, 90, 0.18, 0.12], [N, 1500, 200, 0.18, 0.18]], hurt: [[W, 240, 90, 0.2, 0.17], [N, 700, 200, 0.14, 0.2]],
  die: [[T, 440, 110, 0.7, 0.2], [T, 330, 82, 0.9, 0.16, 0.15]], gift: [[S, 880, 880, 0.05, 0.05], [S, 1175, 1175, 0.08, 0.05, 0.05]],
  gold: [[S, 988, 988, 0.06, 0.07], [S, 1319, 1319, 0.06, 0.07, 0.06], [S, 1976, 1976, 0.16, 0.06, 0.12]],
  heal: [[I, 520, 780, 0.2, 0.16], [I, 780, 1040, 0.24, 0.12, 0.1]], take: [[T, 440, 660, 0.09, 0.16], [T, 660, 990, 0.12, 0.13, 0.07]],
  door: [[N, 300, 160, 0.2, 0.2], [T, 180, 120, 0.12, 0.13]], creak: [[W, 210, 320, 0.35, 0.04], [W, 330, 230, 0.3, 0.03, 0.2]],
  lock: [[S, 1200, 900, 0.03, 0.1], [S, 700, 700, 0.05, 0.1, 0.07]], pry: [[N, 500, 200, 0.18, 0.25], [W, 140, 80, 0.2, 0.12]],
  beep: [[S, 1046, 1046, 0.07, 0.06]], ok: [[S, 784, 784, 0.08, 0.07], [S, 1046, 1046, 0.16, 0.07, 0.09]], no: [[S, 220, 160, 0.25, 0.1]],
  alarm: [[S, 1568, 1568, 0.07, 0.06], [S, 1568, 1568, 0.07, 0.06, 0.12], [S, 1568, 1568, 0.07, 0.06, 0.24]],
  tick: [[S, 2400, 1800, 0.018, 0.035]], tock: [[S, 1700, 1300, 0.02, 0.035]], ulti: [[W, 200, 900, 0.4, 0.1], [T, 400, 1600, 0.5, 0.14]],
  ready: [[T, 660, 660, 0.1, 0.12], [T, 990, 990, 0.2, 0.12, 0.09]], shield: [[I, 300, 620, 0.25, 0.2]], freeze: [[I, 1800, 700, 0.5,
    0.14], [N, 6000, 2000, 0.4, 0.1]],
  roar: [[W, 120, 60, 0.7, 0.22], [N, 420, 140, 0.7, 0.3]], caw: [[W, 720, 470, 0.13, 0.07], [W, 680, 430, 0.16, 0.07, 0.17]],
  warn: [[S, 740, 740, 0.07, 0.07], [S, 740, 740, 0.07, 0.07, 0.13]], spot: [[S, 440, 880, 0.12, 0.11], [S, 880, 1320, 0.16, 0.1, 0.1]],
  quest: [[T, 587, 587, 0.12, 0.14], [T, 784, 784, 0.12, 0.14, 0.11], [T, 1175, 1175, 0.3, 0.14, 0.22]],
  secret: [[T, 659, 659, 0.12, 0.14], [T, 622, 622, 0.12, 0.14, 0.12], [T, 988, 988, 0.12, 0.14, 0.24], [T, 1319, 1319, 0.4, 0.14, 0.36]],
  spin: [[S, 620, 640, 0.03, 0.05]], motor: [[W, 90, 96, 0.09, 0.04]], drop: [[N, 500, 160, 0.12, 0.25], [T, 200, 110, 0.12, 0.2]],
  meow: [[T, 620, 940, 0.18, 0.16], [T, 940, 520, 0.28, 0.15, 0.16]], squeak: [[T, 1300, 1800, 0.09, 0.09]], horn: [[W, 330, 330, 0.18,
    0.08], [W, 392, 392, 0.22, 0.08, 0.2]],
  crowd: [[N, 900, 1500, 0.9, 0.18], [N, 1500, 800, 1.1, 0.12, 0.3]], swing: [[N, 900, 1800, 0.12, 0.13]],
  heart: [[I, 72, 42, 0.16, 0.42], [I, 62, 38, 0.15, 0.3, 0.16]],
  thunder: [[N, 1700, 180, 0.24, 0.16], [N, 300, 46, 1.6, 0.42, 0.04], [I, 62, 28, 1.3, 0.3, 0.06]], slide: [[N, 3400, 900, 0.45,
    0.13], [N, 800, 380, 0.3, 0.09]], gong: [[I, 196, 190, 2.6, 0.3],
    [I, 294, 288, 2, 0.12], [T, 588, 580, 1.2, 0.06]],
  rewind: [[W, 900, 90, 1.1, 0.09], [N, 4000, 300, 1.1, 0.2]], glass: [[N, 7000, 2500, 0.3, 0.25], [T, 2600, 1400, 0.16, 0.1]],
};
const last = {};

export function sfx(name, { vol = 1, rate = 1, pan = 0 } = {}) {
  audio.log?.push(name);
  if (!ac || ac.state !== 'running') return;
  const now = ac.currentTime;
  if (now - (last[name] || 0) < 0.025) return;
  last[name] = now;
  const drift = 0.96 + Math.random() * 0.08;
  for (const [type, f, f2, len, v, delay = 0] of SFX[name] || []) {
    tone({ type, f: f * rate * drift, f2: f2 * rate * drift, len, vol: v * vol, delay, pan, q: 0.9, wet: name === 'gong' ? 0.6 : 0.06 });
  }
}
export const hasSfx = name => name in SFX;

/** Recordings from the folder sounds. The file comes when its hero appears and is decoded as soon as the browser allows sound. */
const clips = new Map();
export function loadClip(name) {
  if (!name || clips.has(name)) return;
  const c = { raw: null, buffer: null, src: null };
  clips.set(name, c);
  c.ready = fetch(`sounds/${name}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { c.raw = b; if (!b) clips.delete(name); },
    () => { clips.delete(name); });
}
async function decoded(name) {
  loadClip(name);
  const c = clips.get(name);
  await c?.ready;
  if (c?.raw && ac && !c.buffer) { const raw = c.raw; c.raw = null; c.buffer = await ac.decodeAudioData(raw).catch(() => null); }
  return c;
}
/** Plays a recording once. The music steps back while it sounds, and the same recording started again cuts off the first one. */
export function clip(name, { vol = 1, pan = 0 } = {}) {
  audio.log?.push(`clip:${name}`);
  if (!ac || ac.state !== 'running') return;
  const asked = ac.currentTime;
  decoded(name).then(c => {
    if (!c?.buffer || ac.currentTime - asked > 0.6) return; // a voice that is late is worse than no voice
    c.src?.stop();
    const src = c.src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner?.(), t = ac.currentTime;
    src.buffer = c.buffer;
    g.gain.value = vol;
    if (p) p.pan.value = clamp(pan, -1, 1);
    (p ? src.connect(g).connect(p) : src.connect(g)).connect(sfxBus);
    src.start();
    src.onended = () => { if (c.src === src) c.src = null; };
    const m = save.settings.music ** 1.5 * 0.9;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setTargetAtTime(m * 0.4, t, 0.05);
    musicBus.gain.setTargetAtTime(m, t + c.buffer.duration, 0.25);
  });
}

/** Rarity fanfare: the rarer the thing, the longer the arpeggio. */
export function fanfare(level) {
  audio.log?.push(`fanfare${level}`);
  if (!ac) return;
  const notes = [523, 659, 784, 1046, 1319, 1568, 2093, 2637].slice(0, level + 2);
  notes.forEach((f, i) => tone({ type: 'square', f, len: 0.16 + (i === notes.length - 1 ? 0.5 : 0), vol: 0.07, delay: i * 0.075,
    wet: 0.4 }));
  tone({ type: 'triangle', f: 130.8, len: 0.7, vol: 0.2, delay: 0.02 });
}
/** Speech is a chain of short blips; every character has a pitch of their own. */
export function blip(pitch = 1) {
  if (ac) tone({ type: 'triangle', f: 210 * pitch * (0.92 + Math.random() * 0.2), len: 0.055, vol: 0.09 }, sfxBus);
}
/** A steady sound of the place: wind, fire, a fridge. Returns a setter for its volume. */
export function hum(f, q = 0.6, type = 'bandpass') {
  if (!ac) return () => {};
  const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noise;
  src.loop = true;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  g.gain.value = 0;
  src.connect(fl).connect(g).connect(sfxBus);
  src.start();
  return (v, freq) => {
    g.gain.setTargetAtTime(v, ac.currentTime, 0.4);
    if (freq) fl.frequency.setTargetAtTime(freq, ac.currentTime, 0.6);
  };
}
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend(); else ac.resume();
});
