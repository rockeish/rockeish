#!/usr/bin/env node
/**
 * generate-showcase.mjs
 *
 * Regenerates the ENTIRE README and every visual asset from data (projects.json
 * + activity.json). Nothing on the page is hand-maintained — edit the data (or
 * this generator), never the rendered output. A stamp-guarded local schedule
 * refreshes the public profile.
 *
 * Every infographic is ANIMATED with CSS keyframes (so prefers-reduced-motion
 * switches the motion off) and ships a LIGHT and a DARK variant, swapped by the
 * reader's GitHub theme via <picture> + prefers-color-scheme. The un-animated
 * base state is the finished graphic. Cards live in visuals.mjs:
 *   assets/hero.{light,dark}.svg      — three-phase scope behind the name, stat grid
 *   assets/grid.{light,dark}.svg      — portfolio as a single-line diagram
 *   assets/tiles.{light,dark}.svg     — per-product meters (from activity)
 *   assets/pipeline.{light,dark}.svg  — ship pipeline as a gated circuit
 *   assets/languages.{light,dark}.svg — language donut
 *   assets/cadence.{light,dark}.svg   — 90-day commit dial (from activity)
 *   assets/commits.{light,dark}.svg   — commit treemap
 *   README.md                         — the whole file
 *
 * SVGs are self-contained (own background, system fonts, no external refs).
 * The script is idempotent.
 *
 * Usage: node scripts/generate-showcase.mjs
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { esc, fmtDate, mdCell } from './showcase-format.mjs';
import { THEMES, FRESH_DAYS, heroSvg, gridSvg, tilesSvg, pipelineSvg, languagesSvg, cadenceSvg, commitsSvg } from './visuals.mjs';
import { repositoryInventory, requireCheckoutRoot, requireCountReceipt } from './repository-registry.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const data = JSON.parse(readFileSync(join(ROOT, 'data', 'projects.json'), 'utf8'));
const activity = existsSync(join(ROOT, 'data', 'activity.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'data', 'activity.json'), 'utf8'))
  : null;

// Computed metrics win over the declared ones.
//
// `projects.json` carried these as hand-typed literals and they froze at
// 2026-07-11: the hero claimed "4 apps in production" while five were live, and
// a commit total that predated EngiByte, JaLingo and TheLoop. The collector now
// derives them from the repositories themselves, so the headline cannot drift
// from reality again. Declared values remain as the fallback for anything the
// collector cannot compute (lines of source, tracked files) and for a run with
// no local checkouts.
if (activity?.metrics) {
  data.metrics = { ...data.metrics, ...activity.metrics };
}

// ---------------------------------------------------------------------------
// Helpers and SVG cards (see visuals.mjs)
// ---------------------------------------------------------------------------

export { esc, fmtDate, mdCell };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const SVGS = {
  hero: heroSvg,
  grid: gridSvg,
  tiles: tilesSvg,
  pipeline: pipelineSvg,
  languages: languagesSvg,
  ...(activity?.repos?.length ? { cadence: cadenceSvg } : {}),
  commits: commitsSvg,
};

/** Render every SVG in every theme, used by main() and by the tests. */
export function renderAll() {
  const out = {};
  for (const [name, fn] of Object.entries(SVGS)) {
    out[name] = {};
    for (const [theme, t] of Object.entries(THEMES)) out[name][theme] = fn(data, activity, t);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Badges (shields.io, flat-square)
// ---------------------------------------------------------------------------

const BADGE = {
  TypeScript: ['3178C6', 'typescript', 'white'], JavaScript: ['F7DF1E', 'javascript', 'black'],
  React: ['20232A', 'react', '61DAFB'], 'Next.js': ['000000', 'nextdotjs', 'white'],
  'Node.js': ['5FA04E', 'nodedotjs', 'white'], Express: ['000000', 'express', 'white'],
  Vite: ['646CFF', 'vite', 'white'], 'Tailwind CSS': ['06B6D4', 'tailwindcss', 'white'],
  'Radix UI': ['161618', 'radixui', 'white'], Capacitor: ['119EFF', 'capacitor', 'white'],
  Firebase: ['DD2C00', 'firebase', 'white'], 'Firebase Hosting': ['FFCA28', 'firebase', 'black'],
  Supabase: ['3FCF8E', 'supabase', 'white'], PostgreSQL: ['4169E1', 'postgresql', 'white'],
  pgvector: ['4169E1', 'postgresql', 'white'], Vercel: ['000000', 'vercel', 'white'],
  'GitHub Actions': ['2088FF', 'githubactions', 'white'], Turborepo: ['EF4444', 'turborepo', 'white'],
  Cloudflare: ['F38020', 'cloudflare', 'white'], Zod: ['3E67B1', 'zod', 'white'],
  Sentry: ['362D59', 'sentry', 'white'], RevenueCat: ['F25A5A', '', ''],
  Doppler: ['3391FF', 'doppler', 'white'], ESLint: ['4B32C3', 'eslint', 'white'],
  Prettier: ['F7B93E', 'prettier', 'black'],
  PHP: ['777BB4', 'php', 'white'], SQL: ['4479A1', 'postgresql', 'white'],
  Python: ['3776AB', 'python', 'white'], Bash: ['4EAA25', 'gnubash', 'white'],
  WordPress: ['21759B', 'wordpress', 'white'],
};
function badge(name) {
  const [c, logo, lc] = BADGE[name] || ['1b2942', '', ''];
  const label = encodeURIComponent(name).replace(/-/g, '--');
  return `<img src="https://img.shields.io/badge/${label}-${c}?style=flat-square${logo ? `&logo=${logo}&logoColor=${lc || 'white'}` : ''}" alt="${esc(name)}">`;
}
function linkBadge(label, color, logo, url, logoColor = 'white') {
  const lb = encodeURIComponent(label).replace(/-/g, '--');
  return `<a href="${url}"><img src="https://img.shields.io/badge/${lb}-${color}?style=flat-square${logo ? `&logo=${logo}&logoColor=${logoColor}` : ''}" alt="${esc(label)}"></a>`;
}

// ---------------------------------------------------------------------------
// README pieces
// ---------------------------------------------------------------------------

const HERO_BADGES = ['TypeScript', 'React', 'Next.js', 'Node.js', 'Firebase', 'Supabase', 'PostgreSQL', 'Capacitor', 'Vercel', 'GitHub Actions'];

function centered(inner) { return `<p align="center">\n  ${inner}\n</p>`; }

/** <picture> that swaps light/dark by the reader's GitHub theme */
function picture(name, alt, width, center = false) {
  const w = width === '100%' ? ' width="100%"' : ` width="${width}"`;
  const pic = `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/${name}.dark.svg">
  <img src="assets/${name}.light.svg" alt="${esc(alt)}"${w}>
</picture>`;
  return center ? `<p align="center">${pic}</p>` : pic;
}

function selectedWorkTable(projects) {
  const rows = projects.map((p) => {
    let link = p.url ? `[Live ↗](${p.url})` : '—';
    if (p.links?.appStore) link = `[App Store ↗](${p.links.appStore}) · [Play ↗](${p.links.googlePlay})`;
    const name = p.url ? `**[${p.name}](${p.url})**` : `**${p.name}**`;
    return `| ${name} <br><sub>\`${p.status}\`</sub> | ${p.tagline} | ${p.stack.join(' · ')} | ${link} |`;
  }).join('\n');
  return `| Project | What it does | Stack | Live |\n|---|---|---|---|\n${rows}`;
}
function deepDive(p) {
  const body = Object.entries(p.deepdive).map(([k, v]) => `**${k}.** ${v}`).join('\n\n');
  return `<details>\n<summary><b>${esc(p.name)} — deep dive</b></summary>\n\n${body}\n\n</details>`;
}
function stackDetails(stack) {
  const groups = Object.entries(stack).map(([g, items]) => `**${g}**  \n${items.map(badge).join(' ')}`).join('\n\n');
  return `<details>\n<summary><b>Full stack &amp; tooling</b></summary>\n\n${groups}\n\n</details>`;
}
function commandTable(p) {
  return `| Command | What it does |\n|---|---|\n${p.commands.map((c) => `| \`/${c.name}\` | ${c.does} |`).join('\n')}`;
}
export function recentlyShipped(act) {
  if (!act?.repos?.length) return null;
  const rows = act.repos.filter((r) => r.name !== 'this profile').map((r) => {
    const ver = r.version && !/^v?0\.0\./.test(r.version) ? `\`${mdCell(r.version)}\`` : '—';
    return `| **${mdCell(r.name)}** | ${ver} | ${r.recent != null ? r.recent.toLocaleString('en-US') : '—'} |`;
  }).join('\n');
  return `<sub>Still shipping — latest version and commit volume over the last 90 days, as of ${fmtDate(act.asOf)}. Regenerated from git, not hand-edited.</sub>\n\n| Product | Latest | Commits · 90d |\n|---|---|---|\n${rows}`;
}
function wakaSection(w) {
  if (!w?.enabled || !w.username || w.username.startsWith('REPLACE')) return null;
  const q = `username=${encodeURIComponent(w.username)}&layout=compact&langs_count=6&hide_border=true&bg_color=0b1220&title_color=38bdf8&text_color=e6edf3&icon_color=818cf8`;
  return `<sub>Editor time tracked by WakaTime — honest across public and private repos, because it counts keystrokes, not the contribution graph.</sub>\n\n<img src="https://github-readme-stats.vercel.app/api/wakatime?${q}" alt="Coding time by language over the last week (WakaTime)" width="480">`;
}
function connectRow(d) {
  const c = d.connect;
  const b = [
    linkBadge('GitHub', '181717', 'github', c.github || 'https://github.com/rockeish'),
    linkBadge('LinkedIn', '0A66C2', 'linkedin', c.linkedin),
    linkBadge('Portfolio', '0b1220', 'safari', c.hub),
    linkBadge('ParentPod', '111111', 'appstore', c.flagship),
  ];
  const social = { Instagram: ['E4405F', 'instagram'], TikTok: ['000000', 'tiktok'], X: ['000000', 'x'] };
  for (const s of c.socials) { const [col, logo] = social[s.label] || ['1b2942', '']; b.push(linkBadge(s.label, col, logo, s.url)); }
  return centered(b.join('\n  '));
}

