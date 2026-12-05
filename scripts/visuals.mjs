/**
 * visuals.mjs: the SVG cards for the profile page.
 *
 * Visual language: power systems and oscilloscopes. A three-phase scope hero, the
 * portfolio drawn as a single-line diagram, product meters, a gated circuit for
 * the delivery pipeline, a donut, concentric dial and ranked commit bars. Full cards are drawn
 * at FULL_W so text stays readable in a phone-width column.
 *
 * Rules every card follows (GitHub renders SVGs through camo inside <img>):
 *  - no scripts, external fonts/images or foreignObject; system font stack only
 *  - CSS animation only, so prefers-reduced-motion switches all motion off
 *  - the un-animated base state is the finished graphic; animation only moves or
 *    brightens content that is already visible
 *  - every number comes from the data files; nothing is invented here
 *
 * Each card is a pure function (data, activity, theme) -> SVG string.
 */

import { esc, fmtBig, fmtDate, fmtShort, num } from './showcase-format.mjs';

export const THEMES = {
  dark: {
    bg: '#060b10', panel: '#0c141c', panel2: '#101b26', line: '#1d2d3b', grid: '#112130', text: '#e8f1f2', muted: '#8ca2af',
    pa: '#fbbf24', pb: '#34d399', pc: '#38bdf8', ok: '#4ade80', halo: '#060b10', ink: '#04090d',
    series: ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#7d93a3'],
  },
  light: {
    bg: '#fbfcfd', panel: '#f0f4f7', panel2: '#e7edf2', line: '#c4d1da', grid: '#e1e8ee', text: '#0f2230', muted: '#4a6171',
    pa: '#b45309', pb: '#047857', pc: '#0369a1', ok: '#15803d', halo: '#fbfcfd', ink: '#ffffff',
    series: ['#0369a1', '#047857', '#b45309', '#be185d', '#6d28d9', '#c2410c', '#5f7788'],
  },
};

const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";
const DAY = 86400000;
export const FRESH_DAYS = 14;
/** Full-width cards are drawn at 440 units so a 340px phone column shows 13-unit text at 10px or larger. */
export const FULL_W = 440;

const r1 = (n) => Math.round(n * 10) / 10;

const CSS = `
    @keyframes scroll { to { transform: translateX(190px); } }
    @keyframes flow { from { stroke-dashoffset: 5; } to { stroke-dashoffset: -100; } }
    @keyframes halo { 0%, 100% { opacity: .25; } 50% { opacity: .85; } }
    @keyframes blink { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
    @keyframes gauge { from { stroke-opacity: .55; } }
    @keyframes lit { 0%, 100% { stroke-opacity: .5; } 6%, 20% { stroke-opacity: 1; } }
    @keyframes litfill { 0%, 100% { fill-opacity: 0; } 6%, 20% { fill-opacity: .22; } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes scan { to { transform: translateX(var(--span, 700px)); } }
    .scroll { animation: scroll 7s linear infinite; }
    .flow { stroke-dasharray: 5 195; stroke-dashoffset: 5; stroke-linecap: round; animation: flow 3.2s linear infinite; }
    .halo { animation: halo 2.8s ease-in-out infinite; }
    .blink { animation: blink 2.4s ease-in-out infinite; }
    .gauge { animation: gauge 1.6s ease-out; }
    .gate { animation: lit 6s ease-in-out infinite; }
    .gatefill { animation: litfill 6s ease-in-out infinite; }
    .spin { animation: spin 90s linear infinite; }
    .scan { animation: scan 9s linear infinite; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .flow, .scan { display: none; } }`;

/** One text element. Attribute order is fixed so the collision test can read it back. */
function txt(x, y, s, o = {}) {
  const fill = o.fill;
  return `<text x="${r1(x)}" y="${r1(y)}" font-family="${o.mono ? MONO : FONT}" font-size="${o.fs ?? 13}"`
    + `${o.weight ? ` font-weight="${o.weight}"` : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}`
    + `${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.halo ? ` stroke="${o.halo}" stroke-width="${o.haloW ?? 5}" stroke-linejoin="round" paint-order="stroke"` : ''}`
    + ` fill="${fill}"${o.cls ? ` class="${o.cls}"` : ''}>${esc(s)}</text>`;
}

