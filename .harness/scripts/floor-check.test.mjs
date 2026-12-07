import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs, overflows, focusVisible, summarize, VIEWPORTS, AXE_TAGS } from '../design-system/floor-check.mjs';

test('checks desktop and a 390 px phone against WCAG 2.1 AA', () => {
  assert.deepEqual(VIEWPORTS.map((v) => v.width), [1440, 390]);
  assert.ok(AXE_TAGS.includes('wcag21aa'));
});

test('parseArgs reads base, routes and exclusions, and trims a trailing slash', () => {
  const o = parseArgs(['--base', 'http://localhost:8080/', '--routes', '/', '/about/', '--exclude', '.cover-word']);
  assert.equal(o.base, 'http://localhost:8080');
  assert.deepEqual(o.routes, ['/', '/about/']);
  assert.deepEqual(o.exclude, ['.cover-word']);
});

test('parseArgs falls back to design-system/floor-routes.json, then to the home page', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'floor-'));
  assert.deepEqual(parseArgs([], dir).routes, ['/']);
  fs.mkdirSync(path.join(dir, 'design-system'));
  fs.writeFileSync(path.join(dir, 'design-system', 'floor-routes.json'), '["/", "/shows/"]');
  assert.deepEqual(parseArgs([], dir).routes, ['/', '/shows/']);
});

test('overflow ignores a rounding pixel', () => {
  assert.equal(overflows({ scrollWidth: 391, clientWidth: 390 }), false);
  assert.equal(overflows({ scrollWidth: 420, clientWidth: 390 }), true);
});

test('focus counts a 2 px outline or a ring, not a 1 px or missing outline', () => {
  assert.equal(focusVisible({ outlineStyle: 'solid', outlineWidth: '2px', boxShadow: 'none' }), true);
  assert.equal(focusVisible({ outlineStyle: 'none', outlineWidth: '0px', boxShadow: '0 0 0 2px red' }), true);
  assert.equal(focusVisible({ outlineStyle: 'solid', outlineWidth: '1px', boxShadow: 'none' }), false);
  assert.equal(focusVisible({ outlineStyle: 'none', outlineWidth: '2px', boxShadow: 'none' }), false);
});

test('summarize passes clean pages and fails on any problem', () => {
  const ok = summarize([{ route: '/', viewport: 'phone', errors: [], axe: [], overflow: null, focus: true }]);
  assert.equal(ok.code, 0);
  assert.match(ok.lines.at(-1), /PASS/);
  const bad = summarize([
    { route: '/', viewport: 'phone', errors: ['boom'], axe: [{ id: 'color-contrast', impact: 'serious', nodes: 3 }], overflow: { scrollWidth: 460, clientWidth: 390 }, focus: false },
  ]);
  assert.equal(bad.code, 1);
  assert.match(bad.lines.join('\n'), /scrolls sideways[\s\S]*color-contrast[\s\S]*console: boom[\s\S]*focus ring/);
  assert.match(bad.lines.at(-1), /FAIL \(4 problems\)/);
});

test('a page with no focusable element is not counted as a focus failure', () => {
  assert.equal(summarize([{ route: '/', viewport: 'desktop', errors: [], axe: [], overflow: null, focus: null }]).code, 0);
});
