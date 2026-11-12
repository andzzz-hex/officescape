// Procedural textures: floors, walls, furniture and items, all painted
// from the active theme's palette. Art is drawn in 2x2 "art pixels".
import { RNG, clamp } from '../core/rng.js';
import { C } from '../config/constants.js';

// Furniture footprints in tiles (tile-aligned so level generation can
// reason about walkability on a grid).
export const FURN = {
  desk:    { tw: 2, th: 1 },
  cubicle: { tw: 2, th: 2 },
  copier:  { tw: 2, th: 1 },
  plant:   { tw: 1, th: 1 },
  cooler:  { tw: 1, th: 1 },
  cabinet: { tw: 1, th: 1 },
  rack:    { tw: 1, th: 2 },
  table:   { tw: 3, th: 2 },
  couch:   { tw: 2, th: 1 },
  vending: { tw: 1, th: 1 },
  counter: { tw: 3, th: 1 },
  bigdesk: { tw: 3, th: 1 },
  beanbag: { tw: 1, th: 1 },
};

const css = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

export const shade = (c, f) => {
  const ch = (s) => clamp(Math.round(((c >> s) & 255) * f), 0, 255);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

// Create a canvas texture; `draw` receives p(colour, x, y, w, h, alpha) in art pixels.
function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  const p = (c, x, y, pw = 1, ph = 1, a = 1) => {
    ctx.fillStyle = css(c, a);
    ctx.fillRect(x * 2, y * 2, pw * 2, ph * 2);
  };
  p.clear = (x, y, pw = 1, ph = 1) => ctx.clearRect(x * 2, y * 2, pw * 2, ph * 2);
  draw(p, ctx);
  t.refresh();
}

function floor(scene, key, [style, a, b]) {
  tex(scene, key, 64, 64, (p) => {
    const r = new RNG(7);
    p(a, 0, 0, 32, 32);
    if (style === 'carpet') {
      p(b, 16, 0, 16, 16);
      p(b, 0, 16, 16, 16);
      for (let i = 0; i < 120; i++) p(r.chance(0.5) ? shade(a, 1.18) : shade(a, 0.8), r.int(0, 31), r.int(0, 31), 1, 1, 0.7);
    } else if (style === 'wood') {
      for (let y = 0; y < 32; y += 4) {
        p((y / 4) % 2 ? b : a, 0, y, 32, 4);
        p(shade(b, 0.78), 0, y + 3, 32, 1, 0.7);
        p(shade(b, 0.7), (y * 7 + 5) % 32, y, 1, 3);
      }
    } else if (style === 'tile') {
      p(b, 16, 0, 16, 16);
      p(b, 0, 16, 16, 16);
      for (const k of [0, 16]) {
        p(shade(a, 0.7), 0, k, 32, 1, 0.5);
        p(shade(a, 0.7), k, 0, 1, 32, 0.5);
      }
    } else { // raised floor panels
      for (const x of [0, 16]) for (const y of [0, 16]) {
        p(b, x + 1, y + 1, 14, 14);
        p(shade(a, 1.7), x + 2, y + 2);
        p(shade(a, 1.7), x + 13, y + 13);
      }
    }
  });
}

