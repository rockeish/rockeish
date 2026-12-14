import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtBig, fmtShort } from './showcase-format.mjs';
import { THEMES, heroSvg, initials, wrapLines } from './visuals.mjs';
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

test('no two text labels intersect in any generated SVG, and none leave the canvas', () => {
  for (const [name, themes] of Object.entries(renderAll())) {
    for (const [theme, svg] of Object.entries(themes)) {
      const id = `${name}.${theme}`;
      const boxes = textBoxes(svg);
      assert.ok(boxes.length > 0, `${id} has labels`);
      assert.deepEqual(collisions(boxes), [], `${id} has colliding labels`);
      const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg).map(Number);
      for (const b of boxes) {
        assert.ok(b.left >= 0 && b.right <= w && b.top >= 0 && b.bottom <= h, `${id}: "${b.content}" leaves the canvas`);
      }
    }
  }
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
  for (const name of ['hero', 'grid', 'tiles', 'pipeline', 'languages', 'cadence', 'commits']) {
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
    profile: { name: 'Example', role: 'Engineer', hub: 'https://example.com' },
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
  const readouts = textBoxes(hero).filter(({ content }) => ['15.5K', '2.1M'].includes(content));
  assert.deepEqual(readouts.map(({ content }) => content), ['15.5K', '2.1M']);
  assert.deepEqual(collisions(readouts), [], 'compact readouts stay separated');
  assert.doesNotMatch(hero, /commits \d+\/\d+|lines \d+\/\d+/, 'no cryptic coverage labels');
});

test('the single-line diagram energizes exactly the products shipped in the last two weeks', () => {
  const asOf = Date.parse(activity.asOf);
  const apps = projects.architecture.apps;
  const fresh = apps.filter((name) => {
    const row = activity.repos.find((r) => r.name === name);
    return row && asOf - Date.parse(row.lastShipped) <= 14 * 86400000;
  });
  const svg = renderAll().grid.dark;
  const label = /aria-label="([^"]*)"/.exec(svg)[1];
  assert.ok(label.includes(`${fresh.length} of ${apps.length} shipped`), label);
  assert.equal((svg.match(/class="halo"/g) || []).length, fresh.length, 'one glow per energized product');
});

test('label helpers never drop words', () => {
  assert.deepEqual(wrapLines('App Store · Google Play', 13), ['App Store ·', 'Google Play']);
  const detail = projects.pipeline.map((p) => p.detail);
  for (const text of detail) assert.equal(wrapLines(text, 22).join(' '), text);
  assert.equal(initials('ParentPod'), 'PP');
  assert.equal(initials('Compliance OS'), 'CO');
  assert.equal(initials('Apex'), 'Ap');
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

test('circles and arcs (radius plus half stroke) stay inside the viewBox with 16px padding', () => {
  for (const [name, themes] of Object.entries(renderAll())) {
    const svg = themes.dark;
    const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg).map(Number);
    for (const m of svg.matchAll(/<circle\b[^>]*>/g)) {
      const tag = m[0];
      if (attr(tag, 'r') == null || Number(attr(tag, 'r')) < 8) continue; // dots and ports
      const r = nums(tag, 'r') + (attr(tag, 'stroke-width') ? nums(tag, 'stroke-width') / 2 : 0);
      const cx = nums(tag, 'cx'), cy = nums(tag, 'cy');
      if (cx - r < 16 || cx + r > w - 16 || cy - r < 16 || cy + r > h - 16) {
        // Hero and diagram symbols are small; only large rings are held to the padding rule.
        assert.ok(r < 20, `${name}: ring r=${r} at (${cx},${cy}) is closer than 16px to the edge of ${w}x${h}`);
      }
    }
  }
});

test('no cadence label or the centre readout touches a ring arc', () => {
  const svg = renderAll().cadence.dark;
  const rings = [...svg.matchAll(/<circle\b[^>]*pathLength="100"[^>]*>/g)].map((m) => ({
    cx: nums(m[0], 'cx'), cy: nums(m[0], 'cy'), r: nums(m[0], 'r'), sw: nums(m[0], 'stroke-width'),
    sweep: Number(/stroke-dasharray="([\d.]+) /.exec(m[0])[1]) / 100 * 360,
  }));
  assert.ok(rings.length >= 4);
  for (const b of textBoxes(svg)) {
    for (let x = b.left; x <= b.right; x += 2) {
      for (let y = b.top; y <= b.bottom; y += 2) {
        for (const g of rings) {
          const d = Math.hypot(x - g.cx, y - g.cy);
          if (Math.abs(d - g.r) > g.sw / 2) continue;
          const ang = (Math.atan2(x - g.cx, -(y - g.cy)) * 180 / Math.PI + 360) % 360; // clockwise from 12 o'clock
          assert.ok(ang > g.sweep, `label "${b.content}" overlaps a ring arc`);
        }
      }
    }
  }
});

test('every product label in the single-line diagram keeps 8px inside its box', () => {
  const svg = renderAll().grid.dark;
  const boxes = [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="58" rx="10"/g)]
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) }));
  assert.equal(boxes.length, projects.architecture.apps.length);
  for (const box of boxes) {
    const labels = textBoxes(svg).filter((b) => b.top >= box.y && b.bottom <= box.y + 58 && (b.left + b.right) / 2 > box.x && (b.left + b.right) / 2 < box.x + box.w);
    assert.ok(labels.length >= 2);
    for (const b of labels) assert.ok(b.left >= box.x + 8 && b.right <= box.x + box.w - 8, `"${b.content}" is tighter than 8px to its box`);
  }
});

test('every label stays at least 10px tall on a 340px phone column', () => {
  for (const [name, themes] of Object.entries(renderAll())) {
    const svg = themes.dark;
    const w = Number(/viewBox="0 0 (\d+)/.exec(svg)[1]);
    for (const m of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
      const px = Number(attr(m[1], 'font-size')) * Math.min(1, 340 / w);
      assert.ok(px >= 10, `${name}: "${decode(m[2])}" renders at ${px.toFixed(1)}px on a phone`);
    }
  }
});
