import { ASSETS } from '../../config/assets.js';

export class StationaryProp {
  constructor(group, x, y) {
    const sprite = group.create(x, y, ASSETS.PROP_STATIC.key);
    sprite.refreshBody();
    return sprite;
  }
}
