import Phaser from 'phaser';
import { CONSTANTS } from '../config/constants.js';

function pad(n) { return String(n).padStart(2, '0'); }

function formatSeconds(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s} sec`;
  return `${m} min ${s} sec`;
}

function workLifeRating(overtime) {
  if (overtime <= 30)  return { label: 'Healthy',     color: '#00cc44' };
  if (overtime <= 90)  return { label: 'Concerning',  color: '#ffcc00' };
  if (overtime <= 180) return { label: 'Struggling',  color: '#ff8800' };
  return                        { label: 'Emergency',  color: '#ff2222' };
}

function clockFromSeconds(totalSec) {
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default class DayEndScene extends Phaser.Scene {
  constructor() {
    super('DayEndScene');
  }

  init(data) {
    this._day = data.day || 1;
    this._overtime = data.overtimeSeconds || 0;
  }

  create() {
    const { width, height } = this.scale;
    const exitTime = clockFromSeconds(CONSTANTS.CLOCK_START_SECONDS + 60 + this._overtime);
    const rating   = workLifeRating(this._overtime);

    this.add.text(width / 2, height * 0.18, `Day ${this._day} Complete!`, {
      fontSize: '36px',
      fill: '#00ff88',
      fontFamily: 'monospace',
      stroke: '#003322',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.32, `You left at ${exitTime}`, {
      fontSize: '20px',
      fill: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    const overtimeLabel = this._overtime === 0
      ? 'On time! 🎉'
      : `Overtime: ${formatSeconds(this._overtime)}`;

    this.add.text(width / 2, height * 0.42, overtimeLabel, {
      fontSize: '16px',
      fill: '#ffcc00',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Work-Life Balance label
    this.add.text(width / 2, height * 0.52, 'Work-Life Balance:', {
      fontSize: '14px',
      fill: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.60, rating.label, {
      fontSize: '28px',
      fill: rating.color,
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, height * 0.76, `NEXT DAY →`, {
      fontSize: '26px',
      fill: '#00ff88',
      fontFamily: 'monospace',
      backgroundColor: '#003322',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => this.scene.start('GameScene', { day: this._day + 1 }));
    btn.on('pointerover', () => btn.setStyle({ fill: '#ffffff' }));
    btn.on('pointerout',  () => btn.setStyle({ fill: '#00ff88' }));

    const back = this.add.text(width / 2, height * 0.87, 'Back to start', {
      fontSize: '14px',
      fill: '#555555',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    back.on('pointerdown', () => this.scene.start('StartScene'));
    back.on('pointerover', () => back.setStyle({ fill: '#aaaaaa' }));
    back.on('pointerout',  () => back.setStyle({ fill: '#555555' }));
  }
}
