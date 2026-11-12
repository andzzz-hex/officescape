// Procedural pixel-art office workers.
// A worker is described by a small spec { hair, hairColor, skin, outfit,
// accessory, briefcase } and rendered into a 9-frame texture
// (front/back/side × idle/walkA/walkB). The player and every NPC are
// built by the same code, so customisation options apply to everyone.
import { SKINS, HAIR_STYLES, HAIR_COLORS, OUTFITS, ACCESSORIES } from '../config/themes.js';

export const WORKER_FW = 32;
export const WORKER_FH = 38;

const DIRS = ['front', 'back', 'side'];
const POSES = ['idle', 'walkA', 'walkB'];

// Letters: H hair, S skin, e eye, B shirt, T tie, P trousers, K shoes, C briefcase
const HEADS_FRONT = {
  short: [
    '....HHHHHH......',
    '...HHHHHHHH.....',
    '...HHHHHHHH.....',
    '...HSSSSSSH.....',
    '...HSeSSeSH.....',
    '...HSSSSSSH.....',
    '....SSSSSS......',
  ],
  long: [
    '....HHHHHH......',
    '...HHHHHHHH.....',
    '...HHHHHHHH.....',
    '...HSSSSSSH.....',
    '...HSeSSeSH.....',
    '...HSSSSSSH.....',
    '...HSSSSSSH.....',
  ],
  bun: [
    '......HH........',
    '....HHHHHH......',
    '...HHHHHHHH.....',
    '...HSSSSSSH.....',
    '...HSeSSeSH.....',
    '...HSSSSSSH.....',
    '....SSSSSS......',
  ],
  curly: [
    '...HHHHHHHH.....',
    '..HHHHHHHHHH....',
    '..HHHHHHHHHH....',
    '..HHSSSSSSHH....',
    '..HHSeSSeSHH....',
    '...HSSSSSSH.....',
    '....SSSSSS......',
  ],
  bald: [
    '....SSSSSS......',
    '...SSSSSSSS.....',
    '...SSSSSSSS.....',
    '...SSSSSSSS.....',
    '...SSeSSeSS.....',
    '...SSSSSSSS.....',
    '....SSSSSS......',
  ],
};

// Profile facing right (flipped horizontally for left)
const HEADS_SIDE = {
  short: [
    '.....HHHHH......',
    '....HHHHHHH.....',
    '....HHHHHHH.....',
    '....HHHSSSS.....',
    '....HHHSSeS.....',
    '....HHHSSSS.....',
    '......SSSS......',
  ],
  long: [
    '.....HHHHH......',
    '....HHHHHHH.....',
    '....HHHHHHH.....',
    '....HHHSSSS.....',
    '....HHHSSeS.....',
    '....HHHSSSS.....',
    '....HHSSSS......',
  ],
  bun: [
    '.....HHHHH......',
    '...HHHHHHHH.....',
    '...HHHHHHHH.....',
    '....HHHSSSS.....',
    '....HHHSSeS.....',
    '....HHHSSSS.....',
    '......SSSS......',
  ],
  curly: [
    '....HHHHHHH.....',
    '...HHHHHHHHH....',
    '...HHHHHHHHH....',
    '...HHHHSSSS.....',
    '...HHHHSSeS.....',
    '....HHHSSSS.....',
    '......SSSS......',
  ],
  bald: [
    '.....SSSSS......',
    '....SSSSSSS.....',
    '....SSSSSSS.....',
    '....SSSSSSS.....',
    '....SSSSSeS.....',
    '....SSSSSSS.....',
    '......SSSS......',
  ],
};

const BODY_FRONT = [
  '....BBBBBB......',
  '...BBBBTBBB.....',
  '..SBBBBTBBBS....',
  '..SBBBBTBBBS....',
  '..S.BBBBBB.S....',
  '.CC.PPPPPP......',
  '.CCCPPPPPP......',
];
const BODY_SIDE = [
  '......BBBB......',
  '.....BBBBBB.....',
  '.....BBBBBB.....',
  '.....BBBSBB.....',
  '......BBBB......',
  '......PPPP.CC...',
  '......PPPP.CCC..',
];

const LEGS = {
  idle:  ['.CCC.PP.PP......', '.....PP.PP......', '.....PP.PP......', '.....KK.KK......'],
  walkA: ['.CCC.PPP.PPP....', '....PPP...PPP...', '....PP.....PP...', '....KK.....KK...'],
  walkB: ['.CCC.PPPPPP.....', '.....PPPP.......', '.....PP.PP......', '.....KK.KK......'],
};
const LEGS_SIDE = {
  idle:  ['......PPPP......', '......PPPP......', '......PP.PP.....', '......KK.KK.....'],
  walkA: ['.....PPPPPP.....', '.....PP..PPP....', '....PP.....PP...', '....KK.....KK...'],
  walkB: ['......PPPP......', '......PPP.......', '......PP.P......', '......KK.K......'],
};

