#!/usr/bin/env node
/**
 * Atlas live-site crawl.
 *
 * Crawls the deployed site (default https://atlas-designs.tabish-kumri.workers.dev) across every route in
 * its sitemap at desktop (1280) and mobile (390) widths with Playwright, and
 * checks:
 *   - console errors, uncaught page errors, failed requests and any response of 400 or above
 *   - every internal link and asset URL answers 2xx; internal hash links point at a real route
 *   - every JSON-LD block parses and carries @context and @type, and the route breadcrumb exists
 *   - exactly one h1 per route, and every route has a unique, non-empty meta title
 *   - version read-back: llms.txt, the index atlas-version meta and atlas.js carry the released version
 *
 *   node _core/crawl.mjs
 *   node _core/crawl.mjs --url https://atlas-designs.tabish-kumri.workers.dev
 *   node _core/crawl.mjs --browser webkit          (chromium, firefox or webkit)
 *   node _core/crawl.mjs --route button            (one route; name, or a guide id)
 *   node _core/crawl.mjs --expect-version 1.59.0
 *
 * Exit codes: 0 clean, 1 issues found, 2 Playwright not installed or bad arguments.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, def) => { const i = process.argv.indexOf(name); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const BASE = arg('--url', 'https://atlas-designs.tabish-kumri.workers.dev').replace(/\/+$/, '');
const ORIGIN = new URL(BASE).origin;
const browserName = ['chromium', 'firefox', 'webkit'].includes(arg('--browser', 'chromium')) ? arg('--browser', 'chromium') : 'chromium';
const entry = fs.readFileSync(path.join(root, '_core/src/086-entry.js'), 'utf8');
const localVersion = (entry.match(/^const version = '([^']+)';$/m) || [])[1];
const expectVersion = arg('--expect-version', localVersion);
if (!expectVersion) { console.error('Could not read the version from _core/src/086-entry.js; pass --expect-version.'); process.exit(2); }
const only = arg('--route', null);

const WIDTHS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

const data = fs.readFileSync(path.join(root, '_core/atlas.data.js'), 'utf8');
const D = JSON.parse(data.slice(data.indexOf('window.ATLAS_DATA = ') + 19, data.lastIndexOf(';')));
const specNames = new Set(D.specs.map((s) => s.name));
const pageIds = [...((D.guides && D.guides.pages && D.guides.pages.guides) || []), ...((D.guides && D.guides.pages && D.guides.pages.foundations) || []), ...((D.guides && D.guides.motionGallery && (D.guides.motionGallery.examples || []).length) ? [{ id: 'motion-gallery' }] : [])].map((p) => p.id);
const localRoutes = [...new Set(['overview', ...pageIds.filter((id) => id !== 'overview'), ...D.specs.map((s) => 'c/' + s.name)])];

const issues = [];
const fail = (scope, kind, text) => issues.push({ scope, kind, text: String(text).replace(/\s+/g, ' ').slice(0, 300) });
const get = async (url) => {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    const text = await res.text();
    return { ok: res.status >= 200 && res.status < 300, status: res.status, url: res.url, text };
  } catch (e) {
    return { ok: false, status: 0, url, text: '', error: String((e && e.message) || e) };
  }
};

// --- version read-back: llms.txt, index atlas-version meta, atlas.js const version
const [llms, index, jsFile] = await Promise.all([get(`${BASE}/llms.txt`), get(`${BASE}/`), get(`${BASE}/_core/atlas.js`)]);
const versionRead = [];
if (!llms.ok) fail('version', 'llms.txt', `HTTP ${llms.status || llms.error}`);
else {
  const m = llms.text.match(/^Version (\d+\.\d+(?:\.\d+)?)/m);
  if (!m) fail('version', 'llms.txt', 'no "Version X.Y.Z" line');
  else { versionRead.push('llms.txt ' + m[1]); if (m[1] !== expectVersion) fail('version', 'llms.txt', `reads ${m[1]}, expected ${expectVersion}`); }
}
if (!index.ok) fail('version', 'index', `HTTP ${index.status || index.error}`);
else {
  const m = index.text.match(/<meta name="atlas-version" content="([^"]+)"/);
  if (!m) fail('version', 'index', 'no <meta name="atlas-version">');
  else { versionRead.push('index atlas-version ' + m[1]); if (m[1] !== expectVersion) fail('version', 'index', `atlas-version reads ${m[1]}, expected ${expectVersion}`); }
}
if (!jsFile.ok) fail('version', 'atlas.js', `HTTP ${jsFile.status || jsFile.error}`);
else {
  const m = jsFile.text.match(/^const version = '([^']+)';$/m);
  if (!m) fail('version', 'atlas.js', 'no const version line');
  else { versionRead.push('atlas.js ' + m[1]); if (m[1] !== expectVersion) fail('version', 'atlas.js', `reads ${m[1]}, expected ${expectVersion}`); }
}

// --- routes from the deployed sitemap
const sitemap = await get(`${BASE}/sitemap.xml`);
let deployedRoutes = [];
if (!sitemap.ok) fail('sitemap', 'sitemap.xml', `HTTP ${sitemap.status || sitemap.error}`);
else {
  const locs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (!locs.length) fail('sitemap', 'sitemap.xml', 'no <loc> entries');
  for (const loc of locs) {
    let u;
    try { u = new URL(loc); } catch (e) { fail('sitemap', 'url', `not a valid URL: ${loc}`); continue; }
    if (u.origin !== ORIGIN) { fail('sitemap', 'url', `not on ${ORIGIN}: ${loc}`); continue; }
    const r = u.hash ? decodeURIComponent(u.hash.slice(1)) : 'overview';
    deployedRoutes.push(r);
  }
  if (new Set(deployedRoutes).size !== deployedRoutes.length) fail('sitemap', 'duplicate', 'sitemap lists a route more than once');
  deployedRoutes = [...new Set(deployedRoutes)];
  if (!only) {
    const missing = localRoutes.filter((r) => !deployedRoutes.includes(r));
    if (missing.length) fail('sitemap', 'missing', `${missing.length} local route(s) absent from the sitemap: ${missing.slice(0, 8).join(', ')}${missing.length > 8 ? '…' : ''}`);
  }
}

let routes = deployedRoutes;
if (only) {
  const norm = only.startsWith('c/') || !specNames.has(only) ? only : 'c/' + only;
  if (!routes.includes(norm)) { console.error(`Route ${only} is not in the deployed sitemap.`); process.exit(2); }
  routes = [norm];
}

const playwright = await import('playwright').catch(() => null);
if (!playwright) { console.error(`Playwright is not installed. Run: npm i -D playwright && npx playwright install ${browserName}`); process.exit(2); }

const browser = await playwright[browserName].launch(process.env.ATLAS_PW_CHANNEL ? { channel: process.env.ATLAS_PW_CHANNEL } : {});
const links = new Map(); // http url -> { from, demo, hashRoutes }
const assets = new Map(); // http url -> from
const titles = new Map();
let pagesChecked = 0;
let jsonLdBlocks = 0;
const textOf = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 220);

for (const vp of WIDTHS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  let consoleErrors = [];
  let pageErrors = [];
  let badResponses = [];
  let failedRequests = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(textOf(m.text())); });
  page.on('pageerror', (e) => pageErrors.push(textOf((e && e.message) || e)));
  page.on('response', (r) => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => failedRequests.push(`${(r.failure() && r.failure().errorText) || 'failed'} ${r.url()}`));

  for (const route of routes) {
    const scope = `${route}@${vp.name}`;
    consoleErrors = []; pageErrors = []; badResponses = []; failedRequests = [];
    const url = route === 'overview' ? `${BASE}/` : `${BASE}/#${route}`;
    let navError = null;
    try { await page.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch (e) { navError = String((e && e.message) || e); }
    await page.waitForTimeout(180);
    pagesChecked += 1;
    if (navError) { fail(scope, 'navigation', navError); continue; }
    for (const t of consoleErrors) fail(scope, 'console', t);
    for (const t of pageErrors) fail(scope, 'pageerror', t);
    for (const t of badResponses) fail(scope, 'http', t);
    for (const t of failedRequests) fail(scope, 'request', t);

    const info = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body;
      const abs = (v) => { try { return new URL(v, document.baseURI).href; } catch (e) { return ''; } };
      const isDemo = (el) => !!el.closest('.ds-preview, .ds-dd-prev');
      const linkList = [...document.querySelectorAll('a[href]')].map((a) => {
        const href = abs(a.getAttribute('href'));
        let inPage = false;
        try {
          const u = new URL(href);
          if (u.hash.length > 1 && u.origin === location.origin && u.pathname === location.pathname) inPage = !!document.getElementById(decodeURIComponent(u.hash.slice(1)));
        } catch (e) { /* not a URL we can parse */ }
        return { href, demo: isDemo(a), inPage };
      });
      const assetList = [];
      for (const el of document.querySelectorAll('script[src], link[href], img[src], source[src], video[src], audio[src], iframe[src], object[data], embed[src]')) {
        const raw = el.getAttribute('src') || el.getAttribute('href') || el.getAttribute('data');
        if (raw) assetList.push({ href: abs(raw), demo: isDemo(el) });
      }
      for (const el of document.querySelectorAll('img[srcset], source[srcset]')) {
        const raw = (el.getAttribute('srcset') || '').trim();
        if (!raw || /^data:/i.test(raw)) continue;
        for (const part of raw.split(',')) {
          const u = part.trim().split(/\s+/)[0];
          if (u && !/^data:/i.test(u)) assetList.push({ href: abs(u), demo: isDemo(el) });
        }
      }
      return {
        hash: location.hash,
        dataRoute: document.documentElement.getAttribute('data-route') || '',
        title: document.title || '',
        textLen: (main.textContent || '').trim().length,
        h1s: [...document.querySelectorAll('h1')].map((h) => (h.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120)),
        jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => ({ id: s.id || '', text: s.textContent || '' })),
        links: linkList,
        assets: assetList,
      };
    });

    const acceptedHashes = route === 'overview' ? ['', '#overview'] : ['#' + route];
    if (!acceptedHashes.includes(info.hash)) fail(scope, 'route', `landed on ${info.hash || '(no hash)'}, expected ${acceptedHashes[acceptedHashes.length - 1]}`);
    if (info.dataRoute !== route) fail(scope, 'route', `data-route is "${info.dataRoute}"`);
    if (!info.textLen) fail(scope, 'render', 'the route rendered no text');
    if (!info.title) fail(scope, 'title', 'document.title is empty');
    else {
      if (!/Atlas Design/.test(info.title)) fail(scope, 'title', `title does not name Atlas Design: ${info.title}`);
      if (/Page not found/i.test(info.title)) fail(scope, 'title', `the route opened the not-found fallback: ${info.title}`);
      const key = `${vp.name}|${info.title}`;
      if (!titles.has(key)) titles.set(key, new Set());
      titles.get(key).add(route);
    }
    if (info.h1s.length !== 1) fail(scope, 'h1', `${info.h1s.length} h1 elements${info.h1s.length ? ': ' + info.h1s.join(' | ') : ''}`);

    for (const block of info.jsonLd) {
      jsonLdBlocks += 1;
      let obj = null;
      try { obj = JSON.parse(block.text); } catch (e) { fail(scope, 'json-ld', `${block.id || '(no id)'} does not parse: ${(e && e.message) || e}`); continue; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { fail(scope, 'json-ld', `${block.id || '(no id)'} is not a JSON object`); continue; }
      if (!obj['@context']) fail(scope, 'json-ld', `${block.id || '(no id)'} has no @context`);
      if (!obj['@type']) fail(scope, 'json-ld', `${block.id || '(no id)'} has no @type`);
      if (block.id === 'ds-ld-software' && obj.version !== expectVersion) fail(scope, 'json-ld', `SoftwareApplication version reads ${obj.version}, expected ${expectVersion}`);
    }
    if (!info.jsonLd.some((b) => b.id === 'ds-route-ld')) fail(scope, 'json-ld', 'no route BreadcrumbList block (ds-route-ld)');

    for (const l of info.links) {
      if (!l.href) continue;
      let u; try { u = new URL(l.href); } catch (e) { continue; }
      if (u.origin !== ORIGIN) continue; // external links are not crawled
      const key = u.origin + u.pathname + u.search;
      const prev = links.get(key);
      if (!prev) links.set(key, { from: route, demo: l.demo, hashRoutes: new Set() });
      else if (!l.demo && prev.demo) links.set(key, { ...prev, demo: false });
      if (u.hash && u.hash.length > 1 && (u.pathname === '/' || u.pathname === '/index.html')) {
        links.get(key).hashRoutes.add(decodeURIComponent(u.hash.slice(1)) + (l.demo ? '|demo' : '') + (l.inPage ? '|inpage' : ''));
      }
    }
    for (const a of info.assets) {
      if (!a || !a.href) continue;
      let u; try { u = new URL(a.href); } catch (e) { continue; }
      if (u.origin !== ORIGIN) continue;
      const key = u.origin + u.pathname + u.search;
      const prev = assets.get(key);
      if (!prev) assets.set(key, { from: route, demo: a.demo });
      else if (!a.demo && prev.demo) assets.set(key, { ...prev, demo: false });
    }
  }
  await context.close();
}

