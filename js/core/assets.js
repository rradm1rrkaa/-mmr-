/** Images with retries. A file that never arrives turns into a clear screen with a "retry" button, not a dead game. */
export class LoadError extends Error {
  constructor(url) { super(`Не загрузился файл ${url}`); this.url = url; }
}
const pending = new Map();
export const hooks = { onFail: null };

const once = (url, n) => new Promise((ok, no) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => ok(im);
  im.onerror = () => no(new LoadError(url));
  im.src = n ? `${url}?r=${n}` : url;
});
const wait = ms => new Promise(ok => setTimeout(ok, ms));

export function image(url) {
  if (!pending.has(url)) {
    pending.set(url, (async () => {
      for (let n = 0; ; n++) {
        try { return await once(url, n); } catch (e) {
          if (n >= 2) { pending.delete(url); throw e; }
          await wait(250 * (n + 1));
        }
      }
    })());
  }
  return pending.get(url);
}
