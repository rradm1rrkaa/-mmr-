import { app, start, goto, tick, draw } from './core/app.js';
import { load, save, commit, flush, isAdmin, NS } from './core/save.js';
import { newcomers } from './game/admin.js';
import { listen, input } from './core/input.js';
import { unlock, sfx, volumes } from './core/audio.js';
import { play, wakeMusic, music } from './core/music.js';
import { view } from './core/view.js';
import { sheet } from './art/sheets.js';
import { HEROES } from './data/heroes.js';
import { ui, el, btn, cssArt, pic } from './ui/dom.js';
import { talk } from './ui/talk.js';
import { applySettings } from './ui/settings.js';
import { story } from './story/scene.js';
import { watchers } from './game/progress.js';
import { hud } from './ui/hud.js';
import { item } from './art/gear.js';
import { touchFrame } from './ui/touch.js';
import { catchUp, look } from './game/book.js';
import './core/full.js';
import './story/title.js';
import './modes/runner.js';
import './modes/claw.js';
import './modes/net.js';
import './modes/train.js';

const boot = document.getElementById('boot'), bar = boot.querySelector('b'), label = document.getElementById('boot-text');
const query = new URLSearchParams(location.search);
app.manual = query.has('test');
app.scenes.story = story;
app.frozen = () => ui.paused;
app.before.push(touchFrame);
app.before.push(() => { ui.update(); if (input.pressed('mute')) { save.settings.mute = !save.settings.mute; volumes();
  hud.toast(save.settings.mute ? 'Звук выключен' : 'Звук включён'); } });
/** The clock of play: menus, pauses and waiting for friends do not count. Once a second the book looks whether something is finished. */
let second = 0;
app.before.push(dt => {
  if (app.name === 'title' || !app.scene || document.hidden || ui.paused || (app.name === 'net' && app.scene.state !== 'game')) return;
  save.played += dt;
  if ((second += dt) < 1) return;
  second = 0;
  for (const f of look()) { hud.toast(`В книжке: ${f.name}`, item('star')); sfx('secret'); }
  if (save.played % 20 < 1) commit();
});
watchers.push(({ got, rank }) => {
  if (save.earned === got) hud.toast('MMR это рейтинг и валюта. Каждый заработанный двигает батл-пасс', item('mmr'));
  if (rank) { hud.toast(`Новый ранг: ${rank.name}`, item('mmr')); sfx('quest'); }
  app.lastMmr = got;
});

/** A file did not load: say which one and offer to try again instead of leaving a black screen. */
function fail(error) {
  console.warn(error.message || error);
  boot.hidden = false;
  boot.replaceChildren(el('div', 'Не всё доехало'), el('div', { style: { maxWidth: '90vw', textAlign: 'center' } },
    error.url ? `Файл ${error.url} не загрузился. Проверь интернет.` : String(error.message || error)), btn('Повторить',
    () => location.reload(), 'go'));
}
for (const s of ['pointerdown', 'keydown', 'touchend']) addEventListener(s, () => { unlock(); wakeMusic(); }, { passive: true });
addEventListener('unhandledrejection', e => { if (e.reason?.url) { e.preventDefault(); fail(e.reason); } });

async function run() {
  load();
  if (query.has('fresh')) localStorage.clear();
  if (isAdmin()) newcomers();
  catchUp();
  bar.style.width = '25%';
  const font = new FontFace('mmr', 'url(assets/mmr.ttf)');
  await Promise.race([font.load().then(f => document.fonts.add(f)), new Promise(ok => setTimeout(ok, 4000))]).catch(() => {
    throw Object.assign(new Error('шрифт'), { url: 'assets/mmr.ttf' }); });
  bar.style.width = '50%';
  label.textContent = 'Лепим снеговиков…';
  start(document.getElementById('cv'));
  listen(view.cv);
  cssArt();
  applySettings();
  const id = HEROES[save.hero].png && save.ny ? `${save.hero}_ny` : save.hero;
  await sheet(id).load(['idle']);
  bar.style.width = '80%';
  // Most tests go straight to their scene: painting the title town for each of them would only waste time.
  if (!(app.manual && query.has('quick'))) await goto(query.has('room') ? 'net' : 'title', {}, true);
  bar.style.width = '100%';
  boot.hidden = true;
  app.ready = true;
  sheet(id).load().catch(() => {});
}
let drawn = 0;
if (app.manual || query.has('show')) {
  import('./game/bots.js').then(m => { window.mmr.bots = m.bots; });
  window.mmr = { app, save: () => save, view, ui, talk, input, story, goto, play, music, tick, draw, flush, NS, pic,
    /** Turn time by hand: n steps of dt seconds, without waiting for frames. */
    step(n = 1, dt = 1 / 60) {
      for (let i = 0; i < n; i++) {
        tick(dt);
        // Drawing is part of the game: now and then it runs in every test, so a broken picture cannot hide.
        if (++drawn % 90 === 0) draw();
      }
    },
    seed(n) { let s = n >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } };
}
run().catch(fail);
