import { CONSTANTS } from '../config/constants.js';

export class ScrollSystem {
  constructor(diffMultiplier = 1) {
    this._speed = CONSTANTS.SCROLL_SPEED_INITIAL * diffMultiplier;
  }

  update(delta) {
    this._speed = Math.min(
      CONSTANTS.SCROLL_SPEED_MAX,
      this._speed + CONSTANTS.SCROLL_RAMP * (delta / 1000)
    );
  }

  get scrollSpeed() { return this._speed; }
}
