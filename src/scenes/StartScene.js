import Phaser from 'phaser';

export default class StartScene extends Phaser.Scene {
  constructor() {
    super('StartScene');
  }

  create() {
    const { width, height } = this.scale;

    this.add.text(width / 2, height * 0.30, 'OFFICE\nESCAPE', {
      fontSize: '52px',
      fill: '#00ff88',
      fontFamily: 'monospace',
      align: 'center',
      stroke: '#003322',
      strokeThickness: 4,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.50, "It's 16:59. Run.", {
      fontSize: '20px',
      fill: '#ffcc00',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    const hint = this.add.text(width / 2, height * 0.65, 'TAP TO START', {
      fontSize: '22px',
      fill: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: hint,
      alpha: 0,
      duration: 700,
      yoyo: true,
      repeat: -1,
    });

    this.input.once('pointerdown', () => this.scene.start('GameScene', { day: 1 }));
  }
}
