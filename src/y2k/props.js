// Every object in the building, generated from primitives and canvas paint.
// make(name) → { solid, glass, tex:[{ g, map, o }] } cached per colour flavour.
import * as THREE from 'three';
import { Geo, mesh } from './geo.js';
import { material, forget } from './gfx.js';
import { drawText } from './glyphs.js';
import { css, K, DIALOGS, BANNERS, VALUES } from './config.js';
import { rnd } from '../core/rng.js';
import { buildOffice, setOffice, officePaint } from './office.js';

const PI = Math.PI;
const OFFICE = buildOffice(Geo);
let bugged = false;
let F = null, cache = {}, texCache = {}, mats = null;

function canvasTex(key, w, h, draw) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  return (texCache[key] = t);
}
const texMat = (key, map, o = {}) => mats.tex[key] || (mats.tex[key] = material({ map, ...o }));

export const popups = () => F.style === 'future' || bugged; // error windows only where the bug has bitten
export function setFlavour(f, bug = false) {
  if (F === f && bugged === bug) return;
  bugged = bug; setOffice(f);
  for (const p of Object.values(cache)) { p.solid?.dispose(); p.glass?.dispose(); p.tex?.forEach((t) => t.g.dispose()); }
  F = f; cache = {};
  mats = mats || { solid: material(), tex: {} };
  mats.glass = mats.glass || material({ glass: true });
  for (const [k, t] of Object.entries(texCache)) if (k.startsWith('f:')) { t.dispose(); delete texCache[k]; }
  for (const [k, m] of Object.entries(mats.tex)) if (k.startsWith('f:')) { forget(m); delete mats.tex[k]; }
}

// ── Painted surfaces ───────────────────────────────────────────────────
const win98 = (g, w, h, title, body, ok = true) => {
  g.fillStyle = '#c6c8cc'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
  g.fillStyle = '#55585f'; g.fillRect(0, h - 3, w, 3); g.fillRect(w - 3, 0, 3, h);
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0a2a8a'); gr.addColorStop(1, '#4aa3e8');
  g.fillStyle = gr; g.fillRect(6, 6, w - 12, 26);
  g.fillStyle = '#fff'; g.font = 'bold 18px Tahoma, Verdana, sans-serif'; g.textBaseline = 'middle'; g.fillText(title, 13, 20);
  g.fillStyle = '#c6c8cc'; g.fillRect(w - 30, 9, 20, 20); g.fillStyle = '#111'; g.font = 'bold 18px Tahoma'; g.fillText('×', w - 26, 19);
  g.fillStyle = '#e0202c'; g.beginPath(); g.arc(36, 74, 21, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(28, 66); g.lineTo(44, 82); g.moveTo(44, 66); g.lineTo(28, 82); g.stroke();
  g.fillStyle = '#111'; g.font = 'bold 20px Tahoma, Verdana, sans-serif';
  body.split('\n').forEach((l, i) => g.fillText(l, 68, 63 + i * 25));
  if (ok) { g.fillStyle = '#fff'; g.fillRect(w / 2 - 42, h - 38, 84, 26); g.fillStyle = '#55585f'; g.fillRect(w / 2 - 40, h - 36, 84, 26); g.fillStyle = '#d2d4d8'; g.fillRect(w / 2 - 40, h - 36, 81, 23); g.fillStyle = '#111'; g.fillText('OK', w / 2 - 14, h - 24); }
};
const sky = () => canvasTex('sky', 256, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#2f8fe0'); gr.addColorStop(0.7, '#a6dcf7'); gr.addColorStop(1, '#ffe9c4');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const cx = [40, 130, 215][i % 3]; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx + Math.sin(i * 7) * 32, 58 + (i % 3) * 12 + Math.cos(i * 5) * 8, 20, 9, 0, 0, 7); g.fill(); }
  for (let x = 0; x < w; x += 14) { const hh = 10 + Math.abs(Math.sin(x * 3.1)) * 30; g.fillStyle = '#7fa9c4'; g.fillRect(x, h - hh, 12, hh); g.fillStyle = '#d9f1ff'; for (let y = h - hh + 4; y < h; y += 6) g.fillRect(x + 3, y, 2, 2), g.fillRect(x + 7, y, 2, 2); }
});
const screen = (i) => canvasTex(`f:screen${i}`, 64, 48, (g, w, h) => {
  g.fillStyle = ['#0a6b86', '#101c2c', '#f2f4f6', '#06210c'][i]; g.fillRect(0, 0, w, h);
  if (i === 0) { g.fillStyle = '#c6c8cc'; g.fillRect(0, h - 6, w, 6); g.fillRect(14, 8, 34, 24); g.fillStyle = '#123c9c'; g.fillRect(14, 8, 34, 5); g.fillStyle = '#fff'; g.fillRect(16, 15, 30, 15); }
  if (i === 1) { for (let k = 0; k < 14; k++) { g.fillStyle = ['#ff7a1a', '#9adf2a', '#19c5e0'][k % 3]; const v = 6 + Math.abs(Math.sin(k * 1.9)) * 30; g.fillRect(4 + k * 4, h - 5 - v, 3, v); } }
  if (i === 2) { g.fillStyle = css(F.main); g.fillRect(0, 0, w, 7); g.fillStyle = '#8a97a2'; for (let k = 0; k < 6; k++) g.fillRect(5, 12 + k * 6, 24 + (k * 17) % 28, 2); }
  if (i === 3) { g.fillStyle = '#57ff7a'; g.font = '8px monospace'; for (let k = 0; k < 6; k++) g.fillText(['LOGIN OK', 'ERR 404', 'C:\\>_', 'RUN ESC', 'BUG?', 'RETRY'][k], 3, 9 + k * 7.5); }
});
const SPIRAL = ['#ff3fa4', '#7a35e0', '#12b5c9', '#ff7a1a', '#3fae3a', '#e0243c'];
const spiralTex = () => canvasTex('spiral', 96, 96, (g) => {
  g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 47, 0, 7); g.fill(); g.strokeStyle = '#1b1030'; g.lineWidth = 7.5;
  for (const o of [0, Math.PI]) { g.beginPath(); for (let a = 0; a < 15; a += 0.15) { const q = a * 3.1; g.lineTo(48 + Math.cos(a + o) * q, 48 + Math.sin(a + o) * q); } g.stroke(); }
});
const valueTex = (i) => canvasTex(`val${i}`, 96, 208, (g, w, h) => {
  const c = SPIRAL[i], gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, c); gr.addColorStop(1, '#1b1030');
  g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(5, 90, w - 10, 3);
  g.fillStyle = '#fff'; g.font = 'bold 9px Verdana, sans-serif'; g.textAlign = 'center'; g.fillText('OUR VALUES', w / 2, 106);
  g.save(); g.translate(w / 2, 158); g.rotate(-Math.PI / 2); drawText(g, VALUES[i], 0, 0, 88, 34, '#fff', { weight: 1.5 }); g.restore();
});
const signTex = (txt, bg, fg, key) => canvasTex(`f:sign${key || txt}${bg}`, 256, 64, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, 0, w, h * 0.42);
  drawText(g, txt, w / 2, h / 2, w - 34, 32, fg);
});

