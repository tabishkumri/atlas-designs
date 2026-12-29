#!/usr/bin/env node
/**
 * Atlas accessibility regression check.
 *
 * Loads every route in Chromium (specs as #c/<name>, plus #overview, #foundations and #components), injects
 * axe-core and runs the WCAG 2.0/2.1/2.2 A and AA rule sets on the rendered page. Fails on any
 * serious or critical violation; moderate and minor findings are reported as counts for follow-up.
 *
 *   npm i -D axe-core && npx playwright install chromium
 *   node _core/proofs/a11y.mjs
 *   node _core/proofs/a11y.mjs --browser chromium|firefox|webkit
 *   node _core/proofs/a11y.mjs --route button --verbose
 *
 * Exit codes: 0 clean, 1 serious/critical violations found, 2 axe-core or Playwright missing.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const data = fs.readFileSync(path.join(root, '_core/atlas.data.js'), 'utf8');
const D = JSON.parse(data.slice(data.indexOf('window.ATLAS_DATA = ') + 19, data.lastIndexOf(';')));

const arg = (name, def) => { const i = process.argv.indexOf(name); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const browserName = ['chromium', 'firefox', 'webkit'].includes(arg('--browser', 'chromium')) ? arg('--browser', 'chromium') : 'chromium';
const only = arg('--route', null);
const verbose = process.argv.includes('--verbose');

const specNames = new Set(D.specs.map((s) => s.name));
const pageNames = [...((D.guides && D.guides.pages && D.guides.pages.guides) || []), ...((D.guides && D.guides.pages && D.guides.pages.foundations) || []), ...((D.guides && D.guides.motionGallery && (D.guides.motionGallery.examples || []).length) ? [{ id: 'motion-gallery' }] : [])].map((p) => p.id).filter((id) => id !== 'overview');
const routes = ['overview', 'foundations', 'components', ...pageNames.filter((id) => !specNames.has(id)).map((id) => 'page:' + id), ...D.specs.map((s) => s.name)];
const hashFor = (r) => (r === 'overview' || r === 'foundations' || r === 'components' ? `#${r}` : r === 'page:motion-gallery' ? '#motion-gallery' : r.startsWith('page:') ? `#${r.slice(5)}` : `#c/${r}`);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(root, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/index.html`;

const axePath = [path.join(root, '_core', 'node_modules', 'axe-core', 'axe.min.js'), path.join(root, 'node_modules', 'axe-core', 'axe.min.js')].find((p) => fs.existsSync(p)) || path.join(root, '_core', 'node_modules', 'axe-core', 'axe.min.js');
if (!fs.existsSync(axePath)) {
  console.error('axe-core is not installed. Run: npm i -D axe-core');
  server.close();
  process.exit(2);
}
const axeSource = fs.readFileSync(axePath, 'utf8');
const playwright = await import('playwright').catch(() => null);
if (!playwright) {
  console.error(`Playwright is not installed. Run: npm i -D playwright && npx playwright install ${browserName}`);
  server.close();
  process.exit(2);
}

const browser = await playwright[browserName].launch();
const list = only ? routes.filter((r) => r === only || r === 'page:' + only) : routes;
if (!list.length) { console.error(`No route named ${only}`); await browser.close(); server.close(); process.exit(1); }

const makeState = () => ({ totals: { serious: 0, critical: 0, moderate: 0, minor: 0, routesWithFindings: 0 }, byRule: new Map(), failedRoutes: [] });
const runAxe = (page) => page.evaluate(async (source) => {
  // eslint-disable-next-line no-eval
  (0, eval)(source);
  const r = await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    resultTypes: ['violations'],
  });
  return r.violations.map((v) => ({
    id: v.id, impact: v.impact || 'minor', help: v.help, helpUrl: v.helpUrl,
    nodes: v.nodes.slice(0, 8).map((n) => ({ target: n.target.join(' '), summary: String(n.failureSummary || '').replace(/\s*\n\s*/g, ' | ').slice(0, 500), html: String(n.html || '').slice(0, 220) })),
    count: v.nodes.length,
  }));
}, axeSource);
const tally = (state, route, result) => {
  if (result.length) state.totals.routesWithFindings += 1;
  let seriousHere = false;
  for (const v of result) {
    const impact = ['critical', 'serious', 'moderate', 'minor'].includes(v.impact) ? v.impact : 'minor';
    state.totals[impact] += v.count;
    const prev = state.byRule.get(v.id) || { impact, count: 0, routes: new Set(), help: v.help };
    prev.count += v.count; prev.routes.add(route); state.byRule.set(v.id, prev);
    if (impact === 'serious' || impact === 'critical') seriousHere = true;
    if (verbose || impact === 'serious' || impact === 'critical') {
      console.log(`${route}: [${impact}] ${v.id} x${v.count} — ${v.help}`);
      for (const n of v.nodes) console.log(`   ${n.target} :: ${n.summary} :: ${n.html}`);
    }
  }
  if (seriousHere) state.failedRoutes.push(route);
  if (verbose && !result.length) console.log(`${route}: 0 violations`);
};

// Light (the default): every route, then the inline search results open while typing.
const light = makeState();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
for (const route of list) {
  await page.goto(`${base}${hashFor(route)}`, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  tally(light, route, await runAxe(page));
}
if (!only || only === 'overview') {
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  // 2.59: the search field lives behind the header's search icon until it is opened.
  if (await page.evaluate(() => document.getElementById('ds-search').hidden)) await page.click('#ds-search-toggle');
  await page.fill('#ds-filter', 'calendar');
  await page.waitForTimeout(150);
  tally(light, 'search (open)', await runAxe(page));
  await page.keyboard.press('Escape');
}
await context.close();

// 3.07: the same rules in dark theme. The preference is stored the way the site's own theme switch
// stores it, so every route loads in dark before its scripts run.
const dark = makeState();
const darkContext = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await darkContext.addInitScript(() => { try { localStorage.setItem('atlas:prefs', JSON.stringify({ theme: 'dark' })); } catch (e) { /* opaque origin */ } });
const darkPage = await darkContext.newPage();
for (const route of list) {
  await darkPage.goto(`${base}${hashFor(route)}`, { waitUntil: 'load' });
  await darkPage.waitForTimeout(150);
  if (route === list[0]) {
    const theme = await darkPage.evaluate(() => document.documentElement.getAttribute('data-theme'));
    if (theme !== 'dark') { dark.failedRoutes.push(`dark theme did not apply (data-theme=${theme})`); console.log(`FAIL dark-theme-307: dark theme did not apply (data-theme=${theme})`); }
  }
  tally(dark, `${route} (dark)`, await runAxe(darkPage));
}
await darkContext.close();
await browser.close();
server.close();

const report = (label, state) => {
  console.log(`
axe-core WCAG A/AA across ${list.length} routes in ${browserName} (${label}): serious ${state.totals.serious}, critical ${state.totals.critical}, moderate ${state.totals.moderate}, minor ${state.totals.minor}.`);
  if (state.byRule.size) {
    console.log('Violations by rule:');
    for (const [id, v] of [...state.byRule.entries()].sort((a, b) => b[1].count - a[1].count)) console.log(`  ${id} (${v.impact}) x${v.count} on ${v.routes.size} route(s): ${v.help}`);
  }
  if (state.failedRoutes.length) console.log(`FAIL: serious or critical violations on ${state.failedRoutes.length} route(s) in ${label}: ${state.failedRoutes.join(', ')}`);
};
report('light', light);
report('dark', dark);
if (light.failedRoutes.length || dark.failedRoutes.length) process.exit(1);
console.log('PASS: no serious or critical violations in light or dark.');
