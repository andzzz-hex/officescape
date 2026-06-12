import Phaser from 'phaser';
import { ASSETS, FURNITURE } from '../config/assets.js';
import { CONSTANTS } from '../config/constants.js';

const TILE = 32;
const COLS = Math.floor(CONSTANTS.WORLD_WIDTH / TILE);
const ROWS = Math.floor(CONSTANTS.CHUNK_HEIGHT / TILE);

export class ProceduralGen {
  constructor(scene, staticGroup, coffeeGroup, day = 1) {
    this.scene = scene;
    this.group = staticGroup;
    this._coffeeGroup = coffeeGroup;
    this._extraFurniture = Math.min((day - 1) * CONSTANTS.FURNITURE_PER_DAY, 6);
    this._generated = new Set();
    this.exitSprite = null;
  }

  // Corridor centre (in tile columns) for a global tile row. Layered sines
  // keep it smooth, deterministic and independent of chunk generation order.
  _centerCol(row) {
    const amp = COLS / 2 - CONSTANTS.CORRIDOR_HALF_WIDTH - CONSTANTS.WALL_TILES - 1;
    const s = 0.6 * Math.sin(row * 0.035) + 0.4 * Math.sin(row * 0.013 + 2);
    return COLS / 2 + s * amp;
  }

  _corridorEdges(row) {
    const c = this._centerCol(row);
    return {
      left:  Math.round(c - CONSTANTS.CORRIDOR_HALF_WIDTH),
      right: Math.round(c + CONSTANTS.CORRIDOR_HALF_WIDTH),
    };
  }

  // World-space corridor bounds at a given y — used by spawners and player placement.
  corridorAt(y) {
    const row = Math.round(-y / TILE);
    const { left, right } = this._corridorEdges(row);
    return {
      centerX: ((left + right) / 2 + 0.5) * TILE,
      leftX:   left  * TILE + TILE / 2,
      rightX:  right * TILE + TILE / 2,
    };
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

    // The exit chunk: corridor walls continue up to a bright opening that
    // spans the corridor — crossing it ends the day. Nothing beyond it.
    if (index === CONSTANTS.LEVEL_CHUNKS) {
      const midRow = Math.floor(ROWS / 2);
      for (let row = 0; row < midRow; row++) {
        const g = index * ROWS + row;
        const { left, right } = this._corridorEdges(g);
        for (let t = 1; t <= CONSTANTS.WALL_TILES; t++) {
          for (const col of [left - t, right + t]) {
            if (col < 0 || col >= COLS) continue;
            const sprite = this.group.create(col * TILE + TILE / 2, -g * TILE, ASSETS.TILE_WALL.key);
            sprite._chunkIndex = index;
          }
        }
      }

      const gExit = index * ROWS + midRow;
      const { left, right } = this._corridorEdges(gExit);
      const rect = this.scene.add.rectangle(
        ((left + right) / 2 + 0.5) * TILE,
        -gExit * TILE,
        (right - left + 1) * TILE,
        TILE * 2,
        ASSETS.EXIT_DOOR.color,
        0.9
      ).setDepth(2);
      this.scene.physics.add.existing(rect, true);
      this.scene.tweens.add({
        targets: rect, alpha: 0.45, yoyo: true, repeat: -1, duration: 600,
      });
      this.exitSprite = rect;
      this.group.refresh();
      return;
    }

    // Winding corridor walls: WALL_TILES-thick ribbons hugging each edge
    for (let row = 0; row < ROWS; row++) {
      const g = index * ROWS + row;
      const y = -g * TILE;
      const { left, right } = this._corridorEdges(g);
      for (let t = 1; t <= CONSTANTS.WALL_TILES; t++) {
        for (const col of [left - t, right + t]) {
          if (col < 0 || col >= COLS) continue;
          const sprite = this.group.create(col * TILE + TILE / 2, y, ASSETS.TILE_WALL.key);
          sprite._chunkIndex = index;
        }
      }
    }

    // Office furniture obstacles, varied footprints, kept inside the corridor
    const propCount = Phaser.Math.Between(5, 8) + this._extraFurniture;
    for (let p = 0; p < propCount; p++) {
      const f = FURNITURE[Phaser.Math.Between(0, FURNITURE.length - 1)];
      const row = Phaser.Math.Between(1, ROWS - 2);
      const g = index * ROWS + row;
      const { left, right } = this._corridorEdges(g);
      const minX = (left + 1) * TILE + f.w / 2;
      const maxX = right * TILE - f.w / 2;
      if (minX >= maxX) continue;
      const prop = this.group.create(
        Phaser.Math.Between(Math.ceil(minX), Math.floor(maxX)),
        -g * TILE,
        f.key
      );
      prop._chunkIndex = index;
      prop.setDepth(2);
    }

    // Scatter coffee items
    for (let c = 0; c < CONSTANTS.COFFEE_PER_CHUNK; c++) {
      const row = Phaser.Math.Between(1, ROWS - 2);
      const g = index * ROWS + row;
      const { left, right } = this._corridorEdges(g);
      const col = Phaser.Math.Between(left + 1, right - 1);
      const coffee = this._coffeeGroup.create(
        col * TILE + TILE / 2,
        -g * TILE,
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
    this.group.refresh();
  }
}
