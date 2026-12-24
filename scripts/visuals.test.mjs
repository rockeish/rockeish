import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtBig, fmtShort } from './showcase-format.mjs';
import { THEMES, boardSvg, figureHeight, heatCuts, heatLevel, heroSvg, portfolio, wrapLines } from './visuals.mjs';
import { renderAll, buildReadme } from './generate-showcase.mjs';
import { readFileSync } from 'node:fs';

const projects = JSON.parse(readFileSync(new URL('../data/projects.json', import.meta.url), 'utf8'));
const activity = JSON.parse(readFileSync(new URL('../data/activity.json', import.meta.url), 'utf8'));

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
// Labels are plain text (the generator never nests tags inside <text>); decode entities only.
const decode = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[c]);

/** Estimated box of every <text>: font-size x characters x 0.6 wide (plus letter-spacing), font-size tall. */
export function textBoxes(svg) {
  const boxes = [];
  for (const m of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const tag = m[1];
    const content = decode(m[2]);
    const fs = Number(attr(tag, 'font-size'));
    const ls = Number(attr(tag, 'letter-spacing') || 0);
    const x = Number(attr(tag, 'x'));
    const y = Number(attr(tag, 'y'));
    const width = content.length * (fs * 0.6 + ls);
    const anchor = attr(tag, 'text-anchor') || 'start';
    const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    boxes.push({ content, left, right: left + width, top: y - fs * 0.8, bottom: y + fs * 0.2 });
  }
  return boxes;
}

/** The wide and narrow layouts of a figure, each with the canvas it is drawn on. */
export function layouts(svg) {
  return [...svg.matchAll(/<svg class="([wn])" viewBox="(-?\d+) 0 (\d+) (\d+)"[^>]*>([\s\S]*?)<\/svg>/g)]
    .map(([, name, x, w, h, inner]) => ({ name, left: Number(x), right: Number(x) + Number(w), width: Number(w), height: Number(h), inner }));
}
const eachLayout = (visit) => {
  for (const [name, themes] of Object.entries(renderAll())) {
    for (const [theme, svg] of Object.entries(themes)) {
      const both = layouts(svg);
      assert.deepEqual(both.map((l) => l.name), ['w', 'n'], `${name}.${theme} has a wide and a narrow layout`);
      for (const l of both) visit(l, `${name}.${theme} (${l.name === 'w' ? 'wide' : 'narrow'})`, svg);
    }
  }
};

export function collisions(boxes) {
  const hits = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) hits.push([a.content, b.content]);
    }
  }
  return hits;
}

test('the collision detector flags overlapping labels and passes separated ones', () => {
  const svg = (second) => `<svg><text x="10" y="20" font-size="14" fill="#000">Beyond Volatility</text>
    <text x="${second}" y="22" font-size="14" fill="#000">ParentPod</text></svg>`;
  assert.equal(collisions(textBoxes(svg(60))).length, 1, 'overlap detected');
  assert.equal(collisions(textBoxes(svg(200))).length, 0, 'separated labels pass');
  const centered = '<svg><text x="100" y="20" font-size="10" text-anchor="middle">aaaaaaaaaa</text><text x="120" y="20" font-size="10" text-anchor="start">bb</text></svg>';
  assert.equal(collisions(textBoxes(centered)).length, 1, 'anchor is honoured');
});

test('no two text labels intersect in either layout of any figure, and none leave the canvas', () => {
  eachLayout((l, id) => {
    const boxes = textBoxes(l.inner);
    assert.ok(boxes.length > 0, `${id} has labels`);
    assert.deepEqual(collisions(boxes), [], `${id} has colliding labels`);
    for (const b of boxes) {
      assert.ok(b.left >= l.left && b.right <= l.right && b.top >= 0 && b.bottom <= l.height, `${id}: "${b.content}" leaves the canvas`);
    }
  });
});

test('one file serves every width: exactly one layout shows, both at the height the page reserves', () => {
  const readme = buildReadme(projects, activity);
  eachLayout((l, id, svg) => {
    assert.equal(l.height, figureHeight(svg), `${id} is drawn at the figure height`);
    assert.match(svg, /\.n \{ display: none; \}\s*@media \(max-width: \d+px\) \{ \.w \{ display: none; \} \.n \{ display: inline; \} \}/, id);
  });
  for (const [name, { light, dark }] of Object.entries(renderAll())) {
    assert.equal(figureHeight(light), figureHeight(dark), `${name} does not jump when the theme changes`);
    assert.ok(readme.includes(`width="100%" height="${figureHeight(light)}"`), `${name} reserves its height in the README`);
  }
  // GitHub rewrites a themed source's media query and would drop a width condition.
  for (const [, media] of readme.matchAll(/<source media="([^"]*)"/g)) assert.equal(media, '(prefers-color-scheme: dark)');
});

