import './style.css';
import { Gfx } from './gfx.js';
import { UI } from './ui.js';
import { Game } from './game.js';
import { Save } from './save.js';
import { Pad } from './pad.js';

const gfx = new Gfx(document.getElementById('view'));
const ui = new UI(document.getElementById('ui'));
const game = new Game(gfx, ui);
ui.game = game;
gfx.setMode(Save.data.gfx);
ui.menu();

// ── Keyboard ───────────────────────────────────────────────────────────
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', ArrowDown: 'slide', KeyS: 'slide', Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash' };
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyP' || e.code === 'Escape') return ui.pause();
  const onButton = document.activeElement?.tagName === 'BUTTON';
  if (e.code === 'Enter' && ui.enter && !onButton) { e.preventDefault(); return ui.enter(); }
  if (game.state === 'run' && !game.paused && KEYS[e.code]) { e.preventDefault(); game.act(KEYS[e.code]); }
});

// ── Touch / mouse swipes: fire as soon as the direction is clear ───────
let sw = null, lastTap = 0;
const stage = document.getElementById('view');
stage.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', (e) => {
  if (!sw || sw.id !== e.pointerId) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
  game.act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'jump' : 'slide');
  sw.x = e.clientX; sw.y = e.clientY; sw.moved = true; // keep swiping without lifting
});
const up = (e) => { if (sw && !sw.moved && e.type === 'pointerup') { if (e.timeStamp - lastTap < 300) { game.act('dash'); lastTap = 0; } else lastTap = e.timeStamp; } sw = null; };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
addEventListener('blur', () => { if (game.state === 'run' && !game.paused) ui.pause(); });

// Back to mouse, touch or keyboard: drop the controller highlight
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => Pad._use(false, ui), true);

// ── Loop: one bad frame must never kill the game ───────────────────────
let last = 0, failed = false;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
  try { Pad.poll(t, game, ui); game.step(dt); gfx.render(); } catch (err) { if (!failed) { failed = true; console.error('[loop]', err); } }
}
requestAnimationFrame(frame);
if (import.meta.env.DEV) window.__y2k = { game, gfx, ui, Save, Pad };
