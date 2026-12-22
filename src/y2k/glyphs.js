// A tiny procedural typeface: every letter is a few strokes on a 4×6 grid
// with rounded corners. Used for the logo, HUD digits and in-world signs.
const G = {
  A: '06 00 40 46|03 43', B: '03 33 30 00 06 46 43 33', C: '40 00 06 46', D: '00 30 42 44 36 06 00',
  E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '40 00 06 46 43 23', H: '00 06|40 46|03 43', I: '00 06',
  J: '40 46 06 04', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 40 46|20 24', N: '06 00 40 46', O: '20 40 46 06 00 20',
  P: '06 00 40 43 03', Q: '20 40 46 06 00 20|24 36', R: '06 00 40 43 03|23 46', S: '40 00 03 43 46 06', T: '00 40|20 26',
  U: '00 06 46 40', V: '00 03 26 43 40', W: '00 06 46 40|22 26', X: '00 46|40 06', Y: '00 03 43 40|23 26', Z: '00 40 06 46',
  0: '20 40 46 06 00 20', 1: '00 10 16', 2: '00 40 43 03 06 46', 3: '00 40 46 06|13 43', 4: '00 03 43|40 46',
  5: '40 00 03 43 46 06', 6: '40 00 06 46 43 03', 7: '00 40 43 26', 8: '20 40 46 06 00 20|03 43', 9: '43 03 00 40 46 06',
  ':': '02 02|05 05', '.': '06 06', ',': '16 08', '-': '03 33', '!': '00 03|06 06', '+': '03 43|21 25', "'": '00 01',
  '/': '40 06', '?': '00 40 43 23|26 26', '%': '00 00|40 06|46 46', '&': '46 00 30 03 06 36 44', '>': '01 33 05',
};
const cache = {};
function glyph(ch) {
  if (cache[ch]) return cache[ch];
  const src = G[ch];
  if (!src) return (cache[ch] = { w: 2.4, d: '' });
  let w = 0, d = '';
  for (const line of src.split('|')) {
    const p = line.split(' ').map((s) => [+s[0], +s[1]]);
    p.forEach(([x]) => { w = Math.max(w, x); });
    d += `M${p[0]}`;
    for (let i = 1; i < p.length; i++) {
      const [x, y] = p[i], n = p[i + 1];
      if (!n) { d += `L${x + (p.length === 2 && x === p[0][0] && y === p[0][1] ? 0.01 : 0)},${y}`; continue; }
      const q = p[i - 1], a = Math.hypot(q[0] - x, q[1] - y), b = Math.hypot(n[0] - x, n[1] - y);
      const r = Math.min(1.25, a / 2, b / 2);
      d += `L${x + (q[0] - x) / a * r},${y + (q[1] - y) / a * r}Q${x},${y} ${x + (n[0] - x) / b * r},${y + (n[1] - y) / b * r}`;
    }
  }
  return (cache[ch] = { w, d });
}
const layout = (str, gap) => {
  let x = 0;
  const items = [...String(str).toUpperCase()].map((ch) => { const g = glyph(ch), at = x; x += g.w + gap; return { d: g.d, x: at }; });
  return { items, w: x - gap };
};

let uid = 0;
// SVG markup. fill: css colour or array of [offset, colour] for a vertical gradient.
export function svgText(str, { h = 24, weight = 1.15, gap = 1.9, fill = 'currentColor', outline = null, ow = 0.7, skew = 0, cls = '' } = {}) {
  const { items, w } = layout(str, gap);
  const pad = weight / 2 + (outline ? ow : 0) + 0.1, sk = skew * 6;
  const vb = [-pad, -pad, w + pad * 2 + sk, 6 + pad * 2];
  const id = `g${uid++}`;
  const grad = Array.isArray(fill);
  const paths = items.map((i) => `<path d="${i.d}" transform="translate(${i.x})"/>`).join('');
  const layer = (stroke, sw) => `<g fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${sk}) skewX(${-Math.atan(skew) * 57.3})">${paths}</g>`;
  return `<svg class="${cls}" role="img" aria-label="${String(str).replace(/[&"<>]/g, '')}" height="${h}" width="${h * vb[2] / vb[3]}" viewBox="${vb.map((v) => +v.toFixed(2)).join(' ')}">`
    + (grad ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${-weight / 2}" y2="${6 + weight / 2}">${fill.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>` : '')
    + (outline ? layer(outline, weight + ow * 2) : '') + layer(grad ? `url(#${id})` : fill, weight) + '</svg>';
}

// Draw into a 2D canvas, fitted and centred in the given box.
export function drawText(ctx, str, cx, cy, maxW, maxH, color, { weight = 1.2, gap = 1.9 } = {}) {
  const { items, w } = layout(str, gap);
  const s = Math.min(maxW / (w + weight), maxH / (6 + weight));
  ctx.save();
  ctx.translate(cx - (w * s) / 2, cy - 3 * s);
  ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const i of items) { ctx.save(); ctx.translate(i.x, 0); ctx.stroke(new Path2D(i.d)); ctx.restore(); }
  ctx.restore();
}

export const CHROME = [[0, '#ffffff'], [0.3, '#b9d3e6'], [0.48, '#5d7f9c'], [0.52, '#f4fbff'], [0.72, '#c2cfdb'], [1, '#6c8296']];
