// Zero-sample audio: 2-step garage + jungle-ish breaks, dial-up handshake and
// UI blips, all synthesised. A small look-ahead scheduler keeps it in time.
import { Save } from './save.js';

let ctx, master, music, filt, delay, noiseBuf, timer, nextT = 0, step = 0;
const f = (n) => 440 * 2 ** ((n - 69) / 12);

function init() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0.6; master.connect(comp);
  music = ctx.createGain(); music.gain.value = 0.55;
  filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 5000;
  filt.connect(music).connect(master);
  delay = ctx.createDelay(1); delay.delayTime.value = 0.33;
  const fb = ctx.createGain(); fb.gain.value = 0.35; delay.connect(fb).connect(delay); delay.connect(filt);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(t, vol, dur, out, att = 0.002) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(out); return g;
}
function tone(t, freq, dur, type, vol, { to = 0, out = master, att, det = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = det;
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(env(t, vol, dur, out, att)); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(t, dur, vol, hp, out = master, type = 'highpass') {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = hp;
  s.connect(b).connect(env(t, vol, dur, out)); s.start(t, Math.random() * 0.5, dur + 0.05);
}

const S = {
  click: (t) => { tone(t, 1800, 0.03, 'sine', 0.16); tone(t + 0.02, 2600, 0.03, 'sine', 0.1); },
  evade: (t, i = 0) => { const n = 76 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, i % 8)]; tone(t, f(n), 0.12, 'triangle', 0.16); tone(t, f(n + 12), 0.07, 'sine', 0.07); },
  coffee: (t) => [64, 67, 71, 76].forEach((n, i) => tone(t + i * 0.05, f(n), 0.16, 'triangle', 0.18)),
  donut: (t) => tone(t, 500, 0.22, 'sine', 0.22, { to: 1000 }),
  power: (t) => [72, 76, 79, 84, 88].forEach((n, i) => tone(t + i * 0.045, f(n), 0.2, 'square', 0.07)),
  stapler: (t) => [72, 72, 79, 84, 88, 91].forEach((n, i) => tone(t + i * 0.08, f(n), 0.18, 'square', 0.09)),
  file: (t) => { for (let i = 0; i < 4; i++) tone(t + i * 0.055, 140 + (i % 2) * 50, 0.045, 'square', 0.12); tone(t + 0.24, 1320, 0.12, 'sine', 0.14); },
  hit: (t) => { tone(t, 170, 0.25, 'sawtooth', 0.24, { to: 45 }); hiss(t, 0.18, 0.3, 700); tone(t + 0.07, 523, 0.18, 'square', 0.07); },
  jump: (t) => tone(t, 280, 0.17, 'sine', 0.2, { to: 720 }),
  slide: (t) => hiss(t, 0.3, 0.14, 1800, master, 'bandpass'),
  lane: (t) => hiss(t, 0.07, 0.07, 3200, master, 'bandpass'),
  dash: (t) => { tone(t, 220, 0.3, 'sawtooth', 0.1, { to: 1200 }); hiss(t, 0.35, 0.18, 1200); },
  door: (t) => { hiss(t, 0.09, 0.3, 500); tone(t, 140, 0.1, 'square', 0.14, { to: 70 }); tone(t + 0.08, 420, 0.22, 'sawtooth', 0.05, { to: 640 }); },
  roll: (t) => { hiss(t, 0.5, 0.2, 900, master, 'bandpass'); tone(t, 90, 0.5, 'sawtooth', 0.07, { to: 150 }); },
  hypno: (t) => { for (let i = 0; i < 5; i++) tone(t + i * 0.13, 520 - i * 60, 0.2, 'sine', 0.13, { to: 380 - i * 50 }); },
  horn: (t) => [60, 64, 67].forEach((n) => { tone(t, f(n), 0.16, 'sawtooth', 0.09); tone(t + 0.2, f(n + 5), 0.5, 'sawtooth', 0.09); }),
  dodge: (t) => { tone(t, 900, 0.12, 'triangle', 0.16, { to: 1800 }); tone(t + 0.06, 1350, 0.12, 'triangle', 0.12, { to: 2400 }); },
  alert: (t) => { tone(t, 988, 0.07, 'square', 0.08); tone(t + 0.1, 988, 0.07, 'square', 0.08); },
  email: (t) => { tone(t, 1175, 0.1, 'sine', 0.16); tone(t + 0.09, 880, 0.2, 'sine', 0.16); },
  slip: (t) => tone(t, 900, 0.45, 'sine', 0.18, { to: 180 }),
  talk: (t) => [300, 380, 270, 350, 310].forEach((q, i) => tone(t + i * 0.06, q, 0.05, 'square', 0.08)),
  panic: (t) => { tone(t, 120, 0.7, 'sawtooth', 0.2, { to: 50 }); tone(t, 127, 0.7, 'sawtooth', 0.2, { to: 53 }); },
  boss: (t) => { tone(t, 98, 0.35, 'sawtooth', 0.24); tone(t + 0.22, 78, 0.5, 'sawtooth', 0.24); },
  ding: (t) => { tone(t, 1319, 0.8, 'sine', 0.24); tone(t + 0.2, 1047, 1.1, 'sine', 0.24); },
  win: (t) => [60, 67, 72, 76, 79, 84].forEach((n, i) => { tone(t + i * 0.09, f(n), 0.7, 'triangle', 0.12); tone(t + i * 0.09, f(n), 0.7, 'sine', 0.1, { det: 8 }); }),
  lose: (t) => { [67, 63, 60, 55].forEach((n, i) => tone(t + i * 0.18, f(n), 0.4, 'triangle', 0.2)); },
  bluescreen: (t) => { tone(t, 440, 0.35, 'square', 0.12); tone(t, 443, 0.35, 'square', 0.12); },
  modem: (t) => { // connecting to freedom…
    [697, 770, 852, 941, 697, 852].forEach((q, i) => { tone(t + i * 0.09, q, 0.07, 'sine', 0.07); tone(t + i * 0.09, 1209 + (i % 3) * 130, 0.07, 'sine', 0.07); });
    tone(t + 0.75, 2100, 0.4, 'sine', 0.06); tone(t + 1.15, 1300, 0.2, 'sawtooth', 0.04, { to: 2300 });
    for (let i = 0; i < 9; i++) tone(t + 1.35 + i * 0.05, 1000 + (i * 733) % 1500, 0.05, 'square', 0.035);
    hiss(t + 1.8, 0.7, 0.05, 1700, master, 'bandpass');
  },
};