// ── Reusable bits ──────────────────────────────────────────────────────
function gumdrop(b, gl, x, y, z, ry, tex, s = 1) { // the all-in-one computer
  const c = Math.cos(ry), sn = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * sn, z - dx * sn + dz * c];
  let p = at(0, 0.02); b.box(0.56 * s, 0.46 * s, 0.1 * s, p[0], y + 0.31 * s, p[1], F.white, { ry, r: 0.06, g: 0.3 });
  p = at(0, -0.24 * s); b.sph(0.27 * s, p[0], y + 0.3 * s, p[1], F.main, { s: [1, 0.85, 1.05], g: 0.65, seg: 10, seg2: 7 });
  p = at(0, -0.05 * s); b.box(0.34 * s, 0.09 * s, 0.4 * s, p[0], y + 0.045 * s, p[1], F.soft, { ry, r: 0.04, g: 0.4 });
  p = at(0, 0.074 * s); tex.push({ g: new Geo().plane(0.44 * s, 0.33 * s, p[0], y + 0.33 * s, p[1], 0xffffff, { ry, e: 1 }).build(), key: `f:screen${rnd.int(0, 3)}` });
}
const plantBits = (b, x, z, s = 1) => {
  b.cyl(0.26 * s, 0.18 * s, 0.42 * s, x, 0.21 * s, z, F.white, { g: 0.5 }); b.tor(0.25 * s, 0.03 * s, x, 0.42 * s, z, F.main, { rx: PI / 2, g: 0.5, seg: 5, seg2: 14 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, l = (0.75 + (i % 3) * 0.24) * s; b.cyl(0, 0.1 * s, l, x + Math.cos(a) * 0.17 * s, 0.42 * s + l * 0.45, z + Math.sin(a) * 0.17 * s, i % 2 ? 0x3da35a : 0x65c66f, { rx: Math.sin(a) * 0.42, rz: -Math.cos(a) * 0.42, seg: 4, g: 0.15 }); }
};
const lava = (b, gl, x, z, s = 1) => {
  b.cyl(0.1 * s, 0.26 * s, 0.4 * s, x, 0.2 * s, z, F.grey, { g: 0.95 }); b.cyl(0.1 * s, 0.16 * s, 0.24 * s, x, 1.42 * s, z, F.grey, { g: 0.95 });
  gl.cyl(0.15 * s, 0.24 * s, 0.94 * s, x, 0.85 * s, z, F.soft, { g: 0.6 });
  [[0.6, 0.15], [0.86, 0.1], [1.12, 0.12]].forEach(([y, r], i) => b.sph(r * s, x + (i - 1) * 0.04 * s, y * s, z, F.pop, { e: 0.8, s: [1, 1.25, 1], seg: 8, seg2: 6 }));
};

// b: solid, g: glass, t: textured planes
const DEFS = {
  // ─ blocks: change lane ─
  cubicle(b, g, t) {
    b.box(2.0, 1.3, 0.12, 0, 0.65, 0.4, F.soft, { r: 0.05, g: 0.15 }); b.box(2.05, 0.09, 0.17, 0, 1.33, 0.4, F.main, { r: 0.04, g: 0.5 });
    for (const x of [-0.98, 0.98]) { b.box(0.1, 1.3, 1.5, x, 0.65, -0.35, F.soft, { r: 0.04, g: 0.15 }); b.cyl(0.06, 0.06, 1.42, x, 0.71, 0.4, F.grey, { g: 0.95, seg: 8 }); }
    b.box(1.85, 0.07, 0.75, 0, 0.78, -0.1, F.white, { r: 0.03, g: 0.3 });
    b.sph(0.27, -0.35, 1.13, 0.02, F.main, { s: [1, 0.85, 1], g: 0.65, seg: 10, seg2: 7 }); // back of the computer pokes over
    for (let i = 0; i < 3; i++) b.box(0.24, 0.24, 0.02, -0.5 + i * 0.5, 0.7 + (i % 2) * 0.18, 0.47, [0xffe45c, 0xffa8c8, 0xaef07a][i], { rz: (i - 1) * 0.12 });
    b.cyl(0.07, 0.06, 0.16, 0.5, 0.9, 0.15, F.pop, { g: 0.4 });
  },
  desk(b, g, t) {
    b.box(2.0, 0.1, 0.95, 0, 0.8, 0, F.white, { r: 0.045, g: 0.4 }); g.box(1.9, 0.6, 0.06, 0, 0.46, 0.35, F.main, { r: 0.03, g: 0.6 });
    for (const x of [-0.85, 0.85]) { b.cyl(0.05, 0.05, 0.78, x, 0.4, 0, F.grey, { g: 1, seg: 8 }); b.cyl(0.2, 0.24, 0.05, x, 0.03, 0, F.grey, { g: 1 }); }
    gumdrop(b, g, -0.38, 0.85, 0, 0.25, t, 1.15); b.box(0.3, 0.4, 0.3, 0.55, 1.05, 0, 0xf6f2e6, {}); b.box(0.31, 0.04, 0.31, 0.55, 1.12, 0, F.pop);
  },
  rack(b, g, t) {
    b.box(1.9, 2.5, 0.95, 0, 1.25, 0, F.dark, { r: 0.08, g: 0.35 });
    for (let i = 0; i < 7; i++) { b.box(1.6, 0.24, 0.05, 0, 0.35 + i * 0.31, 0.47, i % 3 === 1 ? 0x3b4a58 : 0x55636f, { g: 0.6 }); for (let k = 0; k < 5; k++) b.box(0.06, 0.06, 0.03, -0.65 + k * 0.14, 0.35 + i * 0.31, 0.505, [0x6dff8a, 0x6dff8a, 0xffb020, 0x44d6ff][(i * 3 + k * 5) % 4], { e: 1 }); b.box(0.5, 0.05, 0.03, 0.45, 0.35 + i * 0.31, 0.505, 0x1a222a); }
    g.box(1.8, 2.36, 0.04, 0, 1.25, 0.55, F.main, { r: 0.02, g: 0.5 });
  },
  vending(b, g, t) {
    b.box(1.75, 2.35, 0.95, 0, 1.18, 0, F.pop, { r: 0.16, g: 0.45 }); b.box(1.12, 1.6, 0.04, -0.2, 1.38, 0.47, 0xeafcff, { e: 0.75 });
    for (let i = 0; i < 16; i++) b.cyl(0.09, 0.09, 0.24, -0.6 + (i % 4) * 0.27, 0.86 + Math.floor(i / 4) * 0.37, 0.5, [0xe8304a, 0x2a8ae0, 0x8fd020, 0xffb520][(i * 7) % 4], { g: 0.6, seg: 8 });
    b.box(0.22, 0.4, 0.05, 0.65, 1.5, 0.47, 0x20262c, { g: 0.5 }); b.box(0.16, 0.07, 0.03, 0.65, 1.6, 0.5, 0x7dff9a, { e: 1 }); b.box(1.1, 0.24, 0.05, -0.2, 0.34, 0.47, 0x20262c, { g: 0.5 });
  },
  copier(b, g, t) {
    b.box(1.8, 1.0, 1.0, 0, 0.5, 0, F.white, { r: 0.12, g: 0.25 }); b.box(1.7, 0.22, 0.95, 0, 1.12, 0, F.grey, { r: 0.09, g: 0.3 }); b.box(1.3, 0.1, 0.85, -0.12, 1.28, -0.04, F.main, { r: 0.05, g: 0.6, rx: -0.12 });
    b.box(1.25, 0.03, 0.07, -0.1, 1.24, 0.44, 0xc9ffd8, { e: 1 }); for (let i = 0; i < 2; i++) b.box(1.3, 0.2, 0.05, 0, 0.35 + i * 0.28, 0.5, F.grey, { r: 0.02, g: 0.3 });
    b.box(0.5, 0.06, 0.6, 1.05, 0.8, 0, F.grey, { r: 0.02 }); for (let i = 0; i < 4; i++) b.box(0.42, 0.02, 0.55, 1.05, 0.85 + i * 0.03, 0, 0xffffff, { ry: i * 0.1 });
    t.push({ g: new Geo().plane(0.4, 0.2, 0.6, 1.32, 0.4, 0xffffff, { rx: -0.5, e: 1 }).build(), key: 'f:screen3' });
  },
  table(b, g, t) { // a meeting in progress
    b.cyl(0.95, 0.95, 0.09, 0, 0.82, 0, F.white, { g: 0.6, seg: 20 }); b.cyl(0.08, 0.08, 0.8, 0, 0.4, 0, F.grey, { g: 1 }); b.cyl(0.4, 0.5, 0.06, 0, 0.03, 0, F.grey, { g: 1 });
    b.cyl(0.13, 0.2, 0.08, 0, 0.9, 0, 0x20262c, { g: 0.6, seg: 3 }); b.sph(0.03, 0, 0.96, 0, 0x6dff8a, { e: 1 });
    for (let i = 0; i < 3; i++) b.box(0.3, 0.02, 0.22, Math.cos(i * 2.1) * 0.55, 0.88, Math.sin(i * 2.1) * 0.5, 0xffffff, { ry: i });
  },
  pillar(b, g) { b.cyl(0.55, 0.55, 5.8, 0, 2.9, 0, F.grey, { g: 0.95, seg: 18 }); b.cyl(0.85, 0.95, 0.3, 0, 0.15, 0, F.white, { g: 0.5, seg: 18 }); for (let i = 0; i < 4; i++) b.tor(0.57, 0.06, 0, 0.9 + i * 1.1, 0, F.main, { rx: PI / 2, g: 0.6, seg: 6 }); },
  bigdesk(b, g, t) { b.box(2.0, 1.05, 0.85, 0, 0.53, 0, 0x9a5a34, { r: 0.1, g: 0.5 }); b.box(2.1, 0.1, 1.0, 0, 1.08, 0, 0x6d3b20, { r: 0.05, g: 0.6 }); b.box(0.9, 0.24, 0.05, 0, 0.62, 0.44, 0xe9c65a, { g: 1, r: 0.02 }); gumdrop(b, g, 0.45, 1.12, 0, -0.3, t, 1.1); b.sph(0.22, -0.55, 1.36, 0, 0x44a0d8, { g: 0.6 }); b.cyl(0.05, 0.15, 0.1, -0.55, 1.16, 0, 0xe9c65a, { g: 1 }); },
  lavalamp(b, g) { lava(b, g, 0, 0, 1.6); },
  dialogBlock(b, g, t) { const i = rnd.int(0, DIALOGS.length - 1); b.box(2.05, 1.7, 0.18, 0, 1.0, 0, 0xc6c8cc, { r: 0.03 }); b.cyl(0.3, 0.4, 0.14, 0, 0.07, 0, F.grey, { g: 1 }); t.push({ g: new Geo().plane(2.0, 1.65, 0, 1.0, 0.1, 0xffffff, { e: 0.55 }).build(), key: `dlg${i}` }); },
  plant(b) { plantBits(b, 0, 0, 1.45); },
  // ─ low: jump ─
  boxes(b) { b.box(0.85, 0.6, 0.6, -0.48, 0.3, 0, 0xd9a866, { r: 0.02 }); b.box(0.16, 0.605, 0.61, -0.48, 0.3, 0, 0xf0d29c); b.box(0.8, 0.5, 0.6, 0.48, 0.25, 0.04, 0xcb9552, { ry: 0.12, r: 0.02 }); b.box(0.36, 0.22, 0.02, 0.48, 0.26, 0.36, F.pop, { ry: 0.12 }); b.cyl(0.03, 0.03, 0.3, -0.6, 0.7, 0, F.main, { rz: 0.5 }); },
  beanbag(b) { b.sph(0.72, 0, 0.3, 0, F.main, { s: [1.25, 0.72, 0.85], g: 0.35, seg: 14 }); b.sph(0.4, 0, 0.55, -0.25, F.main, { s: [1.3, 0.6, 0.8], g: 0.35 }); b.sph(0.06, 0, 0.82, -0.2, F.pop, { g: 0.5 }); },
  drawer(b) { b.box(1.85, 0.62, 0.6, 0, 0.31, 0, F.grey, { r: 0.05, g: 0.75 }); for (const x of [-0.46, 0.46]) { b.box(0.8, 0.44, 0.04, x, 0.32, 0.31, F.white, { r: 0.02, g: 0.5 }); b.box(0.32, 0.06, 0.06, x, 0.4, 0.35, F.main, { r: 0.03, g: 0.8 }); } b.box(0.5, 0.12, 0.4, 0.3, 0.68, 0, 0xffffff, {}); },
  paperstack(b) { for (let i = 0; i < 7; i++) b.box(1.7 - (i % 3) * 0.15, 0.09, 0.55, Math.sin(i * 2) * 0.05, 0.05 + i * 0.092, 0, i % 3 === 2 ? F.soft : 0xffffff, { ry: Math.sin(i * 3) * 0.08 }); },
  cables(b) { for (let i = 0; i < 6; i++) b.tor(0.5, 0.05, -0.55 + i * 0.22, 0.02, (i % 2) * 0.14, [F.main, F.pop, 0x2c3640, 0xffc62a, F.deep, F.main][i], { arc: PI, g: 0.5, seg: 6, seg2: 14, ry: 0.35 * (i % 2 ? 1 : -1) }); b.box(1.9, 0.16, 0.34, 0, 0.08, 0, 0x2c3640, { r: 0.05, g: 0.5 }); for (let i = 0; i < 6; i++) b.box(0.08, 0.05, 0.02, -0.7 + i * 0.28, 0.1, 0.18, 0x6dff8a, { e: 1 }); },
  cableWide(b) { b.cyl(0.13, 0.13, 7.6, 0, 0.45, 0, F.pop, { rz: PI / 2, g: 0.45, seg: 10 }); for (let i = 0; i < 9; i++) b.cyl(0.138, 0.138, 0.38, -3.5 + i * 0.875, 0.45, 0, 0xffffff, { rz: PI / 2, g: 0.3, seg: 10 }); for (const x of [-3.7, -1.15, 1.15, 3.7]) { b.cyl(0.05, 0.05, 0.5, x, 0.24, 0, F.grey, { g: 1, seg: 8 }); b.cyl(0.2, 0.26, 0.06, x, 0.03, 0, F.grey, { g: 1 }); } },
  puddle(b, g) { b.sph(0.95, 0, 0, 0, 0x6fd0f2, { s: [1.05, 0.045, 0.85], g: 0.9, seg: 18 }); b.sph(0.3, 0.75, 0, 0.6, 0x6fd0f2, { s: [1, 0.08, 0.8], g: 0.9 }); for (const s of [-1, 1]) b.box(0.42, 0.72, 0.04, -0.86, 0.34, 0.35 + s * 0.12, 0xffd21f, { rx: s * 0.32, r: 0.02, g: 0.2 }); b.box(0.1, 0.26, 0.05, -0.86, 0.38, 0.5, 0x22242c, { rx: 0.32 }); },
  // ─ high: slide ─
  dialogHigh(b, g, t) { const i = rnd.int(0, DIALOGS.length - 1); b.box(2.05, 1.45, 0.16, 0, 1.98, 0, 0xc6c8cc, { r: 0.03 }); t.push({ g: new Geo().plane(2.0, 1.4, 0, 1.98, 0.09, 0xffffff, { e: 0.55 }).build(), key: `dlg${i}` }); g.box(2.3, 0.06, 0.4, 0, 1.2, 0, F.main, { r: 0.03, g: 0.8 }); },
  bannerHigh(b, g, t) { const s = rnd.pick(BANNERS); for (const x of [-4.4, 4.4]) b.cyl(0.07, 0.07, 3, x, 1.5, 0, F.grey, { g: 1, seg: 8 }); b.box(8.9, 0.95, 0.07, 0, 1.72, 0, F.deep, { r: 0.03, g: 0.3 }); t.push({ g: new Geo().plane(5.4, 0.86, 0, 1.72, 0.05, 0xffffff, { e: 0.35 }).build(), key: `f:sign:${s}` }); for (const x of [-1, 1]) b.box(1.5, 0.86, 0.02, x * 3.55, 1.72, 0.045, F.main, { g: 0.4 }); },
  ductHigh(b) { b.box(2.05, 0.9, 0.9, 0, 1.75, 0, F.grey, { r: 0.12, g: 0.95 }); for (const x of [-0.7, 0, 0.7]) b.box(0.08, 0.94, 0.94, x, 1.75, 0, F.white, { r: 0.12, g: 0.8 }); for (let i = 0; i < 4; i++) b.box(0.5, 0.05, 0.05, 0, 1.45 + i * 0.18, 0.47, F.dark, {}); for (const x of [-0.8, 0.8]) b.cyl(0.04, 0.04, 3.6, x, 4, 0, F.dark, { seg: 6 }); },
  gateHigh(b) { for (const x of [-0.98, 0.98]) b.cyl(0.13, 0.17, 1.7, x, 0.85, 0, F.grey, { g: 1 }); b.box(2.1, 0.42, 0.2, 0, 1.45, 0, 0xffffff, { r: 0.1, g: 0.4 }); for (let i = 0; i < 4; i++) b.box(0.24, 0.43, 0.21, -0.75 + i * 0.5, 1.45, 0, 0xe8304a, { g: 0.4 }); b.sph(0.12, 0, 1.76, 0, 0xff3b3b, { e: 0.9 }); },
  // ─ moving things ─
  chair(b) { b.box(0.75, 0.14, 0.7, 0, 0.55, 0, F.pop, { r: 0.07, g: 0.35 }); b.box(0.7, 0.75, 0.13, 0, 1.0, 0.33, F.pop, { r: 0.06, g: 0.35, rx: -0.1 }); b.cyl(0.05, 0.05, 0.36, 0, 0.33, 0, F.grey, { g: 1 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.box(0.42, 0.05, 0.08, Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2, F.grey, { ry: -a, g: 1 }); b.sph(0.06, Math.cos(a) * 0.4, 0.07, Math.sin(a) * 0.4, 0x22262c, { seg: 6, seg2: 5 }); } },
  email(b) { b.box(1.0, 0.66, 0.1, 0, 0, 0, 0xffffff, { r: 0.04, g: 0.3 }); for (const s of [-1, 1]) b.box(0.6, 0.04, 0.03, s * 0.25, 0.1, 0.06, F.deep, { rz: s * 0.62 }); b.sph(0.13, 0, -0.02, 0.05, 0xe8304a, { g: 0.6, s: [1, 1, 0.5] }); },
  wing(b) { b.box(0.62, 0.03, 0.3, 0.31, 0, 0, F.soft, { r: 0.012, g: 0.5 }); b.box(0.4, 0.03, 0.16, 0.28, 0.01, 0.18, F.main, { r: 0.012, g: 0.5 }); },
  // ─ pickups ─
  values(b, g, t, v) { b.box(1.05, 2.25, 0.08, 0, 1.25, 0, F.grey, { r: 0.03, g: 0.5 }); b.box(1.15, 0.1, 0.5, 0, 0.05, 0, F.dark, { r: 0.03 }); t.push({ g: new Geo().plane(0.98, 2.15, 0, 1.25, 0.05, 0xffffff, { e: 0.9 }).build(), key: `val${v}` }); },
  spiral(b, g, t) { t.push({ g: new Geo().plane(0.86, 0.86, 0, 0, 0, 0xffffff, { e: 1 }).build(), key: 'spiral' }); },
  popdoor(b) { // closet on the right-hand wall; rotate by PI for the left
    b.box(1.05, 2.95, 1.95, 4.78, 1.475, 0, F.wall || F.white, {}); b.box(0.04, 2.56, 1.34, 4.24, 1.28, 0, 0x14161a);
    for (const z of [-0.74, 0.74]) b.box(0.1, 2.68, 0.14, 4.22, 1.34, z, F.trim || F.grey); b.box(0.1, 0.14, 1.62, 4.22, 2.65, 0, F.trim || F.grey);
  },
  popleaf(b, g, t, v) { b.box(0.07, 2.54, 1.3, 0, 1.28, 0.65, F.wood || F.main, { r: 0.015 }); for (const s of [-1, 1]) { b.sph(0.06, s * 0.08, 1.15, 1.17, 0xd8b860, { g: 0.9, seg: 7, seg2: 5 }); t.push({ g: new Geo().plane(0.76, 0.9, s * 0.045, 1.85, 0.62, 0xffffff, { ry: s * PI / 2, e: 0.6 }).build(), key: `f:door${v}` }); } },
  party(b, g, t, v) { // bunting, balloons and a mirror ball
    const C = [0xff3fa4, 0xffd21f, 0x22c8e0, 0x7be03a, 0xa24bff];
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) b.cyl(0.17, 0, 0.32, s * 4.95, 4.2 - Math.sin((i % 7) / 7 * PI) * 0.4, -0.3 - i * 0.57, C[(i + v) % 5], { seg: 3, e: 0.7, s: [0.15, 1, 1] }); // bunting stays on the walls, clear of the camera
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (4.05 + (i % 2) * 0.42), y = 2.1 + (i % 3) * 0.45, z = -3.4 - i * 0.3; b.sph(0.27, x, y, z, C[(i * 2 + v) % 5], { g: 0.55, e: 0.25, s: [1, 1.2, 1], seg: 10, seg2: 7 }); b.cyl(0.008, 0.008, y, x, y / 2, z, 0xffffff, { seg: 3 }); }
    for (const s of [-1, 1]) { const k = (v * 2 + (s > 0 ? 1 : 0)) % 6; b.box(0.9, 1.9, 0.07, s * 4.05, 1.05, -7, F.grey, { r: 0.03, g: 0.5 }); t.push({ g: new Geo().plane(0.84, 1.8, s * 4.05, 1.05, -6.95, 0xffffff, { e: 0.9 }).build(), key: `val${k}` }); }
    const mx = v % 2 ? 3.3 : -3.3; b.sph(0.34, mx, 4.25, -3.5, 0xffffff, { g: 1, seg: 12, seg2: 8 }); b.cyl(0.02, 0.02, 0.6, mx, 4.8, -3.5, F.grey, { seg: 5 });
  },
  coffee(b, g) { b.cyl(0.28, 0.2, 0.6, 0, 0, 0, 0xffffff, { g: 0.3, seg: 14 }); b.cyl(0.285, 0.245, 0.26, 0, -0.02, 0, 0xa5683a, { seg: 14 }); b.cyl(0.3, 0.3, 0.08, 0, 0.33, 0, F.pop, { g: 0.5, seg: 14 }); b.cyl(0.18, 0.22, 0.07, 0, 0.4, 0, F.pop, { g: 0.5 }); },
  donut(b) { b.tor(0.27, 0.15, 0, 0, 0, 0xd9a05a, { seg: 9, seg2: 16 }); b.tor(0.27, 0.153, 0, 0, 0.03, 0xff7ab8, { seg: 9, seg2: 16, g: 0.45, s: [0.99, 0.99, 0.95] }); for (let i = 0; i < 11; i++) b.box(0.07, 0.025, 0.025, Math.cos(i * 0.57) * 0.27, Math.sin(i * 0.57) * 0.27, 0.175, [0xffffff, 0xffe45c, 0x6fe0ff, 0xaef07a][i % 4], { rz: i * 1.7 }); },
  headphones(b) { b.box(0.62, 0.62, 0.16, 0, -0.02, 0, 0xdfe6ec, { r: 0.13, g: 0.8, rz: 0.1 }); b.cyl(0.22, 0.22, 0.03, 0, -0.02, 0.09, F.main, { rx: PI / 2, g: 0.6, seg: 18 }); b.cyl(0.07, 0.07, 0.04, 0, -0.02, 0.1, 0xffffff, { rx: PI / 2, g: 1 }); b.tor(0.36, 0.035, 0, 0.12, 0, F.dark, { arc: PI, g: 0.5 }); for (const x of [-0.37, 0.37]) b.sph(0.11, x, 0.1, 0, F.pop, { g: 0.4 }); },
  file(b) { b.box(0.64, 0.66, 0.07, 0, 0, 0, F.deep, { r: 0.03, g: 0.35 }); b.box(0.36, 0.22, 0.08, 0.03, 0.215, 0, 0xdbe3ea, { g: 1 }); b.box(0.09, 0.15, 0.085, 0.11, 0.215, 0, F.dark); b.box(0.46, 0.28, 0.08, 0, -0.16, 0, 0xffffff, {}); for (let i = 0; i < 3; i++) b.box(0.36, 0.02, 0.085, 0, -0.08 - i * 0.07, 0, F.main); },
  stapler(b) { b.box(1.0, 0.12, 0.26, 0, -0.18, 0, 0x2a2c33, { r: 0.05, g: 0.6 }); b.box(0.95, 0.2, 0.24, 0, 0.1, 0, 0xe21e2e, { r: 0.09, g: 0.7, rz: 0.16 }); b.box(0.8, 0.06, 0.18, 0.02, -0.02, 0, 0xdfe6ec, { rz: 0.13, g: 1 }); },
  shadow(b, g, t) { t.push({ g: new Geo().plane(1, 1, 0, 0.03, 0, 0xffffff, { rx: -PI / 2, e: 1 }).build(), key: 'shadow' }); },
  strip(b, g, t) { t.push({ g: new Geo().add(new THREE.PlaneGeometry(1.7, 24, 1, 16), 0, 0.05, 0, 0xffffff, { rx: -PI / 2, e: 1 }).build(), key: 'strip' }); },
};

