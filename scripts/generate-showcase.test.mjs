import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { buildReadme, esc, fmtDate, mdCell, numbersTable, renderAll } from './generate-showcase.mjs';

const projects = JSON.parse(readFileSync(new URL('../data/projects.json', import.meta.url), 'utf8'));
const activity = JSON.parse(readFileSync(new URL('../data/activity.json', import.meta.url), 'utf8'));

// A markdown table row must keep its five cells (six pipes) so the table renders.
function pipeCount(line) {
  return (line.match(/(?<!\\)\|/g) || []).length; // count UNescaped pipes
}
const demoTable = (name, version) => numbersTable(
  { projects: [{ name, repo: 'demo', category: 'One', status: 'Live' }], metrics: { commitsByRepo: [{ label: name, commits: 1200 }] } },
  { asOf: '2026-06-30', repos: [{ name, version, recent: 5, lastShipped: '2026-06-29' }] },
);

test('the numbers table escapes a `|` in a version tag so the table stays valid', () => {
  const row = demoTable('demo', 'v1|2').split('\n').find((l) => l.startsWith('| **demo**'));
  assert.ok(row, 'row for demo present');
  assert.equal(pipeCount(row), 6, `row should have 6 unescaped pipes, got: ${row}`);
  assert.ok(row.includes('\\|'), 'the literal pipe is backslash-escaped');
  assert.ok(row.endsWith('| Jun 29 | 5 | 1,200 |'), row);
});

test('HTML attribute values escape every delimiter, not only angle brackets', () => {
  assert.equal(
    esc('" onclick="alert(1) & <tag> \'quoted\''),
    '&quot; onclick=&quot;alert(1) &amp; &lt;tag&gt; &#39;quoted&#39;',
  );
});

test('markdown cell escaping preserves literal backslashes before pipes', () => {
  assert.equal(mdCell('one\\two|three`'), 'one\\\\two\\|three');
});

// Cheap XML well-formedness check: every opened tag must be closed in order.
// (Attribute values never contain ">" — esc() escapes text, CSS has none.)
function assertWellFormed(svg, name) {
  const stack = [];
  for (const tag of svg.match(/<[^>]+>/g) || []) {
    if (tag.startsWith('<?') || tag.startsWith('<!')) continue;
    const el = tag.match(/^<\/?([A-Za-z][\w:-]*)/)[1];
    if (tag.startsWith('</')) assert.equal(stack.pop(), el, `${name}: mismatched </${el}>`);
    else if (!tag.endsWith('/>')) stack.push(el);
  }
  assert.equal(stack.length, 0, `${name}: unclosed tags ${stack.join(', ')}`);
}

test('every SVG (both themes) renders complete and well-formed', () => {
  const all = renderAll();
  assert.deepEqual(Object.keys(all), ['hero', 'board', 'map', 'system', 'languages'], 'all infographics render');
  for (const [name, themes] of Object.entries(all)) {
    for (const [theme, svg] of Object.entries(themes)) {
      const id = `${name}.${theme}`;
      assert.ok(svg.startsWith('<svg'), `${id} starts with <svg`);
      assert.ok(svg.trimEnd().endsWith('</svg>'), `${id} ends with </svg>`);
      assert.ok(svg.includes('aria-label='), `${id} has an aria-label`);
      assert.ok(svg.includes('prefers-reduced-motion'), `${id} respects reduced motion`);
      assert.ok(!svg.includes('undefined'), `${id} has no leaked undefined`);
      assert.ok(!svg.includes('NaN'), `${id} has no leaked NaN`);
      assertWellFormed(svg, id);
    }
  }
});

test('the numbers table strips backticks from a name to avoid breaking code spans', () => {
  const row = demoTable('de`mo', 'v1.0.0').split('\n').find((l) => l.startsWith('| **de'));
  assert.ok(row && !row.replace(/`([^`]*)`/g, '').includes('`'),
    'no unmatched backticks remain in the row');
});

test('fmtDate accepts real ISO calendar dates and rejects malformed or impossible dates', () => {
  assert.equal(fmtDate('2026-07-27'), 'Jul 27, 2026');
  assert.throws(() => fmtDate('2026-02-30'), /Invalid ISO date/);
  assert.throws(() => fmtDate('07/27/2026'), /Invalid ISO date/);
  assert.throws(() => fmtDate(undefined), /Invalid ISO date/);
});

