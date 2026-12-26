import { NS } from '../core/save.js';
import { Mqtt } from './mqtt.js';

/** Public brokers are used only to introduce players to each other; the game itself goes directly between browsers. */
export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX = 4, VERSION = 1;
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LETTERS[b % LETTERS.length]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => LETTERS[b % LETTERS.length]).join('');

export const WHY = {
  broker: 'Не получается дотянуться до сервера знакомств. Проверь интернет, VPN или блокировщик и попробуй ещё раз.',
  none: 'Комната не отвечает. Проверь код и попроси хозяина не закрывать вкладку с игрой.',
  full: 'В комнате уже четверо. Больше ёлка не выдержит.',
  busy: 'Матч уже идёт. Подожди конца и зайди снова.',
  old: 'У вас разные версии игры. Обновите страницу оба.',
  host: 'Хозяин комнаты ушёл, матч закончился.',
  lost: 'Связь оборвалась. Можно зайти в ту же комнату ещё раз.',
};

/** Signalling over everything at once: two brokers for the internet and BroadcastChannel for tabs of one browser. */
class Bell {
  constructor(code, me, onNote, local) {
    Object.assign(this, { code, me, seen: new Set(), onNote });
    this.tab = 'BroadcastChannel' in window ? new BroadcastChannel(`${NS}:${code}`) : null;
    if (this.tab) this.tab.onmessage = e => this.take(e.data);
    this.lines = local ? [] : BROKERS.map(u => new Mqtt(u, (t, text) => { try { this.take(JSON.parse(text)); } catch { /* not ours */ } }));
    for (const l of this.lines) l.subscribe(this.topic(me));
    this.ready = local ? Promise.resolve() : Promise.any(this.lines.map(l => l.ready));
    this.ready.catch(() => {});
  }
  topic(to) { return `${NS}/v${VERSION}/${this.code}/${to}`; }
  take(m) {
    if (!m || typeof m !== 'object' || m.to !== this.me || typeof m.id !== 'string' || typeof m.from !== 'string'
      || this.seen.has(m.id)) return;
    this.seen.add(m.id);
    if (this.seen.size > 900) this.seen = new Set([...this.seen].slice(-300));
    this.onNote(m);
  }
  send(to, type, data) {
    const m = { id: uid(), from: this.me, to, type, data, v: VERSION }, text = JSON.stringify(m);
    this.tab?.postMessage(m);
    for (const l of this.lines) l.publish(this.topic(to), text);
  }
  close() { this.tab?.close(); for (const l of this.lines) l.close(); }
}

/** One friend: a direct WebRTC link, or a slow relay through the brokers if the networks do not let a direct one through. */
class Link {
  constructor(room, id) {
    Object.assign(this, { room, id, open: false, relay: false, count: { sure: 0, fast: 0 }, since: performance.now(),
      heard: performance.now() });
    this.pc = new RTCPeerConnection({ iceServers: room.local ? [] : ICE });
    this.pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(this.pc.connectionState) && this.open
      && !this.relay) room.drop(this.id); };
  }
  wire(ch) {
    this[ch.label] = ch;
    ch.onopen = () => { if (this.sure?.readyState === 'open' && this.fast?.readyState === 'open' && !this.open) { this.open = true;
      this.room.joined(this); } };
    ch.onmessage = e => this.hear(e.data, ch.label === 'fast' ? 'fast' : 'sure');
    ch.onclose = () => { if (this.open && !this.relay) this.room.drop(this.id); };
  }
  /** Limits on size and rate: a broken or malicious neighbour must not hang the game. Events get more room than positions. */
  hear(text, label = 'sure') {
    const now = performance.now();
    this.heard = now;
    if (now - this.since > 1000) { this.since = now; this.count = { sure: 0, fast: 0 }; }
    if (typeof text !== 'string' || text.length > 6000 || ++this.count[label] > (label === 'fast' ? 300 : 3000)) return;
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (Array.isArray(m) && typeof m[0] === 'string' && m[0].length < 9) this.room.heard(this.id, m);
  }
  send(m, sure) {
    const text = JSON.stringify(m), ch = sure ? this.sure : this.fast;
    if (this.relay) { const now = performance.now(); if (sure || now - (this.last || 0) > 120) { if (!sure) this.last = now;
      this.room.bell.send(this.id, 'relay', text); } return; }
    if (ch?.readyState === 'open' && (sure || ch.bufferedAmount < 40000)) ch.send(text);
  }
  async sdp() {
    if (this.pc.iceGatheringState !== 'complete') await new Promise(ok => { const t = setTimeout(ok, 1800);
      this.pc.addEventListener('icegatheringstatechange', () => { if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); ok();
      } }); });
    return this.pc.localDescription.sdp;
  }
  close() { this.open = false; this.pc.close(); }
}

