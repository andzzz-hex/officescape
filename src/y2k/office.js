// Stereotypical-office kit: drop ceilings, fluorescent panels, fabric
// cubicles, beige PCs, blinds, motivational posters. Used by every theme with
// style 'office'; the 'future' theme uses the kit in props.js instead.
import * as THREE from 'three';
import { K, css } from './config.js';
import { drawText } from './glyphs.js';
import { rnd } from '../core/rng.js';

const PI = Math.PI, H = K.HALF, L = K.MODULE, TOP = 4.9;
const BEIGE = 0xddd3b8, BEIGE2 = 0xc4b999, STEEL = 0xa9b0b5, INK = 0x2a2d33, PAPER = 0xfbfaf4;
let F = null;
export const setOffice = (f) => { F = f; };
const side = (fn) => { for (const s of [-1, 1]) fn(s); };
// a textured panel lying flat on the left (-1) or right (1) wall
const onWall = (t, Geo, key, s, y, z, w, h, e = 0.35, off = 0.03) => t.push({ g: new Geo().plane(w, h, s * (H - off), y, z, 0xffffff, { ry: -s * PI / 2, e }).build(), key });

export const POSTERS = [['TEAMWORK', 'Because blame is\nbetter shared.'], ['SYNERGY', 'Nobody knows.\nNod anyway.'], ['HANG IN THERE', "It's only\nMonday."],
  ['EXCELLENCE', 'Good enough\nfor the audit.'], ['INNOVATION', 'We turned it off\nand on again.'], ['SAFETY', '0 days since last\nreply-all.']];
export const DEPTS = ['ACCOUNTING', 'PAYROLL', 'HR', 'LEGAL', 'SALES', 'FACILITIES'];

