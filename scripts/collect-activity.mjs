#!/usr/bin/env node
/**
 * collect-activity.mjs
 *
 * Collects public-safe "recently shipped" activity for the showcase and writes
 * data/activity.json. PUBLIC-SAFE ONLY: repo display name, latest version tag,
 * last-shipped date, and commit counts (90 days, and per week) — never commit
 * messages, diffs, or any private detail.
 *
 * Two modes, chosen PER TARGET and local-first:
 *   - Local: reads the sibling git checkout under ~/repos. Exact, immediate,
 *     free, and it is what the refresh cron actually has.
 *   - API (needs SHOWCASE_TOKEN/GITHUB_TOKEN): only for a target with no local
 *     checkout — a cloud or remote refresh.
 *
 * The token used to decide the mode for every target, which broke the profile
 * quietly: the scheduled job supplied SHOWCASE_TOKEN, so every scheduled run
 * took the API path, where GitHub's /stats/commit_activity answers 202 while it
 * warms a cold cache. The
 * public "Commits · 90d" column and the velocity chart were empty on every
 * scheduled refresh. Presence of a checkout now decides, not presence of a key.
 *
 * If no repo is reachable, it leaves the
 * committed activity.json untouched rather than wiping it.
 *
 * Usage: node scripts/collect-activity.mjs
 */

import { execFileSync } from 'child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { homedir } from 'os';
import { createHash } from 'node:crypto';
import { repositoryInventory, requireCheckoutRoot } from './repository-registry.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const data = JSON.parse(readFileSync(join(ROOT, 'data', 'projects.json'), 'utf8'));
export const repositoryRoot = (env = process.env, home = homedir()) =>
  env.SHOWCASE_REPOS_ROOT || join(home, 'repos');
const REPOS_ROOT = repositoryRoot();

const OWNER = 'rockeish';
const token = process.env.SHOWCASE_TOKEN || process.env.GITHUB_TOKEN;

export function activityTarget(project) {
  return {
    name: project.name,
    repo: project.repo,
    localRepo: project.localRepo || project.repo,
    packagePath: project.packagePath || 'package.json',
  };
}

// products that map to a git repo, plus this profile repo
const targets = [
  ...data.projects.filter((p) => p.repo).map(activityTarget),
  { name: 'this profile', repo: 'rockeish', localRepo: 'rockeish', packagePath: 'package.json' },
];

/**
 * Where the activity for one target comes from.
 *
 * A local checkout ALWAYS wins. The scheduled job supplies SHOWCASE_TOKEN,
 * so a token-first rule sent every scheduled run down the API path — where
 * `/stats/commit_activity` answers 202 on a cold cache and leaves `recent`
 * null. The public "Commits · 90d" column and the velocity chart had been
 * empty ever since. Git on disk answers exactly, immediately, and for free.
 * The one exception is a shallow checkout, which cannot answer at all.
 */
export function chooseSource({ hasLocalCheckout, hasToken, shallow = false }) {
  if (hasLocalCheckout && !shallow) return 'local';
  return hasToken ? 'api' : 'none';
}

/**
 * Which ref the public figures are counted from.
 *
 * A working checkout is often sitting on a feature branch mid-PR, and counting
 * HEAD there reports that branch's history as the portfolio's. Observed live:
 * one repo's 90-day count moved 89 -> 85 between two runs minutes apart purely
 * because a branch was checked out. The published number must describe what
 * SHIPPED, so prefer the remote default branch and fall back to HEAD only when
 * there is no remote to ask.
 */
export function chooseRef(availableRefs) {
  const available = new Set(availableRefs || []);
  for (const ref of ['origin/main', 'origin/master']) if (available.has(ref)) return ref;
  return 'HEAD';
}

// Extensions this portfolio actually authors. Anything else (markdown, JSON,
// images, config) is real work but is not "lines of source" and must not pad
// the headline.
const SOURCE_LANGUAGES = {
  '.ts': 'TypeScript', '.tsx': 'TypeScript', '.mts': 'TypeScript', '.cts': 'TypeScript',
  '.js': 'JavaScript', '.jsx': 'JavaScript', '.mjs': 'JavaScript', '.cjs': 'JavaScript',
  '.css': 'CSS', '.scss': 'CSS',
  '.php': 'PHP',
  '.sql': 'SQL',
  '.py': 'Python',
  '.sh': 'Bash', '.bash': 'Bash',
};