test('each SVG stays small, self-contained and safe for camo', () => {
  for (const [name, themes] of Object.entries(renderAll())) {
    for (const [theme, svg] of Object.entries(themes)) {
      const id = `${name}.${theme}`;
      assert.ok(Buffer.byteLength(svg) < 60 * 1024, `${id} is under 60KB`);
      assert.doesNotMatch(svg, /<script|foreignObject|<image|href=|@import|url\(http/i, `${id} has no scripts or external refs`);
      assert.doesNotMatch(svg, /animation-fill-mode|backwards/, `${id} never hides content before an animation`);
      assert.doesNotMatch(svg, /<animate|<set\b/, `${id} uses CSS only so reduced motion is honoured`);
    }
  }
});

test('the page has the planned set of visuals in both themes', () => {
  const all = renderAll();
  for (const name of ['hero', 'board', 'system', 'languages']) {
    assert.ok(all[name]?.light && all[name]?.dark, `${name} has light and dark`);
  }
});

test('big numbers are compact and never run together', () => {
  assert.equal(fmtBig(2104743), '2.1M');
  assert.equal(fmtBig(15484), '15.5K');
  assert.equal(fmtBig(812), '812');
  assert.equal(fmtBig(999999), '1M');
  assert.equal(fmtBig(250000), '250K');
  assert.equal(fmtBig(null), 'Unknown');
  assert.equal(fmtShort('2026-12-04'), 'Dec 4');
  const hero = heroSvg({
    profile: { name: 'Example', credential: 'P.E.', role: ['Engineer'], hub: 'https://example.com' },
    projects: [],
    metrics: {
      asOf: '2026-12-04',
      repos: 12,
      commits: 15484,
      linesOfSource: 2104743,
      appsInProduction: 3,
      engineers: 1,
      historyCoverage: { commitsMeasured: 10 },
    },
  }, null, THEMES.dark);
  for (const l of layouts(hero)) {
    const readouts = textBoxes(l.inner).filter(({ content }) => ['3', '15.5K', '12', '1'].includes(content));
    assert.deepEqual(readouts.map(({ content }) => content), ['3', '15.5K', '12', '1'], 'without activity the hero falls back to all-time commits');
    assert.deepEqual(collisions(readouts), [], 'compact readouts stay separated');
  }
  assert.doesNotMatch(hero, /commits \d+\/\d+|lines \d+\/\d+/, 'no cryptic coverage labels');
});

const day = (n) => new Date(Date.parse('2026-06-30') - n * 86400000).toISOString().slice(0, 10);
const board = () => {
  const d = {
    projects: [
      { name: 'Alpha', repo: 'a', category: 'One', status: 'Live' },
      { name: 'Bravo', repo: 'b', category: 'One', status: 'Parked' },
      { name: 'Charlie', repo: 'c', category: 'Two', status: 'Live' },
      { name: 'Hub', repo: null, category: 'Two', status: 'Live' },
    ],
  };
  const act = {
    asOf: '2026-06-30',
    repos: [
      { name: 'Alpha', lastShipped: day(14), recent: 7, version: 'v1.0.0' },
      { name: 'Bravo', lastShipped: day(15), recent: 3, version: 'v2.0.0' },
    ],
    metrics: { weekly: { Alpha: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 4], Bravo: [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] } },
  };
  return boardSvg(d, act, THEMES.dark);
};

test('the board closes a breaker only for products shipped in the last two weeks', () => {
  const svg = board();
  assert.match(svg, /1 of 3 shipped in the last 14 days; quiet: Bravo, Charlie\./);
  for (const l of layouts(svg)) {
    const closed = l.inner.match(/<rect [^>]*width="10" height="10" rx="2" fill="#e8975c"\/>/g) || [];
    const open = l.inner.match(/<rect [^>]*width="10" height="10" rx="2" fill="#0d1117" stroke="#9198a1"/g) || [];
    assert.equal(closed.length, 1 + 1, 'one closed breaker plus its key');
    assert.equal(open.length, 2, 'the quiet and the unmeasured product are open');
    assert.equal((l.inner.match(/class="flow"/g) || []).length, 1, 'current flows only through the closed one');
  }
});

test('the board leaves out what was not measured instead of drawing zero', () => {
  const svg = board();
  assert.match(svg, /10 commits across 2 products/);
  assert.match(svg, /Charlie not measured/);
  assert.doesNotMatch(svg, />Hub</, 'a product without a repository has no feeder');
  for (const l of layouts(svg)) {
    const cells = l.inner.match(/height="18" rx="2\.5"/g) || [];
    assert.equal(cells.length, 26, 'thirteen weeks for each measured product, none for the other');
    assert.ok(textBoxes(l.inner).some((b) => b.content === 'not measured'));
  }
  const bare = boardSvg({ projects: [{ name: 'Alpha', repo: 'a', category: 'One', status: 'Live' }] },
    { asOf: '2026-06-30', repos: [{ name: 'Alpha', lastShipped: day(1), recent: 7, version: null }], metrics: {} }, THEMES.light);
  assert.doesNotMatch(bare, /undefined|NaN|Infinity/, 'an activity file without weekly series still draws');
});

