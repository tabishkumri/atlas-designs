#!/usr/bin/env node
/**
 * Headless primitives proof (1.54.0). Mounts every Atlas.headless controller on plain semantic HTML
 * (no stylesheet, no classes) in Chromium, Firefox and WebKit and asserts keyboard, ARIA, state,
 * events, idempotency, teardown and that no class or style is added. Reduced motion is emulated for
 * every engine to show the controllers do not depend on animation. Any console or page error fails
 * the engine.
 *
 *   node _core/headless-proof.mjs
 *   node _core/headless-proof.mjs --browser webkit
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const playwright = await import('playwright').catch(() => null);
if (!playwright) { console.error('Playwright is not installed.'); process.exit(2); }

const FIXTURE = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Atlas headless proof</title></head>
<body>
<div id="hl">
<button id="dlg-open" type="button">Open dialog</button>
<div id="dlg" role="dialog" aria-label="Confirm changes" hidden>
  <button id="dlg-first" type="button">First</button>
  <input id="dlg-field" aria-label="Name">
  <button id="dlg-last" type="button">Last</button>
</div>

<button id="menu-trigger" type="button">Actions</button>
<ul id="menu" role="menu" aria-label="Row actions" hidden>
  <li role="menuitem" id="mi-1">Save changes</li>
  <li role="menuitem" id="mi-2">Duplicate</li>
  <li role="menuitem" id="mi-3">Delete</li>
  <li role="menuitem" id="mi-4" aria-disabled="true">Archive</li>
  <li role="menuitem" id="mi-5">Settings</li>
</ul>

<div id="tabs" role="tablist" aria-label="Sections">
  <button type="button" role="tab" id="tab-1" aria-controls="panel-1" aria-selected="true">First</button>
  <button type="button" role="tab" id="tab-2" aria-controls="panel-2" tabindex="-1">Second</button>
  <button type="button" role="tab" id="tab-3" aria-controls="panel-3" tabindex="-1">Third</button>
</div>
<div id="panel-1" role="tabpanel" aria-labelledby="tab-1">One</div>
<div id="panel-2" role="tabpanel" aria-labelledby="tab-2" hidden>Two</div>
<div id="panel-3" role="tabpanel" aria-labelledby="tab-3" hidden>Three</div>

<div id="listbox" role="listbox" aria-label="Fruit">
  <div role="option" id="op-a">Apple</div>
  <div role="option" id="op-b">Banana</div>
  <div role="option" id="op-c">Blueberry</div>
  <div role="option" id="op-d">Cherry</div>
</div>

<label for="combo">City</label>
<input id="combo" type="text" role="combobox" aria-expanded="false" aria-controls="combo-list" autocomplete="off">
<div id="combo-list" role="listbox" aria-label="Cities" hidden>
  <div role="option" id="c-1">Mumbai</div>
  <div role="option" id="c-2">Berlin</div>
  <div role="option" id="c-3">Bengaluru</div>
  <div role="option" id="c-4">Boston</div>
</div>

<button id="sw" type="button" role="switch" aria-checked="false" aria-label="Notifications">Notifications</button>
<div id="sw3">Dark mode</div>
<input id="chk" type="checkbox" aria-label="Accept terms">

<button id="tip-trigger" type="button" aria-describedby="tip-hint">Info</button>
<span id="tip-hint">Hint text</span>
<div id="tip" role="tooltip">Hello tooltip</div>

<div id="trap">
  <button id="trap-a" type="button">A</button>
  <button id="trap-b" type="button">B</button>
</div>
<button id="outside" type="button">Outside</button>
</div>
<script src="/_core/atlas.js"></script>
</body>
</html>`;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2',
};
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (rel === '/__headless.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(FIXTURE); return; }
  const file = path.join(root, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/__headless.html`;

const argEngine = (() => { const i = process.argv.indexOf('--browser'); return i > -1 ? process.argv[i + 1] : null; })();
const engines = argEngine ? [argEngine] : ['chromium', 'firefox', 'webkit'];
let allOk = true;

for (const engine of engines) {
  const fails = [];
  let checks = 0;
  const check = (cond, msg) => { checks += 1; if (!cond) fails.push(msg); };
  const errors = [];
  const browser = await playwright[engine].launch(process.env.ATLAS_PW_CHANNEL ? { channel: process.env.ATLAS_PW_CHANNEL } : {});
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String((e && e.message) || e)));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => !!(window.Atlas && window.Atlas.headless));

  const id = (sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? (el.id || el.value || '') : null; }, sel);
  const focusId = () => page.evaluate(() => (document.activeElement && (document.activeElement.id || document.activeElement.tagName)) || null);
  const resetEvents = () => page.evaluate(() => { window.__ev.length = 0; });
  const events = () => page.evaluate(() => window.__ev.slice());

  // ---------------------------------------------------------------- mount
  const mounted = await page.evaluate(() => {
    window.__ev = [];
    ['open', 'close', 'select', 'change'].forEach((n) => document.addEventListener('atlas:' + n, (e) => {
      window.__ev.push({ name: n, detail: e.detail || {}, id: (e.target && e.target.id) || null });
    }));
    window.__esc = 0;
    const $ = (s) => document.getElementById(s);
    window.__c = {
      dialog: Atlas.headless.dialog($('dlg'), { trigger: '#dlg-open', initialFocus: '#dlg-first' }),
      menu: Atlas.headless.menu($('menu'), { trigger: '#menu-trigger' }),
      tabs: Atlas.headless.tabs($('tabs')),
      listbox: Atlas.headless.listbox($('listbox')),
      combobox: Atlas.headless.combobox($('combo'), { listbox: '#combo-list' }),
      sw: Atlas.headless.toggle($('sw')),
      swDiv: Atlas.headless.toggle($('sw3')),
      chk: Atlas.headless.toggle($('chk')),
      tooltip: Atlas.headless.tooltip($('tip-trigger'), { tooltip: '#tip' }),
      trap: Atlas.headless.focusTrap($('trap'), { onEscape: () => { window.__esc += 1; } }),
    };
    return Object.keys(window.__c);
  });
  check(mounted.length === 10, `mounted ${mounted.length} controllers, expected 10`);

  const idem = await page.evaluate(() => {
    const same = Atlas.headless.dialog(document.getElementById('dlg')) === window.__c.dialog
      && Atlas.headless.tabs(document.getElementById('tabs')) === window.__c.tabs
      && Atlas.headless.toggle(document.getElementById('sw')) === window.__c.sw
      && Atlas.headless.tooltip(document.getElementById('tip-trigger')) === window.__c.tooltip;
    return { same, open: window.__c.dialog.state.open };
  });
  check(idem.same && idem.open === false, 'mounting the same element and kind twice returned a different controller');

  // ---------------------------------------------------------------- focus trap
  await page.focus('#outside');
  await page.evaluate(() => { window.__c.trap.activate(); });
  let s = await page.evaluate(() => ({ active: window.__c.trap.state.active, focus: document.activeElement.id }));
  check(s.active === true && s.focus === 'trap-a', `focus trap activate focused ${s.focus}, expected the first control`);
  await page.focus('#trap-b');
  await page.keyboard.press('Tab');
  check((await focusId()) === 'trap-a', 'focus trap: Tab on the last control did not wrap to the first');
  await page.keyboard.press('Shift+Tab');
  check((await focusId()) === 'trap-b', 'focus trap: Shift+Tab on the first control did not wrap to the last');
  await page.keyboard.press('Escape');
  check((await page.evaluate(() => window.__esc)) === 1, 'focus trap: Escape did not call onEscape');
  await page.evaluate(() => { window.__c.trap.deactivate(); });
  s = await page.evaluate(() => ({ active: window.__c.trap.state.active, focus: document.activeElement.id }));
  check(s.active === false && s.focus === 'outside', `focus trap deactivate restored focus to ${s.focus}, expected outside`);

  // ---------------------------------------------------------------- dialog
  await resetEvents();
  await page.click('#dlg-open');
  let d = await page.evaluate(() => ({
    hidden: document.getElementById('dlg').hidden,
    role: document.getElementById('dlg').getAttribute('role'),
    modal: document.getElementById('dlg').getAttribute('aria-modal'),
    expanded: document.getElementById('dlg-open').getAttribute('aria-expanded'),
    popup: document.getElementById('dlg-open').getAttribute('aria-haspopup'),
    focus: document.activeElement.id,
    state: window.__c.dialog.state,
    names: window.__ev.map((e) => e.name),
  }));
  check(d.hidden === false && d.state.open === true, 'dialog did not open on its trigger click');
  check(d.role === 'dialog' && d.modal === 'true', `dialog ARIA role/aria-modal wrong (${d.role}/${d.modal})`);
  check(d.expanded === 'true' && d.popup === 'dialog', `dialog trigger aria-expanded/haspopup wrong (${d.expanded}/${d.popup})`);
  check(d.focus === 'dlg-first', `dialog initial focus landed on ${d.focus}`);
  check(d.names.includes('open'), 'dialog open event did not fire');
  await page.focus('#dlg-last');
  await page.keyboard.press('Tab');
  check((await focusId()) === 'dlg-first', 'dialog: Tab on the last control left the dialog');
  await page.keyboard.press('Shift+Tab');
  check((await focusId()) === 'dlg-last', 'dialog: Shift+Tab on the first control left the dialog');
  await resetEvents();
  await page.keyboard.press('Escape');
  d = await page.evaluate(() => ({
    hidden: document.getElementById('dlg').hidden,
    expanded: document.getElementById('dlg-open').getAttribute('aria-expanded'),
    focus: document.activeElement.id,
    state: window.__c.dialog.state,
    ev: window.__ev.slice(),
  }));
  check(d.hidden === true && d.state.open === false && d.state.reason === 'escape', 'dialog did not close on Escape');
  check(d.expanded === 'false', 'dialog trigger aria-expanded stayed true after close');
  check(d.focus === 'dlg-open', `dialog close returned focus to ${d.focus}, expected the trigger`);
  check(d.ev.some((e) => e.name === 'close' && e.detail.reason === 'escape'), 'dialog close event did not carry reason escape');
  await page.click('#dlg-open');
  await page.evaluate(() => { window.__c.dialog.close('action'); });
  d = await page.evaluate(() => window.__c.dialog.state);
  check(d.open === false && d.reason === 'action', 'dialog close(reason) did not record the reason');
  await page.evaluate(() => { window.__c.dialog.destroy(); window.__ev.length = 0; });
  await page.click('#dlg-open');
  d = await page.evaluate(() => ({ hidden: document.getElementById('dlg').hidden, ev: window.__ev.length }));
  check(d.hidden === true && d.ev === 0, 'dialog destroy left the trigger listener attached');

  // ---------------------------------------------------------------- menu
  await resetEvents();
  await page.click('#menu-trigger');
  let m = await page.evaluate(() => ({
    hidden: document.getElementById('menu').hidden,
    expanded: document.getElementById('menu-trigger').getAttribute('aria-expanded'),
    focus: document.activeElement.id,
    tabs: ['mi-1', 'mi-2', 'mi-3', 'mi-4', 'mi-5'].map((x) => document.getElementById(x).getAttribute('tabindex')),
    state: window.__c.menu.state,
    names: window.__ev.map((e) => e.name),
  }));
  check(m.hidden === false && m.state.open === true, 'menu did not open on its trigger click');
  check(m.expanded === 'true', 'menu trigger aria-expanded not true');
  check(m.focus === 'mi-1', `menu initial focus landed on ${m.focus}`);
  check(m.tabs[0] === '0' && m.tabs[1] === '-1' && m.tabs[4] === '-1', `menu roving tabindex wrong (${m.tabs.join(',')})`);
  check(m.state.count === 4 && m.state.active === 0, `menu skipped-item count ${m.state.count}, expected 4`);
  check(m.names.includes('open'), 'menu open event did not fire');
  await page.keyboard.press('ArrowDown');
  check((await focusId()) === 'mi-2', 'menu ArrowDown did not move to the second item');
  m = await page.evaluate(() => ({ a: document.getElementById('mi-2').getAttribute('tabindex'), b: document.getElementById('mi-1').getAttribute('tabindex') }));
  check(m.a === '0' && m.b === '-1', 'menu roving tabindex did not follow ArrowDown');
  await page.keyboard.press('ArrowUp');
  check((await focusId()) === 'mi-1', 'menu ArrowUp did not move back');
  await page.keyboard.press('ArrowUp');
  check((await focusId()) === 'mi-5', 'menu ArrowUp from the first item did not wrap past the disabled item');
  await page.keyboard.press('Home');
  check((await focusId()) === 'mi-1', 'menu Home did not focus the first item');
  await page.keyboard.press('End');
  check((await focusId()) === 'mi-5', 'menu End did not focus the last item');
  await page.keyboard.press('Home');
  await page.keyboard.press('d');
  check((await focusId()) === 'mi-2', 'menu typeahead "d" did not reach Duplicate');
  await page.keyboard.press('e');
  check((await focusId()) === 'mi-3', 'menu typeahead "de" did not refine to Delete');
  await resetEvents();
  await page.keyboard.press('Enter');
  m = await page.evaluate(() => ({
    hidden: document.getElementById('menu').hidden,
    focus: document.activeElement.id,
    state: window.__c.menu.state,
    ev: window.__ev.slice(),
  }));
  check(m.hidden === true && m.state.open === false, 'menu did not close on Enter select');
  check(m.focus === 'menu-trigger', `menu select returned focus to ${m.focus}, expected the trigger`);
  check(m.ev.some((e) => e.name === 'select' && e.detail.value === 'Delete'), 'menu Enter select event or value wrong');
  await page.click('#menu-trigger');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await resetEvents();
  await page.keyboard.press(' ');
  m = await page.evaluate(() => ({ hidden: document.getElementById('menu').hidden, ev: window.__ev.slice() }));
  check(m.hidden === true && m.ev.some((e) => e.name === 'select' && e.detail.value === 'Duplicate'), 'menu Space did not select Duplicate');
  await page.click('#menu-trigger');
  await page.click('#mi-5');
  m = await page.evaluate(() => ({ hidden: document.getElementById('menu').hidden, state: window.__c.menu.state }));
  check(m.hidden === true && m.state.open === false, 'menu item click did not close the menu');
  await page.click('#menu-trigger');
  await resetEvents();
  await page.keyboard.press('Escape');
  m = await page.evaluate(() => ({ hidden: document.getElementById('menu').hidden, focus: document.activeElement.id, ev: window.__ev.slice() }));
  check(m.hidden === true && m.focus === 'menu-trigger' && m.ev.some((e) => e.name === 'close' && e.detail.reason === 'escape'), 'menu Escape did not close and restore focus');
  await page.click('#menu-trigger');
  await page.keyboard.press('Tab');
  check((await page.evaluate(() => document.getElementById('menu').hidden)) === true, 'menu Tab did not close the menu');

  // ---------------------------------------------------------------- tabs
  await resetEvents();
  let t = await page.evaluate(() => ({
    sel: ['tab-1', 'tab-2', 'tab-3'].map((x) => document.getElementById(x).getAttribute('aria-selected')),
    tab: ['tab-1', 'tab-2', 'tab-3'].map((x) => document.getElementById(x).getAttribute('tabindex')),
    hidden: ['panel-1', 'panel-2', 'panel-3'].map((x) => document.getElementById(x).hidden),
    state: window.__c.tabs.state,
    ev: window.__ev.length,
  }));
  check(t.sel[0] === 'true' && t.sel[1] === 'false' && t.sel[2] === 'false', `tabs initial aria-selected wrong (${t.sel.join(',')})`);
  check(t.tab[0] === '0' && t.tab[1] === '-1' && t.tab[2] === '-1', `tabs initial roving tabindex wrong (${t.tab.join(',')})`);
  check(t.hidden[0] === false && t.hidden[1] === true && t.hidden[2] === true, 'tabs initial hidden panels wrong');
  check(t.state.selected === 0 && t.ev === 0, 'tabs mount changed selection or emitted an event');
  await page.focus('#tab-1');
  await page.keyboard.press('ArrowRight');
  t = await page.evaluate(() => ({
    focus: document.activeElement.id,
    sel: ['tab-1', 'tab-2', 'tab-3'].map((x) => document.getElementById(x).getAttribute('aria-selected')),
    tab: ['tab-1', 'tab-2', 'tab-3'].map((x) => document.getElementById(x).getAttribute('tabindex')),
    hidden: ['panel-1', 'panel-2', 'panel-3'].map((x) => document.getElementById(x).hidden),
    ev: window.__ev.slice(),
  }));
  check(t.focus === 'tab-2', 'tabs ArrowRight did not move focus');
  check(t.sel[1] === 'true' && t.sel[0] === 'false', 'tabs ArrowRight did not update aria-selected');
  check(t.tab[1] === '0' && t.tab[0] === '-1', 'tabs ArrowRight did not move roving tabindex');
  check(t.hidden[1] === false && t.hidden[0] === true, 'tabs ArrowRight did not switch the panel');
  check(t.ev.some((e) => e.name === 'change' && e.detail.index === 1), 'tabs change event missing or wrong index');
  await page.keyboard.press('ArrowRight');
  check((await focusId()) === 'tab-3', 'tabs ArrowRight did not reach the third tab');
  await page.keyboard.press('ArrowRight');
  check((await focusId()) === 'tab-1', 'tabs ArrowRight did not wrap to the first tab');
  await page.keyboard.press('ArrowLeft');
  check((await focusId()) === 'tab-3', 'tabs ArrowLeft did not wrap to the last tab');
  await page.keyboard.press('Home');
  check((await focusId()) === 'tab-1', 'tabs Home did not focus the first tab');
  await page.keyboard.press('End');
  check((await focusId()) === 'tab-3', 'tabs End did not focus the last tab');
  await resetEvents();
  await page.evaluate(() => { window.__c.tabs.select('tab-2'); });
  t = await page.evaluate(() => ({
    sel: ['tab-1', 'tab-2', 'tab-3'].map((x) => document.getElementById(x).getAttribute('aria-selected')),
    hidden: ['panel-1', 'panel-2', 'panel-3'].map((x) => document.getElementById(x).hidden),
    state: window.__c.tabs.state,
    ev: window.__ev.slice(),
  }));
  check(t.sel[1] === 'true' && t.hidden[1] === false && t.hidden[0] === true && t.state.selected === 1, 'tabs select(id) wrong');
  check(t.ev.some((e) => e.name === 'change' && e.detail.index === 1), 'tabs select(id) did not emit change');
  await page.click('#tab-1');
  check((await page.evaluate(() => document.getElementById('tab-1').getAttribute('aria-selected'))) === 'true', 'tabs click did not select the tab');

  // ---------------------------------------------------------------- listbox
  await resetEvents();
  let l = await page.evaluate(() => ({
    role: document.getElementById('listbox').getAttribute('role'),
    tabindex: document.getElementById('listbox').getAttribute('tabindex'),
    desc: document.getElementById('listbox').getAttribute('aria-activedescendant'),
    optTabs: ['op-a', 'op-b', 'op-c', 'op-d'].map((x) => document.getElementById(x).getAttribute('tabindex')),
    optRoles: document.querySelectorAll('#listbox [role="option"]').length,
    state: window.__c.listbox.state,
  }));
  check(l.role === 'listbox' && l.tabindex === '0', 'listbox root role or tabindex missing');
  check(l.desc === 'op-a', `listbox initial aria-activedescendant ${l.desc}`);
  check(l.optTabs.every((x) => x === '-1') && l.optRoles === 4, 'listbox options missing role or tabindex -1');
  await page.focus('#listbox');
  await page.keyboard.press('ArrowDown');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-b', 'listbox ArrowDown did not move the active option');
  await page.keyboard.press('ArrowDown');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-c', 'listbox second ArrowDown wrong');
  await page.keyboard.press('ArrowUp');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-b', 'listbox ArrowUp wrong');
  await page.keyboard.press('End');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-d', 'listbox End wrong');
  await page.keyboard.press('Home');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-a', 'listbox Home wrong');
  await page.keyboard.press('ArrowUp');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-d', 'listbox ArrowUp did not wrap to the last option');
  await page.keyboard.press('Home');
  await page.keyboard.press('b');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-b', 'listbox typeahead "b" did not reach Banana');
  await page.keyboard.press('l');
  check((await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'))) === 'op-c', 'listbox typeahead "bl" did not refine to Blueberry');
  await resetEvents();
  await page.keyboard.press('Enter');
  l = await page.evaluate(() => ({
    sel: ['op-a', 'op-b', 'op-c', 'op-d'].map((x) => document.getElementById(x).getAttribute('aria-selected')),
    state: window.__c.listbox.state,
    ev: window.__ev.slice(),
  }));
  check(l.sel[2] === 'true' && l.sel[0] === 'false', 'listbox Enter did not set aria-selected');
  check(l.state.selected.length === 1 && l.state.selected[0] === 2 && l.state.value === 'Blueberry', 'listbox state.selected/value wrong');
  check(l.ev.some((e) => e.name === 'select' && e.detail.value === 'Blueberry' && e.detail.index === 2), 'listbox select event wrong');
  await page.click('#op-b');
  l = await page.evaluate(() => ({ sel: document.getElementById('op-b').getAttribute('aria-selected'), state: window.__c.listbox.state }));
  check(l.sel === 'true' && l.state.selected[0] === 1, 'listbox option click did not select');
  await page.focus('#listbox');
  await page.keyboard.press('c');
  await page.keyboard.press(' ');
  check((await page.evaluate(() => document.getElementById('op-d').getAttribute('aria-selected'))) === 'true', 'listbox Space did not select the active option');

  // ---------------------------------------------------------------- combobox
  let c = await page.evaluate(() => ({
    role: document.getElementById('combo').getAttribute('role'),
    auto: document.getElementById('combo').getAttribute('aria-autocomplete'),
    expanded: document.getElementById('combo').getAttribute('aria-expanded'),
    controls: document.getElementById('combo').getAttribute('aria-controls'),
    listHidden: document.getElementById('combo-list').hidden,
    state: window.__c.combobox.state,
  }));
  check(c.role === 'combobox' && c.auto === 'list', `combobox role/aria-autocomplete wrong (${c.role}/${c.auto})`);
  check(c.expanded === 'false' && c.listHidden === true && c.state.open === false, 'combobox did not start closed');
  check(c.controls === 'combo-list', `combobox aria-controls ${c.controls}`);
  await resetEvents();
  await page.focus('#combo');
  await page.fill('#combo', 'be');
  c = await page.evaluate(() => ({
    expanded: document.getElementById('combo').getAttribute('aria-expanded'),
    listHidden: document.getElementById('combo-list').hidden,
    hidden: ['c-1', 'c-2', 'c-3', 'c-4'].map((x) => document.getElementById(x).hidden),
    desc: document.getElementById('combo').getAttribute('aria-activedescendant'),
    state: window.__c.combobox.state,
    names: window.__ev.map((e) => e.name),
  }));
  check(c.expanded === 'true' && c.listHidden === false, 'combobox did not open on input');
  check(c.hidden[0] === true && c.hidden[1] === false && c.hidden[2] === false && c.hidden[3] === true, `combobox filter "be" wrong (${c.hidden.join(',')})`);
  check(c.desc === 'c-2' && c.state.active === 1 && c.state.visible === 2, `combobox active descendant after filter: ${c.desc}`);
  check(c.names.includes('open'), 'combobox open event missing');
  await page.keyboard.press('ArrowDown');
  check((await page.evaluate(() => document.getElementById('combo').getAttribute('aria-activedescendant'))) === 'c-3', 'combobox ArrowDown did not move the active option');
  await page.keyboard.press('ArrowDown');
  check((await page.evaluate(() => document.getElementById('combo').getAttribute('aria-activedescendant'))) === 'c-2', 'combobox ArrowDown did not wrap');
  await page.keyboard.press('ArrowUp');
  check((await page.evaluate(() => document.getElementById('combo').getAttribute('aria-activedescendant'))) === 'c-3', 'combobox ArrowUp did not wrap');
  await resetEvents();
  await page.keyboard.press('Enter');
  c = await page.evaluate(() => ({
    value: document.getElementById('combo').value,
    expanded: document.getElementById('combo').getAttribute('aria-expanded'),
    listHidden: document.getElementById('combo-list').hidden,
    sel: ['c-2', 'c-3'].map((x) => document.getElementById(x).getAttribute('aria-selected')),
    state: window.__c.combobox.state,
    ev: window.__ev.slice(),
  }));
  check(c.value === 'Bengaluru', `combobox Enter value ${c.value}`);
  check(c.expanded === 'false' && c.listHidden === true, 'combobox did not close on select');
  check(c.sel[1] === 'true' && c.sel[0] === 'false', 'combobox aria-selected not moved');
  check(c.state.value === 'Bengaluru', 'combobox state.value not updated');
  check(c.ev.some((e) => e.name === 'select' && e.detail.value === 'Bengaluru'), 'combobox select event missing');
  check(c.ev.some((e) => e.name === 'change' && e.detail.value === 'Bengaluru'), 'combobox change event missing');
  await resetEvents();
  await page.fill('#combo', 'mu');
  c = await page.evaluate(() => ({
    expanded: document.getElementById('combo').getAttribute('aria-expanded'),
    hidden: ['c-1', 'c-2', 'c-3', 'c-4'].map((x) => document.getElementById(x).hidden),
    desc: document.getElementById('combo').getAttribute('aria-activedescendant'),
    visible: window.__c.combobox.state.visible,
  }));
  check(c.expanded === 'true' && c.visible === 1 && c.hidden[0] === false && c.hidden[1] === true, 'combobox filter "mu" wrong');
  check(c.desc === 'c-1', `combobox active after "mu": ${c.desc}`);
  await page.keyboard.press('Escape');
  c = await page.evaluate(() => ({
    expanded: document.getElementById('combo').getAttribute('aria-expanded'),
    listHidden: document.getElementById('combo-list').hidden,
    value: document.getElementById('combo').value,
    ev: window.__ev.slice(),
  }));
  check(c.expanded === 'false' && c.listHidden === true && c.value === 'mu', 'combobox Escape did not close and keep the typed text');
  check(c.ev.some((e) => e.name === 'close' && e.detail.reason === 'escape'), 'combobox close event reason wrong');
  await page.keyboard.press('Alt+ArrowDown');
  c = await page.evaluate(() => ({
    expanded: document.getElementById('combo').getAttribute('aria-expanded'),
    listHidden: document.getElementById('combo-list').hidden,
    desc: document.getElementById('combo').getAttribute('aria-activedescendant'),
  }));
  check(c.expanded === 'true' && c.listHidden === false && c.desc === 'c-1', 'combobox Alt+ArrowDown did not reopen on the filtered option');
  await page.fill('#combo', 'o');
  c = await page.evaluate(() => ({
    hidden: ['c-1', 'c-2', 'c-3', 'c-4'].map((x) => document.getElementById(x).hidden),
    desc: document.getElementById('combo').getAttribute('aria-activedescendant'),
    visible: window.__c.combobox.state.visible,
  }));
  check(c.visible === 1 && c.hidden[3] === false && c.desc === 'c-4', 'combobox filter "o" wrong');
  await resetEvents();
  await page.click('#c-4');
  c = await page.evaluate(() => ({
    value: document.getElementById('combo').value,
    listHidden: document.getElementById('combo-list').hidden,
    state: window.__c.combobox.state,
    ev: window.__ev.slice(),
  }));
  check(c.value === 'Boston' && c.state.value === 'Boston' && c.listHidden === true, 'combobox option click did not select Boston');
  check(c.ev.some((e) => e.name === 'change' && e.detail.value === 'Boston'), 'combobox click select change event missing');
  await page.fill('#combo', '');
  c = await page.evaluate(() => ({ visible: window.__c.combobox.state.visible, expanded: document.getElementById('combo').getAttribute('aria-expanded') }));
  check(c.visible === 4 && c.expanded === 'true', 'combobox empty query did not show every option');
  await page.keyboard.press('Escape');

  // ---------------------------------------------------------------- toggle (switch and checkbox)
  let g = await page.evaluate(() => ({
    role: document.getElementById('sw').getAttribute('role'),
    checked: document.getElementById('sw').getAttribute('aria-checked'),
    state: window.__c.sw.state,
    divRole: document.getElementById('sw3').getAttribute('role'),
    divTab: document.getElementById('sw3').getAttribute('tabindex'),
    divChecked: document.getElementById('sw3').getAttribute('aria-checked'),
    divState: window.__c.swDiv.state,
    chkState: window.__c.chk.state,
  }));
  check(g.role === 'switch' && g.checked === 'false' && g.state.checked === false, 'switch initial ARIA wrong');
  check(g.divRole === 'switch' && g.divTab === '0' && g.divChecked === 'false' && g.divState.checked === false, 'bare div switch missing role, tabindex or aria-checked');
  check(g.chkState.checked === false, 'native checkbox mount state wrong');
  await resetEvents();
  await page.click('#sw');
  g = await page.evaluate(() => ({ checked: document.getElementById('sw').getAttribute('aria-checked'), state: window.__c.sw.state, ev: window.__ev.slice() }));
  check(g.checked === 'true' && g.state.checked === true, 'switch click did not toggle aria-checked');
  check(g.ev.some((e) => e.name === 'change' && e.detail.checked === true), 'switch click did not emit change');
  await page.focus('#sw');
  await page.keyboard.press('Space');
  check((await page.evaluate(() => document.getElementById('sw').getAttribute('aria-checked'))) === 'false', 'switch Space did not toggle');
  await page.keyboard.press('Enter');
  check((await page.evaluate(() => document.getElementById('sw').getAttribute('aria-checked'))) === 'true', 'switch Enter did not toggle');
  await resetEvents();
  await page.evaluate(() => { window.__c.sw.set(false); });
  g = await page.evaluate(() => ({ checked: document.getElementById('sw').getAttribute('aria-checked'), state: window.__c.sw.state, n: window.__ev.length }));
  check(g.checked === 'false' && g.state.checked === false && g.n === 1, 'switch set(false) wrong');
  await page.evaluate(() => { window.__c.sw.set(false); });
  check((await page.evaluate(() => window.__ev.length)) === 1, 'switch set to the same value emitted again');
  await page.evaluate(() => document.getElementById('sw').setAttribute('aria-disabled', 'true'));
  await page.evaluate(() => document.getElementById('sw').click());
  check((await page.evaluate(() => document.getElementById('sw').getAttribute('aria-checked'))) === 'false', 'disabled switch toggled on click');
  await page.evaluate(() => document.getElementById('sw').removeAttribute('aria-disabled'));
  await resetEvents();
  await page.click('#chk');
  g = await page.evaluate(() => ({ checked: document.getElementById('chk').checked, state: window.__c.chk.state, ev: window.__ev.slice() }));
  check(g.checked === true && g.state.checked === true && g.ev.some((e) => e.name === 'change' && e.detail.checked === true), 'native checkbox click did not sync state or emit');
  await page.evaluate(() => { window.__c.chk.set(false); });
  g = await page.evaluate(() => ({ checked: document.getElementById('chk').checked, state: window.__c.chk.state }));
  check(g.checked === false && g.state.checked === false, 'native checkbox set(false) did not update input.checked');
  await page.focus('#sw3');
  await page.keyboard.press('Space');
  check((await page.evaluate(() => document.getElementById('sw3').getAttribute('aria-checked'))) === 'true', 'bare div switch Space did not toggle');
  await page.keyboard.press('Enter');
  check((await page.evaluate(() => document.getElementById('sw3').getAttribute('aria-checked'))) === 'false', 'bare div switch Enter did not toggle');
  await page.click('#sw3');
  check((await page.evaluate(() => document.getElementById('sw3').getAttribute('aria-checked'))) === 'true', 'bare div switch click did not toggle');

  // ---------------------------------------------------------------- tooltip
  let p = await page.evaluate(() => ({
    role: document.getElementById('tip').getAttribute('role'),
    hidden: document.getElementById('tip').hidden,
    described: document.getElementById('tip-trigger').getAttribute('aria-describedby'),
    state: window.__c.tooltip.state,
  }));
  check(p.role === 'tooltip' && p.hidden === true && p.state.open === false, 'tooltip initial state wrong');
  check(p.described === 'tip-hint', `tooltip aria-describedby changed on mount (${p.described})`);
  await resetEvents();
  await page.focus('#tip-trigger');
  p = await page.evaluate(() => ({
    hidden: document.getElementById('tip').hidden,
    described: document.getElementById('tip-trigger').getAttribute('aria-describedby'),
    state: window.__c.tooltip.state,
    names: window.__ev.map((e) => e.name),
  }));
  check(p.hidden === false && p.state.open === true, 'tooltip did not show on focus');
  check((p.described || '').split(/\s+/).includes('tip') && (p.described || '').split(/\s+/).includes('tip-hint'), `tooltip aria-describedby on show: ${p.described}`);
  check(p.names.includes('open'), 'tooltip open event missing');
  await page.keyboard.press('Escape');
  p = await page.evaluate(() => ({
    hidden: document.getElementById('tip').hidden,
    described: document.getElementById('tip-trigger').getAttribute('aria-describedby'),
    state: window.__c.tooltip.state,
    ev: window.__ev.slice(),
  }));
  check(p.hidden === true && p.state.open === false && p.state.reason === 'escape', 'tooltip did not hide on Escape');
  check(p.described === 'tip-hint', `tooltip aria-describedby not restored: ${p.described}`);
  check(p.ev.some((e) => e.name === 'close' && e.detail.reason === 'escape'), 'tooltip close event reason wrong');
  await page.focus('#outside');
  await page.focus('#tip-trigger');
  await page.focus('#outside');
  p = await page.evaluate(() => ({ hidden: document.getElementById('tip').hidden, state: window.__c.tooltip.state }));
  check(p.hidden === true && p.state.reason === 'blur', 'tooltip did not hide on blur');
  await resetEvents();
  await page.hover('#tip-trigger');
  p = await page.evaluate(() => ({ hidden: document.getElementById('tip').hidden, state: window.__c.tooltip.state }));
  check(p.hidden === false && p.state.open === true, 'tooltip did not show on hover');
  await page.mouse.move(5, 5);
  p = await page.evaluate(() => ({ hidden: document.getElementById('tip').hidden, state: window.__c.tooltip.state }));
  check(p.hidden === true && p.state.reason === 'pointer', 'tooltip did not hide when the pointer left');

  // ---------------------------------------------------------------- teardown, no classes or styles
  const clean = await page.evaluate(() => ({
    classes: document.querySelectorAll('#hl [class]').length,
    styles: document.querySelectorAll('#hl [style]').length,
  }));
  check(clean.classes === 0 && clean.styles === 0, `headless controllers added ${clean.classes} class and ${clean.styles} style attributes`);

  await page.evaluate(() => { window.__c.sw.destroy(); window.__ev.length = 0; });
  const preDestroy = await page.evaluate(() => document.getElementById('sw').getAttribute('aria-checked'));
  await page.click('#sw');
  const postDestroy = await page.evaluate(() => ({ checked: document.getElementById('sw').getAttribute('aria-checked'), ev: window.__ev.length }));
  check(postDestroy.checked === preDestroy && postDestroy.ev === 0, 'toggle destroy left the click listener attached');

  await page.evaluate(() => { window.__c.listbox.destroy(); });
  await page.focus('#listbox');
  const beforeKey = await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'));
  await page.keyboard.press('ArrowDown');
  const afterKey = await page.evaluate(() => document.getElementById('listbox').getAttribute('aria-activedescendant'));
  check(beforeKey === afterKey, 'listbox destroy left the keydown listener attached');

  const remount = await page.evaluate(() => {
    const fresh = Atlas.headless.toggle(document.getElementById('sw'));
    return { fresh: fresh !== window.__c.sw, checked: fresh.state.checked === (document.getElementById('sw').getAttribute('aria-checked') === 'true') };
  });
  check(remount.fresh && remount.checked, 'remount after destroy did not return a fresh controller');

  check(errors.length === 0, `console/page errors: ${errors.slice(0, 3).join(' | ')}`);
  await browser.close();
  if (fails.length) {
    allOk = false;
    console.log(`FAIL ${engine}`);
    for (const f of fails) console.log('  - ' + f);
  } else {
    console.log(`ok ${engine}: 10 controllers mounted, ${checks} checks clean (keyboard, ARIA, state, events, idempotency, teardown), 0 console errors`);
  }
}

server.close();
process.exit(allOk ? 0 : 1);
