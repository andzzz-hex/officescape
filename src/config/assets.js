export const ASSETS = {
  PLAYER:          { key: 'player',           w: 32, h: 36, color: 0x00ff88, custom: true }, // pixel-art sprite, see sprites.js
  ENEMY:           { key: 'enemy',            w: 28, h: 28, color: 0xff3333 },
  PROP_PROJECTILE: { key: 'prop_projectile',  w: 20, h: 20, color: 0xff8800 },
  PROP_POPUP:      { key: 'prop_popup',       w: 28, h: 36, color: 0xff00ff },
  TILE_WALL:       { key: 'tile_wall',        w: 32, h: 32, color: 0x446688 },
  TILE_FLOOR:      { key: 'tile_floor',       w: 64, h: 64, color: 0x334455, pattern: 'carpet' },
  COFFEE:          { key: 'coffee',           w: 16, h: 16, color: 0x8b4513 },
  EXIT_DOOR:       { key: 'exit_door',        w: 48, h: 64, color: 0x00aaff },

  // Office furniture (grey obstacles, varied footprints)
  FURN_CUBICLE:    { key: 'furn_cubicle',     w: 96, h: 96, color: 0x9aa0a6 },
  FURN_DESK:       { key: 'furn_desk',        w: 80, h: 40, color: 0x8a9096 },
  FURN_CHAIR:      { key: 'furn_chair',       w: 28, h: 28, color: 0x767f88 },
  FURN_PRINTER:    { key: 'furn_printer',     w: 44, h: 52, color: 0x646e78 },
};

export const FURNITURE = [
  ASSETS.FURN_CUBICLE,
  ASSETS.FURN_DESK,
  ASSETS.FURN_CHAIR,
  ASSETS.FURN_PRINTER,
];
