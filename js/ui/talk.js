import { el, btn, ui } from './dom.js';
import { face } from './pics.js';
import { input } from '../core/input.js';
import { blip, sfx } from '../core/audio.js';
import { CAST } from '../art/rig.js';
import { HEROES, VOICE } from '../data/heroes.js';
import { save } from '../core/save.js';

/**
 * Dialogue window. `say` waits for a key, `ask` returns the index of the answer.
 * In tests `talk.auto` answers instead of a person: it gets the options and returns an index.
 */
export const talk = { auto: null, log: [], busy: false };
const NAMES = { gennady: ['Пингвин Геннадий', 0.8], stuffy: ['Снеговик-душнила', 0.6], troll: ['Тролль из комментов', 0.4], rex: ['T-Rex',
  1.9] };
const nameOf = who => (who === 'me' ? HEROES[save.hero].name : NAMES[who]?.[0] || CAST[who]?.name || '');
const pitchOf = who => (who === 'me' ? HEROES[save.hero].voice : NAMES[who]?.[1] || CAST[who]?.pitch || 1);
/** A line that belongs to the situation, spoken in the voice of the chosen hero. */
export const mine = key => VOICE[save.hero][key];

let live = null;
function open(who, name) {
  if (live && live.who === who && ui.top === live.s) return live;
  close();
  document.documentElement.classList.add('talking');
  const node = el('div.screen.talk'), text = el('div.text'), more = el('div.more', '▼'), opts = el('div.opts');
  // Once the coat is turned inside out the portrait is red too.
  const mug = el('div.face', face(who === 'me' ? save.hero : /^Дед (Отм|М)ороз$/.test(name) ? 'moroz' : who, who === 'me' && save.ny));
  node.append(el('div.panel.snowy', mug, el('div', el('div.who', name || nameOf(who)), text), opts, more));
  const s = ui.show(node, { id: 'talk', pause: false, focus: false });
  s.free = true;
  live = { who, node, text, more, opts, s, mug };
  return live;
}
ui.cleared.push(() => { live = null; talk.busy = false; document.documentElement.classList.remove('talking'); });
export function close() { if (live) { ui.hide(live.s); live = null; document.documentElement.classList.remove('talking'); } }

function type(d, text, pitch, onDone) {
  let n = 0, t = 0, done = false;
  d.text.textContent = '';
  d.more.hidden = true;
  const end = () => { if (done) return; done = true; clearInterval(id); d.text.textContent = text; d.more.hidden = false; onDone?.(); };
  const id = setInterval(() => {
    n += 1;
    d.text.textContent = text.slice(0, n);
    if (/[а-яёa-z0-9]/i.test(text[n - 1] || '') && t++ % 2 === 0) blip(pitch);
    if (n >= text.length) end();
  }, 22);
  return { end, get done() { return done; } };
}

export async function say(who, text, o = {}) {
  talk.log.push(`${who}: ${text}`);
  if (talk.auto) { talk.onLine?.(who); return; }
  talk.busy = true;
  const d = open(who, o.name);
  d.opts.replaceChildren();
  await new Promise(ok => {
    const run = type(d, text, pitchOf(who));
    const next = () => { if (!run.done) { run.end(); return; } sfx('hover'); d.s.keys = null; d.node.onclick = null; ok(); };
    d.node.onclick = next;
    d.s.keys = () => { if (input.pressed('use') || input.pressed('jump') || input.pressed('fire') || input.pressed('pause')) next();
      return true; };
  });
  talk.busy = false;
  if (!o.keep) queueMicrotask(() => setTimeout(() => { if (!talk.busy && live === d) close(); }, 30));
}

export async function ask(who, text, options, o = {}) {
  talk.log.push(`${who}: ${text}`);
  if (talk.auto) { const n = talk.auto(options, who, text) ?? 0; talk.log.push(`> ${options[n]}`); return n; }
  talk.busy = true;
  const d = open(who, o.name);
  d.opts.replaceChildren();
  const n = await new Promise(ok => {
    const run = type(d, text, pitchOf(who), () => {
      d.more.hidden = true;
      d.opts.classList.toggle('many', options.length > 2);
      d.opts.replaceChildren(...options.map((t, i) => btn(t, e => { e.stopPropagation(); ok(i); })));
      // No answer is chosen in advance: whoever taps the key through a talk must not agree to something by accident.
      const born = performance.now();
      d.s.keys = () => {
        if (d.opts.contains(document.activeElement)) return false;
        const go = ['use', 'jump', 'down', 'right'].some(a => input.pressed(a)), back = ['up', 'left'].some(a => input.pressed(a));
        if ((go || back) && performance.now() - born > 350) (go ? d.opts.firstChild : d.opts.lastChild).focus({ preventScroll: true });
        return true;
      };
    });
    d.node.onclick = () => run.end();
    d.s.keys = () => { if (input.pressed('use') || input.pressed('jump')) run.end(); return true; };
  });
  d.node.onclick = null;
  d.opts.replaceChildren();
  talk.log.push(`> ${options[n]}`);
  talk.busy = false;
  if (!o.keep) queueMicrotask(() => setTimeout(() => { if (!talk.busy && live === d) close(); }, 30));
  return n;
}

let note = null;
/** A short thought about something looked at. Does not stop the game and fades by itself. */
export function think(text) {
  talk.log.push(`look: ${text}`);
  if (talk.auto) return;
  note?.remove();
  const root = document.documentElement, gone = () => { n.remove(); if (note === n) root.classList.remove('thinking'); };
  const n = el('div.screen.thought', el('div.panel', { onclick: gone }, text));
  root.classList.add('thinking');
  note = n;
  document.getElementById('ui').append(n);
  setTimeout(gone, 1700 + text.length * 48);
}
export function hush() { note?.remove(); document.documentElement.classList.remove('thinking'); }
/** Text on paper: notes, letters, newspapers. */
export function paper(title, lines) {
  talk.log.push(`paper: ${title}`);
  if (talk.auto) return Promise.resolve();
  return new Promise(ok => {
    sfx('take');
    const node = el('div.screen'), end = () => { ui.hide(s); ok(); };
    node.append(el('div.col', { style: { maxWidth: '640px', background: '#f4ecd2', color: '#2a2433', padding: '26px 30px',
      boxShadow: '0 0 0 4px #15131f, 10px 10px 0 rgba(0,0,0,.35)', transform: 'rotate(-1deg)', maxHeight: '100%', overflow: 'auto' } },
      el('h2', { style: { color: '#7d2a44' } }, title), ...lines.map(l => el('p', l)), btn('Дальше', end, 'go', { 'data-first': '' })));
    const s = ui.show(node, { back: end });
  });
}
