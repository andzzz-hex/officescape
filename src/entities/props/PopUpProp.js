import Phaser from 'phaser';
import { ASSETS } from '../../config/assets.js';
import { CONSTANTS } from '../../config/constants.js';

export class PopUpProp {
  constructor(scene, group, x, y) {
    const startY = y - 50;
    const sprite = group.create(x, startY, ASSETS.PROP_POPUP.key);
    sprite.setDepth(3);
    sprite._active = false;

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

    // Tween sprite and text down together (relative +50)
    scene.tweens.add({
      targets: [sprite, text],
      y: '+=50',
      duration: CONSTANTS.POPUP_RISE_DURATION,
      ease: 'Quad.easeOut',
      onComplete: () => {
        sprite._active = true;
        scene.time.delayedCall(CONSTANTS.POPUP_HOLD_DURATION, () => {
          sprite._active = false;
          if (!sprite.active) return;
          scene.tweens.add({
            targets: [sprite, text],
            y: '-=50',
            duration: CONSTANTS.POPUP_RISE_DURATION,
            ease: 'Quad.easeIn',
            onComplete: () => {
              if (sprite.active) sprite.destroy();
              if (text.active) text.destroy();
            },
          });
        });
      },
    });

    sprite.on('destroy', () => { if (text.active) text.destroy(); });

    return sprite;
  }
}