// Am9 – Fmaj7 – Dm9 – E7#9-ish. Root, chord.
const CH = [[45, [60, 64, 67, 71]], [41, [60, 64, 65, 69]], [38, [60, 64, 65, 69]], [40, [59, 62, 67, 68]]];
const KICK = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], KICK2 = [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
const SUB = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], STAB = [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0];
const LEAD = [76, 0, 79, 0, 0, 83, 0, 81, 0, 0, 79, 0, 76, 0, 74, 0];

function seq(t, i) {
  const bar = Math.floor(i / 16), k = i % 16, [root, ch] = CH[bar % 4], hot = Sfx.heat, m = filt;
  const phrase = Math.floor(bar / 8) % 2;
  if (Sfx.mode === 'game') {
    if ((bar % 2 || hot > 0.5 ? KICK2 : KICK)[k]) tone(t, 150, 0.2, 'sine', 0.75, { to: 42, out: m });
    if (Sfx.party) { if (k % 4 === 0) tone(t, 160, 0.2, 'sine', 0.8, { to: 45, out: m }); if (k % 4 === 2) hiss(t, 0.16, 0.2, 6000, m); const n = ch[(k >> 1) % 4] + 12; if (k % 2 === 0) tone(t, f(n), 0.12, 'sawtooth', 0.06, { out: delay }); }
    if (k === 4 || k === 12) { hiss(t, 0.14, 0.4, 1500, m); tone(t, 210, 0.09, 'triangle', 0.3, { to: 130, out: m }); }
    if ((k === 7 || k === 9 || k === 15) && (hot > 0.35 || bar % 4 === 3)) hiss(t, 0.06, 0.14, 2200, m);
    hiss(t, k % 4 === 2 ? 0.1 : 0.03, k % 2 ? 0.05 + hot * 0.07 : 0.12, 7500, m);
  } else if (k % 8 === 4) hiss(t, 0.05, 0.08, 6000, m);
  if (SUB[k]) tone(t, f(root - 0 + (k === 12 ? 12 : 0)), 0.22, 'triangle', 0.42, { out: m });
  if (STAB[k]) ch.forEach((n) => { tone(t, f(n), 0.15, 'sawtooth', 0.035, { out: m, det: 6 }); tone(t, f(n), 0.18, 'square', 0.02, { out: delay, det: -6 }); });
  if (k === 0) ch.forEach((n) => tone(t, f(n), 1.7, 'sine', 0.05, { out: m, att: 0.3 }));
  if (LEAD[k] && (phrase || Sfx.mode !== 'game')) tone(t, f(LEAD[k] - (bar % 4 === 1 ? 2 : 0)), 0.13, 'square', 0.03, { out: delay });
}
function tick() {
  if (!ctx || ctx.state !== 'running') return;
  if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
  const bpm = Sfx.mode === 'game' ? 136 + Sfx.heat * 12 : 104;
  filt.frequency.setTargetAtTime(Sfx.muffled ? 420 : Sfx.mode === 'game' ? 5200 + Sfx.heat * 6000 : 2600, ctx.currentTime, 0.12);
  while (nextT < ctx.currentTime + 0.14) { const st = 60 / bpm / 4; seq(nextT + (step % 2 ? st * 0.16 : 0), step++); nextT += st; }
}

export const Sfx = {
  heat: 0, party: false, mode: 'menu', muffled: false,
  unlock() { if (!ctx) init(); if (ctx?.state === 'suspended') ctx.resume(); this.sync(); },
  play(n, a) { if (ctx?.state === 'running' && Save.data.sound) try { S[n]?.(ctx.currentTime + 0.005, a); } catch { /* never crash on audio */ } },
  sync() { const on = !!ctx && Save.data.music; if (on && !timer) timer = setInterval(tick, 40); if (!on && timer) { clearInterval(timer); timer = null; } },
};
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => Sfx.unlock());
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
