/** The main canvas works in device pixels; the world is drawn in art pixels and blown up by a whole number. */
export const view = { cv: null, cx: null, W: 0, H: 0, S: 3, vw: 640, vh: 360, dpr: 1, portrait: false, touch: false, epoch: 0, sign: 0 };

export function fit() {
  const iw = Math.max(200, innerWidth), ih = Math.max(200, innerHeight);
  view.portrait = ih > iw * 1.1;
  const stage = view.portrait && view.touch ? Math.min(ih * 0.62, iw * 1.3) : ih;
  view.dpr = Math.min(3, devicePixelRatio || 1, 2560 / iw);
  view.W = Math.round(iw * view.dpr);
  view.H = Math.round(stage * view.dpr);
  let s = Math.max(1, Math.round(view.H / 360));
  while (s > 1 && view.W / s < 285) s--;
  view.S = s;
  view.vw = Math.ceil(view.W / s);
  view.vh = Math.ceil(view.H / s);
  view.epoch++;
  if (view.cv) {
    view.cv.width = view.W;
    view.cv.height = view.H;
    view.cv.style.height = `${stage}px`;
  }
  const root = document.documentElement;
  root.style.setProperty('--stage', `${stage}px`);
  root.classList.toggle('portrait', view.portrait);
  root.classList.toggle('touch', view.touch);
  root.classList.toggle('short', ih < 520);
}

export function attach(canvas) {
  view.cv = canvas;
  view.cx = canvas.getContext('2d', { alpha: false });
  view.touch = matchMedia('(pointer: coarse)').matches;
  fit();
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 120));
}
