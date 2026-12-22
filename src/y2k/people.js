// Low-poly office workers. Same customisation options as the 2D game,
// rebuilt as jointed models: pose() drives run, jump, slide, idle and fall.
import * as THREE from 'three';
import { SKINS, HAIR_STYLES, HAIR_COLORS, OUTFITS, ACCESSORIES } from '../config/themes.js';
import { Geo, mesh } from './geo.js';
import { material } from './gfx.js';

const SHOE = [0xf4f6f8, 0xff7a1a, 0x18a7c9, 0x9adf2a];

export function randomSpec(r) {
  return {
    hair: r.int(0, HAIR_STYLES.length - 1), hairColor: r.int(0, HAIR_COLORS.length - 1), skin: r.int(0, SKINS.length - 1),
    outfit: r.int(0, OUTFITS.length - 1), accessory: r.chance(0.5) ? r.int(1, ACCESSORIES.length - 1) : 0,
  };
}
export const BOSS_SPEC = { boss: true, hair: 4, hairColor: 1, skin: 0, outfit: 2, accessory: 3 };

function parts(spec, fl) {
  const skin = spec.boss ? 0xf0a98a : SKINS[spec.skin].c, hair = HAIR_COLORS[spec.hairColor].c, of = OUTFITS[spec.outfit];
  const style = HAIR_STYLES[spec.hair].id, acc = ACCESSORIES[spec.accessory].id;
  const shoe = spec.boss ? 0x16161a : spec.player ? fl.pop : SHOE[(spec.hair + spec.outfit) % SHOE.length];
  const wide = spec.boss ? 1.25 : 1;
  const out = {};

  const t = new Geo(); // torso, origin at hips
  t.box(0.46 * wide, 0.56, 0.27 * wide, 0, 0.32, 0, of.shirt, { r: 0.1, g: 0.12 });
  t.box(0.4 * wide, 0.16, 0.25 * wide, 0, 0.03, 0, of.pants, { r: 0.06 });
  t.box(0.42 * wide, 0.045, 0.27 * wide, 0, 0.1, 0, 0x2a2a30, { g: 0.3 });
  t.box(0.09, 0.05, 0.02, 0, 0.1, -0.14 * wide, 0xd8dee4, { g: 1 });
  t.cyl(0.075, 0.085, 0.12, 0, 0.62, 0, skin);
  if (of.tie !== undefined) t.box(0.08, 0.36, 0.02, 0, 0.37, -0.137 * wide, spec.boss ? 0xd81e3a : of.tie, { g: 0.3 });
  if (of.collar || of.tie !== undefined) t.box(0.24, 0.07, 0.22, 0, 0.59, 0, 0xffffff, { r: 0.03 });
  if (of.pattern === 'stripe') { t.box(0.475, 0.07, 0.285, 0, 0.26, 0, 0xe8f0f4, { g: 0.8, e: 0.2 }); t.box(0.475, 0.07, 0.285, 0, 0.42, 0, 0xe8f0f4, { g: 0.8, e: 0.2 }); }
  if (of.pattern === 'dots') for (let i = 0; i < 9; i++) for (const z of [-0.137, 0.137]) t.box(0.055, 0.055, 0.01, -0.15 + (i % 3) * 0.15, 0.17 + Math.floor(i / 3) * 0.15, z, of.x, { rz: 0.78 });
  if (OUTFITS[spec.outfit].name === 'Hoodie') t.sph(0.17, 0, 0.58, 0.12, of.shirt, { s: [1, 0.7, 0.7] });
  if (spec.player) { // see-through-era backpack, because we stare at it all game
    t.box(0.38, 0.44, 0.18, 0, 0.36, 0.22, fl.main, { r: 0.09, g: 0.5 });
    t.box(0.28, 0.17, 0.08, 0, 0.27, 0.32, fl.soft, { r: 0.04, g: 0.5 });
    t.cyl(0.075, 0.075, 0.02, 0, 0.46, 0.317, 0xe8eef2, { rx: Math.PI / 2, g: 1, seg: 14 });
    t.cyl(0.024, 0.024, 0.024, 0, 0.46, 0.318, fl.pop, { rx: Math.PI / 2 });
    for (const x of [-0.14, 0.14]) t.box(0.06, 0.44, 0.3, x, 0.4, 0.0, fl.deep, { r: 0.03 });
  } else if (!spec.boss) { // ID badge on a lanyard
    t.box(0.09, 0.12, 0.015, 0.1, 0.32, -0.145, 0xffffff, { g: 0.4 });
    t.box(0.09, 0.03, 0.017, 0.1, 0.36, -0.145, fl.main, {});
  }
  out.torso = t.build();

  const h = new Geo(); // head, origin at neck
  h.box(0.32, 0.34, 0.31, 0, 0.19, 0, skin, { r: 0.12 });
  for (const x of [-0.16, 0.16]) h.sph(0.045, x, 0.18, 0.01, skin, { seg: 6, seg2: 5 });
  h.box(0.05, 0.05, 0.05, 0, 0.16, -0.165, skin, { r: 0.02 });
  for (const x of [-0.075, 0.075]) {
    h.box(0.062, 0.075, 0.02, x, 0.215, -0.153, 0xffffff);
    h.box(0.036, 0.05, 0.022, x, 0.21, -0.156, 0x1a1a22);
    h.box(0.075, 0.02, 0.022, x, 0.275, -0.153, style === 'bald' ? 0x5b3a1e : hair, { rz: spec.boss ? -Math.sign(x) * -0.45 : 0 });
  }
  h.box(0.1, 0.022, 0.02, 0, 0.09, -0.155, 0x8a3a3a);
  const H = (w, hh, d, x, y, z, r = 0.07) => h.box(w, hh, d, x, y, z, hair, { r, g: 0.22 });
  if (style !== 'bald') { H(0.36, 0.15, 0.35, 0, 0.34, 0.01); H(0.35, 0.24, 0.12, 0, 0.24, 0.13); }
  if (style === 'short') for (let i = 0; i < 5; i++) h.cyl(0, 0.05, 0.13, -0.13 + i * 0.065, 0.43, -0.09 + (i % 2) * 0.1, i % 2 ? 0xffe9a0 : hair, { rx: -0.35, seg: 5 }); // frosted tips
  if (style === 'long') { H(0.37, 0.42, 0.13, 0, 0.1, 0.14); H(0.06, 0.34, 0.2, -0.17, 0.16, 0.05, 0.03); H(0.06, 0.34, 0.2, 0.17, 0.16, 0.05, 0.03); }
  if (style === 'bun') { h.sph(0.1, -0.11, 0.45, 0.03, hair, { g: 0.2 }); h.sph(0.1, 0.11, 0.45, 0.03, hair, { g: 0.2 }); }
  if (style === 'curly') for (let i = 0; i < 9; i++) h.sph(0.1, Math.sin(i * 2.4) * 0.15, 0.32 + (i % 3) * 0.05, 0.05 + Math.cos(i * 2.4) * 0.12, hair, { seg: 7, seg2: 5 });
  if (spec.boss) H(0.34, 0.1, 0.12, 0, 0.17, 0.12);
  if (acc === 'glasses') for (const x of [-0.08, 0.08]) h.tor(0.055, 0.012, x, 0.21, -0.17, 0x22242c, { seg: 4, seg2: 10 });
  if (acc === 'shades') h.box(0.34, 0.085, 0.1, 0, 0.215, -0.125, spec.boss ? 0x30343c : fl.pop, { r: 0.04, g: 0.95 }); // wraparounds
  if (acc === 'headphones' || spec.player) {
    h.tor(0.19, 0.018, 0, 0.21, 0.02, 0xd8dee4, { arc: Math.PI, g: 0.9, seg: 5, seg2: 12 });
    for (const x of [-0.185, 0.185]) h.cyl(0.07, 0.07, 0.055, x, 0.19, 0.02, fl.pop, { rz: Math.PI / 2, g: 0.4, seg: 10 });
  }
  out.head = h.build();

  const limb = (r0, r1, len, col, tip) => { const g = new Geo(); g.cap(Math.max(r0, r1), len - r0, 0, -len / 2, 0, col, { seg: 8, s: [1, 1, 1] }); if (tip) tip(g); return g.build(); };
  const ls = 0.42;
  out.armU = limb(0.07 * wide, 0.06, 0.3, of.shirt);
  out.armL = limb(0.055 * wide, 0.05, 0.27, of.name === 'Hoodie' || spec.boss || of.collar ? of.shirt : skin, (g) => g.sph(0.065, 0, -0.3, 0, skin, { seg: 7, seg2: 6 }));
  out.legU = limb(0.09 * wide, 0.08, ls, of.pants);
  out.legL = limb(0.088 * wide, 0.08, ls, of.pants, (g) => {
    g.cyl(0.095 * wide, 0.12 * wide, 0.2, 0, -0.3, 0, of.pants, { seg: 8 }); // flares
    g.box(0.16, 0.12, 0.31, 0, -0.42, -0.05, shoe, { r: 0.05, g: 0.35 });
    g.box(0.18, 0.06, 0.34, 0, -0.475, -0.05, 0xffffff, { r: 0.025, g: 0.2 });
  });
  return out;
}

