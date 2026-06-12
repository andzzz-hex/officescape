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

// ── Popup NPC variants ─────────────────────────────────────────
// Single front-facing frame each; PopUpProp picks one at random.

export const NPC_SPRITES = [
  {
    // Stocky bald boss, navy suit, white shirt
    key: 'npc_boss',
    palette: {
      S: 0xeac08e, N: 0x2e3a55, W: 0xf0f0f0, K: 0x1a1a1a,
    },
    map: [
      '.....SSSS.......',
      '....SSSSSS......',
      '....SSSSSS......',
      '....SSSSSS......',
      '....SSSSSS......',
      '.....SSSS.......',
      '...NNNNNNNN.....',
      '..NNNNWWNNNN....',
      '..NNNNWWNNNN....',
      '..NNNNNNNNNN....',
      '..NNNNNNNNNN....',
      '..NN.NNNN.NN....',
      '..SS.NNNN.SS....',
      '.....NNNN.......',
      '....NNNNNN......',
      '....NN..NN......',
      '....NN..NN......',
      '....KK..KK......',
    ],
  },
  {
    // Colleague with dark bob, burgundy blazer, dark skirt
    key: 'npc_colleague',
    palette: {
      H: 0x3a2a1e, S: 0xeab98e, R: 0x7a2e3e, W: 0xf0f0f0, D: 0x2e2e38, K: 0x1a1a1a,
    },
    map: [
      '....HHHHHH......',
      '...HHHHHHHH.....',
      '...HHHHHHHH.....',
      '...HSSSSSSH.....',
      '...HSSSSSSH.....',
      '...HHSSSSHH.....',
      '....HSSSSH......',
      '....RRRRRR......',
      '...RRRWWRRR.....',
      '..RRRRWWRRRR....',
      '..RRRRRRRRRR....',
      '..R.RRRRRR.R....',
      '..S.RRRRRR.S....',
      '....DDDDDD......',
      '....DDDDDD......',
      '.....SS.SS......',
      '.....SS.SS......',
      '.....KK.KK......',
    ],
  },
  {
    // Blond intern, green sweater, khaki trousers
    key: 'npc_intern',
    palette: {
      Y: 0xc9a14c, S: 0xeab98e, V: 0x3f7a4a, A: 0x9a8a64, K: 0x1a1a1a,
    },
    map: [
      '....YYYYYY......',
      '...YYYYYYYY.....',
      '...YYYYYYYY.....',
      '...YSSSSSSY.....',
      '...YSSSSSSY.....',
      '....SSSSSS......',
      '....SSSSSS......',
      '....VVVVVV......',
      '...VVVVVVVV.....',
      '..VVVVVVVVVV....',
      '..VVVVVVVVVV....',
      '..V.VVVVVV.V....',
      '..S.VVVVVV.S....',
      '....AAAAAA......',
      '....AAAAAA......',
      '....AA..AA......',
      '....AA..AA......',
      '....KK..KK......',
    ],
  },
];