test('generated public profile avoids stale automation claims and AI-tool promotion', () => {
  const readme = buildReadme(projects, activity);
  const forbidden = [
    'agent-automation',
    'Claude Code',
    'parallel agents',
    'Auto-merge',
    "every agent's context",
    'scheduled GitHub Action',
  ];
  for (const phrase of forbidden) {
    assert.ok(!readme.includes(phrase), `generated README must not contain: ${phrase}`);
  }
  assert.ok(readme.includes('stamp-guarded local schedule'), 'actual refresh mechanism is disclosed');
});

test('the profile refreshes from the local schedule, not a GitHub Action', () => {
  // The scheduled Action died with its SHOWCASE_TOKEN and was replaced on
  // 2026-07-18 by a local cron using this machine's `gh` auth. The README says
  // so; this asserts the repo still matches the README, so re-adding a workflow
  // has to be a deliberate act that also updates the disclosure.
  const dir = new URL('../.github/workflows/', import.meta.url);
  for (const file of existsSync(dir) ? readdirSync(dir) : []) {
    const source = readFileSync(new URL(file, dir), 'utf8');
    assert.doesNotMatch(source, /^\s*schedule:/m, `${file}: refresh stays with the local schedule`);
    assert.doesNotMatch(source, /\bnode\s+scripts\/(?:collect-activity|generate-showcase)\.mjs\b/,
      `${file}: CI may verify contracts, but must not publish a profile refresh`);
  }
});

test('the generated public page carries no machine path, email address or collected free text', () => {
  const readme = buildReadme(projects, activity);
  const published = [readme, JSON.stringify(activity), ...Object.values(renderAll()).flatMap((themes) => Object.values(themes))];
  for (const text of published) {
    assert.doesNotMatch(text, /~\/|\/home\/|\/srv\/|[A-Za-z]:\\/, 'no machine path');
    assert.doesNotMatch(text, /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/, 'no email address');
  }
  assert.ok(!readme.includes('## Lessons learned'), 'no lessons section is published');
  assert.deepEqual(Object.keys(activity).sort(), ['asOf', 'metrics', 'repoCount', 'repos', 'window'], 'activity.json holds numbers only');
  for (const row of activity.repos) {
    assert.deepEqual(Object.keys(row).sort(), ['lastShipped', 'name', 'recent', 'version']);
  }
});

test('featured project links appear once and before the visual hero', () => {
  const featured = [{ label: 'Example demo', url: 'https://example.test/demo' }];
  const profile = { ...projects.profile, intro: 'Example introduction.' };
  const readme = buildReadme({ ...projects, profile, featured }, activity);
  const intro = readme.indexOf(profile.intro);
  const link = '<a href="https://example.test/demo">Example demo</a>';
  const position = readme.indexOf(link);
  assert.equal(intro, 0);
  assert.ok(position > intro && position < readme.indexOf('<picture>'));
  assert.equal(readme.split(link).length, 2);
});

test('claims that need a disclosure carry it on the page', () => {
  const readme = buildReadme(projects, activity);
  assert.match(readme, /\[EngiByte\][^\n]*mock exams and electrician questions were not part of that review/);
  assert.match(readme, /\[JaLingo\][^\n]*awaits review by Jamaican speakers\. Some voices are synthetic/);
  assert.match(readme, /\[Compliance OS\][^\n]*\(parked\)/);
  assert.match(readme, /for learning, not for operating a real system/);
});

test('every product appears once, as a flagship or in the list, and the live count is derived', () => {
  const readme = buildReadme(projects, activity);
  for (const p of projects.projects) assert.equal(readme.split(`**[${p.name}](`).length, 2, p.name);
  assert.ok(readme.startsWith(`${projects.profile.intro} `));
  assert.ok(!readme.includes('{live}'));
  const next = buildReadme({ ...projects, metrics: { ...projects.metrics, appsInProduction: 42 } }, activity);
  assert.ok(next.includes('42 live products'));
});
