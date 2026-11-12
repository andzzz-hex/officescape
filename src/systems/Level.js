// Procedural office floors.
//
// generateLevel() builds a whole day as pure data from a seed: a chain of
// themed zones (cubicle farm, break room, server room…) joined by winding
// hallways, with tile-aligned furniture, hazards, coworkers and pickups.
// Every zone is flood-filled to guarantee a walkable route; if furniture
// blocks it, a path is carved.
//
// Level instantiates that data lazily in chunks around the player.
import { C } from '../config/constants.js';
import { RNG, clamp } from '../core/rng.js';
import { FURN } from '../gfx/textures.js';

const T = C.TILE;
const CH = C.CHUNK_ROWS;
const W = C.WALL_TILES;

export const colX = (c) => c * T + T / 2;
export const rowY = (r) => -r * T;
export const yToRow = (y) => Math.round(-y / T);

export const ZONES = {
  start:    { name: 'Your Desk',       floor: 'office',  len: [7, 7],   half: 4 },
  hallway:  { name: 'Hallway',         floor: 'office',  len: [8, 13],  half: 3, wander: true },
  cubicles: { name: 'Cubicle Farm',    floor: 'office',  len: [24, 32], half: 6 },
  openplan: { name: 'Open-Plan Zone',  floor: 'office',  len: [22, 30], half: 6 },
  meeting:  { name: 'Meeting Row',     floor: 'office',  len: [19, 26], half: 4 },
  kitchen:  { name: 'Break Room',      floor: 'kitchen', len: [15, 20], half: 5 },
  server:   { name: 'Server Room',     floor: 'server',  len: [19, 26], half: 5 },
  copy:     { name: 'Copy Room',       floor: 'office',  len: [16, 21], half: 4 },
  exec:     { name: 'Executive Wing',  floor: 'exec',    len: [19, 24], half: 5 },
  elevator: { name: 'Elevator Lobby',  floor: 'exec',    len: [7, 7],   half: 3 },
};

