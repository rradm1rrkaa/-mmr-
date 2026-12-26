import { el, btn, ui, pic, confirmBox } from './dom.js';
import { logo, icons, item, gift } from './pics.js';
import { save } from '../core/save.js';
import { app, goto } from '../core/app.js';
import { fmt } from '../core/util.js';
import { rankOf } from '../game/progress.js';
import { openSettings } from './settings.js';
import { openShop } from './shop.js';
import { openLocker } from './locker.js';
import { openCrates } from './crates.js';
import { openPass, passReady } from './pass.js';
import { openCalendar } from './calendar.js';
import { isSnowDay } from '../data/calendar.js';
import { openJournal } from './journal.js';
import { sfx } from '../core/audio.js';
import { eggsFound, EGGS } from '../game/eggs.js';
import { snowWaits } from '../game/loot.js';

let screen = null;
/** The address of the published game: people in the audience can type it from the screen. */
const site = /^(localhost|127\.|\[|$)/.test(location.hostname) ? 'rradm1rrkaa.github.io/-mmr-'
  : location.host + location.pathname.replace(/(index\.html|\/)$/, '');
const mode = (icon, name, sub, go, cls = '') => btn([pic(icon()), el('span', name, el('small', sub))], go, `mode ${cls}`.trim());

export function openTitle() {
  closeTitle();
  const s = save.story, begun = !!s?.flags.woke;
  const again = () => { closeTitle(); openTitle(); app.scenes.title.dress(); };
  const start = async () => {
    if (!begun) { closeTitle(); goto('story', { fresh: !s }); return; }
    closeTitle();
    goto('story');
  };
  const node = el('div.screen.title', el('div.left',
    pic(logo(), 'px logo'),
    el('div.modes',
      mode(icons.story, begun ? 'Продолжить историю' : 'История', begun ? `День ${s.day}. 31 декабря, конечно` : 'Вечное 31 декабря',
        start, 'go'),
      mode(icons.run, 'Классический раннер', save.runner.best ? `Рекорд ${fmt(save.runner.best)} м` : 'Беги, прыгай, собирай', () => {
        closeTitle(); goto('runner', { back: 'title' }); }),
      app.scenes.claw && mode(icons.claw, 'Хватайка', `Жетонов: ${save.tokens}`, () => { closeTitle(); goto('claw', { back: 'title' }); }),
      app.scenes.net && mode(icons.net, 'Мультиплеер', 'До четырёх друзей', () => { closeTitle(); goto('net'); })),
    el('div.side',
      btn('Пасс', () => openPass(again), `quiet${passReady() ? ' dot' : ''}`), btn('Шкафчик', () => openLocker(again), 'quiet'),
        btn('Ларёк', () => openShop(again), 'quiet'),
      btn(save.box + save.heroBox + save.rankBox ? `Ящики: ${save.box + save.heroBox + save.rankBox}` : 'Ящики', () => openCrates(again),
        `quiet${save.box + save.heroBox + save.rankBox ? ' dot' : ''}`), btn('Настройки', () => openSettings(again), 'quiet'),
      !begun && save.fork ? btn('Другая концовка', () => { save.story = JSON.parse(JSON.stringify(save.fork)); closeTitle();
        goto('story'); },
        'warm') : null,
      begun ? btn('С начала', async () => { if (await confirmBox('Начать историю заново? Герои, подарки и MMR останутся.', null, 'Нет',
        'Начать')) { closeTitle(); goto('story', { fresh: true }); } }, 'quiet') : null)),
  el('div.top', el('span.coins', pic(gift(0)), fmt(save.gifts)), el('span.coins', pic(item('mmr')),
    `${fmt(save.mmr)} · ${rankOf(save.mmr).name}`),
    btn(isSnowDay() ? 'День снега!' : 'Календарь', () => openCalendar(again), isSnowDay() ? `warm${snowWaits() ? ' dot' : ''}` : 'quiet')),
  el('div.badge', site ? el('span.lemon', site) : null, el('span', `Концовок найдено: ${Object.keys(save.endings).length} из 3`),
    eggsFound() ? el('span.dim', `Пасхалок: ${eggsFound()} из ${Object.keys(EGGS).length}`) : null));
  screen = ui.show(node, { id: 'title', pause: false });
}
export function closeTitle() { if (screen) { ui.hide(screen); screen = null; } }

export function openPause(host, o = {}) {
  sfx('back');
  const shut = () => ui.hide(s), node = el('div.screen');
  node.append(el('div.panel.snowy.col', { style: { width: 'min(420px, 100%)' } }, el('h2', { style: { textAlign: 'center' } }, 'Пауза'),
    btn('Дальше', shut, 'go', { 'data-first': '' }), o.again ? btn('Заново', () => { shut(); o.again(); }) : null,
    o.plain ? null : btn('Журнал', () => openJournal()), btn('Настройки', () => openSettings()),
    btn(o.exit || 'В меню', () => { shut(); if (o.leave) o.leave(); else goto('title'); })));
  const s = ui.show(node, { id: 'pause', back: shut });
}