export function buildOffice(Geo) {
  // ── Small furniture ──────────────────────────────────────────────────
  const pc = (b, t, x, y, z, ry = 0, s = 1) => { // beige CRT on a desktop case
    const c = Math.cos(ry), n = Math.sin(ry), at = (dx, dz) => [x + (dx * c + dz * n) * s, z + (-dx * n + dz * c) * s];
    const bx = (w, h, d, dx, yy, dz, col, o = {}) => { const p = at(dx, dz); b.box(w * s, h * s, d * s, p[0], y + yy * s, p[1], col, { ry, ...o }); };
    bx(0.56, 0.14, 0.5, 0, 0.07, -0.05, BEIGE, { r: 0.02 }); bx(0.2, 0.03, 0.02, 0.13, 0.09, 0.21, INK); bx(0.03, 0.03, 0.02, -0.2, 0.09, 0.21, 0x57e06a, { e: 1 });
    bx(0.24, 0.05, 0.24, 0, 0.165, -0.05, BEIGE2); bx(0.54, 0.46, 0.12, 0, 0.42, 0.12, BEIGE, { r: 0.03 }); bx(0.42, 0.36, 0.34, 0, 0.41, -0.1, BEIGE2, { r: 0.05 });
    bx(0.52, 0.04, 0.18, 0, 0.02, 0.4, BEIGE, { r: 0.01 }); bx(0.46, 0.02, 0.12, 0, 0.045, 0.4, 0xefe9d6);
    const p = at(0, 0.186); t.push({ g: new Geo().plane(0.42 * s, 0.33 * s, p[0], y + 0.43 * s, p[1], 0xffffff, { ry, e: 1 }).build(), key: `f:screen${rnd.int(0, 3)}` });
  };
  const chair = (b, x, z, ry = 0, col = INK) => {
    const c = Math.cos(ry), n = Math.sin(ry);
    b.box(0.56, 0.1, 0.54, x, 0.52, z, col, { ry, r: 0.04 }); b.box(0.52, 0.6, 0.09, x + 0.27 * n, 0.95, z + 0.27 * c, col, { ry, r: 0.04 }); b.cyl(0.035, 0.035, 0.4, x, 0.3, z, STEEL, { seg: 6 });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; b.box(0.3, 0.05, 0.06, x + Math.cos(a) * 0.15, 0.09, z + Math.sin(a) * 0.15, INK, { ry: -a }); }
  };
  const sitter = (b, x, z, dir, i) => { // colleague at a desk, seen from the aisle
    b.box(0.42, 0.56, 0.26, x, 0.9, z, [0x7fb0e0, 0x8a4b6e, 0xe9e4d4, 0x4c7a5a][i % 4], { r: 0.1, ry: dir }); b.box(0.29, 0.32, 0.28, x, 1.38, z, [0xeab98e, 0x9a6540, 0xf6d3b3][i % 3], { r: 0.1 }); b.box(0.32, 0.17, 0.31, x, 1.52, z, [0x5b3a1e, 0x1e1a1a, 0xa9a9a9][(i + 1) % 3], { r: 0.07 });
  };
  const plant = (b, x, z, s = 1) => {
    b.cyl(0.24 * s, 0.17 * s, 0.4 * s, x, 0.2 * s, z, 0xa8603c, { seg: 10 }); b.cyl(0.215 * s, 0.215 * s, 0.02, x, 0.4 * s, z, 0x4a3526, { seg: 10 }); b.cyl(0.03 * s, 0.04 * s, 0.6 * s, x, 0.65 * s, z, 0x6b4a2e, { seg: 5 });
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = (0.16 + (i % 3) * 0.09) * s; b.box(0.13 * s, 0.03 * s, 0.42 * s, x + Math.cos(a) * r, (0.72 + i * 0.055) * s, z + Math.sin(a) * r, i % 2 ? 0x3c7d42 : 0x57984f, { ry: -a + PI / 2, rx: 0.5, r: 0.012 }); }
  };
  const cooler = (b, g, x, z) => { b.box(0.44, 1.02, 0.42, x, 0.51, z, 0xeeece2, { r: 0.03 }); b.box(0.3, 0.2, 0.03, x, 0.78, z + 0.21, INK); b.box(0.05, 0.07, 0.05, x - 0.08, 0.84, z + 0.24, 0x3a7fd0); b.box(0.05, 0.07, 0.05, x + 0.08, 0.84, z + 0.24, 0xd03a3a); g.cyl(0.19, 0.17, 0.5, x, 1.3, z, 0x6fb7ea, { seg: 12 }); };
  const cabinet = (b, x, z, ry, n = 4, w = 0.62) => {
    const h = n * 0.36, c = Math.cos(ry), q = Math.sin(ry); b.box(w, h, 0.62, x, h / 2, z, F.metal, { ry, r: 0.02, g: 0.12 });
    for (let i = 0; i < n; i++) { b.box(w - 0.06, 0.31, 0.03, x + 0.31 * q, 0.18 + i * 0.36, z + 0.31 * c, F.metal2, { ry, g: 0.12 }); b.box(0.2, 0.04, 0.05, x + 0.33 * q, 0.24 + i * 0.36, z + 0.33 * c, STEEL, { ry, g: 0.7 }); b.box(0.16, 0.07, 0.035, x + 0.32 * q, 0.13 + i * 0.36, z + 0.32 * c, PAPER, { ry }); }
  };
  const papers = (b, x, y, z, n = 4) => { for (let i = 0; i < n; i++) b.box(0.3, 0.025, 0.4, x, y + 0.015 + i * 0.026, z, i % 3 === 2 ? 0xf3e2a0 : PAPER, { ry: Math.sin(i * 5) * 0.25 }); };
  const mug = (b, x, y, z) => b.cyl(0.055, 0.05, 0.13, x, y + 0.065, z, F.pop, { seg: 8 });
  const partition = (b, w, h, x, z, ry = 0) => { b.box(w, h - 0.12, 0.09, x, h / 2 + 0.04, z, F.part, { ry }); b.box(w + 0.02, 0.07, 0.12, x, h, z, F.metal2, { ry, r: 0.02 }); b.box(w + 0.02, 0.1, 0.11, x, 0.05, z, F.metal, { ry }); };

  // ── The room itself ──────────────────────────────────────────────────
  function shell(b, g, t, { wall = F.wall, windows = false, low = F.low } = {}) {
    t.push({ g: new Geo().plane(H * 2 + 0.2, L, 0, TOP, -L / 2, 0xffffff, { rx: PI / 2, e: 0.55 }).build(), key: 'f:ceil' });
    for (const x of [-2.6, 2.6]) for (const z of [-2, -6]) { t.push({ g: new Geo().plane(1.3, 2.6, x, TOP - 0.02, z, 0xffffff, { rx: PI / 2, e: 1 }).build(), key: 'troffer' }); }
    b.box(0.7, 0.04, 0.7, 0, TOP - 0.01, -4, 0xd9dad6); for (let i = 0; i < 4; i++) b.box(0.56, 0.03, 0.05, 0, TOP - 0.04, -4.2 + i * 0.13, 0x9ea19e); // air vent
    side((s) => {
      b.box(0.16, 0.2, L, s * (H + 0.05), 0.1, -L / 2, F.skirt); // skirting
      b.box(0.14, 0.95, L, s * (H + 0.08), 0.62, -L / 2, low); b.box(0.2, 0.08, L, s * (H + 0.07), 1.12, -L / 2, F.skirt); // wainscot, chair rail
      b.box(0.14, TOP - 1.15, L, s * (H + 0.08), (TOP + 1.15) / 2, -L / 2, wall);
      if (windows) for (const z of [-2.1, -5.9]) { onWall(t, Geo, 'blinds', s, 2.75, z, 3.0, 2.3, 0.85); for (const q of [-1.56, 0, 1.56]) b.box(0.08, 2.4, 0.09, s * (H - 0.03), 2.75, z + q, F.trim); for (const y of [1.55, 3.95]) b.box(0.12, 0.1, 3.2, s * (H - 0.03), y, z, F.trim); b.box(0.3, 0.06, 3.3, s * (H - 0.1), 1.52, z, F.trim); }
    });
  }
  const poster = (b, t, s, z, i = rnd.int(0, POSTERS.length - 1)) => { b.box(0.05, 1.5, 1.16, s * (H - 0.01), 2.55, z, 0x1f1f22); onWall(t, Geo, `f:poster${i}`, s, 2.55, z, 1.04, 1.38, 0.35, 0.05); };
  const door = (b, t, s, z, i = 0) => {
    b.box(0.1, 2.75, 1.6, s * (H - 0.01), 1.37, z, F.trim); b.box(0.12, 2.6, 1.34, s * (H - 0.03), 1.3, z, F.wood); onWall(t, Geo, `f:door${i}`, s, 1.95, z, 0.78, 0.95, 0.6, 0.1);
    b.sph(0.06, s * (H - 0.15), 1.12, z - 0.5, 0xd8b860, { g: 0.9, seg: 7, seg2: 5 }); b.box(0.02, 0.26, 0.6, s * (H - 0.1), 0.22, z, 0xc2a44e, { g: 0.6 });
  };
  const clock = (b, s, z) => { b.cyl(0.36, 0.36, 0.08, s * (H - 0.03), 3.3, z, INK, { rz: PI / 2, seg: 18 }); b.cyl(0.31, 0.31, 0.1, s * (H - 0.03), 3.3, z, 0xffffff, { rz: PI / 2, seg: 18 }); b.box(0.02, 0.05, 0.2, s * (H - 0.1), 3.31, z + 0.08, INK); b.box(0.02, 0.26, 0.035, s * (H - 0.1), 3.42, z, INK); };
  const whiteboard = (b, t, s, z) => { b.box(0.06, 1.5, 2.7, s * (H - 0.01), 2.4, z, STEEL, { g: 0.5 }); onWall(t, Geo, 'f:board', s, 2.4, z, 2.55, 1.36, 0.5, 0.06); b.box(0.14, 0.05, 2, s * (H - 0.08), 1.66, z, STEEL); };
  const cork = (b, s, z) => { b.box(0.06, 1.3, 1.9, s * (H - 0.01), 2.45, z, F.wood); b.box(0.07, 1.16, 1.76, s * (H - 0.02), 2.45, z, 0xc99a62); for (let i = 0; i < 9; i++) { b.box(0.02, 0.3, 0.24, s * (H - 0.07), 2.12 + (i % 3) * 0.33, z - 0.55 + Math.floor(i / 3) * 0.52, [PAPER, 0xffe45c, 0xf7b7c8, 0xbfe3f2, PAPER][i % 5], { rx: Math.sin(i * 3) * 0.16 }); } };
  const deskBay = (b, g, t, s, z, i) => { // workstation against the wall
    b.box(0.95, 0.07, 2.7, s * 4.7, 0.78, z, F.desk, { r: 0.02 }); b.box(0.85, 0.7, 0.5, s * 4.72, 0.38, z - 1.05, F.metal); b.box(0.85, 0.75, 0.06, s * 4.72, 0.38, z + 1.3, F.desk);
    pc(b, t, s * 4.75, 0.82, z - 0.1, -s * PI / 2, 1.1); papers(b, s * 4.65, 0.82, z + 0.8, 4); mug(b, s * 4.45, 0.82, z - 0.75); if (i % 2) b.box(0.24, 0.1, 0.24, s * 4.7, 0.87, z - 1.05, INK, { r: 0.02 });
  };

  const MODULES = {
    start(b, g, t) { shell(b, g, t, { windows: true }); side((s) => { deskBay(b, g, t, s, -4, 1); chair(b, s * 3.95, -3.9, s * PI / 2 + PI, F.fabric); }); },
    hallway(b, g, t, v) {
      shell(b, g, t);
      side((s) => { const k = (v + (s > 0 ? 1 : 0)) % 3; door(b, t, s, -2.2, (v * 2 + (s > 0 ? 1 : 0)) % 6); if (k === 0) poster(b, t, s, -5.5); if (k === 1) { cork(b, s, -5.6); cabinet(b, s * 4.8, -7.3, -s * PI / 2, 3); } if (k === 2) { poster(b, t, s, -6.2); cooler(b, g, s * 4.75, -4.5); } });
      plant(b, (v % 2 ? 1 : -1) * 4.7, -0.7, 1.35); clock(b, v % 2 ? -1 : 1, -4.1);
    },
    cubicles(b, g, t, v) {
      shell(b, g, t);
      side((s) => { for (const [j, z] of [-2, -6].entries()) { partition(b, 1.75, 1.55, s * 4.4, z + 1.9); partition(b, 0.9, 1.55, s * 3.58, z + 1.45, PI / 2); deskBay(b, g, t, s, z, v + j);
        if ((v + j + (s > 0 ? 1 : 0)) % 2) sitter(b, s * 4.05, z - 0.1, PI / 2, v + j); chair(b, s * 3.98, z - 0.1, -s * PI / 2, F.fabric);
        for (let i = 0; i < 3; i++) b.box(0.02, 0.22, 0.22, s * (H - 0.02), 1.55 + (i % 2) * 0.3, z + 0.1 + i * 0.35, [0xffe45c, 0xf7b7c8, 0xc8f08a][i], { rx: i * 0.12 }); } });
      if (v === 0) poster(b, t, -1, -4, 2); if (v === 1) clock(b, 1, -4);
    },
    openplan(b, g, t, v) {
      shell(b, g, t, { windows: true });
      side((s) => { for (const [j, z] of [-2, -6].entries()) { deskBay(b, g, t, s, z, j); if ((v + j) % 2 === 0) sitter(b, s * 4.05, z - 0.1, PI / 2, v + j + 1); chair(b, s * 3.98, z - 0.1, -s * PI / 2, F.fabric); } });
      plant(b, (v % 2 ? 1 : -1) * 4.7, -4, 1.2);
    },
    kitchen(b, g, t, v) {
      shell(b, g, t, { wall: F.wall });
      const s = v % 2 ? 1 : -1, k = -s;
      b.box(0.95, 0.95, 5.2, s * 4.72, 0.48, -4.6, F.wood); for (let i = 0; i < 5; i++) { b.box(0.03, 0.75, 0.92, s * 4.23, 0.5, -2.5 - i * 1.03, F.wood2); b.box(0.05, 0.05, 0.2, s * 4.2, 0.78, -2.5 - i * 1.03, STEEL, { g: 0.7 }); }
      b.box(1.05, 0.07, 5.3, s * 4.7, 0.98, -4.6, 0xd9d3c5, { r: 0.02, g: 0.2 }); b.box(0.6, 0.9, 5.2, s * 4.9, 2.75, -4.6, F.wood2); for (let i = 0; i < 5; i++) b.box(0.03, 0.8, 0.94, s * 4.58, 2.75, -2.5 - i * 1.03, F.wood);
      b.box(0.85, 2.15, 0.95, s * 4.7, 1.08, -1.3, 0xeeeae0, { r: 0.05, g: 0.15 }); b.box(0.03, 0.03, 0.9, s * 4.27, 1.4, -1.3, INK); b.box(0.06, 0.4, 0.05, s * 4.24, 1.65, -0.95, STEEL, { g: 0.8 }); for (let i = 0; i < 4; i++) b.box(0.02, 0.2, 0.17, s * 4.26, 1.15 - (i % 2) * 0.28, -1.5 + Math.floor(i / 2) * 0.32, [0xffe45c, PAPER, 0xf7b7c8, 0xbfe3f2][i], { rx: i * 0.2 });
      b.box(0.5, 0.42, 0.72, s * 4.75, 1.23, -3.2, 0xeeeae0, { r: 0.03 }); b.box(0.03, 0.28, 0.44, s * 4.49, 1.23, -3.28, INK); // microwave (fish)
      b.box(0.34, 0.5, 0.34, s * 4.72, 1.27, -4.5, INK, { r: 0.03 }); b.cyl(0.11, 0.13, 0.2, s * 4.5, 1.13, -4.5, 0x5a3018, { seg: 8, g: 0.4 }); for (let i = 0; i < 4; i++) b.cyl(0.05, 0.045, 0.12, s * 4.5, 1.08, -5.1 - i * 0.18, [F.pop, F.main, PAPER, F.deep][i], { seg: 7 }); b.box(0.5, 0.1, 0.65, s * 4.7, 1.0, -6.6, STEEL, { g: 0.8 });
      cork(b, k, -2.2); cooler(b, g, k * 4.75, -4); clock(b, k, -4.6); b.cyl(0.6, 0.6, 0.06, k * 4.4, 0.78, -6.2, 0xe6e0d2, { seg: 14 }); b.cyl(0.05, 0.05, 0.76, k * 4.4, 0.38, -6.2, STEEL, { seg: 6 }); chair(b, k * 4.4, -5.35, PI, F.fabric); chair(b, k * 4.4, -7.05, 0, F.fabric); b.box(0.42, 0.1, 0.42, k * 4.4, 0.86, -6.2, 0xe79ab8); // donut box
    },
    copy(b, g, t, v) {
      shell(b, g, t); const s = v % 2 ? 1 : -1;
      b.box(0.55, 2.4, 6.6, s * 4.92, 1.2, -4, F.metal); for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++) if ((i * 7 + r * 3 + v) % 9) b.box(0.42, 0.42, 0.13 + (i % 3) * 0.05, s * 4.84, 0.42 + r * 0.56, -1.05 - i * 0.31, [0x2f4f86, 0x9b2f2f, INK, 0x2f6b45, PAPER][(i * 3 + r) % 5]);
      const k = -s; for (const z of [-1.6, -4.4]) { b.box(0.95, 1.0, 1.3, k * 4.7, 0.5, z, BEIGE, { r: 0.04 }); b.box(0.9, 0.18, 1.25, k * 4.7, 1.1, z, BEIGE2, { r: 0.03 }); b.box(0.03, 0.03, 0.9, k * 4.22, 1.02, z, 0xc9ffd8, { e: 1 }); for (let i = 0; i < 3; i++) b.box(0.03, 0.2, 1.05, k * 4.22, 0.22 + i * 0.25, z, BEIGE2); }
      for (let i = 0; i < 5; i++) b.box(0.6, 0.36, 0.5, k * 4.75, 0.18 + (i % 3) * 0.37, -6.1 - Math.floor(i / 3) * 0.6, i % 2 ? 0xd2a066 : PAPER, { ry: Math.sin(i * 4) * 0.08 }); poster(b, t, k, -3, 5); cork(b, k, -6.3);
    },
    meeting(b, g, t, v) {
      shell(b, g, t);
      side((s) => { // glass-walled conference rooms
        g.box(0.05, 2.5, 6.9, s * 3.75, 1.35, -4, 0xbfdbe4); b.box(0.09, 0.1, 7.2, s * 3.75, 2.65, -4, F.trim); b.box(0.09, 0.12, 7.2, s * 3.75, 0.06, -4, F.trim); for (const z of [-0.45, -4, -7.55]) b.box(0.09, 2.65, 0.09, s * 3.75, 1.32, z, F.trim);
        b.box(0.75, 0.08, 5, s * 4.72, 0.78, -4, F.wood, { r: 0.03, g: 0.25 }); for (let i = 0; i < 3; i++) { sitter(b, s * 4.18, -2.3 - i * 1.7, PI / 2, i + v); papers(b, s * 4.7, 0.82, -2.3 - i * 1.7, 2); }
      });
      whiteboard(b, t, v % 2 ? 1 : -1, -4); poster(b, t, v % 2 ? -1 : 1, -4, 1);
    },
    server(b, g, t) {
      shell(b, g, t, { wall: 0x8b939a, low: 0x6b737a });
      side((s) => { b.box(0.8, 2.7, 7, s * 4.75, 1.35, -4, 0x23272d); for (let j = 0; j < 5; j++) { b.box(0.03, 2.5, 1.25, s * 4.34, 1.35, -1.2 - j * 1.4, 0x343a42); for (let i = 0; i < 9; i++) { b.box(0.03, 0.17, 1.1, s * 4.32, 0.32 + i * 0.26, -1.2 - j * 1.4, i % 3 ? 0x4a525b : BEIGE2); b.box(0.03, 0.05, 0.05, s * 4.3, 0.32 + i * 0.26, -0.8 - j * 1.4, (i * 5 + j) % 4 ? 0x57e06a : 0xffa52c, { e: 1 }); b.box(0.03, 0.05, 0.05, s * 4.3, 0.32 + i * 0.26, -0.9 - j * 1.4, 0x57e06a, { e: 1 }); } } for (let i = 0; i < 4; i++) b.cyl(0.035, 0.035, 7.4, s * (4.4 + i * 0.1), 2.85 + (i % 2) * 0.08, -4, [0x3a7fd0, 0xe0b030, 0xd04a3a, 0x7a7f85][i], { rx: PI / 2, seg: 5 }); });
    },
    exec(b, g, t, v) {
      shell(b, g, t, { wall: 0x7a4a2c, low: 0x5e3620 });
      side((s) => { for (let i = 0; i < 5; i++) b.box(0.06, 2.9, 0.09, s * (H - 0.01), 2.75, -0.8 - i * 1.6, 0x5e3620); if ((v + (s > 0 ? 1 : 0)) % 2) { // bookcase or portrait over a credenza
        b.box(0.5, 2.7, 3.2, s * 4.92, 1.35, -4, 0x4e2c19); for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) b.box(0.32, 0.4 + (i % 3) * 0.04, 0.16, s * 4.8, 0.5 + r * 0.62, -2.65 - i * 0.225, [0x7d2230, 0x24476b, 0x2f5a3c, 0xb08a3c][(i * 5 + r) % 4]);
      } else { b.box(0.07, 1.5, 1.3, s * (H - 0.05), 2.65, -4, 0xc9a24a, { g: 0.7 }); onWall(t, Geo, 'portrait', s, 2.65, -4, 1.06, 1.26, 0.4, 0.1); b.box(0.6, 0.8, 2.6, s * 4.85, 0.4, -4, 0x5e3620, { r: 0.03, g: 0.3 }); b.cyl(0.05, 0.13, 0.36, s * 4.8, 0.98, -4.9, 0xc9a24a, { g: 0.8 }); b.cyl(0.14, 0.3, 0.32, s * 4.8, 1.3, -4.9, 0x2f6b45, { e: 0.35, seg: 10 }); } });
      plant(b, (v % 2 ? 1 : -1) * 4.7, -7.2, 1.4);
    },
    elevator(b, g, t) { shell(b, g, t, { windows: true }); side((s) => { b.box(0.85, 0.42, 2.3, s * 4.65, 0.3, -4, F.fabric, { r: 0.1 }); b.box(0.24, 0.8, 2.3, s * 5.0, 0.6, -4, F.fabric, { r: 0.1 }); plant(b, s * 4.7, -1.8, 1.4); plant(b, s * 4.7, -6.4, 1.4); }); },
  };

  // ── Lane obstacles that differ from the futurist set ─────────────────
  const DEFS = {
    cubicle(b, g, t) {
      partition(b, 2.0, 1.5, 0, 0.42); for (const x of [-0.98, 0.98]) partition(b, 1.5, 1.5, x, -0.33, PI / 2);
      b.box(1.85, 0.07, 0.75, 0, 0.8, -0.05, F.desk); b.box(0.5, 0.46, 0.42, -0.4, 1.18, 0.0, BEIGE2, { r: 0.05 }); b.box(0.58, 0.5, 0.1, -0.4, 1.2, -0.24, BEIGE);
      for (let i = 0; i < 4; i++) b.box(0.24, 0.24 + (i % 2) * 0.1, 0.02, -0.66 + i * 0.44, 0.85 + (i % 2) * 0.2, 0.48, [0xffe45c, PAPER, 0xf7b7c8, PAPER][i], { rz: (i - 1.5) * 0.1 }); b.box(0.44, 0.12, 0.03, 0.55, 1.36, 0.49, F.metal2);
    },
    desk(b, g, t) { b.box(2.0, 0.08, 0.95, 0, 0.8, 0, F.desk, { r: 0.02 }); b.box(1.9, 0.62, 0.05, 0, 0.45, 0.36, F.desk); for (const x of [-0.74, 0.74]) b.box(0.46, 0.76, 0.85, x, 0.38, 0, F.metal, { r: 0.02 }); pc(b, t, -0.35, 0.84, -0.05, 0.2, 1.2); papers(b, 0.55, 0.84, 0, 9); mug(b, 0.2, 0.84, 0.25); b.box(0.3, 0.09, 0.26, 0.85, 0.88, 0.2, INK, { r: 0.02 }); },
    vending(b) { b.box(1.75, 2.4, 0.95, 0, 1.2, 0, F.main, { r: 0.04, g: 0.15 }); b.box(1.1, 1.7, 0.04, -0.22, 1.42, 0.47, 0xfff7dd, { e: 0.7 }); for (let i = 0; i < 20; i++) { b.box(0.17, 0.25, 0.08, -0.63 + (i % 4) * 0.27, 0.78 + Math.floor(i / 4) * 0.33, 0.51, [0xd83a3a, 0xe8b02a, 0x3a7fd0, 0x4a9a4a, 0xe07a2a][(i * 7) % 5]); } b.box(0.24, 0.6, 0.04, 0.63, 1.5, 0.47, INK); b.box(0.16, 0.07, 0.03, 0.63, 1.7, 0.5, 0x57e06a, { e: 1 }); b.box(1.1, 0.24, 0.04, -0.22, 0.3, 0.47, INK); },
    copier(b, g, t) { b.box(1.75, 0.98, 1.0, 0, 0.49, 0, BEIGE, { r: 0.04 }); b.box(1.7, 0.2, 0.95, 0, 1.1, 0, BEIGE2, { r: 0.03 }); b.box(1.2, 0.1, 0.85, -0.15, 1.25, -0.03, BEIGE, { r: 0.02, rx: -0.1 }); b.box(1.15, 0.03, 0.06, -0.15, 1.2, 0.46, 0xc9ffd8, { e: 1 }); for (let i = 0; i < 3; i++) { b.box(1.4, 0.2, 0.04, 0, 0.2 + i * 0.26, 0.5, BEIGE2); b.box(0.4, 0.04, 0.05, 0, 0.24 + i * 0.26, 0.52, INK); } b.box(0.42, 0.05, 0.3, 0.6, 1.24, 0.28, INK, { rx: 0.3 }); b.box(0.12, 0.03, 0.08, 0.7, 1.28, 0.3, 0x57e06a, { e: 1, rx: 0.3 }); papers(b, 0.98, 0.72, 0, 8); },
    table(b, g, t) { b.box(2.0, 0.09, 1.1, 0, 0.8, 0, F.wood, { r: 0.04, g: 0.2 }); for (const x of [-0.8, 0.8]) b.box(0.1, 0.78, 0.8, x, 0.39, 0, F.wood2); papers(b, -0.55, 0.85, 0.1, 3); mug(b, 0.1, 0.85, 0.3); b.box(0.36, 0.08, 0.3, 0.45, 0.89, 0, INK, { r: 0.03 }); chair(b, 0.4, 0.75, 0, F.fabric); chair(b, -0.5, 0.75, 0.3, F.fabric); },
    pillar(b) { b.box(1.3, 5, 0.9, 0, 2.5, 0, F.wall); b.box(1.42, 0.25, 1.02, 0, 0.12, 0, F.skirt); b.box(0.5, 0.7, 0.03, 0, 1.7, 0.46, PAPER); b.box(0.36, 0.1, 0.035, 0, 1.92, 0.465, 0xd03a3a); for (let i = 0; i < 3; i++) b.box(0.36, 0.03, 0.035, 0, 1.72 - i * 0.12, 0.465, INK); },
    lavalamp(b, g) { cabinet(b, -0.42, 0, 0, 4, 0.78); cabinet(b, 0.42, 0, 0, 4, 0.78); b.box(0.6, 0.35, 0.45, 0.4, 1.62, 0, 0xd2a066); papers(b, -0.4, 1.45, 0, 6); },
    dialogBlock(b, g, t) { b.box(2.05, 1.4, 0.08, 0, 1.45, 0, STEEL, { g: 0.4 }); t.push({ g: new Geo().plane(1.93, 1.28, 0, 1.45, 0.05, 0xffffff, { e: 0.5 }).build(), key: 'f:board' }); for (const x of [-0.9, 0.9]) { b.cyl(0.035, 0.035, 2.1, x, 1.06, 0, STEEL, { seg: 6 }); b.box(0.07, 0.07, 0.8, x, 0.08, 0, INK); } b.box(1.6, 0.05, 0.14, 0, 0.74, 0.08, STEEL); },
    plant(b) { plant(b, 0, 0, 1.75); },
    boxes(b) { for (const [x, z, y, r] of [[-0.48, 0, 0.27, 0], [0.46, 0.04, 0.27, 0.12]]) { b.box(0.8, 0.44, 0.56, x, y - 0.04, z, PAPER, { ry: r }); b.box(0.85, 0.14, 0.6, x, y + 0.22, z, 0xe9e2cf, { ry: r }); b.box(0.22, 0.07, 0.58, x, y + 0.02, z, INK, { ry: r }); } }, // archive boxes
    beanbag(b) { b.cyl(0.36, 0.28, 0.72, -0.35, 0.33, 0, 0x3a7fd0, { rz: PI / 2, seg: 10 }); for (let i = 0; i < 9; i++) b.sph(0.13, 0.15 + (i % 3) * 0.28, 0.12 + (i > 5 ? 0.16 : 0), -0.2 + Math.floor(i / 3) * 0.2, PAPER, { seg: 5, seg2: 4 }); }, // tipped recycling bin
    drawer(b) { cabinet(b, -0.46, 0, 0, 2, 0.88); cabinet(b, 0.46, 0, 0, 2, 0.88); },
    chair(b) { chair(b, 0, 0, 0, F.fabric); },
    ductHigh(b, g, t) { b.box(2.05, 0.22, 0.8, 0, 1.4, 0, 0xe8e9e6, { rz: 0.05 }); b.box(1.9, 0.04, 0.6, 0, 1.28, 0, 0xfffde8, { e: 1, rz: 0.05 }); for (let i = 0; i < 8; i++) b.box(0.256, 0.24, 0.04, -0.9 + i * 0.257, 1.355 + i * 0.0128, 0.42, i % 2 ? INK : 0xffc21f, { rz: 0.05 }); for (const x of [-0.85, 0.85]) b.cyl(0.02, 0.02, 3.4, x, 3.15, 0, INK, { seg: 5 }); b.box(1.0, 0.05, 1.0, 0.35, 1.85, 0, 0xe4e2d8, { rz: 0.5 }); b.cyl(0.025, 0.025, 1.3, -0.3, 2.0, 0.1, 0xe0b030, { rz: 0.35, seg: 5 }); }, // fallen light fitting
    dialogHigh(b, g, t, v) { b.box(2.05, 0.95, 0.1, 0, 1.72, 0, F.deep, { r: 0.02 }); t.push({ g: new Geo().plane(1.95, 0.6, 0, 1.72, 0.06, 0xffffff, { e: 0.6 }).build(), key: `f:sign:${DEPTS[(v * 2 + rnd.int(0, 1)) % DEPTS.length]}` }); for (const x of [-0.85, 0.85]) b.cyl(0.02, 0.02, 2.8, x, 3.55, 0, STEEL, { seg: 5 }); }, // hanging department sign
  };
  // Wall with a wide opening between rooms, sign on the header
  const portal = (name) => (b, g, t) => { side((s) => { b.box(0.95, TOP, 0.3, s * 4.8, TOP / 2, 0, F.wall); b.box(0.12, 4.15, 0.4, s * 4.3, 2.07, 0, F.trim); }); b.box(H * 2, 0.8, 0.3, 0, TOP - 0.38, 0, F.wall); b.box(8.7, 0.1, 0.4, 0, 4.12, 0, F.trim); t.push({ g: new Geo().plane(3.0, 0.56, 0, TOP - 0.38, 0.17, 0xffffff, { e: 0.6 }).build(), key: `f:sign:${name}` }); };
  return { MODULES, DEFS, portal };
}

