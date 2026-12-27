import { play } from '../core/music.js';
import { hud } from '../ui/hud.js';
import { S } from './state.js';
import { save } from '../core/save.js';
import { earn, addGifts } from '../game/progress.js';
import { item } from '../art/gear.js';

/**
 * A boss room: the talk before the fight, shut gates, the fight and the talk after it.
 * `before(w, boss)` may change the boss by the answer of the player, `quick(w, boss)` prepares him when the presenter skips the talk,
 * `after(w)` gives the reward.
 */
/** The second line of the sign when a fight begins. */
const WHO = { archive: 'У него на всё есть возражение', lair: 'Он питается ответами', server: 'Соединение с январём разорвано',
  roof: 'Двадцать лет дарил чудеса чужим' };
export function bossRoom(L, { box, zone, gates, song, before, again, quick, after, mmr }) {
  L.arena = box;
  L.fight = { gates, song, before, again, quick, after, mmr };
  L.zone(zone[0], 0, zone[1], L.h, w => { if (w.bosses[0] && !w.bosses[0].shown) startFight(w); });
}
export function startFight(w, quick = false) {
  const f = w.level.fight, b = w.bosses[0], scene = w.host;
  return scene.run(async () => {
    b.face?.(w.me);
    // The long talk is for the first meeting; after a defeat one line is enough.
    const met = S().met ||= {}, place = S().place;
    if (quick) f.quick?.(w, b); else if (met[place] && f.again) await f.again(w, b); else if (await f.before(w, b) === false) return;
    met[place] = 1;
    f.gates.forEach(g => { g.off = false; });
    b.onWin = () => winFight(w);
    b.begin();
    play(f.song);
    hud.place(b.name, WHO[S().place]);
    // The world answers: thunder at once, not when its turn comes.
    w.boltIn = 0.5;
    w.shake(0.5);
    w.sfx('roar', b.x, 0.8, 0.8);
  });
}
function winFight(w) {
  const f = w.level.fight, scene = w.host;
  f.gates.forEach(g => { g.off = true; });
  save.stats.bosses++;
  save.book.bosses[S().place] = 1;
  save.box++;
  addGifts(30 * scene.giftK);
  play(w.level.music);
  earn(f.mmr, 'босс');
  hud.toast(`Ящик за босса и ${30 * scene.giftK} подарков! Ящик ждёт в меню`, item('star'));
  if (w.me.gone) return;
  scene.run(() => f.after(w));
}