export function generateLevel(day, seed, mods) {
  const rng = new RNG(seed);
  const L = { day, rows: [], zones: [], obstacles: [], pickups: [], hazards: [], exit: null };
  const occ = new Set();
  const key = (c, r) => r * 64 + c;
  let center = C.COLS / 2;

  const inRow = (c, r) => { const row = L.rows[r]; return !!row && c >= row.l && c <= row.r; };
  const free = (c, r) => inRow(c, r) && !occ.has(key(c, r));

  // Place furniture with its bottom-left tile at (c, r); null if it doesn't fit
  const place = (name, c, r) => {
    const f = FURN[name];
    for (let dy = 0; dy < f.th; dy++) for (let dx = 0; dx < f.tw; dx++) if (!free(c + dx, r + dy)) return null;
    for (let dy = 0; dy < f.th; dy++) for (let dx = 0; dx < f.tw; dx++) occ.add(key(c + dx, r + dy));
    const ob = { key: `f_${name}`, c, r, tw: f.tw, th: f.th, x: (c + f.tw / 2) * T, y: -(r + (f.th - 1) / 2) * T, haz: null };
    L.obstacles.push(ob);
    return ob;
  };
  const removeOb = (ob) => {
    for (let dy = 0; dy < ob.th; dy++) for (let dx = 0; dx < ob.tw; dx++) occ.delete(key(ob.c + dx, ob.r + dy));
    L.obstacles.splice(L.obstacles.indexOf(ob), 1);
    if (ob.haz) L.hazards.splice(L.hazards.indexOf(ob.haz), 1);
  };
  const obAt = (c, r) => L.obstacles.find((o) => c >= o.c && c < o.c + o.tw && r >= o.r && r < o.r + o.th);
  const hazard = (type, x, y, extra = {}) => {
    const h = { type, x, y, r: yToRow(y), ...extra };
    L.hazards.push(h);
    return h;
  };

  const addZone = (type) => {
    const def = ZONES[type];
    const len = rng.int(def.len[0], def.len[1]);
    const r0 = L.rows.length;
    const zi = L.zones.length;
    let c = center;
    const target = def.wander ? clamp(center + rng.int(-6, 6), 11, C.COLS - 12) : center;
    for (let i = 0; i < len; i++) {
      if (def.wander && i > 0 && i < len - 1) {
        const want = center + (target - center) * (i / (len - 2));
        if (Math.abs(want - c) >= 1) c += Math.sign(want - c);
      }
      L.rows.push({ l: c - def.half, r: c + def.half, floor: def.floor, zone: zi });
    }
    center = c;
    const z = { type, name: def.name, r0, r1: r0 + len - 1, len, l: c - def.half, r: c + def.half, cx: c };
    L.zones.push(z);
    return z;
  };

  // ── Zone furnishers (first and last row of each zone always stay clear) ──
  const build = {
    start(z) {
      place('desk', z.l, z.r0 + 3);
      place('plant', z.r, z.r0 + 1);
      place('cabinet', z.r, z.r0 + 4);
    },

    elevator(z) {
      place('plant', z.l, z.r1 - 1);
      place('plant', z.r, z.r1 - 1);
      L.exit = { x: colX(z.cx), y: rowY(z.r1) - 16, r: z.r1 };
    },

    hallway(z) {
      for (let r = z.r0 + 1; r < z.r1; r++) {
        const row = L.rows[r];
        if (rng.chance(0.12)) place(rng.pick(['plant', 'cooler', 'cabinet', 'plant']), rng.chance(0.5) ? row.l : row.r, r);
      }
      const mid = z.r0 + (z.len >> 1);
      if (rng.chance(0.3 * mods.puddles)) hazard('puddle', colX(L.rows[mid].l + rng.int(1, 5)), rowY(mid));
      if (z.len >= 9 && rng.chance(0.3 + day * 0.05)) hazard('roller', colX(L.rows[mid + 1].l + 3), rowY(mid + 1));
    },

    cubicles(z) {
      const slots = [];
      let c = z.l + rng.int(0, 1);
      while (c + 1 <= z.r) {
        slots.push(c);
        c += 2;
        if (slots.length % 2 === 0 || rng.chance(0.25)) c += rng.int(1, 2);
      }
      const popupChance = Math.min(0.75, (0.3 + day * 0.04) * mods.popups);
      for (let r = z.r0 + 2; r + 1 < z.r1; r += 4) {
        for (const s of slots) {
          if (rng.chance(0.68)) {
            const ob = place('cubicle', s, r);
            if (ob && rng.chance(popupChance)) ob.haz = hazard('popup', ob.x, rowY(r) + 30);
          } else if (rng.chance(0.2)) {
            place(rng.pick(['plant', 'cabinet', 'cooler']), s, r);
          }
        }
      }
    },

    openplan(z) {
      for (let r = z.r0 + 2; r < z.r1 - 1; r += rng.int(3, 4)) {
        let c = z.l + rng.int(0, 2);
        while (c + 1 <= z.r) {
          if (rng.chance(0.58)) place('desk', c, r);
          c += 2;
          if (rng.chance(0.3)) c += 1;
        }
        if (rng.chance(0.2 + day * 0.04)) hazard('roller', colX(z.cx), rowY(r - 1));
      }
      for (let i = 0; i < 2; i++) place(rng.pick(['beanbag', 'plant']), rng.int(z.l, z.r), rng.int(z.r0 + 1, z.r1 - 1));
    },

    meeting(z) {
      for (let r = z.r0 + 2; r + 2 < z.r1; r += 6) {
        const left = rng.chance(0.5);
        const ob = place('table', left ? z.l : z.r - 2, r);
        if (ob) ob.haz = hazard('vortex', ob.x, ob.y);
        if (rng.chance(0.6)) place(rng.pick(['plant', 'couch', 'cooler']), left ? z.r - 1 : z.l, r + rng.int(0, 1));
      }
    },

    kitchen(z) {
      place('counter', z.l, z.r1 - 1);
      place('counter', z.r - 2, z.r1 - 1);
      place('vending', z.l, z.r0 + 2);
      place('vending', z.l, z.r0 + 3);
      place('cooler', z.r, z.r0 + 2);
      for (let i = 0, n = rng.int(1, 2); i < n; i++) place('table', rng.int(z.l + 1, z.r - 3), rng.int(z.r0 + 3, z.r1 - 5));
      for (let i = 0, n = Math.round(rng.int(1, 2) * mods.puddles); i < n; i++) {
        hazard('puddle', colX(rng.int(z.l + 1, z.r - 1)), rowY(rng.int(z.r0 + 2, z.r1 - 2)));
      }
    },

    server(z) {
      for (let c = z.l + 1; c < z.r; c += 3) {
        for (let r = z.r0 + 2; r + 1 < z.r1; r += 2) {
          if ((r - z.r0) % 8 >= 6) continue; // cross-aisle
          if (rng.chance(0.68)) place('rack', c, r);
        }
      }
    },

    copy(z) {
      for (let r = z.r0 + 2; r < z.r1 - 1; r += rng.int(4, 5)) {
        const left = rng.chance(0.5);
        const ob = place('copier', left ? z.l : z.r - 1, r);
        if (ob) ob.haz = hazard('copier', ob.x, ob.y, { dir: left ? 1 : -1 });
        if (rng.chance(0.6)) place('cabinet', left ? z.r : z.l, r + 1);
        if (rng.chance(0.2)) place('cabinet', z.cx + rng.int(-1, 1), r + 1);
      }
    },

    exec(z) {
      for (let r = z.r0 + 3; r < z.r1 - 2; r += 6) {
        const ob = place('bigdesk', rng.int(z.l + 1, z.r - 3), r);
        if (ob && rng.chance(Math.min(0.9, 0.55 * mods.managers))) ob.haz = hazard('manager', ob.x, rowY(r + 1));
        place('plant', rng.chance(0.5) ? z.l : z.r, r + rng.int(0, 2));
        if (rng.chance(0.5)) place('couch', rng.chance(0.5) ? z.l : z.r - 1, r + 3);
      }
    },
  };

  // Flood fill of walkable tiles in a zone, starting from its (clear) first row
  const reach = (z) => {
    const seen = new Set();
    const q = [];
    const row0 = L.rows[z.r0];
    for (let c = row0.l; c <= row0.r; c++) if (free(c, z.r0)) { seen.add(key(c, z.r0)); q.push([c, z.r0]); }
    while (q.length) {
      const [c, r] = q.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (nr < z.r0 || nr > z.r1) continue;
        const k = key(nc, nr);
        if (seen.has(k) || !free(nc, nr)) continue;
        seen.add(k);
        q.push([nc, nr]);
      }
    }
    return seen;
  };
  const topReached = (z, seen) => {
    const row = L.rows[z.r1];
    for (let c = row.l; c <= row.r; c++) if (seen.has(key(c, z.r1))) return true;
    return false;
  };

  // Bulldoze a 2-tile-wide wandering path through a blocked zone
  const carve = (z) => {
    let c = (L.rows[z.r0].l + L.rows[z.r0].r) >> 1;
    const clear = (cc, r) => { for (const x of [cc, cc + 1]) { const ob = obAt(x, r); if (ob) removeOb(ob); } };
    for (let r = z.r0; r <= z.r1; r++) {
      const row = L.rows[r];
      c = clamp(c, row.l, row.r - 1);
      clear(c, r);
      if (rng.chance(0.25)) {
        c = clamp(c + rng.pick([-1, 1]), row.l, row.r - 1);
        clear(c, r);
      }
    }
  };

  // Pickups + roaming coworkers, only on tiles the player can actually reach
  const populate = (z, seen) => {
    const cells = [...seen].map((k) => [k % 64, Math.floor(k / 64)]).filter(([, r]) => r > z.r0 && r < z.r1);
    if (!cells.length || z.type === 'elevator') return;
    const used = new Set();
    const takeCell = () => {
      for (let i = 0; i < 12; i++) {
        const cell = rng.pick(cells);
        const k = key(cell[0], cell[1]);
        if (!used.has(k)) { used.add(k); return cell; }
      }
      return null;
    };
    const drop = (type, n = 1) => {
      for (let i = 0; i < n; i++) {
        const cell = takeCell();
        if (cell) L.pickups.push({ type, x: colX(cell[0]), y: rowY(cell[1]), r: cell[1] });
      }
    };
    const npc = (type, n = 1) => {
      for (let i = 0; i < n; i++) {
        const cell = takeCell();
        if (cell) hazard(type, colX(cell[0]), rowY(cell[1]));
      }
    };

    // Breadcrumb trail of sticky notes along a real walkable route
    const starts = cells.filter(([, r]) => r <= z.r0 + 2);
    let [c, r] = starts.length ? rng.pick(starts) : cells[0];
    let run = rng.int(4, 7), gap = 0;
    for (let i = 0; i < z.len * 2 && r < z.r1; i++) {
      if (gap > 0) gap--;
      else {
        if (!used.has(key(c, r))) {
          used.add(key(c, r));
          L.pickups.push({ type: 'note', x: colX(c), y: rowY(r), r });
        }
        if (--run <= 0) { run = rng.int(4, 7); gap = rng.int(2, 4); }
      }
      if (seen.has(key(c, r + 1))) { r++; continue; }
      let found = null;
      for (const d of rng.shuffle([-1, 1])) {
        for (let cc = c + d; seen.has(key(cc, r)); cc += d) {
          if (seen.has(key(cc, r + 1))) { found = cc; break; }
        }
        if (found !== null) break;
      }
      if (found === null) break;
      c = found;
      r++;
    }

    if (z.type === 'start') return;
    if (z.type === 'hallway') {
      if (rng.chance(0.35)) drop(rng.pick(['coffee', 'file']));
      if (rng.chance(Math.min(0.7, (0.15 + day * 0.05) * mods.chatty))) npc('chatter');
      return;
    }

    drop('coffee', z.type === 'kitchen' ? 2 : 1);
    drop('donut', Math.round((z.type === 'kitchen' ? 2 : rng.chance(0.3) ? 1 : 0) * mods.donuts));
    drop('file', Math.round(rng.int(1, 2) * mods.files));
    if (rng.chance(0.16)) drop('headphones');
    if (rng.chance(z.type === 'exec' ? 0.35 : 0.05)) drop('stapler');

    if (z.type !== 'server') {
      npc('chatter', Math.min(4, Math.round((rng.int(0, 1) + Math.min(2, day * 0.4)) * mods.chatty)));
    }
    if (['openplan', 'kitchen', 'copy'].includes(z.type) && rng.chance(Math.min(0.9, (0.25 + day * 0.05) * mods.interns))) {
      npc('intern', mods.interns > 1 ? 2 : 1);
    }
    if (z.type === 'meeting' && day >= 3 && rng.chance(0.3 * mods.managers)) npc('manager');
  };

  // ── Assemble the day ────────────────────────────────────────────────
  const pool = ['cubicles', 'openplan', 'kitchen', 'copy'];
  if (day >= 2) pool.push('meeting', 'server');
  if (day >= 3) pool.push('exec');
  const seq = ['start'];
  let last = null;
  for (let i = 0, rooms = 3 + Math.min(day, 5); i < rooms; i++) {
    let t;
    do { t = rng.pick(pool); } while (t === last);
    last = t;
    seq.push('hallway', t);
  }
  seq.push('hallway', 'elevator');

  for (const type of seq) {
    const z = addZone(type);
    build[type](z);
    let seen = reach(z);
    if (!topReached(z, seen)) {
      carve(z);
      seen = reach(z);
    }
    populate(z, seen);
  }

  // Seconds a brisk walker needs — drives the clock and the boss
  L.par = L.rows.length * Math.max(0.3, 0.46 - 0.015 * day);
  return L;
}

