/**
 * visuals.mjs: the SVG figures for the profile page.
 *
 * Visual language: a utility single-line diagram drawn in one metal. Copper marks
 * whatever is energized; everything else is ink or hairline. Four figures, each with
 * one job: who (hero), what is moving (board), how it ships (system), in what (languages).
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

/** Ink and canvas match GitHub's own; `heat` runs from no commits to the busiest week. */
export const THEMES = {
  dark: {
    bg: '#0d1117', line: '#30363d', text: '#f0f6fc', muted: '#9198a1', hot: '#e8975c', ink: '#0d1117',
    heat: ['#1b2028', '#48301f', '#7d4e2f', '#b87344', '#f3ac76'],
  },
  light: {
    bg: '#ffffff', line: '#d1d9e0', text: '#1f2328', muted: '#59636e', hot: '#a84f16', ink: '#ffffff',
    heat: ['#eff2f5', '#f8d4b8', '#eeb288', '#d17c43', '#96450f'],
  },
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";
const DAY = 86400000;
export const FRESH_DAYS = 14;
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
    @keyframes scroll { to { transform: translateX(var(--period)); } }
    @keyframes flow { 0% { stroke-dashoffset: 4; } 70%, 100% { stroke-dashoffset: -100; } }
    @keyframes glow { 0%, 100% { opacity: 0; } 12% { opacity: .55; } 30% { opacity: 0; } }
    .scroll { animation: scroll 9s linear infinite; }
    .flow { stroke-dasharray: 4 196; stroke-dashoffset: 4; stroke-linecap: round; animation: flow 8s linear infinite; }
    .glow { opacity: 0; animation: glow 8s ease-out infinite; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } .flow { display: none; } }`;

/** One text element. Attribute order is fixed so the layout tests can read it back. */
function txt(x, y, s, o = {}) {
  return `<text x="${r1(x)}" y="${r1(y)}" font-family="${o.mono ? MONO : FONT}" font-size="${o.fs ?? 13}"`
    + `${o.weight ? ` font-weight="${o.weight}"` : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}`
    + `${o.halo ? ` stroke="${o.halo}" stroke-width="${o.haloW ?? 6}" stroke-linejoin="round" paint-order="stroke"` : ''}`
    + ` fill="${o.fill}">${esc(s)}</text>`;
}

const layout = (cls, w, pad, h, inner) =>
  `<svg class="${cls}" viewBox="${-pad} 0 ${w + 2 * pad} ${h}" width="100%" height="${h}" preserveAspectRatio="xMidYMid meet" overflow="visible">
  ${inner}
  </svg>`;

/** Both layouts on one card. The card has no viewBox, so its frame stays crisp at any width. */
function figure(h, label, t, wide, narrow) {
  return `<svg width="100%" height="${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">
  <style>${CSS}
  </style>
  <rect width="100%" height="100%" rx="12" fill="${t.bg}"/>
  ${layout('w', WIDE_W, WIDE_PAD, h, wide)}
  ${layout('n', NARROW_W, NARROW_PAD, h, narrow)}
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
const flow = (path, delay, t, w = 3) => `<path class="flow" pathLength="100" d="${path}" fill="none" stroke="${t.heat[4]}" stroke-width="${w}" style="animation-delay:${r1(delay)}s"/>`;

// ---------------------------------------------------------------------------
// Hero: name, credential, role and four numbers under a three-phase trace
// ---------------------------------------------------------------------------

function phases({ x0, x1, y, amp, period, t, mask }) {
  const wave = (phase) => {
    const pts = [];
    for (let x = x0 - period; x <= x1; x += 6) pts.push(`${pts.length ? 'L' : 'M'}${r1(x)} ${r1(y + amp * Math.sin((x / period) * 2 * Math.PI + phase))}`);
    return pts.join('');
  };
  const trace = (phase, color, w) => `<path d="${wave(phase)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>`;
  return `<g mask="url(#${mask})"><g class="scroll" style="--period:${period}px">${trace(2.094, t.line, 2)}${trace(-2.094, t.line, 2)}${trace(0, t.hot, 2.5)}</g></g>`;
}

