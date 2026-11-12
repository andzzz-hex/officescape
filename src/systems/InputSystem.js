// Unified input: keyboard (arrows / WASD, SPACE or double-tap a direction
// to dash) and touch/mouse (drag anywhere = floating joystick, double-tap
// = dash). get() returns a normalised direction plus a one-shot dash flag.
import { C } from '../config/constants.js';

const RADIUS = 56;
const MOVE_CODES = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);

export class InputSystem {
  constructor(scene) {
    this.scene = scene;
    this.ptr = null;
    this.lastTap = 0;
    this.lastKey = { code: null, time: 0 };
    this.dashQueued = false;

    const kb = scene.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE');
    kb.on('keydown', this._onKey, this);
    scene.input.on('pointerdown', this._down, this);
    scene.input.on('pointermove', this._move, this);
    scene.input.on('pointerup', this._up, this);
    scene.input.on('pointerupoutside', this._up, this);

    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(40);
  }

  _onKey(e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.dashQueued = true;
    } else if (MOVE_CODES.has(e.code)) {
      const now = performance.now();
      if (this.lastKey.code === e.code && now - this.lastKey.time < C.DOUBLE_TAP) this.dashQueued = true;
      this.lastKey = { code: e.code, time: now };
    }
  }

  _down(pointer, over) {
    if (over && over.length) return; // a HUD button, not the joystick
    const now = performance.now();
    if (now - this.lastTap < C.DOUBLE_TAP) this.dashQueued = true;
    this.lastTap = now;
    this.ptr = { id: pointer.id, ax: pointer.x, ay: pointer.y, x: 0, y: 0 };
  }

  _move(pointer) {
    const p = this.ptr;
    if (!p || p.id !== pointer.id || !pointer.isDown) return;
    let dx = pointer.x - p.ax, dy = pointer.y - p.ay;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) { // the stick base trails the finger
      p.ax += (dx / len) * (len - RADIUS);
      p.ay += (dy / len) * (len - RADIUS);
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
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

    this.gfx.clear();
    if (this.ptr) {
      const stickLen = (this.ptr.x || this.ptr.y) ? RADIUS : 0;
      this.gfx.lineStyle(2, 0xffffff, 0.22).strokeCircle(this.ptr.ax, this.ptr.ay, RADIUS);
      this.gfx.fillStyle(0xffffff, 0.28).fillCircle(this.ptr.ax + this.ptr.x * stickLen, this.ptr.ay + this.ptr.y * stickLen, 18);
    }

    const dash = this.dashQueued;
    this.dashQueued = false;
    return { x, y, dash };
  }

  destroy() {
    this.scene.input.keyboard.off('keydown', this._onKey, this);
    this.scene.input.off('pointerdown', this._down, this);
    this.scene.input.off('pointermove', this._move, this);
    this.scene.input.off('pointerup', this._up, this);
    this.scene.input.off('pointerupoutside', this._up, this);
    this.gfx.clear();
    this.ptr = null;
  }
}
