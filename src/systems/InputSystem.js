// Unified input.
//   Touch:    an always-visible D-pad at the bottom of the screen (hold an
//             arrow to walk, slide between arrows for diagonals); dragging
//             anywhere else works as a floating joystick. Double-tap = sprint.
//   Keyboard: arrows / WASD, SPACE or double-tap a direction to sprint.
// get() returns a normalised direction plus a one-shot sprint flag.
import { C } from '../config/constants.js';

const STICK_R = 56;
const PAD = { x: C.W / 2, y: C.H - 122, r: 92, hit: 118, dead: 16, arrow: 56 };
const MOVE_CODES = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);

export class InputSystem {
  constructor(scene) {
    this.scene = scene;
    this.ptr = null;
    this.lastTap = 0;
    this.lastKey = { code: null, time: 0 };
    this.dashQueued = false;
    this.isTouch = !!scene.sys.game.device.input.touch;
    this.showPad = this.isTouch;

    const kb = scene.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE');
    kb.on('keydown', this._onKey, this);
    scene.input.on('pointerdown', this._down, this);
    scene.input.on('pointermove', this._move, this);
    scene.input.on('pointerup', this._up, this);
    scene.input.on('pointerupoutside', this._up, this);

    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(40);
    this.label = scene.add.text(PAD.x, C.H - 15, 'HOLD ARROWS TO MOVE · DOUBLE-TAP TO SPRINT', {
      fontSize: '11px', color: '#ffffff', fontFamily: C.FONT, stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(40).setAlpha(0.75);
  }

  _onKey(e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.dashQueued = true;
    } else if (MOVE_CODES.has(e.code)) {
      const now = performance.now();
      if (this.lastKey.code === e.code && now - this.lastKey.time < C.DOUBLE_TAP) this.dashQueued = true;
      this.lastKey = { code: e.code, time: now };
      if (!this.isTouch) this.showPad = false; // keyboard player: get the pad out of the way
    }
  }

  _down(pointer, over) {
    if (over && over.length) return; // a HUD button
    this.showPad = true;
    const now = performance.now();
    if (now - this.lastTap < C.DOUBLE_TAP) this.dashQueued = true;
    this.lastTap = now;
    const onPad = Math.hypot(pointer.x - PAD.x, pointer.y - PAD.y) <= PAD.hit;
    this.ptr = { id: pointer.id, pad: onPad, ax: pointer.x, ay: pointer.y, x: 0, y: 0 };
    if (onPad) this._padDir(pointer);
  }

  // D-pad: direction from the pad centre, snapped to 8 ways
  _padDir(pointer) {
    const p = this.ptr;
    const dx = pointer.x - PAD.x, dy = pointer.y - PAD.y;
    if (Math.hypot(dx, dy) < PAD.dead) { p.x = 0; p.y = 0; return; }
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    p.x = Math.cos(a);
    p.y = Math.sin(a);
    if (Math.abs(p.x) < 0.01) p.x = 0;
    if (Math.abs(p.y) < 0.01) p.y = 0;
  }

  _move(pointer) {
    const p = this.ptr;
    if (!p || p.id !== pointer.id || !pointer.isDown) return;
    if (p.pad) return this._padDir(pointer);
    let dx = pointer.x - p.ax, dy = pointer.y - p.ay;
    const len = Math.hypot(dx, dy);
    if (len > STICK_R) { // the stick base trails the finger
      p.ax += (dx / len) * (len - STICK_R);
      p.ay += (dy / len) * (len - STICK_R);
      dx = (dx / len) * STICK_R;
      dy = (dy / len) * STICK_R;
    }
    if (len < 12) { p.x = 0; p.y = 0; } else { p.x = dx / len; p.y = dy / len; }
  }

  _up(pointer) {
    if (this.ptr && this.ptr.id === pointer.id) this.ptr = null;
  }

  get() {
    const k = this.keys;
    let x = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
    let y = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
    if (x || y) {
      const len = Math.hypot(x, y);
      x /= len; y /= len;
    } else if (this.ptr) {
      x = this.ptr.x; y = this.ptr.y;
    }
    this._draw(x, y);
    const dash = this.dashQueued;
    this.dashQueued = false;
    return { x, y, dash };
  }

  _draw(x, y) {
    const g = this.gfx;
    g.clear();
    this.label.setVisible(this.showPad);
    if (this.showPad) {
      g.fillStyle(0x000000, 0.28).fillCircle(PAD.x, PAD.y, PAD.r);
      g.lineStyle(2, 0xffffff, 0.35).strokeCircle(PAD.x, PAD.y, PAD.r);
      // [dx, dy, pressed]
      const arrows = [[0, -1, y < -0.3], [0, 1, y > 0.3], [-1, 0, x < -0.3], [1, 0, x > 0.3]];
      for (const [dx, dy, on] of arrows) {
        const cx = PAD.x + dx * PAD.arrow, cy = PAD.y + dy * PAD.arrow;
        g.fillStyle(on ? 0x9fffe0 : 0xffffff, on ? 0.95 : 0.5);
        // triangle pointing along (dx, dy)
        g.fillTriangle(
          cx + dx * 20, cy + dy * 20,
          cx - dx * 10 + dy * 20, cy - dy * 10 + dx * 20,
          cx - dx * 10 - dy * 20, cy - dy * 10 - dx * 20
        );
      }
      g.fillStyle(0xffffff, 0.18).fillCircle(PAD.x, PAD.y, 14);
    }
    if (this.ptr && !this.ptr.pad) {
      const len = (this.ptr.x || this.ptr.y) ? STICK_R : 0;
      g.lineStyle(2, 0xffffff, 0.22).strokeCircle(this.ptr.ax, this.ptr.ay, STICK_R);
      g.fillStyle(0xffffff, 0.28).fillCircle(this.ptr.ax + this.ptr.x * len, this.ptr.ay + this.ptr.y * len, 18);
    }
  }

  destroy() {
    this.scene.input.keyboard.off('keydown', this._onKey, this);
    this.scene.input.off('pointerdown', this._down, this);
    this.scene.input.off('pointermove', this._move, this);
    this.scene.input.off('pointerup', this._up, this);
    this.scene.input.off('pointerupoutside', this._up, this);
    this.gfx.clear();
    this.label.setVisible(false);
    this.ptr = null;
  }
}
