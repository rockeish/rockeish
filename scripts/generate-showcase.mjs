#!/usr/bin/env node
/**
 * generate-showcase.mjs
 *
 * Regenerates the ENTIRE README and every visual asset from data (projects.json
 * + activity.json). Nothing on the page is hand-maintained — edit the data (or
 * this generator), never the rendered output. A stamp-guarded local schedule
 * refreshes the public profile.
 *
 * Every figure ships a LIGHT and a DARK file, swapped by the reader's GitHub theme
 * via <picture> + prefers-color-scheme, and each file holds a wide and a narrow
 * layout (see visuals.mjs for why). Motion is CSS only, so prefers-reduced-motion
 * switches it off, and the un-animated state is the finished graphic.
 *   assets/hero.{light,dark}.svg      — name, credential, role, four numbers
 *   assets/board.{light,dark}.svg     — portfolio one-line with 13 weeks of commits
 *   assets/system.{light,dark}.svg    — how a change ships
 *   assets/languages.{light,dark}.svg — share of source lines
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
import { esc, fmtBig, fmtDate, fmtShort, mdCell, num } from './showcase-format.mjs';
import {
  THEMES, FRESH_DAYS, boardSvg, figureHeight, heroSvg, languagesSvg, mapSvg, portfolio, realVersion, systemSvg, topology, windowTotals,
} from './visuals.mjs';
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

const SVGS = { hero: heroSvg, board: boardSvg, map: mapSvg, system: systemSvg, languages: languagesSvg };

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
// README pieces
// ---------------------------------------------------------------------------

/**
 * One figure in both themes. The label and height are read from the drawn SVG, so alt text
 * always states the published numbers and the page holds the right space before images load.
 */
function picture(name, d, act) {
  const svg = SVGS[name](d, act, THEMES.light);
  const label = /aria-label="([^"]*)"/.exec(svg)[1];
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/${name}.dark.svg">
  <img src="assets/${name}.light.svg" alt="${label}" width="100%" height="${figureHeight(svg)}">
</picture>`;
}

const link = ({ label, url }) => `<a href="${esc(url)}">${esc(label)}</a>`;
const fold = (summary, body, open = false) => `<details${open ? ' open' : ''}>\n<summary>${summary}</summary>\n\n${body}\n\n</details>`;

/** One entry per product, two short lines, so it reads top to bottom on a phone. */
function productEntry(p) {
  const status = /^live\b/i.test(p.status) ? '' : ` (${p.status.toLowerCase()})`;
  const links = [
    ...(p.more || []),
    ...(p.links?.appStore ? [{ label: 'App Store', url: p.links.appStore }] : []),
    ...(p.links?.googlePlay ? [{ label: 'Google Play', url: p.links.googlePlay }] : []),
  ].map((x) => `[${x.label}](${x.url})`);
  return `- **[${p.name}](${p.url})**${status}. ${[p.tagline, p.note].filter(Boolean).join(' ')}  \n  <sub>${[p.stack.join(', '), ...links].join(' · ')}</sub>`;
}

function productList(projects) {
  const groups = new Map();
  for (const p of projects) groups.set(p.category, [...(groups.get(p.category) || []), p]);
  return [...groups].map(([category, list]) => `### ${category}\n\n${list.map(productEntry).join('\n')}`).join('\n\n');
}

/** A flagship reads like any other product, with its engineering one tap away (the first is already open). */
function flagship(p, open) {
  const body = Object.entries(p.deepdive).map(([k, v]) => `**${k}.** ${v}`).join('\n\n');
  return `${productEntry(p).slice(2).replace('  \n  ', '  \n')}\n\n${fold('How it works', body, open)}`;
}

/** The board's numbers as a table: exact values, and the readable form for anyone who cannot see the figure. */
export function numbersTable(d, act) {
  if (!act?.repos?.length) return null;
  const allTime = new Map((d.metrics.commitsByRepo || []).map((r) => [r.label, r.commits]));
  const cell = (n) => (n == null ? '–' : num(n));
  const rows = portfolio(d, act).flatMap((g) => g.list).map((p) => {
    const version = realVersion(p.version) ? `\`${mdCell(p.version)}\`` : '–';
    return `| **${mdCell(p.name)}** | ${version} | ${p.lastShipped ? fmtShort(p.lastShipped) : '–'} | ${cell(p.recent)} | ${cell(allTime.get(p.name))} |`;
  });
  return `| Product | Version | Shipped | 90 days | All time |\n|---|---|---|--:|--:|\n${rows.join('\n')}`;
}

