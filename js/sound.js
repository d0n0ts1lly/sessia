/* Короткие звуки на WebAudio, без файлов. */
(function () {
  'use strict';

  const PREF = 'casino.sound';
  let ctx = null;
  let on = true;
  try { on = localStorage.getItem(PREF) !== 'off'; } catch (e) { /* нет доступа */ }

  function tone(freq, start, length, type, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  }

  function play(notes, type, volume) {
    if (!on) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') ctx.resume();
    notes.forEach(([freq, start, length]) => tone(freq, start, length, type, volume));
  }

  window.Sound = {
    isOn: () => on,
    toggle() {
      on = !on;
      try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch (e) { /* нет доступа */ }
      return on;
    },
    spin: () => play([[220, 0, 0.08], [277, 0.05, 0.08]], 'square', 0.03),
    stop: () => play([[140, 0, 0.07]], 'triangle', 0.12),
    win: (step) => play([0, 1, 2].map((i) => [440 * Math.pow(2, (step * 2 + i * 4) / 12), i * 0.07, 0.18]), 'triangle', 0.1),
    big: () => play([523, 659, 784, 1047, 784, 1047].map((f, i) => [f, i * 0.11, 0.25]), 'square', 0.05),
  };
})();
