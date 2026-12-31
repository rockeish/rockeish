/**
 * visuals.mjs: the SVG figures for the profile page.
 *
 * Visual language: a utility single-line diagram drawn in one metal. Copper marks
 * whatever is energized; everything else is ink or hairline. The map is the exception: each
 * product has a wire color of its own (`wire` in projects.json), so it can be followed end to end.
 * Five figures, each with one job: who (hero), what is moving (board), how it connects (map),
 * how it ships (system), in what (languages). The hero is a city built from the commit data;
 * the system figure shows the same blocks being built, checked and added to it.
 *
 * One file serves every width. GitHub rewrites the media query on themed <picture>
 * sources, so a phone cannot be sent a different file. Each figure therefore carries a
 * wide and a narrow layout and shows one of them with a media query of its own, which a
 * browser evaluates against the width of the image. Both layouts share one height, so the
 * page reserves the right space before the image loads.
 *
 * Rules every figure follows (GitHub renders SVGs through camo inside <img>):
 *  - no scripts, external fonts/images or foreignObject; system font stack only
 *  - CSS animation only, so prefers-reduced-motion switches all motion off
 *  - the un-animated base state is the finished graphic; animation only adds light
 *  - every number comes from the data files; nothing is invented here
 *
 * Each figure is a pure function (data, activity, theme) -> SVG string.
 */

import { esc, fmtBig, fmtDate, fmtShort, num } from './showcase-format.mjs';