function buildFrame(spec, dir, pose) {
  const style = HAIR_STYLES[spec.hair].id;
  const acc = ACCESSORIES[spec.accessory].id;
  const outfit = OUTFITS[spec.outfit];
  const side = dir === 'side';
  const g = [
    ...(side ? HEADS_SIDE : HEADS_FRONT)[style],
    ...(side ? BODY_SIDE : BODY_FRONT),
    ...(side ? LEGS_SIDE : LEGS)[pose],
  ].map((row) => row.split(''));
  const set = (x, y, ch) => { g[y][x] = ch; };
  const swap = (from, to) => g.forEach((row) => row.forEach((ch, x) => { if (ch === from) row[x] = to; }));

  if (dir === 'back') {
    // Facing away: the face becomes hair (or scalp)
    const fill = style === 'bald' ? 'S' : 'H';
    for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) if (g[y][x] === 'S' || g[y][x] === 'e') g[y][x] = fill;
    if (style === 'long') for (let y = 6; y < 9; y++) for (let x = 3; x <= 10; x++) g[y][x] = 'H';
    swap('T', 'B');
  } else if (!side) {
    if (style === 'long') [[3, 7], [10, 7], [3, 8], [10, 8]].forEach(([x, y]) => set(x, y, 'H'));
    if (acc === 'glasses') [3, 4, 5, 8, 9, 10].forEach((x) => set(x, 4, 'G'));
    if (acc === 'shades') for (let x = 3; x <= 10; x++) set(x, 4, 'G');
    if (outfit.collar) { set(6, 7, 'W'); set(7, 7, 'W'); }
    if (!outfit.tie) swap('T', 'B');
  } else {
    if (style === 'long') [[4, 7], [5, 7], [4, 8], [5, 8]].forEach(([x, y]) => set(x, y, 'H'));
    if (acc === 'glasses' || acc === 'shades') [8, 9, 10].forEach((x) => set(x, 4, 'G'));
  }

  if (acc === 'headphones') {
    g[0].forEach((ch, x) => { if (ch !== '.') g[0][x] = 'E'; });
    const cups = side ? [[5, 3], [6, 3], [5, 4], [6, 4]] : [[2, 3], [2, 4], [11, 3], [11, 4]];
    cups.forEach(([x, y]) => set(x, y, 'E'));
  }

  if (outfit.pattern === 'dots') {
    const dots = side ? [[6, 8], [9, 9], [7, 10]] : [[5, 8], [9, 9], [4, 10], [8, 10], [6, 11]];
    dots.forEach(([x, y]) => { if (g[y][x] === 'B') set(x, y, 'X'); });
  } else if (outfit.pattern === 'stripe') {
    g[9].forEach((ch, x) => { if (ch === 'B') g[9][x] = 'X'; });
  }

  if (!spec.briefcase) swap('C', '.');
  return g;
}

const css = (c) => `rgb(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255})`;

// Build (or rebuild) a worker texture + its three walk animations.
export function makeWorkerTexture(scene, key, spec) {
  for (const d of DIRS) {
    const anim = `${key}-walk-${d}`;
    if (scene.anims.exists(anim)) scene.anims.remove(anim);
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);

  const outfit = OUTFITS[spec.outfit];
  const pal = {
    H: HAIR_COLORS[spec.hairColor].c,
    S: SKINS[spec.skin].c,
    e: 0x1d1d1d,
    G: ACCESSORIES[spec.accessory].id === 'shades' ? 0x08080a : 0x1d1d1d,
    E: 0xd94a4a,
    B: outfit.shirt,
    T: outfit.tie || outfit.shirt,
    W: 0xf0f0f0,
    X: outfit.x || outfit.shirt,
    P: outfit.pants,
    K: 0x1a1a1a,
    C: 0x77451f,
  };

  const tex = scene.textures.createCanvas(key, WORKER_FW * 9, WORKER_FH);
  const ctx = tex.getContext();
  let i = 0;
  for (const d of DIRS) {
    for (const p of POSES) {
      const ox = i * WORKER_FW;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(ox + 6, 33, 20, 5);
      ctx.fillRect(ox + 4, 34, 24, 3);
      buildFrame(spec, d, p).forEach((row, y) => row.forEach((ch, x) => {
        if (ch === '.') return;
        ctx.fillStyle = css(pal[ch]);
        ctx.fillRect(ox + x * 2, y * 2, 2, 2);
      }));
      tex.add(`${d}-${p}`, 0, ox, 0, WORKER_FW, WORKER_FH);
      i++;
    }
  }
  tex.refresh();

  for (const d of DIRS) {
    scene.anims.create({
      key: `${key}-walk-${d}`,
      frames: [
        { key, frame: `${d}-walkA` },
        { key, frame: `${d}-idle` },
        { key, frame: `${d}-walkB` },
        { key, frame: `${d}-idle` },
      ],
      frameRate: 10,
      repeat: -1,
    });
  }
}

// Face a sprite along its velocity and play the matching walk cycle.
export function animateWorker(sprite, key, vx, vy, state) {
  if (Math.abs(vx) > 5 || Math.abs(vy) > 5) {
    if (Math.abs(vy) >= Math.abs(vx)) {
      state.facing = vy < 0 ? 'back' : 'front';
      sprite.setFlipX(false);
    } else {
      state.facing = 'side';
      sprite.setFlipX(vx < 0);
    }
    sprite.anims.play(`${key}-walk-${state.facing}`, true);
  } else if (sprite.anims.isPlaying) {
    sprite.anims.stop();
    sprite.setFrame(`${state.facing}-idle`);
  }
}

export const BOSS_SPEC = { hair: 4, hairColor: 4, skin: 1, outfit: 2, accessory: 0, briefcase: true };

export function randomWorkerSpec(rng, dressId, playerSpec) {
  if (dressId === 'clones') return { ...playerSpec, briefcase: false };
  let outfit = rng.int(0, OUTFITS.length - 1);
  if (dressId === 'suits') outfit = rng.pick([0, 2, 2]);
  if (dressId === 'hoodies') outfit = 1;
  return {
    hair: rng.int(0, HAIR_STYLES.length - 1),
    hairColor: rng.int(0, HAIR_COLORS.length - 1),
    skin: rng.int(0, SKINS.length - 1),
    outfit,
    accessory: rng.chance(0.55) ? 0 : rng.int(1, ACCESSORIES.length - 1),
    briefcase: false,
  };
}