/**
 * A room of up to four players in the shape of a star: the host keeps a link to every guest and passes messages on.
 * Events: onJoin(id), onLeave(id), onMessage(id, m), onFail(reason).
 */
export class Room {
  constructor(events, local = false) { Object.assign(this, { events, local, links: new Map(), closed: false, busy: false, me: uid(),
    isHost: false, code: '' }); this.watch = setInterval(() => this.check(), 1000); }
  async host(code = newCode()) {
    this.isHost = true;
    this.code = code;
    this.me = 'host';
    this.bell = new Bell(code, 'host', m => this.note(m), this.local);
    try { await this.bell.ready; } catch { if (!this.bell.tab) { this.fail('broker'); return null; } this.offline = true; }
    return code;
  }
  async join(code) {
    this.code = code;
    this.bell = new Bell(code, this.me, m => this.note(m), this.local);
    try { await this.bell.ready; } catch { this.offline = true; }
    for (let i = 0; i < 6 && !this.closed && !this.greeted; i++) { this.bell.send('host', 'hello', {});
      await new Promise(ok => setTimeout(ok, i < 2 ? 900 : 1900)); }
    if (!this.greeted && !this.closed) { this.fail(this.offline ? 'broker' : 'none'); return false; }
    const end = performance.now() + 11000;
    while (!this.closed && !this.up && performance.now() < end) await new Promise(ok => setTimeout(ok, 120));
    if (!this.up && !this.closed) { const l = this.links.get('host'); if (l && !this.offline) { l.relay = true; l.open = true;
      this.bell.send('host', 'slow', {}); this.joined(l); } else this.fail('none'); }
    return !this.closed;
  }
  get up() { return this.links.get('host')?.open; }
  async note({ from, type, data, v }) {
    if (this.closed) return;
    try {
      if (this.isHost && type === 'hello') {
        if (v !== VERSION) { this.bell.send(from, 'no', 'old'); return; }
        if (this.links.has(from)) return;
        if (this.links.size >= MAX - 1) { this.bell.send(from, 'no', 'full'); return; }
        if (this.busy) { this.bell.send(from, 'no', 'busy'); return; }
        const l = new Link(this, from);
        this.links.set(from, l);
        l.wire(l.pc.createDataChannel('sure'));
        l.wire(l.pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
        await l.pc.setLocalDescription(await l.pc.createOffer());
        this.bell.send(from, 'offer', await l.sdp());
        setTimeout(() => { if (!l.open) this.links.delete(from); }, 16000);
      } else if (this.isHost && type === 'answer') await this.links.get(from)?.pc.setRemoteDescription({ type: 'answer',
        sdp: String(data) });
      else if (this.isHost && type === 'slow') { const l = this.links.get(from); if (l && !l.open) { l.relay = l.open = true;
        this.joined(l); } } else if (type === 'relay') this.links.get(from)?.hear(data);
      else if (!this.isHost && from === 'host' && type === 'no') this.fail(WHY[data] ? data : 'none');
      else if (!this.isHost && from === 'host' && type === 'offer' && !this.links.has('host')) {
        this.greeted = true;
        const l = new Link(this, 'host');
        this.links.set('host', l);
        l.pc.ondatachannel = e => l.wire(e.channel);
        await l.pc.setRemoteDescription({ type: 'offer', sdp: String(data) });
        await l.pc.setLocalDescription(await l.pc.createAnswer());
        this.bell.send('host', 'answer', await l.sdp());
      }
    } catch (e) { console.warn('Сеть:', e.message); }
  }
  joined(l) { this.events.onJoin?.(l.id); }
  heard(id, m) { if (m[0] !== '~') this.events.onMessage?.(id, m); }
  send(id, m, sure = true) { this.links.get(id)?.send(m, sure); }
  all(m, sure = true, except = '') { for (const l of this.links.values()) if (l.open && l.id !== except) l.send(m, sure); }
  /** Silence for eight seconds means that the friend is gone, even if the browser has not noticed yet. */
  check() {
    const now = performance.now();
    this.all(['~'], true);
    for (const l of [...this.links.values()]) if (l.open && now - l.heard > 8000) this.drop(l.id);
  }
  drop(id) {
    const l = this.links.get(id);
    if (!l) return;
    this.links.delete(id);
    const was = l.open;
    l.close();
    if (!was || this.closed) return;
    if (this.isHost) this.events.onLeave?.(id); else this.fail('host');
  }
  fail(reason) { if (this.closed) return; this.close(); this.events.onFail?.(reason, WHY[reason]); }
  close() { this.closed = true; clearInterval(this.watch); for (const l of this.links.values()) l.close(); this.links.clear();
    this.bell?.close(); }
}
