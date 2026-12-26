import { IDLE, G } from './hero.js';

const FLOOR = 300;
/** Would this plan survive the next second? Uses the same numbers as the real hero. */
function survives(scene, plan, horizon) {
  const h = scene.world.me, L = scene.road, dt = 1 / 60, v = scene.v * (h.has('fast') ? 1.25 : 1) * (h.ride ? 1.2 : 1);
  let { x, y, vy, jumps } = h, ground = h.onGround;
  const low = plan.low;
  for (let t = 0; t < horizon; t += dt) {
    if (plan.at?.some(a => t >= a && t < a + dt)) { if (ground) { vy = -470; ground = false; } else if (jumps > 0) { jumps--; vy = -415; } }
    x += v * dt;
    if (!ground) { vy = Math.min(640, vy + (G * (vy > 0 ? 1.22 : 1) + (low && vy > -200 ? 1500 : 0)) * dt); y += vy * dt; }
    if (y >= FLOOR) { if (L.pitAt(x)) { if (y > FLOOR + 12) return false; if (ground) { ground = false; vy = 0; } } else { y = FLOOR;
      vy = 0; ground = true; jumps = 1; } } else if (ground) ground = false;
    if (ground && L.pitAt(x)) { ground = false; vy = 0; }
    const tall = low && ground ? 42 : 60;
    for (const f of scene.world.foes) if (Math.abs(x - f.x - (f.vx || 0) * t) < (20 + f.w) / 2 - 3 && y > f.y - f.h + 2
      && y - tall < f.y - 2) return false;
  }
  return true;
}
// Waiting comes first: an early jump lands right in front of the obstacle.
const PLANS = [{}, { at: [0.4] }, { at: [0.3] }, { at: [0.2] }, { at: [0.1] }, { low: 1 }, { at: [0] }, { at: [0.15, 0.5] }, { at: [0, 0.5] },
  { at: [0, 0.36] }, { at: [0, 0.22] }];

/** Players for automated tests: they press the same virtual buttons as a person. */
export const bots = {
  /** Plays the classic runner by looking a second ahead. `slip` is the chance to miss a decision: a human is not a machine. */
  runner(scene, slip = 0) {
    const w = scene.world, h = w.me, c = { ...IDLE, jumpHeld: 1 };
    c.fire = Math.floor(w.t * 2) % 2;
    if (bots.sleep > w.t && bots.sleep < w.t + 1) return c;
    if (slip && Math.random() < slip / 60) { bots.sleep = w.t + 0.45; return c; }
    const good = PLANS.find(p => survives(scene, p, 1.35)) || PLANS.find(p => survives(scene, p, 0.7)) || { at: [0] };
    c.down = good.low ? 1 : 0;
    c.jump = good.at?.[0] === 0 && (h.onGround || h.vy > -60) ? 1 : 0;
    return c;
  },
};
