import { FURNITURE } from '../../config/assets.js';

export class StationaryProp {
  // asset: a FURNITURE entry (cubicle, desk, chair, printer); random if omitted
  constructor(group, x, y, asset = FURNITURE[Math.floor(Math.random() * FURNITURE.length)]) {
    const sprite = group.create(x, y, asset.key);
    sprite.refreshBody();
    return sprite;
  }
}