const paint = {
  spiral: spiralTex, sky,
  shadow: () => canvasTex('shadow', 32, 32, (g) => { const r = g.createRadialGradient(16, 16, 2, 16, 16, 16); r.addColorStop(0, 'rgba(10,20,40,.5)'); r.addColorStop(0.6, 'rgba(10,20,40,.35)'); r.addColorStop(1, 'rgba(10,20,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }),
  strip: () => canvasTex('strip', 32, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(238,30,60,.75)'; g.beginPath(); g.moveTo(0, i * 32); g.lineTo(16, i * 32 + 14); g.lineTo(32, i * 32); g.lineTo(32, i * 32 + 14); g.lineTo(16, i * 32 + 28); g.lineTo(0, i * 32 + 14); g.fill(); } }),
};
function mapFor(key) {
  const op = officePaint(key);
  if (op) return canvasTex(key, ...op);
  if (paint[key]) return paint[key]();
  if (key.startsWith('f:screen')) return screen(+key[8]);
  if (key.startsWith('val')) return valueTex(+key[3]);
  if (key.startsWith('dlg')) return canvasTex(key, 256, 180, (g, w, h) => win98(g, w, h, ...DIALOGS[+key.slice(3)]));
  if (key.startsWith('f:sign:')) return signTex(key.slice(7), css(F.deep), '#ffffff', key);
  if (key.startsWith('f:lit:')) return signTex(key.slice(6), css(F.main), '#ffffff', key);
  return sky();
}
const blended = new Set(['shadow', 'strip']);

export function make(name, variant = 0) {
  const k = name + variant;
  let p = cache[k];
  if (!p) {
    const b = new Geo(), g = new Geo(), t = [];
    const kit = F.style === 'office' && !(bugged && name.startsWith('dialog')) ? OFFICE : null;
    (kit?.DEFS[name] || kit?.MODULES[name] || DEFS[name] || MODULES[name])(b, g, t, variant);
    p = cache[k] = { solid: b.parts.length ? b.build() : null, glass: g.parts.length ? g.build() : null, tex: t };
  }
  const o = new THREE.Group();
  if (p.solid) o.add(mesh(p.solid, mats.solid));
  if (p.glass) { const m = mesh(p.glass, mats.glass); m.renderOrder = 2; o.add(m); }
  for (const t of p.tex) { const m = mesh(t.g, texMat(t.key, mapFor(t.key), blended.has(t.key) ? { alpha: 0.99 } : {})); if (blended.has(t.key)) m.renderOrder = 1; o.add(m); }
  return o;
}

// ── 8 m scenery modules, centred on x=0, spanning z 0…-8 ───────────────
const H = K.HALF, L = K.MODULE;
function shell(b, g, t, { wall = F.white, trim = F.main, win = true, light = F.white, lit = 0.9 } = {}) {
  for (const s of [-1, 1]) {
    b.box(0.2, 0.75, L, s * (H + 0.1), 0.37, -L / 2, trim, { g: 0.45 });
    b.box(0.3, 0.08, L, s * (H + 0.06), 0.78, -L / 2, F.grey, { g: 1 });
    if (win) { // big capsule porthole
      b.box(0.16, 0.75, L, s * (H + 0.12), 1.17, -L / 2, wall, { g: 0.12 }); b.box(0.16, 1.75, L, s * (H + 0.12), 4.35, -L / 2, wall, { g: 0.12 });
      for (const z of [-0.75, -L + 0.75]) b.box(0.16, 2.0, 1.5, s * (H + 0.12), 2.5, z, wall, { g: 0.12 });
      t.push({ g: new Geo().plane(5.4, 2.2, s * (H + 0.3), 2.5, -L / 2, 0xffffff, { ry: -s * PI / 2, e: 1 }).build(), key: 'sky' });
      const q = 0.14; // frame
      b.box(q, q, 4.2, s * H, 1.56, -L / 2, F.grey, { g: 1, r: 0.05 }); b.box(q, q, 4.2, s * H, 3.46, -L / 2, F.grey, { g: 1, r: 0.05 });
      for (const e of [-1, 1]) b.add(new THREE.TorusGeometry(0.95, 0.07, 6, 12, PI), s * H, 2.51, -L / 2 + e * 2.05, F.grey, { ry: PI / 2, rz: 0, rx: 0, g: 1, s: [1, 1, 1] , ...(e > 0 ? { ry: -PI / 2, rx: 0, rz: -PI / 2 } : { ry: -PI / 2, rx: 0, rz: PI / 2 }) });
    } else b.box(0.16, 4.5, L, s * (H + 0.12), 3.0, -L / 2, wall, { g: 0.12 });
  }
  // rounded rib arch
  b.cyl(0.16, 0.2, 3.9, -H + 0.08, 1.95, -0.2, F.white, { g: 0.45, seg: 8 }); b.cyl(0.16, 0.2, 3.9, H - 0.08, 1.95, -0.2, F.white, { g: 0.45, seg: 8 });
  b.add(new THREE.TorusGeometry(H - 0.08, 0.17, 6, 18, PI), 0, 3.85, -0.2, F.white, { s: [1, 0.36, 1], g: 0.45 });
  b.add(new THREE.TorusGeometry(H - 0.3, 0.06, 5, 18, PI), 0, 3.8, -0.2, trim, { s: [1, 0.36, 1], g: 0.6, e: 0.25 });
  // ceiling and light tubes
  b.box(H * 2 + 0.4, 0.15, L, 0, 5.75, -L / 2, wall, { g: 0.1 });
  for (const x of [-2.1, 2.1]) b.cap(0.17, 4.6, x, 5.5, -L / 2 - 0.2, light, { rx: PI / 2, e: lit, seg: 8 });
}
const side = (fn) => { for (const s of [-1, 1]) fn(s); };
const MODULES = {
  hallway(b, g, t) { shell(b, g, t); plantBits(b, rnd.pick([-1, 1]) * 4.6, -4, 1.1); },
  start(b, g, t) { shell(b, g, t); side((s) => { b.box(0.9, 0.09, 2.2, s * 4.6, 0.85, -4, F.white, { r: 0.04, g: 0.4 }); g.box(0.06, 0.7, 2, s * 4.25, 0.42, -4, F.main, { r: 0.03, g: 0.5 }); gumdrop(b, g, s * 4.6, 0.9, -4, -s * 0.9, t, 1.3); }); },
  cubicles(b, g, t) {
    shell(b, g, t, { win: false, wall: F.white });
    side((s) => { for (const z of [-2, -6]) {
      b.box(1.2, 1.4, 0.1, s * 4.55, 0.7, z + 1.85, F.soft, { r: 0.04, g: 0.1 }); b.box(1.25, 0.08, 0.16, s * 4.55, 1.42, z + 1.85, F.main, { r: 0.03, g: 0.5 });
      b.box(0.8, 0.07, 2.6, s * 4.75, 0.8, z, F.white, { r: 0.03, g: 0.3 }); gumdrop(b, g, s * 4.7, 0.84, z, -s * 0.75, t, 1.1);
      for (let i = 0; i < 4; i++) b.box(0.02, 0.26, 0.26, s * (H - 0.03), 1.9 + (i % 2) * 0.35, z - 0.6 + i * 0.42, [0xffe45c, 0xffa8c8, 0xaef07a, 0x9fe4ff][i], { rx: i * 0.1 });
    } });
  },
  openplan(b, g, t) { shell(b, g, t); const s = rnd.pick([-1, 1]); b.sph(0.6, s * 4.55, 0.28, -3, F.pop, { s: [1, 0.75, 1.1], g: 0.35 }); lava(b, g, -s * 4.65, -5, 1.3); b.cyl(0.36, 0.42, 0.28, -s * 4.65, 0.14, -5, F.white, { g: 0.4 });
    for (const x of [-1, 1]) b.add(new THREE.SphereGeometry(0.5, 14, 8), x * 3.2, 4.4, -4.5, F.main, { s: [1, 0.55, 1], g: 0.55 }), b.sph(0.32, x * 3.2, 4.2, -4.5, 0xffffff, { e: 1, s: [1, 0.5, 1] }), b.cyl(0.015, 0.015, 1.2, x * 3.2, 5.1, -4.5, F.grey, { seg: 5 }); },
  kitchen(b, g, t) {
    shell(b, g, t, { win: false, trim: F.pop });
    const s = rnd.pick([-1, 1]); b.box(1.0, 1.0, 6, s * 4.7, 0.5, -4, F.white, { r: 0.08, g: 0.35 }); b.box(1.1, 0.08, 6.1, s * 4.7, 1.03, -4, F.main, { r: 0.04, g: 0.6 }); b.box(0.7, 0.9, 6, s * 4.9, 2.7, -4, F.soft, { r: 0.1, g: 0.4 });
    b.box(0.5, 0.45, 0.8, s * 4.75, 1.3, -2.5, 0x2a3038, { r: 0.06, g: 0.7 }); b.box(0.03, 0.28, 0.45, s * 4.49, 1.3, -2.6, 0xffe9a0, { e: 0.8 }); b.cyl(0.2, 0.24, 0.5, s * 4.7, 1.32, -4.6, F.pop, { g: 0.6 });
    const k = -s; b.cyl(0.3, 0.3, 1.0, k * 4.65, 0.5, -2.5, F.white, { g: 0.3 }); g.cyl(0.28, 0.24, 0.65, k * 4.65, 1.35, -2.5, 0x7fd4ff, { g: 0.8 }); b.tor(0.8, 0.09, k * (H - 0.02), 3.1, -5.2, F.pop, { ry: PI / 2, g: 0.6 }); b.cyl(0.75, 0.75, 0.05, k * H, 3.1, -5.2, 0xffffff, { rz: PI / 2, seg: 20 }); b.box(0.04, 0.55, 0.07, k * (H - 0.07), 3.3, -5.2, 0x22262c); b.box(0.04, 0.07, 0.4, k * (H - 0.07), 3.1, -5.05, 0x22262c);
  },
  copy(b, g, t) { shell(b, g, t, { win: false }); side((s) => { b.box(0.8, 2.6, 6.4, s * 4.85, 1.3, -4, F.grey, { r: 0.05, g: 0.4 }); for (let i = 0; i < 15; i++) b.box(0.1, 0.42, 1.0, s * 4.46, 0.55 + (i % 3) * 0.75, -1.7 - Math.floor(i / 3) * 1.15, [F.main, 0xffffff, F.pop, F.soft, F.deep][(i * 7) % 5], { r: 0.03, g: 0.2 }); }); },
  meeting(b, g, t) { shell(b, g, t); side((s) => { g.box(0.07, 3.2, 6.6, s * 4.1, 1.6, -4, F.main, { g: 0.6 }); b.box(0.12, 0.1, 6.8, s * 4.1, 3.25, -4, F.grey, { g: 1 }); for (const z of [-0.8, -7.2]) b.box(0.1, 3.2, 0.1, s * 4.1, 1.6, z, F.grey, { g: 1 }); for (let i = 0; i < 3; i++) { b.sph(0.17, s * 4.65, 1.5, -2.4 - i * 1.5, F.dark, { seg: 8, seg2: 6 }); b.box(0.35, 0.6, 0.45, s * 4.65, 1.02, -2.4 - i * 1.5, F.deep, { r: 0.1 }); } }); },
  server(b, g, t) { shell(b, g, t, { win: false, wall: F.dark, trim: F.dark, light: F.main, lit: 0.95 }); side((s) => { b.box(0.8, 3.4, 7, s * 4.8, 1.7, -4, 0x1b242c, { r: 0.05, g: 0.45 }); for (let i = 0; i < 40; i++) b.box(0.04, 0.07, 0.16, s * 4.38, 0.5 + (i % 8) * 0.38, -1.2 - Math.floor(i / 8) * 1.25 - (i % 3) * 0.2, [0x6dff8a, 0x44d6ff, 0x6dff8a, 0xffb020, 0xff4a5a][(i * 11) % 5], { e: 1 }); b.box(0.05, 0.08, 7, s * 4.36, 0.12, -4, F.main, { e: 1 }); }); },
  exec(b, g, t) { shell(b, g, t, { trim: 0x9a5a34 }); side((s) => { b.cyl(0.3, 0.3, 5, s * 4.6, 2.5, -4, F.grey, { g: 0.98, seg: 14 }); b.cyl(0.42, 0.48, 0.3, s * 4.6, 0.15, -4, 0xe9c65a, { g: 1 }); b.sph(0.34, s * 4.6, 1.4, -7.3, 0xe9c65a, { g: 1 }); b.cyl(0.26, 0.3, 1.1, s * 4.6, 0.55, -7.3, F.white, { g: 0.4 }); }); },
  elevator(b, g, t) { shell(b, g, t, { trim: F.deep }); side((s) => plantBits(b, s * 4.5, -4, 1.4)); },
  // portal sign at the start of each room is built by portal()
  liftFrame(b, g, t) {
    side((s) => { b.box(3.4, 5.8, 0.6, s * 3.7, 2.9, 0, F.white, { r: 0.1, g: 0.35 }); b.box(0.22, 3.6, 0.75, s * 1.95, 1.8, 0, F.grey, { r: 0.08, g: 1 }); });
    b.box(4.2, 2.3, 0.6, 0, 4.7, 0, F.white, { g: 0.35 }); b.box(4.1, 0.22, 0.75, 0, 3.6, 0, F.grey, { r: 0.08, g: 1 });
    t.push({ g: new Geo().plane(2.6, 0.65, 0, 4.15, 0.32, 0xffffff, { e: 0.9 }).build(), key: 'f:lit:EXIT' });
    b.box(4.2, 3.7, 0.1, 0, 1.85, -3, F.soft, { g: 0.7 }); side((s) => b.box(0.1, 3.7, 3, s * 2.05, 1.85, -1.5, F.soft, { g: 0.7 })); b.box(4.2, 0.1, 3, 0, 3.6, -1.5, 0xffffff, { e: 1 }); b.box(3.8, 0.12, 0.1, 0, 1.1, -2.85, F.grey, { g: 1 });
  },
  liftDoor(b) { b.box(1.9, 3.5, 0.14, 0, 1.75, 0, F.grey, { g: 0.95, r: 0.03 }); b.box(0.5, 2.6, 0.16, 0, 1.8, 0, F.white, { g: 0.8, r: 0.06 }); },
};
export function portal(name) {
  const k = `portal:${F.style}:${name}`;
  if (F.style === 'office') MODULES[k] = MODULES[k] || OFFICE.portal(name);
  if (!MODULES[k]) MODULES[k] = (b, g, t) => { b.box(5.6, 1.0, 0.24, 0, 4.55, 0, F.grey, { r: 0.4, g: 0.9 }); t.push({ g: new Geo().plane(4.7, 0.72, 0, 4.55, 0.14, 0xffffff, { e: 0.8 }).build(), key: `f:lit:${name}` }); side((s) => b.cyl(0.04, 0.04, 1, s * 2, 5.4, 0, F.grey, { g: 1, seg: 6 })); };
  return make(k);
}
const floorGeo = {};
let floorMat = null;
export function floorTile(color, pattern) {
  floorMat = floorMat || material({ floor: true });
  const k = `${color}:${pattern}`;
  const g = floorGeo[k] || (floorGeo[k] = (() => { const b = new Geo(); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.plane(H + 0.1, L / 4, s * (H + 0.1) / 2, 0, -(i + 0.5) * L / 4, color, { rx: -PI / 2, e: pattern }); return b.build(); })());
  return mesh(g, floorMat);
}