export class Level {
  // hooks: { pickup(p) → object, hazard(h) → object, exit(sprite) }
  constructor(scene, data, hooks) {
    this.scene = scene;
    this.data = data;
    this.hooks = hooks;
    this.total = data.rows.length;
    this.chunks = new Map();
    this.solids = scene.physics.add.staticGroup();
  }

  rowAt(y) { return this.data.rows[clamp(yToRow(y), 0, this.total - 1)]; }
  zoneAt(y) { return this.data.zones[this.rowAt(y).zone]; }

  corridorAt(y) {
    const row = this.rowAt(y);
    return { leftX: row.l * T, rightX: (row.r + 1) * T, centerX: ((row.l + row.r + 1) / 2) * T };
  }

  update(playerY) {
    const pr = yToRow(playerY);
    const lo = Math.floor((pr - 18) / CH);
    const hi = Math.floor((pr + 30) / CH);
    for (let ci = lo; ci <= hi; ci++) if (!this.chunks.has(ci)) this._load(ci);
    for (const ci of [...this.chunks.keys()]) if (ci < lo - 1 || ci > hi + 1) this._unload(ci);
  }

  _wall(c0, c1, r) {
    const w = (c1 - c0 + 1) * T;
    const s = this.scene.add.tileSprite(c0 * T + w / 2, -r * T, w, T, 'wall').setDepth(1);
    this.solids.add(s);
    return s;
  }

