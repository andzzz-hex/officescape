import { C } from '../config/constants.js';
import { Sfx } from '../core/audio.js';

export function uiText(scene, x, y, str, size, color, extra = {}) {
  return scene.add.text(x, y, str, { fontSize: `${size}px`, color, fontFamily: C.FONT, ...extra }).setOrigin(0.5);
}

export function makeButton(scene, x, y, label, onClick, opts = {}) {
  const { size = 22, color = '#00ff88', bg = '#003322', padX = 20, padY = 10 } = opts;
  const t = scene.add.text(x, y, label, {
    fontSize: `${size}px`, color, fontFamily: C.FONT, backgroundColor: bg, padding: { x: padX, y: padY },
  }).setOrigin(0.5).setInteractive({ useHandCursor: true });
  t.on('pointerover', () => t.setColor('#ffffff'));
  t.on('pointerout', () => t.setColor(color));
  t.on('pointerdown', () => {
    Sfx.unlock();
    Sfx.play('click');
    onClick();
  });
  return t;
}

export function panel(scene, x, y, w, h, fill, stroke, alpha = 0.92) {
  return scene.add.rectangle(x, y, w, h, fill, alpha).setStrokeStyle(2, stroke, 0.9);
}
