// Xbox / DualSense (and any other standard) controllers through the Gamepad API.
// Polled once per frame from main.js. Browsers only reveal a controller after
// a button has been pressed on it while the page is focused.
import { Sfx } from './audio.js';

const DIRS = ['up', 'down', 'left', 'right'];
const RUN = { up: 'jump', down: 'slide', left: 'left', right: 'right', a: 'jump', b: 'slide', x: 'dash', rb: 'dash', rt: 'dash' };
const isSony = (p) => /054c|dualsense|dualshock|playstation|^wireless controller/i.test(p.id);
const down = (b) => !!b && (b.pressed || b.value > 0.4);

// One flat { button: held } map whatever the browser's layout is
function read(p) {
  const B = p.buttons, A = p.axes, raw = p.mapping !== 'standard' && isSony(p); // Firefox can expose Sony pads unmapped
  const [a, b, x] = raw ? [1, 2, 0] : [0, 1, 2];
  const k = { a: down(B[a]), b: down(B[b]), x: down(B[x]), rb: down(B[5]), rt: down(B[7]), start: down(B[9]) };
  DIRS.forEach((d, i) => { k[d] = down(B[raw ? 14 + i : 12 + i]); });
  if (raw && A.length > 9 && A[9] >= -1.05 && A[9] <= 1.05) { // d-pad as a hat axis: -1 is up, then clockwise in steps of 2/7
    const h = (A[9] + 1) * 3.5, n = Math.round(h);
    if (Math.abs(h - n) < 0.15) { k.up ||= n === 7 || n < 2; k.right ||= n > 0 && n < 4; k.down ||= n > 2 && n < 6; k.left ||= n > 4; }
  }
  return k;
}

export const Pad = {
  index: null, kind: null, active: false, held: {}, stick: null, rep: 0, first: null, shownAt: 0,

  // Stick as a flick: one action per push, re-armed near the centre
  _stick(p) {
    const x = p.axes[0] || 0, y = p.axes[1] || 0, ax = Math.abs(x), ay = Math.abs(y), m = Math.max(ax, ay);
    if (m < 0.35) this.stick = null;
    else if (m > 0.6 && (ax > ay * 1.3 || ay > ax * 1.3)) this.stick = ax > ay ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
    return this.stick;
  },

  poll(now, game, ui) {
    const pads = [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected);
    // Whichever controller is being used takes over
    let p = pads.find((q) => q.index === this.index);
    const other = pads.find((q) => q !== p && Object.values(read(q)).some(Boolean));
    if (other && !(p && Object.values(read(p)).some(Boolean))) { p = other; this.index = p.index; this.kind = isSony(p) ? 'ps' : 'xbox'; this.held = {}; this.stick = null; }
    if (!p) {
      if (this.index !== null) { this.index = null; this.held = {}; if (this.active) { this._use(false, ui); if (game.state === 'run' && !game.paused) { ui.pause(); ui.toast('Controller disconnected', 'bad'); } } }
      return;
    }
    const k = read(p), st = this._stick(p); if (st) k[st] = true;
    const hit = Object.keys(k).filter((n) => k[n] && !this.held[n]); this.held = k;
    if (hit.length) { this._use(true, ui); Sfx.unlock(); }
    if (!this.active) return;

    const running = game.state === 'run' && !game.paused;
    if (running) {
      if (hit.includes('start')) return ui.pause();
      for (const n of hit) if (RUN[n]) game.act(RUN[n]);
      return;
    }
    this._menu(now, hit, k, game, ui);
  },

  _use(on, ui) {
    if (this.active === on && (!on || ui.pad === this.kind)) return;
    this.active = on; document.body.classList.toggle('pad', on); ui.setPad(on ? this.kind : null);
  },

  // Up/down walks the controls in order; left/right changes a setting or moves within a button row
  _menu(now, hit, k, game, ui) {
    const S = ui.screen; if (S.hidden || !S.firstElementChild) return;
    const all = [...S.querySelectorAll('button')], stops = [];
    for (const b of all) { const g = b.closest('.row, .btns'); if (!g || !stops.some((s) => s.g === g)) stops.push({ g, b: g?.matches('.row') ? g.querySelector('[data-d="1"]') : b }); }
    if (!stops.length) return;
    let cur = all.includes(document.activeElement) ? document.activeElement : null;
    const focus = (b) => { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); cur = b; };
    const fresh = !cur; if (fresh) focus(S.querySelector('.big, [data-p], [data-a=again]') || stops[0].b); // first press only shows the highlight

    // Auto-repeat while a direction is held
    const heldDir = DIRS.find((d) => k[d]), dirs = hit.filter((n) => DIRS.includes(n));
    if (dirs.length) this.rep = now + 380; else if (heldDir && now > this.rep) { this.rep = now + 120; dirs.push(heldDir); }
    if (!fresh) for (const d of dirs) {
      const g = cur.closest('.row, .btns'), i = stops.findIndex((s) => (g ? s.g === g : s.b === cur));
      if (d === 'up' || d === 'down') focus(stops[(i + (d === 'up' ? -1 : 1) + stops.length) % stops.length].b);
      else if (g?.matches('.row')) this._click(g.querySelector(`[data-d="${d === 'left' ? -1 : 1}"]`), S);
      else if (g) { const bs = [...g.querySelectorAll('button')]; focus(bs[Math.max(0, Math.min(bs.length - 1, bs.indexOf(cur) + (d === 'left' ? -1 : 1)))]); }
      cur = document.activeElement;
    }
    if (hit.includes('b') && game.paused) return ui.pause();
    // A jump mashed at the end of a day must not pick something on the next screen
    if (S.firstElementChild !== this.first) { this.first = S.firstElementChild; this.shownAt = now; }
    if (now - this.shownAt < 500 && !game.paused && ui.screen.className !== 'menu') return;
    if (hit.includes('start') && ui.enter) return ui.enter();
    if (hit.includes('a')) this._click(cur, S);
  },
  // Some screens redraw themselves on click: put the focus back on the same control
  _click(b, S) {
    const i = [...S.querySelectorAll('button')].indexOf(b), first = S.firstElementChild, cls = S.className; b.click();
    if (S.firstElementChild !== first && S.className === cls && cls === 'menu') S.querySelectorAll('button')[i]?.focus({ preventScroll: true });
  },

  rumble(strong, weak, ms) {
    if (!this.active) return;
    const v = navigator.getGamepads?.()[this.index]?.vibrationActuator;
    try { v?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch { /* no rumble on this browser */ }
  },
};
