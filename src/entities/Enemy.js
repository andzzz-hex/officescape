import Phaser from 'phaser';
import { ASSETS } from '../config/assets.js';
import { CONSTANTS } from '../config/constants.js';

export class Enemy {
  constructor(scene, group, x, y) {
    this.scene = scene;
    this.sprite = group.create(x, y, ASSETS.ENEMY.key);
    this.sprite.setDepth(4);
    this.sprite._enemy = this;
    this._dissolving = false;

    const bubbleText = CONSTANTS.SPEECH_BUBBLES[
      Phaser.Math.Between(0, CONSTANTS.SPEECH_BUBBLES.length - 1)
    ];
    this.text = scene.add.text(x, y - 20, bubbleText, {
      fontSize: CONSTANTS.BUBBLE_FONT_SIZE,
      fill: '#ffffff',
      backgroundColor: '#333333',
      padding: CONSTANTS.BUBBLE_PADDING,
      wordWrap: { width: CONSTANTS.BUBBLE_WRAP_WIDTH },
    }).setDepth(6).setOrigin(0.5, 1).setAlpha(CONSTANTS.BUBBLE_ALPHA);

    // External destroys (cull) must also stop any in-flight dissolve tween,
    // or the tween keeps animating destroyed objects and crashes the loop
    this.sprite.on('destroy', () => {
      scene.tweens.killTweensOf([this.sprite, this.text]);
      if (this.text.active) this.text.destroy();
    });
  }

  // effectiveSpeed is pre-computed by EnemySpawner (ENEMY_SPEED * diff + scroll contribution)
  update(player, effectiveSpeed) {
    if (!this.sprite.active || this._dissolving) return;
    const dx = player.sprite.x - this.sprite.x;
    const dy = player.sprite.y - this.sprite.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    this.sprite.setVelocity((dx / len) * effectiveSpeed, (dy / len) * effectiveSpeed);
    if (this.text.active) this.text.setPosition(this.sprite.x, this.sprite.y - 20);
  }

  // On contact with the player: freeze in place, fade out, then remove.
  dissolve() {
    if (this._dissolving) return;
    this._dissolving = true;
    this.sprite.setVelocity(0, 0);
    this.sprite.body.enable = false;
    this.scene.tweens.add({
      targets: [this.sprite, this.text],
      alpha: 0,
      duration: CONSTANTS.ENEMY_DISSOLVE_DURATION,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (this.sprite.active) this.sprite.destroy();
        if (this.text.active) this.text.destroy();
      },
    });
  }
}