export function buildThemeTextures(scene, T) {
  for (const [name, def] of Object.entries(T.floors)) floor(scene, `floor_${name}`, def);

  tex(scene, 'wall', 32, 32, (p) => {
    p(T.wall, 0, 0, 16, 16);
    p(T.wallTop, 0, 0, 16, 3);
    p(shade(T.wall, 0.7), 0, 15, 16, 1);
    p(shade(T.wall, 0.82), 7, 3, 1, 12);
    p(shade(T.wall, 1.12), 0, 3, 16, 1);
  });

  const officeFloor = shade(T.floors.office[1], 0.85);
  const hi = (c) => shade(c, 1.2);
  const lo = (c) => shade(c, 0.75);

  const furn = {
    desk: (p) => {
      p(T.deskEdge, 0, 1, 32, 14); p(T.desk, 1, 2, 30, 11);
      p(T.dark, 11, 3, 10, 5); p(T.screen, 12, 4, 8, 3); p(T.dark, 15, 8, 2, 1);
      p(hi(T.metal), 11, 10, 10, 2);
      p(0xffffff, 25, 9, 3, 3); p(0x6b3e1e, 26, 10, 1, 1);
      p(0xf4f1e4, 3, 7, 5, 5); p(0xffe066, 4, 4, 2, 2);
    },
    cubicle: (p) => {
      p(lo(T.partition), 0, 0, 32, 32); p(T.partition, 1, 1, 30, 31); p(hi(T.partition), 0, 0, 32, 2);
      p(officeFloor, 3, 3, 26, 29);
      p(T.deskEdge, 3, 3, 26, 9); p(T.desk, 4, 4, 24, 7);
      p(T.dark, 11, 4, 10, 5); p(T.screen, 12, 5, 8, 3);
      p(hi(T.metal), 12, 10, 8, 1);
      p(0xffe066, 5, 5, 2, 2); p(0xff8fb0, 24, 6, 2, 2); p(0xf4f1e4, 23, 9, 4, 2);
      p(T.dark, 11, 17, 10, 10); p(T.fabric, 12, 19, 8, 7); p(hi(T.dark), 12, 17, 8, 2);
    },
    copier: (p) => {
      p(lo(T.metal), 0, 1, 32, 15); p(hi(T.metal), 1, 2, 30, 12);
      p(T.dark, 3, 4, 16, 8); p(lo(T.metal), 4, 5, 14, 6);
      p(T.dark, 21, 4, 8, 3); p(T.screen, 22, 5, 3, 1); p(0x55ff77, 27, 5, 1, 1); p(0xff5555, 27, 9, 1, 1);
      p(0xffffff, 21, 10, 8, 3); p(0xc9d2dc, 21, 12, 8, 1);
    },
    plant: (p) => {
      p(lo(T.pot), 5, 10, 6, 5); p(T.pot, 4, 9, 8, 2);
      p(T.plant, 3, 3, 10, 6); p(hi(T.plant), 5, 1, 6, 4); p(T.plant, 1, 5, 3, 3); p(T.plant, 12, 5, 3, 3);
      p(lo(T.plant), 7, 5, 2, 4); p(hi(T.plant), 4, 4, 2, 1); p(hi(T.plant), 10, 6, 2, 1);
    },
    cooler: (p) => {
      p(0xdfe6ee, 4, 7, 8, 8); p(0xb8c2cc, 4, 14, 8, 1);
      p(0x7fc8ff, 5, 1, 6, 6); p(0xbfe4ff, 6, 2, 2, 3); p(0x5aa8e0, 5, 6, 6, 1);
      p(0x3b82d9, 5, 9, 2, 1); p(0xd94a4a, 9, 9, 2, 1);
    },
    cabinet: (p) => {
      p(lo(T.metal), 2, 1, 12, 14); p(T.metal, 3, 2, 10, 12);
      for (const y of [2, 6, 10]) { p(lo(T.metal), 3, y + 3, 10, 1); p(0xf4f1e4, 6, y + 1, 4, 1); }
    },
    rack: (p) => {
      p(0x0d1016, 1, 1, 14, 30); p(0x1b2029, 2, 2, 12, 28);
      const r = new RNG(11);
      for (let y = 3; y < 29; y += 3) {
        p(0x0d1016, 3, y, 10, 2);
        p(r.chance(0.7) ? 0x4dff7a : 0xffb347, 4, y, 1, 1);
        p(r.chance(0.5) ? 0x4dff7a : 0x39424e, 6, y, 1, 1);
        p(T.screen, 10, y, 2, 1, 0.8);
      }
    },
    table: (p) => {
      for (const x of [6, 20, 34]) { p(T.dark, x, 0, 8, 6); p(T.dark, x, 26, 8, 6); p(T.fabric, x + 1, 1, 6, 3); p(T.fabric, x + 1, 28, 6, 3); }
      p(T.deskEdge, 2, 5, 44, 22); p(T.desk, 3, 6, 42, 19);
      p(0xf4f1e4, 8, 9, 5, 6); p(0xf4f1e4, 30, 14, 5, 6); p(T.dark, 18, 11, 9, 6); p(T.screen, 19, 12, 7, 3);
      p(0xffffff, 38, 9, 3, 3); p(0x6b3e1e, 39, 10, 1, 1);
    },
    couch: (p) => {
      p(lo(T.fabric), 0, 2, 32, 13); p(T.fabric, 2, 6, 28, 8); p(hi(T.fabric), 2, 6, 13, 7); p(hi(T.fabric), 17, 6, 13, 7);
      p(lo(T.fabric), 0, 2, 32, 4);
    },
    vending: (p) => {
      p(0x8a1f2a, 1, 0, 14, 16); p(0xc23b3b, 2, 1, 12, 14);
      p(0x10141c, 3, 2, 7, 9);
      const r = new RNG(5);
      for (let y = 3; y < 10; y += 2) for (let x = 4; x < 9; x += 2) p(r.pick([0xffd166, 0x4dc3ff, 0x7dff8a, 0xff8fb0]), x, y);
      p(0x2a2a30, 11, 3, 2, 5); p(0x10141c, 4, 12, 6, 2);
    },
    counter: (p) => {
      p(lo(T.metal), 0, 1, 48, 15); p(0xe6e9ee, 1, 2, 46, 12);
      p(0xb8c2cc, 4, 4, 10, 8); p(0x8a9096, 5, 5, 8, 6); p(0x5a6068, 8, 3, 2, 2);
      p(0x2a2a30, 19, 3, 12, 9); p(0x10141c, 20, 4, 7, 6); p(0x55ff77, 29, 5, 1, 1);
      p(0x1c1c1f, 36, 3, 8, 10); p(0xd94a4a, 37, 4, 2, 1); p(0x6b3e1e, 38, 8, 4, 4); p(0xffffff, 38, 7, 4, 1);
    },
    bigdesk: (p) => {
      p(lo(T.deskEdge), 0, 1, 48, 15); p(shade(T.desk, 0.8), 1, 2, 46, 12); p(shade(T.desk, 0.9), 1, 2, 46, 2);
      p(T.dark, 17, 3, 14, 6); p(T.screen, 18, 4, 12, 4); p(T.dark, 23, 9, 2, 1);
      p(0xe0b84c, 5, 10, 8, 2); p(0x1a1a1a, 6, 11, 6, 1, 0.3);
      p(0x2a2a30, 39, 5, 2, 6); p(0xffe9a8, 37, 3, 6, 3);
      p(0xf4f1e4, 33, 9, 4, 4);
    },
    beanbag: (p) => {
      p(lo(T.fabric), 2, 4, 12, 11); p(T.fabric, 3, 3, 10, 11); p(hi(T.fabric), 5, 4, 5, 4); p(lo(T.fabric), 6, 9, 5, 2);
    },
  };
  for (const [name, f] of Object.entries(FURN)) {
    tex(scene, `f_${name}`, f.tw * C.TILE, f.th * C.TILE, furn[name]);
  }

  // Themed moving hazards + the way out
  tex(scene, 'rollchair', 28, 28, (p) => {
    for (const [x, y] of [[0, 0], [12, 0], [0, 12], [12, 12]]) p(0x111111, x, y, 2, 2);
    p(T.dark, 2, 2, 10, 10); p(T.fabric, 3, 5, 8, 6); p(hi(T.dark), 3, 2, 8, 2);
  });
  tex(scene, 'elevator', 96, 64, (p) => {
    p(lo(T.metal), 0, 0, 48, 32); p(T.metal, 1, 1, 46, 31);
    p(0x15181f, 3, 5, 42, 27);
    p(hi(T.metal), 4, 6, 19, 26); p(hi(T.metal), 25, 6, 19, 26);
    p(T.metal, 21, 6, 2, 26); p(T.metal, 25, 6, 2, 26);
    p(0x0a0c10, 18, 1, 12, 3); p(0x55ff77, 23, 2, 2, 1); p(0x55ff77, 22, 3, 4, 1, 0.6);
  });
}

