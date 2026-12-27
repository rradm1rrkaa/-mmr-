const PLACES = ['home', 'town', 'forest', 'cave', 'archive', 'mine', 'lair', 'server', 'house', 'cellar', 'tower', 'roof', 'gym'];
export default {
  async 'случайный ввод по всем местам всеми героями без ошибок'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(async list => {
      const heroes = ['teacher', 'naruto', 'kaneki', 'arima', 'vest', 'akashi', 'hoodie', 'oldgod', 'blond', 'fur', 'punk', 'chroma',
        'ogbuda'],
        keys = ['left', 'right', 'up', 'down', 'jump', 'dash', 'use', 'fire', 'ult', 'item', 'nextItem', 'board', 'w1', 'w2', 'w3', 'swap'];
      const guns = ['mandarin', 'salute', 'icicle', 'sparkler', 'garland', 'mic', 'skate', 'blower'], pets = ['penguin', 'kitten', 'fox',
        'ghost', 'dragon', 'deer', 'robo', 'dino'], boards = ['plywood', 'edge', 'rocket', 'aurora'], hats = ['santa', 'ushanka', 'cap',
        'crown'], shoes = ['valenki', 'kicks', 'springs', 'magnets', 'golden'];
      let n = 0, frames = 0, bad = '';
      mmr.ui.clear(); mmr.talk.auto = o => Math.floor(Math.random() * o.length);
      for (const place of list) for (let k = n % 2; k < 3; k += 2) {
        const s = mmr.save(), id = heroes[n % 12];
        Object.assign(s, { hero: id, pet: pets[n % 8], board: boards[n % 4], hat: hats[n % 4], shoe: shoes[n % 5], ny: n % 2 === 1 });
        s.bag = { mandarin: 3, cocoa: 3, energy: 3, pelmeni: 3, plaid: 3, petard: 3, frost: 3 };
        await mmr.goto('story', { fresh: true });
        Object.assign(s.story.flags, { woke: 1, note: 1, tik: k > 0, hole: 1, tower: 1 }); Object.assign(s.story.items, { key: 1,
          crowbar: k > 1 });
        mmr.story.go(place, 'in');
        mmr.story.world.me.take(guns[n % 8]); mmr.story.world.me.ultK = 100; n++;
        for (let t = 0; t < 420; t++) {
          if (Math.random() < 0.22) { const a = keys[Math.floor(Math.random() * keys.length)]; mmr.input.set(a, Math.random() < 0.6); }
          mmr.step(1); frames++;
          if (t % 60 === 0) { mmr.draw(); await new Promise(ok => setTimeout(ok, 0)); }
          const h = mmr.story.world?.me;
          if (h && !(Number.isFinite(h.x) && Number.isFinite(h.y) && Number.isFinite(h.hp))) { bad = `${place}/${id}: нечисло`; t = 1e9; }
          if (h && h.y > mmr.story.world.level.h + 40 && mmr.app.name === 'story') { bad = `${place}/${id}: провалился сквозь мир`;
            t = 1e9; }
          if (mmr.app.name !== 'story') break;
        }
        for (const a of keys) mmr.input.set(a, false);
      }
      return { n, frames, bad };
    }, PLACES);
    check(!r.bad, r.bad);
    note(`${r.n} заходов, ${r.frames} кадров`);
  },
};
