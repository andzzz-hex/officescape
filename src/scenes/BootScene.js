import Phaser from 'phaser';
import { ASSETS } from '../config/assets.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    for (const entry of Object.values(ASSETS)) {
      if (entry.pattern === 'carpet') {
        this._makeCarpetTexture(entry);
        continue;
      }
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

  // Office carpet: 2x2 checker of slightly offset tones, fiber speckles, faint seams
  _makeCarpetTexture(entry) {
    const { w, h } = entry;
    const half = w / 2;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(entry.color, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x37485c, 1);
    g.fillRect(half, 0, half, half);
    g.fillRect(0, half, half, half);

    for (let i = 0; i < 160; i++) {
      const x = Math.floor(Math.random() * w);
      const y = Math.floor(Math.random() * h);
      g.fillStyle(Math.random() < 0.5 ? 0x3d4f63 : 0x2c3b4a, 0.6);
      g.fillRect(x, y, 2, 1);
    }

    g.lineStyle(1, 0x2a3847, 0.9);
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
    g.lineBetween(half, 0, half, h);
    g.lineBetween(0, half, w, half);

    g.generateTexture(entry.key, w, h);
    g.destroy();
  }
}