// Trees that are tracked in git but were not written here: dependencies, build
// output, CocoaPods, and the WordPress admin reference copy under
// `site-reference/` (~114K lines of upstream CSS/JS on its own). Counting them
// would overstate the profile, and a public profile must never overstate.
const NOT_AUTHORED_HERE = [
  'node_modules/', 'dist/', 'build/', '.next/', 'out/', 'vendor/',
  'coverage/', 'site-reference/', 'Pods/', 'third-party/', 'third_party/',
];

/**
 * The language a tracked path counts toward, or null when it must not count.
 */
export function sourceLanguage(path) {
  const file = String(path || '');
  if (NOT_AUTHORED_HERE.some((segment) => file.includes(segment))) return null;
  const base = file.slice(file.lastIndexOf('/') + 1).toLowerCase();
  if (base.includes('lock')) return null;
  if (base.endsWith('.min.js') || base.endsWith('.min.css')) return null;
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return null;
  return SOURCE_LANGUAGES[base.slice(dot)] || null;
}

/**
 * Turn per-language line totals into chart rows: biggest first, with anything
 * under `threshold` of the total folded into a single "Other" slice so the
 * legend stays legible at phone width. The bucket is omitted entirely when
 * nothing falls into it — never an empty slice.
 */
export function groupLanguages(totals, threshold = 0.01) {
  const total = Object.values(totals).reduce((sum, lines) => sum + lines, 0);
  if (!total) return [];
  const named = [];
  let other = 0;
  for (const [name, lines] of Object.entries(totals)) {
    if (lines / total < threshold) other += lines;
    else named.push({ name, lines });
  }
  named.sort((a, b) => b.lines - a.lines);
  if (other) named.push({ name: 'Other', lines: other });
  return named;
}

/**
 * Count authored blobs at the same pinned commit as the history count.
 * Batch reads keep checkout branches, dirty files and missing worktree files
 * out of public totals. An unavailable committed blob makes coverage Unknown.
 */
