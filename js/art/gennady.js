import { sprite } from './paint.js';
import { C } from './palette.js';

/** Gennady keeps the stall. He is a penguin and he remembers everything. */
export const gennady = f => sprite(`gennady${f}`, 50, 62, q => {
  q.e(25, 42, 17, 20, '#2b3357').e(26, 45, 12, 16, C.white).e(25, 19, 14, 14, '#2b3357').e(21, 21, 7, 8, C.white).e(31, 21, 7, 8, C.white);
  q.r(19, 17, 4, f === 1 ? 1 : 6, C.line).r(29, 17, 4, f === 1 ? 1 : 6, C.line);
  if (f !== 1) q.p(20, 18, C.white).p(30, 18, C.white);
  q.r(17, 14, 8, 2, C.line).r(28, 14, 8, 2, C.line).poly([22, 23, 34, 23, 28, f === 2 ? 32 : 29], '#f29a2e').r(23, 25, 10, 1, '#b86a14');
  q.rr(12, 1, 27, 9, C.red, 3).r(10, 8, 31, 4, C.white).r(12, 32, 27, 6, C.gold).r(30, 36, 6, 11, '#94751c').l(9, 38, 4, 52, '#2b3357', 6)
    .l(41, 38, 46, 52, '#2b3357', 6).out();
});
