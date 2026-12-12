/* Симуляция возврата игроку (RTP): node tools/rtp.js [число спинов] */
'use strict';

const Engine = require('../js/engine.js');

const N = Number(process.argv[2]) || 1000000;
const BET = 1000;

/* Быстрый генератор с фиксированным зерном, чтобы результат повторялся. */
let seed = 12345;
function rng() {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

for (const id of Object.keys(Engine.GAMES)) {
  let paid = 0;
  let won = 0;
  let hits = 0;
  let features = 0;
  let max = 0;
  for (let i = 0; i < N; i++) {
    let res = Engine.spin(id, BET, { rng });
    let total = res.totalWin;
    let free = res.freeSpins;
    if (free) features++;
    while (free > 0) {
      free--;
      res = Engine.spin(id, BET, { rng, free: true });
      total += res.totalWin;
      free += res.freeSpins;
    }
    paid += BET;
    won += total;
    if (total) hits++;
    max = Math.max(max, total);
  }
  console.log(
    `${id.padEnd(8)} RTP ${(100 * won / paid).toFixed(1)}%  ` +
    `выигрышных спинов ${(100 * hits / N).toFixed(1)}%  ` +
    (features ? `фриспины раз в ${Math.round(N / features)}  ` : '') +
    `макс ×${Math.round(max / BET)}`);
}
