/** The aggressive theme: when it comes, when it goes, and that it never touches the fight itself. */
const nap = ms => new Promise(ok => setTimeout(ok, ms));
const story = async open => { const p = await open(); await p.eval(async () => {
  await mmr.goto('story', { fresh: true });
  Object.assign(mmr.save().story.flags, { woke: 1, note: 1, sawDed: 1, tik: 1, tower: 1 });
  window.look = () => { mmr.draw(); const r = document.documentElement.classList, w = mmr.app.scene.world; return { rage: w?.rage || 0,
    theme: r.contains('rage'), low: r.contains('lowhp'), music: mmr.music.rage, veil: Number(document.getElementById('veil')
      .style.opacity) || 0,
    beat: Number(document.getElementById('hud').style.getPropertyValue('--b')) || 0, scale: mmr.view.cv.style.transform }; };
  window.fight = async (id, x) => { mmr.save().story.gears = id === 'roof' ? { a: 1, b: 1, c: 1 } : {}; mmr.story.go(id, 'boss');
    const w = mmr.story.world, { startFight } = await import('./js/story/arena.js'); w.me.x = x || w.level.arena.x0 + 160;
    startFight(w, true); await new Promise(ok => setTimeout(ok, 20)); return w; };
}); return p; };
export default {
  async 'бой с боссом: тема, музыка и картинка становятся агрессивными, после победы всё остывает'({ open, check, note }) {
    const p = await story(open);
    const r = await p.eval(async () => {
      const sky = await import('./js/art/sky.js'), out = { before: look() };
      const w = await fight('roof'); mmr.step(150); out.start = look();
      out.colors = [sky.skyAt(12), sky.skyAt(12, 1)].map(s => [s.c[3], s.amb, s.star]);
      w.me.hp = w.me.maxHp; w.fight.hp = 5; w.me.hitAt = -99; mmr.step(120); out.end = look();
      let top = 0, low = 1; for (let i = 0; i < 120; i++) { mmr.step(1); const q = look(); top = Math.max(top, q.beat);
        low = Math.min(low, q.beat); }
      out.pulse = [top, low]; w.me.hp = w.me.maxHp;
      w.fight.st = 'idle'; w.fight.gone = false; w.damage(w.fight, 99, { sharp: true });
      for (let i = 0; i < 30 && mmr.story.world.rage > 0; i++) { mmr.step(20); await new Promise(ok => setTimeout(ok, 5)); }
      out.after = look(); return out;
    });
    check(!r.before.theme && r.before.rage === 0 && r.before.veil === 0, `до боя: ${JSON.stringify(r.before)}`);
    check(r.start.theme && r.start.rage > 0.5 && r.start.music > 0.5 && r.start.veil > 0.2, `в бою: ${JSON.stringify(r.start)}`);
    check(r.end.rage > r.start.rage + 0.15, `под конец боя накал не растёт: ${r.start.rage.toFixed(2)} → ${r.end.rage.toFixed(2)}`);
    check(r.pulse[0] > 0.6 && r.pulse[1] < 0.2, `картинка не пульсирует: ${r.pulse}`);
    check(r.colors[0][0] !== r.colors[1][0] && r.colors[1][2] === 0, `небо не меняется: ${JSON.stringify(r.colors)}`);
    check(!r.after.theme && r.after.rage === 0 && r.after.veil === 0 && !r.after.scale && !r.after.music,
      `после победы: ${JSON.stringify(r.after)}`);
    note(`накал ${r.start.rage.toFixed(2)} в начале боя, ${r.end.rage.toFixed(2)} в конце`);
  },
  async 'мало здоровья: сердце стучит, тема горит, лечение и тишина её гасят, в раннере то же самое'({ open, check }) {
    const p = await story(open);
    const r = await p.eval(async () => {
      const out = {}, { audio } = await import('./js/core/audio.js');
      mmr.story.go('forest', 'west', true); const w = mmr.story.world, h = w.me; w.foes = []; w.zones = []; h.x = 1500; h.y = w.level
        .groundAt(1500) - 1; mmr.step(20); out.calm = look();
      h.inv = 0; h.hurt(h.maxHp * 0.7, 0, 'проба'); audio.log = []; mmr.step(180); out.low = look();
      out.knocks = audio.log.filter(n => n === 'heart').length;
      h.heal(80); mmr.step(420); out.healed = look();
      h.hp = h.maxHp * 0.3; h.hitAt = -99; mmr.step(300); out.quiet = look(); audio.log = null;
      await mmr.goto('runner'); const q = mmr.app.scenes.runner; out.fresh = look(); q.world.me.hp = 30; q.world.foes = [];
      for (let i = 0; i < 100; i++) { q.world.foes = []; q.road.pits = []; mmr.step(1); } out.run = look();
      await mmr.goto('title'); const root = document.documentElement.classList; out.title = [root.contains('rage'), root.contains('lowhp'),
        mmr.view.cv.style.transform, mmr.music.rage, Number(document.getElementById('veil').style.opacity)];
      return out;
    });
    check(!r.calm.theme && r.low.theme && r.low.low && r.low.rage > 0.7, `мало здоровья: ${JSON.stringify(r.low)}`);
    check(r.knocks >= 3 && r.knocks <= 9, `ударов сердца за три секунды: ${r.knocks}`);
    check(!r.healed.theme && r.healed.rage < 0.05, `после лечения: ${JSON.stringify(r.healed)}`);
    check(!r.quiet.theme, `на тихой улице без врагов тема горит: ${JSON.stringify(r.quiet)}`);
    check(!r.fresh.theme && r.run.theme && r.run.rage > 0.6, `раннер: ${JSON.stringify(r.run)}`);
    check(r.title.join() === 'false,false,,0,0', `меню после раннера: ${r.title}`);
  },
  async 'без вспышек ничего не мигает, а на ход боя красота не влияет вообще'({ open, check, note }) {
    const p = await story(open);
    const r = await p.eval(async () => {
      const out = {}, s = mmr.save().settings, R = await import('./js/game/rage.js'), storm = await import('./js/art/storm.js');
      s.flash = false; let w = await fight('roof'); w.me.hp = 30; w.me.inv = 1e9; mmr.step(120); out.beats = 0; out.bolts = 0;
      for (let i = 0; i < 400; i++) { mmr.step(1); const q = look(); out.beats = Math.max(out.beats, q.beat);
        out.bolts = Math.max(out.bolts,
        w.bolt || 0); if (q.scale) out.scaled = q.scale; } out.theme = look().theme;
      s.flash = true; w.boltIn = 0; mmr.step(2); out.bolt = w.bolt; const pic = look(); out.on = pic.theme;
      // The dice of the game: neither the tension nor the drawing of the storm may roll them.
      const real = Math.random; let rolls = 0; Math.random = () => { rolls++; return real(); };
      w.boltIn = 0.5; for (let i = 0; i < 900; i++) R.feel(w, 1 / 60); out.feel = rolls;
      const cx = document.createElement('canvas').getContext('2d'), st = { x: 0, y: 0, glow() {} }; rolls = 0;
      storm.clouds(cx, 640, 3, 10, 1, 1); storm.fires(cx, 640, 360, 3, 10, 1); storm.lightning(cx, 640, 360, 2, 1); storm.embers(cx, st,
        3, 1);
      out.draw = rolls; Math.random = real;
      return out;
    });
    check(r.theme && r.on, 'без вспышек тема не меняется');
    check(r.beats === 0 && r.bolts === 0 && !r.scaled, `при выключенных вспышках мигает: ${JSON.stringify(r)}`);
    check(r.bolt > 0.8, `молния не бьёт: ${r.bolt}`);
    check(r.feel === 0 && r.draw === 0, `красота бросает кости игры: ${r.feel} и ${r.draw} раз`);
  },
  async 'пауза в бою: картинка замирает, окно остаётся читаемым, в городе разговор спокоен'({ open, check }) {
    const p = await story(open);
    await p.eval(async () => { const w = await fight('lair'); mmr.step(150); w.me.hp = 200; w.me.maxHp = 200; mmr.talk.auto = null; });
    await p.eval(() => { mmr.input.tap('pause'); mmr.step(2); }); await nap(1100);
    const r = await p.eval(() => { const q = look(), b = document.querySelector('.pausebox .btn.go'), c = getComputedStyle(b); return { q,
      back: c.backgroundColor, text: c.color }; });
    check(r.q.theme && r.q.beat === 0 && !r.q.scale, `на паузе пульсирует: ${JSON.stringify(r.q)}`);
    const lum = c => { const [a, b, d] = c.match(/[\d.]+/g).map(Number).map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055)
      / 1.055) ** 2.4)); return 0.2126 * a + 0.7152 * b + 0.0722 * d; };
    const contrast = (lum(r.back) + 0.05) / (lum(r.text) + 0.05);
    check(contrast > 4.5, `кнопку паузы трудно прочитать: контраст ${contrast.toFixed(1)} (${r.back} и ${r.text})`);
  },
};
