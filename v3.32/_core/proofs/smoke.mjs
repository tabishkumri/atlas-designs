#!/usr/bin/env node
/**
 * Atlas smoke test.
 *
 * Loads the documentation browser once per specification and fails on any console error or
 * uncaught page error, which is what a broken component usually shows first.
 *
 *   npm i -D playwright && npx playwright install chromium
 *   node _core/proofs/smoke.mjs
 *   node _core/proofs/smoke.mjs --browser webkit   (chromium, firefox or webkit)
 *   node _core/proofs/smoke.mjs --harness          (no browser: proves the server and the route list)
 *
 * Exit codes: 0 clean, 1 problems found, 2 Playwright is not installed.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// The specifications, read from the same data the browser reads: no second list to keep in step.
const data = fs.readFileSync(path.join(root, '_core/atlas.data.js'), 'utf8');
const D = JSON.parse(data.slice(data.indexOf('window.ATLAS_DATA = ') + 19, data.lastIndexOf(';')));
const specNames = new Set(D.specs.map((s) => s.name));
const pageRoutes = [...((D.guides && D.guides.pages && D.guides.pages.guides) || []), ...((D.guides && D.guides.pages && D.guides.pages.foundations) || [])].map((p) => p.id).filter((id) => id !== 'overview' && !specNames.has(id));
const motionGallery = (D.guides && D.guides.motionGallery && (D.guides.motionGallery.examples || []).length) ? ['motion-gallery'] : [];
const routes = [...D.specs.map((s) => s.name), ...pageRoutes, 'foundations', 'components', ...motionGallery];
const hashFor = (r) => (specNames.has(r) ? `#c/${r}` : `#${r}`);

const browserName = (() => {
  const i = process.argv.indexOf('--browser');
  const name = i > -1 ? process.argv[i + 1] : 'chromium';
  return ['chromium', 'firefox', 'webkit'].includes(name) ? name : 'chromium';
})();

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const rewrites = (() => {
  try {
    const map = {};
    for (const line of fs.readFileSync(path.join(root, '_redirects'), 'utf8').split(/\r?\n/)) {
      const m = line.trim().match(/^(\/\S+)\s+(\/\S+)\s+200$/);
      if (m) map[m[1]] = m[2];
    }
    return map;
  } catch (e) { return {}; }
})();
const telemetryHits = [];
const server = http.createServer((req, res) => {
  if (req.method === 'POST' && decodeURIComponent((req.url || '/').split('?')[0]) === '/__telemetry') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => { try { telemetryHits.push(JSON.parse(body)); } catch (e) { telemetryHits.push({ raw: body }); } res.writeHead(204); res.end(); });
    return;
  }
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rewrites[rel]) rel = rewrites[rel];
  const file = path.join(root, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const listen = () => new Promise((r) => server.listen(0, '127.0.0.1', r));

// --harness: prove the static server and the route list work, without a browser (runs anywhere).
if (process.argv.includes('--harness')) {
  await listen();
  const port = server.address().port;
  const get = (p) => fetch(`http://127.0.0.1:${port}${p}`);
  const [index, d, js] = await Promise.all([get('/index.html'), get('/_core/atlas.data.js'), get('/_core/atlas.js')]);
  const body = await index.text();
  server.close();
  const ok = index.status === 200 && body.includes('<html') && body.includes('id="ds-nav"') && body.includes('id="ds-search-results"') && body.includes('data-font="abeezee"') && d.status === 200 && js.status === 200 && routes.length > 100;
  console.log(`${ok ? 'harness ok' : 'harness failed'}: index.html ${index.status}, atlas.data.js ${d.status}, atlas.js ${js.status}, ${routes.length} routes`);
  process.exit(ok ? 0 : 1);
}

const playwright = await import('playwright').catch(() => null);
if (!playwright) {
  console.error(`Playwright is not installed. Run: npm i -D playwright && npx playwright install ${browserName}`);
  process.exit(2);
}

await listen();
const base = `http://127.0.0.1:${server.address().port}/index.html`;

// --widths adds the responsive pass: every route at each width, failing on a page that scrolls
// sideways and on an interactive control smaller than the 24px minimum target.
const widths = process.argv.includes('--widths') ? [320, 375, 414, 768, 1024, 1440, 2560] : [1280];

const browser = await playwright[browserName].launch();
const page = await browser.newPage();
let failures = 0;
const notes = [];

// A returning visitor with an older version's saved preferences (density comfortable, font inter):
// the site must still render spacious density and ABeeZee on every route, ignore those keys and clean them from storage.
await page.goto(base, { waitUntil: 'load' });
await page.evaluate(() => localStorage.setItem('atlas:prefs', JSON.stringify({ theme: 'auto', brand: 'default', density: 'comfortable', font: 'inter' })));
await page.reload({ waitUntil: 'load' });
await page.waitForTimeout(150);

page.on('console', (m) => { if (m.type() === 'error') notes.push({ kind: 'console', text: m.text() }); });
page.on('pageerror', (e) => notes.push({ kind: 'pageerror', text: String((e && e.message) || e) }));

for (const width of widths) {
await page.setViewportSize({ width, height: 900 });
for (const route of routes) {
  notes.length = 0;
  // The docs browser routes a component page as #c/<name>. A bare #<name> silently falls back to
  // Overview, which would make every route pass without testing anything.
  await page.goto(`${base}${hashFor(route)}`, { waitUntil: 'load' });
  // The browser renders the route after load; give it a frame to settle before reading.
  await page.waitForTimeout(120);
  const rendered = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    return {
      text: (main.textContent || '').trim().length,
      title: (document.title || '').trim(),
      hash: location.hash,
    };
  });
  if (!rendered.text) notes.push({ kind: 'empty', text: 'the route rendered no text' });
  // A route that falls back to Overview rendered fine, so only the title and the hash catch it.
  if (/^overview\b/i.test(rendered.title) && route !== 'overview') {
    notes.push({ kind: 'fallback', text: `the route opened Overview instead of the ${route} specification` });
  }
  if (rendered.hash !== hashFor(route)) notes.push({ kind: 'route', text: `landed on ${rendered.hash || '(no hash)'}` });
  // The content area only: the documentation page's own sidebar is not an Atlas component.
  const fit = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    const over = main.scrollWidth - main.clientWidth;
    // Controls, not inline links or the native box of a checkbox whose label is the target.
    const sel = 'button, [role="button"], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea';
    const small = [...main.querySelectorAll(sel)]
      .filter((el) => !el.closest('label') && el.offsetParent !== null)
      .filter((el) => !el.closest('[inert], [aria-hidden="true"]'))
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && (r.width < 24 || r.height < 24); })
      .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    const h = document.documentElement, cs = getComputedStyle(h);
    const leaked = [...main.querySelectorAll('[data-density]')]
      .filter((el) => !el.closest('#ds-tray-stage'))
      .filter((el) => !el.closest('[inert], [aria-hidden="true"]'))
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height; })
      .map((el) => `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]}=${el.getAttribute('data-density')}`);
    const escaped = [...main.querySelectorAll('.ds-preview dialog[open]:not(:modal)')]
      .filter((el) => { const b = el.getBoundingClientRect(), p = el.closest('.ds-preview').getBoundingClientRect(); return b.width && b.height && (b.bottom > p.bottom + 2 || b.right > p.right + 2 || b.left < p.left - 2); })
      .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]}`);
    const idCount = new Map();
    for (const el of document.querySelectorAll('[id]')) idCount.set(el.id, (idCount.get(el.id) || 0) + 1);
    const dupIds = [...idCount].filter(([, n]) => n > 1).slice(0, 3).map(([id, n]) => id + ' x' + n);
    const badCurrent = [...document.querySelectorAll('[aria-current]')].filter((el) => !['page', 'step', 'location', 'date', 'time', 'true', 'false'].includes(el.getAttribute('aria-current'))).slice(0, 3).map((el) => el.tagName.toLowerCase() + ' aria-current=' + JSON.stringify(el.getAttribute('aria-current')));
    const unnamedRegions = [...document.querySelectorAll('[role="region"]')].filter((el) => el.getClientRects().length && !el.closest('[inert], [aria-hidden="true"]') && !(el.getAttribute('aria-label') || '').trim() && !(el.getAttribute('aria-labelledby') || '').trim()).map((el) => el.tagName.toLowerCase() + '.' + (el.className || '').toString().split(' ')[0]);
    const landmarkRoles = new Set(['navigation', 'banner', 'main', 'contentinfo', 'complementary', 'region', 'search', 'form']);
    const landmarkRole = (el) => {
      const explicit = (el.getAttribute('role') || '').trim().split(/\s+/)[0];
      if (explicit) return explicit;
      const t = el.tagName.toLowerCase();
      if (t === 'nav') return 'navigation';
      if (t === 'main') return 'main';
      if (t === 'aside') return 'complementary';
      if (t === 'header' && !el.closest('article, aside, main, nav, section')) return 'banner';
      if (t === 'footer' && !el.closest('article, aside, main, nav, section')) return 'contentinfo';
      if ((t === 'section' || t === 'form') && ((el.getAttribute('aria-label') || '').trim() || (el.getAttribute('aria-labelledby') || '').trim())) return 'region';
      return '';
    };
    const lmNames = new Map();
    for (const el of document.querySelectorAll('nav, main, header, footer, aside, section, form, [role]')) {
      const role = landmarkRole(el);
      if (!role || !landmarkRoles.has(role)) continue;
      if (!el.getClientRects().length) continue; // hidden landmarks (hidden attribute, closed popover) are not in the accessibility tree
      if (el.closest('[inert], [aria-hidden="true"]')) continue; // inert/aria-hidden decorative previews are not in the accessibility tree
      let name = (el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
      if (!name && el.getAttribute('aria-labelledby')) name = el.getAttribute('aria-labelledby').split(/\s+/).map((rid) => ((document.getElementById(rid) || {}).textContent || '')).join(' ').replace(/\s+/g, ' ').trim();
      if (!name) name = (el.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
      const key = role + '|' + name.toLowerCase();
      lmNames.set(key, (lmNames.get(key) || 0) + 1);
    }
    const dupLandmarks = [...lmNames].filter(([, n]) => n > 1).slice(0, 3).map(([k, c]) => k + ' x' + c);
    const badRefs = [];
    const refCheck = (sel, attr) => {
      for (const el of main.querySelectorAll(sel)) {
        const v = el.getAttribute(attr);
        if (!v) continue;
        for (const ref of v.split(/\s+/)) if (ref && !document.getElementById(ref)) badRefs.push(sel + '[' + attr + '=' + ref + ']');
      }
    };
    refCheck('label[for]', 'for'); refCheck('[aria-labelledby]', 'aria-labelledby'); refCheck('[aria-describedby]', 'aria-describedby'); refCheck('[aria-controls]', 'aria-controls');
    const outsideRef = [];
    for (const box of main.querySelectorAll('.ds-preview, .ds-tray-stage')) {
      for (const el of box.querySelectorAll('[aria-labelledby], [aria-describedby], [aria-controls], label[for]')) {
        for (const attr of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) {
          const v = el.getAttribute(attr);
          if (!v) continue;
          for (const ref of v.split(/\s+/)) { const tg = ref && document.getElementById(ref); if (tg && !box.contains(tg)) outsideRef.push(attr + '=' + ref); }
        }
      }
    }
    return { over, small, density: h.getAttribute('data-density'), scale: cs.getPropertyValue('--atlas-density-scale').trim(), font: h.getAttribute('data-font'), leaked, escaped, dupIds, unnamedRegions: unnamedRegions.slice(0, 3), dupLandmarks, badRefs: [...new Set(badRefs)].slice(0, 3), outsideRef: [...new Set(outsideRef)].slice(0, 3), badCurrent };
  });
  if (fit.over > 1) notes.push({ kind: 'overflow', text: `the page scrolls ${fit.over}px sideways at ${width}px` });
  if (fit.small.length) notes.push({ kind: 'target', text: `under 24px at ${width}px: ${fit.small.join(', ')}` });
  if (fit.escaped.length) notes.push({ kind: 'escape', text: `an open dialog paints outside its example at ${width}px: ${fit.escaped.join(', ')}` });
  if (fit.dupIds.length) notes.push({ kind: 'dupid', text: `duplicate element id at ${width}px: ${fit.dupIds.join(', ')}` });
  if (fit.badRefs.length) notes.push({ kind: 'ref', text: `an id reference points at nothing at ${width}px: ${fit.badRefs.join(', ')}` });
  if (fit.outsideRef.length) notes.push({ kind: 'xref', text: `an id reference points outside its example at ${width}px: ${fit.outsideRef.join(', ')}` });
  if (fit.unnamedRegions.length) notes.push({ kind: 'region', text: `an unnamed region landmark at ${width}px: ${fit.unnamedRegions.join(', ')}` });
  if (fit.dupLandmarks.length) notes.push({ kind: 'landmark', text: `duplicate landmark name at ${width}px: ${fit.dupLandmarks.join(', ')}` });
  if (fit.badCurrent.length) notes.push({ kind: 'aria-current', text: `invalid aria-current value at ${width}px: ${fit.badCurrent.join(', ')}` });
  if (fit.density !== 'spacious' || fit.scale !== '1.25' || fit.font !== 'abeezee' || fit.leaked.length) notes.push({ kind: 'density', text: JSON.stringify({ density: fit.density, scale: fit.scale, font: fit.font, leaked: fit.leaked.slice(0, 4) }) });
  if (notes.length) {
    failures += 1;
    console.log(`FAIL ${route}${widths.length > 1 ? ` at ${width}px` : ''}`);
    for (const n of notes) console.log(`  ${n.kind}: ${n.text.split('\n')[0].slice(0, 200)}`);
  }
}

}
// Interaction check: removing a tooltip and its trigger while the show delay is pending must not throw
// (WebKit raises InvalidStateError from showPopover on a disconnected element).
await page.setViewportSize({ width: 1280, height: 900 });
notes.length = 0;
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(120);
await page.evaluate(() => {
  const host = document.createElement('div');
  host.id = 'smoke-tooltip';
  host.innerHTML = '<button type="button" id="smoke-tip-btn">Info</button><div class="atlas-tooltip" id="smoke-tip">Helpful text</div>';
  document.body.append(host);
  window.Atlas.init(host);
});
await page.hover('#smoke-tip-btn');
await page.waitForTimeout(80);
await page.evaluate(() => document.getElementById('smoke-tooltip')?.remove());
await page.waitForTimeout(450);
if (notes.length) {
  failures += 1;
  console.log('FAIL interaction: tooltip removed mid-delay');
  for (const n of notes) console.log(`  ${n.kind}: ${n.text.split('\n')[0].slice(0, 200)}`);
}

// API surface: window.Atlas exports exactly the documented JavaScript API.
notes.length = 0;
const api = await page.evaluate(() => ({
  exported: Object.keys(window.Atlas || {}).sort(),
  documented: ((window.ATLAS_DATA && window.ATLAS_DATA.guides && window.ATLAS_DATA.guides.api) || []).map((a) => a.name).sort(),
}));
if (JSON.stringify(api.exported) !== JSON.stringify(api.documented)) {
  failures += 1;
  console.log(`FAIL api-keys: exported ${api.exported.join(',')} | documented ${api.documented.join(',')}`);
}

// Telemetry: off by default. track() and flush() before enable() must queue and send nothing.
notes.length = 0;
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(120);
const telemetryOff = await page.evaluate(() => {
  const t = window.Atlas && window.Atlas.telemetry;
  if (!t) return { ok: false };
  const badEndpoints = [t.enable(''), t.enable('javascript:alert(1)'), t.enable('ftp://example.com/x')];
  return { ok: true, enabled: t.enabled(), pending: t.pending(), sent: t.sent(), tracked: t.track('component.render', { component: 'button' }), flushed: t.flush(), badEndpoints: badEndpoints.every((x) => x === false) };
});
await page.waitForTimeout(200);
if (!telemetryOff.ok || telemetryOff.enabled !== false || telemetryOff.pending !== 0 || telemetryOff.sent !== 0 || telemetryOff.tracked !== false || telemetryOff.flushed !== false || telemetryOff.badEndpoints !== true || telemetryHits.length !== 0) {
  failures += 1;
  console.log('FAIL telemetry-default: ' + JSON.stringify(telemetryOff) + ' server hits ' + telemetryHits.length);
}
// Opt-in: enable(same-origin endpoint) then track queues, flush sends one batch, disable stops.
const telemetryOn = await page.evaluate(async (endpoint) => {
  const t = window.Atlas.telemetry;
  const on = t.enable(endpoint, { intervalMs: 60000 });
  const rejected = t.track('not.a.real.event', { x: 1 });
  const tracked = t.track('component.render', { component: 'button', count: 2 });
  const pending = t.pending();
  const flushed = t.flush();
  await new Promise((r) => setTimeout(r, 200));
  const sent = t.sent();
  t.track('a11y.finding', { rule: 'color-contrast' });
  t.disable();
  const afterDisable = t.track('flow.ship', { flow: 'login' });
  const pendingAfter = t.pending();
  await new Promise((r) => setTimeout(r, 100));
  return { on, rejected, tracked, pending, flushed, sent, afterDisable, pendingAfter, enabled: t.enabled() };
}, `http://127.0.0.1:${server.address().port}/__telemetry`);
const hit = telemetryHits[telemetryHits.length - 1];
const hitEvents = hit && Array.isArray(hit.events) ? hit.events : [];
if (!telemetryOn.on || telemetryOn.rejected !== false || telemetryOn.tracked !== true || telemetryOn.pending !== 1 || telemetryOn.flushed !== true || telemetryOn.sent !== 1 || telemetryOn.afterDisable !== false || telemetryOn.pendingAfter !== 0 || telemetryOn.enabled !== false || telemetryHits.length !== 1 || hitEvents.length !== 1 || hitEvents[0].event !== 'component.render' || hitEvents[0].props.component !== 'button') {
  failures += 1;
  console.log('FAIL telemetry-optin: ' + JSON.stringify(telemetryOn) + ' hits ' + JSON.stringify(telemetryHits));
}

// Shell: the blended header keeps the primary links visible, marks the current page and runs an inline search.
await page.setViewportSize({ width: 1280, height: 900 });
notes.length = 0;
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(150);
const header = await page.evaluate(() => {
  const h = document.querySelector('header.ds-top');
  const cs = getComputedStyle(h);
  const links = [...h.querySelectorAll('.ds-nav-link')];
  const cur = h.querySelector('.ds-nav-link[aria-current="page"]');
  return {
    links: links.map((a) => a.textContent.trim()),
    cur: cur && cur.textContent.trim(),
    position: cs.position, bg: cs.backgroundColor, bgImg: cs.backgroundImage, bodyBg: getComputedStyle(document.body).backgroundColor, border: cs.borderBlockEndWidth, shadow: cs.boxShadow,
    visible: links.filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height >= 24; }).length,
    sidebar: !!document.querySelector('.ds-side, .ds-shell'),
  };
});
const wantLinks = ['Overview', 'Foundations', 'Components', 'Accessibility'];
if (JSON.stringify(header.links) !== JSON.stringify(wantLinks) || header.cur !== 'Overview' || !['static', 'relative'].includes(header.position) || (header.bg !== 'rgba(0, 0, 0, 0)' && header.bg !== header.bodyBg) || header.bgImg !== 'none' || header.border !== '0px' || header.shadow !== 'none' || header.visible !== 4 || header.sidebar) {
  failures += 1;
  console.log('FAIL header: ' + JSON.stringify(header));
}
await page.goto(`${base}#c/button`, { waitUntil: 'load' });
await page.waitForTimeout(120);
const curComp = await page.evaluate(() => { const c = document.querySelector('header .ds-nav-link[aria-current="page"]'); return c && c.textContent.trim(); });
if (curComp !== 'Components') { failures += 1; console.log('FAIL header-current: ' + curComp); }
// 2.59: no logo, larger ABeeZee wordmark, centred menu, icon search opening the field, theme auto and density spacious defaults, footer theme switcher, wider Live components tray with width rules and separator.
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(200);
const head259 = await page.evaluate(() => {
  const html = document.documentElement, h = document.querySelector('header.ds-top');
  const b = h.querySelector('.ds-brand b'), st = getComputedStyle(b);
  const nav = h.querySelector('#ds-nav').getBoundingClientRect();
  const sep = document.querySelector('.ds-tray-sep'), th = document.querySelector('.ds-tray-theme[aria-label="Preview theme"]');
  return {
    logo: !!h.querySelector('.ds-brand-mark'), versionChip: !!h.querySelector('.ds-brand small, #ds-version'), family: st.fontFamily, size: st.fontSize,
    navCentre: Math.round((nav.left + nav.right) / 2), mid: Math.round(window.innerWidth / 2),
    prefs: h.querySelectorAll('[data-pref="theme"], [data-pref="density"], [data-pref="font"]').length,
    searchHidden: document.getElementById('ds-search').hidden, expanded: document.getElementById('ds-search-toggle').getAttribute('aria-expanded'),
    theme: html.getAttribute('data-theme'), density: html.getAttribute('data-density'),
    foot: [...document.querySelectorAll('.ds-foot [data-site-theme]')].map((x) => x.dataset.siteTheme + ':' + x.getAttribute('aria-pressed')).join(','),
    picks: document.querySelectorAll('.ds-tray-pick').length,
    sepBeforeTheme: !!(sep && th && (sep.compareDocumentPosition(th) & Node.DOCUMENT_POSITION_FOLLOWING)),
    densities: document.querySelectorAll('[data-tray-density]').length,
    mcp: (() => { const hm = document.getElementById('ds-mcp'); if (!hm) return null; const ol = document.querySelector('.ds-mcp-steps'); const steps = ol && ol.classList.contains('ds-steps') ? ol.querySelectorAll(':scope > li').length : 0; const blocks = ol ? ol.querySelectorAll('.ds-codeblock').length : 0; const copies = ol ? ol.querySelectorAll('[data-copyblock]').length : 0; const sec = hm.parentElement ? hm.parentElement.textContent : ''; return { steps, blocks, copies, claude: /Claude Desktop/.test(sec) && /Claude Code/.test(sec) && /Cursor/.test(sec), stdio: /stdio/.test(sec), prompt: /Get me the Atlas button component with its classes and examples/.test(sec), paste: /Paste it into your app/.test(sec) }; })(),
    hero: (() => { const hero = document.querySelector('.ds-hero'); const copy = hero && hero.querySelector('.ds-hero-copy'); const stats = hero && hero.querySelector('.ds-stats'); if (!copy || !stats) return null; const c = copy.getBoundingClientRect(), st = stats.getBoundingClientRect(); return { right: st.left >= c.right - 1 && st.top < c.bottom, count: stats.children.length }; })(),
    store: localStorage.getItem('atlas:prefs') || '',
  };
});
if (head259.logo || head259.versionChip || !/ABeeZee/i.test(head259.family) || head259.size !== '18px' || Math.abs(head259.navCentre - head259.mid) > 3 || head259.prefs !== 0 || !head259.searchHidden || head259.expanded !== 'false' || head259.theme !== 'auto' || head259.density !== 'spacious' || head259.foot !== 'auto:true,light:false,dark:false' || head259.picks < 15 || !head259.sepBeforeTheme || head259.densities !== 3 || !head259.hero || !head259.hero.right || head259.hero.count !== 4 || /density|font/.test(head259.store)) {
  failures += 1;
  console.log('FAIL header-259: ' + JSON.stringify(head259));
}
// 3.29 (V6): the Build with AI agents (MCP) section lives on the Get started page, with its real tools list.
await page.goto('about:blank');
await page.goto(`${base}#get-started`, { waitUntil: 'load' });
await page.waitForTimeout(240);
const mcp329 = await page.evaluate(() => {
  const hm = document.getElementById('ds-mcp'); if (!hm) return null;
  const ol = document.querySelector('.ds-mcp-steps');
  const steps = ol && ol.classList.contains('ds-steps') ? ol.querySelectorAll(':scope > li').length : 0;
  const blocks = ol ? ol.querySelectorAll('.ds-codeblock').length : 0;
  const copies = ol ? ol.querySelectorAll('[data-copyblock]').length : 0;
  const sec = hm.parentElement ? hm.parentElement.textContent : '';
  const table = hm.parentElement.querySelector('table');
  const rows = table ? [...table.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td code').textContent.trim()) : [];
  return { steps, blocks, copies, rows, claude: /Claude Desktop/.test(sec) && /Claude Code/.test(sec) && /Cursor/.test(sec), stdio: /stdio/.test(sec), prompt: /Get me the Atlas button component with its classes and examples/.test(sec), paste: /Paste it into your app/.test(sec) };
});
const wantMcp = ['atlas_info', 'atlas_search', 'atlas_list_components', 'atlas_get_component', 'atlas_list_tokens', 'atlas_get_token', 'atlas_get_foundation', 'atlas_get_rules', 'atlas_scaffold_page', 'atlas_validate_html'];
if (!mcp329 || mcp329.steps !== 3 || mcp329.blocks !== 4 || mcp329.copies !== 4 || mcp329.rows.join(',') !== wantMcp.join(',') || !mcp329.claude || !mcp329.stdio || !mcp329.prompt || !mcp329.paste) { failures += 1; console.log('FAIL mcp-page-329: ' + JSON.stringify(mcp329)); }
await page.click('#ds-search-toggle');
await page.waitForTimeout(80);
const opened = await page.evaluate(() => ({ open: !document.getElementById('ds-search').hidden, focus: document.activeElement && document.activeElement.id, expanded: document.getElementById('ds-search-toggle').getAttribute('aria-expanded'), toggleHidden: document.getElementById('ds-search-toggle').hidden, inNav: !!document.querySelector('#ds-nav #ds-search') }));
if (!opened.open || opened.focus !== 'ds-filter' || opened.expanded !== 'true' || !opened.toggleHidden || !opened.inNav) { failures += 1; console.log('FAIL search-toggle-open: ' + JSON.stringify(opened)); }
await page.keyboard.press('Escape');
await page.waitForTimeout(60);
const closed = await page.evaluate(() => ({ hidden: document.getElementById('ds-search').hidden, expanded: document.getElementById('ds-search-toggle').getAttribute('aria-expanded'), toggleBack: !document.getElementById('ds-search-toggle').hidden, focus: document.activeElement && document.activeElement.id, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
if (!closed.hidden || closed.expanded !== 'false' || !closed.toggleBack || closed.focus !== 'ds-search-toggle' || closed.overflow > 0) { failures += 1; console.log('FAIL search-toggle-close: ' + JSON.stringify(closed)); }
// 2.65: all 116 components are in the tray, grouped into Forms, Display, Overlays, Navigation and Feedback.
// The MCP section checks above run on the Get started page; the tray lives on Overview.
await page.goto('about:blank');
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(200);
notes.length = 0;
const trayGroups = await page.evaluate(() => [...document.querySelectorAll('[data-tray-group]')].map((b) => ({ id: b.dataset.trayGroup, label: b.textContent.trim(), pressed: b.getAttribute('aria-pressed') })));
if (trayGroups.map((x) => x.id).join(',') !== 'forms,display,overlays,navigation,feedback' || trayGroups.map((x) => x.label).join(',') !== 'Forms,Display,Overlays,Navigation,Feedback' || trayGroups[0].pressed !== 'true') {
  failures += 1; console.log('FAIL tray-groups: ' + JSON.stringify(trayGroups));
}
const traySeen = [];
const traySizes = {};
for (const grp of trayGroups) {
  await page.click(`[data-tray-group="${grp.id}"]`);
  await page.waitForTimeout(80);
  const picks = await page.evaluate(() => ({ group: document.querySelector('.ds-tray-picks').dataset.group, ids: [...document.querySelectorAll('.ds-tray-pick')].map((b) => b.dataset.tray), pressed: (document.querySelector('.ds-tray-group[aria-pressed="true"]') || {}).dataset }));
  if (picks.group !== grp.id || !picks.pressed || picks.pressed.trayGroup !== grp.id || !picks.ids.length) { failures += 1; console.log('FAIL tray-group-switch: ' + grp.id + ' ' + JSON.stringify(picks)); }
  for (const tid of picks.ids) {
    await page.click(`[data-tray="${tid}"]`);
    await page.waitForTimeout(50);
    const state = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); const rects = [...st.children].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0); const w = rects.length ? Math.round(Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left))) : 0; const h = rects.length ? Math.round(Math.max(...rects.map((r) => r.bottom)) - Math.min(...rects.map((r) => r.top))) : 0; return { mounted: st.children.length, w, h, size: st.dataset.traySize, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, link: document.getElementById('ds-tray-link').getAttribute('href') }; });
    if (!state.mounted || state.w < 1 || state.h < 1 || state.overflow > 0 || state.link !== '#c/' + tid) { failures += 1; console.log('FAIL tray-mount: ' + tid + ' ' + JSON.stringify(state)); }
    traySizes[tid] = state.size;
    traySeen.push(tid);
  }
}
const trayComps = D.specs.filter((s) => s.type === 'component').map((s) => s.name);
const trayMissing = trayComps.filter((n) => !traySeen.includes(n));
const trayExtra = traySeen.filter((n) => !trayComps.includes(n));
if (traySeen.length !== trayComps.length || trayMissing.length || trayExtra.length) { failures += 1; console.log(`FAIL tray-all: ${traySeen.length} of ${trayComps.length}; missing ${trayMissing.join(',')}; extra ${trayExtra.join(',')}`); }
if (traySizes['text-field'] !== 'field' || traySizes.select !== 'field' || traySizes.button !== 'half' || traySizes.switch !== 'switch' || traySizes.card !== 'wide' || traySizes.badge !== 'wide') { failures += 1; console.log('FAIL tray-sizes: ' + JSON.stringify({ tf: traySizes['text-field'], sel: traySizes.select, btn: traySizes.button, sw: traySizes.switch, card: traySizes.card, badge: traySizes.badge })); }
if (notes.length) { failures += 1; console.log('FAIL tray-console: ' + notes.slice(0, 3).map((n) => n.kind + ': ' + n.text.split('\n')[0].slice(0, 160)).join(' | ')); }
await page.click('[data-tray-group="display"]');
await page.waitForTimeout(80);
await page.click('[data-tray="card"]');
await page.waitForTimeout(120);
const wideCard = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); const r = st.firstElementChild.getBoundingClientRect(); return { size: st.dataset.traySize, w: Math.round(r.width), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
if (wideCard.size !== 'wide' || Math.abs(wideCard.w - 768) > 2 || wideCard.overflow > 0) { failures += 1; console.log('FAIL tray-wide: ' + JSON.stringify(wideCard)); }
await page.click('[data-tray-group="forms"]');
await page.waitForTimeout(80);
await page.click('[data-tray="text-field"]');
await page.waitForTimeout(120);
const tw = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); return { size: st.dataset.traySize, w: Math.round(st.firstElementChild.getBoundingClientRect().width), density: st.dataset.density }; });
if (tw.size !== 'field' || Math.abs(tw.w - 256) > 2 || tw.density !== 'spacious') { failures += 1; console.log('FAIL tray-text-field: ' + JSON.stringify(tw)); }
await page.click('[data-tray="select"]');
await page.waitForTimeout(120);
const selw = await page.evaluate(() => Math.round(document.getElementById('ds-tray-stage').firstElementChild.getBoundingClientRect().width));
if (Math.abs(selw - 256) > 2) { failures += 1; console.log('FAIL tray-select-width: ' + selw); }
await page.click('[data-tray="button"]');
await page.waitForTimeout(120);
const bw = await page.evaluate(() => Math.round(document.getElementById('ds-tray-stage').firstElementChild.getBoundingClientRect().width));
if (Math.abs(bw - 128) > 2) { failures += 1; console.log('FAIL tray-button-width: ' + bw); }
await page.click('[data-tray="switch"]');
await page.waitForTimeout(120);
const sw = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); const i = st.querySelector('.atlas-switch__input'); return { size: st.dataset.traySize, w: i ? Math.round(i.getBoundingClientRect().width) : 0 }; });
if (sw.size !== 'switch' || Math.abs(sw.w - 64) > 2) { failures += 1; console.log('FAIL tray-switch: ' + JSON.stringify(sw)); }
await page.click('[data-tray-density="compact"]');
await page.waitForTimeout(120);
const dens = await page.evaluate(() => { const stage = document.getElementById('ds-tray-stage'), h = document.documentElement; return { density: stage.getAttribute('data-density'), pressed: document.querySelector('[data-tray-density="compact"]').getAttribute('aria-pressed'), html: h.getAttribute('data-density'), htmlScale: getComputedStyle(h).getPropertyValue('--atlas-density-scale').trim(), stageScale: getComputedStyle(stage).getPropertyValue('--atlas-density-scale').trim() }; });
if (dens.density !== 'compact' || dens.pressed !== 'true' || dens.html !== 'spacious' || dens.htmlScale !== '1.25' || dens.stageScale !== '0.75') { failures += 1; console.log('FAIL tray-density: ' + JSON.stringify(dens)); }
await page.click('[data-tray-density="spacious"]');
await page.waitForTimeout(120);
await page.click('[data-tray="button"]');
await page.waitForTimeout(120);

// 2.61: a fresh browser (no stored preferences) also renders spacious density and ABeeZee everywhere.
await page.evaluate(() => localStorage.removeItem('atlas:prefs'));
await page.reload({ waitUntil: 'load' });
await page.waitForTimeout(150);
const fresh261 = await page.evaluate(() => { const h = document.documentElement, cs = getComputedStyle(h), st = document.getElementById('ds-tray-stage'); return { density: h.getAttribute('data-density'), scale: cs.getPropertyValue('--atlas-density-scale').trim(), font: h.getAttribute('data-font'), tray: st && st.getAttribute('data-density'), stored: localStorage.getItem('atlas:prefs') }; });
if (fresh261.density !== 'spacious' || fresh261.scale !== '1.25' || fresh261.font !== 'abeezee' || fresh261.tray !== 'spacious' || fresh261.stored) { failures += 1; console.log('FAIL density-261-fresh: ' + JSON.stringify(fresh261)); }
// 2.66: text-field and textarea keep a visible label above the control in the tray and in their
// canonical examples, like select. Combobox country examples carry all 195 countries from
// _core/data/countries.json and filter and pick by keyboard.
{
  const countries = JSON.parse(fs.readFileSync(path.join(root, '_core/data/countries.json'), 'utf8')).countries;
  const trayField = async (id) => {
    await page.click(`[data-tray="${id}"]`);
    await page.waitForTimeout(100);
    return page.evaluate(() => {
      const st = document.getElementById('ds-tray-stage');
      const lab = st.querySelector('.atlas-field__label');
      const ctl = st.querySelector('input:not([type="hidden"]), select, textarea');
      if (!lab || !ctl) return { label: lab ? lab.textContent.trim() : null, ctl: !!ctl };
      const l = lab.getBoundingClientRect(), c = (ctl.closest('.atlas-combobox__control') || ctl).getBoundingClientRect();
      const host = ctl.closest('atlas-combobox');
      return { label: lab.textContent.trim(), above: l.bottom <= c.top + 0.5, aligned: Math.abs(l.left - c.left) <= 1.5, gap: c.top - l.bottom, font: getComputedStyle(lab).fontSize, options: host ? host.options.length : undefined };
    });
  };
  const trayLabels = { select: await trayField('select'), 'text-field': await trayField('text-field'), textarea: await trayField('textarea'), combobox: await trayField('combobox') };
  for (const id of ['select', 'text-field', 'textarea', 'combobox']) {
    const t = trayLabels[id];
    if (!t || !t.label || !t.above || !t.aligned || Math.abs(t.gap - trayLabels.select.gap) > 2 || t.font !== trayLabels.select.font) {
      failures += 1;
      console.log(`FAIL tray-label-${id}: ${JSON.stringify(t)} (select ${JSON.stringify(trayLabels.select)})`);
    }
  }
  if (trayLabels.combobox.options !== countries.length) { failures += 1; console.log(`FAIL tray-combobox-count: ${trayLabels.combobox.options} of ${countries.length}`); }
  for (const id of ['text-field', 'textarea']) {
    await page.goto(`${base}#c/${id}`, { waitUntil: 'load' });
    await page.waitForTimeout(150);
    const labels = await page.evaluate(() => {
      const previews = [...document.querySelectorAll('.ds-preview')];
      const one = (pv) => {
        const lab = pv.querySelector('.atlas-field__label');
        const ctl = pv.querySelector('input:not([type="hidden"]), textarea');
        if (!lab || !ctl) return null;
        const l = lab.getBoundingClientRect(), c = (ctl.closest('.atlas-affix') || ctl).getBoundingClientRect();
        return { label: lab.textContent.trim(), above: l.bottom <= c.top + 0.5, aligned: Math.abs(l.left - c.left) <= 1.5 };
      };
      const bad = [];
      previews.forEach((pv, i) => {
        if (pv.closest('[data-label-position="start"], [data-label-position="floating"]') || pv.querySelector('[data-label-position="start"], [data-label-position="floating"]')) return;
        const r = one(pv);
        if (r && (!r.above || !r.aligned)) bad.push({ i, ...r });
      });
      return { canonical: previews[0] ? one(previews[0]) : null, bad, count: previews.length };
    });
    if (!labels.canonical || !labels.canonical.label || !labels.canonical.above || !labels.canonical.aligned || labels.bad.length) {
      failures += 1;
      console.log(`FAIL example-labels-${id}: ${JSON.stringify(labels)}`);
    }
  }
  await page.goto(`${base}#c/combobox`, { waitUntil: 'load' });
  await page.waitForTimeout(180);
  const comboList = await page.evaluate((want) => {
    const input = document.getElementById('c1');
    const host = input && input.closest('atlas-combobox');
    if (!host) return { missing: true };
    const opts = host.options;
    return { count: opts.length, codes: opts.every((o, i) => o.value === want[i][0] && o.label === want[i][1]) };
  }, countries.map((c) => [c.code, c.name]));
  if (comboList.missing || comboList.count !== 195 || !comboList.codes) { failures += 1; console.log('FAIL combobox-countries: ' + JSON.stringify(comboList)); }
  const comboState = () => page.evaluate(() => {
    const input = document.getElementById('c1');
    const host = input.closest('atlas-combobox');
    const lb = host.querySelector('.atlas-combobox__listbox');
    const r = lb.getBoundingClientRect();
    return { expanded: input.getAttribute('aria-expanded'), value: input.value, hidden: [...host.querySelectorAll('input[type="hidden"]')].map((h) => h.value), shown: [...lb.querySelectorAll('[role="option"]')].map((o) => o.textContent.trim()), height: Math.round(r.height), scrollable: lb.scrollHeight > lb.clientHeight };
  });
  await page.fill('#c1', 'spa');
  await page.waitForTimeout(80);
  const f1 = await comboState();
  if (f1.expanded !== 'true' || f1.shown.length !== 1 || f1.shown[0] !== 'Spain') { failures += 1; console.log('FAIL combobox-filter-spa: ' + JSON.stringify(f1)); }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(80);
  const p1 = await comboState();
  if (p1.value !== 'Spain' || p1.hidden[0] !== 'ES' || p1.expanded !== 'false') { failures += 1; console.log('FAIL combobox-keyboard-pick: ' + JSON.stringify(p1)); }
  await page.fill('#c1', 'united');
  await page.waitForTimeout(80);
  const f2 = await comboState();
  if (f2.expanded !== 'true' || f2.shown.join('|') !== 'United Arab Emirates|United Kingdom|United States') { failures += 1; console.log('FAIL combobox-filter-united: ' + JSON.stringify(f2)); }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(80);
  const p2 = await comboState();
  if (p2.value !== 'United Kingdom' || p2.hidden[0] !== 'GB' || p2.expanded !== 'false') { failures += 1; console.log('FAIL combobox-keyboard-united: ' + JSON.stringify(p2)); }
  await page.fill('#c1', '');
  await page.waitForTimeout(80);
  const all = await comboState();
  if (all.expanded !== 'true' || all.shown.length !== 195 || !(all.height > 80 && all.height <= 600) || !all.scrollable) { failures += 1; console.log('FAIL combobox-full-open: ' + JSON.stringify({ expanded: all.expanded, n: all.shown.length, height: all.height, scrollable: all.scrollable })); }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(60);
}

// 2.67: owner review fixes: rating stars render; switch off reads active; checkbox and radio follow
// density and the checkbox outline matches the text field; number, password and date-picker hover
// fills stay inside the outline; slider and range-slider share one thumb size; time picker and
// datetime open the Atlas time list; the datetime dialog uses the calendar day tokens; the
// Overview header hides the wordmark; button group shows real scenarios.
{
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const brand267 = await page.evaluate(() => {
    const b = document.querySelector('header .ds-brand'), cs = getComputedStyle(b);
    const nav = document.querySelector('#ds-nav').getBoundingClientRect();
    const t = document.getElementById('ds-search-toggle').getBoundingClientRect();
    return { hidden: cs.visibility === 'hidden' || cs.display === 'none', navCentre: Math.round((nav.left + nav.right) / 2), mid: Math.round(window.innerWidth / 2), search: t.width >= 24 && t.height >= 24, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (brand267.hidden || Math.abs(brand267.navCentre - brand267.mid) > 3 || !brand267.search || brand267.overflow > 0) { failures += 1; console.log('FAIL brand-overview-267: ' + JSON.stringify(brand267)); }
  await page.goto(`${base}#c/button`, { waitUntil: 'load' });
  await page.waitForTimeout(180);
  const brandComp = await page.evaluate(() => getComputedStyle(document.querySelector('header .ds-brand')).visibility);
  if (brandComp !== 'visible') { failures += 1; console.log('FAIL brand-component-267: ' + brandComp); }
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(220);
  await page.click('[data-tray="rating"]');
  await page.waitForTimeout(250);
  const rate267 = await page.evaluate(() => {
    const g = document.querySelector('#ds-tray-stage .atlas-rating__glyph');
    if (!g) return { missing: true };
    const m1 = getComputedStyle(g, '::before').webkitMaskImage || getComputedStyle(g, '::before').maskImage || '';
    const solid = document.querySelector('#ds-tray-stage .atlas-rating__solid');
    const m2 = solid ? (getComputedStyle(solid).webkitMaskImage || getComputedStyle(solid).maskImage || '') : '';
    const ok = (m) => /svg\+xml/.test(m) && /2000\/svg/.test(m) && !/personal-link/.test(m);
    return { glyph: g.getBoundingClientRect().width, empty: ok(m1), solid: ok(m2), count: document.querySelectorAll('#ds-tray-stage .atlas-rating__item').length };
  });
  if (rate267.missing || rate267.count !== 5 || rate267.glyph < 16 || !rate267.empty || !rate267.solid) { failures += 1; console.log('FAIL rating-stars-267: ' + JSON.stringify(rate267)); }
  await page.click('[data-tray="switch"]');
  await page.waitForTimeout(220);
  const sw267 = await page.evaluate(() => {
    const i = document.querySelector('#ds-tray-stage .atlas-switch__input');
    const cs = getComputedStyle(i), th = getComputedStyle(i, '::before');
    const rgb = (s) => (s.match(/\d+/g) || []).slice(0, 3).map(Number);
    const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
    const cr = (a, b) => { const l1 = lum(rgb(a)), l2 = lum(rgb(b)); return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; };
    return { bg: cs.backgroundColor, border: cs.borderTopColor, thumb: th.backgroundColor, contrast: cr(th.backgroundColor, cs.backgroundColor), trackVsSurface: cr(cs.backgroundColor, getComputedStyle(document.getElementById('ds-tray-stage')).backgroundColor) };
  });
  if (sw267.bg === 'rgba(0, 0, 0, 0)' || sw267.contrast < 4.5 || sw267.trackVsSurface < 3) { failures += 1; console.log('FAIL switch-off-267: ' + JSON.stringify(sw267)); }
  await page.goto(`${base}#c/switch`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const swDis = await page.evaluate(() => {
    const off = [...document.querySelectorAll('.atlas-switch__input:not(:checked)')].find((i) => !i.disabled && !i.hasAttribute('aria-invalid'));
    const dis = document.querySelector('.atlas-switch__input:disabled');
    if (!off || !dis) return { missing: true };
    return { offBg: getComputedStyle(off).backgroundColor, disBg: getComputedStyle(dis).backgroundColor, offThumb: getComputedStyle(off, '::before').backgroundColor, disThumb: getComputedStyle(dis, '::before').backgroundColor };
  });
  if (swDis.missing || swDis.offBg === swDis.disBg || swDis.offThumb === swDis.disThumb) { failures += 1; console.log('FAIL switch-disabled-distinct-267: ' + JSON.stringify(swDis)); }
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  await page.click('[data-tray="checkbox"]');
  await page.waitForTimeout(200);
  const cbSizes = {};
  for (const d of ['spacious', 'comfortable', 'compact']) {
    await page.click('[data-tray-density="' + d + '"]');
    await page.waitForTimeout(140);
    cbSizes[d] = await page.evaluate(() => { const i = document.querySelector('#ds-tray-stage .atlas-checkbox__input'); return { w: Math.round(i.getBoundingClientRect().width), border: getComputedStyle(i).borderTopWidth }; });
  }
  await page.click('[data-tray-density="spacious"]');
  await page.waitForTimeout(140);
  if (!(cbSizes.spacious.w > cbSizes.comfortable.w && cbSizes.comfortable.w > cbSizes.compact.w) || cbSizes.spacious.border !== '1px' || cbSizes.compact.border !== '1px') { failures += 1; console.log('FAIL checkbox-density-267: ' + JSON.stringify(cbSizes)); }
  await page.click('[data-tray="radio-group"]');
  await page.waitForTimeout(200);
  const rd267 = await page.evaluate(() => Math.round(document.querySelector('#ds-tray-stage .atlas-radio-group__input').getBoundingClientRect().width));
  if (!(rd267 >= cbSizes.spacious.w)) { failures += 1; console.log('FAIL radio-spacious-267: ' + rd267 + ' vs checkbox ' + cbSizes.spacious.w); }
  await page.click('[data-tray="number-field"]');
  await page.waitForTimeout(200);
  const nf267 = await page.evaluate(() => { const w = document.querySelector('#ds-tray-stage .atlas-number-field'); const st = w.querySelector('.atlas-number-field__step'); return { overflow: getComputedStyle(w).overflow, clip: getComputedStyle(st).backgroundClip }; });
  if (nf267.overflow !== 'hidden' || nf267.clip !== 'padding-box') { failures += 1; console.log('FAIL number-clip-267: ' + JSON.stringify(nf267)); }
  await page.click('[data-tray="password-field"]');
  await page.waitForTimeout(200);
  const pw267 = await page.evaluate(() => { const w = document.querySelector('#ds-tray-stage .atlas-password-field'); const inp = w.querySelector('.atlas-password-field__input').getBoundingClientRect(); const t = w.querySelector('.atlas-password-field__toggle').getBoundingClientRect(); return { top: Math.round((t.top - inp.top) * 10) / 10, bottom: Math.round((inp.bottom - t.bottom) * 10) / 10, border: parseFloat(getComputedStyle(w.querySelector('.atlas-password-field__input')).borderTopWidth) }; });
  if (Math.abs(pw267.top - pw267.border) > 0.6 || Math.abs(pw267.bottom - pw267.border) > 0.6) { failures += 1; console.log('FAIL password-clip-267: ' + JSON.stringify(pw267)); }
  const thumbPair = async (density) => {
    if (density) { await page.click('[data-tray-density="' + density + '"]'); await page.waitForTimeout(140); }
    await page.click('[data-tray="slider"]');
    await page.waitForTimeout(180);
    const s = await page.evaluate(() => {
      const el = document.querySelector('#ds-tray-stage .atlas-slider');
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;visibility:hidden;inline-size:var(--_thumb);block-size:var(--_thumb)';
      el.appendChild(probe); const w = Math.round(probe.getBoundingClientRect().width); probe.remove(); return w;
    });
    await page.click('[data-tray="range-slider"]');
    await page.waitForTimeout(180);
    const r = await page.evaluate(() => Math.round(document.querySelector('#ds-tray-stage .atlas-range-slider__thumb').getBoundingClientRect().width));
    return { slider: s, range: r };
  };
  const tpSpacious = await thumbPair(null);
  const tpCompact = await thumbPair('compact');
  await page.click('[data-tray-density="spacious"]');
  await page.waitForTimeout(140);
  if (tpSpacious.slider !== tpSpacious.range || tpCompact.slider !== tpCompact.range || !(tpSpacious.slider > tpCompact.slider)) { failures += 1; console.log('FAIL slider-thumbs-267: ' + JSON.stringify({ tpSpacious, tpCompact })); }
  await page.click('[data-tray="time-picker"]');
  await page.waitForTimeout(300);
  const tp267 = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); const t = st.querySelector('.atlas-time-picker'); const i = st.querySelector('input'); return { variant: t && t.getAttribute('data-variant'), ready: !!(t && t.hasAttribute('data-atlas-ready')), role: i && i.getAttribute('role'), type: i && i.type }; });
  if (tp267.variant !== 'listbox' || !tp267.ready || tp267.role !== 'combobox' || tp267.type !== 'text') { failures += 1; console.log('FAIL time-listbox-267: ' + JSON.stringify(tp267)); }
  await page.click('#ds-tray-stage .atlas-time-picker__toggle');
  await page.waitForTimeout(220);
  const tpList = await page.evaluate(() => {
    const l = document.querySelector('#ds-tray-stage .atlas-time-picker__list');
    const sel = l.querySelector('[aria-selected="true"]');
    const probe = document.createElement('div'); document.body.appendChild(probe);
    probe.style.background = 'var(--atlas-color-action-primary-bg)'; const want = getComputedStyle(probe).backgroundColor; probe.remove();
    return { hidden: l.hidden, options: l.querySelectorAll('[role="option"]').length, selBg: sel ? getComputedStyle(sel).backgroundColor : null, want };
  });
  if (tpList.hidden || tpList.options < 24 || tpList.selBg !== tpList.want) { failures += 1; console.log('FAIL time-list-style-267: ' + JSON.stringify(tpList)); }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  await page.click('[data-tray="datetime"]');
  await page.waitForTimeout(320);
  const dt267 = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); const ti = st.querySelector('.atlas-time-picker input'); return { date: st.querySelectorAll('atlas-date-picker').length, timeList: st.querySelectorAll('.atlas-time-picker[data-variant="listbox"][data-atlas-ready]').length, timeRole: ti ? ti.getAttribute('role') : null }; });
  if (dt267.date !== 1 || dt267.timeList !== 1 || dt267.timeRole !== 'combobox') { failures += 1; console.log('FAIL datetime-pickers-267: ' + JSON.stringify(dt267)); }
  await page.click('#ds-tray-stage .atlas-time-picker__toggle');
  await page.waitForTimeout(220);
  const dtTime = await page.evaluate(() => { const l = document.querySelector('#ds-tray-stage .atlas-time-picker__list'); return { hidden: l.hidden, options: l.querySelectorAll('[role="option"]').length }; });
  if (dtTime.hidden || dtTime.options < 24) { failures += 1; console.log('FAIL datetime-time-list-267: ' + JSON.stringify(dtTime)); }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  await page.click('#ds-tray-stage .atlas-date-picker__toggle');
  await page.waitForTimeout(250);
  const hoverDay = page.locator('#ds-tray-stage .atlas-date-picker__popup:not([hidden]) .atlas-date-picker__day').nth(9);
  await hoverDay.hover();
  await page.waitForTimeout(120);
  const dtHover = await page.evaluate(() => {
    const pop = document.querySelector('#ds-tray-stage .atlas-date-picker__popup:not([hidden])');
    const d = pop && pop.querySelector('.atlas-date-picker__day:hover');
    const probe = document.createElement('div'); document.body.appendChild(probe);
    probe.style.background = 'var(--atlas-color-bg-active)'; const want = getComputedStyle(probe).backgroundColor; probe.remove();
    return { popupBg: pop && getComputedStyle(pop).backgroundColor, hoverBg: d && getComputedStyle(d).backgroundColor, want };
  });
  if (!dtHover.hoverBg || dtHover.hoverBg !== dtHover.want || dtHover.hoverBg === dtHover.popupBg) { failures += 1; console.log('FAIL datetime-dialog-hover-267: ' + JSON.stringify(dtHover)); }
  await hoverDay.click();
  await page.waitForTimeout(200);
  await page.click('#ds-tray-stage .atlas-date-picker__toggle');
  await page.waitForTimeout(250);
  const dtSel = await page.evaluate(() => {
    const pop = document.querySelector('#ds-tray-stage .atlas-date-picker__popup:not([hidden])');
    const sel = pop && pop.querySelector('td[aria-selected="true"] .atlas-date-picker__day');
    const probe = document.createElement('div'); document.body.appendChild(probe);
    probe.style.background = 'var(--atlas-color-action-primary-bg)'; const want = getComputedStyle(probe).backgroundColor; probe.remove();
    return { selBg: sel ? getComputedStyle(sel).backgroundColor : null, want };
  });
  if (!dtSel.selBg || dtSel.selBg !== dtSel.want) { failures += 1; console.log('FAIL datetime-dialog-selected-267: ' + JSON.stringify(dtSel)); }
  await page.keyboard.press('Escape');
  await page.goto(`${base}#c/button-group`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const bg267 = await page.evaluate(() => {
    const pvs = [...document.querySelectorAll('.ds-preview')];
    const has = (fn) => pvs.some((fn));
    return {
      count: pvs.length,
      joined: has((pv) => !!pv.querySelector('[data-attached] .atlas-button[data-variant="primary"]') && !!pv.querySelector('[data-attached] .atlas-button[data-variant="secondary"]')),
      split: has((pv) => !!pv.querySelector('[data-attached] .atlas-button[data-variant="primary"]') && !!pv.querySelector('[data-attached] .atlas-icon-button')),
      toolbar: has((pv) => pv.querySelectorAll('[data-attached] .atlas-icon-button').length >= 2),
      segmented: has((pv) => !!pv.querySelector('[data-attached] .atlas-toggle-button[aria-pressed="true"] .atlas-toggle-button__icon')),
      vertical: has((pv) => !!pv.querySelector('[data-attached][data-orientation="vertical"]')),
    };
  });
  if (bg267.count < 9 || !bg267.joined || !bg267.split || !bg267.toolbar || !bg267.segmented || !bg267.vertical) { failures += 1; console.log('FAIL button-group-scenarios-267: ' + JSON.stringify(bg267)); }
}
// 2.68: second review batch: icon-button outline, calendar and tray widths at Spacious, date-range
// Apply, listbox/transfer-list tick like Select, segmented indicator flush, inline-edit pencil at rest,
// captcha and pin-input density, affix country-code as a Text field example.
{
  await page.goto(`${base}#c/icon-button`, { waitUntil: 'load' });
  await page.waitForTimeout(180);
  const ib268 = await page.evaluate(() => {
    const btn = document.querySelector('.ds-preview .atlas-icon-button');
    const ghost = [...document.querySelectorAll('.ds-preview .atlas-icon-button')].find((b) => b.getAttribute('data-variant') === 'ghost');
    if (!btn) return { missing: true };
    const cs = getComputedStyle(btn);
    const rgb = (s) => (s.match(/\d+/g) || []).slice(0, 3).map(Number);
    const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
    const cr = (a, b) => { const l1 = lum(rgb(a)), l2 = lum(rgb(b)); return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; };
    const host = document.querySelector('.ds-preview');
    const hb = host ? getComputedStyle(host).backgroundColor : '';
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    const base = hb && !/rgba\(0, 0, 0, 0\)/.test(hb) ? hb : (bodyBg && !/rgba\(0, 0, 0, 0\)/.test(bodyBg) ? bodyBg : 'rgb(255, 255, 255)');
    return { width: cs.borderTopWidth, color: cs.borderTopColor, contrast: cr(cs.borderTopColor, base), ghostBorder: ghost ? getComputedStyle(ghost).borderTopColor : null };
  });
  if (ib268.missing || ib268.width !== '1px' || /rgba\(0, 0, 0, 0\)/.test(ib268.color) || ib268.contrast < 3 || (ib268.ghostBorder && !/rgba\(0, 0, 0, 0\)/.test(ib268.ghostBorder))) { failures += 1; console.log('FAIL icon-button-border-268: ' + JSON.stringify(ib268)); }
  await page.goto(`${base}#c/calendar`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const cal268 = await page.evaluate(() => { const c = document.querySelector('.ds-preview .atlas-calendar'); const day = c && c.querySelector('.atlas-calendar__day'); return { w: c ? Math.round(c.getBoundingClientRect().width) : 0, day: day ? Math.round(day.getBoundingClientRect().width) : 0 }; });
  if (cal268.w < 380 || cal268.day < 44) { failures += 1; console.log('FAIL calendar-spacious-268: ' + JSON.stringify(cal268)); }
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const trayW = async (id, sel) => { await page.click(`[data-tray="${id}"]`); await page.waitForTimeout(260); return page.evaluate((sel) => { const st = document.getElementById('ds-tray-stage'); const el = st.querySelector(sel); return { size: st.dataset.traySize, w: el ? Math.round(el.getBoundingClientRect().width) : 0 }; }, sel); };
  const trayCal = await trayW('calendar', '.atlas-calendar');
  const trayPin = await trayW('pin-input', '.atlas-pin-input');
  const trayCap = await trayW('captcha', '.atlas-captcha');
  const trayCp = await trayW('color-picker', '.atlas-color-picker');
  if (trayCal.size !== 'auto' || trayCal.w < 380 || trayPin.size !== 'auto' || trayPin.w < 400 || trayCap.size !== 'auto' || trayCap.w < 300 || trayCp.size !== 'auto' || trayCp.w < 380) { failures += 1; console.log('FAIL tray-natural-268: ' + JSON.stringify({ trayCal, trayPin, trayCap, trayCp })); }
  await page.goto(`${base}#c/date-range`, { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const drState = () => page.evaluate(() => {
    const rg = [...document.querySelectorAll('.atlas-date-range')].find((x) => x.hasAttribute('data-atlas-presets'));
    if (!rg) return { missing: true };
    const ap = rg.querySelector('.atlas-date-range__apply');
    const hs = [...rg.querySelectorAll('input[type="hidden"]')];
    return { hasApply: !!ap, disabled: ap ? ap.disabled : null, hs: hs.map((h) => h.value), val: rg.getAttribute('data-atlas-value') || '', picking: rg.hasAttribute('data-atlas-picking') };
  });
  const dr0 = await drState();
  if (dr0.missing || !dr0.hasApply || dr0.disabled !== true) { failures += 1; console.log('FAIL date-range-apply-init-268: ' + JSON.stringify(dr0)); }
  const drClick = async (idx) => {
    await page.evaluate((idx) => {
      const rg = [...document.querySelectorAll('.atlas-date-range')].find((x) => x.hasAttribute('data-atlas-presets'));
      const days = rg.querySelector('.atlas-calendar__month').querySelectorAll('.atlas-calendar__day:not([aria-disabled="true"])');
      days[idx].click();
    }, idx);
    await page.waitForTimeout(90);
  };
  await drClick(2);
  const dr1 = await drState();
  await drClick(5);
  const dr2 = await drState();
  if (dr1.disabled !== true || dr2.disabled !== false || dr2.hs[0] !== '' || dr2.hs[1] !== '') { failures += 1; console.log('FAIL date-range-draft-268: ' + JSON.stringify({ dr1, dr2 })); }
  await page.evaluate(() => { const rg = [...document.querySelectorAll('.atlas-date-range')].find((x) => x.hasAttribute('data-atlas-presets')); rg.querySelector('.atlas-date-range__apply').click(); });
  await page.waitForTimeout(120);
  const dr3 = await drState();
  if (!dr3.hs[0] || !dr3.hs[1] || !dr3.val) { failures += 1; console.log('FAIL date-range-apply-commit-268: ' + JSON.stringify(dr3)); }
  await page.goto(`${base}#c/listbox`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const tick268 = await page.evaluate(() => {
    const o = document.querySelector('.ds-preview .atlas-listbox__option[aria-selected="true"]');
    if (!o) return { missing: true };
    const cs = getComputedStyle(o, '::after');
    const m = cs.webkitMaskImage || cs.maskImage || '';
    const probe = document.createElement('div'); document.body.appendChild(probe); probe.style.background = 'var(--atlas-color-text-brand)'; const want = getComputedStyle(probe).backgroundColor; probe.remove();
    return { mask: /svg\+xml/.test(m) && /2000\/svg/.test(m), w: cs.inlineSize || cs.width, bg: cs.backgroundColor, want };
  });
  if (tick268.missing || !tick268.mask || !/16px/.test(tick268.w) || tick268.bg !== tick268.want) { failures += 1; console.log('FAIL tick-listbox-268: ' + JSON.stringify(tick268)); }
  await page.goto(`${base}#c/transfer-list`, { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const tickT = await page.evaluate(() => {
    let o = document.querySelector('.ds-preview .atlas-transfer-list__option[aria-selected="true"]');
    if (!o) { const first = document.querySelector('.ds-preview .atlas-transfer-list__option'); first.click(); o = first; }
    const cs = getComputedStyle(o, '::after');
    const m = cs.webkitMaskImage || cs.maskImage || '';
    return { mask: /svg\+xml/.test(m) && /2000\/svg/.test(m), w: cs.inlineSize || cs.width, bg: cs.backgroundColor };
  });
  if (!tickT.mask || !/16px/.test(tickT.w)) { failures += 1; console.log('FAIL tick-transfer-268: ' + JSON.stringify(tickT)); }
  await page.goto(`${base}#c/segmented-control`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const seg268 = await page.evaluate(() => {
    const seg = document.querySelector('.ds-preview .atlas-segmented');
    const lab = seg.querySelector('.atlas-segmented__input:checked + .atlas-segmented__label');
    const item = lab.closest('.atlas-segmented__item');
    const cs = getComputedStyle(lab), af = getComputedStyle(lab, '::after');
    const b = lab.getBoundingClientRect(), it = item.getBoundingClientRect();
    return { shadow: cs.boxShadow, content: af.content, bg: af.backgroundColor, flushBox: Math.abs(b.width - it.width) < 0.6 && Math.abs(b.height - it.height) < 0.6, color: cs.color };
  });
  if (seg268.shadow !== 'none' || !seg268.content || seg268.content === 'none' || seg268.bg !== seg268.color || !seg268.flushBox) { failures += 1; console.log('FAIL segmented-indicator-268: ' + JSON.stringify(seg268)); }
  await page.goto(`${base}#c/inline-edit`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const ie268 = await page.evaluate(() => { const ic = document.querySelector('.ds-preview .atlas-inline-edit__icon'); return { found: !!ic, opacity: ic ? getComputedStyle(ic).opacity : null }; });
  if (!ie268.found || ie268.opacity !== '1') { failures += 1; console.log('FAIL inline-edit-pencil-268: ' + JSON.stringify(ie268)); }
  await page.goto(`${base}#c/captcha`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const cap268 = await page.evaluate(() => { const c = document.querySelector('.ds-preview .atlas-captcha'); const ch = c.querySelector('.atlas-captcha__challenge'); return { pad: parseFloat(getComputedStyle(c).paddingTop), ch: Math.round(ch.getBoundingClientRect().height) }; });
  if (cap268.pad < 20 || cap268.ch < 40) { failures += 1; console.log('FAIL captcha-spacious-268: ' + JSON.stringify(cap268)); }
  await page.goto(`${base}#c/pin-input`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const pin268 = await page.evaluate(() => { const cells = document.querySelectorAll('.ds-preview .atlas-pin-input__cell'); if (cells.length < 2) return { gap: 0 }; return { gap: Math.round(cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().right), w: Math.round(cells[0].getBoundingClientRect().width) }; });
  if (pin268.gap < 14 || pin268.w < 55) { failures += 1; console.log('FAIL pin-input-spacious-268: ' + JSON.stringify(pin268)); }
  await page.goto(`${base}#c/text-field`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const tf268 = await page.evaluate(() => { const pvs = [...document.querySelectorAll('.ds-preview')]; const hit = pvs.some((pv) => pv.querySelector('.atlas-field .atlas-affix .atlas-affix__item') && pv.querySelector('.atlas-text-field.atlas-affix__control')); return { hit, count: pvs.length }; });
  if (!tf268.hit) { failures += 1; console.log('FAIL text-field-affix-268: ' + JSON.stringify(tf268)); }
}
// 2.69: audit fixes: media and report assets exist; the nine documented size sets have a Sizes example.
{
  for (const name of ['color-picker', 'combobox', 'copy-button', 'date-range', 'masked-input', 'slider', 'drawer', 'meter', 'progress']) {
    await page.goto(`${base}#c/${name}`, { waitUntil: 'load' });
    await page.waitForTimeout(160);
    const hasSize = await page.evaluate(() => [...document.querySelectorAll('.ds-preview')].some((pv) => pv.querySelector('[data-size]')));
    if (!hasSize) { failures += 1; console.log('FAIL sizes-example-269: ' + name); }
  }
  await page.goto(`${base}#c/media`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const ass = await page.evaluate(async () => {
    const urls = new Set();
    for (const el of document.querySelectorAll('.ds-preview source[src], .ds-preview [href$=".csv"], .ds-preview [href$=".json"], .ds-preview [href$=".m4a"], .ds-preview video[src]')) urls.add(el.getAttribute('src') || el.getAttribute('href'));
    const out = { local: {}, placeholders: 0 };
    for (const u of urls) { if (!u) continue; if (/^https?:/.test(u)) { out.placeholders += 1; continue; } try { const r = await fetch(u, { method: 'HEAD' }); out.local[u] = r.status; } catch (e) { out.local[u] = 'err'; } }
    return out;
  });
  const badAss = Object.entries(ass.local).filter(([, st]) => st !== 200);
  if (!Object.keys(ass.local).length || badAss.length) { failures += 1; console.log('FAIL media-assets-269: ' + JSON.stringify(ass)); }
}
// 2.71: design direction - groups left and controls right in the tray bar, full-bleed hero and 4-size site type scale, sticky On this page nav, and no purple in tokens or CSS.
{
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(260);
  const d271 = await page.evaluate(() => {
    const q = (s) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect() : null; };
    const bar = q('.ds-tray-bar'), heading = q('.ds-tray-heading'), groups = q('.ds-tray-groups'), head = q('.ds-tray-head'), density = q('.ds-tray-head .ds-tray-density'), sep = q('.ds-tray-head .ds-tray-sep'), theme = q('.ds-tray-head .ds-tray-controls .ds-tray-theme[aria-label="Preview theme"]');
    const hero = q('.ds-hero');
    const cs = (s) => { const el = document.querySelector(s); return el ? parseFloat(getComputedStyle(el).fontSize) : 0; };
    const toc = document.querySelector('.ds-toc');
    return {
      left: !!(bar && heading && groups && groups.left >= heading.right - 1 && Math.abs((groups.top + groups.bottom) / 2 - (heading.top + heading.bottom) / 2) <= 3 && head && density && sep && theme && density.right <= sep.left && sep.right <= theme.left + 1), 
      heroTop: !!(bar && hero && hero.top < bar.top),
      gap8: (() => { const cs = getComputedStyle(document.querySelector('.ds-main')); const v = (n) => parseFloat(cs.getPropertyValue(n)); return v('--ds-s1') === 8 && v('--ds-s2') === 16 && v('--ds-s3') === 24 && v('--ds-s4') === 32 && v('--ds-s6') === 48 && v('--ds-s8') === 64 && v('--ds-s10') === 80; })(),
      right: !!(head && theme && Math.abs(theme.right - (head.right - parseFloat(getComputedStyle(document.querySelector('.ds-tray-head')).paddingRight))) <= 2),
      heroBleed: !!(hero && hero.left <= 0.5 && hero.right >= window.innerWidth - 0.5),
      sizes: { h1: cs('.ds-hero h1'), title: cs('.ds-main > h2'), lead: cs('.ds-hero .ds-lead'), meta: cs('.ds-toc-link') },
      tocSticky: !!toc && getComputedStyle(toc).position === 'sticky',
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  if (!d271.left || !d271.right || !d271.heroBleed || !d271.tocSticky || !d271.heroTop || !d271.gap8 || d271.overflow > 0 || !(d271.sizes.h1 > d271.sizes.title && d271.sizes.title >= 24 && d271.sizes.lead === d271.sizes.title && d271.sizes.meta <= 14)) {
    failures += 1; console.log('FAIL direction-271: ' + JSON.stringify(d271));
  }
  const st271 = await page.evaluate(async () => {
    const toc = document.querySelector('.ds-toc');
    if (!toc) return { ok: false, reason: 'no toc' };
    const y0 = toc.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: y0 + 200, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 220));
    const r1 = toc.getBoundingClientRect();
    const btn = toc.querySelector('[data-toc="1"]');
    if (btn) btn.click();
    await new Promise((r) => setTimeout(r, 700));
    const heads = [...document.querySelectorAll('.ds-main > h2')];
    const target = heads[1];
    const rt = target ? target.getBoundingClientRect() : null;
    const tr = toc.getBoundingClientRect();
    const res = { stuckAtTop: Math.abs(r1.top) <= 1 && r1.height > 20, targetBelowToc: !!(rt && rt.top >= tr.bottom - 2), focused: !!(target && document.activeElement === target) };
    window.scrollTo(0, 0);
    return res;
  });
  if (!st271.stuckAtTop || !st271.targetBelowToc || !st271.focused) { failures += 1; console.log('FAIL sticky-toc-271: ' + JSON.stringify(st271)); }
  const css271 = await page.evaluate(async () => { const t = await (await fetch('_core/atlas.css')).text(); const site = await (await fetch('index.html')).text(); return t + site; });
  const purple271 = [];
  for (const m of css271.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
    const h = m[1].toLowerCase(); const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
    const mx = Math.max(r,g,b), mn = Math.min(r,g,b), d = mx - mn; if (!d) continue;
    let hue = mx === r ? ((g-b)/d) % 6 : mx === g ? (b-r)/d + 2 : (r-g)/d + 4; hue *= 60; if (hue < 0) hue += 360;
    if (hue >= 255 && hue <= 320 && d / mx > 0.18) purple271.push('#' + h);
  }
  if (purple271.length) { failures += 1; console.log('FAIL purple-271: ' + [...new Set(purple271)].join(',')); }
  const accent271 = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); const a = cs.getPropertyValue('--atlas-p-color-accent-700').trim(), b = cs.getPropertyValue('--atlas-p-color-brand-700').trim(); return { a, b, same: a.toLowerCase() === b.toLowerCase() }; });
  if (!accent271.same) { failures += 1; console.log('FAIL accent-blue-271: ' + JSON.stringify(accent271)); }
}
// 2.72: Color picker in the Live components tray keeps its own 400px panel, enhanced, native input hidden, hue drag updates the hex.
{
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(260);
  await page.click('[data-tray="color-picker"]');
  await page.waitForTimeout(320);
  const cp272 = await page.evaluate(() => {
    const st = document.getElementById('ds-tray-stage');
    const root = st && st.querySelector('.atlas-color-picker');
    const raw = root && root.querySelector('input.atlas-color-picker__input');
    const hex = root && root.querySelector('.atlas-color-picker__hex');
    const r = root ? root.getBoundingClientRect() : null;
    const cs = hex ? getComputedStyle(hex) : null;
    return { enhanced: !!(root && root.querySelector('.atlas-color-picker__area') && root.querySelector('.atlas-color-picker__hue')), nativeHidden: !!(raw && (raw.hidden || getComputedStyle(raw).display === 'none')), width: r ? Math.round(r.width) : 0, stage: st ? st.clientWidth : 0, hexAlign: cs ? cs.textAlign : '', hex0: hex ? hex.value : '' };
  });
  if (!cp272.enhanced || !cp272.nativeHidden || cp272.width < 300 || cp272.width > 480 || cp272.width >= cp272.stage - 40 || !/start|left/.test(cp272.hexAlign)) {
    failures += 1; console.log('FAIL color-picker-tray-272: ' + JSON.stringify(cp272));
  }
  await page.locator('#ds-tray-stage .atlas-color-picker__hue').scrollIntoViewIfNeeded();
  await page.waitForTimeout(120);
  const hue = await page.evaluate(() => { const el = document.querySelector('#ds-tray-stage .atlas-color-picker__hue'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  if (hue) await page.mouse.click(hue.x + hue.w * 0.72, hue.y + hue.h / 2);
  await page.waitForTimeout(120);
  const hex1 = await page.evaluate(() => { const h = document.querySelector('#ds-tray-stage .atlas-color-picker__hex'); return h ? h.value : ''; });
  if (!hue || !hex1 || hex1 === cp272.hex0) { failures += 1; console.log('FAIL color-picker-tray-hue-272: ' + JSON.stringify({ hue, hex0: cp272.hex0, hex1 })); }
}
// 2.73: site content text sits on the four-size scale (14, 16, 24, 52) outside previews; only the 18px wordmark is outside it.
{
  await page.goto(`${base}#overview`, { waitUntil: 'load' });
  await page.waitForTimeout(240);
  const scale273 = await page.evaluate(() => {
    const sizes = {}; const bad = [];
    const allowed = new Set([14, 16, 20, 24, 52]);
    for (const el of document.querySelectorAll('.ds-main *, header.ds-top *, .ds-hero *, .ds-foot *')) {
      if (['SCRIPT','STYLE','SVG','PATH'].includes(el.tagName)) continue;
      if (el.closest('.ds-preview, .ds-tray, .ds-codeblock, pre, code, dialog, [popover], select, option, .ds-brand')) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) continue;
      const fs = Math.round(parseFloat(getComputedStyle(el).fontSize));
      sizes[fs] = (sizes[fs] || 0) + 1;
      if (!allowed.has(fs)) bad.push(el.tagName + '.' + String(el.className).split(' ')[0] + ':' + fs);
    }
    const brand = document.querySelector('.ds-brand b');
    return { sizes, bad: bad.slice(0, 6), brand: brand ? getComputedStyle(brand).fontSize : '' };
  });
  if (scale273.bad.length || scale273.brand !== '18px' || Object.keys(scale273.sizes).length > 5) { failures += 1; console.log('FAIL type-scale-273: ' + JSON.stringify(scale273)); }
}
// 2.75: site chrome spacing sits on the 8-point grid (multiples of 4, sections on 8); no density-token steps left outside it.
{
  const sp275 = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('.ds-main'));
    const v = (n) => parseFloat(cs.getPropertyValue(n));
    const scale = { half: v('--ds-half'), s1: v('--ds-s1'), s2: v('--ds-s2'), s3: v('--ds-s3'), s4: v('--ds-s4'), s6: v('--ds-s6'), s8: v('--ds-s8'), s10: v('--ds-s10') };
    const sel = ['.ds-top-inner', '.ds-nav', '.ds-nav-link', '.ds-tray-bar', '.ds-tray-picks', '.ds-tray-stage', '.ds-tray-foot', '.ds-hero', '.ds-main', '.ds-main > h2', '.ds-card', '.ds-example', '.ds-ex-head', '.ds-preview', '.ds-codebar', '.ds-toc', '.ds-links', '.ds-cols', '.ds-page-head', '.ds-foot-inner'];
    const bad = [];
    for (const s of sel) {
      const el = document.querySelector(s); if (!el) continue;
      const st = getComputedStyle(el);
      for (const prop of ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'row-gap', 'column-gap']) {
        const raw = st.getPropertyValue(prop);
        if (!raw || raw === 'normal') continue;
        const n = parseFloat(raw);
        if (!Number.isFinite(n) || n === 0) continue;
        if (n % 4 !== 0) bad.push(s + ' ' + prop + ' ' + raw);
      }
    }
    const offGrid = (document.documentElement.scrollWidth, (document.body.innerHTML.match(/atlas-density-space-px(?:12|20|2)\b/g) || []).length);
    return { scale, bad: bad.slice(0, 8), offGrid };
  });
  const okScale = sp275.scale.half === 4 && sp275.scale.s1 === 8 && sp275.scale.s2 === 16 && sp275.scale.s3 === 24 && sp275.scale.s4 === 32 && sp275.scale.s6 === 48 && sp275.scale.s8 === 64 && sp275.scale.s10 === 80;
  if (!okScale || sp275.bad.length || sp275.offGrid) { failures += 1; console.log('FAIL spacing-grid-275: ' + JSON.stringify(sp275)); }
}
// 2.78: header blends into the page and is shorter; CTA band ambient, not flat black; timeline line segments clear of markers.
{
  const hdr278 = [];
  for (const w of [390, 768, 1280]) {
    await page.setViewportSize({ width: w, height: 844 });
    for (const th of ['light', 'dark']) {
      await page.goto(base + '#overview', { waitUntil: 'load' });
      await page.waitForTimeout(120);
      const r = await page.evaluate((theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        const top = document.querySelector('header.ds-top');
        const nav = document.getElementById('ds-nav');
        const tog = document.getElementById('ds-search-toggle');
        const cur = document.querySelector('.ds-nav-link[aria-current="page"]');
        const cs = getComputedStyle(top), cn = getComputedStyle(nav), ct = getComputedStyle(tog), cc = getComputedStyle(cur);
        const links = [...nav.querySelectorAll('.ds-nav-link')];
        return { bg: cs.backgroundColor, bgImg: cs.backgroundImage, bodyBg: getComputedStyle(document.body).backgroundColor, navBg: cn.backgroundColor, navBorder: parseFloat(cn.borderTopWidth), navRadius: parseFloat(cn.borderTopLeftRadius), navPad: parseFloat(cn.paddingTop), togBg: ct.backgroundColor, togBorder: parseFloat(ct.borderTopWidth), togRadius: parseFloat(ct.borderTopLeftRadius), curBg: cc.backgroundColor, h: Math.round(top.getBoundingClientRect().height), vis: links.filter(a => { const b = a.getBoundingClientRect(); return b.width > 0 && b.height >= 24; }).length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      }, th);
      const clear = (v) => v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
      const maxH = w === 1280 ? 88 : 148;
      const minRadius = 8;
      if (!clear(r.bg) || r.bgImg !== 'none' || clear(r.navBg) || r.navBorder < 1 || r.navRadius < minRadius || r.navPad < 2 || !clear(r.togBg) || r.togBorder !== 0 || r.togRadius < 8 || clear(r.curBg) || r.h > maxH || r.vis !== 4 || r.overflow > 0) hdr278.push(w + '/' + th + ':' + JSON.stringify(r));
    }
  }
  if (hdr278.length) { failures += 1; console.log('FAIL header-rollback-280: ' + hdr278.join(' | ')); }
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const th of ['light', 'dark']) {
    await page.goto(base + '#c/cta-band', { waitUntil: 'load' });
    await page.waitForTimeout(150);
    const r = await page.evaluate((theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      const el = document.querySelector('.atlas-cta-band');
      const cs = getComputedStyle(el);
      const norm = (s, prop) => { const d = document.createElement('span'); d.style.display = 'none'; d.style[prop] = s; document.body.appendChild(d); const c = getComputedStyle(d)[prop]; d.remove(); return c; };
      const parse = (c) => { const m = c.match(/[\d.]+/g) || []; return m.slice(0, 3).map(Number); };
      const base = parse(norm(cs.getPropertyValue('--atlas-component-cta-band-root-bg'), 'backgroundColor'));
      const glow = parse(norm(cs.getPropertyValue('--atlas-color-action-primary-bg'), 'backgroundColor'));
      const text = parse(norm(cs.getPropertyValue('--atlas-component-cta-band-root-text'), 'backgroundColor'));
      const lum = (rgb) => { const s = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]; };
      const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
      const mix = (a, b, t) => a.map((v, i) => Math.round(v * t + b[i] * (1 - t)));
      return { image: cs.backgroundImage, bg: parse(cs.backgroundColor), baseRatio: +ratio(base, text).toFixed(2), glowRatio: +ratio(mix(glow, base, 0.42), text).toFixed(2), glow2Ratio: +ratio(mix(glow, base, 0.22), text).toFixed(2) };
    }, th);
    if (!/radial-gradient/.test(r.image) || !/linear-gradient/.test(r.image) || (r.bg[0] === 0 && r.bg[1] === 0 && r.bg[2] === 0) || r.baseRatio < 4.5 || r.glowRatio < 4.5 || r.glow2Ratio < 4.5) { failures += 1; console.log('FAIL cta-band-278 ' + th + ': ' + JSON.stringify(r)); }
  }
  for (const th of ['light', 'dark']) {
    await page.goto(base + '#c/timeline', { waitUntil: 'load' });
    await page.waitForTimeout(150);
    const r = await page.evaluate((theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      const lists = [...document.querySelectorAll('.atlas-timeline')];
      let n = 0; const bad = [];
      for (const list of lists) { const items = [...list.children].filter((x) => x.classList.contains('atlas-timeline__item')); n += items.length; for (let i = 0; i < items.length - 1; i++) {
        const item = items[i], next = items[i + 1];
        const m = item.querySelector('.atlas-timeline__marker').getBoundingClientRect();
        const nm = next.querySelector('.atlas-timeline__marker').getBoundingClientRect();
        const b = getComputedStyle(item, '::before');
        const top = parseFloat(b.top), h = parseFloat(b.height);
        const ir = item.getBoundingClientRect();
        const lineTop = ir.top + top, lineBottom = lineTop + h;
        if (!(lineTop >= m.bottom + 2 && lineBottom <= nm.top - 2)) bad.push({ i, gapTop: +(lineTop - m.bottom).toFixed(1), gapBottom: +(nm.top - lineBottom).toFixed(1) });
      } }
      return { bad, n };
    }, th);
    if (r.n < 2 || r.bad.length) { failures += 1; console.log('FAIL timeline-278 ' + th + ': ' + JSON.stringify(r)); }
  }
}
// 2.79: table plain headers match sortable headers; data grid header hover clean, resize controls off the select column.
{
  for (const th279 of ['light', 'dark']) {
    for (const w279 of [768, 1280]) {
      await page.setViewportSize({ width: w279, height: 900 });
      await page.goto(base + '#c/table', { waitUntil: 'load' });
      await page.waitForTimeout(150);
      const r279 = await page.evaluate((theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        const bad = [];
        for (const t of document.querySelectorAll('.atlas-table')) {
          const ths = [...t.querySelectorAll('thead th')].filter((x) => { const b = x.getBoundingClientRect(); return b.width > 10 && b.height > 10; });
          if (ths.length < 2) continue;
          const sig = (x) => { const c = getComputedStyle(x); const label = x.querySelector('.atlas-table__sort') || x; const rng = document.createRange(); rng.selectNodeContents(label); const tb = rng.getBoundingClientRect(); return { fs: c.fontSize, fw: c.fontWeight, ls: c.letterSpacing, tt: c.textTransform, ff: c.fontFamily, y: +tb.y.toFixed(1) }; };
          const first = sig(ths[0]);
          for (const x of ths) { const s = sig(x); if (s.fs !== first.fs || s.fw !== first.fw || s.ls !== first.ls || s.tt !== first.tt || s.ff !== first.ff || Math.abs(s.y - first.y) > 0.6) bad.push(x.textContent.trim().slice(0, 12) + ':' + JSON.stringify(s)); }
        }
        return bad.slice(0, 4);
      }, th279);
      if (r279.length) { failures += 1; console.log('FAIL table-head-279 ' + th279 + '/' + w279 + ': ' + JSON.stringify(r279)); }
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(base + '#c/data-grid', { waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.evaluate((theme) => { document.documentElement.setAttribute('data-theme', theme); const g = document.querySelector('atlas-data-grid'); const r = g.getBoundingClientRect(); window.scrollTo(0, Math.max(0, window.scrollY + r.top - 80)); }, th279);
    await page.waitForTimeout(150);
    let lastY279 = -1;
    for (let i = 0; i < 15; i += 1) { const y = await page.evaluate(() => window.scrollY); if (y === lastY279) break; lastY279 = y; await page.waitForTimeout(120); }
    const prep279 = await page.evaluate(() => {
      const g = document.querySelector('atlas-data-grid');
      const ths = [...g.querySelectorAll('thead th')];
      const sel = g.querySelector('thead th.atlas-data-grid__select-cell');
      const sortable = ths.find((x) => x.hasAttribute('data-atlas-sortable'));
      const selControls = sel ? { resizer: !!sel.querySelector('.atlas-data-grid__resizer'), btns: !!sel.querySelector('.atlas-data-grid__resize-buttons'), attr: sel.hasAttribute('data-atlas-resizable') } : null;
      const b = sortable.getBoundingClientRect();
      const rz = sortable.querySelector('.atlas-data-grid__resizer').getBoundingClientRect();
      return { selControls, point: { x: b.x + 40, y: b.y + b.height / 2 }, resizer: { x: rz.x + rz.width / 2, y: rz.y + rz.height / 2 } };
    });
    if (!prep279.selControls || prep279.selControls.resizer || prep279.selControls.btns || prep279.selControls.attr) { failures += 1; console.log('FAIL dg-select-279 ' + th279 + ': ' + JSON.stringify(prep279.selControls)); }
    await page.mouse.move(prep279.point.x, prep279.point.y);
    await page.waitForTimeout(150);
    const hov279 = await page.evaluate(() => {
      const th = document.querySelector('atlas-data-grid thead th[data-atlas-sortable]');
      const c = getComputedStyle(th);
      const btns = th.querySelector('.atlas-data-grid__resize-buttons');
      const grip = th.querySelector('.atlas-data-grid__resizer');
      const arrow = getComputedStyle(th, '::after');
      return { hovered: th.matches(':hover'), bg: c.backgroundColor, color: c.color, btns: btns ? getComputedStyle(btns).display : 'none', grip: grip ? getComputedStyle(grip, '::before').opacity : null, arrow: arrow.content !== 'none' && parseFloat(arrow.inlineSize) > 0 };
    });
    if (!hov279.hovered || hov279.btns !== 'none' || hov279.grip !== '1' || !hov279.arrow) { failures += 1; console.log('FAIL dg-hover-279 ' + th279 + ': ' + JSON.stringify(hov279)); }
    const p279 = await page.evaluate(() => { const sel = document.querySelector('atlas-data-grid thead th.atlas-data-grid__select-cell'); const b = sel.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(p279.x, p279.y);
    await page.waitForTimeout(120);
    const hov279b = await page.evaluate(() => { const sel = document.querySelector('atlas-data-grid thead th.atlas-data-grid__select-cell'); const c = getComputedStyle(sel); return { bg: c.backgroundColor, color: c.color, hovered: sel.matches(':hover') }; });
    await page.mouse.move(prep279.resizer.x, prep279.resizer.y);
    await page.waitForTimeout(120);
    const res279 = await page.evaluate(() => { const th = document.querySelector('atlas-data-grid thead th[data-atlas-sortable]'); const b = th.querySelector('.atlas-data-grid__resize-buttons'); return { btns: b ? getComputedStyle(b).display : 'none', gripHover: th.querySelector('.atlas-data-grid__resizer').matches(':hover') }; });
    if (hov279b.hovered && (hov279b.bg !== hov279.bg || hov279b.color !== hov279.color)) { failures += 1; console.log('FAIL dg-hover-cell-279 ' + th279 + ': ' + JSON.stringify({ sortable: hov279, select: hov279b })); }
    if (res279.btns === 'none' || !res279.gripHover) { failures += 1; console.log('FAIL dg-resize-279 ' + th279 + ': ' + JSON.stringify(res279)); }
  }
}
// 2.80: menu check tick at inline end; skip link works on the site and in the example, both themes.
{
  for (const th280 of ['light', 'dark']) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(base + '#c/menu', { waitUntil: 'load' });
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.querySelectorAll('.atlas-menu:popover-open').forEach((m) => { if (m.hidePopover) m.hidePopover(); }); const b = [...document.querySelectorAll('button[aria-haspopup="menu"][popovertarget]')].find((x) => x.getBoundingClientRect().width > 10); if (b) b.click(); });
    await page.waitForTimeout(250);
    const r280 = await page.evaluate((theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      const items = [...document.querySelectorAll('.atlas-menu__item[aria-checked="true"]')].filter((x) => { const b = x.getBoundingClientRect(); return b.width > 20 && b.height > 10; });
      const out = [];
      for (const it of items) {
        const ck = it.querySelector('.atlas-menu__check'); if (!ck) continue;
        const ib = it.getBoundingClientRect(), cb = ck.getBoundingClientRect();
        out.push({ vis: getComputedStyle(ck).visibility, rel: +((cb.left + cb.width / 2 - ib.left) / ib.width).toFixed(2), gapEnd: +(ib.right - cb.right).toFixed(1) });
      }
      return { n: out.length, out: out.slice(0, 4) };
    }, th280);
    if (!r280.n || r280.out.some((x) => x.vis !== 'visible' || x.rel < 0.6 || x.gapEnd < 4 || x.gapEnd > 40)) { failures += 1; console.log('FAIL menu-check-280 ' + th280 + ': ' + JSON.stringify(r280)); }
    const rtl = await page.evaluate(() => {
      const item = [...document.querySelectorAll('.atlas-menu__item[aria-checked="true"]')].find((x) => x.getBoundingClientRect().width > 20);
      if (!item) return { rel: 1, gapStart: 0 };
      const menu = item.closest('.atlas-menu') || item.parentElement;
      menu.setAttribute('dir', 'rtl');
      const ck = item.querySelector('.atlas-menu__check');
      const ib = item.getBoundingClientRect(), cb = ck.getBoundingClientRect();
      const res = { rel: +((cb.left + cb.width / 2 - ib.left) / ib.width).toFixed(2), gapStart: +(cb.left - ib.left).toFixed(1) };
      menu.removeAttribute('dir');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return res;
    });
    if (rtl.rel > 0.4 || rtl.gapStart < 4) { failures += 1; console.log('FAIL menu-check-rtl-280 ' + th280 + ': ' + JSON.stringify(rtl)); }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);
  const skState = () => page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const href = a.getAttribute('href'); return { cls: a.className, href, target: !!(href && href.startsWith('#') && document.querySelector(href)), top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), inView: r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight }; });
  let sk1 = await skState();
  if (sk1.cls !== 'atlas-skip-link') { await page.evaluate(() => { const a = document.querySelector('a.atlas-skip-link'); if (a) a.focus(); }); sk1 = await skState(); }
  if (sk1.cls !== 'atlas-skip-link' || sk1.href !== '#ds-main' || !sk1.target || !sk1.inView || sk1.h < 24) { failures += 1; console.log('FAIL skip-link-site-280: ' + JSON.stringify(sk1)); }
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  const sk2 = await page.evaluate(() => ({ id: document.activeElement.id, tag: document.activeElement.tagName }));
  if (sk2.id !== 'ds-main' || sk2.tag !== 'MAIN') { failures += 1; console.log('FAIL skip-link-enter-280: ' + JSON.stringify(sk2)); }
  for (const th280 of ['light', 'dark']) {
    await page.goto(base + '#c/skip-link', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    const ex = await page.evaluate((theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      const p = [...document.querySelectorAll('.ds-preview p')].find((x) => /Click or focus this sentence/.test(x.textContent));
      const prev = p.closest('.ds-preview');
      const a = prev.querySelector('.atlas-skip-link');
      const target = prev.querySelector(a.getAttribute('href'));
      p.focus();
      return { focused: document.activeElement === p, href: a.getAttribute('href'), hasTarget: !!target, targetTab: target && target.getAttribute('tabindex') };
    }, th280);
    await page.keyboard.press('Tab');
    await page.waitForTimeout(150);
    const exState = () => page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const c = getComputedStyle(a); return { cls: a.className, href: a.getAttribute('href'), w: Math.round(r.width), h: Math.round(r.height), bg: c.backgroundColor, color: c.color, hash: location.hash }; });
    let ex2 = await exState();
    if (ex2.cls !== 'atlas-skip-link') { await page.evaluate(() => { const p = [...document.querySelectorAll('.ds-preview p')].find((x) => /Click or focus this sentence/.test(x.textContent)); const a = p && p.closest('.ds-preview').querySelector('.atlas-skip-link'); if (a) a.focus(); }); ex2 = await exState(); }
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const ex3 = await page.evaluate(() => ({ id: document.activeElement.id, hash: location.hash }));
    const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = (c) => { const s = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]; };
    const la = lum(rgb(ex2.bg)), lb = lum(rgb(ex2.color)); const cr = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    if (!ex.focused || ex.href !== '#sl-main' || !ex.hasTarget || ex2.cls !== 'atlas-skip-link' || ex2.w < 24 || ex2.h < 24 || ex2.hash !== '#c/skip-link' || ex3.id !== 'sl-main' || ex3.hash !== '#c/skip-link' || cr < 4.5) { failures += 1; console.log('FAIL skip-link-example-280 ' + th280 + ': ' + JSON.stringify({ ex, ex2, ex3, cr: +cr.toFixed(2) })); }
  }
}
// 2.81: avatar group real stacks and true-circle overflow count; load-more real incremental pattern.
{
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + '#c/avatar-group', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const av281 = [];
  for (const d of ['compact', 'comfortable', 'spacious']) {
    const r = await page.evaluate((density) => {
      document.documentElement.setAttribute('data-density', density);
      const bad = [];
      for (const m of document.querySelectorAll('.atlas-avatar-group__more')) {
        const b = m.getBoundingClientRect();
        if (b.width < 10 || b.height < 10) continue;
        if (Math.abs(b.width - b.height) > 0.6) bad.push('not square ' + b.width.toFixed(1) + 'x' + b.height.toFixed(1));
        const av = m.closest('.atlas-avatar-group').querySelector('.atlas-avatar');
        const ab = av && av.getBoundingClientRect();
        if (ab && (Math.abs(b.width - ab.width) > 1.2 || Math.abs(b.height - ab.height) > 1.2)) bad.push('size differs from avatar ' + b.width.toFixed(1) + ' vs ' + ab.width.toFixed(1));
      }
      const g0 = [...document.querySelectorAll('.atlas-avatar-group')].find((g) => g.getAttribute('aria-label') === 'Project members' && g.hasAttribute('data-atlas-avatar-group'));
      let stack = null;
      if (g0) {
        const vis = [...g0.querySelectorAll('.atlas-avatar')].filter((a) => a.getBoundingClientRect().width > 0);
        const boxes = vis.map((a) => a.getBoundingClientRect());
        const more = g0.querySelector('.atlas-avatar-group__more');
        stack = { n: vis.length, overlap: boxes.length > 1 ? +(boxes[0].right - boxes[1].left).toFixed(1) : 0, more: more ? more.textContent.trim().slice(0, 2) : null };
      }
      const sizes = [...document.querySelectorAll('.atlas-avatar-group[data-size]')].map((g) => { const av = g.querySelector('.atlas-avatar'); return av ? Math.round(av.getBoundingClientRect().width) : 0; });
      return { bad: bad.slice(0, 4), stack, sizes };
    }, d);
    if (r.bad.length || !r.stack || r.stack.n < 3 || r.stack.overlap <= 0 || r.stack.more !== '+2') av281.push(d + ':' + JSON.stringify(r));
  }
  if (av281.length) { failures += 1; console.log('FAIL avatar-281: ' + av281.join(' | ')); }
  await page.evaluate(() => document.documentElement.setAttribute('data-density', 'spacious'));
  await page.goto(base + '#c/load-more', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const lm0 = await page.evaluate(() => {
    const el = document.querySelector('[data-atlas-load-more]');
    if (!el) return null;
    const st = el.querySelector('.atlas-load-more__status');
    return { n: el.querySelectorAll('[data-atlas-load-more-list] li').length, status: st && st.textContent.trim(), role: st && st.getAttribute('role'), btn: el.querySelector('[data-atlas-load-more-button]').textContent.trim(), state: el.getAttribute('data-state') };
  });
  if (!lm0 || lm0.n !== 3 || lm0.status !== 'Showing 3 of 9 accounts' || lm0.role !== 'status' || lm0.btn !== 'Load 3 more') { failures += 1; console.log('FAIL load-more-start-281: ' + JSON.stringify(lm0)); }
  await page.evaluate(() => document.querySelector('[data-atlas-load-more] [data-atlas-load-more-button]').click());
  const lmA = await page.evaluate(() => { const el = document.querySelector('[data-atlas-load-more]'); const btn = el.querySelector('[data-atlas-load-more-button]'); return { state: el.getAttribute('data-state'), busy: btn.getAttribute('aria-busy'), disabled: btn.getAttribute('aria-disabled'), text: btn.textContent.trim(), status: el.querySelector('.atlas-load-more__status').textContent.trim() }; });
  if (lmA.state !== 'loading' || lmA.busy !== 'true' || lmA.disabled !== 'true' || lmA.text !== 'Loading') { failures += 1; console.log('FAIL load-more-loading-281: ' + JSON.stringify(lmA)); }
  await page.waitForTimeout(450);
  const lm1 = await page.evaluate(() => { const el = document.querySelector('[data-atlas-load-more]'); const lis = [...el.querySelectorAll('[data-atlas-load-more-list] li')]; const btn = el.querySelector('[data-atlas-load-more-button]'); return { n: lis.length, status: el.querySelector('.atlas-load-more__status').textContent.trim(), state: el.getAttribute('data-state'), busy: btn.getAttribute('aria-busy'), text: btn.textContent.trim(), focused: document.activeElement === lis[3], tab: lis[3] && lis[3].getAttribute('tabindex'), activeTag: document.activeElement.tagName }; });
  if (lm1.n !== 6 || lm1.status !== 'Showing 6 of 9 accounts' || lm1.state || lm1.busy || lm1.text !== 'Load 3 more' || !lm1.focused || lm1.tab !== '-1') { failures += 1; console.log('FAIL load-more-next-281: ' + JSON.stringify(lm1)); }
  await page.evaluate(() => document.querySelector('[data-atlas-load-more] [data-atlas-load-more-button]').click());
  await page.waitForTimeout(450);
  const lm2 = await page.evaluate(() => { const el = document.querySelector('[data-atlas-load-more]'); const btn = el.querySelector('[data-atlas-load-more-button]'); return { n: el.querySelectorAll('[data-atlas-load-more-list] li').length, status: el.querySelector('.atlas-load-more__status').textContent.trim(), state: el.getAttribute('data-state'), hidden: btn.hidden, focusFirstNew: document.activeElement === [...el.querySelectorAll('[data-atlas-load-more-list] li')][6], focusTab: [...el.querySelectorAll('[data-atlas-load-more-list] li')][6].getAttribute('tabindex') }; });
  if (lm2.n !== 9 || lm2.status !== 'All 9 accounts shown.' || lm2.state !== 'exhausted' || !lm2.hidden || !lm2.focusFirstNew || lm2.focusTab !== '-1') { failures += 1; console.log('FAIL load-more-end-281: ' + JSON.stringify(lm2)); }
}
// 2.82: every icon-only control that needs a tooltip has one wired (icon buttons, icon toolbar, icon rail, collapsed sidenav, FAB, dynamic controls).
{
  await page.setViewportSize({ width: 1280, height: 900 });
  const checks282 = [
    ['#c/icon-button', '.atlas-icon-button', true],
    ['#c/toolbar', '.atlas-toolbar__button', true],
    ['#c/navigation-rail', '.atlas-nav-rail[data-variant="icons"] .atlas-nav-rail__item', false],
    ['#c/sidenav', '.atlas-sidenav[data-state="collapsed"] .atlas-sidenav__link', false],
    ['#c/fab', '.atlas-fab:not([data-extended])', true],
    ['#c/transfer-list', '.atlas-icon-button', true]
  ];
  for (const [route, sel, iconOnly] of checks282) {
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const r = await page.evaluate(({ sel, iconOnly }) => {
      const els = [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; });
      const targets = iconOnly ? els.filter((e) => e.textContent.trim() === '') : els;
      let noTip = 0; let bad = 0;
      for (const el of targets) {
        const id = el.getAttribute('data-atlas-tooltip');
        const descIds = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
        const tip = (id && document.getElementById(id)) || descIds.map((i) => document.getElementById(i)).find((n) => n && n.classList.contains('atlas-tooltip'));
        if (!tip) { noTip += 1; continue; }
        if (!tip.classList.contains('atlas-tooltip') || tip.getAttribute('role') !== 'tooltip' || !tip.textContent.trim()) bad += 1;
      }
      return { found: targets.length, noTip, bad };
    }, { sel, iconOnly });
    if (r.found === 0 || r.noTip || r.bad) { failures += 1; console.log('FAIL tooltip-cover-282 ' + route + ': ' + JSON.stringify(r)); }
  }
  const hoverShow = async (route, pick, label) => {
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const found = await page.evaluate((pick) => { const el = pick === 'tip' ? document.querySelector('.atlas-icon-button[data-atlas-tip]') : [...document.querySelectorAll('.atlas-toolbar__button')].find((x) => x.textContent.trim() === '' && x.getAttribute('aria-label')); if (!el) return false; el.scrollIntoView({ block: 'center', behavior: 'instant' }); return true; }, pick);
    if (!found) return { ok: false, why: 'no button' };
    await page.waitForTimeout(180);
    const pt = await page.evaluate((pick) => { const el = pick === 'tip' ? document.querySelector('.atlas-icon-button[data-atlas-tip]') : [...document.querySelectorAll('.atlas-toolbar__button')].find((x) => x.textContent.trim() === '' && x.getAttribute('aria-label')); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, want: el.getAttribute('data-atlas-tip') || el.getAttribute('aria-label'), inView: r.top >= 0 && r.bottom <= window.innerHeight }; }, pick);
    if (!pt || !pt.inView) return { ok: false, why: 'not in view', pt };
    await page.waitForTimeout(120);
    await page.mouse.move(pt.x, pt.y);
    await page.waitForTimeout(520);
    const shown = await page.evaluate((want) => { const open = [...document.querySelectorAll('.atlas-tooltip:popover-open')].find((t) => t.textContent.trim() === want); if (!open) return { open: false, want }; const r = open.getBoundingClientRect(); const c = getComputedStyle(open); return { open: true, placed: open.hasAttribute('data-placed'), text: open.textContent.trim(), vis: c.visibility !== 'hidden' && parseFloat(c.opacity) > 0.5, inView: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, w: Math.round(r.width) }; }, pt.want);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(170);
    const closed = await page.evaluate(() => document.querySelectorAll('.atlas-tooltip:popover-open').length === 0);
    return { ok: shown.open && shown.placed && shown.vis && shown.inView && shown.w > 10 && closed, shown, closed, pt };
  };
  const h1 = await hoverShow('#c/toolbar', 'toolbar');
  if (!h1.ok) { failures += 1; console.log('FAIL tooltip-show-282 toolbar: ' + JSON.stringify(h1)); }
  const h2 = await hoverShow('#c/icon-button', 'tip');
  if (!h2.ok || h2.pt.want !== 'Copy link to this page') { failures += 1; console.log('FAIL tooltip-tip-282 icon-button: ' + JSON.stringify(h2)); }
}
// 2.83: no blank band between header and Overview title; On this page marks the active section in bold.
{
  for (const w283 of [390, 768, 1280]) {
    await page.setViewportSize({ width: w283, height: w283 === 390 ? 844 : 900 });
    await page.goto('about:blank');
    await page.goto(base + '#overview', { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const g = await page.evaluate(() => {
      const top = document.querySelector('header.ds-top').getBoundingClientRect();
      const main = document.getElementById('ds-main');
      const mr = main.getBoundingClientRect();
      const first = main.firstElementChild;
      const fr = first && first.getBoundingClientRect();
      const h1 = main.querySelector('h1'); const hr = h1 && h1.getBoundingClientRect();
      const between = [...document.body.children].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 2 && r.top >= top.bottom - 1 && r.bottom <= (fr ? fr.top : mr.top) + 1 && !e.contains(main) && e !== main; }).map((e) => e.tagName + '.' + (e.className || '').slice(0, 20));
      return { hb: Math.round(top.bottom), mt: Math.round(mr.top), firstCls: first && first.className, ft: fr && Math.round(fr.top), hbGap: hr && Math.round(hr.top - top.bottom), between };
    });
    const maxGap = w283 === 1280 ? 120 : 110;
    if (Math.abs(g.mt - g.hb) > 1 || !g.firstCls.includes('ds-hero') || Math.abs(g.ft - g.hb) > 1 || g.hbGap > maxGap || g.between.length) { failures += 1; console.log('FAIL overview-band-283 ' + w283 + ': ' + JSON.stringify(g)); }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#colors', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const t0 = await page.evaluate(() => { const toc = document.querySelector('.ds-toc'); if (!toc) return null; const links = [...toc.querySelectorAll('.ds-toc-link')]; const cur = links.filter((b) => b.hasAttribute('aria-current')); const act = cur[0]; const cs = act && getComputedStyle(act); const other = links.find((b) => !b.hasAttribute('aria-current')); return { n: links.length, curCount: cur.length, idx: act ? links.indexOf(act) : -1, fw: cs && cs.fontWeight, color: cs && cs.color, otherFw: other && getComputedStyle(other).fontWeight, otherColor: other && getComputedStyle(other).color, cur: act && act.getAttribute('aria-current') }; });
  if (!t0 || t0.curCount !== 1 || t0.idx !== 0 || t0.cur !== 'location' || Number(t0.fw) < 600 || t0.fw === t0.otherFw || t0.color === t0.otherColor) { failures += 1; console.log('FAIL toc-active-283 start: ' + JSON.stringify(t0)); }
  await page.evaluate(() => { const h = document.querySelectorAll('#ds-main > h2')[2]; const y = window.scrollY + h.getBoundingClientRect().top - 80; window.scrollTo({ top: y, behavior: 'instant' }); });
  await page.waitForTimeout(350);
  const t1 = await page.evaluate(() => { const toc = document.querySelector('.ds-toc'); const links = [...toc.querySelectorAll('.ds-toc-link')]; const cur = links.filter((b) => b.hasAttribute('aria-current')); return { idx: cur.length === 1 ? links.indexOf(cur[0]) : -1, n: cur.length, text: cur[0] && cur[0].textContent.trim(), fw: cur[0] && getComputedStyle(cur[0]).fontWeight }; });
  if (t1.n !== 1 || t1.idx !== 2 || Number(t1.fw) < 600) { failures += 1; console.log('FAIL toc-active-283 scroll: ' + JSON.stringify(t1)); }
  await page.evaluate(() => { const h = document.querySelectorAll('#ds-main > h2')[3]; const y = window.scrollY + h.getBoundingClientRect().top - 80; window.scrollTo({ top: y, behavior: 'instant' }); });
  await page.waitForTimeout(350);
  const t2 = await page.evaluate(() => { const toc = document.querySelector('.ds-toc'); const links = [...toc.querySelectorAll('.ds-toc-link')]; const cur = links.filter((b) => b.hasAttribute('aria-current')); return { idx: cur.length === 1 ? links.indexOf(cur[0]) : -1, n: cur.length }; });
  if (t2.n !== 1 || t2.idx !== 3) { failures += 1; console.log('FAIL toc-active-283 deep: ' + JSON.stringify(t2)); }
}
// 2.84: AI docs live in ai/ (llms.txt, llms-full.txt), out of the human footer and the root, clean text.
{
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const f284 = await page.evaluate(() => ({ llmsLinks: [...document.querySelectorAll('.ds-foot a')].filter((a) => /llms/i.test(a.getAttribute('href') || '')).map((a) => a.getAttribute('href')), links: [...document.querySelectorAll('.ds-foot a')].map((a) => a.getAttribute('href')), meta: (document.querySelector('meta[name="description"]') || {}).content || '' }));
  if (f284.llmsLinks.length || f284.links.length < 2 || !/ai\/llms\.txt/.test(f284.meta)) { failures += 1; console.log('FAIL footer-ai-284: ' + JSON.stringify(f284)); }
  const files284 = await page.evaluate(async () => {
    const out = {};
    for (const u of ['ai/llms.txt', 'ai/llms-full.txt', 'llms.txt', 'llms-full.txt']) {
      try { const r = await fetch(u, { cache: 'no-store' }); const t = r.ok ? await r.text() : ''; out[u] = { ok: r.ok, status: r.status, len: t.length, head: t.slice(0, 15), hasFull: t.includes('ai/llms-full.txt'), hasMcp: t.includes('_core/mcp/server.mjs'), bad: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ufffd]/.test(t) || /[\u202a-\u202e\u2066-\u2069]/.test(t), moji: /[\u00c3\u00c2][\u0080-\u00bf]|â€|ï¿½/.test(t), nonAscii: [...t].filter((c) => c.codePointAt(0) > 126).length }; } catch (e) { out[u] = { ok: false, err: String(e) }; }
    }
    return out;
  });
  const a1 = files284['ai/llms.txt'], a2 = files284['ai/llms-full.txt'];
  if (!a1 || !a1.ok || !a1.head.startsWith('# Atlas Design') || !a1.hasFull || !a1.hasMcp || a1.bad || a1.moji || a1.nonAscii !== 0 || a1.len < 2000) { failures += 1; console.log('FAIL ai-llms-284: ' + JSON.stringify(a1)); }
  if (!a2 || !a2.ok || !a2.head.startsWith('# Atlas Design') || !a2.hasMcp || a2.bad || a2.moji || a2.len < 100000) { failures += 1; console.log('FAIL ai-full-284: ' + JSON.stringify(a2)); }
  if (files284['llms.txt'] && files284['llms.txt'].ok && a1 && files284['llms.txt'].len !== a1.len) { failures += 1; console.log('FAIL root-llms-284: root llms.txt is not the ai/llms.txt rewrite'); }
  if (files284['llms-full.txt'] && files284['llms-full.txt'].ok && a2 && files284['llms-full.txt'].len !== a2.len) { failures += 1; console.log('FAIL root-full-284: root llms-full.txt is not the ai/llms-full.txt rewrite'); }
}
// 2.85: no media/ or reports/ folders; data is JSON in _core/data; one versioned kit zip and links to it.
{
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#c/media', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const m285 = await page.evaluate(async () => {
    const prev = [...document.querySelectorAll('.ds-preview')];
    const stale = [];
    for (const p of prev) for (const e of p.querySelectorAll('[src],[href],[poster]')) for (const a of ['src', 'href', 'poster']) { const v = e.getAttribute(a) || ''; if (/^(media|reports)\//.test(v)) stale.push(v); }
    const links = [...document.querySelectorAll('.ds-preview a[href$=\'.json\']')].map((a) => a.getAttribute('href'));
    const data = {};
    for (const u of ['_core/data/payments-trend.json', '_core/data/transactions-by-hour.json']) { try { const r = await fetch(u); const j = await r.json(); data[u] = { ok: r.ok, rows: j.rows ? j.rows.length : 0, cols: j.columns ? j.columns.length : 0 }; } catch (e) { data[u] = { ok: false }; } }
    const gone = {};
    for (const u of ['media/bulk-payments.mp4', 'reports/payments-trend.csv', 'reports/transactions-by-hour.csv']) { try { const r = await fetch(u); gone[u] = r.ok; } catch (e) { gone[u] = false; } }
    return { stale: stale.slice(0, 5), links, data, gone };
  });
  if (m285.stale.length || !m285.links.includes('_core/data/payments-trend.json') || !m285.links.includes('_core/data/transactions-by-hour.json') || m285.data['_core/data/payments-trend.json'].rows !== 12 || m285.data['_core/data/transactions-by-hour.json'].rows !== 13 || Object.values(m285.gone).some(Boolean)) { failures += 1; console.log('FAIL media-data-285: ' + JSON.stringify(m285)); }
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const k285 = await page.evaluate(async () => {
    const foot = document.querySelector('.ds-foot a[data-kit]');
    const hero = [...document.querySelectorAll('a')].find((a) => /Get the kit/i.test(a.textContent));
    const href = foot && foot.getAttribute('href');
    let status = 0; let alias = 0;
    if (href) { try { const r = await fetch(href, { method: 'HEAD' }); status = r.status; } catch (e) {} }
    try { const r = await fetch('dist/atlas-design.zip', { method: 'HEAD' }); alias = r.status; } catch (e) {}
    return { foot: href, hero: hero && hero.getAttribute('href'), status, alias, staleAnchors: [...document.querySelectorAll('a')].filter((a) => a.getAttribute('href') === 'dist/atlas-design.zip').length };
  });
  if (!k285.foot || !/^dist\/atlas-design-\d+\.\d+\.zip$/.test(k285.foot) || k285.foot !== k285.hero || k285.status !== 200 || k285.alias === 200 || k285.staleAnchors) { failures += 1; console.log('FAIL kit-zip-285: ' + JSON.stringify(k285)); }
}
// 2.86: _external audit - Figma export removed, DTCG token export and platform exports kept and linked.
{
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const x286 = await page.evaluate(async () => {
    const st = async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); return { ok: r.ok, status: r.status, text: r.ok ? await r.text() : '' }; } catch (e) { return { ok: false, status: 0, text: '' }; } };
    const fig = await st('_external/figma/atlas-theme-light.json');
    const dtcg = await st('_external/tokens/atlas-tokens.dtcg.json');
    const man = await st('_external/platforms/MANIFEST.json');
    const swift = await st('_external/platforms/swift/AtlasTokens.swift');
    const data = await st('_core/atlas.data.js');
    let dtcgOk = false; try { const j = JSON.parse(dtcg.text); dtcgOk = !!(j && Object.keys(j).length > 1); } catch (e) {}
    let manOk = false; try { JSON.parse(man.text); manOk = true; } catch (e) {}
    let figGuide = false; try { const D = JSON.parse(data.text.slice(data.text.indexOf('window.ATLAS_DATA = ') + 19).replace(/;\s*$/, '')); figGuide = (D.guides.folder || []).some((x) => String(x.path).includes('_external/figma')); } catch (e) {}
    return { fig: fig.status, dtcg: dtcg.status, dtcgOk, man: man.status, manOk, swift: swift.status, swiftLen: swift.text.length, figInData: figGuide, tokInData: data.text.includes('_external/tokens/') };
  });
  if (x286.fig === 200 || x286.dtcg !== 200 || !x286.dtcgOk || x286.man !== 200 || !x286.manOk || x286.swift !== 200 || x286.swiftLen < 100 || x286.figInData || !x286.tokInData) { failures += 1; console.log('FAIL external-audit-286: ' + JSON.stringify(x286)); }
}
// 2.88: two-pane Live components: grouped list left, stage with density/theme header right; dropdown under 900px.
{
  await page.setViewportSize({ width: 1280, height: 950 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(350);
  const t288 = await page.evaluate(() => {
    const tray = document.querySelector('.ds-tray');
    const body = tray.querySelector('.ds-tray-body');
    const side = tray.querySelector('.ds-tray-side').getBoundingClientRect();
    const main = tray.querySelector('.ds-tray-main').getBoundingClientRect();
    const picks = tray.querySelector('.ds-tray-picks');
    const sel = document.getElementById('ds-tray-select');
    const head = tray.querySelector('.ds-tray-head');
    const stage = document.getElementById('ds-tray-stage');
    const sep = tray.querySelector('.ds-tray-sep'), theme = tray.querySelector('.ds-tray-theme[aria-label="Preview theme"]');
    const scrolled = window.scrollY;
    return { grid: getComputedStyle(body).display, sideRight: Math.round(side.right), mainLeft: Math.round(main.left), mainW: Math.round(main.width), sideW: Math.round(side.width),
      col: getComputedStyle(picks).flexDirection, pickW: Math.round(picks.querySelector('.ds-tray-pick').getBoundingClientRect().width), picksW: Math.round(picks.clientWidth),
      scrollable: picks.scrollHeight > picks.clientHeight, selDisplay: getComputedStyle(sel.closest('.ds-tray-pickwrap')).display, options: sel.options.length,
      headControls: head.contains(sep) && head.contains(theme), sepBefore: !!(sep && theme && (sep.compareDocumentPosition(theme) & Node.DOCUMENT_POSITION_FOLLOWING)), stageInMain: tray.querySelector('.ds-tray-main').contains(stage),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, scrolled };
  });
  if (t288.grid !== 'grid' || t288.sideRight > t288.mainLeft + 2 || t288.mainW <= t288.sideW || t288.col !== 'column' || Math.abs(t288.pickW - t288.picksW) > 26 || !t288.scrollable || t288.selDisplay !== 'none' || t288.options !== 116 || !t288.headControls || !t288.sepBefore || !t288.stageInMain || t288.overflow > 0 || t288.scrolled > 0) { failures += 1; console.log('FAIL tray-two-pane-288: ' + JSON.stringify(t288)); }
  await page.click('[data-tray-group="display"]');
  await page.waitForTimeout(140);
  const g288 = await page.evaluate(() => ({ v: document.getElementById('ds-tray-select').value, grp: document.querySelector('.ds-tray-picks').dataset.group }));
  if (!g288.v || g288.grp !== 'display') { failures += 1; console.log('FAIL tray-pane-group-288: ' + JSON.stringify(g288)); }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(180);
  const n288 = await page.evaluate(() => ({ wrap: getComputedStyle(document.querySelector('.ds-tray-pickwrap')).display, picks: getComputedStyle(document.querySelector('.ds-tray-picks')).display, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  await page.selectOption('#ds-tray-select', 'card');
  await page.waitForTimeout(220);
  const c288 = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); return { size: st.dataset.traySize, mounted: st.children.length > 0, link: document.getElementById('ds-tray-link').getAttribute('href'), meta: document.getElementById('ds-tray-meta').textContent, grp: document.querySelector('.ds-tray-picks').dataset.group, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
  if (n288.wrap === 'none' || n288.picks !== 'none' || n288.overflow > 0 || c288.size !== 'wide' || !c288.mounted || c288.link !== '#c/card' || c288.grp !== 'display' || !/Card/.test(c288.meta) || c288.overflow > 0) { failures += 1; console.log('FAIL tray-pane-narrow-288: ' + JSON.stringify({ n288, c288 })); }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(120);
  await page.evaluate(() => { document.querySelector('[data-tray-group="forms"]').click(); });
  await page.waitForTimeout(140);
  await page.evaluate(() => { const b = document.querySelector('[data-tray="button"]'); if (b) b.click(); });
  await page.waitForTimeout(100);
}
// 2.89: Node tooling lives in _core; root keeps robots.txt and sitemap.xml for crawlers.
{
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(250);
  const r289 = await page.evaluate(async () => {
    const st = async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); return { ok: r.ok, status: r.status, text: r.ok ? await r.text() : '' }; } catch (e) { return { ok: false, status: 0, text: '' }; } };
    const pkgRoot = await st('package.json'); const pkgCore = await st('_core/package.json'); const lockCore = await st('_core/package-lock.json');
    const robots = await st('robots.txt'); const sitemap = await st('sitemap.xml');
    let pj = null; try { pj = JSON.parse(pkgCore.text); } catch (e) {}
    return { root: pkgRoot.status, core: pkgCore.status, lock: lockCore.status, dev: pj && pj.devDependencies ? Object.keys(pj.devDependencies).sort().join(',') : '', robots: robots.status, robotsSitemap: robots.text.includes('Sitemap:'), sitemap: sitemap.status, sitemapLocs: (sitemap.text.match(/<loc>/g) || []).length };
  });
  if (r289.root === 200 || r289.core !== 200 || r289.lock !== 200 || r289.dev !== 'axe-core,playwright' || r289.robots !== 200 || !r289.robotsSitemap || r289.sitemap !== 200 || r289.sitemapLocs < 130) { failures += 1; console.log('FAIL root-tooling-289: ' + JSON.stringify(r289)); }
}
// 2.90: _core regrouped - build and proof scripts live in _core/build and _core/proofs; old root paths are gone.
{
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const g290 = await page.evaluate(async () => {
    const st = async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); return r.status; } catch (e) { return 0; } };
    const paths = ['_core/build/build.mjs', '_core/build/kit.mjs', '_core/build/validate.mjs', '_core/build/dtcg-schema.mjs', '_core/proofs/smoke.mjs', '_core/proofs/visual.mjs', '_core/proofs/mcp-proof.mjs'];
    const gone = ['_core/build.mjs', '_core/smoke.mjs', '_core/visual.mjs', '_core/validate.mjs', '_core/kit.mjs'];
    const out = { newOk: 0, oldOk: 0, newCount: paths.length, oldCount: gone.length };
    for (const p of paths) if (await st(p) === 200) out.newOk += 1;
    for (const p of gone) if (await st(p) === 200) out.oldOk += 1;
    const data = await (await fetch('_core/atlas.data.js', { cache: 'no-store' })).text();
    out.oldRef = data.includes('_core/smoke.mjs') || data.includes('_core/build.mjs') || data.includes('_core/visual.mjs');
    return out;
  });
  if (g290.newOk !== g290.newCount || g290.oldOk !== 0 || g290.oldRef) { failures += 1; console.log('FAIL scripts-regroup-290: ' + JSON.stringify(g290)); }
}
// 2.94: robots.txt and sitemap.xml live under ai/ and are served at the root URLs by _redirects.
{
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const c294 = await page.evaluate(async () => {
    const st = async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); return { ok: r.ok, status: r.status, text: r.ok ? await r.text() : '' }; } catch (e) { return { ok: false, status: 0, text: '' }; } };
    const rAi = await st('ai/robots.txt'); const sAi = await st('ai/sitemap.xml'); const red = await st('_redirects');
    const rRoot = await st('robots.txt'); const sRoot = await st('sitemap.xml');
    return { aiR: rAi.status, aiS: sAi.status, red: red.status, redRules: red.text.includes('/robots.txt /ai/robots.txt 200') && red.text.includes('/sitemap.xml /ai/sitemap.xml 200'), rootR: rRoot.status, rootRText: rRoot.text.includes('Sitemap:'), rootS: sRoot.status, rootSLocs: (sRoot.text.match(/<loc>/g) || []).length, same: rRoot.text === rAi.text && sRoot.text === sAi.text };
  });
  if (c294.aiR !== 200 || c294.aiS !== 200 || c294.red !== 200 || !c294.redRules || c294.rootR !== 200 || !c294.rootRText || c294.rootS !== 200 || c294.rootSLocs < 130 || !c294.same) { failures += 1; console.log('FAIL crawler-ai-294: ' + JSON.stringify(c294)); }
}
// 2.97: the Build with AI agents section lists the MCP tools from the server manifest, never a typed sentence.
{
  await page.goto('about:blank');
  await page.goto(base + '#get-started', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const m297 = await page.evaluate(() => {
    const sec = document.getElementById('ds-mcp');
    if (!sec) return { sec: false };
    const table = sec.parentElement.querySelector('table');
    const rows = table ? [...table.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td code').textContent.trim()) : [];
    const labels = table ? [...table.querySelectorAll('tbody tr')].map((tr) => tr.querySelectorAll('td')[1].textContent.trim().length) : [];
    const txt = sec.parentElement.textContent;
    return { sec: true, rows, empties: labels.filter((n) => n < 15).length, prompts: /Prompts:/.test(txt), tools: (window.ATLAS_DATA.mcp || {}).tools.map((t) => t.name), promptsData: (window.ATLAS_DATA.mcp || {}).prompts.map((p) => p.name), typed: /Ten tools:/.test(txt) };
  });
  const want = ['atlas_info', 'atlas_search', 'atlas_list_components', 'atlas_get_component', 'atlas_list_tokens', 'atlas_get_token', 'atlas_get_foundation', 'atlas_get_rules', 'atlas_scaffold_page', 'atlas_validate_html'];
  if (!m297.sec || m297.rows.length !== want.length || m297.rows.join(',') !== want.join(',') || m297.tools.join(',') !== want.join(',') || m297.empties || !m297.prompts || m297.promptsData.length !== 2 || m297.typed) { failures += 1; console.log('FAIL mcp-page-297: ' + JSON.stringify(m297)); }
}
// 2.98: the Live components stage shows the markup it mounts, and it follows every pick and group switch.
{
  await page.setViewportSize({ width: 1280, height: 950 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(320);
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const read = async (id) => {
    await page.evaluate((cid) => {
      const groups = [...document.querySelectorAll('[data-tray-group]')].map((b) => b.dataset.trayGroup);
      for (const g of groups) {
        document.querySelector('[data-tray-group="' + g + '"]').click();
        const b = document.querySelector('[data-tray="' + cid + '"]');
        if (b) { b.click(); return; }
      }
    }, id);
    await page.waitForTimeout(160);
    return page.evaluate(() => {
      const d = document.getElementById('ds-tray-code'), code = d && d.querySelector('code');
      const D = window.ATLAS_DATA, st = document.getElementById('ds-tray-stage');
      return { has: !!d, summary: d ? d.querySelector('summary').textContent.trim() : '', text: code ? code.textContent : '', stage: st.children.length, link: document.getElementById('ds-tray-link').getAttribute('href') };
    });
  };
  const cases = [['button', 'button'], ['text-field', 'text-field'], ['card', 'card'], ['dialog', 'dialog']];
  for (const [id, spec] of cases) {
    const r = await read(id);
    const exp = await page.evaluate((name) => { const D = window.ATLAS_DATA; const sp = D.specs.find((x) => x.name === name); const ex = sp.examples[0] ? sp.examples[0].html : ''; return ex.replace(/\s+/g, ' ').trim(); }, spec);
    const got = norm(r.text);
    if (!r.has || r.summary !== 'Markup' || !got || got !== exp || !r.stage || r.link !== '#c/' + spec) { failures += 1; console.log('FAIL tray-markup-298: ' + id + ' ' + JSON.stringify({ has: r.has, summary: r.summary, same: got === exp, gotLen: got.length, expLen: exp.length, stage: r.stage, link: r.link })); break; }
  }
  // the disclosure opens and the copy button sits inside it
  const filled = await page.evaluate(() => {
    const d = document.getElementById('ds-tray-code');
    if (!d) return { ok: false };
    d.open = true;
    const pre = d.querySelector('pre'), btn = d.querySelector('[data-copyblock]');
    const r = pre.getBoundingClientRect();
    return { ok: true, open: d.open, h: Math.round(r.height), btn: !!btn, label: btn ? btn.textContent.trim() : '', overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (!filled.ok || !filled.open || filled.h < 20 || !filled.btn || filled.label !== 'Copy' || filled.overflow > 0) { failures += 1; console.log('FAIL tray-markup-open-298: ' + JSON.stringify(filled)); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
// 2.99: Live components example selector walks every example and updates the stage and markup.
{
  await page.setViewportSize({ width: 1280, height: 950 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(320);
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const a = await page.evaluate(() => { const w = document.getElementById('ds-tray-example-wrap'), s = document.getElementById('ds-tray-example'); return { hidden: w.hidden, options: s.options.length, value: s.value, meta: document.getElementById('ds-tray-meta').textContent, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
  const exp3 = await page.evaluate(() => { const sp = window.ATLAS_DATA.specs.find((x) => x.name === 'button'); return sp.examples[3].html.replace(/\s+/g, ' ').trim(); });
  await page.selectOption('#ds-tray-example', '3');
  await page.waitForTimeout(260);
  const b = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'), code = document.querySelector('#ds-tray-code code'); return { stage: st.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 0), stageHtml: st.innerHTML, code: code ? code.textContent : '', meta: document.getElementById('ds-tray-meta').textContent, value: document.getElementById('ds-tray-example').value, mounted: st.children.length > 0 }; });
  if (a.hidden || a.options !== 9 || a.value !== '0' || !/example 1 of 9/.test(a.meta) || a.overflow > 0 || b.value !== '3' || !/example 4 of 9/.test(b.meta) || !b.mounted || norm(b.code) !== exp3) { failures += 1; console.log('FAIL example-switch-299: ' + JSON.stringify({ a, b: { value: b.value, meta: b.meta, mounted: b.mounted, same: norm(b.code) === exp3 } })); }
  // a single-example component hides the selector; the choice is remembered when coming back
  await page.evaluate(() => { document.querySelector('[data-tray="show-more"]') && document.querySelector('[data-tray="show-more"]').click(); });
  if (await page.evaluate(() => !document.querySelector('[data-tray="show-more"]'))) {
    await page.evaluate(() => { const gs = [...document.querySelectorAll('[data-tray-group]')].map((x) => x.dataset.trayGroup); for (const g of gs) { document.querySelector('[data-tray-group="' + g + '"]').click(); if (document.querySelector('[data-tray="show-more"]')) { document.querySelector('[data-tray="show-more"]').click(); break; } } });
  }
  await page.waitForTimeout(180);
  const c = await page.evaluate(() => { const w = document.getElementById('ds-tray-example-wrap'); return { hidden: w.hidden, meta: document.getElementById('ds-tray-meta').textContent }; });
  await page.evaluate(() => { document.querySelector('[data-tray-group="forms"]').click(); });
  await page.waitForTimeout(160);
  await page.evaluate(() => { const b = document.querySelector('[data-tray="button"]'); if (b) b.click(); });
  await page.waitForTimeout(200);
  const d = await page.evaluate(() => ({ value: document.getElementById('ds-tray-example').value, hidden: document.getElementById('ds-tray-example-wrap').hidden, meta: document.getElementById('ds-tray-meta').textContent }));
  if (c.hidden || !/example 1 of 2/.test(c.meta) || d.hidden || d.value !== '3' || !/example 4 of 9/.test(d.meta)) { failures += 1; console.log('FAIL example-memory-299: ' + JSON.stringify({ c, d })); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
// 3.00: phone tray layout and the Markup Copy above the code (not over it).
{
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(350);
  await page.selectOption('#ds-tray-select', 'card');
  await page.waitForTimeout(240);
  await page.evaluate(() => { const d = document.getElementById('ds-tray-code'); if (d) d.open = true; });
  await page.waitForTimeout(200);
  const m300 = await page.evaluate(() => {
    const tray = document.querySelector('.ds-tray');
    const sel = document.getElementById('ds-tray-example');
    const sep = tray.querySelector('.ds-tray-sep');
    const controls = tray.querySelector('.ds-tray-controls');
    const btn = tray.querySelector('.ds-tray-code .ds-codeblock-copy');
    const pre = tray.querySelector('.ds-tray-code pre');
    const br = btn.getBoundingClientRect(), pr = pre.getBoundingClientRect();
    const sr = sel.getBoundingClientRect(); return { sep: sep ? getComputedStyle(sep).display : 'missing', just: getComputedStyle(controls).justifyContent, selW: Math.round(sr.width), selRight: Math.round(sr.right), above: br.bottom <= pr.top + 1, overlap: Math.max(0, br.bottom - pr.top), preH: Math.round(pr.height), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (m300.sep !== 'none' || !/start/.test(m300.just) || m300.selW < 160 || m300.selRight > 382 || !m300.above || m300.preH < 30 || m300.overflow > 0) { failures += 1; console.log('FAIL tray-mobile-300: ' + JSON.stringify(m300)); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
// 3.01: at 1280 the stage header (summary, Example picker, density, Light/Dark) sits on one row.
{
  await page.setViewportSize({ width: 1280, height: 950 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(320);
  const h301 = await page.evaluate(() => {
    const info = document.querySelector('.ds-tray-info'), ctr = document.querySelector('.ds-tray-controls'), head = document.querySelector('.ds-tray-head'), sel = document.getElementById('ds-tray-example');
    const a = info.getBoundingClientRect(), b = ctr.getBoundingClientRect(), h = head.getBoundingClientRect(), sr = sel.getBoundingClientRect();
    return { centreDiff: Math.round(Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2)), headH: Math.round(h.height), selW: Math.round(sr.width), infoRight: Math.round(a.right), ctrLeft: Math.round(b.left), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (h301.centreDiff > 8 || h301.headH > 86 || h301.selW > 232 || h301.infoRight > h301.ctrLeft + 2 || h301.overflow > 0) { failures += 1; console.log('FAIL tray-head-row-301: ' + JSON.stringify(h301)); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(150);
await page.keyboard.press('/');
const slashFocus = await page.evaluate(() => document.activeElement && document.activeElement.id);
if (slashFocus !== 'ds-filter') { failures += 1; console.log('FAIL search-slash: focus on ' + slashFocus); }
await page.type('#ds-filter', 'calendar');
await page.waitForTimeout(100);
const filtered = await page.evaluate(() => ({ open: !document.getElementById('ds-search-results').hidden, links: document.querySelectorAll('#ds-search-body a[href]').length, status: document.getElementById('ds-filter-status').textContent }));
if (!filtered.open || !filtered.links || filtered.links > 12 || !/match/.test(filtered.status)) { failures += 1; console.log('FAIL search-inline: ' + JSON.stringify(filtered)); }
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(60);
const arrowFocus = await page.evaluate(() => document.activeElement && document.activeElement.className);
if (!/ds-search-item/.test(arrowFocus || '')) { failures += 1; console.log('FAIL search-arrows: ' + arrowFocus); }
await page.keyboard.press('Escape');
await page.waitForTimeout(60);
const escState = await page.evaluate(() => ({ hidden: document.getElementById('ds-search-results').hidden, focus: document.activeElement && document.activeElement.id }));
if (!escState.hidden || escState.focus !== 'ds-filter') { failures += 1; console.log('FAIL search-close: ' + JSON.stringify(escState)); }
await page.fill('#ds-filter', 'calendar');
await page.waitForTimeout(80);
await page.evaluate(() => document.querySelector('main').click());
await page.waitForTimeout(60);
if (!(await page.evaluate(() => document.getElementById('ds-search-results').hidden))) { failures += 1; console.log('FAIL search-outside: clicking outside did not close the results'); }
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}#overview`, { waitUntil: 'load' });
await page.waitForTimeout(120);
const narrow = await page.evaluate(() => {
  const h = document.querySelector('header.ds-top');
  const links = [...h.querySelectorAll('.ds-nav-link')];
  const t = document.getElementById('ds-search-toggle').getBoundingClientRect();
  const hero = document.querySelector('.ds-hero'); const stats = hero && hero.querySelector('.ds-stats'); const copy = hero && hero.querySelector('.ds-hero-copy');
  return { count: links.length, visible: links.filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height >= 24; }).length, toggle: t.width >= 24 && t.height >= 24, closed: document.getElementById('ds-search').hidden, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, statsBelow: !!(stats && copy && stats.getBoundingClientRect().top >= copy.getBoundingClientRect().bottom - 1) };
});
if (narrow.count !== 4 || narrow.visible !== 4 || !narrow.toggle || !narrow.closed || narrow.overflow > 0 || !narrow.statsBelow) { failures += 1; console.log('FAIL header-narrow: ' + JSON.stringify(narrow)); }
await page.click('#ds-search-toggle');
await page.waitForTimeout(80);
const narrowOpen = await page.evaluate(() => ({ open: !document.getElementById('ds-search').hidden, search: document.getElementById('ds-filter').getBoundingClientRect().width, focus: document.activeElement && document.activeElement.id, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
if (!narrowOpen.open || narrowOpen.search < 100 || narrowOpen.focus !== 'ds-filter' || narrowOpen.overflow > 0) { failures += 1; console.log('FAIL header-narrow-search: ' + JSON.stringify(narrowOpen)); }
await page.setViewportSize({ width: 1280, height: 900 });

// 3.04: the Overview header blends with the page like Foundations and Components: one shared transparent header on every route.
{
  const snapHeader = () => page.evaluate(() => {
    const top = document.querySelector('header.ds-top'), cs = getComputedStyle(top), tr = top.getBoundingClientRect();
    const inner = document.querySelector('.ds-top-inner'), ci = getComputedStyle(inner);
    const nav = document.getElementById('ds-nav'), cn = getComputedStyle(nav), nr = nav.getBoundingClientRect();
    const tog = document.getElementById('ds-search-toggle'), ct = getComputedStyle(tog);
    return {
      bg: cs.backgroundColor, bgImg: cs.backgroundImage, border: cs.borderBottomWidth, shadow: cs.boxShadow,
      h: Math.round(tr.height), pad: ci.padding, navBg: cn.backgroundColor, navBorder: cn.borderTopWidth, navRadius: cn.borderTopLeftRadius, navPad: cn.paddingTop, navH: Math.round(nr.height),
      togBg: ct.backgroundColor, togBorder: ct.borderTopWidth, togRadius: ct.borderTopLeftRadius,
      headBottom: Math.round(tr.bottom), mainTop: Math.round(document.getElementById('ds-main').getBoundingClientRect().top),
    };
  });
  const clearC = (v) => v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
  const blend = [];
  for (const w of [390, 768, 1280]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const th of ['light', 'dark']) {
      const shots = {};
      for (const route of ['overview', 'foundations', 'components']) {
        await page.goto('about:blank');
        await page.goto(base + '#' + route, { waitUntil: 'load' });
        await page.mouse.move(0, 0);
        await page.waitForTimeout(180);
        await page.evaluate((theme) => document.documentElement.setAttribute('data-theme', theme), th);
        await page.waitForTimeout(80);
        shots[route] = await snapHeader();
      }
      const ref = shots.foundations;
      const styleKeys = ['bg', 'bgImg', 'border', 'shadow', 'pad', 'navBg', 'navBorder', 'navRadius', 'navPad', 'navH', 'togBg', 'togBorder', 'togRadius'];
      for (const route of ['overview', 'foundations', 'components']) {
        const s = shots[route];
        const sameStyle = styleKeys.every((k) => s[k] === ref[k]);
        // At 390 the Overview wordmark is hidden (display none), so its header is one wordmark row shorter on phones; everywhere else the heights match.
        const hOk = s.h === ref.h; // 3.20: the wordmark shows on Overview at every width (G6), so heights match
        if (!clearC(s.bg) || s.bgImg !== 'none' || s.border !== '0px' || s.shadow !== 'none' || s.headBottom !== s.mainTop || !sameStyle || !hOk) blend.push(w + '/' + th + '/' + route + ':' + JSON.stringify(s));
      }
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  if (blend.length) { failures += 1; console.log('FAIL header-blend-304: ' + blend.join(' | ')); }
}

// 3.05: a dialog shown open as a static preview sits inside its example, not floating over the page below.
{
  const problems = [];
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('about:blank');
    await page.goto(base + '#c/dialog', { waitUntil: 'load' });
    await page.waitForTimeout(180);
    const r = await page.evaluate(() => {
      const ex = [...document.querySelectorAll('.ds-example')].find((e) => /shown open for preview/i.test(e.querySelector('.ds-ex-head h3')?.textContent || ''));
      if (!ex) return { missing: true };
      const prev = ex.querySelector('.ds-preview');
      const pr = prev.getBoundingClientRect(), er = ex.getBoundingClientRect();
      const dialogs = [...prev.querySelectorAll('dialog.atlas-dialog[open]')].map((d) => {
        const b = d.getBoundingClientRect(), cs = getComputedStyle(d);
        return { pos: cs.position, modal: d.matches(':modal'), insideB: b.bottom <= pr.bottom + 1, insideR: b.right <= pr.right + 1, insideL: b.left >= pr.left - 1, h: Math.round(b.height), w: Math.round(b.width), bottom: Math.round(b.bottom) };
      });
      const next = ex.nextElementSibling, nr = next ? next.getBoundingClientRect() : null;
      const panel = ex.closest('.atlas-tabs__panel'), pnr = panel ? panel.getBoundingClientRect() : null;
      return { count: dialogs.length, dialogs, prevH: Math.round(pr.height), exBottom: Math.round(er.bottom), nextTag: next ? next.tagName : '', nextTop: nr ? Math.round(nr.top) : null, panelBottom: pnr ? Math.round(pnr.bottom) : null };
    });
    if (r.missing) problems.push(w + ': the shown-open preview example is missing');
    else {
      if (r.count < 2) problems.push(w + ': expected two open preview dialogs, saw ' + r.count);
      for (const d of r.dialogs) {
        if (d.modal || d.pos !== 'static' || !d.insideB || !d.insideR || !d.insideL || d.h < 60 || d.w < 200) problems.push(w + ': dialog ' + JSON.stringify(d));
        if (d.bottom > r.exBottom + 1) problems.push(w + ': dialog paints past its example (' + d.bottom + ' > ' + r.exBottom + ')');
      }
      if (r.nextTop != null) { if (r.exBottom > r.nextTop + 1) problems.push(w + ': example overlaps the next block (' + r.exBottom + ' > ' + r.nextTop + ')'); } else if (r.panelBottom == null || r.exBottom > r.panelBottom + 1) problems.push(w + ': example overflows its panel (' + r.exBottom + ' > ' + r.panelBottom + ')');
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  if (problems.length) { failures += 1; console.log('FAIL dialog-open-preview-305: ' + problems.join(' | ')); }
}
// 3.06: the cta-band examples each keep their own heading id, referenced by their own section.
{
  const problems = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#c/cta-band', { waitUntil: 'load' });
  await page.waitForTimeout(180);
  const r = await page.evaluate(() => {
    const exs = [...document.querySelectorAll('#cpanel-preview .ds-example')];
    return exs.map((ex) => {
      const prev = ex.querySelector('.ds-preview');
      const section = prev ? prev.querySelector('.atlas-cta-band') : null;
      const id = section ? section.getAttribute('aria-labelledby') : null;
      const target = id ? document.getElementById(id) : null;
      return { id, heads: section ? [...section.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.id) : [], inExample: !!(target && prev && prev.contains(target)), count: id ? document.querySelectorAll('[id="' + id + '"]').length : 0 };
    });
  });
  if (r.length < 2) problems.push('expected the cta-band examples, saw ' + r.length);
  const seen = new Set();
  for (const e of r) {
    if (!e.id || e.count !== 1 || !e.inExample || !e.heads.includes(e.id)) problems.push(JSON.stringify(e));
    if (seen.has(e.id)) problems.push('shared id ' + e.id);
    seen.add(e.id);
  }
  if (problems.length) { failures += 1; console.log('FAIL cta-band-ids-306: ' + problems.join(' | ')); }
}
// 3.07: in dark theme every inline code chip on the code-block page keeps WCAG AA 4.5:1 contrast.
{
  const problems = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#c/code-block', { waitUntil: 'load' });
  await page.waitForTimeout(180);
  await page.evaluate(() => { try { localStorage.setItem('atlas:prefs', JSON.stringify({ theme: 'dark' })); } catch (e) {} });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(220);
  const r = await page.evaluate(() => {
    const lum = (str) => { const m = String(str).match(/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/); if (!m) return null; const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(+m[1]) + 0.7152 * f(+m[2]) + 0.0722 * f(+m[3]); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); if (x == null || y == null) return 0; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const transparent = (c) => !c || c === 'transparent' || /rgba\(0,\s*0,\s*0,\s*0\)/.test(c);
    const theme = document.documentElement.getAttribute('data-theme');
    const chips = [...document.querySelectorAll('.atlas-code-inline')].map((el) => {
      const cs = getComputedStyle(el);
      let bg = cs.backgroundColor; let p = el.parentElement;
      while (transparent(bg) && p) { bg = getComputedStyle(p).backgroundColor; p = p.parentElement; }
      const role = (/atlas-code-(comment|punctuation|keyword|string|number|function|type|variable|constant)/.exec(el.className) || [])[1] || '';
      return { role, text: el.textContent.trim().slice(0, 40), cls: el.className, fg: cs.color, bg, ratio: ratio(cs.color, bg) };
    });
    return { theme, chips };
  });
  if (r.theme !== 'dark') problems.push('theme is ' + r.theme);
  const roles = r.chips.filter((c) => c.role);
  if (roles.length < 3) problems.push('expected inline code chips with syntax roles, saw ' + JSON.stringify(r.chips.map((c) => c.cls)));
  for (const c of r.chips) if (c.ratio + 1e-9 < 4.5) problems.push((c.role || 'plain') + ' ' + c.text + ' is ' + c.ratio.toFixed(2) + ':1 (' + c.fg + ' on ' + c.bg + ')');
  if (problems.length) { failures += 1; console.log('FAIL code-inline-dark-307: ' + problems.join(' | ')); }
  await page.evaluate(() => { try { localStorage.removeItem('atlas:prefs'); } catch (e) {} });
}
// 3.08: a link inside a Live components tray example never changes the route; the tray keeps the example on screen.
{
  const problems = [];
  for (const [group, id, href] of [['navigation', 'footer', '#privacy'], ['display', 'card', '#quarterly-report']]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(base + '#overview', { waitUntil: 'load' });
    await page.waitForTimeout(180);
    await page.evaluate((g) => { const b = document.querySelector('[data-tray-group="' + g + '"]'); if (b) b.click(); }, group);
    await page.waitForTimeout(120);
    await page.evaluate((i) => { const b = document.querySelector('[data-tray="' + i + '"]'); if (b) b.click(); }, id);
    await page.waitForTimeout(220);
    const pre = await page.evaluate(() => { const st = document.getElementById('ds-tray-stage'); const a = st && st.querySelector('a[href^="#"]'); return a ? a.getAttribute('href') : null; });
    if (pre !== href) { problems.push(id + ': expected a tray link to ' + href + ', saw ' + pre); continue; }
    await page.evaluate(() => { const a = document.querySelector('#ds-tray-stage a[href^="#"]'); if (a) a.click(); });
    await page.waitForTimeout(260);
    const post = await page.evaluate(() => ({ hash: location.hash, notice: !!document.querySelector('.ds-notice'), mounted: document.querySelectorAll('#ds-tray-stage > *').length }));
    if (post.hash !== '#overview' || post.notice || !post.mounted) problems.push(id + ': ' + JSON.stringify(post));
  }
  if (problems.length) { failures += 1; console.log('FAIL tray-link-308: ' + problems.join(' | ')); }
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(120);
}
// 3.08: an embedded iframe in Media shows a visible focus ring on its frame when focused (Chromium does not match :focus-visible on iframes).
{
  const problems = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + '#c/media', { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const pre = await page.evaluate(() => {
    const f = document.querySelector('.ds-preview iframe');
    if (!f) return { missing: true };
    document.body.focus();
    return { before: getComputedStyle(f.closest('.atlas-media__frame')).outlineStyle };
  });
  let reached = pre.missing ? false : false;
  for (let i = 0; i < 70 && !pre.missing; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement && document.activeElement.tagName === 'IFRAME')) { reached = true; break; }
  }
  if (reached) await page.waitForTimeout(80);
  const mid = reached ? await page.evaluate(() => {
    const f = document.querySelector('.ds-preview iframe');
    const frame = f.closest('.atlas-media__frame');
    const cs = getComputedStyle(frame);
    return { style: cs.outlineStyle, width: cs.outlineWidth, mark: frame.hasAttribute('data-atlas-embed-focus') };
  }) : null;
  if (reached) { await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(80); }
  const after = reached ? await page.evaluate(() => {
    const f = document.querySelector('.ds-preview iframe');
    const frame = f.closest('.atlas-media__frame');
    return { style: getComputedStyle(frame).outlineStyle, mark: frame.hasAttribute('data-atlas-embed-focus') };
  }) : null;
  const r = { missing: pre.missing, reached, before: pre.before, mid, after };
  r.ring = !!(mid && mid.style !== 'none' && parseFloat(mid.width) >= 1 && mid.mark);
  if (r.missing) problems.push('no iframe in the Media examples');
  else if (!r.reached) problems.push('the iframe could not be reached with Tab');
  else {
    if (!r.ring) problems.push('iframe frame has no focus outline: ' + JSON.stringify(r));
    if (r.before !== 'none' || (r.after && (r.after.style !== 'none' || r.after.mark))) problems.push('frame outline is not cleared: ' + JSON.stringify(r));
  }
  if (problems.length) { failures += 1; console.log('FAIL media-iframe-focus-308: ' + problems.join(' | ')); }
}
// 3.09: every docs table scroll region is a uniquely named landmark (axe best-practice landmark-unique).
{
  const problems = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#c/button', { waitUntil: 'load' });
  await page.waitForTimeout(220);
  await page.click('#ctab-specs');
  await page.waitForTimeout(160);
  const r = await page.evaluate(() => [...document.querySelectorAll('#ds-main .atlas-table-wrap.ds-scroll')].map((el) => ({ label: el.getAttribute('aria-label') || '', prev: (() => { let p = null; for (const h of document.querySelectorAll('#ds-main h1,#ds-main h2,#ds-main h3,#ds-main h4,#ds-main h5')) if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) p = h; return p ? p.textContent.trim() : ''; })() })));
  if (r.length < 3) problems.push('expected the docs tables on #c/button, saw ' + r.length);
  const seen = new Set();
  for (const t of r) {
    if (!t.label) problems.push('unnamed table region');
    else if (seen.has(t.label)) problems.push('duplicate label ' + t.label);
    else if (t.prev && t.label !== t.prev && !t.label.startsWith(t.prev)) problems.push('label "' + t.label + '" does not name its section "' + t.prev + '"');
    if (t.label) seen.add(t.label);
  }
  if (problems.length) { failures += 1; console.log('FAIL table-regions-309: ' + problems.join(' | ')); }
}
// 3.11: the layout breakpoint example marks the active row with a valid aria-current="true" (was an empty value).
{
  const problems = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#layout', { waitUntil: 'load' });
  await page.waitForTimeout(250);
  const r = await page.evaluate(() => [...document.querySelectorAll('[data-fx-bps] li')].map((el) => ({ bp: el.dataset.bp, cur: el.getAttribute('aria-current') })));
  const marked = r.filter((x) => x.cur !== null);
  if (r.length < 5) problems.push('expected 5 breakpoint rows, saw ' + r.length);
  if (marked.length !== 1) problems.push('expected exactly one row with aria-current, saw ' + JSON.stringify(marked));
  else if (marked[0].cur !== 'true') problems.push('aria-current value is ' + JSON.stringify(marked[0].cur) + ', expected "true"');
  else if (marked[0].bp !== 'xl') problems.push('active breakpoint at 1280 is ' + marked[0].bp + ', expected xl');
  if (problems.length) { failures += 1; console.log('FAIL layout-current-311: ' + problems.join(' | ')); }
}

// 3.20: the owner's 14 items: Foundations count matches the Foundations page, no raw backticks on Overview,
// card descriptions clamp to 3 lines with 16px body and 20px titles, MCP tool names stay whole, step code
// wraps instead of clipping, one control shape and fill, lighter tray and code bars, search ranks an exact
// name first, components are alphabetical, the table example is client-sorted, the Overview wordmark shows,
// and at 390 the header nav and tray controls keep to clean single rows.
{
  const problems = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(320);
  const ov = await page.evaluate(() => {
    const stats = [...document.querySelectorAll('.ds-stats .atlas-stat')].map((el) => ({ label: el.querySelector('.atlas-stat__label').textContent.trim(), value: el.querySelector('.atlas-stat__value').textContent.trim() }));
    const text = document.getElementById('ds-main').innerText;
    const cards = [...document.querySelectorAll('.ds-links .ds-card')].slice(0, 40).map((c) => {
      const p = c.querySelector('p'), h = c.querySelector('h2,h3');
      const cs = p ? getComputedStyle(p) : null, hs = h ? getComputedStyle(h) : null;
      return { clamp: cs ? String(cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp')) : '', font: cs ? cs.fontSize : '', lines: p ? Math.round(p.getBoundingClientRect().height / parseFloat(cs.lineHeight)) : 0, title: hs ? parseFloat(hs.fontSize) : 0 };
    });
    const toolCodes = [...document.querySelectorAll('.ds-tablewrap code')].map((c) => { const cs = getComputedStyle(c); const rg = document.createRange(); rg.selectNodeContents(c); return { text: c.textContent, wrap: cs.overflowWrap, lines: new Set([...rg.getClientRects()].map((r) => Math.round(r.top))).size }; });
    const steps = [...document.querySelectorAll('.ds-step .ds-codeblock pre')].map((pre) => ({ clipped: pre.scrollWidth > pre.clientWidth + 1, wrapped: getComputedStyle(pre).whiteSpace }));
    const feats = document.querySelector('.ds-feats').getBoundingClientRect().width;
    const sections = [...document.querySelectorAll('.ds-steps, .ds-flow')].map((el) => Math.round(el.getBoundingClientRect().width));
    const trayBorder = parseFloat(getComputedStyle(document.querySelector('.ds-tray')).borderTopWidth);
    const pickBorder = parseFloat(getComputedStyle(document.querySelector('.ds-tray-pick')).borderTopWidth);
    const selBg = getComputedStyle(document.querySelector('.ds-tray-pick[aria-pressed="true"]')).backgroundColor;
    const brand = document.querySelector('header .ds-brand');
    const bcs = getComputedStyle(brand), br = brand.getBoundingClientRect();
    return { stats, backticks: /`/.test(text), cards, toolCodes, steps, feats: Math.round(feats), sections, trayBorder, pickBorder, selBg, brandShown: bcs.visibility !== 'hidden' && bcs.display !== 'none' && br.width > 0 };
  });
  const foundStat = ov.stats.find((s) => s.label === 'Foundations');
  const wantFound = D.guides.pages.foundations.length;
  if (!foundStat || foundStat.value !== String(wantFound)) problems.push('Foundations stat ' + JSON.stringify(foundStat) + ', expected ' + wantFound);
  if (ov.backticks) problems.push('raw backtick on Overview');
  await page.goto(base + '#components', { waitUntil: 'load' });
  await page.waitForTimeout(260);
  const cards320 = await page.evaluate(() => [...document.querySelectorAll('.ds-links > a > .atlas-card')].slice(0, 40).map((c) => {
    const p = c.querySelector(':scope > .atlas-card__content .atlas-card__body p'), h = c.querySelector(':scope > .atlas-card__content .atlas-card__title');
    const cs = p ? getComputedStyle(p) : null, hs = h ? getComputedStyle(h) : null;
    return { clamp: cs ? String(cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp')) : '', font: cs ? cs.fontSize : '', clip: p ? p.scrollHeight > p.clientHeight + 1 : true, disp: cs ? cs.display : '', len: p ? p.textContent.trim().length : 0, title: hs ? parseFloat(hs.fontSize) : 0 };
  }));
  if (!cards320.length || cards320.some((c) => (c.clamp !== 'none' && c.clamp !== '') || c.font !== '16px' || c.title !== 20 || c.clip || c.disp === 'none' || c.len >= 80)) problems.push('cards ' + JSON.stringify(cards320.slice(0, 4)));
  await page.goto(base + '#get-started', { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const mcpCodes = await page.evaluate(() => [...document.querySelectorAll('.ds-tablewrap code')].map((c) => { const cs = getComputedStyle(c); const rg = document.createRange(); rg.selectNodeContents(c); return { text: c.textContent, wrap: cs.overflowWrap, lines: new Set([...rg.getClientRects()].map((r) => Math.round(r.top))).size }; }));
  if (!mcpCodes.length || mcpCodes.some((c) => c.wrap !== 'normal' || c.lines > 1)) problems.push('mcp tool names ' + JSON.stringify(mcpCodes.slice(0, 3)));
  if (ov.steps.some((s) => s.clipped)) problems.push('clipped step code ' + JSON.stringify(ov.steps));
  if (ov.sections.some((w) => Math.abs(w - ov.feats) > 2)) problems.push('section widths ' + JSON.stringify({ sections: ov.sections, feats: ov.feats }));
  if (ov.trayBorder !== 0 || ov.pickBorder !== 0 || ov.selBg === 'rgba(0, 0, 0, 0)') problems.push('tray chrome ' + JSON.stringify({ trayBorder: ov.trayBorder, pickBorder: ov.pickBorder, selBg: ov.selBg }));
  if (!ov.brandShown) problems.push('overview wordmark hidden');
  await page.click('#ds-search-toggle');
  await page.fill('#ds-filter', 'dialog');
  await page.waitForTimeout(140);
  const hits = await page.evaluate(() => [...document.querySelectorAll('#ds-search-body .ds-search-item span:first-child')].slice(0, 3).map((s) => s.textContent.trim()));
  if (hits[0] !== 'Dialog' || hits[1] !== 'Alert dialog') problems.push('search dialog order ' + JSON.stringify(hits));
  await page.keyboard.press('Escape');
  await page.goto(base + '#components', { waitUntil: 'load' });
  await page.waitForTimeout(260);
  const comps = await page.evaluate(() => { const out = []; let cur = null; for (const el of document.querySelectorAll('#ds-main > h2, #ds-main > .ds-links')) { if (el.tagName === 'H2') { cur = { group: el.textContent.trim(), names: [] }; out.push(cur); } else if (cur) cur.names = [...el.querySelectorAll(':scope > a > .atlas-card > .atlas-card__content .atlas-card__title')].map((h) => h.textContent.trim()); } return out; });
  const allComps = [].concat(...comps.map((g) => g.names));
  if (!comps.length || allComps.length !== 116 || comps.some((g) => JSON.stringify(g.names) !== JSON.stringify([...g.names].sort((a, b) => a.localeCompare(b))))) problems.push('components order ' + JSON.stringify(comps.map((g) => g.names.slice(0, 3))));
  await page.goto(base + '#c/table', { waitUntil: 'load' });
  await page.waitForTimeout(260);
  const tbl = await page.evaluate(() => { const t = document.querySelector('.ds-preview table'); const cap = t && t.querySelector('caption'); const rows = t ? [...t.querySelectorAll('tbody tr')].map((r) => r.querySelector('th').textContent.trim()) : []; return { cap: cap ? cap.textContent : '', rows }; });
  if (!/sorted by client/i.test(tbl.cap) || JSON.stringify(tbl.rows) !== JSON.stringify([...tbl.rows].sort((a, b) => a.localeCompare(b)))) problems.push('table example 01 ' + JSON.stringify(tbl));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(320);
  const narrow = await page.evaluate(() => {
    const links = [...document.querySelectorAll('#ds-nav .ds-nav-link')].map((a) => a.getBoundingClientRect());
    const groups = [...document.querySelectorAll('.ds-tray-group')].map((b) => b.getBoundingClientRect());
    const dens = document.querySelector('.ds-tray-density').getBoundingClientRect();
    const thm = document.querySelector('.ds-tray-theme[aria-label="Preview theme"]').getBoundingClientRect();
    return { navOneRow: links.length === 4 && links.every((r) => Math.abs(r.top - links[0].top) <= 1), groupsOneRow: groups.length >= 5 && groups.every((r) => Math.abs(r.top - groups[0].top) <= 1), densityRow: dens.bottom <= thm.top + 1, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (!narrow.navOneRow) problems.push('390 nav wraps');
  if (!narrow.groupsOneRow || !narrow.densityRow || narrow.overflow > 0) problems.push('390 tray ' + JSON.stringify(narrow));
  if (problems.length) { failures += 1; console.log('FAIL site-320: ' + problems.join(' | ')); }
}

// 3.32 V18-V24: component and foundation cards are padded, centred, inside their frame and never blank;
// no word splits mid-word at 1280/390/320; every card shows one plain sentence under 80 characters in
// full; Radius shows real corners; Code tab is indented and Copy sits above the code; Specs sections
// share one gap; Accessibility cards are one short line with tables collapsed to 6 rows; demo keys
// are obvious placeholders.
{
  const problems = [];
  const cardVisible = (canvas) => [...canvas.querySelectorAll('*')].some((el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0 && (el.textContent.trim() || el.tagName === 'svg' || el.tagName === 'IMG' || el.tagName === 'INPUT' || el.tagName === 'HR' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || cs.borderTopWidth !== '0px' || cs.boxShadow !== 'none'); });
  for (const w of [1280, 390, 320]) {
    await page.setViewportSize({ width: w, height: w === 1280 ? 900 : 844 });
    await page.goto(base + '#components', { waitUntil: 'load' });
    await page.waitForTimeout(520);
    const comp = await page.evaluate((visibleSrc) => {
      const visible = eval('(' + visibleSrc + ')');
      const cards = [...document.querySelectorAll('.ds-links > a')];
      const out = { n: cards.length, blank: [], out: [], mids: [], desc: [], min: 9 };
      for (const a of cards) {
        const root = a.querySelector(':scope > article'); if (!root) { out.blank.push('?'); continue; }
        const name = (root.querySelector(':scope > .atlas-card__content .atlas-card__title') || {}).textContent || '?';
        const media = root.querySelector(':scope > .ds-card-media'); const fit = media && media.querySelector('.ds-card-fit'); const canvas = fit && fit.querySelector('.ds-card-canvas');
        if (!media || !fit || !canvas) { out.blank.push(name); continue; }
        const mr = media.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
        if (cr.width > mr.width + 2 || cr.height > mr.height + 2) out.out.push(name);
        if (!visible(canvas)) out.blank.push(name);
        const sc = parseFloat((canvas.style.transform.match(/scale\(([\d.]+)\)/) || [0, 1])[1]);
        if (sc < out.min) out.min = sc;
        const walker = document.createTreeWalker(canvas, NodeFilter.SHOW_TEXT);
        let tn;
        while ((tn = walker.nextNode())) {
          if (!tn.nodeValue || !tn.nodeValue.trim()) continue;
          const el = tn.parentElement; if (!el) continue;
          const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          const r0 = el.getBoundingClientRect(); if (r0.width < 1 || r0.height < 1) continue;
          const re = /\S+/g; let m;
          while ((m = re.exec(tn.nodeValue))) {
            if (m[0].length < 2) continue;
            const rg = document.createRange(); rg.setStart(tn, m.index); rg.setEnd(tn, m.index + m[0].length);
            if ([...rg.getClientRects()].filter((x) => x.width > 0.5 && x.height > 0.5).length > 1) { out.mids.push(name + ':' + m[0]); break; }
          }
          if (out.mids.length > 12) break;
        }
        const body = root.querySelector(':scope > .atlas-card__content .atlas-card__body p');
        if (body) { const cs = getComputedStyle(body); const txt = body.textContent.trim(); const clamp = String(cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp')); if (txt.length >= 80 || clamp !== 'none' || cs.display === 'none' || body.scrollHeight > body.clientHeight + 1) out.desc.push(name + ':' + txt.length + ':' + clamp); }
      }
      return out;
    }, cardVisible.toString());
    if (comp.n !== 116) problems.push(w + ' component cards ' + comp.n);
    if (comp.blank.length) problems.push(w + ' blank cards ' + JSON.stringify(comp.blank.slice(0, 5)));
    if (comp.out.length) problems.push(w + ' preview out of frame ' + JSON.stringify(comp.out.slice(0, 5)));
    if (comp.mids.length) problems.push(w + ' split words ' + JSON.stringify(comp.mids.slice(0, 5)));
    if (comp.desc.length) problems.push(w + ' card descriptions ' + JSON.stringify(comp.desc.slice(0, 5)));
    if (comp.min < 0.06) problems.push(w + ' preview collapsed ' + comp.min);
    await page.goto(base + '#foundations', { waitUntil: 'load' });
    await page.waitForTimeout(420);
    const found = await page.evaluate((visibleSrc) => {
      const visible = eval('(' + visibleSrc + ')');
      const cards = [...document.querySelectorAll('.ds-links > a')];
      const out = { n: cards.length, blank: [], desc: [], radii: [] };
      for (const a of cards) {
        const root = a.querySelector(':scope > article'); if (!root) continue;
        const name = (root.querySelector(':scope > .atlas-card__content .atlas-card__title') || {}).textContent || '?';
        const canvas = root.querySelector(':scope > .ds-card-media .ds-card-canvas');
        if (!canvas || !visible(canvas)) { out.blank.push(name); continue; }
        if (name === 'Radius') out.radii = [...new Set([...canvas.querySelectorAll('span span')].map((sp) => { const cs = getComputedStyle(sp); const r = sp.getBoundingClientRect(); return cs.borderTopLeftRadius + ':' + (Math.min(r.width, r.height) >= 8); }))];
        const body = root.querySelector(':scope > .atlas-card__content .atlas-card__body p');
        if (body) { const cs = getComputedStyle(body); const txt = body.textContent.trim(); if (txt.length >= 80 || cs.webkitLineClamp !== 'none' || body.scrollHeight > body.clientHeight + 1) out.desc.push(name); }
      }
      return out;
    }, cardVisible.toString());
    if (found.n !== 14) problems.push(w + ' foundation cards ' + found.n);
    if (found.blank.length) problems.push(w + ' foundation blanks ' + JSON.stringify(found.blank.slice(0, 4)));
    if (found.desc.length) problems.push(w + ' foundation descriptions ' + JSON.stringify(found.desc.slice(0, 4)));
    if (new Set(found.radii.map((x) => x.split(':')[0])).size < 4 || found.radii.some((x) => !x.endsWith('true'))) problems.push(w + ' Radius preview ' + JSON.stringify(found.radii));
    await page.goto(base + '#c/button', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.click('#ctab-code');
    await page.waitForTimeout(160);
    const code = await page.evaluate(() => {
      const blocks = [...document.querySelectorAll('#cpanel-code .ds-codeblock')];
      const out = { n: blocks.length, overlap: 0, indented: 0 };
      for (const b of blocks) {
        const btn = b.querySelector('.ds-codeblock-copy'), pre = b.querySelector('pre'); if (!btn || !pre) continue;
        const br = btn.getBoundingClientRect(), pr = pre.getBoundingClientRect();
        if (!(br.bottom <= pr.top + 0.5 || br.top >= pr.bottom || br.right <= pr.left || br.left >= pr.right)) out.overlap += 1;
        const t = pre.textContent; if (t.includes('\n') && /\n\s+</.test(t)) out.indented += 1;
      }
      return out;
    });
    if (!code.n || code.overlap || !code.indented) problems.push(w + ' code tab ' + JSON.stringify(code));
    await page.click('#ctab-specs');
    await page.waitForTimeout(160);
    const specs = await page.evaluate(() => {
      const root = document.getElementById('cpanel-specs'); const kids = [...root.children].filter((el) => el.offsetParent !== null);
      const gaps = []; for (let i = 1; i < kids.length; i += 1) gaps.push(Math.round(kids[i].getBoundingClientRect().top - kids[i - 1].getBoundingClientRect().bottom));
      return { n: kids.length, min: Math.min(...gaps), max: Math.max(...gaps), desc: [...root.querySelectorAll('p')].some((p) => p.textContent.includes('data-variant')) };
    });
    if (specs.n < 5 || specs.min < 16 || specs.max - specs.min > 1 || !specs.desc) problems.push(w + ' specs spacing ' + JSON.stringify(specs));
    await page.goto(base + '#accessibility', { waitUntil: 'load' });
    await page.waitForTimeout(420);
    const acc = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.ds-a11y-card')];
      const wraps = [...document.querySelectorAll('.atlas-table-wrap')];
      return {
        h: document.documentElement.scrollHeight, cards: cards.length, mores: document.querySelectorAll('.ds-a11y-card [data-more]').length,
        longCard: cards.filter((c) => { const p = c.querySelector('p:last-of-type'); return !p || p.textContent.trim().length >= 80 || p.scrollHeight > p.clientHeight + 1; }).length,
        tables: wraps.map((wr) => ({ collapsed: wr.hasAttribute('data-rows-collapsed'), visible: [...wr.querySelectorAll('tbody tr')].filter((r) => getComputedStyle(r).display !== 'none').length, total: wr.querySelectorAll('tbody tr').length, btn: !!(wr.nextElementSibling && !wr.nextElementSibling.hidden && /Show all/.test(wr.nextElementSibling.textContent)) })),
      };
    });
    if (acc.cards !== 8 || acc.mores || acc.longCard) problems.push(w + ' accessibility cards ' + JSON.stringify({ cards: acc.cards, mores: acc.mores, longCard: acc.longCard }));
    if (acc.tables.length < 3 || acc.tables.some((t) => !t.collapsed || t.visible !== 6 || !t.btn || t.total <= 6)) problems.push(w + ' accessibility tables ' + JSON.stringify(acc.tables));
    if (w === 1280) {
      if (acc.h >= 5000) problems.push(w + ' accessibility height ' + acc.h);
      await page.click('.ds-showall');
      await page.waitForTimeout(120);
      const shown = await page.evaluate(() => { const wr = document.querySelector('.atlas-table-wrap'); return [...wr.querySelectorAll('tbody tr')].filter((r) => getComputedStyle(r).display !== 'none').length; });
      if (shown <= 6) problems.push(w + ' Show all did not expand ' + shown);
    }
    if (w === 390 && acc.h >= 4200) problems.push(w + ' accessibility height ' + acc.h);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + '#c/copy-button', { waitUntil: 'load' });
  await page.waitForTimeout(320);
  const key = await page.evaluate(() => { const text = document.documentElement.textContent; const dump = JSON.stringify(window.ATLAS_DATA && window.ATLAS_DATA.specs); const re = /\b(?:ak|sk|pk|rk)_(?:live|test)_[A-Za-z0-9]+/; return { page: re.test(text), data: re.test(dump), example: /example-key-1234/.test(text) }; });
  if (key.page || key.data || !key.example) problems.push('demo key ' + JSON.stringify(key));
  if (problems.length) { failures += 1; console.log('FAIL site-332: ' + problems.join(' | ')); }
}
// 3.21: distribution and machine surface: /llms.txt and /llms-full.txt served at the root, Cloudflare _headers
// with CORS for the kit and immutable caching for version-pinned trees, each release published at its own
// /v<version>/_core/ copy (v3.20 unchanged, v3.21 current), and the MIT LICENSE in the repo.
{
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(220);
  const c321 = await page.evaluate(async () => {
    const st = async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); return { ok: r.ok, status: r.status, text: r.ok ? await r.text() : '' }; } catch (e) { return { ok: false, status: 0, text: '' }; } };
    const version = (window.Atlas && window.Atlas.version) || '';
    const llms = await st('llms.txt'), full = await st('llms-full.txt');
    const aiLlms = await st('ai/llms.txt'), aiFull = await st('ai/llms-full.txt');
    const headers = await st('_headers');
    const lic = await st('LICENSE');
    const pinCss = await st(`v${version}/_core/atlas.css`), pinJs = await st(`v${version}/_core/atlas.js`);
    const curCss = await st('_core/atlas.css'), curJs = await st('_core/atlas.js');
    const oldJs = await st('v3.20/_core/atlas.js');
    return {
      version, llmsRoot: llms.status, llmsFull: full.status, llmsSame: llms.text === aiLlms.text, fullSame: full.text === aiFull.text,
      headers: headers.status, headersText: headers.text, lic: lic.status,
      licMit: /^MIT License/.test(lic.text) && lic.text.includes('Copyright (c) 2026 Tabish Kumri'),
      pinCss: pinCss.status, pinJs: pinJs.status, pinCssSame: pinCss.text === curCss.text, pinJsSame: pinJs.text === curJs.text,
      oldJs: oldJs.status, oldVersion: (oldJs.text.match(/const version = '([^']+)'/) || [])[1] || '',
    };
  });
  const p321 = [];
  if (c321.llmsRoot !== 200 || c321.llmsFull !== 200 || !c321.llmsSame || !c321.fullSame) p321.push('root llms ' + JSON.stringify({ llms: c321.llmsRoot, full: c321.llmsFull, same: c321.llmsSame, fullSame: c321.fullSame }));
  if (c321.headers !== 200) p321.push('_headers not served');
  for (const block of ['/_core/*\n  Access-Control-Allow-Origin: *', '/_external/*\n  Access-Control-Allow-Origin: *', '/ai/*\n  Access-Control-Allow-Origin: *', `/v${c321.version}/_core/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=31536000, immutable`]) if (!c321.headersText.includes(block)) p321.push('_headers missing ' + block.split('\n')[0]);
  if (c321.lic !== 200 || !c321.licMit) p321.push('LICENSE missing or not MIT (Copyright (c) 2026 Tabish Kumri)');
  if (c321.pinCss !== 200 || c321.pinJs !== 200 || !c321.pinCssSame || !c321.pinJsSame) p321.push(`version pin ${c321.version} ` + JSON.stringify({ css: c321.pinCss, js: c321.pinJs, cssSame: c321.pinCssSame, jsSame: c321.pinJsSame }));
  if (c321.oldJs !== 200 || c321.oldVersion !== '3.20') p321.push('v3.20 pin ' + JSON.stringify({ st: c321.oldJs, v: c321.oldVersion }));
  if (p321.length) { failures += 1; console.log('FAIL dist-321: ' + p321.join(' | ')); }
}
// 3.22: header search sits in the top menu right after Accessibility and opens the field in place
// (5s idle collapse until typing, Escape and outside click collapse, '/' opens), and the whole page sits
// on one solid background colour from header to footer (no header tint, gradient or glow behind the hero).
{
  const p322 = [];
  const clearC = (v) => v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(220);
  const place = await page.evaluate(() => {
    const nav = document.getElementById('ds-nav');
    const acc = [...nav.querySelectorAll('.ds-nav-link')].find((a) => a.textContent.trim() === 'Accessibility');
    const tog = document.getElementById('ds-search-toggle'), form = document.getElementById('ds-search'), res = document.getElementById('ds-search-results');
    const tg = getComputedStyle(tog);
    return {
      inNav: !!tog.closest('#ds-nav'), afterAcc: !!(acc && (acc.compareDocumentPosition(tog) & Node.DOCUMENT_POSITION_FOLLOWING)),
      togBg: tg.backgroundColor, togBorder: parseFloat(tg.borderTopWidth), togRadius: parseFloat(tg.borderTopLeftRadius),
      fieldInNav: !!form.closest('#ds-nav') && form.hidden, resPage: res.parentElement === document.body && res.hidden,
    };
  });
  if (!place.inNav || !place.afterAcc || !clearC(place.togBg) || place.togBorder !== 0 || place.togRadius < 8 || !place.fieldInNav || !place.resPage) p322.push('place ' + JSON.stringify(place));
  await page.click('#ds-search-toggle');
  await page.waitForTimeout(100);
  const openInPlace = await page.evaluate(() => {
    const tog = document.getElementById('ds-search-toggle'), form = document.getElementById('ds-search');
    const tr = tog.getBoundingClientRect();
    return { open: !form.hidden, focus: document.activeElement && document.activeElement.id, expanded: tog.getAttribute('aria-expanded'), togHidden: tog.hidden, inNav: !!form.closest('#ds-nav'), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, inRow: (() => { const fr = form.getBoundingClientRect(), nr = document.getElementById('ds-nav').getBoundingClientRect(); return fr.top >= nr.top - 1 && fr.bottom <= nr.bottom + 1 && fr.left >= nr.left - 1 && fr.right <= nr.right + 1; })() };
  });
  if (!openInPlace.open || openInPlace.focus !== 'ds-filter' || openInPlace.expanded !== 'true' || !openInPlace.togHidden || !openInPlace.inNav || !openInPlace.inRow || openInPlace.overflow > 0) p322.push('open ' + JSON.stringify(openInPlace));
  await page.waitForTimeout(5450);
  const idle = await page.evaluate(() => ({ closed: document.getElementById('ds-search').hidden, toggleBack: !document.getElementById('ds-search-toggle').hidden, expanded: document.getElementById('ds-search-toggle').getAttribute('aria-expanded') }));
  if (!idle.closed || !idle.toggleBack || idle.expanded !== 'false') p322.push('idle collapse ' + JSON.stringify(idle));
  await page.click('#ds-search-toggle');
  await page.waitForTimeout(80);
  await page.type('#ds-filter', 'calendar');
  await page.waitForTimeout(5600);
  const typed = await page.evaluate(() => {
    const form = document.getElementById('ds-search'), res = document.getElementById('ds-search-results'), inp = document.getElementById('ds-filter');
    const fr = form.getBoundingClientRect(), rr = res.getBoundingClientRect();
    return { open: !form.hidden, results: !res.hidden, value: inp.value, under: Math.abs(rr.left - fr.left) <= 8 && Math.abs(rr.top - (fr.bottom + 4)) <= 8, hrefs: res.querySelectorAll('a[href]').length };
  });
  if (!typed.open || !typed.results || typed.value !== 'calendar' || !typed.under || !typed.hrefs) p322.push('stays open after typing ' + JSON.stringify(typed));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  const esc1 = await page.evaluate(() => ({ resultsHidden: document.getElementById('ds-search-results').hidden, fieldOpen: !document.getElementById('ds-search').hidden, focus: document.activeElement && document.activeElement.id }));
  if (!esc1.resultsHidden || !esc1.fieldOpen || esc1.focus !== 'ds-filter') p322.push('esc results ' + JSON.stringify(esc1));
  await page.evaluate(() => { const i = document.getElementById('ds-filter'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(60);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  const esc2 = await page.evaluate(() => ({ fieldClosed: document.getElementById('ds-search').hidden, toggleBack: !document.getElementById('ds-search-toggle').hidden, focus: document.activeElement && document.activeElement.id, value: document.getElementById('ds-filter').value }));
  if (!esc2.fieldClosed || !esc2.toggleBack || esc2.focus !== 'ds-search-toggle' || esc2.value !== '') p322.push('esc collapse ' + JSON.stringify(esc2));
  await page.keyboard.press('/');
  await page.waitForTimeout(80);
  const slash = await page.evaluate(() => ({ open: !document.getElementById('ds-search').hidden, focus: document.activeElement && document.activeElement.id }));
  if (!slash.open || slash.focus !== 'ds-filter') p322.push('slash ' + JSON.stringify(slash));
  await page.evaluate(() => document.querySelector('main').click());
  await page.waitForTimeout(80);
  if (!(await page.evaluate(() => document.getElementById('ds-search').hidden))) p322.push('outside click did not collapse the search');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(180);
  const narrow322 = await page.evaluate(() => {
    const links = [...document.querySelectorAll('#ds-nav .ds-nav-link')].map((el) => el.getBoundingClientRect());
    const tog = document.getElementById('ds-search-toggle').getBoundingClientRect();
    const brand = document.querySelector('.ds-brand').getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    return { links: links.length, oneRow: links.length === 4 && links.every((r) => Math.abs(r.top - links[0].top) <= 1), inside: links.every((r) => r.left >= -1 && r.right <= vw + 1 && r.height >= 24), toggle: tog.width >= 24 && tog.height >= 24 && tog.left >= -1 && tog.right <= vw + 1, brandRow: Math.abs((tog.top + tog.bottom) / 2 - (brand.top + brand.bottom) / 2) <= 6, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (!narrow322.oneRow || !narrow322.inside || !narrow322.toggle || !narrow322.brandRow || narrow322.overflow > 0) p322.push('390 nav ' + JSON.stringify(narrow322));
  await page.click('#ds-search-toggle');
  await page.waitForTimeout(120);
  const narrowOpen322 = await page.evaluate(() => ({ open: !document.getElementById('ds-search').hidden, w: Math.round(document.getElementById('ds-filter').getBoundingClientRect().width), focus: document.activeElement && document.activeElement.id, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  if (!narrowOpen322.open || narrowOpen322.w < 100 || narrowOpen322.focus !== 'ds-filter' || narrowOpen322.overflow > 0) p322.push('390 open ' + JSON.stringify(narrowOpen322));
  const solid = [];
  for (const w of [390, 1280]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const th of ['light', 'dark']) {
      for (const route of ['overview', 'foundations']) {
        await page.goto('about:blank');
        await page.goto(base + '#' + route, { waitUntil: 'load' });
        await page.waitForTimeout(160);
        await page.evaluate((theme) => document.documentElement.setAttribute('data-theme', theme), th);
        await page.waitForTimeout(60);
        const bg = await page.evaluate(() => {
          const body = getComputedStyle(document.body), before = getComputedStyle(document.body, '::before');
          const top = document.querySelector('header.ds-top'), ct = getComputedStyle(top);
          const hero = document.querySelector('.ds-hero'), ch = hero ? getComputedStyle(hero) : null;
          const heroBefore = hero ? getComputedStyle(hero, '::before') : null;
          const main = document.getElementById('ds-main'), cm = getComputedStyle(main);
          return {
            bodyBg: body.backgroundColor, bodyImg: body.backgroundImage, beforeBg: before.backgroundImage,
            topBg: ct.backgroundColor, topImg: ct.backgroundImage, topBorder: ct.borderBottomWidth,
            mainBg: cm.backgroundColor, heroBg: ch ? ch.backgroundColor : 'rgba(0, 0, 0, 0)', heroImg: ch ? ch.backgroundImage : 'none', heroBorder: ch ? ch.borderBottomWidth : '0px', heroBlur: ch ? (ch.backdropFilter || 'none') : 'none',
            heroBefore: heroBefore ? (heroBefore.backgroundImage !== 'none' && heroBefore.content !== 'none') : false,
          };
        });
        const clear = (v) => v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
        const ok = (bg.beforeBg === 'none' || clear(bg.beforeBg)) && clear(bg.topBg) && bg.topImg === 'none' && bg.topBorder === '0px' && clear(bg.mainBg) && clear(bg.heroBg) && bg.heroImg === 'none' && bg.heroBorder === '0px' && bg.heroBlur === 'none' && !bg.heroBefore;
        if (!ok) solid.push(w + '/' + th + '/' + route + ':' + JSON.stringify(bg));
      }
    }
  }
  if (solid.length) p322.push('solid background ' + solid.join(' | '));
  if (p322.length) { failures += 1; console.log('FAIL site-322: ' + p322.join(' | ')); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
// 3.23: at 320px every menu item and the search icon stay on screen with no sideways scroll, the search
// opens in place; Quick start on Overview carries the version-pinned asset URLs.
{
  const p323 = [];
  await page.setViewportSize({ width: 384, height: 800 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(180);
  const m384 = await page.evaluate(() => {
    const links = [...document.querySelectorAll('#ds-nav .ds-nav-link')].map((el) => el.getBoundingClientRect());
    const tog = document.getElementById('ds-search-toggle').getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    return { oneRow: links.length === 4 && links.every((r) => Math.abs(r.top - links[0].top) <= 1), inside: links.every((r) => r.left >= -1 && r.right <= vw + 1), toggle: tog.width >= 24 && tog.height >= 24 && tog.left >= -1 && tog.right <= vw + 1, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (!m384.oneRow || !m384.inside || !m384.toggle || m384.overflow > 0) p323.push('384 nav ' + JSON.stringify(m384));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(180);
  const m320 = await page.evaluate(() => {
    const links = [...document.querySelectorAll('#ds-nav .ds-nav-link')].map((el) => el.getBoundingClientRect());
    const tog = document.getElementById('ds-search-toggle').getBoundingClientRect();
    const brand = document.querySelector('.ds-brand').getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    return { count: links.length, inside: links.length === 4 && links.every((r) => r.left >= -1 && r.right <= vw + 1 && r.width > 30 && r.height >= 24), toggle: tog.width >= 24 && tog.height >= 24 && tog.left >= -1 && tog.right <= vw + 1, brandRow: Math.abs((tog.top + tog.bottom) / 2 - (brand.top + brand.bottom) / 2) <= 8, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (m320.count !== 4 || !m320.inside || !m320.toggle || !m320.brandRow || m320.overflow > 0) p323.push('320 nav ' + JSON.stringify(m320));
  await page.click('#ds-search-toggle');
  await page.waitForTimeout(120);
  const m320open = await page.evaluate(() => ({ open: !document.getElementById('ds-search').hidden, w: Math.round(document.getElementById('ds-filter').getBoundingClientRect().width), focus: document.activeElement && document.activeElement.id, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, togHidden: document.getElementById('ds-search-toggle').hidden }));
  if (!m320open.open || m320open.w < 100 || m320open.focus !== 'ds-filter' || !m320open.togHidden || m320open.overflow > 0) p323.push('320 open ' + JSON.stringify(m320open));
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#get-started', { waitUntil: 'load' });
  await page.waitForTimeout(200);
  const qs = await page.evaluate(() => {
    const h = document.getElementById('ds-quick-start');
    if (!h) return { missing: true };
    let blk = h.nextElementSibling;
    while (blk && !blk.classList.contains('ds-codeblock')) blk = blk.nextElementSibling;
    const sec = blk ? blk.querySelector('code') : null;
    const txt = sec ? sec.textContent : '';
    const v = (window.Atlas && window.Atlas.version) || '';
    return { h: h.textContent.trim(), css: txt.indexOf('/v' + v + '/_core/atlas.css') >= 0, js: txt.indexOf('/v' + v + '/_core/atlas.js') >= 0, skip: txt.indexOf('atlas-skip-link') >= 0, copy: !!(blk && blk.querySelector('[data-copyblock]')) };
  });
  if (qs.missing || qs.h !== 'Quick start' || !qs.css || !qs.js || !qs.skip || !qs.copy) p323.push('quick start ' + JSON.stringify(qs));
  if (p323.length) { failures += 1; console.log('FAIL site-323: ' + p323.join(' | ')); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
// 3.24: V12 Quick start shows the real version; V13 the live preview follows the site theme; V14 one
// Quick start section; V15 token names stay on one line; V16 Foundations breadcrumb level; V17 long
// tables collapse to 6 rows on phones with Show all.
{
  const p324 = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('about:blank');
  await page.goto(base + '#get-started', { waitUntil: 'load' });
  await page.waitForTimeout(250);
  const v324over = await page.evaluate(() => {
    const ver = (window.Atlas && window.Atlas.version) || '';
    const h = document.getElementById('ds-quick-start');
    const heads = [...document.querySelectorAll('#ds-main h2')].map((x) => x.textContent.trim());
    const qsP = h ? [...h.parentNode.querySelectorAll('p')].find((p) => p.textContent.includes('Pin the version')) : null;
    const mainText = document.getElementById('ds-main').textContent;
    return { ver, literal: /D\.version/.test(mainText), pinned: qsP ? qsP.textContent.includes('/v' + ver + '/_core/') : false, twoSteps: heads.includes('Start in two steps'), quick: heads.filter((t) => t === 'Quick start').length };
  });
  if (!v324over.ver || v324over.literal || !v324over.pinned || v324over.twoSteps || v324over.quick !== 1) p324.push('get-started ' + JSON.stringify(v324over));
  await page.goto('about:blank');
  await page.goto(base + '#overview', { waitUntil: 'load' });
  await page.waitForTimeout(240);
  const themeOf = () => page.evaluate(() => { const st = document.getElementById('ds-tray-stage'), cs = getComputedStyle(st); const m = cs.backgroundColor.match(/[\d.]+/g) || []; const lum = m.length >= 3 ? (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 : 0; return { attr: st.getAttribute('data-theme'), lum: +lum.toFixed(2) }; });
  await page.click('.ds-foot [data-site-theme="dark"]');
  await page.waitForTimeout(250);
  const darkTray = await themeOf();
  await page.click('.ds-foot [data-site-theme="light"]');
  await page.waitForTimeout(250);
  const lightTray = await themeOf();
  await page.click('.ds-foot [data-site-theme="auto"]');
  await page.waitForTimeout(150);
  if (darkTray.attr !== 'dark' || darkTray.lum > 0.35 || lightTray.attr !== 'light' || lightTray.lum < 0.6) p324.push('tray-theme ' + JSON.stringify({ darkTray, lightTray }));
  await page.goto('about:blank');
  await page.goto(base + '#colors', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const v324tok = await page.evaluate(() => { let wrapped = 0, sample = ''; const codes = document.querySelectorAll('#ds-main .atlas-table td code'); for (const c of codes) { const lines = new Set([...c.getClientRects()].map((r) => Math.round(r.top))).size; if (lines > 1 && !/\s/.test(c.textContent)) { wrapped++; if (!sample) sample = c.textContent; } } return { wrapped, sample, codes: codes.length }; });
  if (v324tok.wrapped || v324tok.codes < 50) p324.push('tokens ' + JSON.stringify(v324tok));
  const crumb = await page.evaluate(() => [...document.querySelectorAll('.ds-crumb .atlas-breadcrumb__item')].map((x) => x.textContent.trim()).join(' > '));
  if (crumb !== 'Atlas Design > Foundations > Semantic colours') p324.push('crumb ' + crumb);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('about:blank');
  await page.goto(base + '#colors', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const v324m = await page.evaluate(() => {
    const pageH = document.documentElement.scrollHeight;
    const collapsed = document.querySelectorAll('.ds-main .atlas-table-wrap[data-rows-collapsed]').length;
    const btn = document.querySelector('.ds-main .ds-showall');
    const visibleRows = btn ? [...btn.previousElementSibling.querySelectorAll('tbody tr')].filter((r) => r.getClientRects().length).length : -1;
    return { pageH, collapsed, btn: btn ? btn.textContent.trim() : '', visibleRows, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  if (!v324m.collapsed || v324m.visibleRows !== 6 || !/Show all/.test(v324m.btn) || v324m.pageH > 14000 || v324m.overflow > 0) p324.push('mobile ' + JSON.stringify(v324m));
  await page.evaluate(() => { const b = document.querySelector('.ds-main .ds-showall'); if (b) b.click(); });
  await page.waitForTimeout(150);
  const v324exp = await page.evaluate(() => { const b = document.querySelector('.ds-main .ds-showall'); const wrap = b ? b.previousElementSibling : null; return { expanded: b ? b.getAttribute('aria-expanded') : '', rows: wrap ? wrap.querySelectorAll('tbody tr').length : 0, collapsed: wrap ? wrap.hasAttribute('data-rows-collapsed') : null }; });
  if (v324exp.expanded !== 'true' || v324exp.collapsed !== false || v324exp.rows < 7) p324.push('showall ' + JSON.stringify(v324exp));
  if (p324.length) { failures += 1; console.log('FAIL site-324: ' + p324.join(' | ')); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
// 3.28 (V15): no token name or value in any token table breaks across lines at desktop or phone widths.
{
  const p328 = [];
  for (const w of [1316, 390, 320]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('about:blank');
    await page.goto(base + '#colors', { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const lines = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size; };
      const els = [...document.querySelectorAll('#ds-main .atlas-table td code, #ds-main .atlas-table td span')].filter((e) => e.children.length === 0 && !/\s/.test(e.textContent.trim()) && e.textContent.trim().length > 5);
      const bad = els.filter((e) => lines(e) > 1);
      return { total: els.length, wrapped: bad.length, sample: bad.slice(0, 2).map((e) => e.textContent), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    if (r.wrapped || r.total < 300 || r.overflow > 0) p328.push(w + ':' + JSON.stringify(r));
  }
  if (p328.length) { failures += 1; console.log('FAIL site-328: ' + p328.join(' | ')); }
  await page.setViewportSize({ width: 1280, height: 900 });
}
await browser.close();
server.close();

if (failures) {
  console.log(`\n${failures} of ${routes.length} routes reported a problem in ${browserName}.`);
  process.exit(1);
}
console.log(`${routes.length} routes x ${widths.length} width${widths.length > 1 ? 's' : ''} loaded clean in ${browserName}: no console errors, no page errors, every route rendered${widths.length > 1 ? ', no sideways scroll, no target under 24px' : ''}.`);
