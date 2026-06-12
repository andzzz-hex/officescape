import Phaser from 'phaser';
import { CONSTANTS } from '../config/constants.js';

const BAR_W  = 140;
const BAR_H  = 14;
const LEFT   = 16;
const DEPTH  = 20;

export class HUD {
  constructor(scene, day) {
    this.scene = scene;

    // ── Sanity bar ──────────────────────────────────────────
    scene.add.rectangle(LEFT, 16, BAR_W, BAR_H, 0x222222)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH);
    this._sanityFg = scene.add.rectangle(LEFT, 16, BAR_W, BAR_H, 0x00ff88)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH + 1);
    scene.add.text(LEFT + BAR_W + 6, 16, 'SANITY', {
      fontSize: '10px', fill: '#aaffcc', fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(DEPTH + 1);

    // ── Anxiety bar ─────────────────────────────────────────
    scene.add.rectangle(LEFT, 36, BAR_W, BAR_H, 0x222222)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH);
    // Full-width rect scaled by scaleX — a 0-width rect can't be resized
    // via setDisplaySize (scale = display/original divides by zero)
    this._anxietyFg = scene.add.rectangle(LEFT, 36, BAR_W, BAR_H, 0xfff3a0)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH + 1);
    this._anxietyFg.scaleX = 0;
    this._blinkTween = null;
    this._anxietyLabel = scene.add.text(LEFT + BAR_W + 6, 36, 'ANXIETY  0%', {
      fontSize: '10px', fill: '#ffcc00', fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(DEPTH + 1);

    // ── Clock + day ─────────────────────────────────────────
    this._clockText = scene.add.text(LEFT, 58, '16:59:00', {
      fontSize: '16px', fill: '#ffffff', fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(DEPTH + 1);

    this._dayText = scene.add.text(LEFT, 78, `Day ${day}`, {
      fontSize: '12px', fill: '#aaaaaa', fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(DEPTH + 1);

    // ── Exit hint ────────────────────────────────────────────
    scene.add.text(LEFT, 98, '▲ Reach the exit!', {
      fontSize: '10px', fill: '#4488ff', fontFamily: 'monospace',
    }).setScrollFactor(0).setDepth(DEPTH);

    // ── Events ───────────────────────────────────────────────
    scene.events.on('sanityChanged',  this._onSanityChanged,  this);
    scene.events.on('anxietyChanged', this._onAnxietyChanged, this);
    scene.events.on('anxietyOverflow', this._onOverflow, this);

    // Scene restarts do NOT clear scene.events listeners — without this,
    // every new day leaves a stale HUD crashing on its destroyed texts
    scene.events.once('shutdown', () => {
      scene.events.off('sanityChanged',  this._onSanityChanged,  this);
      scene.events.off('anxietyChanged', this._onAnxietyChanged, this);
      scene.events.off('anxietyOverflow', this._onOverflow, this);
    });
  }

  _onSanityChanged(hp) {
    const pct = hp / CONSTANTS.PLAYER_MAX_SANITY;
    this._sanityFg.setDisplaySize(BAR_W * pct, BAR_H);
    const r = Math.round((1 - pct) * 255);
    const g = Math.round(pct * 255);
    this._sanityFg.setFillStyle(Phaser.Display.Color.GetColor(r, g, 0));
  }

  _onAnxietyChanged(pct) {
    const ratio = Phaser.Math.Clamp(pct / 100, 0, 1);
    this._anxietyFg.scaleX = ratio;

    // Light yellow → burnt orange as it fills
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0xfff3a0),
      Phaser.Display.Color.ValueToColor(0xcc5500),
      100, Math.round(ratio * 100)
    );
    this._anxietyFg.setFillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
    this._anxietyLabel.setText(`ANXIETY ${Math.round(pct)}%`);

    // Blink above 80%
    if (ratio > 0.8 && !this._blinkTween) {
      this._blinkTween = this.scene.tweens.add({
        targets: this._anxietyFg, alpha: 0.25, yoyo: true, repeat: -1, duration: 220,
      });
    } else if (ratio <= 0.8 && this._blinkTween) {
      this._blinkTween.stop();
      this._blinkTween = null;
      this._anxietyFg.setAlpha(1);
    }
  }

  _onOverflow() {
    this._anxietyFg.setFillStyle(0xff0000);
    this.scene.time.delayedCall(300, () => {
      this._anxietyFg.setFillStyle(0xffcc00);
    });
  }

  updateClock(displayTime, isOvertime) {
    this._clockText.setText(displayTime);
    this._clockText.setStyle({ fill: isOvertime ? '#ff4444' : '#ffffff' });
    if (isOvertime && !this._overtimeShown) {
      this._overtimeShown = true;
      this._clockText.setText('⚠ ' + displayTime);
    } else if (isOvertime) {
      this._clockText.setText('⚠ ' + displayTime);
    }
  }
}