function countSource(base, commit) {
  let files = 0;
  const byLanguage = {};
  let tracked;
  try {
    tracked = execFileSync('git', ['-C', base, 'ls-tree', '-r', '-z', commit], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    }).split('\0');
  } catch {
    return null;
  }
  const authored = [];
  for (const entry of tracked) {
    if (!entry) continue;
    const match = /^(\d+) (\w+) ([a-f0-9]{40,64})\t([\s\S]+)$/.exec(entry);
    if (!match) return null;
    const [, mode, type, oid, file] = match;
    if (type !== 'blob' || !['100644', '100755'].includes(mode)) continue;
    if (NOT_AUTHORED_HERE.some((segment) => file.includes(segment))) continue;
    files += 1;
    const language = sourceLanguage(file);
    if (!language) continue;
    authored.push({ oid, language });
  }
  if (authored.length) {
    let batch;
    try {
      batch = execFileSync('git', ['-C', base, 'cat-file', '--batch'], {
        input: authored.map(({ oid }) => oid).join('\n') + '\n',
        maxBuffer: 64 * 1024 * 1024, timeout: 30000,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch { return null; }
    let offset = 0;
    for (const { oid, language } of authored) {
      const end = batch.indexOf(10, offset);
      if (end < 0) return null;
      const header = /^([a-f0-9]{40,64}) blob (\d+)$/.exec(batch.subarray(offset, end).toString());
      if (!header || header[1] !== oid) return null;
      const size = Number(header[2]);
      const start = end + 1;
      if (!Number.isSafeInteger(size) || start + size >= batch.length || batch[start + size] !== 10) return null;
      const contents = batch.subarray(start, start + size);
      let lines = 0;
      for (let at = contents.indexOf(10); at !== -1; at = contents.indexOf(10, at + 1)) lines += 1;
      byLanguage[language] = (byLanguage[language] || 0) + lines;
      offset = start + size + 1;
    }
    if (offset !== batch.length) return null;
  }
  return { files, byLanguage };
}

function numericVersionParts(value) {
  const match = String(value || '').trim().match(/^v?(\d+(?:\.\d+)*)/);
  return match ? match[1].split('.').map(Number) : null;
}

/**
 * A version label is the only string that travels from another repository to
 * the public page. Publish it only when it is a plain version number; any other
 * tag text is dropped.
 */
export function publicVersion(value) {
  return /^v?\d+(?:\.\d+){0,3}(?:[-+][0-9A-Za-z.-]{1,20})?$/.test(String(value ?? '')) ? value : null;
}

export function chooseVersion(tagVersion, packageVersion) {
  const tagParts = numericVersionParts(tagVersion);
  const packageParts = numericVersionParts(packageVersion);
  if (!packageParts) return tagVersion || null;
  if (!tagParts) return packageVersion || null;

  const width = Math.max(tagParts.length, packageParts.length);
  for (let index = 0; index < width; index += 1) {
    const tagPart = tagParts[index] || 0;
    const packagePart = packageParts[index] || 0;
    if (packagePart > tagPart) return packageVersion;
    if (packagePart < tagPart) return tagVersion;
  }
  return tagVersion || packageVersion || null;
}

/** A product counts as live when its reviewed status says so and a repository stands behind it. */
export const isLiveApp = (project) => /\blive\b/i.test(project.status || '') && Boolean(project.repo);

/**
 * The headline figures the hero renders, COMPUTED rather than typed.
 *
 * These lived as literals in `projects.json` and froze at 2026-07-11 — five
 * weeks in which the profile claimed "4 apps in production" while six were
 * live, and listed commit totals that predated EngiByte, JaLingo and TheLoop
 * entirely. The generator's own docstring says nothing on the page is
 * hand-maintained; this makes that true of the numbers too.
 *
 * `appsInProduction` counts only products whose declared status says LIVE and
 * that have a repository behind them. Maintenance-mode products are
 * deliberately not counted, and neither is the hub site — the public profile
 * must never overstate, so the rule stays conservative and mechanical.
 */
function computeMetrics(projects, asOf, inventory) {
  const commitsByRepo = [];
  const linesByLanguage = {};
  let commits = 0;
  let trackedFiles = 0;
  let commitsMeasured = 0;
  let sourceMeasured = 0;
  let otherCommits = 0;
  const revisions = [];
  for (const member of inventory.repositories) {
    const base = join(REPOS_ROOT, member.dir);
    const project = projects.find((p) => p.repo && `rockeish/${p.repo}`.toLowerCase() === member.repo);
    let commit;
    try {
      if (realpathSync(base).split('/').includes('ai-runtime')) continue;
      if (isShallow(base)) {
        console.warn(`collect-activity: ${member.dir} is a shallow checkout; leaving it out of the totals (fix: git fetch --unshallow)`);
        continue;
      }
      commit = execFileSync('git', ['-C', base, 'rev-parse', '--verify', `${localRef(base)}^{commit}`], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();
      const count = Number(
        execFileSync('git', ['-C', base, 'rev-list', '--count', commit], {
          encoding: 'utf8',
        }).trim(),
      );
      if (!Number.isFinite(count) || count === 0) continue;
      commits += count;
      commitsMeasured += 1;
      revisions.push([member.repo, commit]);
      if (project) commitsByRepo.push({ label: project.name, commits: count });
      else otherCommits += count; // Never publish private inventory identities.
    } catch {
      // A repo that is not checked out locally simply does not contribute.
      continue;
    }
    const source = countSource(base, commit);
    if (!source) continue;
    sourceMeasured += 1;
    trackedFiles += source.files;
    for (const [language, lines] of Object.entries(source.byLanguage)) {
      linesByLanguage[language] = (linesByLanguage[language] || 0) + lines;
    }
  }
  if (!commitsMeasured) return null;
  if (otherCommits) commitsByRepo.push({ label: 'Other repositories', commits: otherCommits });
  commitsByRepo.sort((a, b) => b.commits - a.commits);
  const languages = groupLanguages(linesByLanguage);
  const linesOfSource = languages.reduce((sum, language) => sum + language.lines, 0);

  // Requires `repo`, not `localRepo`: the hub site is a production web property
  // but it is not an app, and it only has a local checkout. Counting it would
  // inflate the headline, and a public profile must never overstate.
  const appsInProduction = projects.filter(isLiveApp).length;

  return {
    asOf,
    commits,
    commitsByRepo,
    appsInProduction,
    repos: inventory.receipt.count,
    historyCoverage: { scope: 'owned non-archived repositories',
      expected: inventory.receipt.count, inventoryDigest: inventory.receipt.digest,
      revisionDigest: createHash('sha256').update(JSON.stringify(revisions.sort())).digest('hex'),
      commitsMeasured, sourceMeasured },
    // Explicit measured values replace declared totals even when source is empty.
    trackedFiles: sourceMeasured ? trackedFiles : null,
    linesOfSource: sourceMeasured ? linesOfSource : null, languages,
  };
}

/**
 * Diagnostic clone count only. GitHub inventory owns the headline count.
 */
// A linked worktree has a `.git` FILE, not a directory; counting it made the
// figure depend on which worktrees one host happened to have open (D1-003).
export function countCheckouts(reposRoot = REPOS_ROOT) {
  try {
    return readdirSync(reposRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && statSync(join(reposRoot, entry.name, '.git'), { throwIfNoEntry: false })?.isDirectory())
      .length;
  } catch {
    return null; // no ~/repos here — the declared figure, with its own asOf, stands
  }
}

export const WEEKS = 13;

/**
 * Commits per week over the published 90-day window, oldest first.
 *
 * Every commit the window contains lands in exactly one bucket, so the weekly
 * series always adds up to the 90-day count beside it. Buckets are seven days
 * wide counted back from now, which leaves the oldest one six days wide.
 */
export function weeklyBuckets(commitTimes, now) {
  const weeks = Array(WEEKS).fill(0);
  for (const time of commitTimes) {
    const age = Math.floor((now - time) / (7 * 86400));
    weeks[WEEKS - 1 - Math.min(WEEKS - 1, Math.max(0, age))] += 1;
  }
  return weeks;
}

/**
 * A shallow clone holds only the newest commits, so counting it publishes a
 * number that is too low and looks normal. Observed live: one product dropped
 * from 595 commits in 90 days to 7 overnight when its checkout became shallow.
 */
export function isShallow(base) {
  try {
    return execFileSync('git', ['-C', base, 'rev-parse', '--is-shallow-repository'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim() === 'true';
  } catch {
    return false; // not a checkout; the caller already treats that as unreachable
  }
}

/**
 * Fetch the missing history of a shallow checkout, so one truncated clone does not
 * leave a product off the page until someone notices. Only adds history: the working
 * tree and branches are untouched. If it cannot, the checkout stays shallow and the
 * callers leave it out, as before.
 */
export function completeHistory(base, timeout = 120000) {
  if (!isShallow(base)) return true;
  try {
    execFileSync('git', ['-C', base, 'fetch', '--quiet', '--unshallow', 'origin'], {
      stdio: 'ignore', timeout, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  } catch { /* offline, no remote or no access */ }
  return !isShallow(base);
}

/** The ref to count from in a checkout, resolved against what actually exists. */
function localRef(base) {
  const present = [];
  for (const ref of ['origin/main', 'origin/master']) {
    try {
      execFileSync('git', ['-C', base, 'rev-parse', '--verify', '--quiet', ref], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      present.push(ref);
    } catch { /* not this one */ }
  }
  return chooseRef(present);
}

export function localStats(repo, packagePath = 'package.json', reposRoot = REPOS_ROOT, now = Date.now() / 1000) {
  const base = join(reposRoot, repo);
  const git = (args) => execFileSync('git', ['-C', base, ...args], { encoding: 'utf8' }).trim();
  try {
    const ref = localRef(base);
    const lastShipped = git(['log', '-1', '--format=%cs', ref]);
    const times = git(['log', '--since=90 days ago', '--format=%ct', ref]).split('\n').filter(Boolean).map(Number);
    const recent = times.length;
    const weekly = weeklyBuckets(times, now);
    let tagVersion = null;
    let packageVersion = null;
    // An untagged repo makes `describe` fail loudly on stderr every run; that
    // noise trained the refresh log to look broken when it was fine.
    try {
      tagVersion = execFileSync('git', ['-C', base, 'describe', '--tags', '--abbrev=0', ref], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch { /* untagged */ }
    try {
      // Keep version evidence on the same shipped ref as the date and commit
      // count. A checkout can legitimately sit on an older feature branch;
      // reading its worktree package.json made the public profile regress even
      // while origin/main held the current release.
      const packageJson = execFileSync('git', ['-C', base, 'show', `${ref}:${packagePath}`], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      const packageData = JSON.parse(packageJson);
      if (packageData.version) packageVersion = `v${packageData.version}`;
    } catch { /* package metadata is optional */ }
    const version = publicVersion(chooseVersion(tagVersion, packageVersion));
    return { lastShipped, recent, version, weekly };
  } catch {
    return null;
  }
}

export async function apiStats(repo, packagePath = 'package.json', { retries = 3, retryDelayMs = 800 } = {}) {
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'rockeish-showcase' };
  const meta = await fetch(`https://api.github.com/repos/${OWNER}/${repo}`, { headers });
  if (!meta.ok) return null;
  const m = await meta.json();
  const lastShipped = (m.pushed_at || '').slice(0, 10);
  let tagVersion = null;
  let packageVersion = null;
  const t = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/tags?per_page=1`, { headers });
  if (t.ok) { const tags = await t.json(); if (tags[0]) tagVersion = tags[0].name; }
  const encodedPackagePath = packagePath.split('/').map(encodeURIComponent).join('/');
  try {
    const p = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/contents/${encodedPackagePath}`, {
      headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
    });
    if (p.ok) {
      const packageData = JSON.parse(await p.text());
      if (packageData.version) packageVersion = `v${packageData.version}`;
    }
  } catch { /* package metadata is optional */ }
  const version = publicVersion(chooseVersion(tagVersion, packageVersion));
  let recent = null;
  let weekly = null;
  // GitHub stats endpoints return 202 with an EMPTY body while computing on a
  // cold cache, then 200 once the cache is warm. Asking once and giving up left
  // the whole 90-day column empty, so retry a bounded number of times — but
  // never let a slow or empty body abort the run, and never substitute a number
  // that was not measured. Unknown stays null and renders as "—".
  for (let attempt = 0; attempt < Math.max(1, retries) && recent === null; attempt += 1) {
    if (attempt > 0 && retryDelayMs > 0) {
      await new Promise((resolve) => { setTimeout(resolve, retryDelayMs); });
    }
    const s = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/stats/commit_activity`, { headers });
    if (s.status !== 200 && s.status !== 202) break; // 404/403 will not become 200
    try {
      const weeks = await s.json();
      if (Array.isArray(weeks) && weeks.length) {
        const totals = weeks.slice(-WEEKS).map((w) => w.total || 0);
        weekly = [...Array(WEEKS - totals.length).fill(0), ...totals];
        recent = totals.reduce((n, total) => n + total, 0);
      }
    } catch { /* stats not ready yet */ }
  }
  return lastShipped ? { lastShipped, recent, version, weekly } : null;
}

async function main() {
  const inventory = repositoryInventory();
  requireCheckoutRoot();
  for (const { dir } of inventory.repositories) completeHistory(join(REPOS_ROOT, dir));
  const out = [];
  const weekly = {};
  for (const target of targets) {
    // Isolate per-target failures: a transient API error on one repo must not
    // abort the whole refresh — skip that target and keep going.
    try {
      const base = join(REPOS_ROOT, target.localRepo);
      const source = chooseSource({
        hasLocalCheckout: existsSync(join(base, '.git')),
        hasToken: Boolean(token),
        shallow: isShallow(base),
      });
      if (source === 'none') continue;
      const stats = source === 'local'
        ? localStats(target.localRepo, target.packagePath)
        : await apiStats(target.repo, target.packagePath);
      if (!stats?.lastShipped) continue;
      const { weekly: weeks, ...row } = stats;
      out.push({ name: target.name, ...row });
      if (weeks) weekly[target.name] = weeks;
    } catch (err) {
      console.warn(`collect-activity: skipping ${target.repo} — ${err?.message || err}`);
    }
  }

  if (!out.length) {
    throw new Error('collect-activity: no repos reachable — leaving existing activity.json untouched.');
  }

  out.sort((a, b) => (b.recent || 0) - (a.recent || 0));
  const asOf = out.reduce((max, r) => (r.lastShipped > max ? r.lastShipped : max), '0000-00-00');
  const metrics = computeMetrics(data.projects, asOf, inventory);
  if (!metrics) throw new Error('Project metrics unavailable; refusing profile refresh');
  metrics.weekly = weekly;
  const payload = { asOf, window: '90d', repoCount: inventory.receipt, repos: out, metrics };
  writeFileSync(join(ROOT, 'data', 'activity.json'), JSON.stringify(payload, null, 2) + '\n');
  console.log(
    `collect-activity: wrote ${out.length} repos (asOf ${asOf})` +
      (metrics ? `, ${metrics.commits} commits, ${metrics.appsInProduction} apps live` : '') + '.',
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
