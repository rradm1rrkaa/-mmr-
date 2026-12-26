import { el, btn, ui } from './dom.js';
import { save, commit } from '../core/save.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { app } from '../core/app.js';
import { hud } from './hud.js';
import { item } from '../art/gear.js';
import { talk } from './talk.js';

export const SETS = 3, REPS = 5, TOP = 10;
const today = () => new Date().toISOString().slice(0, 10);
export function setsLeft() {
  const g = save.gym;
  if (g.day !== today()) { g.day = today(); g.left = SETS; }
  return g.left;
}
/** A gain for one set: from zero to 0.5 by accuracy, slower near the ceiling. */
export const gain = (score, now) => Math.round(Math.min(TOP - now, score / REPS * 0.5 * (now > 6 ? 0.6 : 1)) * 100) / 100;

/** Five repetitions: stop the running mark inside the green zone, the closer to the middle the better. */
export function train(kind, host) {
  if (setsLeft() <= 0) { hud.toast('Подходы на сегодня кончились. Мышцы растут во сне', item('dumbbell')); sfx('deny'); return undefined; }
  if (save.gym[kind] >= TOP) { hud.toast('Выше некуда, ты в потолке', item('dumbbell')); return undefined; }
  if (talk.auto) return Promise.resolve(finish(kind, 5));
  return new Promise(done => {
    const zone = el('i.zone'), best = el('i.best'), mark = el('i.mark'), bar = el('div.gauge', zone, best, mark), dots = el('div.row', {
      style: { justifyContent: 'center' } }), note = el('p', 'Жми, когда метка в зелёной зоне');
    let rep = 0, score = 0, at = 0, dir = 1, c = 0.5, w = 0.26, pauseT = 0, live = true;
    const marks = [], place = () => { w = 0.26 - rep * 0.03; c = 0.2 + Math.random() * 0.6; zone.style.left = `${(c - w / 2) * 100}%`;
      zone.style.width = `${w * 100}%`; best.style.left = `${(c - w / 8) * 100}%`; best.style.width = `${w * 25}%`; };
    const end = () => { if (!live) return; live = false; app.before.splice(app.before.indexOf(tick), 1); ui.hide(s); done(finish(kind,
      score)); host?.refresh?.(); };
    const hit = () => {
      if (pauseT > 0 || rep >= REPS) return;
      const d = Math.abs(at - c), k = d < w / 8 ? 1 : d < w / 2 ? 0.6 : 0;
      score += k; rep++; marks.push(k); pauseT = 0.35;
      sfx(k === 1 ? 'crit' : k ? 'ok' : 'no');
      note.textContent = k === 1 ? 'Идеально!' : k ? 'Засчитано' : 'Мимо';
      dots.replaceChildren(...Array.from({ length: REPS }, (_,
        i) => el(`i.rep${marks[i] === 1 ? '.gold' : marks[i] ? '.ok' : marks[i] === 0 ? '.no' : ''}`)));
    };
    const tick = dt => {
      if (pauseT > 0) { pauseT -= dt; if (pauseT <= 0) { if (rep >= REPS) { end(); return; } place(); } } else {
        at += dir * dt * (0.75 + rep * 0.17); if (at > 1) { at = 1; dir = -1; } if (at < 0) { at = 0; dir = 1; } }
      mark.style.left = `${at * 100}%`;
      if (input.pressed('jump') || input.pressed('use') || input.pressed('fire')) hit();
    };
    const node = el('div.screen', { onclick: hit }, el('div.panel.snowy.col', { style: { width: 'min(620px, 100%)',
      textAlign: 'center' } }, el('h2', kind === 'power' ? 'Штанга' : 'Беговая дорожка'), note, bar, dots, btn('Жми!', e => {
      e.stopPropagation(); hit(); }, 'go')));
    const s = ui.show(node, { id: 'gym', focus: false });
    s.keys = () => true;
    dots.replaceChildren(...Array.from({ length: REPS }, () => el('i.rep')));
    place();
    app.before.push(tick);
  });
}
function finish(kind, score) {
  const g = save.gym, d = gain(score, g[kind]);
  g[kind] = Math.round((g[kind] + d) * 100) / 100;
  g.left = setsLeft() - 1;
  commit();
  hud.toast(d > 0 ? `${kind === 'power' ? 'Сила' : 'Скорость'} +${d.toFixed(2)}` : 'Подход не засчитан. Бывает', item('dumbbell'));
  sfx(d > 0 ? 'quest' : 'no');
  return d;
}