function doc(w, h, inner, label, t) {
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">
  <style>${CSS}
  </style>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="16" fill="${t.bg}" stroke="${t.line}"/>
  ${inner}
</svg>`;
}

/** Break a label into lines no longer than max characters, never dropping words. */
export function wrapLines(s, max) {
  const words = String(s).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

const products = (d, act) => {
  const rows = new Map((act?.repos || []).map((x) => [x.name, x]));
  return d.architecture.apps.map((name) => ({ name, ...(rows.get(name) || {}) }));
};
const isFresh = (row, act) => Boolean(row.lastShipped && act?.asOf
  && Date.parse(act.asOf) - Date.parse(row.lastShipped) <= FRESH_DAYS * DAY);
const realVersion = (v) => (v && !/^v?0\.0\./.test(v) ? v : null);

export function initials(name) {
  const caps = name.replace(/[^A-Za-z ]/g, '').match(/[A-Z]/g) || [];
  if (caps.length >= 2) return caps.slice(0, 2).join('');
  return name.slice(0, 2);
}

// ---------------------------------------------------------------------------
// Hero: three-phase scope behind the name, with a stat grid
// ---------------------------------------------------------------------------

function sinePath(amp, period, phase, y0, x0, x1) {
  const pts = [];
  for (let x = x0; x <= x1; x += 5) {
    pts.push(`${pts.length ? 'L' : 'M'}${r1(x)} ${r1(y0 + amp * Math.sin(((x / period) * 2 * Math.PI) + phase))}`);
  }
  return pts.join('');
}

export function heroSvg(d, act, t) {
  const m = d.metrics;
  const W = FULL_W, screenH = 226, period = 150, mid = 118, amp = 50, mx = 28;
  const cov = m.historyCoverage;
  const stats = [
    [String(m.repos), 'REPOSITORIES'],
    [fmtBig(m.commits), 'COMMITS'],
    [fmtBig(m.linesOfSource), 'SOURCE LINES'],
    [String(m.appsInProduction), 'LIVE APPS'],
    [String(m.engineers), 'ENGINEER'],
  ];
  const gap = 10, cellH = 76, top = 244;
  let grid = '';
  for (let x = 37; x < W; x += 37) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${screenH}" stroke="${t.grid}"/>`;
  for (let y = mid % 37; y < screenH; y += 37) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${t.grid}"/>`;
  const ticks = [];
  for (let x = 0; x <= W; x += 7.4) ticks.push(`M${r1(x)} ${mid - (Math.round(x / 7.4) % 5 === 0 ? 5 : 2.5)}v${Math.round(x / 7.4) % 5 === 0 ? 10 : 5}`);
  const waves = [[t.pa, 0], [t.pb, -2 * Math.PI / 3], [t.pc, 2 * Math.PI / 3]].map(([color, ph]) => {
    const p = sinePath(amp, period, ph, mid, -period, W);
    return `<g class="scroll" style="animation-duration:5.5s"><path d="${p}" fill="none" stroke="${color}" stroke-width="7" opacity="0.10" stroke-linejoin="round"/>`
      + `<path d="${p}" fill="none" stroke="${color}" stroke-width="2.2" opacity="0.75" stroke-linejoin="round"/></g>`;
  }).join('\n    ');
  // Three cells on the first row, two wider ones on the second.
  const rowsOf = [stats.slice(0, 3), stats.slice(3)];
  let k = 0;
  const statCells = rowsOf.map((row, ri) => {
    const cw = (W - 2 * mx - gap * (row.length - 1)) / row.length;
    return row.map(([n, l], i) => {
      const x = mx + i * (cw + gap), y = top + ri * (cellH + gap), c = [t.pa, t.pb, t.pc][k++ % 3];
      return `<g>
    <rect x="${r1(x)}" y="${y}" width="${r1(cw)}" height="${cellH}" rx="10" fill="${t.panel}" stroke="${t.line}"/>
    <path d="M${r1(x + 10)} ${y}v8M${r1(x + 10)} ${y}h8" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${txt(x + cw / 2, y + 40, n, { fs: n.length > 6 ? 22 : 30, weight: 700, mono: true, anchor: 'middle', fill: t.text })}
    ${txt(x + cw / 2, y + 62, l, { fs: 13, anchor: 'middle', ls: 0.5, fill: t.muted })}
  </g>`;
    }).join('\n  ');
  }).join('\n  ');
  const site = d.profile.hub.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const note = `${cov ? `Measured across ${cov.commitsMeasured} of ${m.repos} repositories · ` : ''}snapshot ${fmtDate(m.asOf)}`;
  const noteLines = wrapLines(note, 48);
  const noteY = top + 2 * cellH + gap + 26;
  const H = noteY + (noteLines.length - 1) * 18 + 18;
  const legend = ['A', 'B', 'C'].map((p, i) => {
    const x = mx + 6 + i * 42;
    return `<path d="M${x} 34h16" stroke="${[t.pa, t.pb, t.pc][i]}" stroke-width="3" stroke-linecap="round"/>${txt(x + 21, 39, p, { fs: 13, weight: 700, mono: true, fill: t.muted })}`;
  }).join('');
  const roleLines = wrapLines(d.profile.role, 30);
  const inner = `<linearGradient id="fadeGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0.15"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.15"/><stop offset="0.85" stop-color="#fff" stop-opacity="1"/>
  </linearGradient>
  <mask id="fadeLeft" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${screenH}"><rect x="0" y="0" width="${W}" height="${screenH}" fill="url(#fadeGrad)"/></mask>
  <clipPath id="scope"><rect x="1" y="1" width="${W - 2}" height="${screenH}" rx="15"/></clipPath>
  <g clip-path="url(#scope)">
    <rect x="1" y="1" width="${W - 2}" height="${screenH}" fill="${t.panel}" opacity="0.55"/>
    ${grid}
    <path d="${ticks.join('')}" stroke="${t.muted}" stroke-width="1" opacity="0.5" fill="none"/>
    <line x1="0" y1="${mid}" x2="${W}" y2="${mid}" stroke="${t.muted}" opacity="0.35"/>
    <g mask="url(#fadeLeft)">${waves}</g>
    <rect class="scan" x="-6" y="0" width="2" height="${screenH}" fill="${t.pb}" opacity="0.35" style="--span:${W + 12}px"/>
  </g>
  ${legend}
  ${txt(W - mx, 39, `${site} ↗`, { fs: 14, weight: 600, anchor: 'end', fill: t.pc })}
  ${txt(mx, 106, d.profile.name, { fs: 58, weight: 800, fill: t.text, halo: t.halo, haloW: 8 })}
  ${roleLines.map((ln, i) => txt(mx, 142 + i * 22, ln, { fs: 18, fill: t.text, halo: t.halo, haloW: 6 })).join('\n  ')}
  ${txt(mx, 142 + roleLines.length * 22 + 10, 'Production systems · deliberate delivery', { fs: 14, fill: t.muted, halo: t.halo, haloW: 5 })}
  ${statCells}
  ${noteLines.map((ln, i) => txt(mx, noteY + i * 18, ln, { fs: 13, fill: t.muted })).join('\n  ')}`;
  const label = `${d.profile.name}, ${d.profile.role}. ${m.repos} repositories, ${fmtBig(m.commits)} commits, ${fmtBig(m.linesOfSource)} source lines, ${m.appsInProduction} live apps, ${m.engineers} engineer. Snapshot ${m.asOf}.`;
  return doc(W, H, inner, label, t);
}

