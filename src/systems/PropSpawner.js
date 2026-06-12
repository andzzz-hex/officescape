import { ProjectileProp } from '../entities/props/ProjectileProp.js';
import { PopUpProp } from '../entities/props/PopUpProp.js';
import { CONSTANTS } from '../config/constants.js';

export class PropSpawner {
  constructor(scene, projectileGroup, popupGroup, procGen = null, day = 1) {
    this.scene = scene;
    this.projectileGroup = projectileGroup;
    this.popupGroup = popupGroup;
    this._procGen = procGen;

    // More popup NPCs each day: interval shrinks per day, clamped
    const popupInterval = Math.max(
      CONSTANTS.POPUP_INTERVAL_MIN,
      CONSTANTS.POPUP_INTERVAL * Math.pow(CONSTANTS.POPUP_INTERVAL_DAY_FACTOR, day - 1)
    );

    scene.time.addEvent({
      delay: CONSTANTS.PROJECTILE_INTERVAL,
      loop: true,
      callback: () => {
        const cam = scene.cameras.main;
        const y = cam.scrollY - 30;
        const [left, right] = this._spawnRange(y);
        new ProjectileProp(this.projectileGroup, Phaser.Math.Between(left, right), y);
      },
    });

    scene.time.addEvent({
      delay: popupInterval,
      loop: true,
      callback: () => {
        const cam = scene.cameras.main;
        const y = cam.scrollY + 80;
        const [left, right] = this._spawnRange(y);
        new PopUpProp(scene, this.popupGroup, Phaser.Math.Between(left, right), y);
      },
    });
  }

  _spawnRange(y) {
    if (this._procGen) {
      const c = this._procGen.corridorAt(y);
      return [c.leftX + 20, c.rightX - 20];
    }
    return [
      CONSTANTS.WALL_THICKNESS + 20,
      CONSTANTS.WORLD_WIDTH - CONSTANTS.WALL_THICKNESS - 20,
    ];
  }

  update() {
    const cam = this.scene.cameras.main;
    const cullBottom = cam.scrollY + cam.height + 60;

    this.projectileGroup.getChildren().forEach(s => {
      if (s.active && s.y > cullBottom) s.destroy();
    });
    // Popups stay visible until they scroll off the bottom, then go for good
    this.popupGroup.getChildren().forEach(s => {
      if (s.active && s.y > cullBottom) s.destroy();
    });
  }
}
