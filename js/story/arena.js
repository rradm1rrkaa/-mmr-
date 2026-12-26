import { play } from '../core/music.js';
import { hud } from '../ui/hud.js';
import { save } from '../core/save.js';
import { earn } from '../game/progress.js';
import { item } from '../art/gear.js';

/**
 * A boss room: the talk before the fight, shut gates, the fight and the talk after it.
 * `before(w, boss)` may change the boss by the answer of the player, `after(w)` gives the reward.
 */
export function bossRoom(L, { box, zone, gates, song, before, after, mmr }) {
  L.arena = box;
  L.fight = { gates, song, before, after, mmr };
  L.zone(zone[0], 0, zone[1], L.h, w => { if (w.bosses[0] && !w.bosses[0].shown) startFight(w); });
}
export function startFight(w) {
  const f = w.level.fight, b = w.bosses[0], scene = w.host;
  return scene.run(async () => {
    b.face?.(w.me);
    if (await f.before(w, b) === false) return;
    f.gates.forEach(g => { g.off = false; });
    b.onWin = () => winFight(w);
    b.begin();
    play(f.song);
    hud.place(b.name);
  });
}
function winFight(w) {
  const f = w.level.fight, scene = w.host;
  f.gates.forEach(g => { g.off = true; });
  save.stats.bosses++;
  save.box++;
  play(w.level.music);
  earn(f.mmr, 'босс');
  hud.toast('Ящик за босса! Открой его в меню', item('star'));
  if (w.me.gone) return;
  scene.run(() => f.after(w));
}
