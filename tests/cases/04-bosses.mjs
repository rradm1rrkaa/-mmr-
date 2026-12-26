/** The quick set checks the two ends of the scale, the full one every difficulty. */
const LEVELS = process.argv[2] ? ['story', 'easy', 'normal', 'hard'] : ['story', 'hard'];
const fight = (place, x, name) => async ({ open, check, note }) => {
  const p = await open(), lines = [];
  for (const level of LEVELS) {
    const r = await p.eval(async (place, x, level) => {
      mmr.ui.clear();
      const out = { wins: 0, tries: 0, time: 0, hp: 0, why: {} };
      for (let n = 0; n < (level === 'hard' ? 8 : 4) && out.wins < 1; n++) {
        out.tries++;
        mmr.seed(100 + n * 17);
        mmr.save().settings.level = level;
        mmr.save().bag = { mandarin: 2, cocoa: 1 };
        await mmr.goto('story', { fresh: true });
        Object.assign(mmr.save().story.flags, { woke: 1, note: 1, tik: 1, gun: 'mandarin', tower: 1 });
        Object.assign(mmr.save().story.gears, { a: place !== 'archive', b: place !== 'lair', c: 1 });
        mmr.save().story.arms = [{ kind: 'mandarin', ammo: 14 }, null];
        mmr.talk.auto = () => 0;
        mmr.story.go(place, 'boss', true);
        const w = mmr.story.world, h = w.me, b = w.bosses[0];
        h.x = x; mmr.step(3);
        for (let i = 0; i < 80 && !b.shown; i++) { await new Promise(ok => setTimeout(ok, 0)); mmr.step(1); }
        if (!b.shown) throw new Error('бой не начался');
        const old = mmr.story.onDeath; let dead = '';
        mmr.story.onDeath = (hh, why) => { hh.gone = true; dead = why; };
        h.brain = ww => mmr.bots.fighter(ww);
        let t = 0;
        for (; t < 60 * 240 && !b.dead && !dead; t++) mmr.step(1);
        mmr.story.onDeath = old;
        if (b.dead) { out.wins++; out.time = Math.round(t / 60); out.hp = Math.round(h.hp / h.maxHp * 100); } else out.why[dead
          || 'время вышло'] = (out.why[dead || 'время вышло'] || 0) + 1;
        delete h.brain;
        for (let i = 0; i < 60; i++) { await new Promise(ok => setTimeout(ok, 0)); mmr.step(2); }
      }
      return out;
    }, place, x, level);
    lines.push(`${level}: ${r.wins ? `победа с попытки ${r.tries} за ${r.time} с,
      осталось ${r.hp}% здоровья` : `поражений ${r.tries} ${JSON.stringify(r.why)}`}`);
    check(r.wins > 0, `${name}, сложность ${level}: бот не победил. ${lines.join('; ')}`);
  }
  note(lines.join('\n    '));
};
export default {
  'Душнила проходим на всех сложностях': fight('archive', 1360, 'Душнила'),
  'Тролль проходим на всех сложностях': fight('lair', 220, 'Тролль'),
  'T-Rex проходим на всех сложностях': fight('server', 260, 'T-Rex'),
  'Дед Отмороз проходим на всех сложностях': fight('roof', 350, 'Дед Отмороз'),
};
