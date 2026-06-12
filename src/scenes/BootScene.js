import Phaser from 'phaser';
import { ASSETS } from '../config/assets.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    for (const entry of Object.values(ASSETS)) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(entry.color, 1);
      g.fillRect(0, 0, entry.w, entry.h);
      if (entry.border) {
        g.lineStyle(1, entry.border, 1);
        g.strokeRect(0.5, 0.5, entry.w - 1, entry.h - 1);
      }
      g.generateTexture(entry.key, entry.w, entry.h);
      g.destroy();
    }
    this.scene.start('StartScene');
  }
}