// ---------------------------------------------------------------------------
// Single-line diagram
// ---------------------------------------------------------------------------

function transformer(cx, cy, color, t) {
  return `<circle cx="${cx - 8}" cy="${cy}" r="13" fill="${t.bg}" stroke="${color}" stroke-width="2"/>
    <circle cx="${cx + 8}" cy="${cy}" r="13" fill="none" stroke="${color}" stroke-width="2"/>`;
}
function source(cx, cy, color, t) {
  return `<circle cx="${cx}" cy="${cy}" r="16" fill="${t.bg}" stroke="${color}" stroke-width="2"/>
    <path d="M${cx - 9} ${cy}c3 -8 6 -8 9 0s6 8 9 0" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
}
function breaker(cx, cy, closed, color, t) {
  return closed
    ? `<rect x="${cx - 6}" y="${cy - 7}" width="12" height="14" rx="2" fill="${color}" stroke="${color}"/>`
    : `<rect x="${cx - 6}" y="${cy - 7}" width="12" height="14" rx="2" fill="${t.bg}" stroke="${t.muted}" stroke-width="1.5"/>`;
}

export function gridSvg(d, act, t) {
  const W = FULL_W, mx = 28, perRow = 3;
  const a = d.architecture;
  // Three incoming feeders: the hub, the back ends and the delivery targets, one item per line.
  const items = (arr) => arr.flatMap((x) => String(x).split(' · ')).flatMap((x) => wrapLines(x, 16));
  const sources = [
    { head: 'HUB', lines: items(['Beyond Volatility']), kind: 'hub', full: 'Beyond Volatility' },
    { head: 'BACK ENDS', lines: items(a.backends), kind: 'tx', full: a.backends.join(', ') },
    { head: 'DELIVERY', lines: items(a.delivery), kind: 'tx', full: a.delivery.join(', ') },
  ];
  const list = products(d, act);
  const rows = Math.ceil(list.length / perRow);
  const srcSlot = (W - 2 * mx) / sources.length;
  const maxLines = Math.max(...sources.map((x) => x.lines.length));
  const symY = 78 + maxLines * 17 + 22;
  const busTop = symY + 52;
  const busY = (i) => busTop + i * 150;
  const busH = 18, boxH = 58, slot = (W - 2 * mx) / perRow, boxW = Math.floor(slot) - 8, feed = 46;
  // Product names step down in size until they keep 8px of padding inside the box.
  const nameSize = (name) => [15, 14, 13].find((fs) => name.length * fs * 0.6 + 16 <= boxW) ?? 13;
  let s = txt(mx, 30, 'Portfolio single-line diagram', { fs: 15, weight: 600, fill: t.muted });
  sources.forEach((src, i) => {
    const cx = mx + srcSlot * (i + 0.5);
    const color = src.kind === 'hub' ? t.pa : t.pc;
    s += txt(cx, 60, src.head, { fs: 13, weight: 700, anchor: 'middle', ls: 1, fill: color });
    src.lines.forEach((ln, li) => { s += txt(cx, 80 + li * 17, ln, { fs: 13, anchor: 'middle', fill: t.text }); });
    s += src.kind === 'hub' ? source(cx, symY, color, t) : transformer(cx, symY, color, t);
    const y0 = symY + 17, y1 = busY(0);
    s += `<path d="M${r1(cx)} ${y0}V${y1}" stroke="${color}" stroke-width="2" fill="none"/>`;
    s += breaker(cx, (y0 + y1) / 2 + 2, true, color, t);
    s += `<path class="flow" pathLength="100" d="M${r1(cx)} ${y0}V${y1}" stroke="${t.ok}" stroke-width="3" fill="none" style="animation-delay:-${(i * 0.9).toFixed(2)}s"/>`;
  });
  const bars = [];
  for (let b = 0; b < rows; b++) {
    const y = busY(b);
    bars.push(`<rect x="${mx - 8}" y="${y}" width="${W - 2 * mx + 16}" height="${busH}" rx="4" fill="${b === 0 ? t.pa : t.pc}"/>`);
    bars.push(txt(W / 2, y + 14, b === 0 ? 'MAIN BUS · DELIVERY' : `BUS ${b + 1}`, { fs: 13, weight: 700, anchor: 'middle', ls: 2, fill: t.ink }));
    if (b > 0) { // bus tie
      const tx = mx - 16, y0 = busY(b - 1) + busH, y1 = y;
      bars.push(`<path d="M${tx} ${y0}V${y1}" stroke="${t.pa}" stroke-width="2" fill="none"/><path d="M${tx} ${y0}h8M${tx} ${y1 + busH / 2}h8" stroke="${t.pa}" stroke-width="2"/>`);
      bars.push(breaker(tx, (y0 + y1) / 2, true, t.pa, t));
    }
  }
  s += '\n  ' + bars.join('\n  ');
  let nFresh = 0;
  list.forEach((p, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const cx = mx + slot * (col + 0.5);
    const fresh = isFresh(p, act);
    if (fresh) nFresh++;
    const y0 = busY(row) + busH, yb = y0 + feed, x = cx - boxW / 2;
    const stroke = fresh ? t.ok : t.line;
    s += `\n  <g>`;
    s += `<path d="M${r1(cx)} ${y0}V${yb}" stroke="${fresh ? t.ok : t.muted}" stroke-width="2" ${fresh ? '' : 'stroke-dasharray="3 5" opacity="0.7" '}fill="none"/>`;
    s += breaker(cx, y0 + 20, fresh, t.ok, t);
    if (fresh) {
      s += `<path class="flow" pathLength="100" d="M${r1(cx)} ${y0}V${yb}" stroke="${t.ok}" stroke-width="3" fill="none" style="animation-delay:-${((i * 0.37) % 3.2).toFixed(2)}s"/>`;
      s += `<rect class="halo" x="${r1(x - 4)}" y="${yb - 4}" width="${boxW + 8}" height="${boxH + 8}" rx="13" fill="none" stroke="${t.ok}" stroke-width="2" opacity="0.5"/>`;
    }
    s += `<rect x="${r1(x)}" y="${yb}" width="${boxW}" height="${boxH}" rx="10" fill="${t.panel}" stroke="${stroke}" stroke-width="${fresh ? 1.6 : 1}"/>`;
    s += `<circle cx="${r1(x + boxW - 10)}" cy="${yb + 10}" r="3.5" fill="${fresh ? t.ok : t.muted}"${fresh ? ' class="blink"' : ' opacity="0.5"'}/>`;
    s += txt(cx, yb + 27, p.name, { fs: nameSize(p.name), weight: 700, anchor: 'middle', fill: fresh ? t.text : t.muted });
    s += txt(cx, yb + 46, realVersion(p.version) || '—', { fs: 13, mono: true, anchor: 'middle', fill: t.muted });
    s += '</g>';
  });
  const ly = busY(rows - 1) + busH + feed + boxH + 34;
  const H = ly + 34;
  s += `\n  <circle cx="${mx + 5}" cy="${ly - 4}" r="4" fill="${t.ok}" class="blink"/>${txt(mx + 18, ly, `energized: shipped in the last ${FRESH_DAYS} days`, { fs: 13, fill: t.muted })}`;
  s += `\n  <rect x="${mx}" y="${ly + 11}" width="10" height="12" rx="2" fill="${t.bg}" stroke="${t.muted}" stroke-width="1.5"/>${txt(mx + 18, ly + 22, 'dim: quiet this fortnight', { fs: 13, fill: t.muted })}`;
  const label = `Single-line diagram of the portfolio. A delivery bus is fed by ${sources.map((x) => x.full).join(', ')}, and feeds ${list.length} products. ${nFresh} of ${list.length} shipped in the last ${FRESH_DAYS} days and are drawn energized: ${list.filter((p) => isFresh(p, act)).map((p) => p.name).join(', ') || 'none'}.`;
  return doc(W, H, s, label, t);
}

// ---------------------------------------------------------------------------
// Product tiles with commit gauges
// ---------------------------------------------------------------------------

export function tilesSvg(d, act, t) {
  const W = FULL_W, mx = 24, gy = 12, tw = W - 2 * mx, th = 92, top = 64;
  const list = products(d, act).filter((p) => p.recent != null);
  const status = new Map(d.projects.map((p) => [p.name, String(p.status).split(' · ')[0]]));
  const max = Math.max(...list.map((p) => p.recent), 1);
  const H = top + list.length * (th + gy) - gy + 24;
  let s = txt(mx, 30, 'Product meters', { fs: 15, weight: 600, fill: t.muted });
  if (act?.asOf) s += txt(W - mx, 30, `as of ${fmtDate(act.asOf)}`, { fs: 13, anchor: 'end', fill: t.muted });
  s += txt(mx, 50, 'Gauge: commits over the last 90 days', { fs: 13, fill: t.muted });
  list.forEach((p, i) => {
    const x = mx, y = top + i * (th + gy);
    const fresh = isFresh(p, act);
    const stat = status.get(p.name) || 'Live';
    const live = /^live$/i.test(stat);
    const led = !live ? t.pa : fresh ? t.ok : t.muted;
    const col = fresh ? t.ok : t.pc;
    const gcx = x + tw - 52, gcy = y + 60, gr = 30;
    const pct = Math.max(3, Math.round((p.recent / max) * 100));
    const a = Math.PI * (1 - pct / 100);
    const tip = `${r1(gcx + gr * Math.cos(a))} ${r1(gcy - gr * Math.sin(a))}`;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const an = Math.PI * (1 - f);
      return `M${r1(gcx + (gr + 7) * Math.cos(an))} ${r1(gcy - (gr + 7) * Math.sin(an))}L${r1(gcx + (gr + 11) * Math.cos(an))} ${r1(gcy - (gr + 11) * Math.sin(an))}`;
    }).join('');
    const hx = x + 38, hy = y + th / 2, hr = 23;
    const hex = [0, 1, 2, 3, 4, 5].map((k) => `${r1(hx + hr * Math.cos(Math.PI / 3 * k - Math.PI / 2))},${r1(hy + hr * Math.sin(Math.PI / 3 * k - Math.PI / 2))}`).join(' ');
    const shipped = p.lastShipped ? `shipped ${fmtShort(p.lastShipped)}` : 'no ship date';
    s += `\n  <g>
  <rect x="${r1(x)}" y="${y}" width="${r1(tw)}" height="${th}" rx="12" fill="${t.panel}" stroke="${fresh ? t.ok : t.line}" ${fresh ? 'stroke-opacity="0.7"' : ''}/>
  <polygon points="${hex}" fill="${t.bg}" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
  ${txt(hx, hy + 5, initials(p.name), { fs: 15, weight: 800, anchor: 'middle', fill: col })}
  ${txt(x + 74, y + 32, p.name, { fs: 17, weight: 700, fill: t.text })}
  ${txt(x + 74, y + 54, realVersion(p.version) || 'no release label', { fs: 13, mono: true, fill: t.muted })}
  <circle cx="${x + 79}" cy="${y + 71}" r="4" fill="${led}"${fresh && live ? ' class="blink"' : ' opacity="0.8"'}/>
  ${txt(x + 89, y + 76, `${stat.toUpperCase()} · ${shipped}`, { fs: 13, fill: led === t.muted ? t.muted : led })}
  <path d="${ticks}" stroke="${t.muted}" stroke-width="1.2" opacity="0.6" fill="none"/>
  <path d="M${gcx - gr} ${gcy}A${gr} ${gr} 0 0 1 ${gcx + gr} ${gcy}" pathLength="100" fill="none" stroke="${t.line}" stroke-width="8" stroke-linecap="round"/>
  <path class="gauge" d="M${gcx - gr} ${gcy}A${gr} ${gr} 0 0 1 ${gcx + gr} ${gcy}" pathLength="100" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${pct} 100"/>
  <circle cx="${tip.split(' ')[0]}" cy="${tip.split(' ')[1]}" r="2.5" fill="${t.bg}"/>
  ${txt(gcx, gcy - 4, num(p.recent), { fs: 18, weight: 700, mono: true, anchor: 'middle', fill: t.text })}
  ${txt(gcx, gcy + 20, 'commits', { fs: 13, anchor: 'middle', fill: t.muted })}
  </g>`;
  });
  const label = `Product meters. ${list.map((p) => `${p.name} ${realVersion(p.version) || 'unversioned'}, last shipped ${p.lastShipped}, ${p.recent} commits in 90 days`).join('; ')}.`;
  return doc(W, H, s, label, t);
}

// ---------------------------------------------------------------------------
// Pipeline as a gated circuit
// ---------------------------------------------------------------------------

const ICONS = {
  PLAN: 'M-9 -12h18a2 2 0 0 1 2 2v20a2 2 0 0 1 -2 2h-18a2 2 0 0 1 -2 -2v-20a2 2 0 0 1 2 -2zM-5 -4h10M-5 1h10M-5 6h5',
  BUILD: 'M-6 -8l-8 8l8 8M6 -8l8 8l-8 8M3 -12l-6 24',
  VERIFY: 'M0 -13l11 5v10c0 6 -5 10 -11 12c-6 -2 -11 -6 -11 -12v-10zM-5 1l4 4l7 -9',
  SHIP: 'M0 9v-19M-7 -3l7 -7l7 7M-11 14h22',
};

export function pipelineSvg(d, act, t) {
  // Drawn top to bottom so each gate's description gets the full width on a phone.
  const W = FULL_W, mx = 28, steps = d.pipeline, gs = 52, gx = mx + gs / 2, tx = mx + gs + 22;
  const colors = [t.pc, t.pb, t.pa, t.ok];
  const wrapped = steps.map((p) => wrapLines(p.detail, 36));
  const tops = [];
  let y = 54;
  for (const w of wrapped) { tops.push(y); y += Math.max(gs, 28 + w.length * 19) + 24; }
  const H = y;
  const cys = tops.map((t0) => t0 + gs / 2);
  const trace = `M${gx} ${cys[0]}V${cys[cys.length - 1]}`;
  let s = txt(mx, 30, 'How a change ships', { fs: 15, weight: 600, fill: t.muted });
  s += `\n  <path d="${trace}" stroke="${t.line}" stroke-width="3" fill="none"/>
  <path class="flow" pathLength="100" d="${trace}" stroke="${t.ok}" stroke-width="4" fill="none" style="animation-duration:6s"/>`;
  steps.forEach((p, i) => {
    const col = colors[i % colors.length], x = mx, y0 = tops[i], cy = cys[i];
    const delay = (i * 1.5).toFixed(1);
    const icon = ICONS[String(p.phase).toUpperCase()] || 'M0 -12l12 12l-12 12l-12 -12z';
    s += `\n  <g>
  <rect x="${x}" y="${y0}" width="${gs}" height="${gs}" rx="13" fill="${t.bg}"/>
  <rect class="gatefill" x="${x}" y="${y0}" width="${gs}" height="${gs}" rx="13" fill="${col}" fill-opacity="0" style="animation-delay:${delay}s"/>
  <rect class="gate" x="${x}" y="${y0}" width="${gs}" height="${gs}" rx="13" fill="none" stroke="${col}" stroke-width="2.5" stroke-opacity="0.85" style="animation-delay:${delay}s"/>
  <g transform="translate(${gx} ${cy})"><path d="${icon}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>
  ${txt(tx, y0 + 18, `${String(i + 1).padStart(2, '0')}  ${String(p.phase)}`, { fs: 17, weight: 700, ls: 1, fill: t.text })}`;
    wrapped[i].forEach((ln, li) => { s += `\n  ${txt(tx, y0 + 42 + li * 19, ln, { fs: 14, fill: t.muted })}`; });
    s += '\n  </g>';
  });
  const label = `Delivery pipeline drawn as a circuit with four gates: ${steps.map((p) => `${p.phase}: ${p.detail}`).join('. ')}.`;
  return doc(W, H, s, label, t);
}

// ---------------------------------------------------------------------------
// Language mix donut (half width)
// ---------------------------------------------------------------------------

export const HALF_W = 380;

export function languagesSvg(d, act, t) {
  const langs = d.metrics.languages;
  const total = langs.reduce((n, l) => n + l.lines, 0);
  const W = HALF_W, H = 420, cx = W / 2, cy = 188, rad = 90, sw = 30, gap = 0.7;
  const col = (i, name) => (name === 'Other' ? t.series[t.series.length - 1] : t.series[i % (t.series.length - 1)]);
  let s = txt(24, 30, 'Language mix', { fs: 14, fill: t.muted });
  s += `\n  <circle class="spin" cx="${cx}" cy="${cy}" r="${rad + 26}" fill="none" stroke="${t.line}" stroke-dasharray="2 9" style="transform-origin:${cx}px ${cy}px"/>`;
  s += `\n  <circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${t.panel}" stroke-width="${sw}"/>`;
  let acc = 0;
  langs.forEach((l, i) => {
    const p = (l.lines / total) * 100;
    const len = Math.max(0.5, p - gap);
    s += `\n  <circle class="gauge" cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${col(i, l.name)}" stroke-width="${sw}" pathLength="100" stroke-dasharray="${len.toFixed(2)} ${(100 - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
    acc += p;
  });
  s += `\n  ${txt(cx, cy + 4, fmtBig(total), { fs: 30, weight: 700, mono: true, anchor: 'middle', fill: t.text })}`;
  s += `\n  ${txt(cx, cy + 26, 'lines of source', { fs: 12, anchor: 'middle', fill: t.muted })}`;
  const colW = (W - 48) / 2;
  langs.forEach((l, i) => {
    const x = 24 + (i % 2) * colW, y = 336 + Math.floor(i / 2) * 24;
    const pct = `${((l.lines / total) * 100).toFixed(1)}%`;
    s += `\n  <rect x="${x}" y="${y - 11}" width="12" height="12" rx="3" fill="${col(i, l.name)}"/>${txt(x + 19, y, l.name, { fs: 13, fill: t.text })}${txt(x + colW - 12, y, pct, { fs: 13, mono: true, anchor: 'end', fill: t.muted })}`;
  });
  const label = `Language mix across ${fmtBig(total)} lines of tracked source: ${langs.map((l) => `${l.name} ${((l.lines / total) * 100).toFixed(1)}%`).join(', ')}.`;
  return doc(W, H, s, label, t);
}

// ---------------------------------------------------------------------------
// Cadence dial: concentric rings of 90-day commits (half width)
// ---------------------------------------------------------------------------

export function cadenceSvg(d, act, t) {
  const rows = (act?.repos || []).filter((x) => x.name !== 'this profile' && x.recent != null)
    .sort((x, y) => y.recent - x.recent);
  const W = HALF_W, cx = HALF_W / 2, step = 13, inner = 34, sw = 8, sweep = 75;
  const rout = inner + step * (rows.length - 1), cy = 62 + rout + 6, H = Math.round(cy + rout + sw / 2 + 24);
  const max = Math.max(...rows.map((x) => x.recent), 1);
  const total = rows.reduce((n, x) => n + x.recent, 0);
  let s = txt(24, 30, 'Cadence: 90-day commits', { fs: 14, fill: t.muted });
  rows.forEach((row, k) => {
    const R = rout - step * k;
    const color = [t.pc, t.pb, t.pa][k % 3];
    const len = Math.max(1.5, (row.recent / max) * sweep);
    s += `\n  <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${t.line}" stroke-width="${sw}" pathLength="100" stroke-dasharray="${sweep} 100" stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>`;
    s += `\n  <circle class="gauge" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${color}" stroke-width="${sw}" pathLength="100" stroke-dasharray="${len.toFixed(2)} 100" stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>`;
    s += `\n  ${txt(cx - 10, cy - R + 4, `${row.name}  ${num(row.recent)}`, { fs: 11.5, anchor: 'end', fill: isFresh(row, act) ? t.text : t.muted })}`;
  });
  s += `\n  ${txt(cx, cy, fmtBig(total), { fs: 18, weight: 700, mono: true, anchor: 'middle', fill: t.text })}`;
  s += `\n  ${txt(cx, cy + 15, 'commits', { fs: 11.5, anchor: 'middle', fill: t.muted })}`;
  if (act?.asOf) s += `\n  ${txt(W - 24, 30, `as of ${fmtDate(act.asOf)}`, { fs: 12, anchor: 'end', fill: t.muted })}`;
  const label = `Cadence dial of commits over the trailing 90 days, as of ${act?.asOf}: ${rows.map((x) => `${x.name} ${x.recent}`).join('; ')}. ${num(total)} in total.`;
  return doc(W, H, s, label, t);
}

