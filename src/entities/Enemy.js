import { ASSETS } from '../config/assets.js';
import { CONSTANTS } from '../config/constants.js';

export class Enemy {
  constructor(scene, group, x, y) {
    this.sprite = group.create(x, y, ASSETS.ENEMY.key);
    this.sprite.setDepth(4);
  }

  // effectiveSpeed is pre-computed by EnemySpawner (ENEMY_SPEED * diff + scrollSpeed)
  update(player, effectiveSpeed) {
    if (!this.sprite.active) return;
    const dx = player.sprite.x - this.sprite.x;
    const dy = player.sprite.y - this.sprite.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    this.sprite.setVelocity((dx / len) * effectiveSpeed, (dy / len) * effectiveSpeed);
  }
}