export function heroSvg(d, act, t) {
  const m = d.metrics, p = d.profile, H = 292;
  const total = windowTotals(d, act);
  const stats = [
    [String(m.appsInProduction), 'live products'],
    ...(total.commits ? [[num(total.commits), 'commits in 90 days']] : [[fmtBig(m.commits), 'commits']]),
    [String(m.repos), 'repositories'],
    [String(m.engineers), m.engineers === 1 ? 'engineer' : 'engineers'],
  ];
  const name = p.credential ? `${p.name}, ${p.credential}` : p.name;
  const cell = (x, y, [n, l], fs) => txt(x, y, n, { fs, weight: 700, fill: t.text }) + txt(x, y + 22, l, { fs: 13, fill: t.muted });
  const fade = (id, x0, x1, stops) => `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${x0}" y1="0" x2="${x1}" y2="0">${stops.map(([o, a]) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${a}"/>`).join('')}</linearGradient>`
    + `<mask id="${id}" maskUnits="userSpaceOnUse" x="${x0}" y="0" width="${x1 - x0}" height="${H}"><rect x="${x0}" y="0" width="${x1 - x0}" height="${H}" fill="url(#${id}g)"/></mask>`;

  const wide = `${fade('fw', -60, 820, [[0, 0], [0.5, 0], [0.72, 1], [1, 1]])}
  ${phases({ x0: 340, x1: 830, y: 94, amp: 44, period: 210, t, mask: 'fw' })}
  ${txt(0, 88, name, { fs: 54, weight: 700, fill: t.text })}
  ${p.role.map((ln, i) => txt(0, 124 + i * 26, ln, { fs: 19, fill: i ? t.muted : t.text })).join('\n  ')}
  <path d="M0 190H${WIDE_W}" stroke="${t.line}"/>
  ${stats.map((s, i) => cell(i * 200, 234, s, 34)).join('\n  ')}`;
  const roleLines = p.role.flatMap((ln, i) => wrapLines(ln, 38).map((line) => [line, i]));
  const narrow = `${fade('fn', -40, 360, [[0, 0], [0.6, 0], [0.86, 1], [1, 1]])}
  ${phases({ x0: 180, x1: 370, y: 48, amp: 22, period: 110, t, mask: 'fn' })}
  ${txt(0, 62, name, { fs: 38, weight: 700, fill: t.text, halo: t.bg })}
  ${roleLines.map(([ln, i], k) => txt(0, 94 + k * 22, ln, { fs: 14, fill: i ? t.muted : t.text })).join('\n  ')}
  <path d="M0 142H${NARROW_W}" stroke="${t.line}"/>
  ${stats.map((s, i) => cell((i % 2) * 170, 182 + Math.floor(i / 2) * 64, s, 27)).join('\n  ')}`;
  const label = `${name.replace(/\.$/, '')}. ${p.role.join('. ')}. ${stats.map(([n, l]) => `${n} ${l}`).join(', ')}. As of ${m.asOf}.`;
  return figure(H, label, t, wide, narrow);
}

// ---------------------------------------------------------------------------
// Board: the portfolio as one bus, with thirteen weeks of commits per feeder
// ---------------------------------------------------------------------------

/**
 * Upper bounds of the first three heat steps: the quartiles of every non-empty week.
 * Ranking keeps one enormous week from washing out the other hundred.
 */
export function heatCuts(weeks) {
  const sorted = weeks.filter((n) => n > 0).sort((a, b) => a - b);
  return [0.25, 0.5, 0.75].map((q) => sorted[Math.ceil(q * sorted.length) - 1] ?? 0);
}
export const heatLevel = (n, cuts) => (n > 0 ? 1 + cuts.filter((cut) => n > cut).length : 0);

function boardLayout(L, groups, total, act, t) {
  const { W, bus, brk, name, x0, step, cell, fs } = L;
  const weeks = total.weeks?.length || 13;
  const cuts = heatCuts(groups.flatMap((g) => g.list).flatMap((p) => p.weekly || []));
  const out = [], flows = [];
  const most = `${num(cuts[2] + 1)}+`, keyX = W - most.length * 7.2 - 5 * 14 - 4;
  out.push(txt(0, 34, 'Commits per week, 90 days', { fs, weight: 600, fill: t.text }));
  if (total.weeks) {
    out.push(txt(keyX - 4, 34, '0', { fs: 12, anchor: 'end', fill: t.muted }), txt(W, 34, most, { fs: 12, anchor: 'end', fill: t.muted }));
    out.push(...t.heat.map((c, i) => `<rect x="${r1(keyX + i * 14)}" y="24" width="11" height="11" rx="2.5" fill="${c}"/>`));
  }

  // Every column of the grid below adds up to the bar above it.
  const base = 138, tall = 62;
  if (total.weeks) {
    const peak = Math.max(1, ...total.weeks), at = total.weeks.indexOf(peak), last = weeks - 1;
    total.weeks.forEach((n, i) => {
      const h = Math.max(1, (n / peak) * tall), x = x0 + i * step;
      out.push(`<rect x="${r1(x)}" y="${r1(base - h)}" width="${cell}" height="${r1(h)}" rx="${Math.min(2, r1(h / 2))}" fill="${i === at || i === last ? t.hot : t.heat[2]}"/>`);
    });
    const tag = (i) => txt(i === last ? x0 + i * step + cell : x0 + i * step + cell / 2, base - (total.weeks[i] / peak) * tall - 7, num(total.weeks[i]), { fs: 12, weight: 600, anchor: i === last ? 'end' : 'middle', fill: t.text });
    out.push(tag(at));
    if (last - at > L.apart) out.push(tag(last));
  }
  out.push(txt(name, base, 'All products', { fs, weight: 600, fill: t.text }));
  out.push(txt(W, base, num(total.commits), { fs, weight: 700, anchor: 'end', fill: t.text }));

  const top = base - 5;
  let y = base + 20, busFrom = top + L.src, lastRow = y;
  groups.forEach((g, gi) => {
    y += 18;
    out.push(txt(name, y, g.category, { fs: 12, fill: t.muted }));
    const first = y + 20;
    g.list.forEach((p, i) => {
      const cy = first + i * 28, on = isFresh(p, act);
      const tone = on ? t.hot : t.muted;
      out.push(`<path d="M${bus} ${cy}H${name - 7}" stroke="${tone}" stroke-width="1.5"${on ? '' : ' stroke-dasharray="2 3"'}/>${breaker(brk, cy, 10, on, t)}`);
      if (on) flows.push(flow(`M${bus} ${top + L.src}V${cy}H${name - 7}`, flows.length * 0.35, t));
      out.push(txt(name, cy + 4.5, p.name, { fs, weight: 600, fill: on ? t.text : t.muted }));
      if (L.ver) {
        const parked = /^live\b/i.test(p.status) ? '' : p.status.toLowerCase();
        out.push(txt(L.ver, cy + 4.5, parked || realVersion(p.version) || '', { fs: 12, fill: t.muted }));
      }
      if (p.weekly) p.weekly.forEach((n, k) => out.push(`<rect x="${r1(x0 + k * step)}" y="${cy - 9}" width="${cell}" height="18" rx="2.5" fill="${t.heat[heatLevel(n, cuts)]}"/>`));
      else out.push(txt(x0, cy + 4.5, 'not measured', { fs: 12, fill: t.muted }));
      out.push(txt(W, cy + 4.5, p.recent == null ? '\u2013' : num(p.recent), { fs, anchor: 'end', fill: t.text }));
      lastRow = cy;
    });
    y = lastRow + 16;
    if (gi === groups.length - 1) y = lastRow;
  });
  const spine = `<path d="M${bus} ${busFrom}V${lastRow}" stroke="${t.hot}" stroke-width="4" stroke-linecap="round"/>`;
  const ky = lastRow + 42;
  const key = [
    breaker(brk, ky - 4.5, 10, true, t), txt(name, ky, `shipped in the last ${FRESH_DAYS} days`, { fs: 12, fill: t.muted }),
    act?.asOf ? txt(W, ky, fmtDate(act.asOf), { fs: 12, anchor: 'end', fill: t.muted }) : '',
  ];
  return { h: ky + 24, svg: [spine, ...out, ...key, ...flows, source(bus, top, L.src, t)].join('\n  ') };
}

export function boardSvg(d, act, t) {
  const groups = portfolio(d, act), total = windowTotals(d, act);
  const wide = boardLayout({ W: WIDE_W, bus: 12, brk: 34, name: 56, ver: 182, x0: 286, step: 31, cell: 27, fs: 14, src: 12, apart: 1 }, groups, total, act, t);
  const narrow = boardLayout({ W: NARROW_W, bus: 9, brk: 22, name: 36, ver: 0, x0: 142, step: 10.6, cell: 8.6, fs: 12.5, src: 9, apart: 3 }, groups, total, act, t);
  const all = groups.flatMap((g) => g.list);
  const most = total.weeks && Math.max(...total.weeks), latest = total.weeks?.at(-1);
  const peak = !total.weeks ? '' : latest === most ? ` The latest week was the busiest, with ${num(most)}.` : ` The busiest week had ${num(most)}; the latest had ${num(latest)}.`;
  const label = `Single-line diagram of the portfolio with commits per week over the 90 days to ${act?.asOf}. ${num(total.commits)} commits across ${total.measured} products.${peak} `
    + `${groups.map((g) => `${g.category}: ${g.list.map((p) => `${p.name} ${p.recent == null ? 'not measured' : num(p.recent)}`).join(', ')}`).join('. ')}. `
    + `${total.fresh} of ${total.products} shipped in the last ${FRESH_DAYS} days${total.fresh < total.products ? `; quiet: ${all.filter((p) => !isFresh(p, act)).map((p) => p.name).join(', ')}` : ''}.`;
  return figure(wide.h, label, t, wide.svg, narrow.svg);
}

// ---------------------------------------------------------------------------
// System: how a change ships, drawn as a protection scheme
// ---------------------------------------------------------------------------

export function systemSvg(d, act, t) {
  const { steps, lanes, trip, loop } = d.system;
  const [intent, plan, build, review, check, live] = steps;
  const H = 424;
  const wire = (path, o = '') => `<path d="${path}" fill="none" stroke="${t.hot}" stroke-width="2"${o}/>`;
  const planBox = (cx, cy, s) => `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="6" fill="${t.bg}" stroke="${t.hot}" stroke-width="2"/>`
    + `<path d="M${cx - s * 0.22} ${cy - s * 0.17}h${r1(s * 0.44)}M${cx - s * 0.22} ${cy}h${r1(s * 0.44)}M${cx - s * 0.22} ${cy + s * 0.17}h${r1(s * 0.24)}" stroke="${t.hot}" stroke-width="2" stroke-linecap="round"/>`;
  const gate = (cx, cy, s, delay) => `<rect class="glow" x="${cx - s / 2 - 6}" y="${cy - s / 2 - 6}" width="${s + 12}" height="${s + 12}" rx="7" fill="${t.hot}" style="animation-delay:${delay}s"/>${breaker(cx, cy, s, true, t)}`
    + `<path d="M${cx - s * 0.24} ${cy + s * 0.02}l${r1(s * 0.17)} ${r1(s * 0.18)}l${r1(s * 0.32)} ${r1(-s * 0.36)}" fill="none" stroke="${t.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const target = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.bg}" stroke="${t.hot}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r1(r * 0.38)}" fill="${t.hot}"/>`;

  // Wide: left to right. Lanes fan out from the plan and meet again before the gates.
  const y = 132, laneY = lanes.map((_, i) => y + (i - (lanes.length - 1) / 2) * 44);
  const X = { intent: 20, plan: 166, out: 200, a: 222, b: 436, in: 458, review: 506, check: 610, live: 730 };
  const lanePath = (ly) => `M${X.plan} ${y}H${X.out}C${X.a - 6} ${y} ${X.out + 6} ${ly} ${X.a} ${ly}H${X.b}C${X.in - 6} ${ly} ${X.b + 6} ${y} ${X.in} ${y}H${X.review}`;
  const words = (x, s, max, anchor) => txt(x, 262, s.title, { fs: 15, weight: 700, anchor, fill: t.text })
    + wrapLines(s.detail, max).map((ln, i) => txt(x, 283 + i * 18, ln, { fs: 13, anchor, fill: t.muted })).join('');
  const wide = [
    wire(`M${X.intent} ${y}H${X.plan}M${X.review} ${y}H${X.live}`),
    ...laneY.map((ly) => wire(lanePath(ly))),
    ...laneY.map((ly) => flow(`M${X.intent} ${y}H${X.plan}${lanePath(ly).replace(/^M[^H]+/, '')}H${X.live}`, 0, t, 4)),
    ...lanes.map((name, i) => `<rect x="${X.a}" y="${laneY[i] - 15}" width="${X.b - X.a}" height="30" rx="6" fill="${t.bg}" stroke="${t.line}"/>`
      + `<rect class="glow" x="${X.a}" y="${laneY[i] - 15}" width="${X.b - X.a}" height="30" rx="6" fill="none" stroke="${t.hot}" stroke-width="2" style="animation-delay:${r1(1.4 + i * 0.15)}s"/>`
      + txt((X.a + X.b) / 2, laneY[i] + 4.5, name, { fs: 13, anchor: 'middle', fill: t.text })),
    source(X.intent, y, 18, t), planBox(X.plan, y, 36), gate(X.review, y, 30, 3.6), gate(X.check, y, 30, 4.5), target(X.live, y, 18),
    `<path d="M${X.review} ${y - 34}v-10H${X.check}v10" fill="none" stroke="${t.muted}" stroke-width="1"/>`,
    txt((X.review + X.check) / 2, y - 54, trip, { fs: 13, anchor: 'middle', fill: t.muted }),
    words(0, intent, 15), words(X.plan, plan, 15, 'middle'), words((X.a + X.b) / 2, build, 27, 'middle'),
    words(X.review, review, 14, 'middle'), words(X.check, check, 14, 'middle'), words(WIDE_W, live, 13, 'end'),
    `<path d="M${X.live} 344V372a8 8 0 0 1 -8 8H${X.plan + 8}a8 8 0 0 1 -8 -8V340" fill="none" stroke="${t.muted}" stroke-width="1.5" stroke-dasharray="4 5"/>`
      + `<path d="M${X.plan - 5} 346l5 -7l5 7" fill="none" stroke="${t.muted}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    txt((X.plan + X.live) / 2, 384.5, loop, { fs: 13, anchor: 'middle', fill: t.text, halo: t.bg, haloW: 16 }),
  ].join('\n  ');

  // Narrow: top to bottom, like the commit graph it describes.
  const cx = 34, tx = 88;
  const Y = { intent: 42, plan: 96, a: 150, b: 210, review: 258, check: 310, live: 362 };
  const laneX = lanes.map((_, i) => cx + (i - (lanes.length - 1) / 2) * 17);
  const drop = (lx) => `M${cx} ${Y.plan}V${Y.a - 30}C${cx} ${Y.a - 12} ${lx} ${Y.a - 22} ${lx} ${Y.a - 4}V${Y.b + 4}C${lx} ${Y.b + 22} ${cx} ${Y.b + 12} ${cx} ${Y.b + 30}V${Y.review}`;
  const row = (yy, s) => {
    const lines = wrapLines(s.detail, 32);
    const y0 = yy - (lines.length * 17) / 2 + 3;
    return txt(tx, y0, s.title, { fs: 15, weight: 700, fill: t.text }) + lines.map((ln, i) => txt(tx, y0 + 18 + i * 17, ln, { fs: 12.5, fill: t.muted })).join('');
  };
  const narrow = [
    wire(`M${cx} ${Y.intent}V${Y.plan}M${cx} ${Y.review}V${Y.live}`),
    ...laneX.map((lx) => wire(drop(lx))),
    ...laneX.map((lx) => flow(`M${cx} ${Y.intent}V${Y.plan}${drop(lx).replace(/^M[^V]+/, '')}V${Y.live}`, 0, t, 4)),
    ...laneX.map((lx) => `<rect x="${lx - 5}" y="${Y.a + 8}" width="10" height="46" rx="3" fill="${t.bg}" stroke="${t.hot}" stroke-width="1.5"/>`),
    source(cx, Y.intent, 15, t), planBox(cx, Y.plan, 30), gate(cx, Y.review, 26, 3.6), gate(cx, Y.check, 26, 4.5), target(cx, Y.live, 15),
    row(Y.intent, intent), row(Y.plan, plan), row((Y.a + Y.b) / 2, build), row(Y.review, review), row(Y.check, check), row(Y.live, live),
    `<path d="M${cx} ${Y.live + 18}V${Y.live + 27}a8 8 0 0 1 -8 8H16a8 8 0 0 1 -8 -8V${Y.live + 14}" fill="none" stroke="${t.muted}" stroke-width="1.5" stroke-dasharray="3 3"/>`
      + `<path d="M3 ${Y.live + 20}l5 -7l5 7" fill="none" stroke="${t.muted}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    txt(tx, Y.live + 38, loop, { fs: 12.5, fill: t.text }),
  ].join('\n  ');
  const label = `How a change ships, drawn as a protection scheme. ${steps.map((s) => `${s.title}: ${s.detail}`).join('. ')}. Lanes: ${[...new Set(lanes)].join(', ')}. ${trip}. ${loop}.`;
  return figure(H, label, t, wide, narrow);
}

// ---------------------------------------------------------------------------
// Languages: share of source lines
// ---------------------------------------------------------------------------

export function languagesSvg(d, act, t) {
  const langs = d.metrics.languages, H = 124;
  const total = langs.reduce((n, l) => n + l.lines, 0);
  const share = (l) => `${((l.lines / total) * 100).toFixed(l.lines / total < 0.1 ? 1 : 0)}%`;
  const draw = (W, cols, top, rowH) => langs.map((l, i) => {
    const gap = 16, w = (W - gap * (cols - 1)) / cols;
    const x = (i % cols) * (w + gap), y = top + Math.floor(i / cols) * rowH;
    return txt(x, y, l.name, { fs: 13, fill: t.text }) + txt(x + w, y, share(l), { fs: 13, anchor: 'end', fill: t.muted })
      + `<rect x="${r1(x)}" y="${y + 9}" width="${r1(w)}" height="4" rx="2" fill="${t.heat[0]}"/><rect x="${r1(x)}" y="${y + 9}" width="${r1(Math.max(3, (w * l.lines) / total))}" height="4" rx="2" fill="${t.hot}"/>`;
  }).join('\n  ');
  if (!total) {
    const none = (y) => txt(0, y, 'Source lines: Unknown', { fs: 13, fill: t.muted });
    return figure(H, 'Languages by share of source lines. Unknown: no source was readable at the last refresh.', t, none(66), none(66));
  }
  const label = `Languages by share of ${fmtBig(total)} lines of source: ${langs.map((l) => `${l.name} ${share(l)}`).join(', ')}.`;
  return figure(H, label, t, draw(WIDE_W, 3, 42, 44), draw(NARROW_W, 2, 30, 34));
}