// ---------------------------------------------------------------------------
// Commits by repository
// ---------------------------------------------------------------------------

export function commitsSvg(d, act, t) {
  // Ranked bars: every repository keeps a readable label at phone width, unlike treemap cells.
  const m = d.metrics;
  const W = FULL_W, mx = 24, top = 70, rowH = 38, barH = 9;
  const items = m.commitsByRepo.map((r) => ({ label: r.label, value: r.commits })).sort((a, b) => b.value - a.value);
  const max = Math.max(...items.map((i) => i.value), 1);
  let s = txt(mx, 30, 'Commits by repository', { fs: 15, weight: 600, fill: t.muted });
  s += txt(W - mx, 30, `${fmtBig(m.commits)} measured`, { fs: 13, anchor: 'end', fill: t.muted });
  s += txt(mx, 50, 'Bar length is share of the largest', { fs: 13, fill: t.muted });
  items.forEach((it, i) => {
    const other = /^other/i.test(it.label);
    const color = other ? t.series[t.series.length - 1] : t.series[i % (t.series.length - 1)];
    const y = top + i * rowH, bw = Math.max(4, ((W - 2 * mx) * it.value) / max);
    s += `\n  ${txt(mx, y + 14, it.label, { fs: 14, weight: 600, fill: other ? t.muted : t.text })}${txt(W - mx, y + 14, num(it.value), { fs: 14, mono: true, anchor: 'end', fill: t.muted })}`;
    s += `\n  <rect x="${mx}" y="${y + 21}" width="${W - 2 * mx}" height="${barH}" rx="4.5" fill="${t.panel2}"/>`;
    s += `<rect class="gauge" x="${mx}" y="${y + 21}" width="${r1(bw)}" height="${barH}" rx="4.5" fill="${color}" fill-opacity="${other ? 0.6 : 0.9}"/>`;
  });
  const H = top + items.length * rowH + 16;
  s += `\n  <rect class="scan" x="${mx - 6}" y="${top}" width="2" height="${items.length * rowH - 8}" fill="${t.pb}" opacity="0.35" style="--span:${W - 2 * mx + 12}px"/>`;
  const label = `Commits by repository, ${fmtBig(m.commits)} measured in total: ${items.map((i) => `${i.label} ${num(i.value)}`).join('; ')}.`;
  return doc(W, H, s, label, t);
}
