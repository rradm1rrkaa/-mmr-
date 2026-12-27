import { app } from '../core/app.js';
import { save } from '../core/save.js';
import { view } from '../core/view.js';
import { Level } from '../game/level.js';
import { World } from '../game/world.js';
import { Hero, IDLE } from '../game/hero.js';
import { newStory } from './state.js';
import { play } from '../core/music.js';
import town from './town.js';
import { openTitle, closeTitle } from '../ui/menu.js';
import { hud } from '../ui/hud.js';
import { egg } from '../game/eggs.js';
import { endTour } from '../game/admin.js';

/** The title is the real town square in the evening with the chosen hero in it. */
class Title {
  async enter() {
    endTour();
    this.build();
    hud.hide();
    this.dress();
    openTitle();
    play('title');
    const now = new Date();
    if (now.getHours() === 23 && now.getMinutes() === 48) egg('midnight');
    this.onSky ||= e => { if (app.scene === this && this.moonAt && !e.target.closest?.('.btn')
      && Math.hypot(e.clientX / innerWidth - this.moonAt[0],
      e.clientY / innerHeight - this.moonAt[1]) < 0.06) egg('moon'); };
    addEventListener('pointerdown', this.onSky);
  }
  /** The town behind the menu. Also the background of the network lobby, which can be opened first by an invitation link. */
  build() {
    if (this.world) return;
    const s = newStory();
    Object.assign(s.flags, { note: 1, tik: 1, sawDed: 1, kid: 1, nyura: 1, tolik: 1 });
    const L = new Level('town', { ...town.meta(s), time: false });
    town.build(L, s, this);
    L.uses = []; L.tips = []; L.zones = []; L.foes = []; L.npcs = L.npcs.filter(n => !['kid', 'janitor'].includes(n.id));
    L.props = L.props.filter(p => !['citytree', 'garland', 'snowman'].includes(p.name)); // behind the menu they are only noise
    this.world = new World(this, L);
    for (const n of this.world.npcs) { n.quest = null; n.talk = null; }
    this.world.peace = this.world.calm = true;
    this.dress();
  }
  leave() { closeTitle(); removeEventListener('pointerdown', this.onSky); }
  dress() {
    const h = new Hero(this.world, save.hero, { x: 2466, y: 640, ny: save.ny });
    h.dir = -1;
    this.world.heroes = [h];
    h.sheet.load().catch(() => {});
  }
  update(dt) { this.world.update(dt, IDLE); }
  draw(st, t) {
    this.build();
    const w = this.world;
    w.camTo = { x: view.portrait ? 2470 : 2566 - view.vw * 0.25 + Math.sin(t * 0.05) * 14, y: 640 + (view.portrait ? view.vh * 0.2 : 0),
      dir: 1 };
    w.peaceful = true;
    // The title stands at the hour where the whole city is stuck; the moon is beside the menu, not behind it.
    const hour = 23.55 + Math.sin(t * 0.02) * 0.24, k = (hour - 16.5) / 16.5;
    this.moonAt = [0.08 + 0.84 * k, 0.56 - Math.sin(k * Math.PI) * 0.42];
    w.draw(st, hour, t);
  }
}
app.scenes.title = new Title();