// ---------------------------------------------------------------------------
// README assembly
// ---------------------------------------------------------------------------

/** Alt text for a card is its own aria-label, which each card builds from the data. */
const altFor = (name, d, act) => {
  const svg = SVGS[name]?.(d, act, THEMES.light);
  const label = /aria-label="([^"]*)"/.exec(svg || '')?.[1] || name;
  return label.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
};

/** Two cards side by side; each is a light/dark <picture>. */
function pair(left, right) {
  return `<table>\n<tr>\n<td width="50%">\n\n${left}\n\n</td>\n<td width="50%">\n\n${right}\n\n</td>\n</tr>\n</table>`;
}

export function buildReadme(d, act) {
  const m = d.metrics;
  const hasActivity = Boolean(act?.repos?.length);
  const alt = (name) => altFor(name, d, act);
  const fresh = hasActivity ? act.repos.filter((r) => r.name !== 'this profile' && r.lastShipped
    && Date.parse(act.asOf) - Date.parse(r.lastShipped) <= FRESH_DAYS * 86400000).length : 0;

  const S = [];
  const add = (nav, title, ...body) => { const b = body.filter(Boolean).join('\n\n'); if (b) S.push({ nav, title, body: b }); };

  add('What I build', 'What I build',
    'By day, I lead reliability-compliance work in the energy sector. Outside that role, I design, build, ship, and operate the products below, using a review-and-test system to keep changes traceable.',
    '**Currently**\n\n' + d.currently.map((x) => `- ${x}`).join('\n'));

  add('Portfolio', 'The portfolio',
    `${m.repos} repositories, one system: a shared hub for distribution, a portfolio of products, two back ends, and native + web delivery connected by common release controls.${hasActivity ? ` ${fresh} of ${d.architecture.apps.length} products shipped in the last two weeks and are drawn energized.` : ''}`,
    picture('grid', alt('grid'), '100%'),
    hasActivity ? picture('tiles', alt('tiles'), '100%') : null);

  add('How I ship', 'How I ship',
    picture('pipeline', alt('pipeline'), '100%'),
    d.platform.summary,
    commandTable(d.platform),
    `**Shared engineering standards:** ${d.platform.standards.map((s) => `\`${s}\``).join(' · ')} — maintained centrally and applied according to each repository's stack and risk profile.`);

  add('By the numbers', 'By the numbers',
    `<sub>History snapshot dated ${fmtDate(m.asOf)}. Repository count covers all non-archived repositories owned on GitHub, including infrastructure.${act?.repoCount ? ` Count observed ${esc(act.repoCount.asOf)}.` : ''} Commits cover ${m.historyCoverage?.commitsMeasured ?? m.commitsByRepo.length} of ${m.repos} repositories; source lines cover ${m.historyCoverage?.sourceMeasured ?? m.commitsByRepo.length} of ${m.repos}. Unavailable history is outside these measured subtotals.</sub>`,
    hasActivity ? pair(picture('languages', alt('languages'), '100%'), picture('cadence', alt('cadence'), '100%')) : picture('languages', alt('languages'), '100%'),
    picture('commits', alt('commits'), '100%'));

  add('Recently shipped', 'Recently shipped', recentlyShipped(act));
  add('Time', 'Where the time goes', wakaSection(d.waka));

  add('Selected work', 'Selected work',
    selectedWorkTable(d.projects),
    d.projects.filter((p) => p.deepdive).map(deepDive).join('\n\n'),
    stackDetails(d.stack));

  add('Practices', 'Engineering practices', d.practices.map((x) => `- ${x}`).join('\n'));
  add('Connect', 'Connect', connectRow(d));

  const nav = centered(S.map((s) => `<a href="#${slug(s.title)}">${s.nav}</a>`).join('\n  &nbsp;·&nbsp;\n  '));
  const header = [
    picture('hero', alt('hero'), '100%'),
    centered(HERO_BADGES.map(badge).join('\n  ')),
    nav,
  ];
  const body = S.map((s) => `## ${s.title}\n\n${s.body}`);
  const updated = d.profile.lastUpdated ? `Last updated: ${d.profile.lastUpdated}\n\n` : '';
  const footer = `---\n\n${updated}<sub>App repositories are private — this work ships to production, not public forks. This entire page — copy, tables, and every animated SVG (light + dark) — is generated from data (<a href="data/projects.json">projects.json</a> + <a href="data/activity.json">activity.json</a>) by <a href="scripts/generate-showcase.mjs"><code>generate-showcase.mjs</code></a> and refreshed by a stamp-guarded local schedule. Short link to this page → <b><a href="${d.profile.github || 'https://github.com/rockeish'}">github.com/rockeish</a></b> · full portfolio → <b><a href="${d.profile.hub}">beyondvolatility.com</a></b>.</sub>`;

  return [...header, ...body, footer].join('\n\n') + '\n';
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const { receipt } = repositoryInventory();
  requireCheckoutRoot();
  requireCountReceipt(activity, receipt);
  mkdirSync(join(ROOT, 'assets'), { recursive: true });
  const written = [];
  const kept = new Set();
  for (const [name, themes] of Object.entries(renderAll())) {
    for (const [theme, svg] of Object.entries(themes)) {
      const file = `${name}.${theme}.svg`;
      writeFileSync(join(ROOT, 'assets', file), svg);
      written.push(file);
      kept.add(file);
    }
  }
  // Drop cards that no longer exist so a renamed visual cannot linger as a dead file.
  for (const file of readdirSync(join(ROOT, 'assets'))) {
    if (file.endsWith('.svg') && !kept.has(file)) unlinkSync(join(ROOT, 'assets', file));
  }
  console.log('assets:', written.join(', '));
  writeFileSync(join(ROOT, 'README.md'), buildReadme(data, activity));
  console.log('README.md written.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
