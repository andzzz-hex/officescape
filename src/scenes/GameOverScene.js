import Phaser from 'phaser';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this._day = data.day || 1;
  }

  create() {
    const { width, height } = this.scale;

    this.add.text(width / 2, height * 0.28, 'BURNOUT!', {
      fontSize: '56px',
      fill: '#ff3333',
      fontFamily: 'monospace',
      stroke: '#330000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.44, `Didn't make it past Day ${this._day}`, {
      fontSize: '18px',
      fill: '#ffaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.53, 'Your sanity has left the building.', {
      fontSize: '14px',
      fill: '#888888',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, height * 0.67, 'TRY AGAIN', {
      fontSize: '28px',
      fill: '#00ff88',
      fontFamily: 'monospace',
      backgroundColor: '#003322',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => this.scene.start('GameScene', { day: 1 }));
    btn.on('pointerover', () => btn.setStyle({ fill: '#ffffff' }));
    btn.on('pointerout',  () => btn.setStyle({ fill: '#00ff88' }));
  }
}
