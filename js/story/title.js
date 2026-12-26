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

/** The title is the real town square in the evening with the chosen hero in it. */
class Title {
  async enter() {
    if (!this.world) {
      const s = newStory();
      Object.assign(s.flags, { note: 1, tik: 1, sawDed: 1, kid: 1, nyura: 1, tolik: 1 });
      const L = new Level('town', { ...town.meta(s), time: false });
      town.build(L, s, this);
      L.uses = []; L.tips = []; L.zones = []; L.foes = [];
      this.world = new World(this, L);
      for (const n of this.world.npcs) { n.quest = null; n.talk = null; }
      this.world.peace = this.world.calm = true;
    }
    hud.hide();
    this.dress();
    openTitle();
    play('title');
  }
  leave() { closeTitle(); }
  dress() {
    const h = new Hero(this.world, save.hero, { x: 2366, y: 640, ny: save.ny });
    h.dir = -1;
    this.world.heroes = [h];
    h.sheet.load().catch(() => {});
  }
  update(dt) { this.world.update(dt, IDLE); }
  draw(st, t) {
    const w = this.world;
    w.camTo = { x: 2300 - (view.portrait ? 0 : view.vw * 0.16) + Math.sin(t * 0.05) * 46, y: 640 + (view.portrait ? view.vh * 0.16 : 0),
      dir: 1 };
    w.peaceful = true;
    w.draw(st, 18.6 + Math.sin(t * 0.015) * 1.8, t);
  }
}
app.scenes.title = new Title();
