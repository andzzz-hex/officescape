// Persistent settings + records (localStorage, with an in-memory fallback).
const KEY = 'office-escape-v2';

const DEFAULTS = {
  worker: { hair: 0, hairColor: 0, skin: 1, outfit: 0, accessory: 1 },
  theme: 0,
  dress: 0,
  name: null,
  title: null,
  company: null,
  sound: true,
  music: true,
  best: { score: 0, day: 0 },
  runs: 0,
};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      ...DEFAULTS,
      ...raw,
      worker: { ...DEFAULTS.worker, ...(raw.worker || {}) },
      best: { ...DEFAULTS.best, ...(raw.best || {}) },
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
}

export const Save = {
  data: load(),
  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* private mode */ }
  },
};
