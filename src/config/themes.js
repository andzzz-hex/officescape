// Office themes + worker customisation options.
// Every texture in the game is painted at boot from these palettes, so a
// new theme is just a new entry here.

// floors: [style, colourA, colourB] — styles: carpet | wood | tile | raised
export const THEMES = [
  {
    id: 'corporate',
    name: 'Corporate Beige',
    tagline: 'Est. 1987. Carpet also est. 1987.',
    void: 0x0b0e14, wall: 0x56667a, wallTop: 0x8b9aab,
    floors: {
      office:  ['carpet', 0x3a4b5e, 0x33445a],
      kitchen: ['tile',   0xc9cdd2, 0xaab0b8],
      server:  ['raised', 0x2a3038, 0x222830],
      exec:    ['wood',   0x7a5a3c, 0x6b4e33],
    },
    desk: 0xc2a878, deskEdge: 0x8f7a52, partition: 0xb3ac94, metal: 0x8a9096,
    dark: 0x2c333d, screen: 0x7fd4ff, plant: 0x3f8a4a, pot: 0x9a5a3a, fabric: 0x4a6d9a,
    ui: { primary: '#00ff88', dim: '#7fb8a0', warn: '#ffcc00', panel: 0x10202a, stroke: 0x00ff88 },
  },
  {
    id: 'startup',
    name: 'Startup Loft',
    tagline: "We're a family. (No dental.)",
    void: 0x15100d, wall: 0x8a4b3a, wallTop: 0xc0705a,
    floors: {
      office:  ['wood',   0xb98a5a, 0xa87a4c],
      kitchen: ['tile',   0xf2efe6, 0x3fb7a6],
      server:  ['raised', 0x2b2f3a, 0x232733],
      exec:    ['carpet', 0x2f6f7a, 0x2a6570],
    },
    desk: 0xf2e6d0, deskEdge: 0xc9b89a, partition: 0x3fb7a6, metal: 0xa3adb8,
    dark: 0x2b2f3a, screen: 0xffd166, plant: 0x4fae5a, pot: 0xf2efe6, fabric: 0xff7a59,
    ui: { primary: '#ff7a59', dim: '#d9a895', warn: '#ffd166', panel: 0x2a1a14, stroke: 0xff7a59 },
  },
  {
    id: 'retro',
    name: "Mainframe '83",
    tagline: 'Y2K compliant since never.',
    void: 0x020603, wall: 0x0f3a1c, wallTop: 0x1f7a3a,
    floors: {
      office:  ['tile',   0x06140a, 0x08190d],
      kitchen: ['tile',   0x0a1f10, 0x06140a],
      server:  ['raised', 0x041008, 0x030c06],
      exec:    ['carpet', 0x0a1f10, 0x0c2413],
    },
    desk: 0x145a2a, deskEdge: 0x2fbf5a, partition: 0x0f4a22, metal: 0x1f7a3a,
    dark: 0x03100a, screen: 0x66ff88, plant: 0x2fbf5a, pot: 0x145a2a, fabric: 0x1f7a3a,
    ui: { primary: '#66ff88', dim: '#2fbf5a', warn: '#d9ff66', panel: 0x04140a, stroke: 0x2fbf5a },
  },
  {
    id: 'bureau',
    name: 'Dept. of Paperwork',
    tagline: 'Please take a number. Any number.',
    void: 0x120d08, wall: 0x6b4a2c, wallTop: 0x94683e,
    floors: {
      office:  ['tile',   0x8a7a52, 0x7d6e48],
      kitchen: ['tile',   0xb5ad8f, 0x8f9a72],
      server:  ['raised', 0x3a3428, 0x30291f],
      exec:    ['carpet', 0x6a2e2e, 0x5e2828],
    },
    desk: 0x7a5232, deskEdge: 0x55381f, partition: 0x7d8a5a, metal: 0x7d8a5a,
    dark: 0x2e2a22, screen: 0xe0b84c, plant: 0x55803a, pot: 0x94683e, fabric: 0x8a5a2e,
    ui: { primary: '#e0b84c', dim: '#b89a6a', warn: '#ff9a4c', panel: 0x221810, stroke: 0xe0b84c },
  },
  {
    id: 'neon',
    name: 'Night Shift',
    tagline: 'Nobody will know you were here.',
    void: 0x05030f, wall: 0x2a1f5a, wallTop: 0x6a4fd8,
    floors: {
      office:  ['carpet', 0x15123a, 0x1a1646],
      kitchen: ['tile',   0x1f1a4a, 0x2a1f5a],
      server:  ['raised', 0x0c0a22, 0x08071a],
      exec:    ['wood',   0x2a1740, 0x331c4d],
    },
    desk: 0x3a2f7a, deskEdge: 0xff4fd8, partition: 0x2a2468, metal: 0x4a4390,
    dark: 0x0c0a22, screen: 0x4ff0ff, plant: 0x3fe0a0, pot: 0xff4fd8, fabric: 0xff4fd8,
    ui: { primary: '#ff4fd8', dim: '#a890e0', warn: '#4ff0ff', panel: 0x140f33, stroke: 0xff4fd8 },
  },
];

