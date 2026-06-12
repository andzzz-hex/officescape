import { CONSTANTS } from '../config/constants.js';

export class InputSystem {
  constructor(scene) {
    this.scene = scene;
    this._zones = new Map();  // pointerId → zone
    this._lastTap = { zone: null, time: 0 };
    this._pendingDash = null;

    scene.input.on('pointerdown', this._onDown, this);
    scene.input.on('pointerup',   this._onUp,   this);
    scene.input.on('pointermove', this._onMove, this);
  }

  _classifyZone(x, y) {
    const { width, height } = this.scene.scale;
    if (x <= width * 0.25) return 'left';
    if (x >= width * 0.75) return 'right';
    return y < height * 0.5 ? 'up' : 'down';
  }

  _zoneToVelocity(zone) {
    const s = CONSTANTS.PLAYER_SPEED;
    switch (zone) {
      case 'left':  return { vx: -s, vy: 0 };
      case 'right': return { vx:  s, vy: 0 };
      case 'up':    return { vx: 0, vy: -s };
      case 'down':  return { vx: 0, vy:  s };
    }
    return { vx: 0, vy: 0 };
  }

  _onDown(pointer) {
    const zone = this._classifyZone(pointer.x, pointer.y);
    this._zones.set(pointer.id, zone);

    const now = this.scene.time.now;
    if (zone === this._lastTap.zone && now - this._lastTap.time < CONSTANTS.DOUBLE_TAP_WINDOW) {
      this._pendingDash = zone;
    }
    this._lastTap = { zone, time: now };
  }

  _onMove(pointer) {
    if (!pointer.isDown) return;
    const zone = this._classifyZone(pointer.x, pointer.y);
    this._zones.set(pointer.id, zone);
  }

  _onUp(pointer) {
    this._zones.delete(pointer.id);
  }

  getInput() {
    let vx = 0, vy = 0;
    for (const zone of this._zones.values()) {
      const v = this._zoneToVelocity(zone);
      vx += v.vx;
      vy += v.vy;
    }
    // Clamp to single-direction magnitude
    const s = CONSTANTS.PLAYER_SPEED;
    vx = Math.max(-s, Math.min(s, vx));
    vy = Math.max(-s, Math.min(s, vy));

    const dash = this._pendingDash;
    this._pendingDash = null;
    return { vx, vy, dash };
  }

  destroy() {
    this.scene.input.off('pointerdown', this._onDown, this);
    this.scene.input.off('pointerup',   this._onUp,   this);
    this.scene.input.off('pointermove', this._onMove, this);
  }
}
