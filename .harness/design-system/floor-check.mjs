#!/usr/bin/env node
// Harness UI floor check. Hub-owned: change it in claude-harness-hub, never in a project.
//
// Checks a running site against the README's floor rules on every route, at desktop (1440x900)
// and phone (390x844) width:
//   rule 2  text contrast         axe-core WCAG 2.1 A and AA
//   rule 4  focus is visible      the first focusable element shows a 2 px outline or a ring
//   rule 6  phone and desktop     the page never scrolls sideways
//   plus    zero console errors and uncaught page errors
//
// Usage, from the project root, with the site served:
//   node .harness/design-system/floor-check.mjs --base http://localhost:4321 --routes / /about/
// Routes may also come from design-system/floor-routes.json (a JSON array) at the project root.
// Needs playwright (or @playwright/test) and @axe-core/playwright installed in the project.
// CHROMIUM_PATH points at a browser binary when Playwright's own is not installed.
// Exit codes: 0 all clear, 1 a floor rule failed, 2 the check could not run.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export function parseArgs(argv, cwd = process.cwd()) {
  const opts = { base: 'http://localhost:4321', routes: [], exclude: [] };
  let key = null;
  for (const a of argv) {
    if (a.startsWith('--')) { key = a.slice(2); continue; }
    if (key === 'base') { opts.base = a.replace(/\/$/, ''); key = null; }
    else if (key === 'routes') opts.routes.push(a);
    else if (key === 'exclude') opts.exclude.push(a);
  }
  if (!opts.routes.length) {
    const file = path.join(cwd, 'design-system', 'floor-routes.json');
    if (fs.existsSync(file)) opts.routes = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  if (!opts.routes.length) opts.routes = ['/'];
  return opts;
}

/** The page scrolls sideways when its content is wider than the viewport by more than a rounding pixel. */
export function overflows({ scrollWidth, clientWidth }) {
  return scrollWidth - clientWidth > 1;
}

/** A focus indicator is visible when it has a 2 px outline, or a box-shadow ring standing in for one. */
export function focusVisible({ outlineStyle, outlineWidth, boxShadow }) {
  const outline = outlineStyle && outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2;
  const ring = boxShadow && boxShadow !== 'none';
  return Boolean(outline || ring);
}

/** Turn per-route results into report lines and an exit code. */
export function summarize(results) {
  const lines = [];
  let failed = 0;
  for (const r of results) {
    const problems = [];
    if (r.overflow) problems.push(`scrolls sideways (${r.overflow.scrollWidth}px content in ${r.overflow.clientWidth}px)`);
    for (const v of r.axe ?? []) problems.push(`axe ${v.id} (${v.impact ?? 'n/a'}): ${v.nodes} element(s)`);
    for (const e of r.errors ?? []) problems.push(`console: ${e}`);
    if (r.focus === false) problems.push('focus ring not visible on the first focusable element');
    if (problems.length) {
      failed += problems.length;
      lines.push(`✗ ${r.route} [${r.viewport}]`);
      for (const p of problems) lines.push(`    ${p}`);
    } else {
      lines.push(`✓ ${r.route} [${r.viewport}]`);
    }
  }
  lines.push(failed ? `FLOOR CHECK: FAIL (${failed} problem${failed === 1 ? '' : 's'})` : `FLOOR CHECK: PASS (${results.length} page views)`);
  return { lines, code: failed ? 1 : 0 };
}

function load(cwd) {
  const req = createRequire(path.join(cwd, 'package.json'));
  let chromium;
  for (const name of ['playwright', '@playwright/test']) {
    try { ({ chromium } = req(name)); break; } catch { /* try the next one */ }
  }
  let AxeBuilder;
  try { AxeBuilder = req('@axe-core/playwright').default ?? req('@axe-core/playwright').AxeBuilder; } catch { /* reported below */ }
  return { chromium, AxeBuilder };
}

export async function run(opts, cwd = process.cwd()) {
  const { chromium, AxeBuilder } = load(cwd);
  if (!chromium || !AxeBuilder) {
    console.error('FLOOR CHECK: could not run. Install playwright (or @playwright/test) and @axe-core/playwright as dev dependencies.');
    return 2;
  }
  const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
  const browser = await chromium.launch(launch);
  const results = [];
  try {
    for (const vp of VIEWPORTS) {
      for (const route of opts.routes) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        const page = await context.newPage();
        const errors = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(opts.base + route, { waitUntil: 'networkidle' });
        const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
        let builder = new AxeBuilder({ page }).withTags(AXE_TAGS);
        for (const sel of opts.exclude) builder = builder.exclude(sel);
        const axe = (await builder.analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
        await page.keyboard.press('Tab');
        const style = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const s = getComputedStyle(el);
          return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, boxShadow: s.boxShadow };
        });
        results.push({
          route, viewport: vp.name, errors, axe,
          overflow: overflows(metrics) ? metrics : null,
          focus: style ? focusVisible(style) : null,
        });
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  const { lines, code } = summarize(results);
  for (const l of lines) console.log(l);
  return code;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  run(parseArgs(process.argv.slice(2))).then((code) => { process.exitCode = code; }, (err) => {
    console.error(`FLOOR CHECK: could not run. ${err.message}`);
    process.exitCode = 2;
  });
}