// ── Worker customisation ─────────────────────────────────────────────
export const SKINS = [
  { name: 'Porcelain', c: 0xf6d3b3 },
  { name: 'Warm',      c: 0xeab98e },
  { name: 'Tan',       c: 0xc98f62 },
  { name: 'Brown',     c: 0x9a6540 },
  { name: 'Deep',      c: 0x6b432a },
];

export const HAIR_STYLES = [
  { name: 'Regulation', id: 'short' },
  { name: 'Flowing',    id: 'long' },
  { name: 'Top Bun',    id: 'bun' },
  { name: 'Curls',      id: 'curly' },
  { name: 'Aerodynamic', id: 'bald' },
];

export const HAIR_COLORS = [
  { name: 'Brown',  c: 0x5b3a1e },
  { name: 'Black',  c: 0x1e1a1a },
  { name: 'Blond',  c: 0xd9b24c },
  { name: 'Ginger', c: 0xb5522a },
  { name: 'Stress Grey', c: 0xa9a9a9 },
  { name: 'HR Was Notified', c: 0x3fc7d9 },
];

// pattern: 'dots' (speckled) | 'stripe' (reflective band); x = pattern colour
export const OUTFITS = [
  { name: 'Shirt & Tie',   shirt: 0x7fb0e0, tie: 0x274a73, pants: 0x4e525a },
  { name: 'Hoodie',        shirt: 0x5a6675, pants: 0x2f4a78 },
  { name: 'Power Suit',    shirt: 0x2e3a55, tie: 0xc23b3b, collar: true, pants: 0x2e3a55 },
  { name: 'Casual Friday', shirt: 0xe2574c, pattern: 'dots', x: 0xffe08a, pants: 0xc9b28a },
  { name: 'Visionary',     shirt: 0x1c1c1f, pants: 0x3b4a66 },
  { name: 'Hi-Vis',        shirt: 0xe8e337, pattern: 'stripe', x: 0xb8bec6, pants: 0x39424e },
  { name: 'Cardigan',      shirt: 0x8a4b6e, collar: true, pants: 0x4a3b2f },
];

export const ACCESSORIES = [
  { name: 'None',       id: 'none' },
  { name: 'Glasses',    id: 'glasses' },
  { name: 'Headphones', id: 'headphones' },
  { name: 'Shades',     id: 'shades' },
];

// How the coworkers dress (affects every generated NPC)
export const DRESS_CODES = [
  { name: 'Anything Goes',   id: 'any' },
  { name: 'Strictly Suits',  id: 'suits' },
  { name: 'Hoodies Only',    id: 'hoodies' },
  { name: 'Everyone Is You', id: 'clones' },
];