test('heat steps are quartiles of the busy weeks, so one huge week cannot flatten the rest', () => {
  const cuts = heatCuts([0, 0, 10, 20, 30, 1000]);
  assert.deepEqual(cuts, [10, 20, 30]);
  assert.deepEqual([0, 1, 10, 11, 20, 30, 31, 1000].map((n) => heatLevel(n, cuts)), [0, 1, 1, 2, 2, 3, 4, 4]);
  assert.deepEqual(heatCuts([]), [0, 0, 0]);
});

test('published weeks add up to the published 90-day counts', () => {
  for (const row of activity.repos) {
    const weeks = activity.metrics.weekly?.[row.name];
    if (!weeks) continue;
    assert.equal(weeks.length, 13, row.name);
    assert.equal(weeks.reduce((n, w) => n + w, 0), row.recent, row.name);
  }
  assert.equal(portfolio(projects, activity).flatMap((g) => g.list).length, projects.projects.filter((p) => p.repo).length, 'every product with a repository has a feeder');
});

test('label helpers never drop words', () => {
  assert.deepEqual(wrapLines('App Store · Google Play', 13), ['App Store ·', 'Google Play']);
  const detail = projects.system.steps.map((p) => p.detail);
  for (const text of detail) assert.equal(wrapLines(text, 22).join(' '), text);
});

test('the README carries a working nav and alt text built from the data', () => {
  const readme = buildReadme(projects, activity);
  const anchors = [...readme.matchAll(/<a href="#([^"]+)">/g)].map((m) => m[1]);
  assert.ok(anchors.length >= 6);
  const headings = new Set([...readme.matchAll(/^## (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')));
  for (const a of anchors) assert.ok(headings.has(a), `nav anchor #${a} has a heading`);
  for (const m of readme.matchAll(/<img src="assets\/[^"]+" alt="([^"]*)"/g)) assert.ok(m[1].length > 40, 'alt text is meaningful');
  assert.match(readme, /Single-line diagram/);
});

const nums = (tag, name) => Number(attr(tag, name));

test('symbols and marks stay inside the canvas of their layout', () => {
  eachLayout((l, id) => {
    for (const [tag] of l.inner.matchAll(/<circle\b[^>]*>/g)) {
      const r = nums(tag, 'r') + (nums(tag, 'stroke-width') || 0) / 2;
      assert.ok(nums(tag, 'cx') - r >= l.left && nums(tag, 'cx') + r <= l.right && nums(tag, 'cy') - r >= 0 && nums(tag, 'cy') + r <= l.height, `${id}: ${tag}`);
    }
    for (const [tag] of l.inner.replace(/<mask[\s\S]*?<\/mask>/g, '').matchAll(/<rect\b[^>]*>/g)) {
      assert.ok(nums(tag, 'x') >= l.left && nums(tag, 'x') + nums(tag, 'width') <= l.right && nums(tag, 'y') >= 0 && nums(tag, 'y') + nums(tag, 'height') <= l.height, `${id}: ${tag}`);
    }
  });
});

test('no label on the board or the system diagram runs under a mark', () => {
  for (const name of ['board', 'system']) {
    for (const l of layouts(renderAll()[name].dark)) {
      const marks = [...l.inner.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
        .map((m) => m.slice(1).map(Number)).map(([x, y, w, h]) => ({ left: x, right: x + w, top: y, bottom: y + h }));
      for (const b of textBoxes(l.inner)) {
        for (const m of marks) {
          const inside = b.left >= m.left + 8 && b.right <= m.right - 8 && b.top >= m.top && b.bottom <= m.bottom;
          const apart = b.right <= m.left + 0.5 || b.left >= m.right - 0.5 || b.bottom <= m.top + 0.5 || b.top >= m.bottom - 0.5;
          assert.ok(inside || apart, `${name}: "${b.content}" touches a mark`);
        }
      }
    }
  }
});

test('text and current meet WCAG contrast on the card in both themes', () => {
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  for (const [name, t] of Object.entries(THEMES)) {
    for (const ink of ['text', 'muted', 'hot']) assert.ok(ratio(t[ink], t.bg) >= 4.5, `${name} ${ink}`);
    assert.ok(ratio(t.ink, t.hot) >= 4.5, `${name} check mark on a gate`);
    const steps = t.heat.map((c) => ratio(c, t.bg));
    for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > steps[i - 1] * 1.15, `${name}: heat step ${i} is distinct from step ${i - 1}`);
  }
});

test('every label stays at least 10px tall on a phone and in the wide layout at its narrowest', () => {
  const at = Number(/max-width: (\d+)px/.exec(renderAll().hero.dark)[1]);
  eachLayout((l, id) => {
    const scale = Math.min(1, (l.name === 'n' ? 320 : at + 1) / l.width);
    for (const m of l.inner.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
      const px = Number(attr(m[1], 'font-size')) * scale;
      assert.ok(px >= 10, `${id}: "${decode(m[2])}" renders at ${px.toFixed(1)}px`);
    }
  });
});
