import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy.js';
import { CONSTANTS } from '../config/constants.js';

export class EnemySpawner {
  constructor(scene, group, diffMultiplier = 1, procGen = null) {
    this.scene = scene;
    this.group = group;
    this._diffMultiplier = diffMultiplier;
    this._procGen = procGen;
    this._enemies = [];

    scene.time.addEvent({
      delay: CONSTANTS.ENEMY_SPAWN_INTERVAL,
      loop: true,
      callback: this._spawnWave,
      callbackScope: this,
    });
  }

  _spawnWave() {
    const cam = this.scene.cameras.main;
    const spawnY = cam.scrollY + cam.height + 30;
    let innerLeft  = CONSTANTS.WALL_THICKNESS + 20;
    let innerRight = CONSTANTS.WORLD_WIDTH - CONSTANTS.WALL_THICKNESS - 20;
    if (this._procGen) {
      const c = this._procGen.corridorAt(spawnY);
      innerLeft  = c.leftX + 20;
      innerRight = c.rightX - 20;
    }

    for (let i = 0; i < CONSTANTS.ENEMY_WAVE_SIZE; i++) {
      const x = Phaser.Math.Between(innerLeft, innerRight);
      const e = new Enemy(this.scene, this.group, x, spawnY);
      this._enemies.push(e);
    }
  }

  update(player, scrollSpeed) {
    const cam = this.scene.cameras.main;
    const cullY = cam.scrollY + cam.height + 200;
    // Enemies pick up the pace as the player progresses through the level
    const progress = Phaser.Math.Clamp(
      -player.sprite.y / (CONSTANTS.LEVEL_CHUNKS * CONSTANTS.CHUNK_HEIGHT), 0, 1
    );
    const effectiveSpeed =
      CONSTANTS.ENEMY_SPEED * this._diffMultiplier * (1 + CONSTANTS.ENEMY_LEVEL_RAMP * progress)
      + scrollSpeed * CONSTANTS.ENEMY_SCROLL_FACTOR;

    this._enemies = this._enemies.filter(e => {
      if (!e.sprite.active) return false;
      if (e.sprite.y > cullY) { e.sprite.destroy(); return false; }
      e.update(player, effectiveSpeed);
      return true;
    });
  }
}
