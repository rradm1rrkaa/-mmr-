import { robot } from '../lib/walk.mjs';

const walk = (kind, pick, all, hero) => async ({ open, check, note }) => {
  const p = await open();
  await p.eval((pick, hero) => { mmr.save().hero = hero; mmr.save().heroes[hero] = 1; mmr.talk.auto = o => Math.max(0,
    o.findIndex(t => t.includes(pick))); mmr.seed(11); }, pick, hero);
  await p.eval(robot);
  const r = await p.eval(async all => { try { return await R.play(all); } catch (e) { return { error: e.message,
    tail: [...R.log.slice(-10), ...R.trace],
    hp: mmr.story.world?.me.hp, steps: R.steps }; } }, all);
  check(!r.error, `${r.error}\n    ${(r.tail || []).join(' | ')} (шагов ${r.steps})`);
  check(r.endings[kind] === 1, JSON.stringify(r));
  note(`пешком через ${r.places} мест за ${r.minutes} мин игры, поражений ${r.deaths}, сосед поймал ${r.caught} раз; ` +
    `у человека это около ${r.human} мин, ${r.gifts} подарков и ${r.mmr} MMR в минуту${r.falls.length ? `
    где падал: ${r.falls.join('; ')}` : ''}`);
};
export default {
  'пешком от будильника до концовки «Первое января», все пять воспоминаний': walk('remember', 'Показать деду', true, 'teacher'),
  'пешком от будильника до концовки «Январь»': walk('january', 'Запустить часы', false, 'vest'),
  'пешком от будильника до концовки «Вечное 31-е»': walk('loop', 'Оставить вечное', false, 'hoodie'),
};
