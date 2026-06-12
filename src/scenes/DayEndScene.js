import Phaser from 'phaser';
import { CONSTANTS } from '../config/constants.js';

function pad(n) { return String(n).padStart(2, '0'); }

function formatSeconds(totalSec) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min ${s} sec`;
  return `${s} sec`;
}

function workLifeRating(overtime) {
  if (overtime <= 300)  return { label: 'Healthy',    color: '#00cc44' };
  if (overtime <= 900)  return { label: 'Concerning', color: '#ffcc00' };
  if (overtime <= 1800) return { label: 'Struggling', color: '#ff8800' };
  return                       { label: 'Emergency',  color: '#ff2222' };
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
    this._totalOvertime = data.totalOvertime || this._overtime;
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0a0a12');

    const exitTime = clockFromSeconds(CONSTANTS.CLOCK_START_SECONDS + 60 + this._overtime);
    const rating   = workLifeRating(this._overtime);

    const fadeIn = (target, delay, duration = 800) => {
      target.setAlpha(0);
      this.tweens.add({ targets: target, alpha: 1, delay, duration });
    };

    const title = this.add.text(width / 2, height * 0.22, 'OUT OF OFFICE', {
      fontSize: '44px',
      fill: '#00ff88',
      fontFamily: 'monospace',
      stroke: '#003322',
      strokeThickness: 4,
    }).setOrigin(0.5);
    fadeIn(title, 200, 1200);

    const day = this.add.text(width / 2, height * 0.31, `Day ${this._day} survived`, {
      fontSize: '16px', fill: '#88aabb', fontFamily: 'monospace',
    }).setOrigin(0.5);
    fadeIn(day, 900);

    const left = this.add.text(width / 2, height * 0.42, `You left at ${exitTime}`, {
      fontSize: '18px', fill: '#ffffff', fontFamily: 'monospace',
    }).setOrigin(0.5);
    fadeIn(left, 1200);

    const header = this.add.text(width / 2, height * 0.51, '— WORK-LIFE BALANCE —', {
      fontSize: '13px', fill: '#aaaaaa', fontFamily: 'monospace',
    }).setOrigin(0.5);
    fadeIn(header, 1500);

    const today = this.add.text(width / 2, height * 0.57,
      `Today past 17:00:  ${formatSeconds(this._overtime)}`, {
      fontSize: '14px', fill: '#ffcc00', fontFamily: 'monospace',
    }).setOrigin(0.5);
    fadeIn(today, 1700);

    const total = this.add.text(width / 2, height * 0.62,
      `Total past 17:00:  ${formatSeconds(this._totalOvertime)}`, {
      fontSize: '14px', fill: '#ff8866', fontFamily: 'monospace',
    }).setOrigin(0.5);
    fadeIn(total, 1900);

    const verdict = this.add.text(width / 2, height * 0.69, rating.label, {
      fontSize: '26px',
      fill: rating.color,
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
    fadeIn(verdict, 2100);

    const btn = this.add.text(width / 2, height * 0.81, 'START NEXT DAY', {
      fontSize: '24px',
      fill: '#00ff88',
      fontFamily: 'monospace',
      backgroundColor: '#003322',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    fadeIn(btn, 2400);

    btn.on('pointerdown', () => this.scene.start('EmailScene', { day: this._day + 1 }));
    btn.on('pointerover', () => btn.setStyle({ fill: '#ffffff' }));
    btn.on('pointerout',  () => btn.setStyle({ fill: '#00ff88' }));

    const back = this.add.text(width / 2, height * 0.9, 'Back to start', {
      fontSize: '14px', fill: '#555555', fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    fadeIn(back, 2600);

    back.on('pointerdown', () => this.scene.start('StartScene'));
    back.on('pointerover', () => back.setStyle({ fill: '#aaaaaa' }));
    back.on('pointerout',  () => back.setStyle({ fill: '#555555' }));
  }
}