// Theme-independent sprites (items, projectiles, effects).
export function buildCommonTextures(scene) {
  tex(scene, 'px', 4, 4, (p) => p(0xffffff, 0, 0, 2, 2));

  tex(scene, 'coffee', 16, 18, (p) => {
    p(0xffffff, 3, 0, 1, 1, 0.7); p(0xffffff, 5, 1, 1, 1, 0.5);
    p(0x3a2a1e, 0, 2, 8, 2); p(0xf4f1e4, 1, 4, 6, 5); p(0xb5793c, 1, 5, 6, 2);
  });
  tex(scene, 'donut', 18, 18, (p) => {
    p(0xc47a3a, 2, 0, 5, 9); p(0xc47a3a, 0, 2, 9, 5); p(0xd98a4c, 1, 1, 7, 7);
    p(0xff7ab8, 2, 1, 5, 2); p(0xff7ab8, 1, 2, 7, 3);
    p.clear(3, 3, 3, 3);
    p(0xffffff, 2, 2); p(0x66ddff, 6, 3); p(0xffe066, 5, 1); p(0xffffff, 6, 5);
  });
  tex(scene, 'note', 14, 14, (p) => {
    p(0xffe066, 0, 0, 7, 7); p(0xe6c84a, 0, 6, 7, 1); p(0xcaa93a, 5, 5, 2, 2);
    p(0x9a8a3a, 1, 2, 4, 1, 0.7); p(0x9a8a3a, 1, 4, 3, 1, 0.7);
  });
  tex(scene, 'file', 16, 20, (p) => {
    p(0xffffff, 0, 0, 8, 10); p(0xc9d2dc, 6, 0, 2, 2); p(0x9aa3ad, 0, 9, 8, 1);
    p(0x9aa3ad, 1, 2, 4, 1); p(0x9aa3ad, 1, 4, 5, 1); p(0x2e9a5a, 0, 6, 8, 3); p(0xffffff, 2, 7, 4, 1);
  });
  tex(scene, 'headphones', 20, 18, (p) => {
    p(0x2a2a30, 2, 0, 6, 1); p(0x2a2a30, 1, 1, 1, 3); p(0x2a2a30, 8, 1, 1, 3);
    p(0xd94a4a, 0, 4, 3, 5); p(0xd94a4a, 7, 4, 3, 5); p(0xff8a8a, 1, 5, 1, 2); p(0xff8a8a, 8, 5, 1, 2);
  });
  tex(scene, 'stapler', 22, 12, (p) => {
    p(0xd42a2a, 0, 0, 10, 3); p(0xff6a6a, 1, 0, 6, 1); p(0xa01e1e, 0, 3, 11, 1); p(0x2a2a30, 0, 4, 11, 2);
  });
  tex(scene, 'email', 22, 16, (p) => {
    p(0x9aa3ad, 0, 0, 11, 8); p(0xf4f1e4, 1, 1, 9, 6);
    [[1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 4], [7, 3], [8, 2], [9, 1]].forEach(([x, y]) => p(0x9aa3ad, x, y));
    p(0xff3b3b, 8, 5, 2, 2);
  });
  tex(scene, 'paper', 12, 12, (p) => {
    p(0xffffff, 1, 0, 4, 6); p(0xffffff, 0, 1, 6, 4); p(0xc9d2dc, 2, 2, 2, 1); p(0xc9d2dc, 1, 4, 3, 1);
  });
  tex(scene, 'puddle', 48, 24, (p) => {
    p(0x6fc3ff, 3, 1, 18, 10, 0.4); p(0x6fc3ff, 1, 3, 22, 6, 0.4); p(0xffffff, 6, 3, 5, 1, 0.5); p(0xffffff, 14, 7, 3, 1, 0.35);
  });
  tex(scene, 'sign', 14, 20, (p) => {
    p(0xffd21e, 1, 0, 5, 9); p(0xe0b000, 0, 8, 2, 2); p(0xe0b000, 5, 8, 2, 2);
    p(0x1a1a1a, 3, 2, 1, 4); p(0x1a1a1a, 3, 7, 1, 1);
  });
  tex(scene, 'exclaim', 8, 18, (p) => {
    p(0xffd21e, 0, 0, 4, 6); p(0xffd21e, 1, 6, 2, 1); p(0xffd21e, 1, 8, 2, 1);
  });

  // Soft radial glow (meeting vortex, pickups) — tinted at runtime
  gradient(scene, 'aura', 128, 128, 64, 64, 4, 64, [[0, 'rgba(255,255,255,0.5)'], [0.6, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]);
  // Darkness with a pool of light around the player (who sits below centre)
  gradient(scene, 'darkness', C.W, C.H, C.W / 2, C.H / 2 + 130, 50, 300, [[0, 'rgba(0,0,8,0)'], [0.55, 'rgba(0,0,8,0.6)'], [1, 'rgba(0,0,8,0.95)']]);
}

function gradient(scene, key, w, h, cx, cy, r0, r1, stops) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  t.refresh();
}