  _load(ci) {
    const { scene, data } = this;
    const rows = data.rows;
    const objs = [];
    this.chunks.set(ci, objs);
    const r0 = ci * CH, r1 = r0 + CH - 1;
    const inChunk = (r) => r >= r0 && r <= r1;

    for (let r = r0; r <= r1; r++) {
      if (r < -1 || r > this.total) continue;
      if (r === -1 || r === this.total) { // caps below the start / above the elevator
        const row = rows[r === -1 ? 0 : this.total - 1];
        objs.push(this._wall(row.l - W, row.r + W, r));
        continue;
      }
      const row = rows[r], below = rows[r - 1] || row, above = rows[r + 1] || row;
      const strip = scene.add.tileSprite(row.l * T, -r * T - T / 2, (row.r - row.l + 1) * T, T, `floor_${row.floor}`)
        .setOrigin(0, 0).setDepth(0);
      strip.tilePositionX = (row.l * T) % 64;
      strip.tilePositionY = (((-r * T - T / 2) % 64) + 64) % 64;
      objs.push(strip);
      objs.push(this._wall(Math.min(row.l, below.l, above.l) - W, row.l - 1, r));
      objs.push(this._wall(row.r + 1, Math.max(row.r, below.r, above.r) + W, r));
    }

    for (const ob of data.obstacles) {
      if (!inChunk(ob.r)) continue;
      const s = scene.add.image(ob.x, ob.y, ob.key).setDepth(3);
      this.solids.add(s);
      s.body.setSize(ob.tw * T - 6, ob.th * T - 6);
      objs.push(s);
    }
    for (const p of data.pickups) if (!p.taken && inChunk(p.r)) objs.push(this.hooks.pickup(p));
    for (const h of data.hazards) if (!h.dead && inChunk(h.r)) objs.push(this.hooks.hazard(h));

    if (data.exit && inChunk(data.exit.r)) {
      const s = scene.add.image(data.exit.x, data.exit.y, 'elevator').setDepth(2);
      scene.physics.add.existing(s, true);
      objs.push(s);
      this.hooks.exit(s);
    }
  }

  _unload(ci) {
    for (const o of this.chunks.get(ci)) if (o && o.destroy) o.destroy();
    this.chunks.delete(ci);
  }
}
