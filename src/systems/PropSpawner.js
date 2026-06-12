import { ProjectileProp } from '../entities/props/ProjectileProp.js';
import { PopUpProp } from '../entities/props/PopUpProp.js';
import { CONSTANTS } from '../config/constants.js';

export class PropSpawner {
  constructor(scene, projectileGroup, popupGroup) {
    this.scene = scene;
    this.projectileGroup = projectileGroup;
    this.popupGroup = popupGroup;

    const innerLeft  = CONSTANTS.WALL_THICKNESS + 20;
    const innerRight = CONSTANTS.WORLD_WIDTH - CONSTANTS.WALL_THICKNESS - 20;

    scene.time.addEvent({
      delay: CONSTANTS.PROJECTILE_INTERVAL,
      loop: true,
      callback: () => {
        const cam = scene.cameras.main;
        const x = Phaser.Math.Between(innerLeft, innerRight);
        const y = cam.scrollY - 30;
        new ProjectileProp(this.projectileGroup, x, y);
      },
    });

    scene.time.addEvent({
      delay: CONSTANTS.POPUP_INTERVAL,
      loop: true,
      callback: () => {
        const cam = scene.cameras.main;
        const x = Phaser.Math.Between(innerLeft, innerRight);
        const y = cam.scrollY + 80;
        new PopUpProp(scene, this.popupGroup, x, y);
      },
    });
  }

  update() {
    const cam = this.scene.cameras.main;
    const cullBottom = cam.scrollY + cam.height + 60;

    this.projectileGroup.getChildren().forEach(s => {
      if (s.active && s.y > cullBottom) s.destroy();
    });
  }
}
