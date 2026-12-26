const run = p => p.eval(async () => { mmr.ui.clear(); await mmr.goto('runner'); });
export default {
  async 'старт, прыжок, подарок, столкновение, перезапуск настоящими клавишами'({ open, check, note }) {
    const p = await open();
    await run(p);
    const R = 'mmr.app.scenes.runner';
    await p.eval(`(() => { const r = ${R}; r.world.foes = []; r.road.pits = []; r.world.items = []; r.road.built = 1e7; mmr.step(20); ` +
      `})()`);
    const x0 = await p.eval(`${R}.world.me.x`);
    await p.eval(() => mmr.step(30));
    check(await p.eval(`${R}.world.me.x`) > x0 + 60, 'герой не бежит сам');
    await p.keyDown('Space');
    await p.eval(() => mmr.step(12));
    const up = await p.eval(`${R}.world.me.y`);
    await p.keyUp('Space');
    check(up < 280, `прыжка нет: y=${up}`);
    await p.eval(() => mmr.step(60));
    await p.keyDown('KeyS');
    await p.eval(() => mmr.step(5));
    check(await p.eval(`${R}.world.me.crouch`), 'не приседает');
    await p.keyUp('KeyS');
    const gifts = await p.eval(() => mmr.save().gifts);
    await p.eval(`(() => { const r = ${R}, h = r.world.me; for (const i of [0, 1, 2, 3]) r.gift(h.x + 90 + i * 30, 276, i); ` +
      `mmr.step(60); })()`);
    const got = await p.eval(() => mmr.save().gifts) - gifts;
    check(got >= 11, `четыре вида подарков дали ${got}`);
    const hp = await p.eval(`${R}.world.me.hp`);
    await p.eval(`(() => { const r = ${R}; r.world.me.st.hat = ''; r.place('snowman', r.world.me.x + 120); mmr.step(60); })()`);
    check(await p.eval(`${R}.world.me.hp`) === hp - 40, 'столкновение не сняло сердце');
    for (let i = 0; i < 3; i++) await p.eval(`(() => { const r = ${R}; if (r.over) return; r.place('ice', r.world.me.x + 150); ` +
      `mmr.step(110); })()`);
    check(await p.eval(`${R}.over && !!document.querySelector('.screen h1')`), 'нет экрана окончания');
    await p.eval(() => mmr.step(40));
    await p.keyDown('Space');
    await p.eval(() => mmr.step(2));
    await p.keyUp('Space');
    check(await p.eval(`!${R}.over && ${R}.metres < 5 && !document.querySelector('.screen h1')`), 'мгновенный перезапуск не сработал');
    note(`подарки: +${got}, рекорд ${await p.eval(() => mmr.save().runner.best)} м`);
  },
  async 'дорога честная: внимательный игрок проходит все места и метель'({ open, check, note }) {
    const p = await open();
    await run(p);
    const out = await p.eval(async () => {
      const r = mmr.app.scenes.runner, runs = [], zones = new Set();
      let storms = 0;
      for (let n = 0; n < 6; n++) {
        r.begin();
        r.bot = s => mmr.bots.runner(s);
        let was = 0;
        for (let i = 0; i < 60 * 260 && !r.over; i++) { mmr.step(1); zones.add(r.zoneNow.name); if (r.storm > 0 && !was) storms++;
          was = r.storm > 0; }
        runs.push(Math.round(r.metres));
      }
      return { runs, zones: [...zones], storms };
    });
    check(out.zones.length === 4, `видели места: ${out.zones}`);
    check(Math.max(...out.runs) > 2400, `лучший забег бота ${Math.max(...out.runs)} м`);
    check(out.storms > 0, 'метели не было');
    note(`забеги бота, м: ${out.runs.join(', ')}; метелей: ${out.storms}`);
  },
};
