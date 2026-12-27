import { signIn } from './save.js';
import { GOOGLE_ID, GOOGLE_DRIVE, ADMINS, SHOW_CODES } from '../data/google.js';
import { adminSave } from '../game/admin.js';

/** Sign-in without a server of our own: Google says who it is, the game remembers only a fingerprint of the address. */
export const keys = { google: GOOGLE_ID, drive: GOOGLE_DRIVE }; // fields and not constants, so that tests may put their own
export const googleReady = () => !!keys.google, driveReady = who => googleReady() && keys.drive && !!who?.sub;
export async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mmr.exe:${text.trim().toLowerCase()}`));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}
/** The middle part of the token is JSON in base64url. */
export function readToken(token) {
  try {
    const part = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), c => c.charCodeAt(0))));
  } catch { return null; }
}
/**
 * What is wrong with a token, in words for the player, or nothing when it is good: made by Google, for this game, with a real address.
 * Its date is not checked on purpose. The token has come from Google into this very window a moment ago, it lives for an hour,
 * and the clock of a computer with a wrong time zone is hours ahead: such a player could never sign in.
 */
export function flaw(t, id = keys.google) {
  if (!t) return 'ответ Google не читается';
  if (!id || t.aud !== id) return 'ответ Google не для этой игры';
  if (!/^(https:\/\/)?accounts\.google\.com$/.test(t.iss)) return 'ответ пришёл не от Google';
  return typeof t.email !== 'string' || t.email_verified === false ? 'Google не подтвердил почту этого аккаунта' : '';
}
export async function enterByToken(token, id = keys.google) {
  const t = readToken(token);
  if (flaw(t, id)) return false;
  const mail = await digest(t.email), admin = ADMINS.includes(mail);
  signIn({ id: mail.slice(0, 32), name: String(t.given_name || t.name || 'Игрок').slice(0, 24), admin,
    sub: String(t.sub || '') }, admin ? adminSave : null);
  return true;
}
/** The account of the presenter without Google and without the internet: the same save, opened by a code. */
export async function enterByCode(code) {
  if (!SHOW_CODES.includes(await digest(code))) return false;
  signIn({ id: ADMINS[0].slice(0, 32), name: 'Ведущий', admin: true }, adminSave);
  return true;
}

let lib = null;
/** The library of Google is loaded only when a player opens the sign-in window. */
export function google() {
  if (window.google?.accounts) return Promise.resolve(window.google.accounts);
  return (lib ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => ok(window.google.accounts);
    s.onerror = () => { lib = null; no(new Error('Google не отвечает. Проверь интернет.')); };
    document.head.append(s);
  }));
}
/** Draws the official button into `node` and calls `done(true)` or `done(false, why)` after the player has chosen an account. */
export async function googleButton(node, done) {
  const { id } = await google();
  // The usual window of Google and not the dialog of the browser (FedCM): it opens everywhere and was tried with the real Google.
  id.initialize({ client_id: keys.google, ux_mode: 'popup', use_fedcm_for_button: false, callback: r => enterByToken(r.credential)
    .then(ok => done(ok, ok ? '' : flaw(readToken(r.credential))), e => done(false, e.message)) });
  id.renderButton(node, { type: 'standard', theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'ru',
    width: Math.max(200, Math.min(300, node.clientWidth || 300)) }); // the frame of Google does not shrink by itself on a narrow phone
}
export const forgetGoogle = () => window.google?.accounts?.id?.disableAutoSelect();
