// Zero-asset audio: every sound effect and the elevator muzak are
// synthesised with WebAudio. Unlocks on the first user gesture.
import { Save } from './save.js';

let ctx = null;
let master = null;
let musicTimer = null;
let step = 0;

function tone(freq, dur, type = 'square', vol = 0.15, slideTo = 0, delay = 0) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.15, delay = 0) {
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(g).connect(master);
  src.start(t0);
}

const SOUNDS = {
  click:   () => tone(520, 0.05, 'square', 0.08),
  note:    (i = 0) => tone(660 * 2 ** (Math.min(i, 14) / 12), 0.09, 'square', 0.09),
  coffee:  () => { tone(330, 0.1, 'triangle', 0.18); tone(495, 0.1, 'triangle', 0.18, 0, 0.08); tone(660, 0.14, 'triangle', 0.18, 0, 0.16); },
  donut:   () => tone(520, 0.2, 'sine', 0.2, 880),
  power:   () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.1, 0, i * 0.06)),
  stapler: () => [523, 523, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'square', 0.11, 0, i * 0.09)),
  file:    () => { tone(880, 0.06, 'square', 0.08); tone(1175, 0.1, 'square', 0.08, 0, 0.06); },
  hit:     () => { tone(190, 0.22, 'sawtooth', 0.2, 55); noise(0.15, 0.18); },
  dash:    () => { tone(300, 0.14, 'triangle', 0.14, 950); noise(0.08, 0.06); },
  dodge:   () => tone(880, 0.12, 'triangle', 0.14, 1500),
  alert:   () => { tone(990, 0.06, 'square', 0.07); tone(990, 0.06, 'square', 0.07, 0, 0.09); },
  email:   () => { tone(1245, 0.08, 'sine', 0.16); tone(932, 0.16, 'sine', 0.16, 0, 0.08); },
  paper:   () => noise(0.09, 0.12),
  slip:    () => tone(760, 0.3, 'sine', 0.16, 190),
  talk:    () => [300, 360, 280, 340].forEach((f, i) => tone(f, 0.05, 'square', 0.07, 0, i * 0.06)),
  panic:   () => { tone(120, 0.5, 'sawtooth', 0.2, 60); tone(127, 0.5, 'sawtooth', 0.18, 64); },
  boss:    () => { tone(98, 0.3, 'sawtooth', 0.2); tone(92, 0.4, 'sawtooth', 0.2, 0, 0.25); },
  win:     () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.11, 0, i * 0.1)),
  ding:    () => { tone(1319, 0.5, 'sine', 0.2); tone(1047, 0.7, 'sine', 0.2, 0, 0.18); },
  lose:    () => [392, 349, 311, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.16, 0, i * 0.16)),
  perk:    () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, 0, i * 0.07)),
};

// A lazy bossa-ish vamp: Cmaj7 – A7 – Dm7 – G7
const CHORDS = [
  [130.8, [261.6, 329.6, 392.0, 493.9]],
  [110.0, [277.2, 329.6, 392.0, 440.0]],
  [146.8, [293.7, 349.2, 440.0, 523.3]],
  [98.0,  [246.9, 293.7, 349.2, 392.0]],
];
const BASS = [1, 0, 0, 1, 0, 0, 1, 0];
const COMP = [0, 0, 1, 0, 1, 0, 0, 1];

function tick() {
  if (!ctx || ctx.state !== 'running') return;
  const [root, notes] = CHORDS[Math.floor(step / 8) % CHORDS.length];
  const i = step % 8;
  if (BASS[i]) tone(root, 0.3, 'triangle', 0.1);
  if (COMP[i]) notes.forEach((f) => tone(f, 0.16, 'sine', 0.025));
  if (i % 2 === 0) tone(notes[(step / 2) % 4 | 0] * 2, 0.12, 'sine', 0.03);
  step++;
}

export const Sfx = {
  tempo: 1,

  // Call from a user gesture (any click/tap/key)
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    this.syncMusic();
  },

  play(name, arg) {
    if (!ctx || !Save.data.sound || ctx.state !== 'running') return;
    try { SOUNDS[name]?.(arg); } catch { /* audio is never worth a crash */ }
  },

  setTempo(t) {
    if (t === this.tempo) return;
    this.tempo = t;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    this.syncMusic();
  },

  syncMusic() {
    const want = !!ctx && Save.data.music;
    if (want && !musicTimer) musicTimer = setInterval(tick, 210 / this.tempo);
    if (!want && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  },
};

if (typeof window !== 'undefined') {
  const unlock = () => Sfx.unlock();
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}