// duplicate titles
for (const [key, set] of titles) {
  if (set.size > 1) fail('title', 'duplicate', `${key.split('|')[1]} is shared by ${[...set].join(', ')}`);
}

// hash route links must point at a real route (demo anchors inside previews are in-page focus targets)
for (const [href, rec] of links) {
  for (const h of rec.hashRoutes) {
    const [r, ...flags] = h.split('|');
    if (r === '' || r === 'overview') continue;
    if (flags.includes('demo') || flags.includes('inpage')) continue; // preview demo anchor or in-page element anchor (the skip link)
    if (!deployedRoutes.includes(r)) {
      fail(rec.from, 'link', `${href.replace(/^https?:\/\/[^/]+/, '')}#${r} is not a deployed route`);
    }
  }
}

// CSS assets: url() and @import references inside stylesheets
const cssChecked = new Set();
async function scanCss(cssUrl) {
  if (cssChecked.has(cssUrl)) return;
  cssChecked.add(cssUrl);
  const res = await get(cssUrl);
  if (!res.ok) return;
  for (const m of res.text.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    const raw = m[2].trim();
    if (!raw || raw.startsWith('data:')) continue;
    let u; try { u = new URL(raw, cssUrl); } catch (e) { continue; }
    if (u.origin !== ORIGIN) continue;
    const key = u.origin + u.pathname + u.search;
    if (!assets.has(key)) assets.set(key, { from: cssUrl, demo: false });
  }
  for (const m of res.text.matchAll(/@import\s+(?:url\(\s*)?['"]([^'"]+)['"]/g)) {
    let u; try { u = new URL(m[1], cssUrl); } catch (e) { continue; }
    if (u.origin !== ORIGIN) continue;
    const key = u.origin + u.pathname + u.search;
    if (!assets.has(key)) assets.set(key, { from: cssUrl, demo: false });
    await scanCss(key);
  }
}
for (const key of [...assets.keys()]) if (/\.css(\?|$)/i.test(key)) await scanCss(key);

// verify every internal link and asset URL answers 2xx (preview-only demo URLs are skipped)
const allUrls = [...new Set([...links.keys(), ...assets.keys()])];
const isReal = (u) => { const l = links.get(u); const a = assets.get(u); return !!((l && !l.demo) || (a && !a.demo)); };
const urls = allUrls.filter(isReal);
const demoOnly = allUrls.length - urls.length;
const statusMap = new Map();
let cursor = 0;
async function worker() {
  while (cursor < urls.length) {
    const u = urls[cursor++];
    const res = await get(u);
    statusMap.set(u, res.status);
  }
}
await Promise.all(Array.from({ length: 6 }, () => worker()));
for (const [u, st] of statusMap) {
  if (!(st >= 200 && st < 300)) {
    const l = links.get(u);
    const a = assets.get(u);
    const where = (l && !l.demo ? l.from : a && !a.demo ? a.from : 'link');
    fail(where, 'status', `${u.replace(/^https?:\/\/[^/]+/, '')} answered ${st || 'no response'}`);
  }
}

await browser.close();

// summary
if (versionRead.length) console.log(`version read-back: ${versionRead.join(', ')} (expected ${expectVersion}).`);
console.log(`crawl: ${routes.length} route${routes.length === 1 ? '' : 's'} x ${WIDTHS.map((w) => `${w.name} ${w.width}`).join(' + ')} in ${browserName}; ${pagesChecked} page loads, ${jsonLdBlocks} JSON-LD blocks parsed, ${urls.length} internal links/assets checked (${links.size} links, ${assets.size} assets), ${demoOnly} preview-only demo URLs skipped.`);
if (issues.length) {
  const shown = issues.slice(0, 120);
  for (const i of shown) console.log(`FAIL ${i.scope} [${i.kind}] ${i.text}`);
  if (issues.length > shown.length) console.log(`… and ${issues.length - shown.length} more.`);
  console.log(`\n${issues.length} issue${issues.length === 1 ? '' : 's'} found against ${BASE}.`);
  process.exit(1);
}
console.log(`PASS: no issues against ${BASE}.`);
