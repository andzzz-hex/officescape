import { ASSETS } from '../../config/assets.js';
import { CONSTANTS } from '../../config/constants.js';

export class ProjectileProp {
  constructor(group, x, y) {
    const sprite = group.create(x, y, ASSETS.PROP_PROJECTILE.key);
    sprite.setVelocityY(CONSTANTS.PROJECTILE_SPEED);
    sprite.setDepth(3);
    return sprite;
  }
}