/** Ink and canvas match GitHub's own. `scene` colors the hero: a city at night, or an architect's model of it by day. */
export const THEMES = {
  dark: {
    bg: '#0d1117', panel: '#13203a', line: '#30363d', text: '#f0f6fc', muted: '#9198a1', hot: '#e8975c', spark: '#ffd2a6', ink: '#0d1117', track: '#1b2028',
    wires: { rose: '#fd617f', orange: '#c97405', amber: '#fed413', lime: '#9ec20d', green: '#60fa97', teal: '#1ca477', sky: '#12c2f9', blue: '#badcfd', indigo: '#6180fe', violet: '#c25ccc', pink: '#fda7c1', cyan: '#5eead4', coral: '#ff9b7a' },
    scene: {
      sky: ['#050a16', '#0b1730', '#1d2747', '#0d1117'], left: '#0a1226', right: '#1b2d52', roof: '#2b4270', pane: ['#ffa85e', '#ffd9ae'],
      plate: ['#0b1322', '#101a2e'], edge: ['#0a1222', '#101c33'], road: '#7d4a2c', car: ['#fff3dc', '#ff8a5c'], steel: '#8fa6c4', wire: '#7489a8',
      star: '#dbe7ff', orb: ['#fdf3e0', '#9fb9e8'], veil: ['#4f8fe0', '#e8975c'], glow: '#e8975c', beacon: '#ff6a5c', caption: '#a3adba',
    },
  },
  light: {
    bg: '#ffffff', panel: '#eaf2fa', line: '#d1d9e0', text: '#1f2328', muted: '#59636e', hot: '#a84f16', spark: '#e0691a', ink: '#ffffff', track: '#eff2f5',
    wires: { rose: '#e0497c', orange: '#831c02', amber: '#805c03', lime: '#948d01', green: '#018455', teal: '#02544c', sky: '#0596c3', blue: '#115bcd', indigo: '#8b6ef2', violet: '#551d9f', pink: '#8f427f', cyan: '#0f766e', coral: '#b5482a' },
    scene: {
      sky: ['#cfe3f6', '#e3eef9', '#fdeedd', '#ffffff'], left: '#a9bed4', right: '#dbe6f1', roof: '#f8fbfe', pane: ['#5d7c9d', '#7f9cba'],
      plate: ['#c9d8e6', '#d9e5f0'], edge: ['#8ea6bf', '#a9bed3'], road: '#ffffff', car: ['#a84f16', '#2f6fae'], steel: '#4a6480', wire: '#6d86a0',
      star: null, orb: ['#ffd9a0', '#ffc27a'], veil: ['#ffffff', '#ffd2a0'], glow: '#e0691a', beacon: '#c93a2b', caption: '#4d5762',
    },
  },
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";
const DAY = 86400000;
export const FRESH_DAYS = 14;
const WINDOW_DAYS = 90;
/** Content widths of the two layouts, the padding around them, and where the narrow one takes over. */
export const WIDE_W = 760;
export const NARROW_W = 320;
const WIDE_PAD = 20;
const NARROW_PAD = 14;
export const SWITCH_AT = 667;

const r1 = (n) => Math.round(n * 10) / 10;

const CSS = `
    .n { display: none; }
    @media (max-width: ${SWITCH_AT}px) { .w { display: none; } .n { display: inline; } }
    @keyframes flow { 0% { stroke-dashoffset: 4; } 70%, 100% { stroke-dashoffset: -100; } }
    @keyframes glow { 0%, 100% { opacity: 0; } 12% { opacity: .55; } 30% { opacity: 0; } }
    @keyframes twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
    @keyframes beacon { 0%, 60%, 100% { opacity: .25; } 72%, 84% { opacity: 1; } }
    @keyframes drive { to { stroke-dashoffset: -120; } }
    @keyframes sway { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
    .flow { stroke-dasharray: 4 196; stroke-dashoffset: 4; stroke-linecap: round; animation: flow 8s linear infinite; }
    .glow { opacity: 0; animation: glow 8s ease-out infinite; }
    .surge { animation: surge 8s ease-out infinite; }
    .drive { animation: drive 9s linear infinite; }
    .sway { animation: sway 17s ease-in-out infinite; }
    .twinkle { animation: twinkle 6s ease-in-out infinite; }
    .beacon { animation: beacon 3.2s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .flow { display: none; } }`;

/** One text element. Attribute order is fixed so the layout tests can read it back. */
function txt(x, y, s, o = {}) {
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${o.fs ?? 13}"`
    + `${o.weight ? ` font-weight="${o.weight}"` : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}`
    + `${o.halo ? ` stroke="${o.halo}" stroke-width="${o.haloW ?? 6}" stroke-linejoin="round" paint-order="stroke"` : ''}`
    + ` fill="${o.fill}">${esc(s)}</text>`;
}

const layout = (cls, w, pad, h, inner) =>
  `<svg class="${cls}" viewBox="${-pad} 0 ${w + 2 * pad} ${h}" width="100%" height="${h}" preserveAspectRatio="xMidYMid meet" overflow="visible">
  ${inner}
  </svg>`;

/** Both layouts on one card. The card has no viewBox, so its frame stays crisp at any width. */
function figure(h, label, t, wide, narrow, defs = '') {
  return `<svg width="100%" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="${FONT}" role="img" aria-label="${esc(label)}">
  <style>${CSS}
    .fl { fill: ${t.scene.left}; } .fr { fill: ${t.scene.right}; } .ft { fill: ${t.scene.roof}; }
  </style>
  <clipPath id="card"><rect width="100%" height="100%" rx="12"/></clipPath>
  <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.panel}"/><stop offset="0.7" stop-color="${t.bg}"/></linearGradient>${defs}
  <rect width="100%" height="100%" rx="12" fill="url(#panel)"/>
  <g clip-path="url(#card)">
  ${layout('w', WIDE_W, WIDE_PAD, h, wide)}
  ${layout('n', NARROW_W, NARROW_PAD, h, narrow)}
  </g>
  <rect x="0.5" y="0.5" width="100%" height="${h - 1}" rx="12" fill="none" stroke="${t.line}" style="width:calc(100% - 1px)"/>
</svg>`;
}

/** Height a figure was drawn at, for the <img> that shows it. */
export const figureHeight = (svg) => Number(/^<svg width="100%" height="(\d+)"/.exec(svg)?.[1]);

/** Break a label into lines no longer than max characters, never dropping words. */
export function wrapLines(s, max) {
  const lines = [];
  let cur = '';
  for (const w of String(s).split(/\s+/).filter(Boolean)) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

export const isFresh = (row, act) => Boolean(row?.lastShipped && act?.asOf
  && Date.parse(act.asOf) - Date.parse(row.lastShipped) <= FRESH_DAYS * DAY);
export const realVersion = (v) => (v && !/^v?0\.0\./.test(v) ? v : null);

/** Products with a repository, joined to their activity row and weekly series, grouped by category. */
export function portfolio(d, act) {
  const rows = new Map((act?.repos || []).map((x) => [x.name, x]));
  const weekly = act?.metrics?.weekly || {};
  const groups = new Map();
  for (const p of d.projects.filter((x) => x.repo)) {
    const row = { recent: null, ...(rows.get(p.name) || {}), name: p.name, status: p.status, weekly: weekly[p.name] || null };
    groups.set(p.category, [...(groups.get(p.category) || []), row]);
  }
  for (const list of groups.values()) list.sort((a, b) => (b.recent ?? -1) - (a.recent ?? -1));
  return [...groups].map(([category, list]) => ({ category, list }));
}

/** Totals over the published window. Products without a measured count are left out, never guessed. */
export function windowTotals(d, act) {
  const list = portfolio(d, act).flatMap((g) => g.list);
  const measured = list.filter((p) => p.recent != null);
  const series = list.filter((p) => p.weekly);
  return {
    products: list.length,
    measured: measured.length,
    commits: measured.reduce((n, p) => n + p.recent, 0),
    fresh: list.filter((p) => isFresh(p, act)).length,
    weeks: series.length ? series[0].weekly.map((_, i) => series.reduce((n, p) => n + p.weekly[i], 0)) : null,
  };
}

// ---------------------------------------------------------------------------
// Symbols
// ---------------------------------------------------------------------------

const source = (cx, cy, r, t) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.bg}" stroke="${t.hot}" stroke-width="2"/>`
  + `<path d="M${r1(cx - r * 0.55)} ${cy}c${r1(r * 0.18)} ${r1(-r * 0.6)} ${r1(r * 0.37)} ${r1(-r * 0.6)} ${r1(r * 0.55)} 0s${r1(r * 0.37)} ${r1(r * 0.6)} ${r1(r * 0.55)} 0" fill="none" stroke="${t.hot}" stroke-width="2" stroke-linecap="round"/>`;
/** Filled is closed (current flows); hollow is open. Shape carries the state, not color alone. */
const breaker = (cx, cy, size, closed, t) => `<rect x="${r1(cx - size / 2)}" y="${r1(cy - size / 2)}" width="${size}" height="${size}" rx="2" `
  + (closed ? `fill="${t.hot}"/>` : `fill="${t.bg}" stroke="${t.muted}" stroke-width="1.5"/>`);
const flow = (path, delay, t, w = 3, color = t.spark) => `<path class="flow" pathLength="100" d="${path}" fill="none" stroke="${color}" stroke-width="${w}" style="animation-delay:${r1(delay)}s"/>`;

/** A solid block in the city's projection, standing with its footprint centered on (x, y). */
function block(x, y, a, h, t, o = {}) {
  const k = a * 0.36, z = y - h;
  const face = (cls, d, fill) => `<path ${fill ? `fill="${fill}"` : `class="${cls}"`} d="${d}"/>`;
  const glass = o.glass && h > 9 ? [-1, 1].map((side) => [0.3, 0.7].map((f) => `M${r1(x + side * a * f)} ${r1(y + k * (1 - f) - 3)}v${r1(6 - h)}`).join(''))
    .map((d, i) => `<path d="${d}" stroke="${t.scene.pane[i]}" stroke-width="${r1(a / 5)}" stroke-dasharray="2.6 2.4"/>`).join('') : '';
  return face('fl', `M${r1(x - a)} ${r1(y)}l${r1(a)} ${r1(k)}v${r1(-h)}l${r1(-a)} ${r1(-k)}z`, o.left) + face('fr', `M${r1(x)} ${r1(y + k)}l${r1(a)} ${r1(-k)}v${r1(-h)}l${r1(-a)} ${r1(k)}z`, o.right)
    + face('ft', `M${r1(x - a)} ${r1(z)}l${r1(a)} ${r1(k)} ${r1(a)} ${r1(-k)} ${r1(-a)} ${r1(-k)}z`, o.top) + glass;
}

// ---------------------------------------------------------------------------
// Hero: a transmission line feeding a city, where every tower is one product in one week
// ---------------------------------------------------------------------------

/** A lattice transmission tower and the points its conductors hang from. */
function tower(x, base, h, t) {
  const half = (f) => h * (f < 0.6 ? 0.125 - (0.09 * f) / 0.6 : 0.035 - (0.022 * (f - 0.6)) / 0.4);
  const at = (f, side) => `${r1(x + side * half(f))} ${r1(base - f * h)}`;
  const levels = [0, 0.2, 0.36, 0.49, 0.6, 0.7, 0.8, 0.9, 1];
  let body = `M${at(0, -1)}L${at(0.6, -1)}L${at(1, -1)}M${at(0, 1)}L${at(0.6, 1)}L${at(1, 1)}`, lace = '';
  for (let i = 1; i < levels.length; i++) {
    lace += `M${at(levels[i - 1], -1)}L${at(levels[i], 1)}M${at(levels[i - 1], 1)}L${at(levels[i], -1)}M${at(levels[i], -1)}L${at(levels[i], 1)}`;
  }
  const hang = { left: [], right: [] };
  for (const [f, reach] of [[0.93, 0.13], [0.8, 0.18], [0.67, 0.145]]) {
    const y = base - f * h, drop = h * 0.04;
    for (const side of [-1, 1]) {
      const tip = x + side * reach * h;
      body += `M${at(f, side)}L${r1(tip)} ${r1(y)}L${at(f - 0.045, side)}`;
      lace += `M${r1(tip)} ${r1(y)}v${r1(drop)}`;
      hang[side < 0 ? 'left' : 'right'].push([tip, y + drop]);
    }
  }
  const w = Math.max(0.7, h / 170);
  return {
    hang,
    foot: [x, base],
    svg: `<path d="${body}" fill="none" stroke="${t.scene.steel}" stroke-width="${r1(w * 1.25)}" stroke-linejoin="round"/><path d="${lace}" fill="none" stroke="${t.scene.steel}" stroke-width="${r1(w * 0.7)}" opacity="0.75"/>`,
  };
}

/** One conductor hung through every point, sagging in proportion to each span. */
const conductor = (pts) => pts.slice(1).reduce((path, [x, y], i) => {
  const [px, py] = pts[i];
  return `${path}Q${r1((px + x) / 2)} ${r1((py + y) / 2 + Math.abs(px - x) * 0.17)} ${r1(x)} ${r1(y)}`;
}, `M${r1(pts[0][0])} ${r1(pts[0][1])}`);

// The city uses one parallel projection, so a tower keeps its true height wherever it stands.
const EAST = 0.94, SOUTH = 0.34;
/** Tallest tower, in pixels, and how many towers get stepped tops (each step costs file size). */
const SUMMIT = 224, STEPPED = 20;
export const towerHeight = (n, peak, summit = SUMMIT) => (n > 0 ? Math.max(5, Math.round(summit * Math.sqrt(n / peak))) : 0);

/**
 * Streets are products, blocks are weeks. The busiest product and the latest week meet at the
 * back corner, so the skyline steps down toward the reader and nothing hides behind a taller row.
 * Drawn around (0, 0) at that corner, once per file; both layouts place the same drawing.
 *
 * The data moves every day, so the drawing adapts: `sky` is the space the name needs ([right edge,
 * lowest line]), and the whole height scale comes down if any tower would rise into it.
 */
export function cityscape(rows, t, sky = null) {
  const S = t.scene, weeks = rows[0].weekly.length, peak = Math.max(1, ...rows.flatMap((r) => r.weekly));
  const cell = Math.min(29, 696 / (rows.length + weeks)), side = cell * 0.64, pad = (cell - side) / 2;
  const at = (w, p, z = 0) => [(w - p) * EAST, (w + p) * SOUTH - z];
  const pt = ([x, y]) => `${r1(x)} ${r1(y)}`;
  const poly = (...c) => `M${c.map(pt).join('L')}z`;
  // A parallelogram from one corner and two edges, in the shortest path that says so.
  const slab = ([x, y], [ax, ay], [bx, by]) => `M${r1(x)} ${r1(y)}l${r1(ax)} ${r1(ay)} ${r1(bx)} ${r1(by)} ${r1(-ax)} ${r1(-ay)}z`.replace(/ -/g, '-');
  const lots = rows.flatMap((r, q) => r.weekly.map((n, i) => ({ n, w: weeks - 1 - i, p: q }))).filter((l) => l.n > 0);
  const summit = sky ? Math.floor(lots.reduce((most, { n, w, p }) => {
    const [x, y] = at(w * cell + pad, p * cell + pad + side), spire = n === peak ? 30 : 0;
    return x < sky[0] ? Math.min(most, (y - sky[1] - spire) / Math.sqrt(n / peak)) : most;
  }, SUMMIT)) : SUMMIT;
  const heights = lots.map((l) => towerHeight(l.n, peak, summit)).sort((a, b) => b - a), stepped = Math.max(72, heights[STEPPED] ?? 0);
  const W = weeks * cell, P = rows.length * cell, rim = cell * 0.45, back = cell * 2, deep = 13;
  const corners = [at(-rim, -back), at(W + rim, -back), at(W + rim, P + rim), at(-rim, P + rim)];
  const sink = ([x, y]) => [x, y + deep];
  const [, east, south, west] = corners;
  const base = `<ellipse cx="${r1((east[0] + west[0]) / 2)}" cy="${r1(south[1] - 40)}" rx="${r1((east[0] - west[0]) / 2)}" ry="96" fill="url(#under)"/>`
    + `<path d="${poly(...corners)}" fill="url(#plate)"/><path d="${poly(west, south, sink(south), sink(west))}" fill="${S.edge[0]}"/><path d="${poly(south, east, sink(east), sink(south))}" fill="${S.edge[1]}"/>`
    + `<path d="M${pt(sink(west))}L${pt(sink(south))}L${pt(sink(east))}" fill="none" stroke="${S.glow}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const avenues = [], streets = [];
  for (let p = 0; p <= rows.length; p++) avenues.push(`M${pt(at(W, p * cell))}L${pt(at(0, p * cell))}`);
  for (let w = 0; w <= weeks; w++) streets.push(`M${pt(at(w * cell, 0))}L${pt(at(w * cell, P))}`);
  const roads = `<path d="${avenues.join('')}${streets.join('')}" stroke="${S.road}" stroke-width="7" stroke-opacity="0.3"/><path d="${avenues.join('')}${streets.join('')}" stroke="${S.road}" stroke-width="2"/>`
    + `<path class="drive" d="${avenues.join('')}" stroke="${S.car[0]}" stroke-width="1.3" stroke-dasharray="3 27 3 87"/>`
    + `<path class="drive" d="${streets.join('')}" stroke="${S.car[1]}" stroke-width="1.3" stroke-dasharray="3 57 3 57" style="animation-duration:13s"/>`;

  // Towers on one diagonal never overlap, so each diagonal is a handful of paths, drawn back to front.
  const cols = 3, lights = ['3 2.6', '3 2.6 3 8.2', '3 2.6 3 2.6 3 8.2', '3 8.2 3 2.6'];
  const css = S.pane.map((c, i) => `.g${i} { stroke: ${c}; stroke-width: ${r1(side / 7.2)}px; }`).concat(lights.map((v, i) => `.d${i} { stroke-dasharray: ${v}; }`)).join(' ');
  const draw = [];
  const add = (layer, w0, p0, w, z0, z1, top) => {
    const A = [w0, p0 + w], F = [w0 + w, p0 + w], B = [w0 + w, p0], run = [w * EAST, w * SOUTH], rise = [w * EAST, -w * SOUTH], up = [0, z0 - z1];
    layer.left += slab(at(...A, z0), run, up);
    layer.right += slab(at(...F, z0), rise, up);
    if (top) roofs += slab(at(...A, z1), run, rise);
    else layer.ledge += slab(at(...A, z1), run, rise);
    const tall = z1 - z0 - 5;
    if (tall < 3) return;
    // One dashed stroke per column of windows keeps thousands of them small.
    const dx = r1(run[0] / cols), dy = run[1] / cols;
    [[A, dy], [F, -dy]].forEach(([from, slope], i) => {
      const [x, y] = at(...from, z0);
      layer.panes[i] += `M${r1(x + run[0] / cols / 2)} ${r1(y + slope / 2 - 3)}${Array(cols).fill(`v${-tall}`).join(`m${dx} ${r1(tall + slope)}`)}`;
    });
  };
  const paint = (l, k) => {
    if (!l.left) return '';
    const faces = `<path class="fl" d="${l.left}"/><path class="fr" d="${l.right}"/>${l.ledge ? `<path class="ft" d="${l.ledge}"/>` : ''}`;
    const glass = l.panes.map((d, i) => (d ? `<path class="g${i} d${(k * 3 + i * 2 + 1) % 4}" d="${d}"/>` : '')).join('');
    return faces + glass;
  };
  const blank = () => ({ left: '', right: '', ledge: '', panes: ['', ''] });
  let crown = null, roofs = '';
  for (let k = 0; k <= rows.length + weeks - 2; k++) {
    const ground = blank(), upper = [];
    roofs = '';
    for (let p = Math.max(0, k - weeks + 1); p <= Math.min(rows.length - 1, k); p++) {
      const w = k - p, n = rows[p].weekly[weeks - 1 - w], h = towerHeight(n, peak, summit);
      if (!h) continue;
      const x = w * cell + pad, y = p * cell + pad;
      // Tall towers step back as they rise. The full height is still the week's commits.
      const tiers = h <= stepped ? [[1, 1]] : h > 150 ? [[0.52, 1], [0.8, 0.74], [1, 0.46]] : [[0.68, 1], [1, 0.68]];
      let z = 0;
      tiers.forEach(([to, size], i) => {
        const layer = i ? (upper[i - 1] ??= blank()) : ground, inset = (side * (1 - size)) / 2;
        const top = Math.round(h * to);
        add(layer, x + inset, y + inset, side * size, z, top, i === tiers.length - 1);
        z = top;
      });
      if (n === peak && !crown) crown = at(x + side / 2, y + side / 2, h);
    }
    draw.push(paint(ground, k) + upper.map((l, i) => paint(l, k + i + 1)).join(''));
    // A surge of light runs from the point of supply to the edge of town.
    if (roofs) draw.push(`<path class="ft surge" d="${roofs}" style="animation-delay:${r1(1.2 + k * 0.11)}s"/>`);
  }
  const spire = crown ? `<path d="M${pt(crown)}v-26" stroke="${S.steel}" stroke-width="1.6"/><circle class="beacon" cx="${r1(crown[0])}" cy="${r1(crown[1] - 27)}" r="2.6" fill="${S.beacon}"/>` : '';
  return { css, base: base + roads, towers: draw.join('') + spire, cell, at, corner: towerHeight(rows[0].weekly.at(-1), peak, summit) };
}

function scene(C, H, t) {
  const S = t.scene, L = -440, W = 1660;
  let stars = '';
  if (S.star) {
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const sizes = ['', '', ''];
    for (let i = 0; i < 90; i++) {
      const x = L + 200 + rnd() * 1260, y = rnd() * C.oy * 1.1;
      if (x < C.clear[0] && y > C.clear[1] && y < C.clear[2]) continue; // keep the name on clean sky
      sizes[i % 3] += `M${Math.round(x)} ${Math.round(y)}h0`;
    }
    stars = sizes.map((dots, i) => `<path${i === 1 ? ' class="twinkle"' : ''} d="${dots}" stroke="${S.star}" stroke-width="${[1.1, 1.6, 2.2][i]}" stroke-linecap="round" stroke-opacity="${[0.5, 0.8, 0.65][i]}"/>`).join('');
  }
  const [ox, oy, orbR] = C.orb;
  // Soft light on high cloud: gradients only, because a blur filter would repaint on every frame.
  const veil = (x, y, rx, ry, turn, i) => `<ellipse class="sway" cx="${x}" cy="${r1(y)}" rx="${rx}" ry="${ry}" fill="url(#veil${i})" transform="rotate(${turn} ${x} ${r1(y)})" style="animation-delay:-${i * 7}s"/>`;
  return `<g class="bleed"><rect x="${L}" y="-140" width="${W}" height="${H + 280}" fill="url(#sky)"/>${stars}${veil(C.ox + 170, C.oy * 0.62, 430, 62, -9, 0)}${veil(C.ox - 210, C.oy * 0.9, 400, 58, 7, 1)}${veil(C.ox - 20, C.oy * 0.36, 380, 34, -5, 0)}<ellipse cx="${C.ox}" cy="${r1(C.oy * 0.8)}" rx="${C.tap * 1.5}" ry="${C.tap * 1.7}" fill="url(#under)"/>
  <circle cx="${ox}" cy="${oy}" r="${orbR * 4.2}" fill="url(#halo)"/></g><circle cx="${ox}" cy="${oy}" r="${orbR}" fill="${S.orb[0]}"/>`;
}

/** Height the shared pylon is drawn at. */
const PYLON = 150;

/** The supply: a line of pylons behind the busiest street, carrying three phases into the back corner. */
function supply(C, town, sx, sy, t) {
  const S = t.scene, back = -1.35 * town.cell;
  const place = (w) => { const [x, y] = town.at(w * town.cell, back); return [C.ox + x * sx, C.oy + y * sy]; };
  const line = C.pylons.map(([w, h]) => tower(...place(w), h, t));
  // The line lands on whatever stands at the corner this week, tall or not.
  const end = [C.ox, C.oy - Math.max(4, town.corner * 0.527) * sy];
  const run = (edge, i) => conductor([...line.map((tw) => tw.hang[edge][i]), [end[0], end[1] + i * Math.min(9, town.corner * 0.04)]]);
  const near = [0, 1, 2].map((i) => run('left', i)), far = [0, 1, 2].map((i) => run('right', i));
  return `<path d="${far.join('')}" fill="none" stroke="${S.wire}" stroke-width="0.8" opacity="0.6"/>${line.map((tw) => `<use href="#pylon" transform="translate(${r1(tw.foot[0])} ${r1(tw.foot[1])}) scale(${r1((C.pylons[0][1] / PYLON) * 100) / 100})"/>`).join('')}
  <path d="${near.join('')}" fill="none" stroke="${S.wire}" stroke-width="1.2"/>
  ${near.map((d, i) => flow(d, -i * (8 / 3), t, C.pulse * 2.8).replace('style="', 'stroke-opacity="0.28" style="') + flow(d, -i * (8 / 3), t, C.pulse)).join('')}`;
}

export function heroSvg(d, act, t) {
  const m = d.metrics, p = d.profile, H = 652, S = t.scene;
  const total = windowTotals(d, act);
  const rows = portfolio(d, act).flatMap((g) => g.list).filter((q) => q.weekly).sort((a, b) => b.recent - a.recent);
  const stats = [
    [String(m.appsInProduction), 'live products'],
    ...(total.commits ? [[num(total.commits), 'commits in 90 days']] : []),
    [num(m.commits), 'commits all time'],
    [fmtBig(m.linesOfSource), 'source lines'],
    [String(m.repos), 'repositories'],
    [String(m.engineers), m.engineers === 1 ? 'engineer' : 'engineers'],
  ];
  const name = p.credential ? `${p.name}, ${p.credential}` : p.name;
  const caption = rows.length ? 'Each tower is one product in one week. Taller means more commits (square-root scale).' : '';
  const cell = (x, y, [n, l], fs) => txt(x, y, n, { fs, weight: 700, fill: t.text }) + txt(x, y + 19, l, { fs: 12, fill: S.caption });
  const room = stats.map(([n, l]) => Math.max(n.length * 26 * 0.6, l.length * 12 * 0.6));
  const space = (WIDE_W - room.reduce((a, b) => a + b, 0)) / Math.max(1, stats.length - 1);

  // Letters average half their size in width; the name and role end at the last line's descent.
  const reach = Math.max(name.length * 56, ...p.role.map((ln) => ln.length * 18)) * 0.5 + 8, foot = 117 + (p.role.length - 1) * 25 + 8;
  const town = rows.length ? cityscape(rows, t, [reach - 374, foot - 278]) : null;
  const W = { ox: 374, oy: 278, sx: 1, sy: 1, clear: [400, 30, 155], orb: [664, 84, 25], tap: 118, pulse: 2.6, pylons: [[17.5, 150], [11.4, 150], [5.4, 150]] };
  const N = { ox: 146, oy: 262, sx: 0.5, sy: 0.62, clear: [290, 18, 116], orb: [276, 146, 13], tap: 72, pulse: 1.8, pylons: [[17.5, 92], [11, 92], [5, 92]] };
  const place = (C) => scene(C, H, t) + (town ? `${supply(C, town, C.sx, C.sy, t)}<use href="#city" transform="translate(${C.ox} ${C.oy}) scale(${C.sx} ${C.sy})"/>` : '');
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
  const down = 'x1="0" y1="0" x2="0" y2="1"';
  const defs = `
  <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H - 90}">${stops([[0, S.sky[0]], [0.35, S.sky[1]], [0.68, S.sky[2]], [1, S.sky[3]]])}</linearGradient>
  <radialGradient id="veil0">${stops([[0, S.veil[0], 0.36], [1, S.veil[0], 0]])}</radialGradient>
  <radialGradient id="veil1">${stops([[0, S.veil[1], 0.3], [1, S.veil[1], 0]])}</radialGradient>
  <radialGradient id="halo">${stops([[0, S.orb[1], 0.5], [0.35, S.orb[1], 0.16], [1, S.orb[1], 0]])}</radialGradient>
  <radialGradient id="under">${stops([[0, S.glow, 0.42], [1, S.glow, 0]])}</radialGradient>
  <linearGradient id="plate" ${down}>${stops([[0, S.plate[0]], [1, S.plate[1]]])}</linearGradient>${town ? `
  <style>${town.css} @keyframes surge { 0%, 14%, 100% { fill: ${S.roof}; } 5% { fill: ${t.spark}; } }</style>
  <defs><g id="pylon">${tower(0, 0, PYLON, t).svg}</g><g id="city" fill="none">${town.base}${town.towers}</g></defs>` : ''}`;
  const wide = `${place(W)}
  ${txt(0, 84, name, { fs: 56, weight: 800, fill: t.text })}
  ${p.role.map((ln, i) => txt(0, 117 + i * 25, ln, { fs: 18, weight: i ? undefined : 600, fill: t.text })).join('\n  ')}
  ${stats.map((s, i) => cell(room.slice(0, i).reduce((a, b) => a + b + space, 0), 584, s, 26)).join('\n  ')}
  ${caption ? txt(0, 632, caption, { fs: 12, fill: S.caption }) : ''}`;
  const narrow = `${place(N)}
  ${txt(0, 58, name, { fs: 40, weight: 800, fill: t.text })}
  ${p.role.map((ln, i) => txt(0, 84 + i * 20, ln, { fs: 14, weight: i ? undefined : 600, fill: t.text })).join('\n  ')}
  ${stats.map((s, i) => cell((i % 2) * 168, 470 + Math.floor(i / 2) * 49, s, 24)).join('\n  ')}
  ${wrapLines(caption, 48).map((ln, i) => txt(0, 614 + i * 17, ln, { fs: 12, fill: S.caption })).join('\n  ')}`;
  const label = `${name.replace(/\.$/, '')}. ${p.role.join('. ')}. ${stats.map(([n, l]) => `${n} ${l}`).join(', ')}. As of ${m.asOf}.`
    + (town ? ` Drawn as a transmission line feeding a city of ${rows.length} streets, one per product, with a tower for each week that had commits.` : '');
  return figure(H, label, t, wide, narrow, defs);
}

// ---------------------------------------------------------------------------
// Board: every product as a load curve hung on one bus
// ---------------------------------------------------------------------------

/** A curve through evenly spaced values that never dips under zero or over a peak. */
function loadCurve(weeks, x0, w, base, tall) {
  const peak = Math.max(1, ...weeks), step = w / Math.max(1, weeks.length - 1);
  const pts = weeks.map((n, i) => [x0 + i * step, base - (n / peak) * tall]);
  const line = pts.slice(1).reduce((path, [x, y], i) => {
    const mid = r1(x - step / 2);
    return `${path}C${mid} ${r1(pts[i][1])} ${mid} ${r1(y)} ${r1(x)} ${r1(y)}`;
  }, `M${r1(pts[0][0])} ${r1(pts[0][1])}`);
  return { line, area: `${line}V${r1(base)}H${r1(x0)}z`, pts, peak };
}

function boardLayout(L, groups, total, d, act, t) {
  const { W, bus, brk, name, x0, w, fs, id } = L;
  const out = [], flows = [], engineers = d.metrics?.engineers;
  const fill = (key, c, a) => `<linearGradient id="${id}${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0.04"/></linearGradient>`;
  out.push(fill('h', t.hot, 0.8), fill('q', t.muted, 0.4));

  // The headline and the total: every curve below adds up to this one.
  const daily = Math.round(total.commits / WINDOW_DAYS), base = 236, [big, small, sub, max] = L.head;
  if (!total.measured) out.push(txt(0, 108, 'Not measured', { fs: small, weight: 700, fill: t.text }));
  else out.push(big
    ? txt(-4, 104, num(daily), { fs: Math.floor(big * Math.min(1, 3 / num(daily).length)), weight: 800, fill: t.text }) + txt(0, 141, 'commits a day', { fs: small, weight: 700, fill: t.text })
    : txt(0, 48, `${num(daily)} commits a day`, { fs: small, weight: 800, fill: t.text }));
  wrapLines(`${num(total.commits)} in ${WINDOW_DAYS} days across ${total.measured} products${engineers === 1 ? ', by one engineer and a team of AI agents' : ''}.`, max)
    .forEach((ln, i) => out.push(txt(0, sub + i * 18, ln, { fs: 13, fill: t.muted })));
  if (total.weeks) {
    const c = loadCurve(total.weeks, L.tx, L.tw, base, L.tall), at = total.weeks.indexOf(c.peak);
    out.push(`<path d="${c.area}" fill="url(#${id}h)"/><path d="${c.line}" fill="none" stroke="${t.hot}" stroke-width="2.5" stroke-linejoin="round"/>`);
    const [px, py] = c.pts[at] || [], right = px > L.tx + L.tw / 2;
    if (at >= 0) out.push(`<circle cx="${r1(px)}" cy="${r1(py)}" r="4" fill="${t.spark}"/>` + txt(px + (right ? -11 : 11), py + 5, `${num(c.peak)} in one week`, { fs: 13, weight: 700, anchor: right ? 'end' : undefined, fill: t.text }));
    flows.push(flow(c.line, 0, t, 4));
  }
  out.push(`<path d="M${bus} ${base}H${L.end}" stroke="${t.hot}" stroke-width="4" stroke-linecap="round"/>`);

  let y = base + 4, lastRow = y;
  groups.forEach((g) => {
    y += 32;
    out.push(txt(name, y, g.category, { fs: 12, fill: t.muted }));
    g.list.forEach((p) => {
      y += 38;
      const cy = y - 8, on = isFresh(p, act), tone = on ? t.hot : t.muted;
      out.push(`<path d="M${bus} ${cy}H${name - 7}" stroke="${tone}" stroke-width="1.5"${on ? '' : ' stroke-dasharray="2 3"'}/>${breaker(brk, cy, 10, on, t)}`);
      const state = (/^live\b/i.test(p.status) ? '' : p.status.toLowerCase()) || realVersion(p.version) || '';
      out.push(txt(name, state ? cy - 1 : cy + 4.5, p.name, { fs, weight: 600, fill: on ? t.text : t.muted }));
      if (state) out.push(txt(name, cy + 13.5, state, { fs: 12, fill: t.muted }));
      if (p.weekly) {
        const c = loadCurve(p.weekly, x0, w, cy + 14, 32);
        out.push(`<path class="load" d="${c.area}" fill="url(#${id}${on ? 'h' : 'q'})"/><path d="${c.line}" fill="none" stroke="${tone}" stroke-width="1.6" stroke-linejoin="round"/>`);
        if (on) flows.push(flow(c.line, 0.6 + flows.length * 0.35, t, 2.6));
      } else out.push(txt(x0, cy + 4.5, 'not measured', { fs: 12, fill: t.muted }));
      out.push(txt(W, cy + 5, p.recent == null ? '\u2013' : num(p.recent), { fs: fs + 1, weight: 700, anchor: 'end', fill: t.text }));
      lastRow = cy;
    });
  });
  const ky = lastRow + 48;
  return {
    h: ky + 42,
    svg: [
      `<path d="M${bus} ${base}V${lastRow}" stroke="${t.hot}" stroke-width="4" stroke-linecap="round"/>`, ...out,
      breaker(brk, ky - 4.5, 10, true, t), txt(name, ky, `shipped in the last ${FRESH_DAYS} days`, { fs: 12, fill: t.muted }),
      txt(name, ky + 19, `Each curve is scaled to its own peak.`, { fs: 12, fill: t.muted }),
      act?.asOf && L.date ? txt(W, ky, fmtDate(act.asOf), { fs: 12, anchor: 'end', fill: t.muted }) : '', ...flows,
    ].join('\n  '),
  };
}

export function boardSvg(d, act, t) {
  const groups = portfolio(d, act), total = windowTotals(d, act);
  const wide = boardLayout({ id: 'bw', W: WIDE_W, end: 680, bus: 12, brk: 34, name: 56, x0: 190, w: 490, tx: 190, tw: 490, tall: 176, head: [92, 21, 165, 23], fs: 14, date: true }, groups, total, d, act, t);
  const narrow = boardLayout({ id: 'bn', W: NARROW_W, end: NARROW_W, bus: 9, brk: 22, name: 36, x0: 146, w: 124, tx: 9, tw: 311, tall: 100, head: [0, 29, 73, 40], fs: 12.5 }, groups, total, d, act, t);
  const all = groups.flatMap((g) => g.list);
  const most = total.weeks && Math.max(...total.weeks), latest = total.weeks?.at(-1);
  const peak = !total.weeks ? '' : latest === most ? ` The latest week was the busiest, with ${num(most)}.` : ` The busiest week had ${num(most)}; the latest had ${num(latest)}.`;
  const label = `Single-line diagram of the portfolio, with a curve of commits per week for each product over the ${WINDOW_DAYS} days to ${act?.asOf}. ${num(total.commits)} commits across ${total.measured} products.${peak} `
    + `${groups.map((g) => `${g.category}: ${g.list.map((p) => `${p.name} ${p.recent == null ? 'not measured' : num(p.recent)}`).join(', ')}`).join('. ')}. `
    + `${total.fresh} of ${total.products} shipped in the last ${FRESH_DAYS} days${total.fresh < total.products ? `; quiet: ${all.filter((p) => !isFresh(p, act)).map((p) => p.name).join(', ')}` : ''}.`;
  return figure(wide.h, label, t, wide.svg, narrow.svg);
}

// ---------------------------------------------------------------------------
// Map: which back end feeds each product, and where people get it
// ---------------------------------------------------------------------------

const CHANNELS = [
  ['Web', (p) => p.platforms.some((x) => /^(web|pwa)$/i.test(x))],
  ['Google Play', (p) => Boolean(p.links?.googlePlay)],
  ['App Store', (p) => Boolean(p.links?.appStore)],
];

/** Back ends, products and channels, with the links between them. Built from the project list alone. */
export function topology(d) {
  const products = d.projects.filter((p) => p.repo && p.backend);
  const names = [...new Set(products.map((p) => p.backend))];
  const backends = names.map((name) => ({ name, list: products.filter((p) => p.backend === name) })).sort((a, b) => b.list.length - a.list.length);
  const order = backends.flatMap((b) => b.list);
  const channels = CHANNELS.map(([name, has]) => ({ name, list: order.filter(has) })).filter((c) => c.list.length);
  return { backends, order, channels };
}

function mapLayout(L, { backends, order, channels }, t) {
  const { a, pill, z, fs } = L, top = 40, pitch = 36, bar = 13, ph = 26;
  const span = order.length * pitch, rowY = new Map(order.map((p, i) => [p, top + pitch * (i + 0.5)]));
  const tone = (p) => t.wires[p.wire] ?? t.muted;
  const [pa, pb] = pill, out = [], runs = [], flows = [], entry = new Map();
  // Stack each side's bars down its edge, one slot per link, and share the spare height between them.
  const stack = (groups, slot) => {
    const gap = (span - groups.reduce((n, g) => n + g.list.length * slot, 0)) / groups.length;
    let y = top + gap / 2;
    return groups.map((g) => { const at = { ...g, y, h: g.list.length * slot, slot }; y += at.h + gap; return at; });
  };
  const bend = (x1, y1, x2, y2) => `C${r1((x1 + x2) / 2)} ${r1(y1)} ${r1((x1 + x2) / 2)} ${r1(y2)} ${r1(x2)} ${r1(y2)}`;
  // A bar is the mix of its products: one block of color for each, in the order they are listed.
  const mix = (g, x) => g.list.forEach((p, k) => out.push(`<rect x="${x}" y="${r1(g.y + k * g.slot + 0.75)}" width="${bar}" height="${g.slot - 1.5}" rx="2.5" fill="${tone(p)}"/>`));
  const label = (g, x, side) => {
    const n = `${g.list.length}`;
    if (L.beside) out.push(txt(x, g.y + g.h / 2 - 1, g.name, { fs: 17, weight: 700, anchor: side, fill: t.text }), txt(x, g.y + g.h / 2 + 18, `${n} ${g.list.length === 1 ? 'product' : 'products'}`, { fs: 13, anchor: side, fill: t.muted }));
    else out.push(txt(x, g.y - 8, `${g.name} ${n}`, { fs: 12.5, weight: 700, anchor: side, fill: t.text, halo: t.bg, haloW: 7 }));
  };
  const ribbon = (path, w, p) => `<path d="${path}" fill="none" stroke="${tone(p)}" stroke-width="${w}" stroke-opacity="0.24"/><path d="${path}" fill="none" stroke="${tone(p)}" stroke-width="${L.sw}"/>`;
  stack(backends, 22).forEach((b) => {
    b.list.forEach((p, k) => entry.set(p, b.y + (k + 0.5) * b.slot));
    mix(b, a);
    label(b, L.beside ? a - 16 : a, L.beside ? 'end' : undefined);
  });
  stack(channels, 13).forEach((c, ci) => {
    mix(c, z);
    label(c, L.beside ? z + bar + 16 : z + bar, L.beside ? undefined : 'end');
    c.list.forEach((p, k) => {
      const ry = rowY.get(p), y = c.y + (k + 0.5) * c.slot, ey = entry.get(p);
      runs.push(ribbon(`M${pb} ${ry}${bend(pb, ry, z, y)}`, c.slot - 4, p));
      flows.push(flow(`M${a + bar} ${r1(ey)}${bend(a + bar, ey, pa, ry)}H${pb}${bend(pb, ry, z, y)}`, (order.indexOf(p) * 0.45 + ci * 2.1) % 8, t, L.sw + 1, t.text));
    });
  });
  const feeders = order.map((p) => ribbon(`M${a + bar} ${r1(entry.get(p))}${bend(a + bar, entry.get(p), pa, rowY.get(p))}`, 16, p));
  const pills = order.map((p) => `<rect x="${pa}" y="${rowY.get(p) - ph / 2}" width="${pb - pa}" height="${ph}" rx="${ph / 2}" fill="${t.bg}" stroke="${tone(p)}" stroke-width="2.5"/>${txt((pa + pb) / 2, rowY.get(p) + 4.5, p.name, { fs, weight: 600, anchor: 'middle', fill: t.text })}`);
  return { h: top + span + 36, svg: [...feeders, ...runs, ...flows, ...pills, ...out].join('\n  ') };
}

export function mapSvg(d, act, t) {
  const topo = topology(d);
  const wide = mapLayout({ a: 112, pill: [292, 428], z: 604, fs: 13.5, sw: 2.2, beside: true }, topo, t);
  const narrow = mapLayout({ a: 0, pill: [96, 208], z: 307, fs: 12, sw: 1.8, beside: false }, topo, t);
  const names = (list) => list.map((p) => p.name).join(', ');
  const label = `Map of ${topo.order.length} products from back end to audience. Each product has its own color, and each bar shows the mix of products behind it. ${topo.backends.map((b) => `${b.name} runs ${names(b.list)}`).join('. ')}. ${topo.channels.map((c) => `${c.name}: ${c.list.length === topo.order.length ? `all ${c.list.length}` : names(c.list)}`).join('. ')}.`;
  return figure(wide.h, label, t, wide.svg, narrow.svg);
}

// ---------------------------------------------------------------------------
// System: how a change ships, drawn as a protection scheme
// ---------------------------------------------------------------------------

/** The lane drawn as tripped, so the figure shows a failed change stopping at the gate. */
const TRIPPED = 2;

export function systemSvg(d, act, t) {
  const { steps, lanes, trip, loop } = d.system;
  const [intent, plan, build, review, check, live] = steps;
  const H = 512, bad = t.scene.beacon;
  const wire = (path) => `<path d="${path}" fill="none" stroke="${t.hot}" stroke-width="10" stroke-opacity="0.14"/><path d="${path}" fill="none" stroke="${t.hot}" stroke-width="2.5"/>`;
  const dead = (path) => `<path d="${path}" fill="none" stroke="${t.muted}" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" stroke-opacity="0.6"/>`;
  const halo = (cx, cy, rs) => rs.map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.hot}" fill-opacity="${[0.16, 0.1, 0.06][i]}"/>`).join('');
  const planBox = (cx, cy, s) => `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="8" fill="${t.bg}" stroke="${t.hot}" stroke-width="2.5"/>`
    + `<path d="M${r1(cx - s * 0.22)} ${r1(cy - s * 0.17)}h${r1(s * 0.44)}M${r1(cx - s * 0.22)} ${cy}h${r1(s * 0.44)}M${r1(cx - s * 0.22)} ${r1(cy + s * 0.17)}h${r1(s * 0.24)}" stroke="${t.hot}" stroke-width="2.5" stroke-linecap="round"/>`;
  const pass = (cx, cy, s, delay) => `<rect class="glow" x="${cx - s / 2 - 5}" y="${cy - s / 2 - 5}" width="${s + 10}" height="${s + 10}" rx="7" fill="${t.hot}" style="animation-delay:${r1(delay)}s"/>${breaker(cx, cy, s, true, t)}`
    + `<path d="M${r1(cx - s * 0.24)} ${r1(cy + s * 0.02)}l${r1(s * 0.17)} ${r1(s * 0.18)}l${r1(s * 0.32)} ${r1(-s * 0.36)}" fill="none" stroke="${t.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fail = (cx, cy, s) => `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="2" fill="${t.bg}" stroke="${bad}" stroke-width="2.4"/>`
    + `<path d="M${r1(cx - s * 0.2)} ${r1(cy - s * 0.2)}l${r1(s * 0.4)} ${r1(s * 0.4)}m0 ${r1(-s * 0.4)}l${r1(-s * 0.4)} ${r1(s * 0.4)}" stroke="${bad}" stroke-width="2.4" stroke-linecap="round"/>`;
  // A gate is a solid wall across every lane.
  const wall = (x, y, w, h, dx) => `<path class="ft" d="M${x} ${y}l${dx} ${-dx * 0.6}h${w}l${-dx} ${dx * 0.6}z"/><path class="fl" d="M${x + w} ${y}l${dx} ${-dx * 0.6}v${h}l${-dx} ${dx * 0.6}z"/><rect class="fr" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  // What passes both gates joins the city.
  const town = (cx, cy, k) => {
    const lot = [[0, -13, 58], [-17, -7, 34], [17, -7, 42], [-34, 0, 20], [34, 0, 24], [0, 0, 28], [-17, 7, 18], [17, 7, 14]];
    return `<ellipse cx="${cx}" cy="${cy}" rx="${r1(74 * k)}" ry="${r1(58 * k)}" fill="${t.hot}" fill-opacity="0.12"/><ellipse cx="${cx}" cy="${cy}" rx="${r1(62 * k)}" ry="${r1(40 * k)}" fill="${t.hot}" fill-opacity="0.14"/>`
      + block(cx, cy + 6 * k, 56 * k, 6 * k, t, { left: t.scene.edge[0], right: t.scene.edge[1], top: t.scene.plate[1] })
      + `<path d="M${r1(cx - 56 * k)} ${r1(cy + 6 * k)}l${r1(56 * k)} ${r1(20.2 * k)} ${r1(56 * k)} ${r1(-20.2 * k)}" fill="none" stroke="${t.hot}" stroke-width="1.6" stroke-linejoin="round"/>`
      + lot.map(([x, y, h]) => block(cx + x * k, cy + y * k, 12 * k, h * k, t, { glass: true })).join('');
  };
  // Each agent's work stacks up along its own branch, and every block lands with a flash.
  const commit = (cx, cy, a, h, i, k) => block(cx, cy, a, h, t, { glass: true, top: t.hot })
    + `<path class="glow" d="M${r1(cx - a)} ${r1(cy - h)}l${a} ${r1(a * 0.36)} ${a} ${r1(-a * 0.36)} ${-a} ${r1(-a * 0.36)}z" fill="${t.spark}" style="animation-delay:${r1(0.9 + k * 0.5 + i * 0.23)}s"/>`;

  // Wide: left to right. Each change keeps its own branch through both gates, then joins main.
  const y = 186, gapY = 66, laneY = lanes.map((_, i) => y + (i - (lanes.length - 1) / 2) * gapY);
  const X = { intent: 24, plan: 136, a: 206, b: 456, review: 506, check: 594, out: 622, live: 716 };
  const enter = (ly) => `M${X.plan} ${y}C${X.plan + 46} ${y} ${X.a - 46} ${ly} ${X.a} ${ly}`;
  const leave = (ly) => `C${X.out + 44} ${ly} ${X.live - 62} ${y} ${X.live - 18} ${y}`;
  const topY = laneY[0] - 34, tallY = laneY.at(-1) - laneY[0] + 68;
  const words = (x, s, max, anchor) => txt(x, 358, s.title, { fs: 16, weight: 700, anchor, fill: t.text })
    + wrapLines(s.detail, max).map((ln, i) => txt(x, 380 + i * 18, ln, { fs: 13, anchor, fill: t.muted })).join('');
  const wide = [
    wire(`M${X.intent} ${y}H${X.plan}`),
    ...laneY.map((ly, i) => (i === TRIPPED ? wire(`${enter(ly)}H${X.check - 14}`) + dead(`M${X.check + 14} ${ly}H${X.out}${leave(ly)}`) : wire(`${enter(ly)}H${X.out}${leave(ly)}`))),
    wall(X.review - 21, topY, 42, tallY, 12), wall(X.check - 21, topY, 42, tallY, 12),
    ...laneY.map((ly) => `<path d="M${X.review - 21} ${ly}h42M${X.check - 21} ${ly}h8" stroke="${t.hot}" stroke-width="2.5"/>`),
    ...laneY.map((ly, i) => flow(`M${X.intent} ${y}H${X.plan}${enter(ly).replace(/^M[^C]+/, '')}H${i === TRIPPED ? X.check - 14 : X.out}${i === TRIPPED ? '' : leave(ly)}`, i * 0.23, t, 4)),
    ...laneY.flatMap((ly, i) => [0, 1, 2, 3, 4].map((k) => commit(X.a + 21 + k * 52, ly, 9, 8 + k * 6, i, k))),
    ...lanes.map((name, i) => txt((X.a + X.b) / 2, laneY[i] + 21, name, { fs: 13, anchor: 'middle', fill: t.text })),
    ...laneY.map((ly, i) => pass(X.review, ly, 26, 3.4 + i * 0.23) + (i === TRIPPED ? fail(X.check, ly, 26) : pass(X.check, ly, 26, 4.1 + i * 0.23))),
    halo(X.intent, y, [28]), source(X.intent, y, 21, t), planBox(X.plan, y, 42), town(X.live, y, 0.86),
    txt((X.review + X.check) / 2, topY - 18, trip, { fs: 13, weight: 600, anchor: 'middle', fill: t.text }),
    words(0, intent, 10), words(X.plan, plan, 15, 'middle'), words((X.a + X.b) / 2, build, 30, 'middle'),
    words(X.review, review, 13, 'middle'), words(X.check, check, 10, 'middle'), words(WIDE_W, live, 13, 'end'),
    `<path d="M${X.live} 422V456a10 10 0 0 1 -10 10H${X.plan + 10}a10 10 0 0 1 -10 -10V444" fill="none" stroke="${t.muted}" stroke-width="1.5" stroke-dasharray="4 5"/>`
      + `<path d="M${X.plan - 5} 449l5 -7l5 7" fill="none" stroke="${t.muted}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    txt((X.plan + X.live) / 2, 471, loop, { fs: 15, weight: 600, anchor: 'middle', fill: t.text, halo: t.bg, haloW: 18 }),
  ].join('\n  ');

  // Narrow: top to bottom, like the commit graph it describes.
  const cx = 45, tx = 112, laneX = lanes.map((_, i) => cx + (i - (lanes.length - 1) / 2) * 26);
  const Y = { intent: 40, plan: 98, a: 148, b: 236, review: 274, check: 336, out: 356, live: 418 };
  const dropIn = (lx) => `M${cx} ${Y.plan}C${cx} ${Y.plan + 32} ${lx} ${Y.a - 32} ${lx} ${Y.a}`;
  const dropOut = (lx) => `C${lx} ${Y.out + 26} ${cx} ${Y.live - 42} ${cx} ${Y.live - 14}`;
  const row = (yy, s) => {
    const lines = wrapLines(s.detail, 27), y0 = yy - (lines.length * 16) / 2 + 3;
    return txt(tx, y0, s.title, { fs: 15, weight: 700, fill: t.text }) + lines.map((ln, i) => txt(tx, y0 + 18 + i * 16, ln, { fs: 12.5, fill: t.muted })).join('');
  };
  const narrow = [
    wire(`M${cx} ${Y.intent}V${Y.plan}`),
    ...laneX.map((lx, i) => (i === TRIPPED ? wire(`${dropIn(lx)}V${Y.check - 10}`) + dead(`M${lx} ${Y.check + 10}V${Y.out}${dropOut(lx)}`) : wire(`${dropIn(lx)}V${Y.out}${dropOut(lx)}`))),
    wall(-6, Y.review - 14, 98, 28, 8), wall(-6, Y.check - 14, 98, 28, 8),
    ...laneX.map((lx, i) => flow(`M${cx} ${Y.intent}V${Y.plan}${dropIn(lx).replace(/^M[^C]+/, '')}V${i === TRIPPED ? Y.check - 10 : Y.out}${i === TRIPPED ? '' : dropOut(lx)}`, i * 0.23, t, 4)),
    ...laneX.flatMap((lx, i) => [0, 1, 2, 3].map((k) => commit(lx, Y.a + 16 + k * 24, 7, 6 + k * 3.4, i, k))),
    ...laneX.map((lx, i) => pass(lx, Y.review, 18, 3.4 + i * 0.23) + (i === TRIPPED ? fail(lx, Y.check, 18) : pass(lx, Y.check, 18, 4.1 + i * 0.23))),
    halo(cx, Y.intent, [23]), source(cx, Y.intent, 17, t), planBox(cx, Y.plan, 34), town(cx, Y.live + 8, 0.62),
    row(Y.intent, intent), row(Y.plan, plan), row((Y.a + Y.b) / 2, build), row(Y.review, review), row(Y.check, check), row(Y.live, live),
    txt(0, 484, `${loop}.`, { fs: 12.5, weight: 600, fill: t.text }),
  ].join('\n  ');
  const label = `How a change ships, drawn as a protection scheme. ${steps.map((s) => `${s.title}: ${s.detail}`).join('. ')}. Lanes: ${[...new Set(lanes)].join(', ')}. ${trip}: one lane is drawn stopped at the test gate. ${loop}.`;
  return figure(H, label, t, wide, narrow);
}

// ---------------------------------------------------------------------------
// Languages: share of source lines
// ---------------------------------------------------------------------------

export function languagesSvg(d, act, t) {
  const langs = d.metrics.languages, H = 212;
  const total = langs.reduce((n, l) => n + l.lines, 0);
  const share = (l) => `${((l.lines / total) * 100).toFixed(l.lines / total < 0.1 ? 1 : 0)}%`;
  const draw = (W, cols, top, rowH) => txt(0, 48, `${fmtBig(total)} lines of source`, { fs: cols > 2 ? 30 : 24, weight: 800, fill: t.text }) + langs.map((l, i) => {
    const gap = cols > 2 ? 28 : 18, w = (W - gap * (cols - 1)) / cols;
    const x = (i % cols) * (w + gap), y = top + Math.floor(i / cols) * rowH;
    return txt(x, y, l.name, { fs: 13, weight: 600, fill: t.text }) + txt(x + w, y, share(l), { fs: 13, anchor: 'end', fill: t.muted })
      + `<rect x="${r1(x)}" y="${y + 9}" width="${r1(w)}" height="8" rx="4" fill="${t.track}"/><rect x="${r1(x)}" y="${y + 9}" width="${r1(Math.max(8, (w * l.lines) / total))}" height="8" rx="4" fill="${t.hot}"/>`;
  }).join('\n  ');
  if (!total) {
    const none = (y) => txt(0, y, 'Source lines: Unknown', { fs: 13, fill: t.muted });
    return figure(H, 'Languages by share of source lines. Unknown: no source was readable at the last refresh.', t, none(110), none(110));
  }
  const label = `Languages by share of ${fmtBig(total)} lines of source: ${langs.map((l) => `${l.name} ${share(l)}`).join(', ')}.`;
  return figure(H, label, t, draw(WIDE_W, 3, 100, 56), draw(NARROW_W, 2, 88, 44));
}
