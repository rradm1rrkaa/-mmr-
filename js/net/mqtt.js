/** The part of MQTT 3.1.1 that two players need to find each other: connect, subscribe, publish, ping. */
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) {
  const len = [];
  let n = body.length;
  do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; len.push(b); } while (n);
  return new Uint8Array([type, ...len, ...body]);
}

export class Mqtt {
  constructor(url, onMessage) {
    Object.assign(this, { url, onMessage, open: false, topics: [], dead: false, buf: new Uint8Array(0) });
    this.ready = new Promise((ok, no) => { this.ok = ok; this.no = no; });
    this.ready.catch(() => {});
    this.link();
  }
  link() {
    let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { this.no(e); return; }
    this.ws = ws;
    ws.binaryType = 'arraybuffer';
    const late = setTimeout(() => { if (!this.open) { this.no(new Error('timeout')); ws.close(); } }, 8000);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str(`mmr${Math.random().toString(36).slice(2, 12)}`)]));
    ws.onmessage = e => { clearTimeout(late); this.feed(new Uint8Array(e.data)); };
    ws.onerror = () => { clearTimeout(late); this.no(new Error('broker')); };
    ws.onclose = () => { this.open = false; clearInterval(this.beat); if (!this.dead && this.was) setTimeout(() => {
      if (!this.dead) this.link(); }, 1500); };
  }
  feed(chunk) {
    const b = new Uint8Array(this.buf.length + chunk.length);
    b.set(this.buf);
    b.set(chunk, this.buf.length);
    let at = 0;
    for (;;) {
      let len = 0, mul = 1, i = at + 1;
      for (;;) {
        if (i >= b.length) { this.buf = b.slice(at); return; }
        const d = b[i++];
        len += (d & 127) * mul;
        mul *= 128;
        if (!(d & 128)) break;
        if (mul > 2097152) { this.ws.close(); return; }
      }
      if (i + len > b.length) { this.buf = b.slice(at); return; }
      this.take(b[at], b.subarray(i, i + len));
      at = i + len;
      if (at >= b.length) { this.buf = new Uint8Array(0); return; }
    }
  }
  take(head, body) {
    const type = head >> 4;
    if (type === 2) {
      if (body[1]) { this.no(new Error('refused')); return; }
      this.open = this.was = true;
      this.beat = setInterval(() => this.raw(packet(0xc0, [])), 25000);
      this.topics.forEach(t => this.ask(t));
      this.ok(this);
    }
    if (type === 3) {
      const n = body[0] << 8 | body[1], topic = dec.decode(body.subarray(2, 2 + n));
      this.onMessage(topic, dec.decode(body.subarray(2 + n + ((head >> 1) & 3 ? 2 : 0))));
    }
  }
  raw(p) { if (this.ws?.readyState === 1) this.ws.send(p); }
  ask(topic) { this.raw(packet(0x82, [0, 1, ...str(topic), 0])); }
  subscribe(topic) { this.topics.push(topic); if (this.open) this.ask(topic); }
  publish(topic, text) { if (this.open) this.raw(packet(0x30, [...str(topic), ...enc.encode(text)])); return this.open; }
  close() { this.dead = true; clearInterval(this.beat); this.ws?.close(); }
}
