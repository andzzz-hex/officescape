import Phaser from 'phaser';
import { CONSTANTS } from '../../config/constants.js';
import { NPC_SPRITES } from '../../config/sprites.js';

export class PopUpProp {
  constructor(scene, group, x, y) {
    const startY = y - 50;
    const variant = NPC_SPRITES[Phaser.Math.Between(0, NPC_SPRITES.length - 1)];
    const sprite = group.create(x, startY, variant.key);
    sprite.setDepth(3);
    sprite._active = false;
    sprite._hit = false;

    const bubbleText = CONSTANTS.SPEECH_BUBBLES[
      Phaser.Math.Between(0, CONSTANTS.SPEECH_BUBBLES.length - 1)
    ];
    const text = scene.add.text(x, startY - 36, bubbleText, {
      fontSize: '9px',
      fill: '#ffffff',
      backgroundColor: '#333333',
      padding: { x: 3, y: 2 },
      wordWrap: { width: 100 },
    }).setDepth(6).setOrigin(0.5, 1);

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