// ── Painted textures ───────────────────────────────────────────────────
export const officePaint = (key) => {
  if (key === 'f:ceil') return [256, 192, (g, w, h) => { g.fillStyle = css(F.ceil); g.fillRect(0, 0, w, h); for (let i = 0; i < 1300; i++) { g.fillStyle = i % 3 ? 'rgba(90,85,75,.22)' : 'rgba(255,255,255,.5)'; g.fillRect((i * 97.3) % w, (i * 53.7) % h, 1, 1); } g.fillStyle = 'rgba(95,95,90,.6)'; for (let x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 3, h); for (let y = 0; y <= h; y += 32) g.fillRect(0, y - 2, w, 3); }];
  if (key === 'troffer') return [32, 64, (g, w, h) => { g.fillStyle = '#c9ccc8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fdfff4'; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = 'rgba(170,185,180,.6)'; for (let y = 6; y < h; y += 6) g.fillRect(2, y, w - 4, 1); g.fillRect(w / 2 - 1, 2, 2, h - 4); }];
  if (key === 'blinds') return [128, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb2dc'); gr.addColorStop(0.65, '#dcebf2'); gr.addColorStop(1, '#efe3cd'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 13) { const t = 24 + Math.abs(Math.sin(x * 2.3)) * 34; g.fillStyle = x % 2 ? '#98a7b1' : '#adb8bd'; g.fillRect(x, h - t, 12, t); g.fillStyle = '#e8eef0'; for (let y = h - t + 4; y < h; y += 7) { g.fillRect(x + 2, y, 3, 3); g.fillRect(x + 7, y, 3, 3); } } for (let y = 0; y < h; y += 6) { g.fillStyle = '#f3efe2'; g.fillRect(0, y, w, y < h * 0.4 ? 5 : 2); g.fillStyle = 'rgba(70,60,45,.25)'; g.fillRect(0, y + (y < h * 0.4 ? 5 : 2), w, 1); } g.fillStyle = '#cfc8b4'; g.fillRect(24, 0, 1, h); g.fillRect(w - 24, 0, 1, h); }];
  if (key === 'portrait') return [64, 76, (g, w, h) => { g.fillStyle = '#3c4a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#23304a'; g.beginPath(); g.ellipse(32, 78, 27, 30, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(27, 48, 10, 14); g.fillStyle = '#d81e3a'; g.fillRect(30, 50, 4, 22); g.fillStyle = '#f0a98a'; g.beginPath(); g.ellipse(32, 32, 13, 17, 0, 0, 7); g.fill(); g.fillStyle = '#22242c'; g.fillRect(19, 27, 26, 7); g.fillStyle = '#8a3a3a'; g.fillRect(27, 41, 10, 2); }];
  if (key === 'f:board') return [192, 104, (g, w, h) => { g.fillStyle = '#fbfcfa'; g.fillRect(0, 0, w, h); g.lineWidth = 3; g.strokeStyle = '#2a5fc0'; g.strokeRect(12, 12, 78, 60); g.strokeStyle = '#d02f2f'; g.beginPath(); g.moveTo(16, 22); g.lineTo(38, 34); g.lineTo(56, 30); g.lineTo(84, 66); g.stroke(); g.fillStyle = '#1d2a3a'; g.font = 'bold 15px "Comic Sans MS", Verdana, sans-serif'; ['Q4 GOALS', '1. growth??', '2. fix printer', '3. pizza'].forEach((s, i) => g.fillText(s, 102, 28 + i * 20)); g.fillText('morale', 26, 92); }];
  if (key.startsWith('f:poster')) { const [T, S] = POSTERS[+key[8]], i = +key[8]; return [128, 170, (g, w, h) => { g.fillStyle = '#141416'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 8, 0, 96); const c = [['#ff9d4a', '#5a2a6a'], ['#5ab0e8', '#0d3a6a'], ['#8ac8f0', '#3c7a3c'], ['#ffd060', '#b0402a'], ['#46d0c0', '#103a5a'], ['#ffe080', '#c06a20']][i]; gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(9, 9, w - 18, 88); g.fillStyle = '#ffffffcc'; g.beginPath(); g.moveTo(9, 97); g.lineTo(44, 40); g.lineTo(62, 64); g.lineTo(84, 32); g.lineTo(w - 9, 97); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.moveTo(9, 97); g.lineTo(42, 56); g.lineTo(62, 78); g.lineTo(86, 48); g.lineTo(w - 9, 97); g.fill(); drawText(g, T, w / 2, 113, w - 20, 14, '#fff'); g.fillStyle = '#d8d8d8'; g.font = '12px Georgia, serif'; g.textAlign = 'center'; S.split('\n').forEach((s, k) => g.fillText(s, w / 2, 139 + k * 15)); }]; }
  if (key.startsWith('f:door')) return [64, 78, (g, w, h) => { g.fillStyle = '#d5e2e2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(8, 0); g.lineTo(30, 0); g.lineTo(6, h); g.lineTo(0, h); g.lineTo(0, 24); g.fill(); drawText(g, DEPTS[+key[6]], w / 2, 34, w - 10, 11, '#2a2d33', { weight: 1.3 }); g.fillStyle = '#55606a'; g.fillRect(16, 48, 32, 2); g.fillRect(20, 54, 24, 2); }];
  return null;
};
