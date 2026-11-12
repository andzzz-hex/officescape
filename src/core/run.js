// Per-run state (lives in the Phaser registry under 'run') and helpers
// shared by several scenes.
import { C } from '../config/constants.js';
import { RNG } from './rng.js';
import { BASE_MODS, MODIFIERS } from '../config/text.js';

export function newRun() {
  return {
    seed: (Math.random() * 2 ** 31) >>> 0,
    day: 1,
    score: 0,
    perks: [],
    maxSanity: C.MAX_SANITY,
    sanity: C.MAX_SANITY,
    files: [],
    totalOvertime: 0,
    stats: { notes: 0, files: 0, hits: 0, dodges: 0, emails: 0, interrupts: 0, coffee: 0 },
  };
}

// The day's "agenda": day 1 is plain, later days roll one modifier.
export function dayMods(run) {
  const mods = { ...BASE_MODS };
  if (run.day === 1) return { mods, mod: null };
  const mod = new RNG(run.seed + run.day * 101).pick(MODIFIERS);
  for (const k of Object.keys(BASE_MODS)) if (mod[k] !== undefined) mods[k] = mod[k];
  return { mods, mod };
}

const pad = (n) => String(n).padStart(2, '0');

export function fmtClock(totalSec) {
  const t = Math.floor(totalSec);
  return `${pad(Math.floor(t / 3600) % 24)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

export function fmtDuration(totalSec) {
  const t = Math.floor(totalSec);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min ${s} sec`;
  return `${s} sec`;
}

export const fmtScore = (n) => Math.round(n).toLocaleString('en-US');
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
