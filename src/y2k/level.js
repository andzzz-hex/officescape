// Day generator: pure data from a seed. A day is a chain of rooms; each room
// is a series of "rows" across three lanes. One lane per row is always
// survivable, and it is always within reach of the previous safe lane.
import { RNG, clamp } from '../core/rng.js';
import { K, isBugged } from './config.js';

const LEN = { start: 3, hallway: [4, 6], elevator: 5, room: [11, 15] }; // in 8 m modules
const KIT = { // block / low / high / full-width
  start: [['desk'], ['boxes'], ['dialogHigh']],
  hallway: [['plant', 'drawer2', 'desk'], ['boxes', 'puddle'], ['dialogHigh', 'ductHigh']],
  cubicles: [['cubicle', 'cubicle', 'desk'], ['drawer', 'boxes'], ['dialogHigh', 'ductHigh']],
  openplan: [['desk', 'lavalamp', 'plant'], ['beanbag', 'cables'], ['dialogHigh']],
  kitchen: [['vending', 'table'], ['puddle', 'boxes'], ['ductHigh', 'dialogHigh']],
  copy: [['copier', 'copier', 'dialogBlock'], ['paperstack', 'boxes'], ['ductHigh', 'dialogHigh']],
  meeting: [['table', 'table', 'plant'], ['beanbag', 'drawer'], ['dialogHigh']],
  server: [['rack', 'rack', 'dialogBlock'], ['cables'], ['ductHigh', 'dialogHigh']],
  exec: [['pillar', 'bigdesk'], ['drawer', 'paperstack'], ['gateHigh']],
};
// Collision boxes: half-width, half-depth, bottom, top
export const BOX = {
  block: { w: 0.95, d: 0.45, y0: 0, y1: 2.6 }, low: { w: 0.9, d: 0.3, y0: 0, y1: 0.55 }, high: { w: 0.98, d: 0.3, y0: 1.08, y1: 3 },
  puddle: { w: 0.8, d: 0.6, y0: 0, y1: 0.12 }, wideLow: { w: 5, d: 0.14, y0: 0, y1: 0.55 }, wideHigh: { w: 5, d: 0.14, y0: 1.15, y1: 3 },
  values: { w: 0.62, d: 0.2, y0: 0, y1: 2.4 },
  person: { w: 0.55, d: 0.35, y0: 0, y1: 1.8 }, email: { w: 0.55, d: 0.3, y0: 0.98, y1: 1.72 }, chair: { w: 0.5, d: 0.4, y0: 0, y1: 1.0 },
};

