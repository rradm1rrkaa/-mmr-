/** The reference palette with the projector's green cast removed. */
export const C = {
  night: '#1c2138', navy: '#2b3357', slate: '#4a5284', steel: '#6473a3', mist: '#8ea3c4', frost: '#b9cbe0',
  snow: '#dfeaf2', white: '#f7fbfa', ink: '#16202e', pine: '#1f5f6b', teal: '#2f9089', mint: '#4fd6a8',
  glow: '#8cf5c0', wine: '#7d2a44', red: '#c23b47', wood: '#c98a52', gold: '#d4b02c', lemon: '#f7ec6a',
  skin: '#efd3a8', line: '#15131f',
};

export const RARITY = {
  common: { name: 'Дефолтная', color: '#8ea3c4', dark: '#4a5284', shape: 'круг', chance: 40, rank: 'D' },
  rare: { name: 'Редкая', color: '#4fd6a8', dark: '#1f5f6b', shape: 'ромб', chance: 28, rank: 'C' },
  super: { name: 'Сверхредкая', color: '#5aa7f2', dark: '#2a4b96', shape: 'щит', chance: 16, rank: 'B' },
  epic: { name: 'Эпическая', color: '#b07cf0', dark: '#56348f', shape: 'шестиугольник', chance: 9, rank: 'A' },
  myth: { name: 'Мифическая', color: '#f0606c', dark: '#7d2a44', shape: 'пламя', chance: 4.5, rank: 'S' },
  legend: { name: 'Легендарная', color: '#f7d24a', dark: '#94631c', shape: 'звезда', chance: 2, rank: 'SS' },
  chroma: { name: 'Хроматическая', color: '#ff7ad9', dark: '#5a2a7d', shape: 'корона', chance: 0.5, rank: 'SSS' },
};
export const RARITY_ORDER = Object.keys(RARITY);

const hex = n => Math.round(n < 0 ? 0 : n > 255 ? 255 : n).toString(16).padStart(2, '0');
export const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const toHex = (r, g, b) => `#${hex(r)}${hex(g)}${hex(b)}`;

export function mix(a, b, t) {
  const p = rgb(a), q = rgb(b);
  return toHex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t);
}
export const dark = (c, t = 0.3) => mix(c, C.line, t);
export const light = (c, t = 0.3) => mix(c, C.white, t);
export const alpha = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
export const hsl = (h, s, l) => {
  const f = n => {
    const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return toHex(f(0), f(8), f(4));
};
