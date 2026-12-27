import { view, attach } from './view.js';
import { Stage } from './render.js';
import { input, pollPad } from './input.js';

/** Scenes and the main loop. A scene has update(dt), draw(stage, time) and optional enter(params) / leave(). */
export const app = { scene: null, stage: null, time: 0, scenes: {}, frozen: () => false, before: [], changed: [], fps: 60, manual: false };

export function start(canvas) {
  attach(canvas);
  app.stage = new Stage();
  if (app.manual) return;
  let last = 0;
  const frame = ts => {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    if (dt > 0) { app.fps += (1 / dt - app.fps) * 0.05; tick(dt); draw(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // A hidden tab gets no animation frames, but the host of a network match must keep the world alive.
  const src = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }));
  const beat = new Worker(src);
  let was = 0;
  beat.onmessage = () => {
    const now = performance.now();
    if (document.hidden && app.scene?.background) tick(Math.min(0.1, (now - was) / 1000));
    was = now;
  };
}
export function tick(dt) {
  app.time += dt;
  if (!document.hidden) pollPad();
  for (const f of app.before) f(dt);
  if (!app.frozen()) {
    // Long frames are split so that nobody falls through the floor.
    const n = Math.ceil(dt / 0.0201);
    for (let i = 0; i < n; i++) { app.scene?.update(dt / n); if (n > 1) { input.hit = {}; input.wheel = 0; } }
  }
  input.end();
}
export function draw() { if (app.scene && view.W) app.scene.draw(app.stage, app.time); }

let going = null;
/** Change of scene behind a short fade. */
export async function goto(name, params = {}, quick = false) {
  const fade = document.getElementById('fade');
  if (!quick && !app.manual) { fade.classList.add('on'); await new Promise(ok => setTimeout(ok, 290)); }
  const next = app.scenes[name], turn = {};
  going = turn;
  if (app.scene !== next) app.scene?.leave?.();
  for (const f of app.changed) f();
  input.clear();
  await next.enter(params);
  if (going !== turn) return;
  app.scene = next;
  app.name = name;
  if (!app.manual) requestAnimationFrame(() => fade.classList.remove('on'));
}