export function generateDay(day, seed, mods, speed) {
  const r = new RNG(seed);
  const D = { zones: [], items: [], rows: [], length: 0 };
  const bug = isBugged(day);
  const pool = ['cubicles', 'openplan', 'kitchen', 'copy'];
  if (day >= 2) pool.push('meeting', 'server');
  if (day >= 3) pool.push('exec');
  const seq = ['start'];
  let last = null;
  for (let i = 0, n = 3 + Math.min(day, 4); i < n; i++) {
    let t; do { t = r.pick(pool); } while (t === last);
    last = t; seq.push('hallway', t);
  }
  seq.push('hallway', 'elevator');
  for (const type of seq) {
    const l = LEN[type] || LEN.room, m = Array.isArray(l) ? r.int(l[0], l[1]) : l;
    D.zones.push({ type, s0: D.length, s1: D.length + m * K.MODULE });
    D.length += m * K.MODULE;
  }
  // Company events take over a whole room plus the hallway after it
  D.events = [];
  const rooms = D.zones.filter((z) => pool.includes(z.type) && z.type !== 'server');
  const nEvents = (r.chance(0.8) ? 1 : 0) + (r.chance(Math.min(0.6, day * 0.12)) ? 1 : 0);
  for (const z of r.sample(rooms.slice(day === 1 ? 1 : 0), nEvents)) D.events.push({ s0: z.s0, s1: z.s1 + 24, kind: r.int(0, 3) });
  const partying = (s) => D.events.some((e) => s > e.s0 + 6 && s < e.s1);
  const zoneAt = (s) => D.zones.find((z) => s < z.s1) || D.zones.at(-1);
  const put = (type, s, lane, o = {}) => { const it = { type, s, lane, ...o }; D.items.push(it); return it; };

  const end = D.length - LEN.elevator * K.MODULE - 6;
  const gapT = Math.max(0.66, 0.93 - day * 0.035);
  let s = 32, safe = 1, quiet = 0, dry = 0; // dry: party rows since the last billboard

  while (s < end) {
    const z = zoneAt(s), kit = KIT[z.type] || KIT.hallway;
    const v = speed * (1 + K.SPEED_RAMP * (s / D.length));
    let gap = v * gapT * r.range(0.92, 1.25);
    let row = { s, lane: safe, act: 'open' };
    const party = partying(s), pChat = (z.type === 'server' ? 0.06 : 0.17) * mods.chatty, pInt = 0.07 * mods.interns;
    const pAmb = pChat + pInt + (z.type === 'server' ? 0.16 : 0.27) * (0.7 + mods.popups * 0.3);
    const pMan = (z.type === 'exec' ? 0.16 : 0.06) * mods.managers;
    const roll = r.next();
    const values = () => { // one or two lanes of company values, never all three
      const open = clamp(safe + r.pick([-1, 0, 1]), 0, 2), two = r.chance(0.4 + day * 0.03);
      const lanes = [0, 1, 2].filter((l) => l !== open);
      for (const l of two ? lanes : [r.pick(lanes)]) put('values', s, l, { cls: 'values', v: r.int(0, 5) });
      row.lane = open;
    };
    if (quiet > 0 && (party ? dry > 0 || r.chance(0.6) : r.chance(0.045))) {
      values();
    } else if (quiet > 0 && roll < pChat) {
      put('chatter', s, r.int(0, 2)); row.lane = clamp(safe + r.pick([-1, 1]), 0, 2);
    } else if (quiet > 0 && roll < pChat + pInt) {
      put('intern', s, r.int(0, 2), { phase: r.range(0, 6) });
    } else if (quiet > 0 && roll < pAmb) {
      // Someone bursts out of a side door or shoots across on an office chair
      const desks = z.type === 'cubicles' || z.type === 'openplan', sd = r.pick([-1, 1]);
      const amb = (side) => put('ambush', s, 1, { side, kind: desks || r.chance(0.35) ? 'chair' : 'door', bossy: r.chance(Math.min(0.5, (0.12 + day * 0.03) * mods.managers)), v: r.int(0, 5) });
      amb(sd); if (r.chance(Math.min(0.6, day * 0.12))) amb(-sd);
      gap = Math.max(gap, v * 0.85);
    } else if (quiet > 0 && roll < pAmb + pMan && s + 34 < end) {
      s += 24; row.s = s; // clear runway for the charge
      put('manager', s, r.int(0, 2)); gap = Math.max(gap, 13);
    } else if (quiet > 0 && roll < pAmb + pMan + 0.05) {
      put('roller', s, 1, { phase: r.range(0, 6) });
    } else if (r.chance(0.14)) { // full-width: everyone must jump or slide
      const low = r.chance(0.5);
      put(low ? 'cableWide' : 'bannerHigh', s, 1, { cls: low ? 'wideLow' : 'wideHigh' }); row.act = low ? 'low' : 'high';
    } else {
      const next = r.chance(0.3) ? safe : clamp(safe + r.pick([-1, 1]), 0, 2);
      const ease = day === 1 && s < 50;
      const act = ease ? 'open' : r.pick(['open', 'low', 'high']);
      const obstacle = (lane, cls) => {
        let name = r.pick(kit[cls === 'block' ? 0 : cls === 'low' ? 1 : 2]);
        if (name === 'drawer2') name = 'desk';
        if (cls === 'low' && r.chance(Math.min(0.75, (mods.puddles - 1) * 0.25))) name = 'puddle';
        if (cls === 'high' && bug && r.chance(0.6)) name = 'dialogHigh';
        if (cls === 'block' && (bug ? r.chance(0.35) : r.chance(0.06))) name = 'dialogBlock';
        const it = put(name, s, lane, { cls: name === 'puddle' ? 'puddle' : cls, v: r.int(0, 2) });
        if (name === 'cubicle' && r.chance(Math.min(0.8, 0.35 * mods.popups))) it.popup = true;
      };
      if (act !== 'open') obstacle(next, act);
      let blocks = 0;
      for (let l = 0; l < 3; l++) {
        if (l === next) continue;
        const q = r.next(), dens = Math.min(0.96, 0.84 + day * 0.025);
        if (q < dens * 0.72) { obstacle(l, 'block'); blocks++; } else if (q < dens) obstacle(l, r.pick(['low', 'high']));
      }
      if (!blocks && act === 'open') obstacle((next + 1) % 3, 'block');
      row = { s, lane: next, act }; safe = next;
    }
    dry = party && D.items[D.items.length - 1]?.type !== 'values' ? dry + 1 : 0;
    safe = row.lane; quiet++;
    D.rows.push(row.s);

    // Goodies sit mid-gap
    const mid = row.s + gap * 0.5, kitchen = z.type === 'kitchen';
    const g = r.next();
    if (g < 0.05) put('coffee', mid, r.int(0, 2));
    else if (g < 0.05 + (kitchen ? 0.12 : 0.03) * mods.donuts) put('donut', mid, r.int(0, 2));
    else if (g > 1 - 0.09 * mods.files) put('file', mid, r.int(0, 2));
    else if (g > 0.55 && g < 0.578) put('headphones', mid, r.int(0, 2));
    else if (g > 0.5 && g < (z.type === 'exec' ? 0.53 : 0.504)) put('stapler', mid, r.int(0, 2));

    s = row.s + gap;
  }
  D.items.sort((a, b) => a.s - b.s);
  D.exit = D.length - 14;
  D.par = D.exit / (speed * (1 + K.SPEED_RAMP / 2)) * K.PAR;
  return D;
}
