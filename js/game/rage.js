import { clamp, damp, hash } from '../core/util.js';
import { save } from '../core/save.js';
import { app } from '../core/app.js';
import { view } from '../core/view.js';
import { music } from '../core/music.js';
import { ui } from '../ui/dom.js';

/**
 * How tense the moment is, from 0 to 1: a fight with a boss, the last hearts, a falling tree. The sky, the light, the music and the windows
 * all look at this one number, so the whole game turns aggressive together and calms down together.
 */
const LOW = 0.34, calm = matchMedia('(prefers-reduced-motion: reduce)');
export const isLow = h => !!h && !h.gone && h.hp > 0 && h.hp <= h.maxHp * LOW;
/** Flashes are off in the settings or in the system: then the colours still change, but nothing blinks and nothing beats. */
export const quiet = () => !save.settings.flash || calm.matches;

/** Few hearts are a drama only while somebody is after them: a quiet street with one heart is a quiet street. */
function pressed(w) {
  const { me } = w;
  return !!w.pace || !!w.fight || w.t - (me.hitAt ?? -99) < 9 || w.foes.some(f => !f.barren && !f.soft && !f.dead && Math.hypot(f.x - me.x,
    f.y - me.y) < 380);
}
export function tension(w) {
  if (w.peace || !w.me) return 0;
  const boss = w.fight, low = isLow(w.me) && pressed(w), tree = w.tree && w.tree.hp < w.tree.max * 0.35;
  if (boss && low) return 1;
  return Math.max(boss ? 0.6 + 0.4 * (1 - boss.part) : 0, low ? 0.85 : 0, tree ? 0.75 : 0);
}
const knock = f => (f < 0 ? 0 : Math.exp(-f * 9));

/** Once a step of the world. Chance comes from `hash`: the look of a fight must not change the dice of the fight. */
export function feel(w, dt) {
  const to = tension(w), was = w.rage || 0;
  w.rage = to || was > 0.01 ? damp(was, to, to > was ? 2.2 : 1.4, dt) : 0;
  if (!w.rage) { w.beat = w.bolt = 0; return; }
  // The heart: two knocks and a pause, faster and faster while there is less to lose.
  const low = isLow(w.me), pace = low ? 1.5 + (1 - w.me.hp / (w.me.maxHp * LOW)) * 0.7 : 1.1 + w.rage * 0.5;
  w.pulse = (w.pulse || 0) + dt * pace;
  const n = Math.floor(w.pulse), f = w.pulse - n;
  w.beat = clamp(knock(f) + 0.6 * knock(f - 0.24), 0, 1);
  if (n !== w.knocks) { w.knocks = n; if (low && w.rage > 0.3) w.sfx('heart'); }
  w.bolt = Math.max(0, (w.bolt || 0) - dt * 3);
  w.boltIn = (w.boltIn ?? 1.2) - dt;
  if (w.boltIn > 0 || w.rage < 0.5) return;
  w.bolts = (w.bolts || 0) + 1;
  w.boltIn = 3.2 + hash(w.bolts, 7) * 5 * (1.6 - w.rage);
  const open = outdoors(w.level);
  if (open && !quiet()) w.bolt = 1;
  if (!open) w.shake(0.16); // under the ground the same thunder comes through the walls
  w.later(open ? 0.22 : 0, () => w.sfx('thunder', undefined, open ? 1 : 0.7, open ? 0.8 : 0.45));
}
export const outdoors = L => !!L.sky && L.sky !== 'cave' && L.sky !== 'mine';

/**
 * The page around the canvas: the theme of the windows, the beat of the picture and of the hearts, the drums.
 * The dark corners are layers of the page and not a picture in the canvas: a video card stretches them for nothing.
 */
const now = { on: false, low: false, scale: '', beat: '', veil: '', world: false }, at = id => document.getElementById(id);
export function show(w) {
  const root = document.documentElement, rage = w?.rage || 0, on = rage > 0.3, low = on && isLow(w.me);
  if (now.on !== on) { now.on = on; root.classList.toggle('rage', on); }
  if (now.low !== low) { now.low = low; root.classList.toggle('lowhp', low); }
  const k = !rage || ui.open || quiet() ? 0 : rage * w.beat, scale = k > 0.02
    && save.settings.shake ? `scale(${(1 + k * 0.013).toFixed(4)})` : '',
    beat = k.toFixed(2);
  if (now.scale !== scale) view.cv.style.transform = now.scale = scale;
  if (now.beat !== beat) at('hud').style.setProperty('--b', now.beat = beat);
  const veil = (rage * (0.44 + (ui.open || quiet() ? 0.3 : w?.beat || 0) * 0.46)).toFixed(2);
  if (now.veil !== veil) at('veil').style.opacity = now.veil = veil;
  if (now.world !== !!w) { now.world = !!w; at('corners').hidden = !w; }
  music.rage = rage;
}
app.changed.push(() => show(null));