function wakaSection(w) {
  if (!w?.enabled || !w.username || w.username.startsWith('REPLACE')) return null;
  const q = `username=${encodeURIComponent(w.username)}&layout=compact&langs_count=6&hide_border=true&bg_color=0b1220&title_color=38bdf8&text_color=e6edf3&icon_color=818cf8`;
  return `<sub>Editor time tracked by WakaTime — honest across public and private repos, because it counts keystrokes, not the contribution graph.</sub>\n\n<img src="https://github-readme-stats.vercel.app/api/wakatime?${q}" alt="Coding time by language over the last week (WakaTime)" width="480">`;
}

// ---------------------------------------------------------------------------
// README assembly
// ---------------------------------------------------------------------------

export function buildReadme(d, act) {
  const m = d.metrics, p = d.profile, c = d.connect;
  const total = windowTotals(d, act);
  const cover = m.historyCoverage;
  const fig = (name) => picture(name, d, act);
  const S = [];
  const add = (title, ...body) => { const b = body.filter(Boolean).join('\n\n'); if (b) S.push({ title, body: b }); };

  const table = numbersTable(d, act);
  add('Portfolio',
    total.measured ? `${total.fresh === total.products ? `All ${total.products}` : `${total.fresh} of ${total.products}`} products shipped in the last ${FRESH_DAYS} days.` : null,
    fig('board'),
    table && fold('Exact numbers', `${table}\n\n<sub>All time: ${num(m.commits)} commits and ${fmtBig(m.linesOfSource)} source lines.${cover ? ` Commits cover ${cover.commitsMeasured} of ${m.repos} repositories; source lines cover ${cover.sourceMeasured} of ${m.repos}.` : ''} A dash means no separate total. Nothing is estimated.</sub>`));

  const topo = topology(d);
  if (topo.order.length) {
    const count = (name) => topo.channels.find((x) => x.name === name)?.list.length;
    const stores = [['App Store', count('App Store')], ['Google Play', count('Google Play')]].filter(([, n]) => n).map(([name, n]) => `${n} on ${name === 'App Store' ? 'the App Store' : name}`);
    add('Architecture',
      `${topo.order.length} products on ${topo.backends.length} back ends (${topo.backends.map((b) => b.name).join(' and ')})${stores.length ? `, ${stores.join(' and ')}` : ''}. They share one set of release controls. Follow a color from a back end, through its product, to the places people can open it.`,
      fig('map'));
  }

  add('How I ship with AI',
    d.system.lead,
    fig('system'),
    d.system.rules.map((x) => `- ${x}`).join('\n'),
    fold('Commands and shared standards', `| Command | What it does |\n|---|---|\n${d.system.commands.map((x) => `| \`/${x.name}\` | ${x.does} |`).join('\n')}\n\nEvery repository starts from the same written standards: ${d.system.standards.map((x) => `\`${x}\``).join(', ')}.`));

  const flagships = d.flagships.map((name) => d.projects.find((x) => x.name === name)).filter((x) => x?.deepdive);
  add('Flagships', flagships.map((x, i) => flagship(x, i === 0)).join('\n\n'));
  add('More products', productList(d.projects.filter((x) => !flagships.includes(x))));
  add('Stack and practices',
    fig('languages'),
    Object.entries(d.stack).map(([g, items]) => `**${g}:** ${items.join(', ')}`).join('  \n'),
    d.practices.map((x) => `- ${x}`).join('\n'));
  add('Where the time goes', wakaSection(d.waka));
  add('Connect',
    `**[LinkedIn](${c.linkedin})** · **[beyondvolatility.com](${c.hub})** · ParentPod on ${c.socials.map((x) => `[${x.label}](${x.url})`).join(', ')}`);

  // LinkedIn stands in for Connect, so the one link a recruiter needs is a single tap.
  const nav = [...S.filter((s) => s.title !== 'Connect').map((s) => `<a href="#${slug(s.title)}">${s.title}</a>`), `<a href="${esc(c.linkedin)}">LinkedIn</a>`];
  const header = [
    `${p.intro} ${p.lead.replace('{live}', m.appsInProduction)}`,
    d.featured?.length ? `**Try one:** ${d.featured.map(link).join(' · ')}` : null,
    fig('hero'),
    `<p align="center">\n  ${nav.join(' ·\n  ')}\n</p>`,
  ];
  const footer = `---\n\n<sub>Data as of ${fmtDate(m.asOf)}. App repositories are private. Every word, number and figure here is generated from <a href="data/projects.json">projects.json</a> and <a href="data/activity.json">activity.json</a> by <a href="scripts/generate-showcase.mjs">generate-showcase.mjs</a>, refreshed by a stamp-guarded local schedule.</sub>`;

  return [...header, ...S.map((s) => `## ${s.title}\n\n${s.body}`), footer].filter(Boolean).join('\n\n') + '\n';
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
