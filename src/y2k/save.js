// Separate save slot from the 2D game so records never mix.
const KEY = 'office-escape-2000-v1';
const DEFAULTS = {
  worker: { hair: 0, hairColor: 5, skin: 1, outfit: 3, accessory: 3 },
  flavour: 0, name: null, title: null, company: null,
  sound: true, music: true, gfx: 0, best: { score: 0, day: 0 }, runs: 0, overtime: 0, // lifetime unpaid seconds
};
function load() {
  let raw = {};
  try { raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* corrupt or blocked */ }
  return { ...DEFAULTS, ...raw, worker: { ...DEFAULTS.worker, ...raw.worker }, best: { ...DEFAULTS.best, ...raw.best } };
}
export const Save = {
  data: load(),
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* private mode */ } },
  // Call whenever a run stops for any reason. Returns true on a new record.
  record(run) {
    const b = this.data.best, rec = run.score > b.score;
    if (rec) b.score = Math.round(run.score);
    b.day = Math.max(b.day, run.day);
    this.write();
    return rec;
  },
};
