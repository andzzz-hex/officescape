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
      g.generateTexture(entry.key, entry.w, entry.h);
      g.destroy();
    }
    this.scene.start('StartScene');
  }
}
