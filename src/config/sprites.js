// Pixel-art sprite definitions, drawn at boot from these maps.
// Each character is one pixel; '.' is transparent. Edit freely to restyle,
// or replace entirely by loading a real spritesheet in BootScene.

export const PLAYER_PALETTE = {
  H: 0x5b3a1e, // hair
  S: 0xeab98e, // skin
  G: 0x1d1d1d, // glasses
  B: 0x7fb0e0, // shirt
  T: 0x274a73, // tie
  P: 0x4e525a, // trousers
  K: 0x1a1a1a, // shoes
  C: 0x77451f, // briefcase
};

// Shared leg poses (front/back views)
const LEGS_IDLE = [
  '.CCC.PP.PP......',
  '.....PP.PP......',
  '.....PP.PP......',
  '.....KK.KK......',
];
const LEGS_WALK_A = [
  '.CCC.PPP.PPP....',
  '....PPP...PPP...',
  '....PP.....PP...',
  '....KK.....KK...',
];
const LEGS_WALK_B = [
  '.CCC.PPPPPP.....',
  '.....PPPP.......',
  '.....PP.PP......',
  '.....KK.KK......',
];

// Facing the camera (moving down)
const FRONT_TORSO = [
  '....HHHHHH......',
  '...HHHHHHHH.....',
  '...HHHHHHHH.....',
  '...HSSSSSSH.....',
  '...GGGSSGGG.....',
  '...HSSSSSSH.....',
  '....SSSSSS......',
  '....BBBBBB......',
  '...BBBBTBBB.....',
  '..SBBBBTBBBS....',
  '..SBBBBTBBBS....',
  '..S.BBBBBB.S....',
  '.CC.PPPPPP......',
  '.CCCPPPPPP......',
];

// Facing away (moving up): all hair, no face or tie
const BACK_TORSO = [
  '....HHHHHH......',
  '...HHHHHHHH.....',
  '...HHHHHHHH.....',
  '...HHHHHHHH.....',
  '...HHHHHHHH.....',
  '...HHHHHHHH.....',
  '....SSSSSS......',
  '....BBBBBB......',
  '...BBBBBBBB.....',
  '..SBBBBBBBBS....',
  '..SBBBBBBBBS....',
  '..S.BBBBBB.S....',
  '.CC.PPPPPP......',
  '.CCCPPPPPP......',
];

// Profile facing right (flipped horizontally for left)
const SIDE_TORSO = [
  '.....HHHHH......',
  '....HHHHHHH.....',
  '....HHHHHHH.....',
  '....HHHSSSS.....',
  '....HHHSGGG.....',
  '....HHHSSSS.....',
  '......SSSS......',
  '......BBBB......',
  '.....BBBBBB.....',
  '.....BBBBBB.....',
  '.....BBBBBB.....',
  '......BBBB......',
  '......PPPP.CC...',
  '......PPPP.CCC..',
];
const SIDE_LEGS_IDLE = [
  '......PPPP......',
  '......PPPP......',
  '......PP.PP.....',
  '......KK.KK.....',
];
const SIDE_LEGS_WALK_A = [
  '.....PPPPPP.....',
  '.....PP..PPP....',
  '....PP.....PP...',
  '....KK.....KK...',
];
const SIDE_LEGS_WALK_B = [
  '......PPPP......',
  '......PPP.......',
  '......PP.P......',
  '......KK.K......',
];

export const PLAYER_FRAMES = {
  front: {
    idle:  [...FRONT_TORSO, ...LEGS_IDLE],
    walkA: [...FRONT_TORSO, ...LEGS_WALK_A],
    walkB: [...FRONT_TORSO, ...LEGS_WALK_B],
  },
  back: {
    idle:  [...BACK_TORSO, ...LEGS_IDLE],
    walkA: [...BACK_TORSO, ...LEGS_WALK_A],
    walkB: [...BACK_TORSO, ...LEGS_WALK_B],
  },
  side: {
    idle:  [...SIDE_TORSO, ...SIDE_LEGS_IDLE],
    walkA: [...SIDE_TORSO, ...SIDE_LEGS_WALK_A],
    walkB: [...SIDE_TORSO, ...SIDE_LEGS_WALK_B],
  },
};

export const PLAYER_SPRITE_SCALE = 2; // 16x18 map -> 32x36 px texture
