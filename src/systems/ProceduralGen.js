import Phaser from 'phaser';
import { ASSETS } from '../config/assets.js';
import { CONSTANTS } from '../config/constants.js';

const TILE = 32;

export class ProceduralGen {
  constructor(scene, staticGroup, coffeeGroup) {
    this.scene = scene;
    this.group = staticGroup;
    this._coffeeGroup = coffeeGroup;
    this._generated = new Set();
    this._floorImages = [];
    this.exitSprite = null;
  }

  update(playerY) {
    const currentChunk = Math.floor(-playerY / CONSTANTS.CHUNK_HEIGHT);

    const maxChunk = CONSTANTS.LEVEL_CHUNKS;
    for (let i = currentChunk; i <= Math.min(currentChunk + CONSTANTS.CHUNKS_AHEAD, maxChunk); i++) {
      if (!this._generated.has(i)) this._makeChunk(i);
    }

    for (const ci of this._generated) {
      if (ci < currentChunk - 2 && ci !== maxChunk) this._destroyChunk(ci);
    }
  }

  _makeChunk(index) {
    this._generated.add(index);

    // The exit chunk: just place the exit door, no tiles
    if (index === CONSTANTS.LEVEL_CHUNKS) {
      const exitY = -(index * CONSTANTS.CHUNK_HEIGHT) + CONSTANTS.CHUNK_HEIGHT / 2;
      this.exitSprite = this.scene.physics.add.sprite(
        CONSTANTS.WORLD_WIDTH / 2,
        exitY,
        ASSETS.EXIT_DOOR.key
      );
      this.exitSprite.setDepth(2);
      this.exitSprite.body.setImmovable(true);
      this.exitSprite.body.allowGravity = false;
      return;
    }

    const topY     = -index * CONSTANTS.CHUNK_HEIGHT;
    const cols     = Math.floor(CONSTANTS.WORLD_WIDTH / TILE);
    const rows     = Math.floor(CONSTANTS.CHUNK_HEIGHT / TILE);
    const wallCols = Math.floor(CONSTANTS.WALL_THICKNESS / TILE);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const isWall = col < wallCols || col >= cols - wallCols;
        if (isWall) {
          const sprite = this.group.create(
            col * TILE + TILE / 2,
            topY - row * TILE,
            ASSETS.TILE_WALL.key
          );
          sprite._chunkIndex = index;
        } else {
          const img = this.scene.add.image(
            col * TILE + TILE / 2,
            topY - row * TILE,
            ASSETS.TILE_FLOOR.key
          );
          img._chunkIndex = index;
          this._floorImages.push(img);
        }
      }
    }

    const innerStart = wallCols;
    const innerEnd   = cols - wallCols - 1;
    const propCount  = Phaser.Math.Between(2, 5);
    for (let p = 0; p < propCount; p++) {
      const col = Phaser.Math.Between(innerStart, innerEnd);
      const row = Phaser.Math.Between(1, rows - 2);
      const prop = this.group.create(
        col * TILE + TILE / 2,
        topY - row * TILE,
        ASSETS.PROP_STATIC.key
      );
      prop._chunkIndex = index;
      prop.setDepth(2);
    }

    // Scatter coffee items
    for (let c = 0; c < CONSTANTS.COFFEE_PER_CHUNK; c++) {
      const col = Phaser.Math.Between(innerStart, innerEnd);
      const row = Phaser.Math.Between(1, rows - 2);
      const coffee = this._coffeeGroup.create(
        col * TILE + TILE / 2,
        topY - row * TILE,
        ASSETS.COFFEE.key
      );
      coffee._chunkIndex = index;
      coffee.setDepth(2);
      coffee.body.setImmovable(true);
      coffee.body.allowGravity = false;
    }

    this.group.refresh();
  }

  _destroyChunk(index) {
    this._generated.delete(index);
    this.group.getChildren()
      .filter(c => c._chunkIndex === index)
      .forEach(c => c.destroy());
    this._coffeeGroup.getChildren()
      .filter(c => c._chunkIndex === index)
      .forEach(c => c.destroy());
    this._floorImages = this._floorImages.filter(img => {
      if (img._chunkIndex === index) { img.destroy(); return false; }
      return true;
    });
    this.group.refresh();
  }
}
