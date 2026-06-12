import { CONSTANTS } from '../config/constants.js';

function pad(n) { return String(n).padStart(2, '0'); }

export class ClockSystem {
  constructor() {
    this._elapsed = 0;
  }

  update(delta) {
    this._elapsed += delta;
  }

  get currentSeconds() {
    return CONSTANTS.CLOCK_START_SECONDS
      + Math.floor((this._elapsed / 1000) * CONSTANTS.CLOCK_TIME_SCALE);
  }

  get isOvertime() {
    return this.currentSeconds >= 17 * 3600;
  }

  get overtimeSeconds() {
    return Math.max(0, this.currentSeconds - 17 * 3600);
  }

  get displayTime() {
    const t = this.currentSeconds;
    const h = Math.floor(t / 3600) % 24;
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }
}
