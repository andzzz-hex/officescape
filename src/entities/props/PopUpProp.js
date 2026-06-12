import Phaser from 'phaser';
import { CONSTANTS } from '../../config/constants.js';
import { NPC_SPRITES } from '../../config/sprites.js';

export class PopUpProp {
  constructor(scene, group, x, y) {
    const startY = y - 50;
    const variant = NPC_SPRITES[Phaser.Math.Between(0, NPC_SPRITES.length - 1)];
    const sprite = group.create(x, startY, variant.key);
    sprite.setDepth(3);
    sprite.setScale(CONSTANTS.CHARACTER_SCALE);
    sprite._active = false;
    sprite._hit = false;

    const bubbleText = CONSTANTS.SPEECH_BUBBLES[
      Phaser.Math.Between(0, CONSTANTS.SPEECH_BUBBLES.length - 1)
    ];
    const text = scene.add.text(x, startY - 36, bubbleText, {
      fontSize: CONSTANTS.BUBBLE_FONT_SIZE,
      fill: '#ffffff',
      backgroundColor: '#333333',
      padding: CONSTANTS.BUBBLE_PADDING,
      wordWrap: { width: CONSTANTS.BUBBLE_WRAP_WIDTH },
    }).setDepth(6).setOrigin(0.5, 1).setAlpha(CONSTANTS.BUBBLE_ALPHA);

    // Pop up, then remain in place until culled off screen by PropSpawner
    scene.tweens.add({
      targets: [sprite, text],
      y: '+=50',
      duration: CONSTANTS.POPUP_RISE_DURATION,
      ease: 'Quad.easeOut',
      onComplete: () => { sprite._active = true; },
    });

    sprite.on('destroy', () => {
      scene.tweens.killTweensOf([sprite, text]);
      if (text.active) text.destroy();
    });

    return sprite;
  }
}
