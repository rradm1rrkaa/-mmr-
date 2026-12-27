import { google, keys } from './account.js';
import { account, pack, save, unpack } from './save.js';

/**
 * The save on the player's own Google Drive, in the hidden folder of this game. The game sees only its own file there,
 * and we see nothing at all: there is no server of ours in between.
 */
const API = 'https://www.googleapis.com', FILE = 'mmr-exe-save.json', SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
let token = '', until = 0, file = '', sent = '';
export const linked = () => !!token && Date.now() < until;

/** Google gives the key for an hour and only after a click, so this is called from a button. */
export async function link() {
  if (linked()) return;
  const { oauth2 } = await google();
  const r = await new Promise((ok, no) => {
    oauth2.initTokenClient({ client_id: keys.google, scope: SCOPE, prompt: '', login_hint: account()?.sub || undefined, callback: ok,
      error_callback: () => no(new Error('Окно Google закрыто. Прогресс остался в этом браузере.')) }).requestAccessToken();
  });
  if (!r.access_token || !String(r.scope).includes(SCOPE)) throw new Error('Google не дал доступ к папке игры на Диске.');
  use(r.access_token, Number(r.expires_in) || 3600);
}
export function use(key, seconds) { token = key; until = Date.now() + (seconds - 60) * 1000; file = ''; sent = ''; }

async function call(path, o = {}) {
  let r;
  try { r = await fetch(API + path, { ...o, headers: { Authorization: `Bearer ${token}`, ...o.headers } }); } catch {
    throw new Error('Google Диск не отвечает. Проверь интернет.'); }
  if (r.status === 401) token = '';
  if (!r.ok) throw new Error(`Google Диск ответил ошибкой ${r.status}.`);
  return r;
}
/** The save from the Drive or null when nothing has been stored yet. */
export async function pull() {
  const q = encodeURIComponent(`name='${FILE}'`), list = await (await call(
    `/drive/v3/files?spaces=appDataFolder&q=${q}&orderBy=modifiedTime%20desc&fields=files(id)`)).json();
  file = list.files?.[0]?.id || '';
  if (!file) return null;
  return unpack(await (await call(`/drive/v3/files/${encodeURIComponent(file)}?alt=media`)).text());
}
/** Every copy sent from here is marked. A file with the same mark is our own past and may be replaced without a question. */
export const own = other => !other || (!!other.rev && other.rev === save.rev);
export async function push() {
  save.rev = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const text = pack(), json = { 'Content-Type': 'application/json' };
  if (file) await call(`/upload/drive/v3/files/${encodeURIComponent(file)}?uploadType=media`, { method: 'PATCH', headers: json,
    body: text });
  else {
    const line = 'mmr-exe-part', part = body => `--${line}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n`;
    const r = await call('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: {
      'Content-Type': `multipart/related; boundary=${line}` }, body: `${part(JSON.stringify({ name: FILE,
      parents: ['appDataFolder'] }))}${part(text)}--${line}--` });
    file = (await r.json()).id;
  }
  sent = JSON.stringify(save);
}
/** While the key is alive the progress goes to the Drive by itself. It stops as soon as another device has written there. */
let timer = 0;
export async function beat() {
  if (JSON.stringify(save) === sent) return true;
  if (!own(await pull())) return false;
  await push();
  return true;
}
export function auto() {
  clearInterval(timer);
  timer = setInterval(async () => { if (!linked() || await beat().catch(() => true) === false) clearInterval(timer); }, 60000);
}
