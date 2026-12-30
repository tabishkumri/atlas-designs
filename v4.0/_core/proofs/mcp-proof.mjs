#!/usr/bin/env node
// Proof of the Atlas Design MCP server: handshake, tools, resources, prompts and the HTML
// validator over stdio (a real child process), and the hosted Streamable HTTP transport
// (_core/mcp/worker.mjs, the Cloudflare Worker entry) driven in-process with a fake asset
// binding. Zero dependencies, no browser, no network.
//   node _core/proofs/mcp-proof.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, '_core/mcp/manifest.json'), 'utf8'));
const child = spawn(process.execPath, [path.join(root, '_core/mcp/server.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = '';
child.stderr.on('data', (d) => { stderr += d; });
let buffer = '';
const pending = new Map();
const stray = [];
let nextId = 0;
child.stdout.on('data', (chunk) => {
  buffer += chunk.toString('utf8');
  let i;
  while ((i = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, i).trim();
    buffer = buffer.slice(i + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { stray.push(line); continue; }
    if (msg.id !== null && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); p.resolve(msg); }
    else stray.push(line);
  }
});
function request(method, params) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`timeout waiting for ${method}`)); }, 15000);
    pending.set(id, { resolve: (msg) => { clearTimeout(timer); resolve(msg); } });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) }) + '\n');
  });
}
function notify(method, params) {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, ...(params === undefined ? {} : { params }) }) + '\n');
}
async function rawLine(line) {
  return new Promise((resolve) => {
    const onData = (chunk) => { child.stdout.off('data', onData); resolve(chunk.toString('utf8')); };
    child.stdout.once('data', onData);
    child.stdin.write(line + '\n');
  });
}

let checks = 0;
const failures = [];
const ok = (cond, label, detail) => { checks += 1; if (!cond) failures.push(detail ? `${label}: ${detail}` : label); };
const textOf = (res) => JSON.parse((res.result ? res.result.content : res.content)[0].text);
async function callTool(name, args = {}) {
  const res = await request('tools/call', { name, arguments: args });
  if (res.error) return { rpcError: res.error };
  return res.result;
}

