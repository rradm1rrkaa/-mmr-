import { say, ask } from '../ui/talk.js';
import { S, flag } from './state.js';
import { setsLeft, maxPress, maxRun } from '../game/gym.js';
import { save } from '../core/save.js';
import { C } from '../art/palette.js';
import { write } from '../core/text.js';

async function coach() {
  if (!S().flags.gym) { flag('gym'); await say('purga', 'О, новенький! Тренер Пурга. Раньше стихией был, теперь самозанятый.', {
    keep: true }); }
  const n = await ask('purga', `Сегодня растём ещё ${setsLeft()} из 3 раз. Жмёшь до ${maxPress()} кг, бежишь до ${maxRun()} км/ч. ` +
    `Сила ${save.gym.power.toFixed(1)}, скорость ${save.gym.speed.toFixed(1)}, потолок десять.`, ['Как тут качаться?', 'А груша зачем?',
      'Просто поздороваться']);
  if (n === 0) await say('purga', 'Штанга на силу: выбирай вес, ложись и жми кнопку как бешеный. Чем тяжелее, тем быстрее надо. Не ' +
    'уверен, зови, подстрахую. ' +
    'Дорожка на скорость: левая, правая, левая, правая. Не успел за лентой, улетел. Растём три подхода в день: мышцам нужен отдых.');
  if (n === 1) await say('purga', 'Бей из чего хочешь, заряды тут не кончаются. Груша покажет урон. Она честная, в отличие от ' +
    'комментаторов.');
  if (n === 2) await say('purga', 'Здоровье это святое. Здоровайся чаще.');
}
/** A target that never breaks and shows damage per second. */
function bag(w) {
  const b = { x: 610, y: 296, w: 34, h: 92, soft: false, dead: false, shown: false, sum: 0, first: 0, last: 0, flash: 0, markT: 0,
    strike(dmg) { if (w.t - this.last > 2.5) { this.sum = 0; this.first = w.t; } this.sum += dmg; this.last = w.t; w.bagHit = 1;
      w.number(this, dmg); w.sfx('hit', this.x, 0.7); },
    update(_, dt) { w.bagHit = Math.max(0, (w.bagHit || 0) - dt * 1.4); },
    draw(cx, _, st) { if (this.sum > 0) st.over(m => { write(m, `Всего ${Math.round(this.sum)}`, st.sx(610), st.sy(158), {
      color: C.white }); const t = Math.max(1, this.last - this.first); write(m, `${Math.round(this.sum / t)} в секунду`, st.sx(610),
      st.sy(174), { color: C.lemon }); }); } };
  w.bosses.push(b);
}
export const gym = {
  meta: () => ({ name: 'Зал «Пурга»', w: 780, h: 400, amb: '#8a80b0', bg: '#1a1424', music: 'gym', sub: 'Не качаешься, замёрзнешь' }),
  start(scene, w) { w.free = true; bag(w); },
  build(L) {
    L.wall(20, 90, 740, 210, 'gym'); L.solid(0, 300, 780, 100, 'metal'); L.solid(0, 0, 780, 90, 'brick'); L.solid(0, 0, 20, 400, 'brick');
      L.solid(760, 0, 20, 400, 'brick');
    L.prop('ceiling', 200, 124); L.prop('ceiling', 420, 124); L.prop('ceiling', 610, 124); L.light(390, 200, 300, '#ffd0f0', 0.5);
    L.prop('exit', 60, 300, { c: '#3a4a78' }); L.door('in', 60, 300, ['town', 'gym'], 'выйти на улицу'); L.prop('mirror', 330, 262);
      L.prop('poster', 130, 200, { t: 'НЕ ТАЙ', c: '#7d2a44' }); L.prop('weights', 700, 300); L.prop('poster', 500, 196, { t: 'ЖМИ F',
      c: '#1f5f6b' });
    L.npc('purga', 150, { y: 300, talk: coach, quest: () => (!S().flags.gym ? '!' : '') });
    L.prop('barbell', 270, 300); L.use(270, 300, 'жать штангу', w => w.host.train('bench')); L.prop('treadmill', 420, 300); L.use(420,
      300, 'беговая дорожка', w => w.host.train('run')); L.prop('punchbag', 610, 296);
    L.look(334, 300, 'Зеркало. Ты в нём с запозданием на полсекунды. Наверное, пинг.', { label: 'зеркало', r: 18 });
  },
};
