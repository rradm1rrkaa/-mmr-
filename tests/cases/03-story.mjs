import { hands, road } from '../lib/story.mjs';

const ending = (kind, pick, all) => async ({ open, check, note }) => {
  const p = await open();
  await p.eval(hands);
  await p.eval(p1 => { T.picks = { [p1]: 1 }; }, pick);
  const r = await p.eval(`${road}(${all})`);
  check(!all || r.memories === 5, `воспоминаний ${r.memories}`);
  await p.eval(() => T.boss().catch(e => { if (mmr.app.name !== 'title') throw e; }));
  const out = await p.eval(() => ({ name: mmr.app.name, endings: mmr.save().endings, story: mmr.save().story, lines: mmr.talk.log.length,
    last: mmr.talk.log.slice(-1)[0] }));
  check(out.endings[kind] === 1, `концовка ${kind} не засчитана: ${JSON.stringify(out)}`);
  check(out.story === null, 'история не закрылась');
  note(`реплик по пути: ${out.lines}, ${out.last}`);
};
export default {
  'концовка «Январь»: от будильника до полуночи': ending('january', 'Запустить часы', false),
  'концовка «Вечное 31-е»': ending('loop', 'Оставить вечное', false),
  'концовка «Первое января» со всеми пятью воспоминаниями': ending('remember', 'Показать деду', true),
  async 'смерть начинает новый день: оружие теряется, сюжет остаётся'({ open, check }) {
    const p = await open();
    await p.eval(hands);
    const r = await p.eval(async () => {
      await T.begin(); await T.use('выключить будильник'); await T.use('прочитать записку'); await T.use('выйти на улицу');
        await T.use('tik');
      const armed = !!T.w.me.slots[1], gun = T.s.flags.gun;
      T.w.me.inv = 0; T.w.me.hurt(9999, 0, 'Проверка'); mmr.step(3); await T.settle();
      return { armed, gun, day: T.s.day, tik: T.s.flags.tik, left: T.w.me.slots[1], place: T.s.place, hour: T.s.hour };
    });
    check(r.armed && r.day === 2 && r.tik && !r.left && r.place === 'home' && r.hour < 7, JSON.stringify(r));
  },
  async 'полночь не наступает: в 23:48 день сбрасывается'({ open, check }) {
    const p = await open();
    await p.eval(hands);
    const r = await p.eval(async () => { await T.begin(); T.s.flags.woke = 1; mmr.story.go('town', 'home'); T.s.hour = 23.79;
      mmr.step(120); await T.settle(); return [T.s.day, T.s.place]; });
    check(r[0] === 2 && r[1] === 'home', r.join());
  },
};
