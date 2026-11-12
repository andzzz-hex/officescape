// Small seeded PRNG (mulberry32) so every day of a run is reproducible
// from the run seed, plus a few convenience helpers.
export class RNG {
  constructor(seed = (Math.random() * 2 ** 32) >>> 0) {
    this.s = (seed >>> 0) || 0x9e3779b9;
  }

  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(a, b) { return a + this.next() * (b - a); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  sample(arr, n) { return this.shuffle(arr).slice(0, n); }
}

// Unseeded generator for pure flavour (bubble text, particles…)
export const rnd = new RNG();

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