// 1. initialize / ping / initialized
try {
  const init = await request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-proof', version: '1.0.0' } });
  ok(init.result && init.result.protocolVersion === '2025-06-18', 'initialize protocolVersion', JSON.stringify(init));
  ok(init.result && init.result.serverInfo && init.result.serverInfo.name === 'atlas-design', 'initialize serverInfo.name', JSON.stringify(init.result && init.result.serverInfo));
  ok(init.result && init.result.serverInfo && init.result.serverInfo.version === manifest.version, 'initialize serverInfo.version matches manifest', `${init.result && init.result.serverInfo && init.result.serverInfo.version} vs ${manifest.version}`);
  ok(init.result && init.result.capabilities && init.result.capabilities.tools && init.result.capabilities.resources && init.result.capabilities.prompts, 'initialize capabilities');
  notify('notifications/initialized');
  const ping = await request('ping');
  ok(ping.result && Object.keys(ping.result).length === 0, 'ping returns empty result');

  // 2. tools/list matches manifest
  const tl = await request('tools/list');
  const names = (tl.result && tl.result.tools || []).map((t) => t.name);
  ok(JSON.stringify(names) === JSON.stringify(manifest.tools), 'tools/list matches manifest.tools', JSON.stringify(names));
  for (const t of tl.result.tools) ok(t.name && t.description && t.inputSchema && t.inputSchema.type === 'object', `tool schema ${t.name}`);
  ok(tl.result.tools.every((t) => t.title && t.annotations && t.annotations.title === t.title && t.annotations.readOnlyHint === true && t.annotations.destructiveHint === false && t.annotations.idempotentHint === true && t.annotations.openWorldHint === false), 'tools/list carries read-only annotations and a title on every tool', JSON.stringify(tl.result.tools.find((t) => !t.annotations)));

  // 3. every tool
  const info = textOf(await callTool('atlas_info'));
  ok(info.name === 'atlas-design' && info.counts.component === 116 && info.version === manifest.version, 'atlas_info counts and version', JSON.stringify({ c: info.counts, v: info.version }));
  ok(Array.isArray(info.workflow) && info.workflow.length >= 4, 'atlas_info workflow');

  const search = textOf(await callTool('atlas_search', { query: 'date picker', limit: 5 }));
  ok(search.results.some((r) => r.kind === 'component' && r.id === 'date-picker'), 'atlas_search finds date-picker', JSON.stringify(search.results.slice(0, 3)));
  const searchTok = textOf(await callTool('atlas_search', { query: 'focus ring', kind: 'token', limit: 5 }));
  ok(searchTok.results.length > 0, 'atlas_search token kind');

  const comps = textOf(await callTool('atlas_list_components', { group: 'forms' }));
  ok(comps.total > 20 && comps.components.some((c) => c.name === 'button'), 'atlas_list_components forms group', `total ${comps.total}`);
  const allComps = textOf(await callTool('atlas_list_components', {}));
  ok(allComps.total === 118, 'atlas_list_components all 118 specs', `total ${allComps.total}`);

  const button = textOf(await callTool('atlas_get_component', { name: 'button' }));
  ok(button.name === 'button' && button.examples.length > 0 && button.doDont.do.length > 0 && button.usageHints.length > 0, 'atlas_get_component button content');
  ok(button.contract && button.contract.props && Object.keys(button.contract.props).length > 0, 'atlas_get_component button contract props');
  const dt = textOf(await callTool('atlas_get_component', { name: 'Date Picker' }));
  ok(dt.name === 'date-picker' && dt.examples.length > 0, 'atlas_get_component name alias');
  const missing = await callTool('atlas_get_component', { name: 'not-a-component' });
  ok(missing.isError === true && JSON.parse(missing.content[0].text).error.includes('Unknown component'), 'atlas_get_component unknown is an error');

  const toks = textOf(await callTool('atlas_list_tokens', { layer: 'component', query: 'button', limit: 5 }));
  ok(toks.total > 0 && toks.tokens.length <= 5 && toks.tokens.every((t) => t.layer === 'component'), 'atlas_list_tokens component filter');
  const prims = textOf(await callTool('atlas_list_tokens', { layer: 'primitive', type: 'color', limit: 3 }));
  ok(prims.total > 100 && prims.tokens.every((t) => t.value && t.value.startsWith('#')), 'atlas_list_tokens primitive colours have values', JSON.stringify(prims.tokens[0]));
  const semTok = textOf(await callTool('atlas_list_tokens', { layer: 'semantic', limit: 1 }));
  ok(semTok.total === info.counts.semanticTokens, 'atlas_list_tokens semantic total matches atlas_info count', semTok.total + ' vs ' + info.counts.semanticTokens);
  const haptic = textOf(await callTool('atlas_get_token', { name: '--atlas-haptic-light' }));
  ok(haptic.layer === 'semantic' && !!haptic.value, 'atlas_get_token feedback cue token', JSON.stringify(haptic));
  const fbPage = textOf(await callTool('atlas_get_foundation', { name: 'feedback' }));
  ok(fbPage.tokenCount === 10 && fbPage.tokens.length === 10, 'atlas_get_foundation feedback lists 10 cue tokens', String(fbPage.tokenCount));

  const surf = textOf(await callTool('atlas_get_token', { name: '--atlas-color-bg-surface' }));
  ok(surf.cssVar === '--atlas-color-bg-surface' && surf.modes && surf.modes.dark && /^#/.test(surf.modes.dark.value), 'atlas_get_token semantic modes', JSON.stringify(surf));
  const cta = textOf(await callTool('atlas_get_token', { name: 'color.action.primary.bg' }));
  ok(cta.cssVar === '--atlas-color-action-primary-bg' && cta.usedBy.includes('button'), 'atlas_get_token path lookup and usedBy', JSON.stringify(cta.usedBy));
  const compTok = textOf(await callTool('atlas_get_token', { name: '--atlas-component-button-primary-bg' }));
  ok(compTok.layer === 'component' && compTok.component === 'button' && compTok.refersTo === '--atlas-color-action-primary-bg', 'atlas_get_token component token', JSON.stringify(compTok));
  const badTok = await callTool('atlas_get_token', { name: '--atlas-not-real' });
  ok(badTok.isError === true, 'atlas_get_token unknown is an error');

  const dens = textOf(await callTool('atlas_get_foundation', { name: 'density' }));
  ok(dens.id === 'density' && dens.tokenCount > 5 && dens.tokens.some((t) => t.cssVar && t.cssVar.startsWith('--atlas-density-')), 'atlas_get_foundation density');
  const spacing = textOf(await callTool('atlas_get_foundation', { name: 'spacing' }));
  ok(spacing.id === 'space' && spacing.tokenCount > 20, 'atlas_get_foundation spacing alias', spacing.id);
  const a11y = textOf(await callTool('atlas_get_foundation', { name: 'accessibility' }));
  ok(a11y.id === 'accessibility' && Array.isArray(a11y.guidance) && a11y.guidance.length > 0, 'atlas_get_foundation accessibility guidance');

  const rules = textOf(await callTool('atlas_get_rules', { section: 'all' }));
  ok(Array.isArray(rules.rules) && rules.rules.length >= 10 && Array.isArray(rules.accessibility) && rules.browsers && Array.isArray(rules.workflow), 'atlas_get_rules all');
  const wf = textOf(await callTool('atlas_get_rules', { section: 'workflow' }));
  ok(Array.isArray(wf.workflow) && wf.workflow.length >= 4, 'atlas_get_rules workflow');

  const goodHtml = '<button type="button" class="atlas-button" data-variant="primary">Save changes</button>';
  const good = textOf(await callTool('atlas_validate_html', { html: goodHtml }));
  ok(good.ok === true && good.errorCount === 0 && good.contractsChecked === 116, 'atlas_validate_html valid markup', JSON.stringify(good));
  const bad = textOf(await callTool('atlas_validate_html', { html: '<button type="button" class="atlas-button" data-variant="nope">Go</button>' }));
  ok(bad.ok === false && bad.errorCount > 0 && bad.errors.some((e) => e.code === 'ATLAS_PROP_VALUE'), 'atlas_validate_html invalid markup reports ATLAS_PROP_VALUE', JSON.stringify(bad));

  const scaffold = textOf(await callTool('atlas_scaffold_page', { components: ['page-header', 'text-field', 'button', 'alert'], title: 'Invite a teammate' }));
  ok(scaffold.validation && scaffold.validation.ok === true && scaffold.sections.length === 4, 'atlas_scaffold_page builds a contract-valid page', JSON.stringify(scaffold.validation && scaffold.validation.errors || []).slice(0, 200));
  ok(/href=\"https:\/\/atlas-designs\.tabish-kumri\.workers\.dev\/v\d+\.\d+\/_core\/atlas\.css\"/.test(scaffold.page) && /src=\"https:\/\/atlas-designs\.tabish-kumri\.workers\.dev\/v\d+\.\d+\/_core\/atlas\.js\"/.test(scaffold.page), 'atlas_scaffold_page links version-pinned full asset URLs by default');
  ok(scaffold.page.indexOf('data-density=\"comfortable\"') >= 0 && scaffold.page.indexOf('data-theme=\"auto\"') >= 0, 'atlas_scaffold_page defaults to comfortable density with theme auto');
  ok(scaffold.page.indexOf('<a class=\"atlas-skip-link\" href=\"#main\">') >= 0 && scaffold.page.indexOf('<header class=\"atlas-container\">') >= 0 && scaffold.page.indexOf('<main id=\"main\" tabindex=\"-1\"') >= 0 && scaffold.page.indexOf('</main>') >= 0 && scaffold.page.indexOf('<footer class=\"atlas-container\">') >= 0 && (scaffold.page.match(/<h1\b/g) || []).length === 1, 'atlas_scaffold_page carries a skip link, header, main with an id, one h1 and a footer');
  ok(scaffold.page.indexOf('<h2>Text field</h2>') >= 0 && scaffold.page.indexOf('Text-Field') < 0, 'atlas_scaffold_page writes sentence-case section headings (Text field, not Text-Field)');
  const scaffoldLocal = textOf(await callTool('atlas_scaffold_page', { components: ['button'], assets: 'local', density: 'spacious' }));
  ok(scaffoldLocal.page.indexOf('href=\"_core/atlas.css\"') >= 0 && scaffoldLocal.page.indexOf('href=\"_core/brands.css\"') >= 0 && scaffoldLocal.page.indexOf('src=\"_core/atlas.js\"') >= 0 && scaffoldLocal.page.indexOf('data-density=\"spacious\"') >= 0, 'atlas_scaffold_page assets local uses the relative _core files and accepts an explicit density');
  const rulesPage = textOf(await callTool('atlas_get_rules', {}));
  ok(Array.isArray(rulesPage.rules) && rulesPage.rules.some((r) => /skip link/.test(r)) && /atlas-skip-link/.test(scaffold.page) && /id=\"main\"/.test(scaffold.page), 'atlas_scaffold_page meets the page rules atlas_get_rules returns');
  ok(scaffold.page.indexOf('class="atlas-container"') >= 0 && scaffold.page.indexOf('class="atlas-stack" data-gap="6"') >= 0 && scaffold.page.indexOf('class="atlas-page-header"') >= 0 && scaffold.page.indexOf('<h1 class="atlas-page-header__title">') >= 0 && scaffold.page.indexOf('class="atlas-stack" data-gap="3"') >= 0, 'atlas_scaffold_page follows the Atlas layout shell (container, stack rhythm, page-header)');
  const scaffoldTwice = textOf(await callTool('atlas_scaffold_page', { components: ['text-field', 'text-field'] }));
  const ids = (scaffoldTwice.page.match(/ id="(text-field[^"]*)"/g) || []).map(function (m) { return m.slice(5, -1); });
  ok(ids.length === 2 && new Set(ids).size === ids.length, 'atlas_scaffold_page prefixes ids and keeps them unique when a component repeats', ids.join(','));
  const forRefs = (scaffoldTwice.page.match(/ for="([^"]+)"/g) || []).map(function (m) { return m.slice(6, -1); });
  ok(forRefs.length >= 2 && forRefs.every(function (r) { return scaffoldTwice.page.indexOf(' id="' + r + '"') >= 0; }), 'atlas_scaffold_page rewrites references when ids are prefixed', forRefs.join(','));
  const escaped = textOf(await callTool('atlas_scaffold_page', { components: ['button'], title: 'A & B <C>' }));
  ok(escaped.page.indexOf('<title>A &amp; B &lt;C&gt;</title>') >= 0 && escaped.page.indexOf('<h1 class="atlas-page-header__title">A &amp; B &lt;C&gt;</h1>') >= 0, 'atlas_scaffold_page escapes the page title');
  const ratingStatic = textOf(await callTool('atlas_validate_html', { html: '<span class="atlas-rating" role="img" aria-label="Rated 4.5 out of 5" style="--atlas-rating-value:4.5"><span class="atlas-rating__item"><span class="atlas-rating__glyph" aria-hidden="true"><span class="atlas-rating__fill"><span class="atlas-rating__solid"></span></span></span></span></span>' }));
  ok(ratingStatic.ok === true, 'atlas_validate_html accepts the rating static display form', JSON.stringify(ratingStatic.errors));
  const fieldComp = textOf(await callTool('atlas_get_component', { name: 'field' }));
  const demoEx = fieldComp.examples.find(function (e) { return e.demoHandlers === true; });
  ok(demoEx && textOf(await callTool('atlas_validate_html', { html: demoEx.html, demoHandlers: true })).ok === true, 'atlas_get_component flags demo-handler examples and they validate with demoHandlers');
  const scaffoldBad = await callTool('atlas_scaffold_page', { components: ['not-a-component'] });
  ok(scaffoldBad.isError === true, 'atlas_scaffold_page unknown component is an error');
  // 3.13: layers foundation tokens, component api, css hooks resolve, argument validation, typo hints
  const layers = textOf(await callTool('atlas_get_foundation', { name: 'layers' }));
  ok(layers.tokenCount >= 8 && layers.tokens.some((t) => t.cssVar && t.cssVar.startsWith('--atlas-layer-')), 'atlas_get_foundation layers lists its layer tokens', String(layers.tokenCount));
  const dialogComp = textOf(await callTool('atlas_get_component', { name: 'dialog' }));
  ok(dialogComp.api && Array.isArray(dialogComp.api.methods) && dialogComp.api.methods.some((m) => /openDialog/.test(m)) && Array.isArray(dialogComp.api.cssHooks) && dialogComp.api.cssHooks.some((h) => h.indexOf('--atlas-dialog-max-inline-size') >= 0), 'atlas_get_component returns the component api (attributes, methods, cssHooks)', JSON.stringify(dialogComp.api));
  const hookTok = textOf(await callTool('atlas_get_token', { name: '--atlas-dialog-max-inline-size' }));
  ok(hookTok.layer === 'css-hook' && hookTok.value === '32rem' && Array.isArray(hookTok.usedBy) && hookTok.usedBy.includes('dialog'), 'atlas_get_token resolves a component CSS hook with its fallback', JSON.stringify(hookTok));
  const badKind = await callTool('atlas_search', { query: 'button', kind: 'bogus' });
  ok(badKind.isError === true && /must be one of/.test(badKind.content[0].text), 'atlas_search rejects an invalid kind');
  const badLayer = await callTool('atlas_list_tokens', { layer: 'bogus' });
  ok(badLayer.isError === true && /must be one of/.test(badLayer.content[0].text), 'atlas_list_tokens rejects an invalid layer');
  const badTheme = await callTool('atlas_scaffold_page', { components: ['button'], theme: 'bogus' });
  ok(badTheme.isError === true && /must be one of/.test(badTheme.content[0].text), 'atlas_scaffold_page rejects an invalid theme');
  const typo = await callTool('atlas_get_component', { name: 'buton' });
  ok(typo.isError === true && /Did you mean: button/.test(typo.content[0].text), 'atlas_get_component suggests a near match for a typo', typo.content[0].text.slice(0, 100));
  const emptyHtml = textOf(await callTool('atlas_validate_html', { html: '' }));
  ok(emptyHtml.ok === false && emptyHtml.errors.some((e) => e.code === 'ATLAS_EMPTY'), 'atlas_validate_html reports empty markup');
  // 3.14: search matches whole words, documented api and aliases; token type validated
  const sOpen = textOf(await callTool('atlas_search', { query: 'openDialog', limit: 5 }));
  ok(sOpen.results.length > 0 && sOpen.results[0].id === 'dialog' && sOpen.results[0].kind === 'component', 'atlas_search finds a component by its documented method (openDialog)', JSON.stringify(sOpen.results.slice(0, 2)));
  const sA11y = textOf(await callTool('atlas_search', { query: 'a11y', limit: 5 }));
  ok(sA11y.results.some((r) => r.id === 'accessibility' && r.kind === 'page'), 'atlas_search alias a11y finds the accessibility page', JSON.stringify(sA11y.results.slice(0, 3)));
  const sAria = textOf(await callTool('atlas_search', { query: 'aria', limit: 10 }));
  ok(sAria.results.length > 0 && sAria.results.slice(0, 5).every((r) => r.kind === 'component'), 'atlas_search aria returns components, not variable tokens', JSON.stringify(sAria.results.slice(0, 3)));
  const sDrop = textOf(await callTool('atlas_search', { query: 'dropdown', limit: 5 }));
  ok(sDrop.results.slice(0, 2).some((r) => r.id === 'select' || r.id === 'combobox'), 'atlas_search alias dropdown finds select or combobox', JSON.stringify(sDrop.results.slice(0, 3)));
  const sSquash = textOf(await callTool('atlas_search', { query: 'textfield', limit: 3 }));
  ok(sSquash.results.length > 0 && sSquash.results[0].id === 'text-field', 'atlas_search accepts a squashed component name', JSON.stringify(sSquash.results.slice(0, 2)));
  const sDate = textOf(await callTool('atlas_search', { query: 'date picker', limit: 5 }));
  ok(sDate.results[0] && sDate.results[0].id === 'date-picker' && sDate.results[0].kind === 'component', 'atlas_search ranks the date-picker component first', JSON.stringify(sDate.results.slice(0, 2)));
  const badType = await callTool('atlas_list_tokens', { type: 'colour' });
  ok(badType.isError === true && /must be one of/.test(badType.content[0].text) && /cubicBezier/.test(badType.content[0].text), 'atlas_list_tokens rejects an unknown token type');
  // 3.15: plain-question search, filler words, everyday aliases, group pointers and a no-match hint
  const sHow = textOf(await callTool('atlas_search', { query: 'how do I add atlas to my project', limit: 3 }));
  ok(sHow.results[0] && sHow.results[0].kind === 'page' && sHow.results[0].id === 'overview' && /_core\/atlas\.css/.test(sHow.hint || ''), 'atlas_search drops filler words and answers how to add Atlas with the overview and a starter hint', JSON.stringify(sHow.results.slice(0, 1)));
  const sStyle = textOf(await callTool('atlas_search', { query: 'where is the stylesheet', limit: 3 }));
  ok(sStyle.results[0] && sStyle.results[0].id === 'overview' && /atlas_scaffold_page/.test(sStyle.hint || ''), 'atlas_search answers where the stylesheet is with the overview and a starter hint', JSON.stringify(sStyle.results.slice(0, 1)));
  const sWhat = textOf(await callTool('atlas_search', { query: 'what is atlas design', limit: 3 }));
  ok(sWhat.results[0] && sWhat.results[0].kind === 'page' && sWhat.results[0].id === 'overview', 'atlas_search answers what is Atlas Design with the overview page', JSON.stringify(sWhat.results.slice(0, 2)));
  const sSide = textOf(await callTool('atlas_search', { query: 'sidebar', limit: 3 }));
  ok(sSide.results[0] && sSide.results[0].id === 'sidenav' && sSide.results[0].kind === 'component', 'atlas_search alias sidebar finds the sidenav component', JSON.stringify(sSide.results.slice(0, 2)));
  const sDark = textOf(await callTool('atlas_search', { query: 'dark mode', limit: 3 }));
  ok(sDark.results[0] && sDark.results[0].kind === 'page' && sDark.results[0].id === 'colors', 'atlas_search alias dark mode finds the colors page', JSON.stringify(sDark.results.slice(0, 2)));
  const sLoad = textOf(await callTool('atlas_search', { query: 'loading state', limit: 3 }));
  ok(sLoad.results[0] && sLoad.results[0].id === 'spinner' && sLoad.results[0].kind === 'component', 'atlas_search alias loading finds the spinner component', JSON.stringify(sLoad.results.slice(0, 2)));
  const sContrast = textOf(await callTool('atlas_search', { query: 'contrast', limit: 3 }));
  ok(sContrast.results[0] && sContrast.results[0].kind === 'page' && sContrast.results[0].id === 'accessibility', 'atlas_search alias contrast finds the accessibility page', JSON.stringify(sContrast.results.slice(0, 2)));
  const sForm = textOf(await callTool('atlas_search', { query: 'form', limit: 3 }));
  ok(Array.isArray(sForm.groups) && sForm.groups.some((g) => g.id === 'forms' && g.components > 0 && /atlas_list_components/.test(g.next)), 'atlas_search returns the matching component group for form', JSON.stringify(sForm.groups));
  const sNone = textOf(await callTool('atlas_search', { query: 'zzzzqqq', limit: 3 }));
  ok(sNone.total === 0 && /No matches/.test(sNone.hint || ''), 'atlas_search gives a next-step hint when nothing matches', String(sNone.total));

  // 3.16: generic verbs dropped, install and accessibility aliases, token and group hints, read-only annotations
  const sTok2 = textOf(await callTool('atlas_search', { query: 'spacing tokens', limit: 3 }));
  ok(sTok2.results[0] && sTok2.results[0].kind === 'page' && sTok2.results[0].id === 'space' && /atlas_list_tokens/.test(sTok2.hint || ''), 'atlas_search answers spacing tokens with the space page and a token hint', JSON.stringify({ top: sTok2.results[0] && sTok2.results[0].id, hint: sTok2.hint }));
  const sUseDialog = textOf(await callTool('atlas_search', { query: 'how do I use the dialog', limit: 3 }));
  ok(sUseDialog.results[0] && sUseDialog.results[0].id === 'dialog' && !sUseDialog.results.slice(0, 3).some((r) => r.kind === 'page' && r.id === 'overview'), 'atlas_search drops generic verbs so the component leads without overview noise', JSON.stringify(sUseDialog.results.slice(0, 3).map((r) => r.id)));
  const sAccessible = textOf(await callTool('atlas_search', { query: 'is atlas accessible', limit: 3 }));
  ok(sAccessible.results[0] && sAccessible.results[0].kind === 'page' && sAccessible.results[0].id === 'accessibility', 'atlas_search alias accessible finds the accessibility page', JSON.stringify(sAccessible.results.slice(0, 2)));
  const sCssFile = textOf(await callTool('atlas_search', { query: 'what is the css file called', limit: 3 }));
  ok(sCssFile.results[0] && sCssFile.results[0].kind === 'page' && sCssFile.results[0].id === 'overview' && /_core\/atlas\.css/.test(sCssFile.hint || ''), 'atlas_search answers what the css file is called with the overview and a starter hint', JSON.stringify(sCssFile.results.slice(0, 1)));
  const sScriptTag = textOf(await callTool('atlas_search', { query: 'where do I put the script tag', limit: 3 }));
  ok(sScriptTag.results[0] && sScriptTag.results[0].id === 'overview' && /atlas_scaffold_page/.test(sScriptTag.hint || ''), 'atlas_search answers where the script tag goes with the overview and a starter hint', JSON.stringify(sScriptTag.results.slice(0, 1)));
  const sLogin = textOf(await callTool('atlas_search', { query: 'how do I build a login form', limit: 3 }));
  ok(Array.isArray(sLogin.groups) && sLogin.groups.some((g) => g.id === 'forms') && /atlas_list_components\(\{ group: "forms" \}\)/.test(sLogin.hint || ''), 'atlas_search points a named group query at atlas_list_components', JSON.stringify({ g: sLogin.groups, h: sLogin.hint }));
  const sMore = textOf(await callTool('atlas_search', { query: 'show more', limit: 3 }));
  ok(sMore.results[0] && sMore.results[0].kind === 'component' && sMore.results[0].id === 'show-more', 'atlas_search keeps show more as a component query', JSON.stringify(sMore.results.slice(0, 1)));
  // 3.17: meta-question hints, MCP setup, scaffold and validate pointers, accurate group counts
  const sMcp = textOf(await callTool('atlas_search', { query: 'how do I install the mcp server', limit: 3 }));
  ok(sMcp.results[0] && sMcp.results[0].kind === 'page' && sMcp.results[0].id === 'overview' && /_core\/mcp\/server\.mjs/.test(sMcp.hint || ''), 'atlas_search answers an MCP server question with the overview and the server entry path', JSON.stringify({ top: sMcp.results[0] && sMcp.results[0].id, hint: sMcp.hint }));
  const sClaude = textOf(await callTool('atlas_search', { query: 'claude desktop config', limit: 3 }));
  ok(sClaude.results[0] && sClaude.results[0].id === 'overview' && /_core\/mcp\/server\.mjs/.test(sClaude.hint || ''), 'atlas_search answers an MCP client config question with the overview and the server entry path', JSON.stringify(sClaude.results.slice(0, 1)));
  const sScaffold = textOf(await callTool('atlas_search', { query: 'build a page', limit: 3 }));
  ok(/atlas_scaffold_page/.test(sScaffold.hint || ''), 'atlas_search points a page-building question at atlas_scaffold_page', sScaffold.hint);
  const sValidate = textOf(await callTool('atlas_search', { query: 'validate my html', limit: 3 }));
  ok(/atlas_validate_html/.test(sValidate.hint || ''), 'atlas_search points a validation question at atlas_validate_html', sValidate.hint);
  const sListAll = textOf(await callTool('atlas_search', { query: 'list all components', limit: 3 }));
  ok(/atlas_list_components/.test(sListAll.hint || ''), 'atlas_search points a list-all-components question at atlas_list_components', sListAll.hint);
  const sVersion = textOf(await callTool('atlas_search', { query: 'what version is atlas', limit: 3 }));
  ok(sVersion.hint && sVersion.hint.includes('version ' + manifest.version), 'atlas_search answers what version Atlas is with the version', sVersion.hint);
  const sDos = textOf(await callTool('atlas_search', { query: 'dos and donts', limit: 3 }));
  ok(/doDont/.test(sDos.hint || ''), "atlas_search answers dos and don'ts with the component doDont guidance", sDos.hint);
  const sData = textOf(await callTool('atlas_search', { query: 'sparkline data', limit: 3 }));
  ok(Array.isArray(sData.groups) && sData.groups.some((g) => g.id === 'data' && g.components === 31 && g.foundations === 2 && /31 components and 2 foundations/.test(sData.hint || '')), 'atlas_search counts only components in a group and names its foundations', JSON.stringify({ g: sData.groups, h: sData.hint }));
  // 3.18: group result rows, page and count hints, typo correction, multi-component get
  const sGroupRow = textOf(await callTool('atlas_search', { query: 'login form', limit: 3 }));
  ok(sGroupRow.results[0] && sGroupRow.results[0].kind === 'group' && sGroupRow.results[0].id === 'forms' && /atlas_list_components/.test(sGroupRow.results[0].next || '') && /43 components/.test(sGroupRow.results[0].description || ''), 'atlas_search leads a group-named query with a group row that has its own next call', JSON.stringify(sGroupRow.results.slice(0, 2)));
  const sSearchForm = textOf(await callTool('atlas_search', { query: 'search form', limit: 3 }));
  ok(sSearchForm.results[0] && sSearchForm.results[0].kind === 'component' && sSearchForm.results[0].id === 'search-field' && sSearchForm.results.some((r) => r.kind === 'group' && r.id === 'forms'), 'atlas_search keeps a named component ahead of the group row and still lists the group', JSON.stringify(sSearchForm.results.slice(0, 3).map((r) => r.kind + ':' + r.id)));
  const sPage = textOf(await callTool('atlas_search', { query: 'login page', limit: 3 }));
  ok(/atlas_scaffold_page/.test(sPage.hint || '') && /not page templates/.test(sPage.hint || ''), 'atlas_search answers a <name> page query with the scaffold pointer', sPage.hint);
  const sCount = textOf(await callTool('atlas_search', { query: 'how many components', limit: 3 }));
  ok(/116 components and 13 foundations/.test(sCount.hint || '') && sCount.results.every((r) => r.kind !== 'token'), 'atlas_search answers how many components with the counts and no token noise', JSON.stringify({ hint: sCount.hint, kinds: sCount.results.map((r) => r.kind) }));
  const sTypo = textOf(await callTool('atlas_search', { query: 'buton', limit: 3 }));
  ok(sTypo.results[0] && sTypo.results[0].id === 'button' && /buton -> button/.test(sTypo.hint || ''), 'atlas_search corrects a misspelled component word', JSON.stringify({ top: sTypo.results[0] && sTypo.results[0].id, hint: sTypo.hint }));
  const sTypo2 = textOf(await callTool('atlas_search', { query: 'text feild', limit: 3 }));
  ok(sTypo2.results[0] && sTypo2.results[0].id === 'text-field', 'atlas_search corrects a misspelled compound query to its component', JSON.stringify(sTypo2.results.slice(0, 1)));
  const sTypo3 = textOf(await callTool('atlas_search', { query: 'datpicker', limit: 3 }));
  ok(sTypo3.results[0] && sTypo3.results[0].id === 'date-picker', 'atlas_search corrects a squashed misspelled component name', JSON.stringify(sTypo3.results.slice(0, 1)));
  const sCompsOnly = textOf(await callTool('atlas_search', { query: 'components', limit: 5 }));
  ok(sCompsOnly.results.every((r) => r.kind !== 'token'), 'atlas_search does not flood a components query with component tokens', JSON.stringify(sCompsOnly.results.map((r) => r.kind)));
  const batch = textOf(await callTool('atlas_get_component', { names: ['button', 'Text Field'] }));
  ok(batch.count === 2 && batch.components[0].name === 'button' && batch.components[1].name === 'text-field' && batch.components[1].examples.length > 0, 'atlas_get_component reads several components in one call (names)', JSON.stringify(batch.components.map((c) => c.name)));
  const batchMixed = textOf(await callTool('atlas_get_component', { names: ['button', 'not-a-component'] }));
  ok(batchMixed.count === 2 && batchMixed.components[0].name === 'button' && /Unknown component/.test(batchMixed.components[1].error || ''), 'atlas_get_component names reports an unknown name as an entry with its error', JSON.stringify(batchMixed.components[1]));
  const batchBoth = await callTool('atlas_get_component', { name: 'button', names: ['button'] });
  ok(batchBoth.isError === true && /not both/.test(batchBoth.content[0].text), 'atlas_get_component rejects name and names together');
  const batchTooMany = await callTool('atlas_get_component', { names: Array.from({ length: 21 }, () => 'button') });
  ok(batchTooMany.isError === true && /at most 20/.test(batchTooMany.content[0].text), 'atlas_get_component names caps a batch at 20');
  const lcSub = textOf(await callTool('atlas_list_components', { query: 'orm' }));
  ok(lcSub.total === 0, 'atlas_list_components query matches whole words, not substrings inside words', String(lcSub.total));
  // 3.19: component CSS classes, CSS section and JS enhancer; class names are searchable
  const gBtn = textOf(await callTool('atlas_get_component', { name: 'button' }));
  ok(Array.isArray(gBtn.classes) && gBtn.classes.includes('atlas-button') && gBtn.classes.includes('atlas-button__icon') && gBtn.cssSection === 'button' && gBtn.jsEnhancer === null, 'atlas_get_component returns the component CSS classes, CSS section and null JS enhancer', JSON.stringify({ classes: gBtn.classes && gBtn.classes.length, cssSection: gBtn.cssSection, jsEnhancer: gBtn.jsEnhancer }));
  const gDlg = textOf(await callTool('atlas_get_component', { name: 'dialog' }));
  ok(gDlg.jsEnhancer === 'dialog' && gDlg.cssSection === 'dialog' && gDlg.classes.includes('atlas-dialog') && gDlg.classes.includes('atlas-dialog__title'), 'atlas_get_component returns the JS enhancer and classes for dialog', JSON.stringify({ jsEnhancer: gDlg.jsEnhancer, classes: gDlg.classes }));
  const gTf = textOf(await callTool('atlas_get_component', { name: 'text-field' }));
  ok(gTf.classes.includes('atlas-text-field') && gTf.classes.length >= 1, 'atlas_get_component returns the classes of the text-field CSS section', JSON.stringify(gTf.classes));
  const gSearchCls = textOf(await callTool('atlas_search', { query: 'atlas-dialog__title', kind: 'component', limit: 5 }));
  ok(gSearchCls.results[0] && gSearchCls.results[0].id === 'dialog', 'atlas_search finds a component by its CSS class name', JSON.stringify(gSearchCls.results.slice(0, 2)));
  const gSearchCls2 = textOf(await callTool('atlas_search', { query: 'atlas-button__icon', limit: 5 }));
  ok(gSearchCls2.results[0] && gSearchCls2.results[0].kind === 'component' && gSearchCls2.results[0].id === 'button' && /belongs to the button component/.test(gSearchCls2.hint || ''), 'atlas_search ranks a component first for its CSS class name with a hint', JSON.stringify(gSearchCls2.results.slice(0, 2)));
  // 3.27: a CSS class lookup returns strong matches only, the owning component first, 10 by default with limit for more
  const cBtn = textOf(await callTool('atlas_search', { query: 'atlas-button' }));
  ok(cBtn.results[0] && cBtn.results[0].kind === 'component' && cBtn.results[0].id === 'button', 'atlas_search atlas-button puts the owning component first', JSON.stringify(cBtn.results.slice(0, 2)));
  ok(cBtn.total === cBtn.results.length && cBtn.total <= 10, 'atlas_search atlas-button returns strong matches only (10 or fewer, no token flood)', `total ${cBtn.total}, rows ${cBtn.results.length}`);
  ok(cBtn.results.every((r) => r.kind === 'component' && Array.isArray(r.matchedClasses) && r.matchedClasses.includes('atlas-button')), 'atlas_search class results are components that own the class', JSON.stringify(cBtn.results.map((r) => r.id)));
  const cBtnMore = textOf(await callTool('atlas_search', { query: 'atlas-button', limit: 50 }));
  ok(cBtnMore.results.length === cBtn.total && cBtnMore.total === cBtn.total, 'atlas_search class query accepts limit for more results', `${cBtnMore.results.length} vs ${cBtn.total}`);
  const cTitle = textOf(await callTool('atlas_search', { query: 'atlas-dialog__title' }));
  ok(cTitle.total === 1 && cTitle.results[0] && cTitle.results[0].id === 'dialog', 'atlas_search atlas-dialog__title is one strong match (dialog)', JSON.stringify({ total: cTitle.total, top: cTitle.results[0] && cTitle.results[0].id }));
  const cShort = textOf(await callTool('atlas_search', { query: 'dialog__title' }));
  ok(cShort.total === 1 && cShort.results[0] && cShort.results[0].id === 'dialog', 'atlas_search accepts a class name without the atlas- prefix', JSON.stringify({ total: cShort.total, top: cShort.results[0] && cShort.results[0].id }));
  const cBad = textOf(await callTool('atlas_search', { query: 'atlas-zzz' }));
  ok(cBad.total === 0 && /No Atlas CSS class named atlas-zzz/.test(cBad.hint || ''), 'atlas_search an unknown atlas-* class does not flood every token and says so', JSON.stringify({ total: cBad.total, hint: cBad.hint }));
  // 3.28: component titles in MCP results are sentence case (Text field, not Text-Field)
  const cTitleCase = textOf(await callTool('atlas_search', { query: 'text field', kind: 'component', limit: 5 }));
  const tfRow = cTitleCase.results.find((r) => r.id === 'text-field');
  ok(tfRow && tfRow.title === 'Text field' && !/Text-Field/.test(JSON.stringify(cTitleCase.results)), 'atlas_search titles are sentence case (Text field)', JSON.stringify(cTitleCase.results.slice(0, 2).map((r) => r.title)));
  const lcAll = textOf(await callTool('atlas_list_components', { group: 'forms' }));
  ok(lcAll.components.every((c) => !/-/.test(c.title)), 'atlas_list_components titles are sentence case', JSON.stringify(lcAll.components.slice(0, 3).map((c) => c.title)));
  // 4. resources and prompts
  const rl = await request('resources/list');
  const uris = (rl.result && rl.result.resources || []).map((r) => r.uri);
  ok(uris.includes('atlas://docs/llms.txt') && uris.includes('atlas://contracts/button') && uris.includes('atlas://data/rules'), 'resources/list covers docs, data and contracts', `count ${uris.length}`);
  const llms = await request('resources/read', { uri: 'atlas://docs/llms.txt' });
  ok(llms.result && llms.result.contents[0].text.includes('# Atlas Design'), 'resources/read llms.txt');
  const crules = await request('resources/read', { uri: 'atlas://data/rules' });
  ok(crules.result && JSON.parse(crules.result.contents[0].text).rules.length >= 10, 'resources/read rules');
  const cbutton = await request('resources/read', { uri: 'atlas://contracts/button' });
  ok(cbutton.result && JSON.parse(cbutton.result.contents[0].text).name === 'button', 'resources/read button contract');
  const missingRes = await request('resources/read', { uri: 'atlas://contracts/not-real' });
  ok(missingRes.error && missingRes.error.code === -32002, 'resources/read unknown resource error');

  const pl = await request('prompts/list');
  ok(pl.result && pl.result.prompts.length === 2 && pl.result.prompts.some((p) => p.name === 'use_atlas'), 'prompts/list');
  const pg = await request('prompts/get', { name: 'use_atlas', arguments: { task: 'Pricing page' } });
  ok(pg.result && /Pricing page/.test(pg.result.messages[0].content.text) && /atlas_validate_html/.test(pg.result.messages[0].content.text), 'prompts/get use_atlas');
  const pgMissing = await request('prompts/get', { name: 'atlas_component_reference', arguments: {} });
  ok(pgMissing.error && pgMissing.error.code === -32602, 'prompts/get component reference requires its component');

  // 5. protocol edges
  const unknownTool = await request('tools/call', { name: 'atlas_nope', arguments: {} });
  ok(unknownTool.error && unknownTool.error.code === -32602, 'unknown tool JSON-RPC error');
  const unknownMethod = await request('nope/method');
  ok(unknownMethod.error && unknownMethod.error.code === -32601, 'unknown method JSON-RPC error');
  const parseErr = await rawLine('{not json');
  ok(parseErr.includes('-32700'), 'parse error response', parseErr.slice(0, 80));
  const badReq = await rawLine(JSON.stringify({ jsonrpc: '2.0' }));
  ok(badReq.includes('-32600') && badReq.includes('"id":null'), 'invalid request without an id gets an id-null error', badReq.slice(0, 80));
  notify('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-proof', version: '1.0.0' } });
  const pingAfter = await request('ping');
  ok(pingAfter.result && Object.keys(pingAfter.result).length === 0, 'initialize sent as a notification gets no reply');
  ok(stray.every((l) => l.includes('"id":null')), 'no stray non-protocol stdout', stray.slice(0, 2).join(' | '));

  // 6. 3.24: hosted MCP over Streamable HTTP (Cloudflare Worker entry) with the site's assets as its data
  {
    const { default: worker } = await import('../mcp/worker.mjs');
    const { SUPPORTED_PROTOCOLS: httpProtocols } = await import('../mcp/rpc.mjs');
    const assets = {
      async fetch(req) {
        const rel = decodeURIComponent(new URL(req.url).pathname.replace(/^\/+/, ''));
        const file = path.join(root, rel);
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return new Response('not found', { status: 404 });
        return new Response(fs.readFileSync(file), { status: 200 });
      },
    };
    const env = { ASSETS: assets };
    const origin = 'https://atlas-designs.tabish-kumri.workers.dev';
    const callHttp = (body, init = {}) => worker.fetch(new Request(origin + '/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...(init.headers || {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }), env);
    const hInit = await callHttp({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-proof', version: '1.0.0' } } });
    const hInitBody = hInit.status === 200 ? await hInit.json() : null;
    ok(hInitBody && hInitBody.result && hInitBody.result.serverInfo.name === 'atlas-design' && hInitBody.result.serverInfo.version === manifest.version && hInitBody.result.protocolVersion === '2025-06-18' && !!(hInitBody.result.capabilities && hInitBody.result.capabilities.tools), 'HTTP /mcp initialize answers with the server info and version', JSON.stringify(hInitBody && hInitBody.result && hInitBody.result.serverInfo));
    ok((hInit.headers.get('content-type') || '').includes('application/json') && hInit.headers.get('access-control-allow-origin') === '*', 'HTTP /mcp answers JSON with CORS', hInit.headers.get('content-type') + ' ' + hInit.headers.get('access-control-allow-origin'));
    const hNotif = await callHttp({ jsonrpc: '2.0', method: 'notifications/initialized' });
    ok(hNotif.status === 202 && (await hNotif.text()) === '', 'HTTP /mcp answers a notification with 202 and no body', String(hNotif.status));
    const hList = await callHttp({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const hListBody = await hList.json();
    ok(hListBody.result && hListBody.result.tools.length === manifest.tools.length && hListBody.result.tools.map((t) => t.name).join(',') === manifest.tools.join(','), 'HTTP /mcp tools/list is the same tool set as stdio and the manifest', hListBody.result && String(hListBody.result.tools.length));
    const hInfo = await callHttp({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'atlas_info', arguments: {} } });
    const hInfoBody = await hInfo.json();
    ok(hInfoBody.result && JSON.parse(hInfoBody.result.content[0].text).version === manifest.version, 'HTTP /mcp tools/call atlas_info answers with the release version');
    const hComp = await callHttp({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'atlas_get_component', arguments: { name: 'button' } } });
    const hCompBody = await hComp.json();
    ok(hCompBody.result && JSON.parse(hCompBody.result.content[0].text).classes.includes('atlas-button'), 'HTTP /mcp tools/call atlas_get_component returns the component markup and classes');
    const hRes = await callHttp({ jsonrpc: '2.0', id: 5, method: 'resources/read', params: { uri: 'atlas://contracts/button' } });
    const hResBody = await hRes.json();
    ok(hResBody.result && JSON.parse(hResBody.result.contents[0].text).name === 'button', 'HTTP /mcp resources/read serves component contracts');
    const hBatch = await callHttp([{ jsonrpc: '2.0', id: 6, method: 'ping' }, { jsonrpc: '2.0', method: 'notifications/initialized' }]);
    const hBatchBody = await hBatch.json();
    ok(hBatch.status === 200 && Array.isArray(hBatchBody) && hBatchBody.length === 1 && hBatchBody[0].id === 6, 'HTTP /mcp answers a batch with one response per request', JSON.stringify(hBatchBody));
    const hBad = await callHttp('{not json');
    ok(hBad.status === 400 && (await hBad.text()).includes('-32700'), 'HTTP /mcp malformed JSON gets a 400 parse error', String(hBad.status));
    const hGet = await worker.fetch(new Request(origin + '/mcp', { method: 'GET' }), env);
    ok(hGet.status === 405 && (hGet.headers.get('allow') || '').includes('POST'), 'HTTP GET /mcp gets 405 with Allow POST', String(hGet.status));
    const hOpts = await worker.fetch(new Request(origin + '/mcp', { method: 'OPTIONS' }), env);
    ok(hOpts.status === 204 && hOpts.headers.get('access-control-allow-origin') === '*', 'HTTP OPTIONS /mcp preflight gets 204 with CORS', String(hOpts.status));
    const hVer = await callHttp({ jsonrpc: '2.0', id: 7, method: 'ping' }, { headers: { 'MCP-Protocol-Version': '1999-01-01' } });
    ok(hVer.status === 400, 'HTTP /mcp rejects an unsupported MCP-Protocol-Version header with 400', String(hVer.status));
    const hProto = await callHttp({ jsonrpc: '2.0', id: 8, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'x', version: '1' } } });
    const hProtoBody = await hProto.json();
    ok(hProtoBody.result && httpProtocols.includes(hProtoBody.result.protocolVersion), 'HTTP /mcp negotiates an unknown protocol version to a supported one', hProtoBody.result && hProtoBody.result.protocolVersion);
    const hAsset = await worker.fetch(new Request(origin + '/index.html'), env);
    ok(hAsset.status === 200, 'the worker passes every path other than /mcp through to the static assets', String(hAsset.status));
    const wrangler = JSON.parse(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8'));
    ok(wrangler.name === 'atlas-designs' && wrangler.main === '_core/mcp/worker.mjs' && wrangler.assets && wrangler.assets.directory === '.' && wrangler.assets.binding === 'ASSETS' && Array.isArray(wrangler.assets.run_worker_first) && wrangler.assets.run_worker_first.includes('/mcp') && (wrangler.compatibility_flags || []).includes('nodejs_compat'), 'wrangler.jsonc routes only /mcp to the worker and keeps the site assets');
    ok(manifest.http && manifest.http.url === origin + '/mcp' && manifest.http.transport === 'streamable-http' && manifest.http.entry === '_core/mcp/worker.mjs', 'the manifest publishes the hosted MCP endpoint', JSON.stringify(manifest.http));
  }
} catch (e) {
  failures.push(`exception: ${e && e.stack ? e.stack : e}`);
} finally {
  child.stdin.end();
  child.kill();
}
if (stderr.trim()) failures.push(`server stderr: ${stderr.trim()}`);

if (failures.length) {
  console.log(`mcp-proof failed: ${failures.length} of ${checks} checks`);
  for (const f of failures) console.log('  FAIL ' + f);
  process.exit(1);
}
console.log(`mcp-proof: all ${checks} checks passed (initialize, tools, resources, prompts, validation, errors)`);