const HIP = 0.92;
export class Person extends THREE.Group {
  constructor(spec, fl, geoCache = {}) {
    super();
    const key = JSON.stringify(spec) + fl.id;
    const p = geoCache[key] || (geoCache[key] = parts(spec, fl));
    this.mat = material({ own: true });
    const m = (g, parent, x, y, z) => { const o = mesh(g, this.mat); o.position.set(x, y, z); parent.add(o); return o; };
    this.hips = new THREE.Group(); this.add(this.hips);
    this.torso = m(p.torso, this.hips, 0, 0, 0);
    this.head = m(p.head, this.torso, 0, 0.64, 0);
    const w = spec.boss ? 0.36 : 0.29;
    this.aU = [m(p.armU, this.torso, -w, 0.52, 0), m(p.armU, this.torso, w, 0.52, 0)];
    this.aL = this.aU.map((a) => m(p.armL, a, 0, -0.29, 0));
    this.lU = [m(p.legU, this.hips, -0.12, 0, 0), m(p.legU, this.hips, 0.12, 0, 0)];
    this.lL = this.lU.map((a) => m(p.legL, a, 0, -0.41, 0));
    if (spec.boss) this.scale.setScalar(1.35);
    this.pose('idle', 0);
  }

  // -z is forward. blend smooths changes between poses.
  pose(kind, t, blend = 1) {
    const P = { hy: HIP, tx: 0, tz: 0, hx: 0, hr: 0, a: [0, 0], az: [0.12, -0.12], e: [0.2, 0.2], l: [0, 0], k: [0, 0] };
    if (kind === 'run' || kind === 'walk') {
      const A = kind === 'run' ? 1 : 0.5, s = Math.sin(t), c = Math.cos(t);
      P.hy = HIP - 0.04 + Math.abs(c) * 0.09 * A; P.tx = -0.2 * A; P.tz = s * 0.05; P.hx = 0.12 * A;
      P.l = [s * 1.0 * A, -s * 1.0 * A]; P.k = [-(0.35 + Math.max(0, -c) * 1.35) * A, -(0.35 + Math.max(0, c) * 1.35) * A];
      P.a = [-s * 1.1 * A, s * 1.1 * A]; P.e = [1.5 * A, 1.5 * A];
    } else if (kind === 'jump') {
      P.tx = -0.25; P.l = [1.25, -0.5]; P.k = [-1.5, -0.9]; P.a = [2.5, 2.2]; P.az = [0.5, -0.5]; P.e = [0.4, 0.4];
    } else if (kind === 'slide') {
      P.hy = 0.3; P.tx = 0.95; P.hx = -0.75; P.l = [1.55, 1.2]; P.k = [-0.1, -0.5]; P.a = [-0.9, 1.4]; P.az = [0.6, -0.4];
    } else if (kind === 'sit') {
      P.hy = 0.66; P.l = [1.5, 1.5]; P.k = [-1.45, -1.45]; P.a = [0.7, 2.5 + Math.sin(t * 2.4) * 0.3]; P.az = [0.2, -0.3]; P.e = [0.5, 0.3]; P.tx = -0.05;
    } else if (kind === 'spin') { P.a = [1.6, 1.6]; P.az = [1.5, -1.5]; P.l = [0.4, -0.3]; P.k = [-0.3, -0.2]; P.tx = 0.2;
    } else if (kind === 'wave') {
      P.a = [0.05, 2.7]; P.az = [0.12, -0.3 + Math.sin(t * 2.2) * 0.35]; P.e = [0.2, 0.4]; P.hr = Math.sin(t) * 0.1; P.hy = HIP + Math.sin(t * 2) * 0.012;
    } else if (kind === 'reach') { P.a = [1.5 + Math.sin(t) * 0.15, 1.5 - Math.sin(t) * 0.15]; P.tx = -0.15; P.l = [Math.sin(t) * 0.7, -Math.sin(t) * 0.7]; P.k = [-0.4, -0.4];
    } else if (kind === 'fall') { P.hy = 0.22; P.tx = -1.45; P.hx = 0.5; P.l = [-1.45, -1.3]; P.k = [-0.1, -0.4]; P.a = [2.6, 2.9]; P.az = [0.5, -0.4];
    } else { P.tx = Math.sin(t) * 0.02; P.hy = HIP + Math.sin(t) * 0.008; P.e = [0.3, 0.3]; }
    const L = (o, k, v) => { o[k] += (v - o[k]) * blend; };
    L(this.hips.position, 'y', P.hy); L(this.torso.rotation, 'x', P.tx); L(this.torso.rotation, 'z', P.tz);
    L(this.head.rotation, 'x', P.hx); L(this.head.rotation, 'z', P.hr);
    for (let i = 0; i < 2; i++) {
      L(this.aU[i].rotation, 'x', P.a[i]); L(this.aU[i].rotation, 'z', -P.az[i]); L(this.aL[i].rotation, 'x', P.e[i]);
      L(this.lU[i].rotation, 'x', P.l[i]); L(this.lL[i].rotation, 'x', P.k[i]);
    }
  }
}
