#!/usr/bin/env node
// ==========================================================================
// Atlas Design build. One small script, no dependencies (Node 22 LTS or later).
//
//   node _core/build/build.mjs           rebuild every generated part, then check the whole system
//   node _core/build/build.mjs --check   change nothing; exit 1 if a generated part is stale or a check fails
//
// Sources you edit (one place for each fact):
//   _core/primitives.json, _core/semantics.json   every token (DTCG 2025.10 typed values)
//   _core/component-tokens.json                    tier-3 component tokens (aliases to semantic tokens)
//   _core/contrast-high.json                       high-contrast semantic overrides (data-contrast="high")
//   _core/agent-interaction.json                   agent interaction pattern set (atlas.agent/1)
//   _core/feedback.json                            haptic patterns and opt-in audio cue tokens (atlas.feedback/1)
//   _core/brands.json                             brands
//   _core/atlas.data.js                            component specs, examples and guides (everything except "tokens", "brands" and "registry.counts")
//   _core/atlas.css                               styles (except the parts below)
//   _core/src/*.js                                the script, one file per section,
//                                               assembled in filename order
//                                               (000-header.js first, then 001-... in section order)
//   const version in _core/src/086-entry.js       the version
//
// Written by this script (do not edit by hand):
//   _core/atlas.css    section 3 (Tokens), the version line and the contents list
//   _core/atlas.js     the whole file: _core/src/*.js assembled, with the version line and the contents list stamped
//   _core/atlas.data.js  "tokens", "scaleDesc", "brands" and "registry.counts"
//   _core/brands.css   the block between the atlas:brands markers
//   _core/contracts/<name>.json and index.json   component contracts generated from the specs
//   ai/llms.txt, ai/llms-full.txt, ai/sitemap.xml, ai/robots.txt (+ root _redirects)   the machine-readable docs surface
//   _external/*   the pure DTCG token export and platform token exports (JSON, CSS and platform code)
// ==========================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { validateHtml } from './validate.mjs';
import { validateDTCG, SCHEMA_SHA256 } from './dtcg-schema.mjs';
import { MCP_TOOLS, MCP_PROMPTS, SERVER_NAME as MCP_SERVER_NAME } from '../mcp/core.mjs';
import { checkLifecycle } from './lifecycle.mjs';
import { buildPlatforms } from './platforms.mjs';
import { buildNativePlatforms } from './platforms-native.mjs';
import { governanceDoc, platformsDoc } from './docs-content.mjs';

const CORE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(CORE, '..', '..');
const CHECK = process.argv.includes('--check');
const errors = [];
const warnings = [];
const written = [];
const pending = [];
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);
function write(p, text) {
  const full = path.join(ROOT, p);
  const old = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
  if (old === text) return;
  if (CHECK) { fail(`${p} is out of date. Run: node _core/build/build.mjs`); return; }
  pending.push([full, text, p]); // written only if every check passes
}
// JSON objects put integer-like keys ("0", "50") before the others, which would reorder scales such as
// space (px, 0, 0-5, 1...). Token files are read with every key prefixed by "~" to keep file order.
const K = (k) => k.slice(1);
function parseJson(p) {
  try { return JSON.parse(read(p).replace(/"(?:[^"\\]|\\.)*"|[^"]+/g, (tok, at, all) => (tok[0] === '"' && /^\s*:/.test(all.slice(at + tok.length, at + tok.length + 20)) ? `"~${tok.slice(1)}` : tok))); } catch (e) { console.error(`${p}: invalid JSON. ${e.message}`); process.exit(1); }
}

// ---------------------------------------------------------------- 1. inputs
let css = read('_core/atlas.css');
// atlas.js is assembled from _core/src/*.js, in filename order: 000-header.js (the file header, which carries the
// contents list) then one file per numbered section in section order. Nothing under _core/src is generated; the
// version line and the contents list are stamped onto the assembled text below and the result is written as
// _core/atlas.js, which stays the only script anyone ships.
const SRC = '_core/src';
const srcFiles = fs.existsSync(path.join(ROOT, SRC))
  ? fs.readdirSync(path.join(ROOT, SRC)).filter((f) => f.endsWith('.js')).sort()
  : [];
if (!srcFiles.length) { console.error(`${SRC}: no .js modules found. _core/atlas.js is assembled from them.`); process.exit(1); }
let js = srcFiles.map((f) => read(`${SRC}/${f}`)).join('');
// One section title per module. A duplicate almost always means a renamed module was left behind as
// well as its replacement, which would assemble two copies into atlas.js and break the script.
{
  const seenSection = new Map();
  for (const f of srcFiles) {
    const m = read(`${SRC}/${f}`).match(/^\/\/ =+\n\/\/ ([^\n]+)\n\/\/ =+\n/m);
    if (!m) continue;
    if (seenSection.has(m[1])) fail(`${SRC}: the section "${m[1]}" is in both ${seenSection.get(m[1])} and ${f}. A renamed module and its old file are both here; delete the old one.`);
    else seenSection.set(m[1], f);
  }
}
const DATA_HEAD = 'window.ATLAS_DATA = ';
const dataText = read('_core/atlas.data.js');
const dataAt = dataText.indexOf(DATA_HEAD);
if (dataAt < 0) { console.error('_core/atlas.data.js: "window.ATLAS_DATA = " not found.'); process.exit(1); }
const dataPreamble = dataText.slice(0, dataAt);
let D;
try { D = JSON.parse(dataText.slice(dataAt + DATA_HEAD.length).trim().replace(/;\s*$/, '')); } catch (e) { console.error(`_core/atlas.data.js: the value after "window.ATLAS_DATA = " is not valid JSON. ${e.message}`); process.exit(1); }
const PRIM = parseJson('_core/primitives.json');
const SEM = parseJson('_core/semantics.json');
const BRANDS = parseJson('_core/brands.json');
const COMP = JSON.parse(read('_core/component-tokens.json'));
const HIGH = JSON.parse(read('_core/contrast-high.json'));
const AGENT = JSON.parse(read('_core/agent-interaction.json'));
const customCss = read('_core/brands.css');

const version = (js.match(/^const version = '([^']+)';$/m) || [])[1];
if (!version || !/^\d+\.\d+(?:\.\d+)?$/.test(version)) { console.error("_core/src/086-entry.js: const version = 'X.Y'; not found."); process.exit(1); }
const SITE_URL = 'https://atlas-designs.tabish-kumri.workers.dev';

// ---------------------------------------------------------------- 2. tokens
const TYPES = new Set(['color', 'dimension', 'fontFamily', 'fontWeight', 'number', 'duration', 'cubicBezier', 'shadow']);
const MODES = { dark: 'theme', compact: 'density', spacious: 'density', reduced: 'motion' };
const REF = /\{([^{}]+)\}/g;
const tokens = []; // in file order: primitives first
const byPath = new Map();
const groupDesc = new Map();
const deTilde = (x) => Array.isArray(x) ? x.map(deTilde) : (x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [K(k), deTilde(v)])) : x);
const isAlias = (v) => typeof v === 'string' && /^\{[^{}]+\}$/.test(v.trim());
const hexByte = (x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0');
const badKeys = (o, allowed) => (!o || typeof o !== 'object' || Array.isArray(o)) ? ['not an object'] : Object.keys(o).filter((k) => !allowed.includes(k));
// Accept only DTCG 2025.10 typed $value structures or a standard {alias} string; return the CSS value string/array/object.
function typedToCss(type, raw, where) {
  if (isAlias(raw)) return raw;
  if (type === 'color') {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { fail(`${where}: a color $value must be a typed DTCG 2025.10 value {colorSpace, components, alpha?} or a {alias} string.`); return null; }
    const extra = badKeys(raw, ['colorSpace', 'components', 'alpha', 'hex']);
    if (extra.length) fail(`${where}: color $value has unexpected ${extra.join(', ')}.`);
    if (raw.colorSpace !== 'srgb') fail(`${where}: color $value.colorSpace must be "srgb" (got ${JSON.stringify(raw.colorSpace)}).`);
    if (!Array.isArray(raw.components) || raw.components.length !== 3 || !raw.components.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1)) fail(`${where}: color $value.components must be three numbers from 0 to 1.`);
    if (raw.alpha !== undefined && !(typeof raw.alpha === 'number' && Number.isFinite(raw.alpha) && raw.alpha >= 0 && raw.alpha <= 1)) fail(`${where}: color $value.alpha must be between 0 and 1.`);
    if (raw.hex !== undefined && !/^#[0-9a-fA-F]{6}$/.test(raw.hex)) fail(`${where}: color $value.hex must be a 6-digit hex string.`);
    if (extra.length || raw.colorSpace !== 'srgb' || !Array.isArray(raw.components) || raw.components.length !== 3 || !raw.components.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1)) return null;
    const base = raw.hex ? raw.hex.toLowerCase() : `#${raw.components.map(hexByte).join('')}`;
    return raw.alpha !== undefined && raw.alpha < 1 ? `${base}${hexByte(raw.alpha)}` : base;
  }
  if (type === 'dimension' || type === 'duration') {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { fail(`${where}: a ${type} $value must be a typed DTCG 2025.10 object {value, unit} or a {alias} string.`); return null; }
    const extra = badKeys(raw, ['value', 'unit']);
    if (extra.length) fail(`${where}: ${type} $value has unexpected ${extra.join(', ')}.`);
    const units = type === 'dimension' ? ['px', 'rem'] : ['ms', 's'];
    if (!(typeof raw.value === 'number' && Number.isFinite(raw.value))) fail(`${where}: ${type} $value.value must be a JSON number.`);
    if (!units.includes(raw.unit)) fail(`${where}: ${type} $value.unit must be one of ${units.join(', ')} (got ${JSON.stringify(raw.unit)}).`);
    if (extra.length || typeof raw.value !== 'number' || !Number.isFinite(raw.value) || !units.includes(raw.unit)) return null;
    return `${raw.value}${raw.unit}`;
  }
  if (type === 'number' || type === 'fontWeight') {
    const ok = typeof raw === 'number' && Number.isFinite(raw) && (type !== 'fontWeight' || (raw >= 1 && raw <= 1000));
    if (!ok) { fail(`${where}: ${type} $value must be a JSON number${type === 'fontWeight' ? ' from 1 to 1000' : ''} or a {alias} string.`); return null; }
    return String(raw);
  }
  if (type === 'cubicBezier') {
    if (!(Array.isArray(raw) && raw.length === 4 && raw.every((n) => typeof n === 'number' && Number.isFinite(n)))) { fail(`${where}: cubicBezier $value must be an array of four numbers or a {alias} string.`); return null; }
    return raw;
  }
  if (type === 'fontFamily') {
    const ok = (typeof raw === 'string' && raw.trim()) || (Array.isArray(raw) && raw.length > 0 && raw.every((x) => typeof x === 'string' && x.trim()));
    if (!ok) { fail(`${where}: fontFamily $value must be a font name or an array of font names.`); return null; }
    return raw;
  }
  if (type === 'shadow') {
    const one = (o) => {
      if (!o || typeof o !== 'object' || Array.isArray(o)) { fail(`${where}: shadow $value must be an object or an array of shadow objects.`); return null; }
      const extra = badKeys(o, ['color', 'offsetX', 'offsetY', 'blur', 'spread', 'inset']);
      if (extra.length) fail(`${where}: shadow object has unexpected ${extra.join(', ')}.`);
      const out = {};
      for (const f of ['color', 'offsetX', 'offsetY', 'blur', 'spread']) {
        if (!(f in o)) { fail(`${where}: shadow object is missing ${f}.`); return null; }
        out[f] = f === 'color' ? typedToCss('color', o[f], `${where}.color`) : typedToCss('dimension', o[f], `${where}.${f}`);
      }
      if (o.inset !== undefined) { if (typeof o.inset !== 'boolean') fail(`${where}: shadow inset must be a boolean.`); else if (o.inset) out.inset = true; }
      return out;
    };
    if (Array.isArray(raw)) return raw.map(one);
    return one(raw);
  }
  fail(`${where}: unsupported $type "${type}".`);
  return null;
}
function collect(node, trail, layer, file) {
  for (const [key, v] of Object.entries(node)) {
    const k = K(key);
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    const p = [...trail, k];
    if (!('~$value' in v)) { if (v['~$description']) groupDesc.set(p.join('.'), v['~$description']); collect(v, p, layer, file); continue; }
    const id = p.join('.');
    const ext = (v['~$extensions'] && v['~$extensions']['~atlas']) || {};
    const rawModes = Object.fromEntries(Object.entries(ext['~modes'] || {}).map(([m, x]) => [K(m), deTilde(x)]));
    const expInfo = ext['~expression'] ? deTilde(ext['~expression']) : null;
    const exp = expInfo ? { type: expInfo.type, formula: expInfo.formula } : null;
    const where = `${file} ${id}`;
    const type = v['~$type'];
    if (!TYPES.has(type)) fail(`${where}: unknown $type "${type}". DTCG 2025.10 allows color, dimension, fontFamily, fontWeight, number, duration, cubicBezier and shadow here.`);
    const status = ext['~status'] || '';
    if (status && !['experimental','deprecated'].includes(status)) fail(`${where}: unknown $extensions.atlas.status "${status}". Use "experimental", "deprecated" or omit for stable.`);
    if (!String(v['~$description'] || '').trim()) fail(`${where}: $description is required; say when a designer should use this token, not only its value.`);
    const rawVal = deTilde(v['~$value']);
    const fallback = typedToCss(type, rawVal, `${where} $value`);
    const modes = {};
    const typedModes = {};
    for (const [m, mv] of Object.entries(rawModes)) {
      modes[m] = typedToCss(type, mv, `${where} mode ${m}`);
      typedModes[m] = mv;
    }
    if (exp) {
      if (!['calc', 'clamp', 'em'].includes(exp.type)) fail(`${where}: $extensions.atlas.expression.type must be calc, clamp or em (got ${JSON.stringify(exp.type)}).`);
      if (typeof exp.formula !== 'string' || !exp.formula.trim()) fail(`${where}: $extensions.atlas.expression.formula must be a non-empty string.`);
      if (exp.type === 'calc' && !/^\{[^{}]+\}\s*\*\s*\{[^{}]+\}$/.test(String(exp.formula))) fail(`${where}: a calc expression formula must be A * B with two {references}.`);
      if (exp.type === 'clamp' && !/^clamp\([^;{}]+\)$/.test(String(exp.formula))) fail(`${where}: a clamp expression formula must be clamp(...).`);
      if (exp.type === 'em' && !/^-?[\d.]+em$/.test(String(exp.formula))) fail(`${where}: an em expression formula must be a single em value.`);
    }
    const removalVersion = ext['~removalVersion'] || '';
    if (status === 'deprecated') { if (!/^[2-9]\d*\.\d+\.\d+$/.test(removalVersion)) fail(`${where}: deprecated tokens need $extensions.atlas.removalVersion set to the removal release (a major version, 2.0.0 or later).`); }
    else if (removalVersion) fail(`${where}: removalVersion is only allowed on deprecated tokens.`);
    const t = { id, layer, file, type, value: exp ? exp.formula : fallback, fallback, typed: rawVal, modes, typedModes, description: v['~$description'] || '', cssVar: ext['~cssVar'], status, removalVersion, expression: exp, deprecated: v['~$deprecated'] === true };
    if (status === 'deprecated' && v['~$deprecated'] !== true) fail(`${where}: deprecated status requires "$deprecated": true.`);
    if (status !== 'deprecated' && v['~$deprecated'] !== undefined) fail(`${where}: "$deprecated" is set but $extensions.atlas.status is not "deprecated".`);
    const expectVar = layer === 'primitive' ? `--atlas-p-${p.join('-')}` : `--atlas-${p.join('-')}`;
    if (t.cssVar !== expectVar) fail(`${where}: $extensions.atlas.cssVar must be ${expectVar}.`);
    for (const m of Object.keys(t.modes)) if (!MODES[m]) fail(`${where}: unknown mode "${m}". Use ${Object.keys(MODES).join(', ')}.`);
    const sets = new Set(Object.keys(t.modes).map((m) => MODES[m]));
    if (sets.size > 1) fail(`${where}: modes mix ${[...sets].join(' and ')}; one token belongs to one mode set.`);
    if (layer === 'primitive' && Object.keys(t.modes).length) fail(`${where}: primitives have no modes; put the switch in a semantic token.`);
    t.set = [...sets][0] || (typeof t.value === 'string' && /\{density\.scale\}/.test(t.value) ? 'densitySpace' : 'base');
    if (byPath.has(id)) fail(`${where}: defined twice.`);
    byPath.set(id, t);
    tokens.push(t);
  }
}
collect(PRIM, [], 'primitive', '_core/primitives.json');
collect(SEM, [], 'semantic', '_core/semantics.json');

// ---------------------------------------------------------------- 2a. feedback cues (haptics and audio)
const CUE_GROUPS = { haptic: ['light', 'medium', 'heavy', 'success', 'warning', 'error'], audio: ['success', 'error', 'warning', 'notification'] };
const cueTokens = [];
{
  let FB;
  try { FB = JSON.parse(read('_core/feedback.json')); } catch (e) { fail(`_core/feedback.json: invalid JSON. ${e.message}`); FB = {}; }
  const fbPat = FB.$extensions && FB.$extensions.atlas && FB.$extensions.atlas.pattern;
  if (fbPat !== 'atlas.feedback/1') fail('_core/feedback.json: $extensions.atlas.pattern must be "atlas.feedback/1".');
  for (const [g, names] of Object.entries(CUE_GROUPS)) {
    const grp = FB[g];
    if (!grp || typeof grp !== 'object' || Array.isArray(grp)) { fail(`_core/feedback.json: group "${g}" is missing.`); continue; }
    const extra = Object.keys(grp).filter((k) => !k.startsWith('$') && !names.includes(k));
    if (extra.length) fail(`_core/feedback.json ${g}: unexpected entries ${extra.join(', ')}.`);
    if (!String(grp.$description || '').trim()) fail(`_core/feedback.json ${g}: $description is required.`);
    for (const n of names) {
      const raw = grp[n];
      const where = `_core/feedback.json ${g}.${n}`;
      if (!raw || typeof raw !== 'object') { fail(`${where}: token is missing.`); continue; }
      const ext = raw.$extensions && raw.$extensions.atlas;
      if (raw.$type !== 'duration') fail(`${where}: $type must be "duration" (DTCG 2025.10 typed duration value).`);
      const dv = raw.$value;
      if (!dv || typeof dv !== 'object' || dv.unit !== 'ms' || typeof dv.value !== 'number' || !Number.isFinite(dv.value) || dv.value <= 0) fail(`${where}: $value must be a typed duration {value, unit: "ms"}.`);
      if (!String(raw.$description || '').trim()) fail(`${where}: $description is required.`);
      if (!ext || typeof ext !== 'object') { fail(`${where}: $extensions.atlas is required.`); continue; }
      const cssVar = `--atlas-${g}-${n}`;
      if (ext.cssVar !== cssVar) fail(`${where}: $extensions.atlas.cssVar must be ${cssVar}.`);
      if (!(Number.isFinite(ext.durationMs) && ext.durationMs > 0 && ext.durationMs <= 1000)) fail(`${where}: durationMs must be a number of milliseconds above 0 and at most 1000.`);
      if (dv && dv.unit === 'ms' && dv.value !== ext.durationMs) fail(`${where}: $value.value (${dv.value}) must equal $extensions.atlas.durationMs (${ext.durationMs}).`);
      if (ext.status && !['experimental','deprecated'].includes(ext.status)) fail(`${where}: unknown $extensions.atlas.status "${ext.status}". Use "experimental", "deprecated" or omit for stable.`);
      if (g === 'haptic') {
        if (!(Number.isFinite(ext.intensity) && ext.intensity > 0 && ext.intensity <= 1)) fail(`${where}: intensity must be a number above 0 and at most 1.`);
      } else {
        if (typeof ext.tone !== 'string' || !ext.tone.trim()) fail(`${where}: tone must describe the sound.`);
        if (ext.optIn !== true) fail(`${where}: audio cues must set $extensions.atlas.optIn to true; audio is never on by default.`);
      }
      if (typeof ext.label !== 'string' || !ext.label.trim()) fail(`${where}: $extensions.atlas.label must carry the cue description shown in CSS and docs.`);
      if (byPath.has(`${g}.${n}`)) fail(`${where}: defined twice.`);
      const label = typeof ext.label === 'string' && ext.label.trim() ? ext.label : `${dv.value}${dv.unit}`;
      const t = { id: `${g}.${n}`, layer: 'semantic', file: '_core/feedback.json', type: 'duration', value: label, fallback: label, typed: dv, modes: {}, typedModes: {}, description: raw.$description, cssVar, status: ext.status || '', set: 'base', cue: g, durationMs: ext.durationMs, intensity: ext.intensity, tone: ext.tone, optIn: ext.optIn === true };
      byPath.set(t.id, t);
      tokens.push(t);
      cueTokens.push(t);
    }
  }
  warnings.push(`feedback cues: ${cueTokens.filter((t) => t.cue === 'haptic').length} haptic patterns, ${cueTokens.filter((t) => t.cue === 'audio').length} audio cues (opt-in, off by default)`);
}
const byVar = new Map(tokens.map((t) => [t.cssVar, t]));

// references: they resolve, primitives never point at semantics, and nothing loops
const refsOf = (v) => typeof v === 'string' ? [...v.matchAll(REF)].map((m) => m[1]) : Array.isArray(v) ? v.flatMap(refsOf) : (v && typeof v === 'object') ? Object.values(v).flatMap(refsOf) : [];
for (const t of tokens) {
  for (const v of [t.value, ...Object.values(t.modes)]) {
    for (const r of refsOf(v)) {
      const target = byPath.get(r);
      if (!target) fail(`${t.file} ${t.id}: {${r}} does not exist.`);
      else if (t.layer === 'primitive' && target.layer === 'semantic') fail(`${t.file} ${t.id}: a primitive may not point at the semantic token {${r}}.`);
    }
  }
}
// valueIn(token, mode) gives the raw value of a token in a mode ("light", "dark", "compact", ...)
const modeKey = (t, mode) => (t.modes[mode] !== undefined ? mode : null);
const rawIn = (t, mode) => { const k = modeKey(t, mode); return k ? t.modes[k] : t.value; };
const GENERIC_FONTS = new Set(['serif','sans-serif','monospace','cursive','fantasy','system-ui','ui-serif','ui-sans-serif','ui-monospace','ui-rounded','emoji','math','fangsong']);
const fontList = (arr) => arr.map((x) => { const s = String(x).trim(); return (GENERIC_FONTS.has(s) || /^['"].*['"]$/.test(s)) ? s : "'" + s + "'"; }).join(', ');
const shadowCss = (o) => { const f = (k) => (o[k] === undefined ? '0px' : String(o[k])); return `${f('offsetX')} ${f('offsetY')} ${f('blur')} ${f('spread')} ${f('color')}`; };
function resolve(t, mode, seen = []) {
  if (seen.includes(t.id)) { fail(`Reference loop: ${[...seen, t.id].join(' -> ')}.`); return ''; }
  const v = rawIn(t, mode);
  const rep = (s) => String(s).replace(REF, (_, r) => { const u = byPath.get(r); return u ? resolve(u, mode, [...seen, t.id]) : ''; });
  if (typeof v === 'string') return rep(v);
  if (Array.isArray(v) && t.type === 'cubicBezier') return `cubic-bezier(${v.map((n) => rep(String(n))).join(', ')})`;
  if (Array.isArray(v) && t.type === 'fontFamily') return fontList(v.map(rep));
  if (t.type === 'shadow') { const one = (o) => shadowCss({ offsetX: rep(o.offsetX), offsetY: rep(o.offsetY), blur: rep(o.blur), spread: o.spread === undefined ? '0px' : rep(o.spread), color: rep(o.color) }); return Array.isArray(v) ? v.map(one).join(', ') : one(v); }
  return String(v);
}
function parseDim(v) {
  const m = String(v).trim().match(/^(-?[\d.]+)(rem|px)$/);
  if (m) return [parseFloat(m[1]), m[2]];
  if (String(v).trim() === '0') return [0, 'rem'];
  return null;
}
function evalExpressionAt(tk, mode) {
  if (!tk.expression) return resolve(tk, mode);
  if (tk.expression.type === 'clamp' || tk.expression.type === 'em') return tk.expression.formula;
  const m = String(tk.expression.formula).match(/^\{([^{}]+)\}\s*\*\s*\{([^{}]+)\}$/);
  if (!m) { fail(`expression ${tk.id}: only A * B calc expressions are supported (got ${tk.expression.formula}).`); return ''; }
  const a = byPath.get(m[1]), b = byPath.get(m[2]);
  if (!a || !b) { fail(`expression ${tk.id}: references must exist.`); return ''; }
  const av = evalExpressionAt(a, mode), bv = evalExpressionAt(b, mode);
  const da = parseDim(av), bn = parseFloat(bv);
  if (!da || !Number.isFinite(bn)) { fail(`expression ${tk.id}: cannot evaluate ${av} * ${bv}.`); return ''; }
  return String(+(da[0] * bn).toFixed(5)) + da[1];
}

// DTCG 2025.10 typed values are valid in $value; Atlas expressions live only in $extensions.atlas.expression,
// documented against a typed fallback in $value, and checked so the CSS expression matches the fallback.
let exprTokens = 0;
for (const tk of tokens) {
  if (!tk.expression) continue;
  exprTokens += 1;
  const where = `${tk.file} ${tk.id}`;
  const ex = tk.expression;
  if (ex.type === 'calc') {
    const m = String(ex.formula).match(/^\{([^{}]+)\}\s*\*\s*\{([^{}]+)\}$/);
    if (m && (!byPath.has(m[1]) || !byPath.has(m[2]))) fail(`${where}: calc expression references must exist.`);
    const atDefault = evalExpressionAt(tk, null);
    if (atDefault && tk.fallback && atDefault !== tk.fallback) fail(`${where}: calc expression resolves to ${atDefault} at default mode but the typed $value fallback is ${tk.fallback}.`);
  } else if (ex.type === 'clamp') {
    const last = String(ex.formula).match(/,\s*([^,()]+)\)$/);
    if (!last || last[1].trim() !== tk.fallback) fail(`${where}: clamp expression upper bound ${last ? last[1].trim() : '?'} must match the typed $value fallback ${tk.fallback}.`);
    if (tk.type !== 'dimension') fail(`${where}: a clamp expression is only valid on a dimension token.`);
  } else if (ex.type === 'em') {
    const em = parseFloat(String(ex.formula).replace('em', ''));
    const fb = parseDim(tk.fallback);
    if (!fb || fb[1] !== 'px' || Math.abs(fb[0] - em * 16) > 0.0001) fail(`${where}: em expression ${ex.formula} needs a px fallback at 16px base (got ${tk.fallback}).`);
  }
}
for (const tk of tokens) {
  if (!tk.expression) continue;
  for (const [m, mv] of Object.entries(tk.modes)) {
    if (typeof mv === 'string' && !isAlias(mv) && mv === tk.expression.formula) fail(`${tk.file} ${tk.id}: expression belongs in $extensions.atlas.expression, not on mode ${m}.`);
  }
}
const requireRole = (id, types, desc) => {
  const tk = byPath.get(id);
  if (!tk) { fail(`semantic roles: missing ${id} (${desc}).`); return; }
  if (tk.layer !== 'semantic') fail(`semantic roles: ${id} must be a tier-2 semantic token.`);
  if (tk.type !== types) fail(`semantic roles: ${id} must have $type ${types} (got ${tk.type}).`);
};
for (const id of ['radius.control','radius.surface','radius.overlay','radius.pill','border.default','border.emphasis','size.control-sm','size.control-md','size.control-lg','size.icon-sm','size.icon-md','size.icon-lg','size.avatar-sm','size.avatar-md','size.avatar-lg','size.avatar-xl','size.tap-target','space.inline-tight','space.inline-default','space.inline-loose','space.stack-tight','space.stack-default','space.page-gutter','container.sm','container.md','container.lg','container.xl','container.2xl','container.prose']) requireRole(id, 'dimension', 'semantic shape, size or layout role');
const TY_PROPS = { family: 'fontFamily', size: 'dimension', weight: 'fontWeight', leading: 'dimension', tracking: 'dimension' };
const tyGroups = new Map();
for (const tk of tokens.filter((x) => x.id.startsWith('typography.'))) {
  const parts = tk.id.split('.');
  const prop = parts[parts.length - 1];
  if (!TY_PROPS[prop]) { fail(`semantic typography: ${tk.id} has an unknown part "${prop}"; roles have family, size, weight, leading and tracking.`); continue; }
  const role = parts.slice(1, -1).join('.');
  if (!tyGroups.has(role)) tyGroups.set(role, {});
  if (tyGroups.get(role)[prop]) fail(`semantic typography: role ${role} defines ${prop} twice.`);
  tyGroups.get(role)[prop] = tk;
  if (tk.type !== TY_PROPS[prop]) fail(`semantic typography: ${tk.id} must be $type ${TY_PROPS[prop]} (got ${tk.type}).`);
}
const REQUIRED_TY_ROLES = ['display.large','display.medium','display.xlarge','display.xxlarge','heading.h1','heading.h2','heading.h3','heading.h4','heading.h5','heading.h6','body.xlarge','body.large','body.base','body.small','label.large','label.medium','overline','code.base','code.large','stat','quote'];
for (const role of REQUIRED_TY_ROLES) if (!tyGroups.has(role)) fail(`semantic typography: required role ${role} is missing from _core/semantics.json.`);
for (const [role, parts] of tyGroups) {
  for (const prop of Object.keys(TY_PROPS)) if (!parts[prop]) fail(`semantic typography: role ${role} is missing ${prop}.`);
  for (const prop of Object.keys(TY_PROPS)) {
    const tk = parts[prop];
    if (!tk) continue;
    const resolved = resolve(tk, null);
    if (!String(resolved).trim()) fail(`semantic typography: ${tk.id} does not resolve.`);
    if (String(rawIn(tk, null)).match(/[{}]/)) { /* refs are allowed and resolve above */ }
  }
}
warnings.push(`tokens classified: ${exprTokens} Atlas expressions marked in $extensions.atlas.expression with typed DTCG 2025.10 fallbacks, ${tokens.length - exprTokens} plain DTCG aliases or typed literals; ${tyGroups.size} semantic typography roles complete`);
// One naming rule: numeric token names are pixel values. The space scale uses space.pxN names; the same number in two
// dimension families must mean the same number of pixels (space.px16 = font.size.16 = 16px), never two different sizes.
{
  const seen = new Map();
  let numeric = 0;
  for (const t of tokens) {
    if (t.layer !== 'primitive' || t.type !== 'dimension' || t.status === 'deprecated') continue;
    const leaf = t.id.split('.').pop();
    const m = leaf.match(/^px(\d+)$/) || leaf.match(/^(\d+(?:\.\d+)?)$/);
    if (!m) continue;
    const num = Number(m[1]);
    const dm = parseDim(resolve(t, null));
    if (!dm) continue;
    numeric += 1;
    const px = dm[1] === 'rem' ? dm[0] * 16 : dm[0];
    if (Math.abs(px - num) > 0.001) fail(`primitive naming rule: ${t.id} is named ${num} but resolves to ${px}px; numeric token names carry their pixel value at the 16px root.`);
    const prev = seen.get(num);
    if (prev && Math.abs(prev.px - px) > 0.001) fail(`primitive naming rule: ${t.id} (${px}px) and ${prev.id} (${prev.px}px) share the number ${num} with different sizes; name each scale by pixel value.`);
    else if (!prev) seen.set(num, { px, id: t.id });
  }
  warnings.push(`primitive naming rule: ${numeric} numeric dimension names equal their pixel value, no cross-family number collision`);
}

// ---------------------------------------------------------------- 2b. tier 3 component tokens
const componentTokens = [];
{
  const walk = (node, trail) => {
    for (const [key, v] of Object.entries(node)) {
      if (key.startsWith('$') || !v || typeof v !== 'object') continue;
      if ('$value' in v) {
        const id = ['component', ...trail, key].join('.');
        const cssVar = `--atlas-${id.replace(/\./g, '-')}`;
        const t = { id, layer: 'component', component: trail[0], file: '_core/component-tokens.json', type: v.$type, value: v.$value, fallback: v.$value, typed: v.$value, modes: {}, typedModes: {}, description: v.$description || '', cssVar: v.$extensions?.atlas?.cssVar };
        const where = `${t.file} ${id}`;
        if (v.$deprecated !== undefined && !(v.$extensions?.atlas?.status === 'deprecated')) fail(`${where}: "$deprecated" is set but $extensions.atlas.status is not "deprecated".`);
        if (!TYPES.has(t.type)) fail(`${where}: unknown $type "${t.type}".`);
        if (!String(t.description).trim()) fail(`${where}: $description is required; say what the component override changes.`);
        if (t.cssVar !== cssVar) fail(`${where}: $extensions.atlas.cssVar must be ${cssVar}.`);
        const m = String(t.value).match(/^\{([^{}]+)\}$/);
        if (!m) fail(`${where}: $value must be a single {semantic.path} reference, never a literal or expression.`);
        else {
          const target = byPath.get(m[1]);
          if (!target) fail(`${where}: {${m[1]}} does not exist.`);
          else if (target.layer !== 'semantic') fail(`${where}: {${m[1]}} is a ${target.layer} token; component tokens may only reference tier-2 semantic tokens.`);
          else if (target.type !== t.type) fail(`${where}: $type "${t.type}" does not match semantic target ${m[1]} (${target.type}).`);
        }
        if (componentTokens.some((x) => x.cssVar === cssVar)) fail(`${where}: cssVar ${cssVar} defined twice.`);
        componentTokens.push(t);
      } else if (Array.isArray(v)) fail(`_core/component-tokens.json ${[...trail, key].join('.')}: expected a token group or token object.`);
      else walk(v, [...trail, key]);
    }
  };
  walk(COMP, []);
  if (!componentTokens.length) fail('_core/component-tokens.json: no component tokens found.');
  else warnings.push(`component tokens: ${componentTokens.length} across ${new Set(componentTokens.map((t) => t.component)).size} components`);
}

// ---------------------------------------------------------------- 2c. high-contrast semantic overrides
const highOverrides = new Map();
{
  const walk = (node, trail) => {
    for (const [key, v] of Object.entries(node)) {
      if (key.startsWith('$') || !v || typeof v !== 'object') continue;
      if ('$value' in v) {
        const id = [...trail, key].join('.');
        const target = byPath.get(id);
        const where = `_core/contrast-high.json ${id}`;
        if (!target || target.layer !== 'semantic') { fail(`${where}: not a semantic token in _core/semantics.json.`); continue; }
        if (v.$type !== target.type) fail(`${where}: $type "${v.$type}" does not match the semantic token (${target.type}).`);
        const vals = { light: v.$value, dark: v.$extensions?.atlas?.modes?.dark ?? v.$value };
        for (const [mode, val] of Object.entries(vals)) {
          const m = String(val).match(/^\{([^{}]+)\}$/);
          if (!m) { fail(`${where}: ${mode} value must be a single {primitive.path} reference, never a literal.`); continue; }
          const pt = byPath.get(m[1]);
          if (!pt || pt.layer !== 'primitive') fail(`${where}: ${mode} value {${m[1]}} is not a primitive token.`);
          else if (pt.type !== target.type) fail(`${where}: ${mode} value {${m[1]}} type ${pt.type} does not match ${target.type}.`);
        }
        if (highOverrides.has(id)) fail(`${where}: defined twice.`);
        highOverrides.set(id, { id, cssVar: target.cssVar, light: vals.light, dark: vals.dark, description: v.$description || '' });
      } else walk(v, [...trail, key]);
    }
  };
  walk(HIGH, []);
  const groups = { text: 0, border: 0, focus: 0, action: 0, bg: 0 };
  for (const id of highOverrides.keys()) {
    if (/^color\.text\./.test(id)) groups.text += 1;
    else if (/^color\.border\.focus/.test(id)) groups.focus += 1;
    else if (/^color\.border\./.test(id)) groups.border += 1;
    else if (/^color\.action\./.test(id)) groups.action += 1;
    else if (/^color\.bg\./.test(id)) groups.bg += 1;
  }
  for (const [g, n] of Object.entries(groups)) if (!n) fail(`_core/contrast-high.json: no ${g} overrides; high-contrast mode needs text, border, focus, action and background tokens.`);
  warnings.push(`high-contrast overrides: ${highOverrides.size} semantic tokens (light and dark)`);
}

// ---------------------------------------------------------------- 2d. agent interaction pattern
{
  if (AGENT.$pattern !== 'atlas.agent/1') fail('_core/agent-interaction.json: $pattern must be "atlas.agent/1".');
  for (const st of ['generating', 'streaming', 'awaiting-confirmation', 'empty', 'loading', 'error']) if (!AGENT.states || !AGENT.states[st]) fail(`_core/agent-interaction.json: state "${st}" is missing.`);
  if (!AGENT.confirmation || !Array.isArray(AGENT.confirmation.events)) fail('_core/agent-interaction.json: confirmation.events is missing.');
  if (!AGENT.provenance || !Array.isArray(AGENT.provenance.values)) fail('_core/agent-interaction.json: provenance.values is missing.');
  warnings.push(`agent interaction pattern: ${Object.keys(AGENT.states || {}).length} states, ${((AGENT.states && AGENT.states['awaiting-confirmation'] && AGENT.states['awaiting-confirmation'].must) || []).length} confirmation rules`);
}

// ---------------------------------------------------------------- 2e. platform exports
const PLAT = buildPlatforms({ version, tokens: tokens.filter((t) => !t.cue), byPath, resolve, rawIn, highOverrides });
PLAT.line = `Generated in this build: Swift (${PLAT.counts.colors} semantic colours, light and dark, plus scales, density, type and motion), Kotlin, Dart, React Native, email CSS, the embedded and automotive palette with guidance, voice prompt tokens and the resolved JSON. The build parses every file back and fails on any missing, duplicated or drifted value.`;
for (const e of PLAT.errors) fail(e);
for (const w of PLAT.warnings) warnings.push(w);
{
  // Pure-DTCG 2025.10 interop export: typed values only, every Atlas expression pre-resolved to a standard
  // typed DTCG value (calc density spaces computed, clamp/em typed fallbacks used); no expression extension.
  const schemaPath = '_core/schemas/dtcg-2025.10.json';
  if (!exists(schemaPath)) fail(`${schemaPath} is missing; vendor the official DTCG 2025.10 schema.`);
  else {
    const sha = createHash('sha256').update(fs.readFileSync(path.join(ROOT, schemaPath))).digest('hex');
    if (sha !== SCHEMA_SHA256) fail(`${schemaPath}: SHA-256 ${sha} does not match the vendored schema hash (${SCHEMA_SHA256}).`);
    if (exists('_core/schemas/README.md') && !read('_core/schemas/README.md').includes(sha)) fail('_core/schemas/README.md does not record the schema SHA-256.');
  }
  const exportTyped = (tk, mode) => {
    if (tk.expression) {
      if (tk.expression.type === 'calc') {
        const v = evalExpressionAt(tk, mode);
        const m = String(v).trim().match(/^(-?[\d.]+)(px|rem)$/);
        return m ? { value: Number(m[1]), unit: m[2] } : tk.typed;
      }
      if (mode && tk.typedModes && tk.typedModes[mode] !== undefined) return tk.typedModes[mode];
      return tk.typed;
    }
    if (mode && tk.typedModes && tk.typedModes[mode] !== undefined) return tk.typedModes[mode];
    return tk.typed;
  };
  const tree = {};
  const paths = new Set();
  const all = [...tokens, ...componentTokens];
  const put = (id, node) => {
    const segs = id.split('.');
    let cur = tree;
    for (const seg of segs.slice(0, -1)) { if (!cur[seg] || typeof cur[seg] !== 'object' || cur[seg].$value !== undefined) cur[seg] = {}; cur = cur[seg]; }
    if (cur[segs[segs.length - 1]] && cur[segs[segs.length - 1]].$value !== undefined) fail(`dtcg export: token ${id} defined twice.`);
    cur[segs[segs.length - 1]] = node;
    paths.add(id);
  };
  for (const tk of all) {
    const node = { $type: tk.type };
    const base = exportTyped(tk, null);
    node.$value = base;
    const modesOut = {};
    if (tk.expression) {
      for (const m of ['compact', 'spacious']) {
        const mv = exportTyped(tk, m);
        if (JSON.stringify(mv) !== JSON.stringify(base)) modesOut[m] = mv;
      }
    } else {
      for (const m of Object.keys(tk.modes || {})) modesOut[m] = exportTyped(tk, m);
    }
    if (tk.status === 'deprecated') node.$deprecated = true;
    node.$description = tk.description;
    node.$extensions = { atlas: { cssVar: tk.cssVar } };
    if (Object.keys(modesOut).length) node.$extensions.atlas.modes = modesOut;
    put(tk.id, node);
  }
  const dtcgText = JSON.stringify(tree, null, 1) + '\n';
  PLAT.files['_external/tokens/atlas-tokens.dtcg.json'] = dtcgText;
  // Validate the pure export: no custom expressions, every alias resolves, count matches, official schema accepts it.
  let checked = 0, aliases = 0;
  const checkVal = (val, label) => {
    if (typeof val === 'string') {
      if (/calc\(|\*/.test(val) || (refsOf(val).length && !/^\{[^{}]+\}$/.test(val.trim()))) fail(`dtcg export: ${label} carries an unresolved expression "${val}".`);
      for (const r of refsOf(val)) { aliases += 1; if (!paths.has(r)) fail(`dtcg export: ${label} aliases {${r}}, which is not in the pure export.`); }
    } else if (Array.isArray(val)) {
      for (const x of val) checkVal(x, label);
    } else if (val && typeof val === 'object') {
      for (const [k, x] of Object.entries(val)) checkVal(x, `${label}.${k}`);
    }
  };
  const walk = (node, trail) => {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$') || !v || typeof v !== 'object') continue;
      if (v.$value !== undefined) {
        checked += 1;
        const label = [...trail, k].join('.');
        if (v.$extensions && v.$extensions.atlas && v.$extensions.atlas.expression) fail(`dtcg export: ${label} still carries $extensions.atlas.expression.`);
        checkVal(v.$value, label);
        const modes = (v.$extensions && v.$extensions.atlas && v.$extensions.atlas.modes) || {};
        for (const [m, mv] of Object.entries(modes)) checkVal(mv, `${label} mode ${m}`);
      } else walk(v, [...trail, k]);
    }
  };
  walk(tree, []);
  if (checked !== all.length) fail(`dtcg export: contains ${checked} tokens, expected ${all.length}.`);
  let schemaOk = false;
  if (exists(schemaPath)) {
    const schemaRes = validateDTCG(tree, JSON.parse(read(schemaPath)));
    if (!schemaRes.valid) {
      for (const e of schemaRes.errors.slice(0, 20)) fail(`dtcg export schema (DTCG 2025.10): ${e}`);
      if (schemaRes.errors.length > 20) fail(`dtcg export schema (DTCG 2025.10): ${schemaRes.errors.length - 20} more errors.`);
    } else schemaOk = true;
  }
  warnings.push(`pure DTCG 2025.10 export: ${checked} tokens, ${aliases} standard aliases, 0 expressions (pre-resolved); official schema ${schemaOk ? 'valid' : 'FAILED'}`);
}

// ---------------------------------------------------------------- 3. CSS section 3 (tokens)
const toCss = (v) => {
  let out = String(v).replace(REF, (_, r) => `var(${(byPath.get(r) || {}).cssVar || '--atlas-missing'})`);
  const skeleton = String(v).replace(REF, 'R');
  if (/R/.test(skeleton) && /^[R\d.\s*+/()-]+$/.test(skeleton) && /[*+/]|\s-\s/.test(skeleton)) out = `calc(${out})`;
  return out;
};
const cssVal = (t, mode) => {
  const v = rawIn(t, mode);
  if (typeof v === 'string') return toCss(v);
  if (Array.isArray(v) && t.type === 'cubicBezier') return `cubic-bezier(${v.map((n) => toCss(String(n))).join(', ')})`;
  if (Array.isArray(v) && t.type === 'fontFamily') return fontList(v.map((x) => toCss(x)));
  if (t.type === 'shadow') { const one = (o) => shadowCss({ offsetX: toCss(o.offsetX), offsetY: toCss(o.offsetY), blur: toCss(o.blur), spread: o.spread === undefined ? '0px' : toCss(o.spread), color: toCss(o.color) }); return Array.isArray(v) ? v.map(one).join(', ') : one(v); }
  return toCss(String(v));
};
const decls = (list, mode, pad) => list.map((t) => `${pad}${t.cssVar}: ${cssVal(t, mode)};`).join('\n');
const inSet = (s, layer) => tokens.filter((t) => t.set === s && (!layer || t.layer === layer));
function tokenSection() {
  const prim = tokens.filter((t) => t.layer === 'primitive');
  const base = inSet('base', 'semantic').filter((t) => !t.cue);
  const cues = tokens.filter((t) => t.cue);
  const theme = inSet('theme');
  const dens = inSet('density');
  const dspace = inSet('densitySpace');
  const motion = inSet('motion');
  const P2 = '    ', P3 = '      ';
  return `/* Generated from _core/primitives.json, _core/semantics.json and _core/feedback.json by node _core/build/build.mjs. Edit those files, not this section. */
/* Primitives (raw values), semantics (meaning, switched by data-theme), density (data-density) and motion (OS setting). */
@layer atlas.tokens {
  /* Primitives */
  :root {
${decls(prim, null, P2)}
  }

  /* Mode-independent semantic tokens (focus) */
  :root {
${decls(base, null, P2)}
  }

  /* Feedback cues: haptic patterns and opt-in audio cues (declared for tools and native surfaces; CSS does not play them) */
  :root {
${decls(cues, null, P2)}
  }

  /* Theme: light (default) */
  :root,
  [data-theme="light"] {
${decls(theme, null, P2)}
  }

  /* Theme: dark */
  [data-theme="dark"] {
${decls(theme, 'dark', P2)}
  }

  /* Theme: auto follows the OS */
  @media (prefers-color-scheme: dark) {
    [data-theme="auto"] {
${decls(theme, 'dark', P3)}
    }
  }

  /* Density: comfortable (default) */
  :root,
  [data-density="comfortable"] {
${decls(dens, null, P2)}
  }

  /* Density: compact */
  [data-density="compact"] {
${decls(dens, 'compact', P2)}
  }

  /* Density: spacious */
  [data-density="spacious"] {
${decls(dens, 'spacious', P2)}
  }

  /* Density spacing: every component padding, margin and gap uses these, so density changes the whole UI.
     Recomputed on any element that sets data-density, so a subtree can use its own density. */
  :root,
  [data-density] {
${decls(dspace, null, P2)}
  }

  /* Motion: full by default; the operating system's reduced-motion setting switches it off (no attribute needed) */
  :root {
${decls(motion, null, P2)}
  }

  /* Motion: reduced, from the operating system setting */
  @media (prefers-reduced-motion: reduce) {
    :root {
${decls(motion, 'reduced', P3)}
    }
  }

  /* Tier 3: component tokens, scoped aliases to semantic tokens. Override one on a selector to restyle one component.
     Recomputed on any element that sets theme, contrast, density or brand, so a subtree can switch modes. */
  :root,
  [data-theme],
  [data-contrast],
  [data-density],
  [data-brand] {
${componentTokens.map((t) => `${P2}${t.cssVar}: ${toCss(t.value)};`).join('\n')}
  }

  /* Contrast: high. Text, borders, focus, actions, status and surfaces move to AAA text contrast (7:1) and raised UI contrast. */
  [data-contrast="high"] {
${[...highOverrides.values()].map((h) => `${P2}${h.cssVar}: ${toCss(h.light)};`).join('\n')}
  }

  [data-theme="dark"][data-contrast="high"] {
${[...highOverrides.values()].map((h) => `${P2}${h.cssVar}: ${toCss(h.dark)};`).join('\n')}
  }

  @media (prefers-color-scheme: dark) {
    [data-theme="auto"][data-contrast="high"] {
${[...highOverrides.values()].map((h) => `${P3}${h.cssVar}: ${toCss(h.dark)};`).join('\n')}
    }
  }

  /* The operating system's high-contrast preference switches high contrast on unless data-contrast="standard" pins standard. */
  @media (prefers-contrast: more) {
    :root:not([data-contrast="standard"]) {
${[...highOverrides.values()].map((h) => `${P3}${h.cssVar}: ${toCss(h.light)};`).join('\n')}
    }

    [data-theme="dark"]:not([data-contrast="standard"]) {
${[...highOverrides.values()].map((h) => `${P3}${h.cssVar}: ${toCss(h.dark)};`).join('\n')}
    }
  }

  @media (prefers-contrast: more) and (prefers-color-scheme: dark) {
    [data-theme="auto"]:not([data-contrast="standard"]) {
${[...highOverrides.values()].map((h) => `${P3}${h.cssVar}: ${toCss(h.dark)};`).join('\n')}
    }
  }
}
`;
}
const BANNER = /\/\* =+\n {3}(\d+)\. ([^\n]+)\n {3}=+ \*\//g;
function cssBanners(text) { return [...text.matchAll(BANNER)].map((m) => ({ n: +m[1], title: m[2], at: m.index, end: m.index + m[0].length })); }
{
  const b = cssBanners(css);
  const i = b.findIndex((x) => x.title === 'Tokens');
  if (i < 0 || !b[i + 1]) fail('_core/atlas.css: section "3. Tokens" or the section after it was not found.');
  else css = css.slice(0, b[i].end) + '\n\n' + tokenSection() + '\n' + css.slice(b[i + 1].at);
}
// component section titles carry their group label from atlas.data.js
{
  const label = Object.fromEntries((D.groups || []).map(([g, l]) => [g, l]));
  const groupOf = Object.fromEntries((D.specs || []).filter((s) => s.cssSection).map((s) => [s.cssSection, s.group]));
  css = css.replace(BANNER, (m0, num, t) => { const m = t.match(/^Component: ([\w-]+) \(([^)]*)\)$/); return m && label[groupOf[m[1]]] ? m0.replace(t, `Component: ${m[1]} (${label[groupOf[m[1]]]})`) : m0; });
}
// renumber the sections and rewrite the contents list
{
  let n = 0;
  css = css.replace(BANNER, (m0, num, title) => m0.replace(/ {3}\d+\. /, `   ${++n}. `));
  const list = cssBanners(css).map((x) => `   ${String(x.n).padStart(3)}. ${x.title}`).join('\n');
  css = css.replace(/( {3}Contents\n)(?: +\d+\. [^\n]*\n)+/, (m0, a) => `${a}${list}\n`);
  css = css.replace(/Atlas Design \d+\.\d+(?:\.\d+)?: the complete stylesheet/, `Atlas Design ${version}: the complete stylesheet`);
}

// atlas.js: version line and contents list
{
  const heads = [...js.matchAll(/\/\/ =+\n\/\/ ([^\n]+)\n\/\/ =+\n/g)].map((m) => m[1]).filter((x) => !/^Atlas Design /.test(x));
  const list = heads.map((h, i) => `//   ${String(i + 1).padStart(3)}. ${h}`).join('\n');
  js = js.replace(/(\/\/ Contents\n)(\/\/ +\d+\.[^\n]*\n)+/, `$1${list}\n`);
  js = js.replace(/Atlas Design \d+\.\d+(?:\.\d+)?: all component scripting/, `Atlas Design ${version}: all component scripting`);
}

// ---------------------------------------------------------------- 4. brands
const brandNames = Object.keys(BRANDS).map(K).filter((k) => !k.startsWith('$') && !k.startsWith('_'));
const brandOverrides = {}; // name -> Map(cssVar -> raw value)
for (const name of brandNames) {
  const map = new Map();
  if (!/^[a-z][a-z0-9-]*$/.test(name)) fail(`_core/brands.json: brand name "${name}" must be lower case letters, digits and hyphens.`);
  const walk = (node, trail) => {
    for (const [key, v] of Object.entries(node || {})) {
      const k = K(key);
      if (k.startsWith('$')) continue;
      const p = [...trail, k];
      if (v && typeof v === 'object' && '~$value' in v) {
        v.$value = v['~$value'];
        const id = p.join('.');
        const t = byPath.get(id);
        if (!t || t.layer !== 'primitive' || !/^color\.(brand|accent)\./.test(id)) fail(`_core/brands.json ${name}: ${id} is not a color.brand or color.accent primitive.`);
        for (const r of refsOf(v.$value)) if (!byPath.has(r)) fail(`_core/brands.json ${name} ${id}: {${r}} does not exist.`);
        if (!refsOf(v.$value).length && !/^#[0-9a-f]{6}$/i.test(v.$value)) fail(`_core/brands.json ${name} ${id}: use a {reference} or a #rrggbb hex value.`);
        if (t) map.set(t.cssVar, v.$value);
      } else if (v && typeof v === 'object') walk(v, p);
    }
  };
  walk(BRANDS[`~${name}`], []);
  brandOverrides[name] = map;
}
{
  const START = '/* atlas:brands:start */', END = '/* atlas:brands:end */';
  const active = brandNames.filter((n) => brandOverrides[n].size);
  const body = active.length
    ? `@layer atlas.overrides {\n${active.map((n) => `  [data-brand="${n}"] {\n${[...brandOverrides[n]].map(([v, raw]) => `    ${v}: ${toCss(raw)};`).join('\n')}\n  }`).join('\n\n')}\n}`
    : '/* No brand overrides yet. Add one to _core/brands.json (copy "_template"), then run node _core/build/build.mjs. */';
  const block = `/* Brands: generated from _core/brands.json by node _core/build/build.mjs. Do not edit between the markers. */\n${START}\n${body}\n${END}\n`;
  let next;
  if (customCss.includes(START) && customCss.includes(END)) {
    const a = customCss.indexOf(START), z = customCss.indexOf(END) + END.length;
    const lineStart = customCss.lastIndexOf('/* Brands: generated', a);
    next = customCss.slice(0, lineStart >= 0 ? lineStart : a) + block + customCss.slice(z).replace(/^\n/, '');
  } else next = customCss.replace(/\s*$/, '\n\n') + block;
  write('_core/brands.css', next);
}

// ---------------------------------------------------------------- 4b. lifecycle enforcement
{
  const lifecycleErrors = checkLifecycle({ tokens, componentTokens, highOverrides, brandOverrides });
  for (const e of lifecycleErrors.slice(0, 25)) fail(`lifecycle: ${e}`);
  if (lifecycleErrors.length > 25) fail(`lifecycle: ${lifecycleErrors.length} lifecycle violations in total.`);
  warnings.push(`lifecycle enforcement: ${lifecycleErrors.length} violations (stable semantic and component tokens checked against experimental/deprecated primitives in default, dark, compact, spacious, reduced, contrast-high and brand contexts)`);
}

// ---------------------------------------------------------------- 5. atlas.data.js (tokens, scale descriptions, brands, counts)
// Usage text for foundation tokens: every component section that references a token is named in its Use cell.
{
  const b = cssBanners(css);
  const use = new Map();
  for (let i = 0; i < b.length; i += 1) {
    const title = b[i].title;
    if (title === 'Tokens') continue;
    let label = '';
    const cm = title.match(/^Component: ([\w-]+) \(/);
    if (cm) label = cm[1];
    else if (title === 'Base: native HTML elements') label = 'base elements';
    else if (title === 'Layout primitives') label = 'layout primitives';
    else continue;
    const body = css.slice(b[i].at, i + 1 < b.length ? b[i + 1].at : css.length);
    const seen = new Set();
    for (const m of body.matchAll(/--atlas-[\w-]+/g)) {
      const v = m[0];
      if (seen.has(v)) continue;
      seen.add(v);
      if (!use.has(v)) use.set(v, []);
      use.get(v).push(label);
    }
  }
  const list = (a) => (a.length === 1 ? a[0] : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const FOUND = /^--atlas-(density-(?!space-)|border-width-|focus-|elevation-|z-|motion-duration-|easing-|layout-|size-|opacity-)/;
  for (const t of tokens) {
    const used = [...new Set(use.get(t.cssVar) || [])].sort();
    const extra = t.cssVar === '--atlas-density-scale' ? '' : used.length ? `Used by ${list(used)}.` : '';
    if (FOUND.test(t.cssVar) && extra) t.description = `${t.description ? t.description.replace(/\s+$/, '') + ' ' : ''}${extra}`;
  }
}
// Type styles: the atlas-type-* classes in the stylesheet are the single source; group the roles that share one set of tokens.
const typeRoles = [...css.matchAll(/\.atlas-type-([\w-]+)\s*\{\s*font-family:\s*var\((--atlas-[\w-]+)\);\s*font-size:\s*var\((--atlas-[\w-]+)\);\s*line-height:\s*var\((--atlas-[\w-]+)\);\s*letter-spacing:\s*var\((--atlas-[\w-]+)\)/g)].map((m) => ({ role: m[1], family: m[2], size: m[3], leading: m[4], tracking: m[5] }));
for (const r of typeRoles) for (const v of [r.family, r.size, r.leading, r.tracking]) if (!byVar.has(v)) fail(`_core/atlas.css: .atlas-type-${r.role} uses ${v}, which is not a token.`);
D.typeStyles = [];
{
  const at = new Map();
  for (const r of typeRoles) {
    const key = [r.size, r.leading, r.tracking, r.family].join('|');
    if (!at.has(key)) { at.set(key, D.typeStyles.length); D.typeStyles.push({ roles: [], size: r.size, leading: r.leading, tracking: r.tracking, family: r.family }); }
    D.typeStyles[at.get(key)].roles.push(r.role);
  }
}

const aliasOf = (v) => { const m = String(v).match(/^\{([^{}]+)\}$/); return m ? m[1] : (refsOf(v)[0] || ''); };
const SET_MODES = {
  theme: [['theme:light', null], ['theme:dark', 'dark']],
  density: [['density:comfortable', null], ['density:compact', 'compact'], ['density:spacious', 'spacious']],
  motion: [['motion:full', null], ['motion:reduced', 'reduced']],
};
D.tokens = tokens.map((t) => {
  const m = {};
  for (const [key, mode] of SET_MODES[t.set] || [['base', null]]) {
    const raw = rawIn(t, mode);
    // Values are read live from the stylesheet by index.html; only reduced motion, which a page cannot switch on, is stored.
    m[key] = [mode === 'reduced' ? resolve(t, mode) : '', aliasOf(raw)];
  }
  return { v: t.cssVar, l: t.layer, t: t.type, d: t.description, m, ...(t.status ? { s: t.status } : {}) };
});
D.scaleDesc = {};
for (const k of Object.keys(PRIM['~color'] || {}).map(K).filter((x) => !x.startsWith('$'))) D.scaleDesc[k] = groupDesc.get(`color.${k}`) || (byPath.get(`color.${k}`) || {}).description || '';
D.brands = ['default', ...brandNames.filter((n) => n !== 'default' && brandOverrides[n].size)];
D.mcp = {
  server: MCP_SERVER_NAME,
  tools: MCP_TOOLS.map((t) => ({ name: t.name, about: String(t.description || '').split(/(?<=\.)\s/)[0] })),
  prompts: MCP_PROMPTS.map((p) => ({ name: p.name, about: String(p.description || '') })),
};
D.colorPalettes = {};
for (const k of Object.keys(PRIM['~color'] || {}).map(K).filter((x) => !x.startsWith('$'))) { const g = PRIM['~color']['~' + k]; if (g && g['~$palette']) D.colorPalettes[k] = g['~$palette']; }

// ---------------------------------------------------------------- 6. specs and guides
const specs = D.specs || [];
const specNames = new Set(specs.map((s) => s.name));
const cssTitles = new Set(cssBanners(css).map((b) => b.title));
const cssSectionOf = (s) => (s === 'Base: native HTML elements' || s === 'Layout primitives' ? s : [...cssTitles].find((t) => t.startsWith(`Component: ${s} (`)));
const jsTitles = [...js.matchAll(/\/\/ =+\n\/\/ Component: ([\w-]+) \(/g)].map((m) => m[1]);
const declared = new Set([...css.matchAll(/(--atlas-[\w-]+)\s*:/g), ...customCss.matchAll(/(--atlas-[\w-]+)\s*:/g), ...js.matchAll(/['"`](--atlas-[\w-]+)['"`]/g)].map((m) => m[1]));
const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
const classes = new Set([...cssNoComments.matchAll(/\.(atlas-[\w-]+)/g)].map((m) => m[1]));
const jsClasses = new Set([...js.matchAll(/['"` .](atlas-[a-z][\w-]*)/g)].map((m) => m[1]));
D.classes = [...new Set([...classes, ...jsClasses])].filter((c) => !c.endsWith('__')).sort();
const seen = new Set();
const scaffolded = new Set();
for (const s of specs) {
  const w = `_core/atlas.data.js spec "${s.name}"`;
  if (seen.has(s.name)) fail(`${w}: name used twice.`);
  seen.add(s.name);
  for (const k of ['name', 'status', 'since', 'group', 'type', 'description']) if (!s[k]) fail(`${w}: "${k}" is missing.`);
  if (!['component', 'foundation'].includes(s.type)) fail(`${w}: type must be component or foundation.`);
  if (s.uses !== undefined) fail(`${w}: "uses" is not allowed; templates were removed in 1.51.0.`);
  if (!s.cssSection) fail(`${w}: "cssSection" is missing.`);
  if (s.cssSection && !cssSectionOf(s.cssSection)) fail(`${w}: cssSection "${s.cssSection}" has no section in _core/atlas.css.`);
  if (s.type === 'foundation' ? !/^(Base|Layout)/.test(s.cssSection) : s.cssSection !== s.name) fail(`${w}: cssSection must be ${s.type === 'foundation' ? '"Base: native HTML elements" or "Layout primitives"' : `"${s.name}"`}.`);
  if (D.groups && !D.groups.some(([g]) => g === s.group)) fail(`${w}: group "${s.group}" is not in groups.`);
  if (s.jsEnhancer && !jsTitles.includes(s.jsEnhancer)) fail(`${w}: jsEnhancer "${s.jsEnhancer}" has no section in _core/atlas.js.`);
  if (!s.jsEnhancer && jsTitles.includes(s.name)) fail(`${w}: _core/atlas.js has a section for it but jsEnhancer is null.`);
  for (const v of s.tokens || []) if (!byVar.has(v) && !declared.has(v) && !css.includes('var(' + v)) fail(`${w}: token ${v} does not exist.`);
  for (const r of s.related || []) if (!specNames.has(r)) fail(`${w}: related "${r}" does not exist.`);
  if (!(s.examples || []).length) fail(`${w}: needs at least one example.`);
  for (const e of s.examples || []) {
    for (const m of e.html.matchAll(/class="([^"]*)"/g)) {
      for (const c of m[1].split(/\s+/)) if (/^atlas-/.test(c) && !classes.has(c) && !jsClasses.has(c)) fail(`${w} example "${e.title}": class ${c} is not defined in _core/atlas.css.`);
    }
    const styled = [...e.html.matchAll(/\sstyle="([^"]*)"/g)].filter((m) => m[1].split(';').some((d) => d.trim() && !/^\s*--/.test(d)));
    if (styled.length) scaffolded.add(s.name);
  }
}
if (specs.some((s) => s.type === 'template')) fail('_core/atlas.data.js: template specs are removed; type must be component or foundation.');
if (scaffolded.size) warn(`Inline styles that size or place a preview (not part of the component) in examples of: ${[...scaffolded].join(', ')}.`);
// Spec prose must be whole sentences: no doubled spaces and no space before punctuation, which is what a lost word leaves ("and .").
{
  const prose = [];
  for (const s of specs) {
    if (typeof s.description === 'string') prose.push([`${s.name} description`, s.description]);
    for (const k of ['do', 'dont']) for (const [i, t] of (((s.doDont || {})[k]) || []).entries()) prose.push([`${s.name} doDont.${k}[${i}]`, t]);
    for (const [i, k] of (s.keyboard || []).entries()) if (k && typeof k.action === 'string') prose.push([`${s.name} keyboard[${i}].action`, k.action]);
    for (const [i, t] of (((s.a11y || {}).notes) || []).entries()) prose.push([`${s.name} a11y.notes[${i}]`, t]);
    for (const [i, t] of (((s.ai || {}).usageHints) || []).entries()) prose.push([`${s.name} ai.usageHints[${i}]`, t]);
  }
  for (const [where, text] of prose) {
    if (/\s{2,}/.test(text)) fail(`_core/atlas.data.js ${where}: doubled space in "${text.slice(0, 80)}".`);
    const m = text.match(/\s[.,;:](?=\s|$)/);
    if (m) fail(`_core/atlas.data.js ${where}: space before "${m[0].trim()}" in "${text.slice(0, 80)}" (a word may be missing).`);
  }
}

// Canonical field examples and the combobox country data.
// The canonical examples of text-field and textarea are what the overview tray, the kit gallery and the
// contracts mount: each keeps a visible label in .atlas-field above its control, like select.
// The combobox country lists are drawn from _core/data/countries.json and must match it exactly.
{
  const specOf = new Map(specs.map((s) => [s.name, s]));
  for (const n of ['text-field', 'textarea']) {
    const ex = specOf.get(n) && specOf.get(n).examples && specOf.get(n).examples[0];
    if (!ex) continue;
    const html = String(ex.html);
    const labelAt = html.indexOf('class="atlas-field__label"');
    const ctlAt = html.search(new RegExp('<' + (n === 'textarea' ? 'textarea' : 'input') + '\\b'));
    if (!html.includes('class="atlas-field"') || labelAt < 0 || ctlAt < 0 || labelAt > ctlAt) fail(n + ': the canonical example must wrap the control in .atlas-field with .atlas-field__label above it, like select.');
  }
  let countryData = null;
  if (!exists('_core/data/countries.json')) fail('_core/data/countries.json is missing.');
  else {
    try { countryData = JSON.parse(read('_core/data/countries.json')); } catch (e) { fail('_core/data/countries.json: ' + e.message); }
  }
  if (countryData) {
    const list = Array.isArray(countryData.countries) ? countryData.countries : [];
    if (list.length !== 195 || countryData.count !== 195) fail('_core/data/countries.json: expected all 195 countries, found ' + list.length + '.');
    if (new Set(list.map((c) => c.code)).size !== list.length) fail('_core/data/countries.json: duplicate country codes.');
    if (new Set(list.map((c) => c.name)).size !== list.length) fail('_core/data/countries.json: duplicate country names.');
    for (const c of list) if (!/^[A-Z]{2}$/.test(c.code || '') || !c.name) fail('_core/data/countries.json: bad entry ' + JSON.stringify(c) + '.');
    const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    if (sorted.some((c, i) => c.code !== list[i].code)) fail('_core/data/countries.json: sort the list by country name.');
    const want = list.map((c) => '<option value="' + c.code + '" label="' + c.name + '">');
    const cb = specOf.get('combobox');
    const countryLists = ['c1-list', 'c1-list-b', 'cbt1-list', 'cbt2-list', 'cbs1-list', 'cbs2-list', 'cbf1-list', 'cbf2-list'];
    let matched = 0;
    for (const ex of (cb && cb.examples) || []) {
      for (const m of String(ex.html).matchAll(/<datalist id="([^"]+)">([\s\S]*?)<\/datalist>/g)) {
        if (!countryLists.includes(m[1])) continue;
        const got = [...m[2].matchAll(/<option value="([^"]*)" label="([^"]*)">/g)].map((o) => '<option value="' + o[1] + '" label="' + o[2] + '">');
        if (got.length !== want.length || got.some((o, i) => o !== want[i])) fail('combobox example "' + ex.title + '" datalist ' + m[1] + ': must carry all 195 countries from _core/data/countries.json in order (found ' + got.length + ').');
        else matched += 1;
      }
    }
    if (matched !== countryLists.length) fail('combobox: expected ' + countryLists.length + ' country datalists drawn from _core/data/countries.json, found ' + matched + '.');
    warn('combobox country list checked: ' + list.length + ' countries in _core/data/countries.json matched by ' + matched + ' example datalists');
  }
}
const G = D.guides || {};
const MG = G.motionGallery || {};
if (!MG.title || !MG.lead || !(MG.examples || []).length) fail('_core/atlas.data.js guides.motionGallery: needs title, lead and examples (the Motion gallery is a section of the Foundations page).');
if (((G.pages || {}).guides || []).some((p) => p.id === 'motion-gallery')) fail('_core/atlas.data.js guides.pages: motion-gallery is a section of the Foundations page now; it is not a guide page of its own.');
for (const pg of [...((G.pages || {}).guides || []), ...((G.pages || {}).foundations || [])]) if (!pg.id || !pg.title || !pg.lead) fail(`_core/atlas.data.js guides.pages: every page needs id, title and lead (${pg.id || '?'}).`);
const PAGE_EX = [...((G.pages || {}).guides || []), ...((G.pages || {}).foundations || []), { id: 'motion-gallery', title: MG.title, lead: MG.lead, examples: MG.examples }];
{
  const exported = [...js.matchAll(/^exports\.(\w+) = /gm)].map((m) => m[1]);
  const documented = (G.api || []).map((a) => a.name);
  for (const e of exported) if (!documented.includes(e)) fail(`_core/atlas.js exports Atlas.${e}, but guides.api does not document it.`);
  for (const d of documented) if (!exported.includes(d)) fail(`guides.api documents Atlas.${d}, but _core/atlas.js does not export it.`);
}
for (const rows of Object.values(G.foundationClasses || {})) for (const u of rows) for (const k of u.classes.match(/atlas-[\w-]+/g) || []) if (!/-$/.test(k) && !classes.has(k)) fail(`_core/atlas.data.js guides.foundationClasses: class ${k} is not defined in _core/atlas.css.`);
for (const id of Object.keys(G.foundationClasses || {})) if (!((G.pages || {}).foundations || []).some((p) => p.id === id)) fail(`_core/atlas.data.js guides.foundationClasses: ${id} is not a foundation page.`);
// The folder guide must describe paths that exist: every listed path is checked on disk.
{
  const rows = Array.isArray(G.folder) ? G.folder : [];
  if (!rows.length) fail('_core/atlas.data.js guides.folder: the folder guide is empty.');
  const seenPaths = new Set();
  for (const row of rows) {
    if (!row || typeof row.path !== 'string' || !row.path.trim() || typeof row.what !== 'string' || !row.what.trim() || typeof row.app !== 'boolean') { fail('_core/atlas.data.js guides.folder: every row needs path, what and a boolean app.'); continue; }
    for (const p of row.path.split(', ')) {
      if (!p || seenPaths.has(p)) { fail(`_core/atlas.data.js guides.folder: path ${p} is empty or listed twice.`); continue; }
      seenPaths.add(p);
      const full = path.join(ROOT, p);
      if (!fs.existsSync(full)) fail(`_core/atlas.data.js guides.folder: ${p} does not exist in the repository.`);
      else if (p.endsWith('/') && !fs.statSync(full).isDirectory()) fail(`_core/atlas.data.js guides.folder: ${p} is listed as a folder but is a file.`);
    }
  }
  warn(`folder guide checked: ${rows.length} rows, ${seenPaths.size} paths exist in the repository`);
}
const linkCheck = (where, name) => { if (name && !specNames.has(name)) fail(`_core/atlas.data.js guides ${where}: "${name}" is not a spec.`); };
for (const tree of G.decisions || []) for (const step of tree.steps || []) linkCheck(`decision "${tree.id}"`, step.spec);
for (const pair of G.codeDoDont || []) linkCheck(`do and don't "${pair.title}"`, pair.spec);
for (const g of (G.html && G.html.groups) || []) for (const r of g.rows || []) for (const n of r.specs || []) linkCheck(`html coverage "${g.title}"`, n);
// HTML coverage list: every element whose row names covering specs must appear in those specs' examples.
{
  const H = G.html || { groups: [] };
  const byName = new Map(specs.map((s) => [s.name, s]));
  const tagOf = (e) => { const m = String(e).trim().toLowerCase().match(/^([a-z][a-z0-9]*)/); return m ? m[1] : null; };
  const tagsIn = (html) => new Set([...String(html || '').matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)(?=[\s/>])/g)].map((m) => m[1].toLowerCase()));
  const pageHtml = read('index.html');
  let rowsChecked = 0, tagsChecked = 0, notComponents = 0; const gaps = [];
  for (const g of H.groups || []) for (const r of g.rows || []) {
    const specList = r.specs || [];
    const tags = String(r.elements || '').split(',').map(tagOf).filter(Boolean);
    if (!specList.length) { notComponents += tags.length; continue; }
    const union = new Set();
    for (const sn of specList) for (const ex of (byName.get(sn).examples || [])) for (const t of tagsIn(ex.html)) union.add(t);
    for (const tg of tags) {
      tagsChecked += 1;
      if (union.has(tg)) continue;
      if (tg === 'main' && /<main[\s>]/.test(pageHtml)) continue;
      gaps.push(tg + ' (' + g.title + ': ' + r.elements + ' -> ' + specList.join(', ') + ')');
    }
    rowsChecked += 1;
  }
  if (gaps.length) fail('guides.html: elements not covered by the examples of their specs: ' + gaps.join('; '));
  warnings.push('HTML coverage checked: ' + rowsChecked + ' rows, ' + tagsChecked + ' tags found in component examples; ' + notComponents + ' tags listed as not components');
}
const classCheck = (where, html) => { for (const m of String(html).matchAll(/class="([^"]*)"/g)) for (const k of m[1].split(/\s+/)) if (/^atlas-/.test(k) && !classes.has(k) && !jsClasses.has(k)) fail(`_core/atlas.data.js guides ${where}: class ${k} is not defined in _core/atlas.css.`); };
for (const tree of G.decisions || []) for (const step of tree.steps || []) classCheck(`decision "${tree.id}"`, step.code);
for (const pg of PAGE_EX) for (const e of pg.examples || []) classCheck(`page "${pg.id}" example "${e.title}"`, e.html);
for (const pair of G.codeDoDont || []) if (pair.lang === 'html') classCheck(`do and don't "${pair.title}"`, pair.do);
{
  const definedVars = new Set([...css.matchAll(/(--atlas-[\w-]+)\s*:/g), ...customCss.matchAll(/(--atlas-[\w-]+)\s*:/g)].map((m) => m[1]));
  let varsChecked = 0;
  const checkVars = (where, text) => {
    for (const m of String(text || '').matchAll(/var\(\s*(--atlas-[\w-]+)\s*[,)]/g)) {
      varsChecked += 1;
      if (!definedVars.has(m[1]) && !byVar.has(m[1])) fail(`_core/atlas.data.js ${where}: var(${m[1]}) is not a defined token or CSS variable.`);
    }
  };
  for (const sp of specs) for (const ex of sp.examples || []) checkVars(`spec "${sp.name}" example "${ex.title}"`, ex.html);
  for (const pg of PAGE_EX) for (const e of pg.examples || []) checkVars(`page "${pg.id}" example "${e.title}"`, e.html);
  for (const pair of G.codeDoDont || []) { checkVars(`do and don't "${pair.title}" (do)`, pair.do); checkVars(`do and don't "${pair.title}" (don't)`, pair.dont); }
  for (const tree of G.decisions || []) for (const step of tree.steps || []) checkVars(`decision "${tree.id}"`, step.code);
  warnings.push(`atlas variables checked in examples: ${varsChecked}`);
}
D.registry = D.registry || {};
D.registry.counts = {
  component: specs.filter((s) => s.type === 'component').length,
  foundation: ((G.pages && G.pages.foundations) || []).length,
  foundationSpecs: specs.filter((s) => s.type === 'foundation').length,
  total: specs.length,
  cssSections: [...cssTitles].filter((t) => t.startsWith('Component: ')).length,
  jsEnhancers: specs.filter((s) => s.jsEnhancer).length,
  primitiveTokens: tokens.filter((t) => t.layer === 'primitive').length,
  experimentalPrimitiveTokens: tokens.filter((t) => t.layer === 'primitive' && t.status === 'experimental').length,
  deprecatedPrimitiveTokens: tokens.filter((t) => t.layer === 'primitive' && t.status === 'deprecated').length,
  semanticTokens: tokens.filter((t) => t.layer === 'semantic').length,
  experimentalSemanticTokens: tokens.filter((t) => t.layer === 'semantic' && t.status === 'experimental').length,
  deprecatedSemanticTokens: tokens.filter((t) => t.layer === 'semantic' && t.status === 'deprecated').length,
  componentTokens: componentTokens.length,
};
{
  const c = D.registry.counts;
  css = css.replace(/\d+ component sections cover \d+ components/, `${c.cssSections} component sections cover ${c.component} components`);
  js = js.replace(/\(\d+ of \d+ components\)/, `(${c.jsEnhancers} of ${c.component} components)`);
}

const cmpVersion = (a, b) => {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
};

// ------------------------------------------- 6b. machine-readable component contracts (generated from specs)
const contracts = {};
const contractExampleDocs = [];
{
  const parseEls = (str) => {
    if (!str) return [];
    const out = [];
    for (const part of String(str).split('|')) {
      const m = part.trim().toLowerCase().match(/^([a-z][a-z0-9-]*)/);
      if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
  };
  const cleanValue = (v) => String(v).replace(/^\([^)]*\)\s*:?\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/:.*$/, '').trim();
  const specRoot = (s) => {
    const a = s.anatomy || [];
    const rootA = a.find((x) => x.part === 'root') || a.find((x) => String(x.selector || '').trim() === `.atlas-${s.name}`) || a.find((x) => String(x.selector || '').trim() === s.name) || a.find((x) => String(x.selector || '').startsWith(`.atlas-${s.name}`)) || a[0];
    let sel = rootA ? String(rootA.selector || '').trim() : `.atlas-${s.name}`;
    if (!sel.startsWith('.') && !/^[a-z][a-z0-9-]*$/.test(sel)) sel = `.atlas-${s.name}`;
    return { sel, rootA };
  };
  const compSpecs = specs.filter((s) => s.type === 'component');
  const rootSel = Object.fromEntries(compSpecs.map((s) => [s.name, specRoot(s).sel]));
  const allRootSelectors = new Set(Object.values(rootSel));

  // One pass over every spec example: observe which tags and data-*/aria-* attributes each component root really carries.
  const obs = new Map();
  const record = (key, tag, attrs) => {
    if (!obs.has(key)) obs.set(key, { tags: new Set(), attrs: new Map() });
    const o = obs.get(key);
    o.tags.add(tag);
    for (const [k, v] of attrs) {
      if (!/^(data-|aria-)/.test(k)) continue;
      if (!o.attrs.has(k)) o.attrs.set(k, new Set());
      o.attrs.get(k).add(v);
    }
  };
  const ELEMENT = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?)\s*\/?>/g;
  const ATTR = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const sp of specs) for (const ex of sp.examples || []) {
    const html = String(ex.html || '');
    let m;
    ELEMENT.lastIndex = 0;
    while ((m = ELEMENT.exec(html))) {
      const tag = m[1].toLowerCase();
      const rawAttrs = m[2] || '';
      const attrs = [];
      const classM = rawAttrs.match(/\bclass\s*=\s*"([^"]*)"/);
      let am; ATTR.lastIndex = 0;
      while ((am = ATTR.exec(rawAttrs))) {
        const k = am[1].toLowerCase();
        if (k === 'class' || k === 'id' || k === 'style' || k === '/') continue;
        attrs.push([k, am[2] ?? am[3] ?? am[4] ?? '']);
      }
      const classesHere = classM ? classM[1].split(/\s+/).filter(Boolean) : [];
      for (const cls of classesHere) {
        const key = `.${cls}`;
        if (allRootSelectors.has(key)) record(key, tag, attrs);
      }
      if (allRootSelectors.has(tag)) record(tag, tag, attrs);
    }
  }

  const drifts = [];
  // Anatomy parts that belong only to the interactive form (a.form === 'interactive'): a display example does not carry them,
  // and must not relax them to optional in the contract.
  const interactiveSlots = {};
  for (const s of compSpecs) {
    const { sel, rootA } = specRoot(s);
    const ob = obs.get(sel) || { tags: new Set(), attrs: new Map() };
    const el = parseEls(rootA && rootA.el);
    const rootRoleGroup = /role=["']?group\b/i.test(String((rootA && rootA.el) || ''));
    for (const tag of [...ob.tags].sort()) if (!el.includes(tag)) el.push(tag);
    if (!el.length) for (const tag of parseEls(s.native)) if (!el.includes(tag)) el.push(tag);
    if (!el.length) el.push('div');
    el.sort();

    const props = {};
    for (const [rawKey, rawVals] of Object.entries(s.variants || {})) {
      const key = String(rawKey).replace(/\s*\([^)]*\)\s*$/, '').replace(/:.*$/, '').trim();
      const attr = key.split(/\s+/).pop();
      if (!/^(data-[a-z0-9-]+|aria-[a-z]+|[a-z][a-z0-9-]*)$/.test(attr)) continue;
      if (['none', 'page', 'menu', 'col'].includes(attr)) continue;
      const vals = [];
      let bool = false;
      for (const rv of rawVals || []) {
        const c = cleanValue(rv);
        if (!c || c === 'present' || /^\(/.test(String(rv).trim()) || /\(present\)/.test(String(rv))) bool = true;
        else if (c !== 'default') vals.push(c);
      }
      if (attr === 'type' && vals.length) {
        const tv = [...new Set(vals.filter((v) => ['button', 'submit', 'reset'].includes(v)))];
        props[attr] = tv.length ? { attr, type: 'enum', values: tv, default: 'button', required: true, requiredFor: ['button'] } : { attr, type: 'string' };
      } else if (bool || !vals.length) props[attr] = { attr, type: 'boolean' };
      else {
        props[attr] = { attr, type: 'enum', values: [...new Set(vals)] };
        if (/\(default\)/.test(String(rawVals.join(' ')))) {
          const dm = String(rawVals.join(' ')).match(/([a-z0-9-]+)\s*\(default\)/);
          if (dm) props[attr].default = dm[1];
        }
      }
    }
    // Seed props from the spec's declared API (api.attributes) before merging observed example attributes,
    // so every documented attribute reaches the core contract and the four native contracts even when no example sets it.
    const BOOL_HTML = new Set(['disabled', 'required', 'readonly', 'checked', 'selected', 'multiple', 'open', 'hidden', 'inert', 'autofocus', 'novalidate', 'formnovalidate', 'reversed', 'loop', 'muted', 'controls', 'autoplay', 'playsinline', 'allowfullscreen', 'ismap', 'defer', 'async', 'nomodule', 'itemscope', 'range']);
    const BOOL_DATA = new Set(['data-atlas-readonly', 'data-atlas-indeterminate', 'data-atlas-all', 'data-atlas-keep-open', 'data-atlas-loop', 'data-atlas-dismiss', 'data-atlas-closable', 'data-atlas-roving', 'data-atlas-show-today', 'data-atlas-tooltip-off', 'data-atlas-buttons', 'data-atlas-trim', 'data-disabled', 'data-stacked', 'data-filled', 'data-atlas-tick-labels']);
    const seeded = new Set();
    for (const rawEntry of s.api?.attributes || []) {
      const entry = String(rawEntry).trim();
      if (!entry) continue;
      const noteM = entry.match(/\s*\(([^()]*)\)\s*$/);
      const note = noteM ? noteM[1].trim() : '';
      const deprecated = /^deprecated\b/i.test(note);
      const body = noteM ? entry.slice(0, noteM.index).trim() : entry;
      for (const partRaw of body.split(/\s+\/\s+/)) {
        const part = partRaw.trim();
        if (!part) continue;
        const [nameRaw, ...rest] = part.split('=');
        const name = nameRaw.replace(/\[.*$/, '').split('|')[0].trim().toLowerCase();
        if (!/^[a-z][a-z0-9-]*$/.test(name)) continue;
        if (props[name]) continue;
        let values = null;
        if (rest.length) {
          const v = rest.join('=').replace(/^["']|["']$/g, '').trim();
          if (v.includes('|')) values = v.split('|').map((x) => x.trim()).filter(Boolean);
        } else if (nameRaw.includes('|')) {
          values = nameRaw.split('|').slice(1).map((x) => x.trim()).filter(Boolean);
        }
        let p;
        if (values && values.length) p = { attr: name, type: 'enum', values: [...new Set(values)] };
        else if (name.startsWith('aria-')) {
          if (['aria-busy', 'aria-disabled', 'aria-invalid', 'aria-expanded', 'aria-pressed', 'aria-selected', 'aria-checked', 'aria-readonly', 'aria-required', 'aria-multiselectable'].includes(name)) p = { attr: name, type: 'boolean' };
          else p = { attr: name, type: 'string' };
        } else if (BOOL_HTML.has(name) || BOOL_DATA.has(name)) p = { attr: name, type: 'boolean' };
        else p = { attr: name, type: 'string' };
        if (deprecated) p.deprecated = true;
        props[name] = p;
        seeded.add(name);
      }
    }
    for (const k of [...ob.attrs.keys()].sort()) {
      const vals = [...ob.attrs.get(k)];
      if (props[k]) {
        if (props[k].type === 'enum') for (const v of vals) if (v && !props[k].values.includes(v)) props[k].values.push(v);
        else if (seeded.has(k) && props[k].type === 'string' && k.startsWith('data-') && vals.every((v) => v === '' || v === 'true' || v === 'false')) props[k] = { attr: k, type: 'boolean' };
        continue;
      }
      if (k.startsWith('aria-')) {
        if (['aria-busy', 'aria-disabled', 'aria-invalid', 'aria-expanded', 'aria-pressed', 'aria-selected', 'aria-checked', 'aria-readonly', 'aria-required', 'aria-multiselectable'].includes(k)) props[k] = { attr: k, type: 'boolean' };
        else if (['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-details', 'aria-errormessage'].includes(k)) props[k] = { attr: k, type: 'string' };
        else props[k] = { attr: k, type: 'enum', values: [...new Set(vals.filter(Boolean))].sort() };
      } else {
        const vv = vals.filter(Boolean);
        if (!vv.length) props[k] = { attr: k, type: 'boolean' };
        else props[k] = { attr: k, type: 'string' };
      }
    }
    // A data-* attribute the spec lists that examples set only bare (or true/false) is a boolean flag.
    for (const [k, valsSet] of ob.attrs) {
      const p = props[k];
      if (!p || p.type !== 'string' || !k.startsWith('data-')) continue;
      const vals = [...valsSet];
      if (vals.every((v) => v === '' || v === 'true' || v === 'false')) props[k] = { attr: k, type: 'boolean' };
    }
    if (rootRoleGroup) {
      if (!props['aria-label']) props['aria-label'] = { attr: 'aria-label', type: 'string' };
      if (!props['aria-labelledby']) props['aria-labelledby'] = { attr: 'aria-labelledby', type: 'string' };
    }
    if (el.includes('button')) {
      props.type = { attr: 'type', type: 'enum', values: ['button', 'submit', 'reset'], default: 'button', required: true, requiredFor: ['button'] };
    }

    const slots = {};
    for (const a of s.anatomy || []) {
      const slSel = String(a.selector || '').trim();
      if (!/^\.[a-z][a-z0-9_-]*$/.test(slSel) || !a.part) continue;
      if (slSel !== sel && allRootSelectors.has(slSel)) continue; // a nested component root belongs to its own contract
      const slot = { selector: slSel, required: !!a.required };
      const selEls = parseEls(a.el);
      if (selEls.length) slot.el = selEls;
      if (a.max) slot.max = a.max;
      if (a.form === 'interactive') (interactiveSlots[s.name] ||= []).push(a.part);
      slots[a.part] = slot;
    }
    if (sel.startsWith('.') && !Object.values(slots).some((x) => x.selector === sel)) slots.root = { selector: sel, el, required: true };

    const states = {};
    for (const st of s.states || []) {
      const how = String(st.how || '').trim();
      if (!how) continue;
      const obj = { selector: how };
      if ((s.name === 'button' || s.name === 'icon-button') && st.name === 'loading') { obj.when = { 'aria-busy': 'true' }; obj.requires = { 'aria-disabled': 'true' }; obj.description = 'Keep focus. aria-busy must be paired with aria-disabled; the click handler ignores activation.'; }
      if (s.name === 'text-field' && st.name === 'disabled') obj.when = { disabled: true };
      if (s.name === 'text-field' && st.name === 'readonly') obj.when = { readonly: true };
      states[st.name] = obj;
    }

    // A native input, textarea or select is named by its label, aria-label or aria-labelledby (never its text content);
    // any field-rooted spec that sets no explicit nameFrom takes those three, and needs a label (labelRequired).
    const fieldRooted = el.some((t) => ['input', 'textarea', 'select'].includes(t));
    const nameFrom = Array.isArray(s.a11y?.nameFrom) ? s.a11y.nameFrom : rootRoleGroup ? ['aria-label', 'aria-labelledby'] : s.name === 'dialog' ? ['aria-labelledby', 'aria-label'] : fieldRooted ? ['label', 'aria-label', 'aria-labelledby'] : (s.name === 'button' || (s.a11y?.aria || []).includes('aria-label')) ? ['text', 'aria-label'] : ['text'];
    if (nameFrom.includes('aria-labelledby') && !props['aria-labelledby']) props['aria-labelledby'] = { attr: 'aria-labelledby', type: 'string' };
    const a11y = {
      role: s.a11y?.roles?.length ? (s.a11y.roles.length === 1 ? s.a11y.roles[0] : s.a11y.roles) : (s.a11y?.pattern || 'generic'),
      name: { from: nameFrom },
      requiredAttrs: [],
    };
    if (nameFrom.includes('label')) a11y.labelRequired = true;
    if (s.name === 'dialog') a11y.requiredAnyOf = [['aria-labelledby', 'aria-label']];
    if (s.a11y?.notes?.some((n) => /autocomplete/i.test(n))) a11y.recommendedAttrs = ['autocomplete'];
    a11y.keyboard = (s.keyboard || []).map((k) => ({ keys: k.keys, action: k.action }));
    a11y.wcag = s.a11y?.wcag || [];
    if (s.a11y?.minTarget) a11y.minTarget = s.a11y.minTarget;
    if (s.a11y?.notes?.length) a11y.notes = s.a11y.notes.slice();

    const events = (s.events || []).map((e) => ({ name: e.name, detail: typeof e.detail === 'string' && e.detail.trim() ? e.detail : '{}', ...(e.cancelable ? { cancelable: true } : {}) }));
    const tokens = componentTokens.filter((t) => t.component === s.name).map((t) => t.cssVar);
    const contract = {
      $contract: 'atlas.component/1',
      name: s.name,
      version: '1.0.0',
      atlas: version,
      status: s.status || 'stable',
      description: s.description,
      root: { selector: sel, el },
      props,
      slots,
      states,
      a11y,
      events,
    };
    if (tokens.length) contract.tokens = tokens;
    if (s.ai) {
      const ai = {};
      for (const k of ['usageHints', 'whenToUse', 'whenNotToUse', 'commonMistakes']) if (s.ai[k] !== undefined) ai[k] = s.ai[k];
      if (Object.keys(ai).length) contract.ai = ai;
    }
    if ((s.examples || []).length) contract.examples = s.examples.slice(0, 1).map((e) => ({ title: e.title, html: e.html }));
    contracts[s.name] = contract;

    // Drift: the contract must still mirror the spec it was generated from.
    for (const [rawKey, rawVals] of Object.entries(s.variants || {})) {
      const key = String(rawKey).replace(/\s*\([^)]*\)\s*$/, '').replace(/:.*$/, '').trim();
      const attr = key.split(/\s+/).pop();
      if (!/^(data-[a-z0-9-]+|aria-[a-z]+|[a-z][a-z0-9-]*)$/.test(attr) || ['none', 'page', 'menu', 'col'].includes(attr)) continue;
      const p = contract.props[attr];
      if (!p) { drifts.push(`${s.name}: variant ${attr} missing`); continue; }
      if (p.type === 'enum') for (const rv of rawVals || []) { const c = cleanValue(rv); if (c && !/\(present\)/.test(String(rv)) && c !== 'present' && c !== 'default' && !/^\(/.test(String(rv).trim()) && !p.values.includes(c) && !['button', 'submit', 'reset'].includes(c)) drifts.push(`${s.name}: variant ${attr}="${c}" missing from contract`); }
    }
    for (const st of s.states || []) if (st.how && !contract.states[st.name]) drifts.push(`${s.name}: state ${st.name} missing`);
    const specEv = (s.events || []).map((e) => `${e.name}:${!!e.cancelable}`).join(',');
    const conEv = contract.events.map((e) => `${e.name}:${!!e.cancelable}`).join(',');
    if (specEv !== conEv) drifts.push(`${s.name}: events drift (${specEv} vs ${conEv})`);
    if (JSON.stringify(s.a11y?.wcag || []) !== JSON.stringify(contract.a11y.wcag)) drifts.push(`${s.name}: wcag drift`);
    if ((s.keyboard || []).map((k) => `${k.keys}: ${k.action}`).join(';') !== contract.a11y.keyboard.map((k) => `${k.keys}: ${k.action}`).join(';')) drifts.push(`${s.name}: keyboard drift`);
    for (const a of s.anatomy || []) {
      const slSel = String(a.selector || '').trim();
      if (!/^\.[a-z][a-z0-9_-]*$/.test(slSel) || !a.part || (slSel !== sel && allRootSelectors.has(slSel))) continue;
      if (!contract.slots[a.part]) drifts.push(`${s.name}: slot ${a.part} missing`);
    }
  }
  if (drifts.length) fail(`contract drift (generated contracts vs specs): ${drifts.slice(0, 20).join('; ')}${drifts.length > 20 ? ` (+${drifts.length - 20} more)` : ''}.`);
  else warnings.push(`drift check: ${compSpecs.length} contracts match their specs`);

  // Validate every spec example against the contracts. Relax slot requirements or slot/root element lists
  // only where real documented examples intentionally vary; then require zero errors on the final contracts.
  const cssClassSet = new Set([...classes, ...jsClasses]);
  for (const sp of specs) for (const ex of sp.examples || []) contractExampleDocs.push({ where: `${sp.name} example "${ex.title}"`, html: String(ex.html || ''), component: sp.name, display: !!ex.display });
  for (let pass = 0; pass < 4; pass += 1) {
    let changed = 0;
    for (const doc of contractExampleDocs) {
      for (const e of validateHtml(doc.html, contracts, { cssClasses: cssClassSet, demoHandlers: true })) {
        const c = contracts[e.component];
        if (!c) continue;
        if (e.code === 'ATLAS_SLOT_MISSING' && c.slots[e.part]?.required) {
          if (doc.display && (interactiveSlots[c.name] || []).includes(e.part)) continue;
          c.slots[e.part].required = false; changed += 1;
        }
        else if (e.code === 'ATLAS_SLOT_EL' && e.part) {
          const m = e.message.match(/found <([^>]+)>/);
          if (m && c.slots[e.part] && !(c.slots[e.part].el || []).includes(m[1])) { (c.slots[e.part].el ||= []).push(m[1]); changed += 1; }
        } else if (e.code === 'ATLAS_ROOT_EL') {
          const m = e.message.match(/root element <([^>]+)>/);
          if (m && !c.root.el.includes(m[1])) { c.root.el.push(m[1]); changed += 1; }
        }
      }
    }
    if (!changed) break;
  }

  // Structural validation against _core/contracts/schema.json (the schema is authoritative; checked here without dependencies).
  for (const c of Object.values(contracts)) {
    const where = `contract ${c.name}`;
    if (c.$contract !== 'atlas.component/1') fail(`${where}: $contract must be atlas.component/1.`);
    if (!/^[a-z][a-z0-9-]*$/.test(c.name)) fail(`${where}: invalid name.`);
    if (!/^\d+\.\d+\.\d+$/.test(c.version)) fail(`${where}: version must be semver.`);
    if (!['stable', 'experimental', 'deprecated'].includes(c.status)) fail(`${where}: status must be stable, experimental or deprecated.`);
    if (!c.description || typeof c.description !== 'string') fail(`${where}: description is missing.`);
    if (!c.root || typeof c.root.selector !== 'string' || !/^(\.[a-z][a-z0-9_-]*|[a-z][a-z0-9-]*)$/.test(c.root.selector) || !Array.isArray(c.root.el) || !c.root.el.length) fail(`${where}: root needs selector and el.`);
    for (const [pname, p] of Object.entries(c.props || {})) {
      if (!/^(data-[a-z0-9-]+|aria-[a-z]+|[a-z][a-z0-9-]*)$/.test(p.attr || '')) fail(`${where}: prop ${pname} has invalid attr.`);
      if (!['enum', 'boolean', 'string', 'number'].includes(p.type)) fail(`${where}: prop ${pname} has invalid type.`);
      if (p.type === 'enum' && (!Array.isArray(p.values) || !p.values.length)) fail(`${where}: enum prop ${pname} needs values.`);
      if (p.requiredFor && (!Array.isArray(p.requiredFor) || !p.requiredFor.length)) fail(`${where}: prop ${pname} requiredFor must be a non-empty array.`);
    }
    for (const [sname, slot] of Object.entries(c.slots || {})) {
      if (!/^\.[a-z][a-z0-9_-]*$/.test(slot.selector || '')) fail(`${where}: slot ${sname} selector must be a class selector.`);
      if (typeof slot.required !== 'boolean') fail(`${where}: slot ${sname} needs required boolean.`);
      if (slot.el && (!Array.isArray(slot.el) || !slot.el.length)) fail(`${where}: slot ${sname} el must be a non-empty array.`);
    }
    for (const [sname, st] of Object.entries(c.states || {})) if (typeof st.selector !== 'string' || !st.selector) fail(`${where}: state ${sname} needs a selector.`);
    if (!c.a11y || !('role' in c.a11y) || !Array.isArray(c.a11y.keyboard) || !Array.isArray(c.a11y.wcag)) fail(`${where}: a11y needs role, keyboard and wcag.`);
    for (const ev of c.events || []) {
      if (!/^atlas:[a-z-]+$/.test(ev.name || '')) fail(`${where}: event name ${ev.name} is not atlas:<kebab>.`);
      if (typeof ev.detail !== 'string' || !ev.detail) fail(`${where}: event ${ev.name} needs a detail string.`);
    }
  }

  D.registry.counts.contracts = Object.keys(contracts).length;
  for (const c of Object.values(contracts)) write(`_core/contracts/${c.name}.json`, JSON.stringify(c, null, 2) + '\n');
  const index = {
    $contract: 'atlas.contract-index/1',
    atlas: version,
    count: Object.keys(contracts).length,
    contracts: Object.values(contracts).map((c) => ({ name: c.name, version: c.version, status: c.status, root: c.root, file: `_core/contracts/${c.name}.json`, description: c.description })),
  };
  write('_core/contracts/index.json', JSON.stringify(index, null, 2) + '\n');

  // Every example must pass its component contracts.
  let exErrors = 0;
  for (const doc of contractExampleDocs) {
    const skipSlots = doc.display && (interactiveSlots[doc.component] || []).length ? { [doc.component]: interactiveSlots[doc.component] } : undefined;
    for (const e of validateHtml(doc.html, contracts, { cssClasses: cssClassSet, demoHandlers: true, ...(skipSlots ? { skipSlots } : {}) })) {
      exErrors += 1;
      fail(`contract validation ${doc.where}:${e.line}: [${e.code}] ${e.message}`);
    }
  }
  if (!exErrors) warnings.push(`contract validation: ${contractExampleDocs.length} spec examples pass across ${Object.keys(contracts).length} contracts`);

  // Fixtures: the good fixture must pass, the bad fixture must fail.
  const fixture = (name) => {
    const p = `_core/contracts/fixtures/${name}.html`;
    if (!exists(p)) { fail(`${p}: fixture is missing.`); return []; }
    return validateHtml(read(p), contracts, { cssClasses: cssClassSet });
  };
  const goodErrors = fixture('good');
  const badErrors = fixture('bad');
  if (goodErrors.length) fail(`validator fixture good.html should pass, got ${goodErrors.length} error(s): ${goodErrors.slice(0, 5).map((e) => `[${e.code}] ${e.message}`).join('; ')}`);
  if (!badErrors.length) fail('validator fixture bad.html should fail, got 0 errors.');
  else {
    const codes = [...new Set(badErrors.map((e) => e.code))].sort();
    const must = ['ATLAS_CLASS_UNKNOWN', 'ATLAS_INLINE_HANDLER', 'ATLAS_INLINE_STYLE', 'ATLAS_PROP_UNKNOWN', 'ATLAS_PROP_VALUE', 'ATLAS_STATE_REQUIRES', 'ATLAS_A11Y_LABEL', 'ATLAS_A11Y_ATTR'];
    const missing = must.filter((c) => !codes.includes(c));
    if (missing.length) fail(`validator fixture bad.html: planted violations were not reported: ${missing.join(', ')}.`);
    warnings.push(`validator fixtures: good.html 0 errors; bad.html ${badErrors.length} errors (${codes.join(', ')})`);
  }
}

// ------------------------------------------- 6c. native platform contracts and starter primitives
const NATIVE = buildNativePlatforms({
  version,
  contracts,
  componentTokens: COMP,
  manifest: PLAT.manifest,
  tokenFiles: {
    swift: PLAT.files['_external/platforms/swift/AtlasTokens.swift'],
    kotlin: PLAT.files['_external/platforms/kotlin/AtlasTokens.kt'],
    flutter: PLAT.files['_external/platforms/flutter/atlas_tokens.dart'],
    'react-native': PLAT.files['_external/platforms/react-native/atlas-tokens.ts'],
  },
});
for (const e of NATIVE.errors) fail(e);
for (const w of NATIVE.warnings) warnings.push(w);
for (const [p, t] of Object.entries(NATIVE.files)) PLAT.files[p] = t;
PLAT.files['_external/platforms/MANIFEST.json'] = JSON.stringify(NATIVE.manifest, null, 1) + '\n';
PLAT.manifest = NATIVE.manifest;

// ---------------------------------------------------------------- 7. stylesheet checks
{
  if (/personal-link/.test(css)) fail('_core/atlas.css: a data URL contains a corrupted link marker; restore the original URL.');
  const important = (cssNoComments.match(/!important/g) || []).length;
  if (important !== 1) fail(`_core/atlas.css: ${important} !important found; only the one in Reset (the hidden attribute) is allowed.`);
  if (/!important/.test(customCss.replace(/\/\*[\s\S]*?\*\//g, ''))) fail('_core/brands.css: do not use !important; your rules already win through @layer atlas.overrides.');
  const used = new Set();
  for (const text of [cssNoComments, customCss.replace(/\/\*[\s\S]*?\*\//g, ''), read('index.html')]) for (const m of text.matchAll(/var\((--atlas-[\w-]+)\s*\)/g)) used.add(m[1]);
  for (const v of used) if (!declared.has(v) && !byVar.has(v)) fail(`var(${v}) is used without a fallback but never defined.`);
  const physical = cssNoComments.match(/(?:^|[\s;{])(margin-left|margin-right|padding-left|padding-right|border-left|border-right|text-align:\s*(?:left|right))\b/gm) || [];
  if (physical.length) warn(`_core/atlas.css: ${physical.length} physical properties (use logical ones instead).`);
}
{
  const bsCT = cssBanners(css);
  const secOf = (name) => { const bi = bsCT.findIndex((b) => b.title.startsWith(`Component: ${name} (`)); if (bi < 0) return null; return css.slice(bsCT[bi].end, bi + 1 < bsCT.length ? bsCT[bi + 1].at : css.length).replace(/\/\*[\s\S]*?\*\//g, ''); };
  const compSpecs = specs.filter((s) => s.type === 'component');
  let used = 0;
  for (const t of componentTokens) {
    const body = secOf(t.component);
    if (body === null) fail(`_core/component-tokens.json ${t.id}: component "${t.component}" has no CSS section.`);
    else if (!body.includes('var(' + t.cssVar + ')')) fail(`_core/component-tokens.json ${t.id}: ${t.cssVar} is not wired into the ${t.component} component CSS rules.`);
    else used += 1;
  }
  for (const s of compSpecs) {
    const own = componentTokens.filter((t) => t.component === s.name);
    if (!own.length) fail(`_core/component-tokens.json: component "${s.name}" has no tier-3 component token; every component spec needs at least one.`);
    const seen = new Map();
    for (const t of own) {
      const p = String(t.value);
      if (seen.has(p)) fail(`_core/component-tokens.json: ${t.id} repeats the value ${p} already used by ${seen.get(p)} in the same component; keep one token per value.`);
      else seen.set(p, t.id);
    }
  }
  const knownComp = new Set(compSpecs.map((s) => s.name));
  for (const t of componentTokens) if (!knownComp.has(t.component)) fail(`_core/component-tokens.json ${t.id}: "${t.component}" is not a component spec.`);
  warnings.push(`component tokens wired into component CSS: ${used} of ${componentTokens.length} across ${new Set(componentTokens.map((t) => t.component)).size} components`);
}
// Semantic role usage: mapped primitive vars are retired from base/component CSS, and the typography foundation consumes semantic roles only.
{
  const bs = cssBanners(css);
  const ti = bs.findIndex((b) => b.title === 'Tokens');
  const bi = bs.findIndex((b) => b.title === 'Base: native HTML elements');
  const outsideTokens = (ti < 0 ? css : css.slice(0, bs[ti].at) + css.slice(ti + 1 < bs.length ? bs[ti + 1].at : css.length)).replace(/\/\*[\s\S]*?\*\//g, '');
  const retired = ['--atlas-radius-md','--atlas-radius-lg','--atlas-radius-xl','--atlas-radius-full','--atlas-border-width-thin','--atlas-border-width-medium','--atlas-size-16','--atlas-size-20','--atlas-size-24','--atlas-size-44','--atlas-size-640','--atlas-size-768','--atlas-size-1024','--atlas-size-1280','--atlas-size-1536','--atlas-size-68ch','--atlas-density-control-height-sm','--atlas-density-control-height-md','--atlas-density-control-height-lg','--atlas-font-size-10','--atlas-leading-14'];
  for (const v of retired) {
    const n = outsideTokens.split('var(' + v + ')').length - 1;
    if (n) fail(`_core/atlas.css: ${n} raw primitive reference(s) to var(${v}) outside Tokens; use the semantic role token instead.`);
  }
  if (bi >= 0) {
    const baseBody = css.slice(bs[bi].end, bi + 1 < bs.length ? bs[bi + 1].at : css.length).replace(/\/\*[\s\S]*?\*\//g, '');
    const rawTy = baseBody.match(/var\(--atlas-(?:font-size|font-family|font-weight|leading|tracking)-[\w-]+\)/g) || [];
    if (rawTy.length) fail(`_core/atlas.css Base section: ${rawTy.length} raw typography primitive reference(s) (${[...new Set(rawTy)].join(', ')}); use the semantic typography role tokens.`);
  }
  const typeRules = [...css.matchAll(/\.atlas-type-[\w-]+\s*\{[^}]*\}/g)].map((m) => m[0]).join('\n');
  const rawType = typeRules.match(/var\(--atlas-(?:font-size|font-family|font-weight|leading|tracking)-[\w-]+\)/g) || [];
  if (rawType.length) fail(`_core/atlas.css .atlas-type-* classes: ${rawType.length} raw typography primitive reference(s); use the semantic typography role tokens.`);
  if (!/var\(--atlas-typography-/.test(typeRules)) fail('_core/atlas.css .atlas-type-* classes do not consume the semantic typography roles.');
  warnings.push(`semantic role sweep: ${retired.length} retired primitive vars absent outside Tokens; base typography and ${(typeRules.match(/\.atlas-type-/g) || []).length} type classes consume typography roles only`);
}
// Breakpoints are single-source: every @media width condition carries a /* atlas-bp: sm|md|lg|xl|2xl */ binding
// and the build substitutes the width from the breakpoint.* primitives (min-width = value, max-width = value - 1px).
// A width condition with no binding, an unknown breakpoint, or a literal that still disagrees after substitution fails.
const breakpointConsumers = new Set();
{
  const bps = new Map();
  for (const t of tokens) {
    if (t.layer !== 'primitive' || t.type !== 'dimension' || t.status === 'deprecated' || !/^breakpoint\./.test(t.id)) continue;
    const dm = parseDim(resolve(t, null));
    if (dm && dm[1] === 'rem') bps.set(t.id.slice('breakpoint.'.length), +dm[0]);
  }
  if (!bps.size) fail('breakpoints: no stable breakpoint.* primitives found in _core/primitives.json.');
  const fmtRem = (n) => `${+n.toFixed(4)}rem`;
  // Mask comments so a comment mentioning @media is never read as a rule; keep the atlas-bp bindings visible.
  const mask = css.replace(/\/\*[\s\S]*?\*\//g, (m) => (/^\/\* atlas-bp:/.test(m) ? m : m.replace(/[^\n]/g, ' ')));
  const edits = [];
  let queries = 0, widths = 0, substituted = 0;
  for (const m of mask.matchAll(/@media([^{]+)\{/g)) {
    const prelude = m[1];
    const conds = [...prelude.matchAll(/\((min|max)-width:\s*([\d.]+)(rem|px)\)/g)];
    if (!conds.length) continue;
    queries += 1;
    const bm = prelude.match(/\/\* atlas-bp:\s*([^*]+?)\s*\*\//);
    const names = bm ? bm[1].split(',').map((s) => s.trim()).filter(Boolean) : [];
    if (!names.length) { fail(`@media width query has no breakpoint binding: add /* atlas-bp: <name> */ to "@media${prelude.trim().slice(0, 90)}". Every @media width must come from a breakpoint.* primitive.`); continue; }
    if (names.length !== conds.length) { fail(`@media width query has ${conds.length} width condition(s) but ${names.length} breakpoint binding(s): "@media${prelude.trim().slice(0, 90)}".`); continue; }
    let ci = 0;
    const rebuilt = prelude.replace(/\((min|max)-width:\s*([\d.]+)(rem|px)\)/g, (whole, dir, num, unit) => {
      const name = names[ci++];
      const b = bps.get(name);
      if (b === undefined) { fail(`@media breakpoint binding "${name}" is not a stable breakpoint.* primitive (known: ${[...bps.keys()].join(', ')}).`); return whole; }
      breakpointConsumers.add('breakpoint.' + name);
      const expected = dir === 'min' ? b : +(b - 0.0625).toFixed(4);
      const actual = unit === 'rem' ? parseFloat(num) : parseFloat(num) / 16;
      widths += 1;
      if (Math.abs(expected - actual) > 0.0002) substituted += 1;
      return `(${dir}-width: ${fmtRem(expected)})`;
    });
    if (rebuilt !== prelude) edits.push([m.index, m.index + m[0].length, `@media${rebuilt}{`]);
  }
  if (substituted && CHECK) fail(`_core/atlas.css: ${substituted} @media width(s) disagree with their breakpoint primitive and need substituting. Run: node _core/build/build.mjs`);
  for (const [s, e, rep] of edits.reverse()) css = css.slice(0, s) + rep + css.slice(e);
  // Verify after substitution: every @media width equals a breakpoint value (min-width) or one pixel under it (max-width).
  let stray = 0;
  for (const m of css.matchAll(/@media([^{]+)\{/g)) {
    for (const c of m[1].matchAll(/\((min|max)-width:\s*([\d.]+)(rem|px)\)/g)) {
      const v = c[3] === 'rem' ? parseFloat(c[2]) : parseFloat(c[2]) / 16;
      const ok = [...bps.values()].some((b) => Math.abs(v - b) < 0.0002 || (c[1] === 'max' && Math.abs(v - (b - 0.0625)) < 0.0002));
      if (!ok) { stray += 1; fail(`@media width ${c[2]}${c[3]} does not match any breakpoint primitive value (${[...bps.entries()].map(([k, b]) => `${k} ${b}rem`).join(', ')}; max-width must be the breakpoint minus one pixel).`); }
    }
  }
  warnings.push(`breakpoint substitution: ${widths} @media width conditions across ${queries} media queries derived from breakpoint.* primitives (${[...bps.entries()].map(([k, b]) => `${k} ${b}rem`).join(', ')}); ${substituted} literal(s) updated, ${stray} stray`);
}
// Fluid typography guard: every clamp token must emit its clamp() expression in the stylesheet (never flattened to
// its DTCG fallback) and every alias must stay a var() reference. This is the standing guard for finding 03.
{
  let clampChecked = 0;
  const norm = (s) => String(s).replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
  for (const t of tokens.filter((x) => x.expression && x.expression.type === 'clamp')) {
    const m = css.match(new RegExp(`(^|[\\s;{])${t.cssVar}:\\s*([^;]+);`));
    if (!m) { fail(`fluid typography: ${t.cssVar} is not emitted in _core/atlas.css.`); continue; }
    clampChecked += 1;
    if (norm(m[2]) !== norm(t.expression.formula)) fail(`fluid typography: ${t.cssVar} emits "${m[2].trim()}" but its Atlas expression is ${t.expression.formula}; a clamp token must stay fluid in CSS.`);
    if (!/clamp\(/.test(m[2])) fail(`fluid typography: ${t.cssVar} lost its clamp() in CSS ("${m[2].trim()}").`);
    for (const al of tokens.filter((x) => refsOf(rawIn(x, null)).includes(t.id))) {
      const am = css.match(new RegExp(`(^|[\\s;{])${al.cssVar}:\\s*([^;]+);`));
      if (am && !norm(am[2]).includes(`var(${t.cssVar})`)) fail(`fluid typography: alias ${al.cssVar} emits "${am[2].trim()}" instead of var(${t.cssVar}).`);
    }
  }
  const disp = css.match(/--atlas-typography-display-large-size:\s*([^;]+);/);
  if (disp && !/var\(--atlas-p-font-size-fluid-32-40\)/.test(disp[1])) fail(`fluid typography: --atlas-typography-display-large-size is "${disp[1].trim()}", expected var(--atlas-p-font-size-fluid-32-40).`);
  if (!clampChecked) fail('fluid typography: no clamp token found; font.size.fluid-32-40 must carry a clamp expression.');
  warnings.push(`fluid typography check: ${clampChecked} clamp token emits its clamp() expression in CSS and aliases keep the var reference`);
}

// The motion layer may only use the motion duration and easing tokens: no raw milliseconds or curves.
{
  const bs = cssBanners(css);
  const mi = bs.findIndex((b) => b.title === 'Motion and interaction');
  if (mi < 0) fail('_core/atlas.css: the "Motion and interaction" section is missing.');
  else {
    const body = css.slice(bs[mi].end, mi + 1 < bs.length ? bs[mi + 1].at : css.length).replace(/\/\*[\s\S]*?\*\//g, '');
    let motionChecked = 0;
    for (const m of body.matchAll(/(?:^|[;{\s])((?:transition|animation)(?:-duration|-timing-function)?)\s*:\s*([^;{}]+)/g)) {
      const prop = m[1], val = m[2].trim();
      if (val === 'none') continue;
      motionChecked += 1;
      if (/^(transition|animation)(-duration)?$/.test(prop) && !/--atlas-motion-duration-/.test(val)) fail(`_core/atlas.css motion layer: ${prop}: ${val.slice(0, 60)} does not use a motion duration token.`);
      if (/^(transition|animation)(-timing-function)?$/.test(prop) && !/--atlas-motion-easing-/.test(val)) fail(`_core/atlas.css motion layer: ${prop}: ${val.slice(0, 60)} does not use an easing token.`);
    }
    warnings.push(`motion layer transitions and animations checked for motion tokens: ${motionChecked}`);
  }
}

// ------------------------------------------- 7a. CSS3 audit guards (1.66.0)
// Enforces the contract recorded in _core/docs/css-audit.md: logical properties only, no !important beyond reset
// (checked above), z-index only from layer tokens, no raw colour literals outside Tokens, reduced motion for every
// animation, an outline replacement wherever an outline is removed, @supports guards for progressive CSS, print and
// forced-colors coverage, every rule in a cascade layer, and no raw inline styles written by the script.
{
  const bs = cssBanners(css);
  const ti = bs.findIndex((b) => b.title === 'Tokens');
  const outsideTokens = (ti < 0 ? css : css.slice(0, bs[ti].end) + css.slice(ti + 1 < bs.length ? bs[ti + 1].at : css.length)).replace(/\/\*[\s\S]*?\*\//g, '');
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const declText = clean.replace(/@(?:media|container|supports)[^{]*\{/g, '{');
  const phys = [...declText.matchAll(/(?:^|[;{])\s*((?:margin|padding|border)-(?:left|right|top|bottom)(?:-[\w]+)?|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/g)].map((m) => m[1]);
  if (phys.length) fail(`CSS3 audit: ${phys.length} physical layout propert(ies) found (${[...new Set(phys)].join(', ')}); use logical properties.`);
  const dirAlign = declText.match(/text-align\s*:\s*(?:left|right)\b/g) || [];
  const fl = declText.match(/(?:float|clear)\s*:\s*(?:left|right)\b/g) || [];
  if (dirAlign.length || fl.length) fail(`CSS3 audit: ${dirAlign.length + fl.length} direction-physical declaration(s) (text-align/float/clear left or right); use start/end.`);
  const zLit = [...clean.matchAll(/z-index\s*:\s*([^;}]+)/g)].filter((m) => !/--atlas-layer-/.test(m[1]) && !/^\s*auto\s*$/.test(m[1]));
  if (zLit.length) fail(`CSS3 audit: ${zLit.length} z-index literal(s) not derived from --atlas-layer-* (${zLit.slice(0, 3).map((m) => m[0].trim()).join('; ')}).`);
  const rawColor = [...outsideTokens.matchAll(/(?:#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\()/g)];
  if (rawColor.length) fail(`CSS3 audit: ${rawColor.length} raw colour literal(s) outside Tokens (${[...new Set(rawColor.map((m) => m[0]))].slice(0, 5).join(', ')}); use semantic tokens.`);
  warnings.push(`CSS3 audit: physical properties ${phys.length}, physical direction keywords ${dirAlign.length + fl.length}, z-index literals ${zLit.length}, raw colour literals outside Tokens ${rawColor.length}`);
  const rules = [];
  {
    const ctx = []; let buf = ''; let i = 0;
    while (i < clean.length) {
      const ch = clean[i];
      if (ch === '{') {
        const head = buf.trim().replace(/\s+/g, ' '); buf = '';
        if (head.startsWith('@')) ctx.push(head);
        else {
          let j = i + 1, depth = 1, decl = '';
          while (j < clean.length && depth > 0) {
            if (clean[j] === '{') depth += 1;
            if (clean[j] === '}') depth -= 1;
            if (depth > 0) decl += clean[j];
            j += 1;
          }
          rules.push({ sel: head, decl, ctx: ctx.slice() });
          i = j; continue;
        }
      } else if (ch === '}') {
        if (ctx.length) ctx.pop(); buf = '';
      } else buf += ch;
      i += 1;
    }
  }
  const styleRules = rules.filter((r) => r.decl.trim() && !r.ctx.some((c) => c.startsWith('@keyframes')));
  const unlayered = styleRules.filter((r) => !r.ctx.some((c) => c.startsWith('@layer')));
  if (unlayered.length) fail(`CSS3 audit: ${unlayered.length} style rule(s) outside @layer (${unlayered.slice(0, 3).map((r) => r.sel.slice(0, 50)).join(' | ')}); every rule belongs in an Atlas layer.`);
  const keyframes = [...clean.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  const animUses = rules.filter((r) => /(?:^|;)\s*animation(?:-name)?\s*:/.test(r.decl));
  const badAnim = [];
  for (const r of animUses) {
    const m = r.decl.match(/(?:^|;)\s*animation(?:-name)?\s*:\s*([^;]+)/);
    if (!m) continue;
    const val = m[1].trim();
    if (val === 'none' || /^none\b/.test(val)) continue;
    const name = keyframes.find((k) => new RegExp(`(?:^|\\s)${k}(?:$|[\\s,])`).test(val));
    if (!name) { badAnim.push(`${r.sel.slice(0, 50)}: ${val.slice(0, 40)} (no @keyframes)`); continue; }
    if (r.ctx.some((c) => c.includes('prefers-reduced-motion: no-preference'))) continue;
    const reduced = rules.some((x) => x.sel === r.sel && /(?:^|;)\s*animation(?:-name)?\s*:\s*none/.test(x.decl) && x.ctx.some((c) => c.includes('prefers-reduced-motion: reduce')));
    if (!reduced) badAnim.push(`${r.sel.slice(0, 50)} (${name}) has no prefers-reduced-motion: reduce reset`);
  }
  if (badAnim.length) fail(`CSS3 audit: ${badAnim.length} animation use(s) without reduced-motion coverage: ${badAnim.slice(0, 4).join('; ')}.`);
  warnings.push(`CSS3 audit: ${styleRules.length} style rules all layered; ${animUses.length} animation uses across ${keyframes.length} keyframes all covered by prefers-reduced-motion`);
  const noRing = [];
  for (let k = 0; k < bs.length; k += 1) {
    const text = css.slice(bs[k].end, k + 1 < bs.length ? bs[k + 1].at : css.length).replace(/\/\*[\s\S]*?\*\//g, '');
    if (/outline\s*:\s*(?:none|0)(?![.\d])/.test(text) && !/:(?:focus-visible|focus-within)\b/.test(text)) noRing.push(bs[k].title);
  }
  if (noRing.length) fail(`CSS3 audit: section(s) remove an outline without a focus indicator (${noRing.join(', ')}).`);
  const guards = ['@supports (position-area: block-end)', '@supports (field-sizing: content)', '@supports (animation-timeline: view())', '@supports (appearance: base-select)', '@supports not selector(:popover-open)', '@supports (interpolate-size: allow-keywords)'];
  const missingGuards = guards.filter((g) => !clean.includes(g));
  if (missingGuards.length) fail(`CSS3 audit: progressive feature guard(s) missing: ${missingGuards.join(', ')}.`);
  const required = ['@media (forced-colors: active)', '@media print', ':-webkit-autofill', 'prefers-reduced-transparency: reduce', 'prefers-contrast: more', '@media (prefers-reduced-motion: reduce)'];
  const missingReq = required.filter((g) => !clean.includes(g));
  if (missingReq.length) fail(`CSS3 audit: required CSS coverage missing: ${missingReq.join(', ')}.`);
  if (/\.style\.cssText\b|setAttribute\(\s*['"]style['"]/.test(js)) fail('CSS3 audit: the script writes raw inline styles (style.cssText or a style attribute); use a class or a CSS custom property.');
  warnings.push(`CSS3 audit: ${guards.length} progressive feature @supports guards present, print + forced-colors + autofill coverage present, outline removals paired, script inline-style writes 0`);
  if (!exists('_core/docs/css-audit.md')) fail('_core/docs/css-audit.md: the CSS3 audit record is missing.');
  else if (!read('_core/docs/css-audit.md').includes('Atlas Design ' + version)) fail(`_core/docs/css-audit.md: the header must name Atlas Design ${version}.`);
}

// ------------------------------------------- 7b. specs against the stylesheet and the script
{
  const cssRaw = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const cssNorm = cssRaw.replace(/["']/g, '');
  const skipValue = new Set(['', 'none', 'present', 'n/a', 'default']);
  let statesChecked = 0;
  let variantsChecked = 0;
  let anatomyChecked = 0;
  for (const sp of specs) {
    // every documented state must name a selector the stylesheet really has
    for (const st of sp.states || []) {
      const how = String(st.how || '');
      const parts = [];
      for (const m of how.matchAll(/\(([^)]+)\)/g)) parts.push(m[1]);
      for (const chunk of how.split(/[;,]|\band\b/)) parts.push(chunk);
      for (const raw of parts) {
        const sel = String(raw);
        // what matters is that the class a state names really exists; native or ARIA-only
        // selectors ([disabled], [open], [inert]) are the browser's, not the stylesheet's.
        for (const m of sel.matchAll(/\.(atlas-[\w-]+)/g)) {
          statesChecked += 1;
          if (!cssNorm.includes('.' + m[1])) fail(`${sp.name}: state "${st.name}" names .${m[1]}, which the stylesheet does not contain.`);
        }
      }
    }
    // every declared variant value must be styled, or read by the script
    for (const [rawAttr, values] of Object.entries(sp.variants || {})) {
      const key = rawAttr.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const attr = key.split(/\s+/).pop();
      if (!/^(data-|aria-)/.test(attr)) continue;        // a prose key, not an attribute
      for (const raw of values) {
        if (/\(default\)/.test(String(raw))) continue;    // documented default: no rule needed
        if (/^\(/.test(String(raw).trim())) continue;     // "(present)" with a note: the attribute alone is the switch
        const value = String(raw)
          .replace(/^\([^)]*\)\s*:?\s*/, '')
          .replace(/\s*\([^)]*\)\s*$/, '')
          .replace(/:.*$/, '')
          .trim();
        if (skipValue.has(value)) continue;
        variantsChecked += 1;
        const styled = cssRaw.includes(`${attr}="${value}"`) || cssRaw.includes(`${attr}='${value}'`);
        const hooked = js.includes(attr) || attr.startsWith('data-atlas-') || attr.startsWith('aria-') && js.includes(attr.replace('aria-', ''));
        if (!styled && !hooked) fail(`${sp.name}: variant ${attr}="${value}" has no rule in the stylesheet and is not read by the script.`);
      }
    }
  }
  for (const sp of specs) {
    for (const a of sp.anatomy || []) {
      const sel = String(a.selector || '').trim();
      if (!sel.startsWith('.')) continue;
      const cls = sel.split(/[\s:>+~[]/)[0];
      anatomyChecked += 1;
      if (!cssNorm.includes(cls) && !js.includes(cls)) fail(`${sp.name}: anatomy names ${cls}, which neither the stylesheet nor the script creates.`);
    }
    for (const t of sp.tokens || []) {
      const usedInCss = cssRaw.includes('var(' + t) || cssRaw.includes('var( ' + t);
      if (!byVar.has(t) && !cssRaw.includes(t + ':') && !usedInCss) fail(`${sp.name}: tokens used lists ${t}, which is neither a token nor a property the stylesheet sets.`);
    }
  }
  {
    const bs = cssBanners(css);
    let listsChecked = 0;
    for (const sp of specs) {
      if (sp.type !== 'component') continue;
      const bi = bs.findIndex((b) => b.title.startsWith(`Component: ${sp.name} (`));
      if (bi < 0) continue;
      const body = css.slice(bs[bi].end, bi + 1 < bs.length ? bs[bi + 1].at : css.length).replace(/\/\*[\s\S]*?\*\//g, '');
      const used = [...new Set([...body.matchAll(/var\((--atlas-[\w-]+)/g)].map((m) => m[1]))].sort();
      const listed = [...(sp.tokens || [])].sort();
      if (used.join(',') !== listed.join(',')) {
        const missing = used.filter((x) => !listed.includes(x));
        const extra = listed.filter((x) => !used.includes(x));
        fail(`${sp.name}: tokens list does not match the tokens its stylesheet section reads (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'}).`);
      }
      listsChecked += 1;
    }
    warnings.push(`spec token lists matched to stylesheet sections: ${listsChecked}`);
  }
  // Local example assets: every src, href and poster that is a local path must exist in the repo (and in the kit).
  {
    const ALLOW = new Set(['img/does-not-exist.svg']); // the lightbox example that demonstrates a broken image
    const missing = [];
    let checked = 0;
    const scan = (text, where) => {
      for (const m of String(text).matchAll(/(?:src|href|poster)="([^"]+)"/g)) {
        const u = m[1];
        if (/^(https?:|data:|#|mailto:|tel:|\$\{)/.test(u) || u.startsWith('/')) continue;
        const local = u.split('#')[0].split('?')[0];
        if (!local || ALLOW.has(local)) continue;
        if (/^dist\/atlas-design-\d+\.\d+\.zip$/.test(local)) continue; // the kit zip itself, built by _core/build/kit.mjs after the build
        checked += 1;
        if (!exists(local) && !exists(path.join('_core', local))) missing.push(local + ' (in ' + where + ')');
      }
    };
    for (const sp of specs) for (const ex of (sp.examples || [])) scan(ex.html, sp.name);
    for (const k of Object.keys((D.guides || {}))) scan(JSON.stringify(D.guides[k]), 'guide ' + k);
    scan(read('index.html').replace(/<script[\s\S]*?<\/script>/g, ''), 'index.html');
    if (missing.length) fail('local example assets missing: ' + [...new Set(missing)].slice(0, 12).join('; '));
    warnings.push('local example assets: ' + checked + ' references checked, all present (1 allowlisted broken-image demo)');
  }
  // Every id reference an example makes must resolve inside that same example, so a copied snippet never
  // ships an aria-labelledby pointing at nothing.
  let refChecked = 0;
  for (const sp of specs) {
    for (const ex of sp.examples || []) {
      const html = String(ex.html || '');
      if (!html || html.includes('{{')) continue;
      const ids = new Set([...html.matchAll(/\bid="([^"{}]+)"/g)].map((m) => m[1].trim()));
      const refs = [
        ...[...html.matchAll(/\baria-(?:labelledby|describedby|controls|owns|activedescendant|details)="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)),
        ...[...html.matchAll(/<label[^>]*\sfor="([^"]*)"/g)].map((m) => m[1]),
      ].map((r) => r.trim()).filter(Boolean);
      for (const r of refs) {
        if (r.includes('{')) continue;
        refChecked += 1;
        if (!ids.has(r)) fail(`${sp.name} example "${ex.title}": ${r} is referenced but no element in the example carries that id.`);
      }
    }
  }
  warnings.push(`id references checked in examples: ${refChecked}`);
  // A <dl> reads term then description: reject any example where a <dd> comes before its <dt>
  // inside a definition list (the marketing pages wrote dd first 16 times).
  let dlChecked = 0;
  const checkDl = (where, html) => {
    for (const m of String(html || '').matchAll(/<dl\b[^>]*>([\s\S]*?)<\/dl>/gi)) {
      dlChecked += 1;
      const tags = [...m[1].matchAll(/<(dt|dd)\b[^>]*>/gi)].map((x) => x[1].toLowerCase());
      if (tags[0] === 'dd') fail(`${where}: a <dd> comes before its <dt> inside a <dl>. Write the <dt> first.`);
    }
  };
  for (const sp of specs) for (const ex of sp.examples || []) checkDl(`${sp.name} example "${ex.title}"`, ex.html);
  for (const pg of PAGE_EX) {
    for (const e of pg.examples || []) checkDl(`_core/atlas.data.js page "${pg.id}" example "${e.title}"`, e.html);
  }
  for (const pair of G.codeDoDont || []) { checkDl(`_core/atlas.data.js do and don't "${pair.title}" (do)`, pair.do); checkDl(`_core/atlas.data.js do and don't "${pair.title}" (don't)`, pair.dont); }
  for (const tree of G.decisions || []) for (const step of tree.steps || []) checkDl(`_core/atlas.data.js decision "${tree.id}" step`, step.code);
  warnings.push(`definition lists checked: ${dlChecked}`);
  // No example may carry a bracketed placeholder such as [fee wording]: examples are finished copy.
  {
    const hits = [];
    const checkPlaceholders = (where, html) => {
      const visible = String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
      const m = visible.match(/\[[^\]\n<]{1,120}\]/);
      if (m) hits.push(`${where}: ${m[0]}`);
    };
    for (const sp of specs) for (const ex of sp.examples || []) checkPlaceholders(`${sp.name} example "${ex.title}"`, ex.html);
    for (const pg of PAGE_EX) for (const e of pg.examples || []) checkPlaceholders(`page "${pg.id}" example "${e.title}"`, e.html);
    if (hits.length) fail(`bracketed placeholder left in an example: ${hits.join('; ')}.`);
  }
  {
    const cssAllNoComments = cssNoComments;
    const allowedNames = new Set([...[...cssAllNoComments.matchAll(/(--atlas-[\w-]+)\s*:/g)].map((m) => m[1]), ...[...customCss.matchAll(/(--atlas-[\w-]+)\s*:/g)].map((m) => m[1]), ...byVar.keys(), ...[...cssAllNoComments.matchAll(/var\((--atlas-[\w-]+)/g)].map((m) => m[1])]);
    let namesChecked = 0;
    const scanNames = (where, text) => {
      for (const m of String(text || '').matchAll(/--atlas-[a-z0-9-]+/g)) {
        const name = m[0];
        if (name.endsWith('-')) continue;
        namesChecked += 1;
        if (!allowedNames.has(name)) fail(`_core/atlas.data.js ${where}: ${name} is not a defined token or CSS custom property.`);
      }
    };
    for (const sp of specs) {
      scanNames(`spec "${sp.name}"`, sp.description);
      for (const st of sp.states || []) scanNames(`spec "${sp.name}" state "${st.name}"`, st.how);
      for (const n of sp.a11y?.notes || []) scanNames(`spec "${sp.name}" a11y`, n);
      for (const n of sp.ai?.usageHints || []) scanNames(`spec "${sp.name}" hints`, n);
      for (const d of sp.doDont?.do || []) scanNames(`spec "${sp.name}" do`, d);
      for (const d of sp.doDont?.dont || []) scanNames(`spec "${sp.name}" dont`, d);
      for (const e of sp.examples || []) scanNames(`spec "${sp.name}" example "${e.title}"`, e.html);
    }
    for (const [k, v] of Object.entries(G)) {
      if (k === '$description' || k === 'contrast') continue;
      scanNames(`guides.${k}`, JSON.stringify(v));
    }
    warnings.push(`atlas token names checked in prose and examples: ${namesChecked}`);
  }
  {
    const seenResize = [];
    const checkResize = (where, html) => {
      const text = String(html || '');
      if (/addEventListener\(\s*['"]resize/.test(text) && !/isConnected|removeEventListener/.test(text)) seenResize.push(where);
    };
    for (const sp of specs) for (const ex of sp.examples || []) checkResize(`spec ${sp.name} / ${ex.title}`, ex.html);
    for (const pg of PAGE_EX) for (const e of pg.examples || []) checkResize(`page ${pg.id} / ${e.title}`, e.html);
    if (seenResize.length) fail(`examples add a resize listener without removing it when the preview leaves the DOM: ${seenResize.join(', ')}.`);
  }
  // A spec's `since` has to name a release that exists, and every spec has to carry a second example:
  // the bar the owner set for "ready".
  const releases = D.releases || [];
  const relVersions = releases.map((r) => r.version);
  if (!releases.length) fail('_core/atlas.data.js: releases is empty; every since has to name a release.');
  for (let i = 1; i < releases.length; i += 1) {
    if (cmpVersion(releases[i].version, releases[i - 1].version) <= 0) fail(`_core/atlas.data.js releases: ${releases[i].version} is not after ${releases[i - 1].version}.`);
    if (String(releases[i].date) < String(releases[i - 1].date)) fail(`_core/atlas.data.js releases: ${releases[i].version} is dated before ${releases[i - 1].version}.`);
  }
  if (releases.length && relVersions[relVersions.length - 1] !== version) fail(`_core/atlas.data.js releases: newest release is ${relVersions[relVersions.length - 1]}, but the script version is ${version}.`);
  for (const sp of specs) {
    if (!relVersions.includes(sp.since)) fail(`${sp.name}: since "${sp.since}" is not a release in releases.`);
    if ((sp.examples || []).length < 2) fail(`${sp.name}: ${(sp.examples || []).length} example(s); ready needs at least two.`);
  }
  warnings.push(`releases checked: ${releases.length}; ready bar met by ${specs.length} specifications`);
  warnings.push(`anatomy selectors checked: ${anatomyChecked}`);
  if (specs.some((sp) => (sp.sizes || []).length && !((sp.variants || {})['data-size'] || []).length)) fail('a spec lists sizes but no data-size variant.');
  if (specs.some((sp) => ((sp.variants || {})['data-size'] || []).length && !(sp.sizes || []).length)) fail('a spec declares data-size but lists no sizes.');
  for (const sp of specs.filter((s) => s.type === 'component')) {
    if (!sp.description || sp.description.length < 20) fail(`${sp.name}: description is missing or too short.`);
    if (!sp.a11y || !sp.a11y.pattern || !Array.isArray(sp.a11y.wcag) || !sp.a11y.wcag.length) fail(`${sp.name}: a11y needs a pattern and at least one WCAG criterion.`);
    if (!sp.doDont || !(sp.doDont.do || []).length || !(sp.doDont.dont || []).length) fail(`${sp.name}: doDont needs at least one Do and one Don't.`);
    if ((sp.sizes || []).length && !(sp.examples || []).some((ex) => /data-size=/.test(ex.html))) fail(`${sp.name}: lists sizes but no example shows data-size.`);
  }
  warnings.push('spec completeness checked: description, a11y pattern and WCAG list, Do and Don\'t, and a data-size example for every size set across ' + specs.filter((s) => s.type === 'component').length + ' components');
  warnings.push(`specs checked against the stylesheet: ${statesChecked} state selectors, ${variantsChecked} variant values`);
}

// ------------------------------------------- 7c. headless primitives
{
  const hlNames = ['focusables', 'focusTrap', 'dialog', 'menu', 'tabs', 'listbox', 'combobox', 'toggle', 'tooltip'];
  const hlSrc = exists('_core/src/085g-headless.js') ? read('_core/src/085g-headless.js') : '';
  if (!hlSrc) fail('_core/src/085g-headless.js is missing.');
  for (const name of hlNames) if (!new RegExp('\\b' + name + ':').test(hlSrc)) fail('_core/src/085g-headless.js: headless.' + name + ' is missing.');
  if (/\bclassName\b|\bclassList\b|\.style\b|setAttribute\(\s*['"]class['"]|setAttribute\(\s*['"]style['"]/.test(hlSrc)) fail('_core/src/085g-headless.js: headless primitives must not set a class or a style.');
  if (!/exports\.headless = headless;/.test(js)) fail('_core/src/086-entry.js: Atlas.headless is not exported.');
  if (!exists('_core/proofs/headless-proof.mjs')) fail('_core/proofs/headless-proof.mjs is missing.');
  if (!/headless-proof\.mjs/.test(read('.github/workflows/ci.yml'))) fail('.github/workflows/ci.yml does not run _core/proofs/headless-proof.mjs.');
  if (!/headless-proof\.mjs/.test(read('README.md'))) fail('README.md does not list _core/proofs/headless-proof.mjs.');
  warnings.push('headless primitives checked: ' + hlNames.length + ' controllers, no styling, proof script and CI wired');
}

// ------------------------------------------- 7d. live-site crawl
{
  if (!exists('_core/proofs/crawl.mjs')) fail('_core/proofs/crawl.mjs is missing.');
  if (!/crawl\.mjs/.test(read('README.md'))) fail('README.md does not list _core/proofs/crawl.mjs.');
  warnings.push('live-site crawl checked: _core/proofs/crawl.mjs present and named in README.md');
}

// ------------------------------------------- 7d2. CI workflow paths resolve
{
  const wfDir = '.github/workflows';
  const wfFiles = fs.readdirSync(wfDir).filter((n) => /\.ya?ml$/.test(n));
  let refs = 0;
  for (const name of wfFiles) {
    const src = fs.readFileSync(path.join(wfDir, name), 'utf8');
    for (const m of src.matchAll(/(?:^|[\s"'`(=])((?:\.github|_core|_external|ai|dist)\/[A-Za-z0-9_./*-]+\.(?:mjs|json|js|css|html|ya?ml|txt))(?![A-Za-z0-9])/g)) {
      const ref = m[1];
      refs += 1;
      if (ref.includes('*')) {
        const dir = path.dirname(ref);
        const base = path.basename(ref).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
        const re = new RegExp('^' + base + '$');
        if (!fs.existsSync(dir) || !fs.readdirSync(dir).some((n) => re.test(n))) fail(`.github/workflows/${name} references ${ref}, which matches no file.`);
      } else if (!fs.existsSync(ref)) fail(`.github/workflows/${name} references ${ref}, which does not exist.`);
    }
  }
  warnings.push(`CI workflows checked: ${refs} path references in ${wfFiles.length} workflow files resolve`);
}

// ------------------------------------------- 7d3. no stray local or backup files in the repo
{
  const stray = [];
  const walkCore = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name === '.git') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) { walkCore(full); continue; }
      if (/.local.|.(bak|orig|old)$|~$/.test(ent.name)) stray.push(rel(full));
    }
  };
  walkCore(path.join(ROOT, '_core'));
  if (stray.length) fail('stray local or backup files in _core: ' + stray.slice(0, 6).join(', '));
  warnings.push('tree clean: no stray .local, .bak, .orig, .old or backup files under _core');
}

// ---------------------------------------------------------------- 7e. architectural enforcement and consumer report
// Every product reference consumes a semantic or component token. Direct primitive references are
// prohibited unless the build lists them here with a reason; the allowlist is empty in 1.65.0.
const PRIMITIVE_ALLOWLIST = {};
// Public API tokens are explicitly exposed for consuming applications; each must be exercised by an example or a contract.
const PUBLIC_API = {};
// Consumer report: every non-deprecated token is classified exactly once, in this order:
// experimental -> internal consumer -> public API -> external platform consumer -> orphaned (fails the build).
const consumerReport = { internal: 0, external: [], publicApi: [], experimental: [], deprecated: [], orphaned: [], total: tokens.length };
{
  const bs = cssBanners(css);
  const ti = bs.findIndex((b) => b.title === 'Tokens');
  const outsideTokens = (ti < 0 ? css : css.slice(0, bs[ti].at) + css.slice(ti + 1 < bs.length ? bs[ti + 1].at : css.length)).replace(/\/\*[\s\S]*?\*\//g, '');
  const primRe = /--atlas-p-[a-z0-9-]+/g;
  const hits = [];
  const scan = (where, text) => { for (const m of text.matchAll(primRe)) { const t = byVar.get(m[0]); if (t && t.layer === 'primitive' && !PRIMITIVE_ALLOWLIST[m[0]]) hits.push(`${where}: ${m[0]}`); } };
  scan('_core/atlas.css', outsideTokens);
  scan('_core/atlas.js', js);
  scan('_core/brands.css', customCss.replace(/\/\*[\s\S]*?\*\//g, ''));
  scan('index.html', read('index.html'));
  const scanData = (node, path) => {
    if (typeof node === 'string') { for (const m of node.matchAll(primRe)) { const t = byVar.get(m[0]); if (t && t.layer === 'primitive' && !PRIMITIVE_ALLOWLIST[m[0]]) hits.push(`_core/atlas.data.js ${path}: ${m[0]}`); } }
    else if (Array.isArray(node)) node.forEach((x, i) => scanData(x, `${path}[${i}]`));
    else if (node && typeof node === 'object') for (const k of Object.keys(node)) { if (path === '' && k === 'tokens') continue; scanData(node[k], path ? `${path}.${k}` : k); }
  };
  scanData(D, '');
  for (const h of hits.slice(0, 25)) fail(`primitive enforcement: ${h} is a direct primitive reference; use a semantic or component token (or add a documented exception to PRIMITIVE_ALLOWLIST).`);
  if (hits.length > 25) fail(`primitive enforcement: ${hits.length} direct primitive references in total.`);
  // Audit documents must name the current release version, its counts and its verification status.
  {
    const primTok = tokens.filter((t) => t.layer === 'primitive');
    const semTok = tokens.filter((t) => t.layer === 'semantic');
    const countsOf = (list) => ({ total: list.length, stable: list.filter((t) => !t.status).length, experimental: list.filter((t) => t.status === 'experimental').length, deprecated: list.filter((t) => t.status === 'deprecated').length });
    for (const [f, label, list] of [['_core/docs/primitive-audit.md', 'primitive', primTok], ['_core/docs/semantic-audit.md', 'semantic', semTok]]) {
      if (!exists(f)) { fail(`${f}: audit document is missing.`); continue; }
      const txt = read(f);
      const vm = txt.match(/for Atlas Design (\d+\.\d+(?:\.\d+)?)/);
      if (!vm) fail(`${f}: header must say "for Atlas Design ${version}".`);
      else if (vm[1] !== version) fail(`${f}: audit header is for Atlas Design ${vm[1]}, but this build is ${version}; update the header and counts.`);
      if (!/Verification status:/i.test(txt)) fail(`${f}: a "Verification status:" line is required beside the audit version.`);
      const want = countsOf(list);
      const cm = txt.match(/\*\*Counts:\*\*\s*(\d+)\s+audited\s*=\s*\*\*(\d+)\s+stable\*\*\s*\+\s*\*\*(\d+)\s+experimental\*\*\s*\+\s*\*\*(\d+)\s+deprecated\*\*/);
      if (!cm) fail(`${f}: **Counts:** line not found (expected "**Counts:** ${want.total} audited = **${want.stable} stable** + **${want.experimental} experimental** + **${want.deprecated} deprecated**").`);
      else if (+cm[1] !== want.total || +cm[2] !== want.stable || +cm[3] !== want.experimental || +cm[4] !== want.deprecated) fail(`${f}: audit counts are ${cm[1]} audited = ${cm[2]} stable + ${cm[3]} experimental + ${cm[4]} deprecated, but the tokens are ${want.total} audited = ${want.stable} stable + ${want.experimental} experimental + ${want.deprecated} deprecated.`);
    }
    warnings.push(`audit version check: primitive-audit.md and semantic-audit.md headers, counts and verification status match ${version}`);
  }
  warnings.push(`primitive enforcement: ${hits.length} direct primitive references outside Tokens and component tokens; allowlist ${Object.keys(PRIMITIVE_ALLOWLIST).length}; 1.60.0 audit counted 2,419 before the refactor`);
  // consumer graph: CSS outside Tokens, atlas.js, index.html, custom CSS, examples and data, component tokens,
  // token values, expressions, mode-specific values, composite shadows, contrast-high overrides and brand overrides.
  const refs = new Set();
  const collectVars = (text) => { for (const m of text.matchAll(/var\(\s*(--atlas-[\w-]+)/g)) refs.add(m[1]); };
  collectVars(outsideTokens);
  collectVars(read('index.html'));
  collectVars(customCss);
  collectVars(js);
  const dataWalk = (node, path) => {
    if (typeof node === 'string') { collectVars(node); for (const m of node.matchAll(/--atlas-[\w-]+/g)) if (byVar.has(m[0])) refs.add(m[0]); }
    else if (Array.isArray(node)) node.forEach((x) => dataWalk(x, path));
    else if (node && typeof node === 'object') for (const k of Object.keys(node)) { if (path === '' && k === 'tokens') continue; dataWalk(node[k], path + '.' + k); }
  };
  dataWalk(D, '');
  const markRefs = (value) => { for (const r of refsOf(value)) { const u = byPath.get(r); if (u) refs.add(u.cssVar); } };
  for (const ct of componentTokens) markRefs(ct.value);
  for (const t of tokens) {
    markRefs(t.value);
    if (t.expression) markRefs(t.expression.formula);
    for (const mv of Object.values(t.modes || {})) markRefs(mv);
    for (const mv of Object.values(t.typedModes || {})) markRefs(mv);
    if (t.typed !== undefined) markRefs(t.typed);
  }
  for (const h of highOverrides.values()) { markRefs(h.light); markRefs(h.dark); }
  for (const name of brandNames) for (const raw of brandOverrides[name].values()) markRefs(raw);
  for (const id of breakpointConsumers) { const t = byPath.get(id); if (t) refs.add(t.cssVar); }
  const internal = new Set(tokens.filter((t) => !t.status && refs.has(t.cssVar)).map((t) => t.cssVar));
  consumerReport.internal = internal.size;
  const exampleText = JSON.stringify(D.specs) + JSON.stringify((D.guides && D.guides.pages) || {}) + JSON.stringify((D.guides && D.guides.motionGallery) || {});
  for (const [id, why] of Object.entries(PUBLIC_API)) {
    const t = byPath.get(id);
    if (!t) { fail(`public API: ${id} (${why}) is not a token.`); continue; }
    if (!exampleText.includes(t.cssVar) && !exampleText.includes(`data-token="${id}"`)) fail(`public API: ${id} (${why}) is declared public API but no component example or contract exercises ${t.cssVar}; add an example or retire the claim.`);
  }
  const unclassified = [];
  for (const t of tokens) {
    if (t.status === 'deprecated') { consumerReport.deprecated.push(t.cssVar); continue; }
    if (t.status === 'experimental') { consumerReport.experimental.push(t.cssVar); continue; }
    if (internal.has(t.cssVar)) continue;
    if (/^color\.(brand|accent|success|warning|info|danger)\.\d+$|^dimension\.container\.sm$|^density\.space\.px56$/.test(t.id)) { consumerReport.publicApi.push(t.cssVar); continue; } // ramp steps are public palette
    if (PUBLIC_API[t.id]) { consumerReport.publicApi.push(t.cssVar); continue; }
    if (t.cue) { consumerReport.external.push(t.cssVar); continue; }
    unclassified.push(t);
  }
  consumerReport.orphaned = unclassified.map((t) => t.cssVar);
  if (unclassified.length) fail(`orphaned tokens: ${unclassified.length} non-deprecated token(s) have no internal consumer, no external platform consumer and are not public API: ${unclassified.map((t) => t.id).join(', ')}. Wire each into CSS or an example, classify it as public API, or retire it.`);
  if (consumerReport.external.length) warnings.push(`external platform consumers: ${consumerReport.external.length} token(s) declared in _core/feedback.json for native surfaces and tools, not consumed by web CSS (${consumerReport.external.join(', ')})`);
  warnings.push(`token consumer report: ${consumerReport.internal} internal consumers, ${consumerReport.external.length} external platform consumers, ${consumerReport.publicApi.length} public API, ${consumerReport.experimental.length} experimental, ${consumerReport.deprecated.length} deprecated, ${consumerReport.orphaned.length} orphaned (total ${tokens.length}); the graph covers CSS, atlas.js, examples, component tokens, expressions, modes, composite shadows, contrast-high and brand overrides`);

  // Data visualisation and syntax consumer evidence: every stable colour.dataviz.* and colour.code.* role must be
  // consumed by a CSS rule outside Tokens, that rule's class must be shown in a component or foundation example,
  // and a high-contrast override must exist for it, so light, dark and high-contrast all have an instance.
  {
    const exClasses = new Set();
    const collectClasses = (html) => { for (const m of String(html).matchAll(/class="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) if (c) exClasses.add(c); };
    for (const sp of D.specs || []) for (const ex of sp.examples || []) collectClasses(ex.html);
    for (const pg of PAGE_EX) for (const ex of pg.examples || []) collectClasses(ex.html);
    const rules = [...outsideTokens.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1], body: m[2] }));
    const missing = [];
    let dv = 0, syn = 0;
    for (const t of tokens) {
      if (t.layer !== 'semantic' || t.status || !/^color\.(dataviz|code)\./.test(t.id)) continue;
      if (t.id.startsWith('color.dataviz.')) dv += 1; else syn += 1;
      const consumer = rules.filter((r) => r.body.includes(`var(${t.cssVar})`));
      const cls = consumer.flatMap((r) => (r.sel.match(/\.atlas-[\w-]+/g) || []).map((x) => x.slice(1)));
      const shown = cls.some((c) => exClasses.has(c));
      const high = highOverrides.has(t.id);
      if (!consumer.length || !shown || !high) missing.push(`${t.id}${consumer.length ? '' : ' (no CSS rule)'}${shown ? '' : ' (no example)'}${high ? '' : ' (no high-contrast override)'}`);
    }
    if (missing.length) fail(`dataviz and syntax consumer evidence: ${missing.length} stable token(s) lack implementation evidence: ${missing.join('; ')}.`);
    warnings.push(`dataviz and syntax consumer evidence: ${dv} dataviz roles and ${syn} syntax roles each consumed by a CSS rule, shown in a docs example and overridden in high contrast`);
  }

  // Shadow architecture: one authoritative representation. Elevation layers reference precomposed shadow.color.*
  // primitives (colour and alpha in one typed value); there is no separate shadow.alpha scale.
  {
    const alphaScale = tokens.filter((t) => t.layer === 'primitive' && /^shadow\.alpha(\.|$)/.test(t.id));
    if (alphaScale.length) fail(`shadow architecture: ${alphaScale.length} shadow.alpha primitive(s) still exist (${alphaScale.map((t) => t.id).join(', ')}); alpha lives in each precomposed shadow.color.* value.`);
    const stale = tokens.filter((t) => /shadow\.alpha/.test(t.description || ''));
    if (stale.length) fail(`shadow architecture: ${stale.length} token description(s) still mention shadow.alpha (${stale.map((t) => t.id).join(', ')}).`);
    let cols = 0;
    for (const t of tokens.filter((x) => x.layer === 'primitive' && /^shadow\.color\./.test(x.id))) {
      cols += 1;
      const typed = t.typed;
      if (!typed || typeof typed !== 'object' || !('alpha' in typed)) fail(`shadow architecture: ${t.id} is a precomposed shadow colour and must carry its alpha in the typed colour value.`);
    }
    let layers = 0;
    for (const t of tokens.filter((x) => x.type === 'shadow' && x.layer === 'semantic')) {
      const v = rawIn(t, null);
      const arr = Array.isArray(v) ? v : [v];
      for (const one of arr) {
        layers += 1;
        if (!one || typeof one.color !== 'string' || !/^\{shadow\.color\./.test(one.color)) fail(`shadow architecture: ${t.id} layer colour must reference a shadow.color.* primitive (got ${JSON.stringify(one && one.color)}).`);
        if (one && ('alpha' in one || 'opacity' in one)) fail(`shadow architecture: ${t.id} carries a separate alpha or opacity field; the precomposed colour primitive is the single representation.`);
      }
    }
    warnings.push(`shadow architecture: ${cols} precomposed shadow.color.* primitives, ${layers} elevation layers using only them, 0 shadow.alpha primitives`);
  }

  // Control heights: one canonical semantic namespace (size.control-sm/md/lg over dimension.control.* primitives, density in modes).
  {
    const dup = tokens.filter((t) => /control-height/.test(t.id));
    if (dup.length) fail(`control heights: ${dup.length} duplicate control-height token(s) exist (${dup.map((t) => t.id).join(', ')}); use size.control-sm/md/lg with density modes.`);
    for (const s of ['sm', 'md', 'lg']) {
      const sem = byPath.get(`size.control-${s}`);
      if (!sem) { fail(`control heights: semantic role size.control-${s} is missing.`); continue; }
      const target = refsOf(rawIn(sem, null))[0];
      if (!target || !/^dimension\.control\./.test(target)) fail(`control heights: size.control-${s} must reference a dimension.control.* primitive (got ${target || 'none'}).`);
      if (!sem.modes.compact || !sem.modes.spacious) fail(`control heights: size.control-${s} must carry compact and spacious density modes.`);
    }
    warnings.push('control heights: canonical semantic roles size.control-sm/md/lg over dimension.control.* primitives with compact and spacious modes; 0 duplicate control-height aliases');
  }
}

// ---------------------------------------------------------------- 8. contrast (WCAG 2.2: text 4.5:1, borders, icons and focus 3:1)
function rgbOf(s) {
  s = String(s).trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (m) { let h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&'); const a = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(a); }
  m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+%?))?\s*\)$/i);
  if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4])];
  return null;
}
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const CONTRAST = ((D.guides && D.guides.contrast) || []).map((x) => [x.fg, x.bg, x.min]); // pairs live in atlas.data.js guides.contrast
const contrastRows = [];
const CONTRAST_MODES = ['light', 'dark', 'high', 'high-dark'];
function contrastValue(id, mode, over) {
  const dark = mode === 'dark' || mode === 'high-dark';
  const high = mode === 'high' || mode === 'high-dark';
  const go = (tok, seen = []) => {
    if (!tok) return '';
    let raw;
    if (high && highOverrides.has(tok.id)) {
      const h = highOverrides.get(tok.id);
      raw = dark ? h.dark : h.light;
    } else {
      raw = over && over.has(tok.cssVar) ? over.get(tok.cssVar) : rawIn(tok, dark ? 'dark' : null);
    }
    return String(raw).replace(REF, (_, r) => { const u = byPath.get(r); return u && !seen.includes(r) ? go(u, [...seen, r]) : ''; });
  };
  return go(byPath.get(id));
}
function contrastPass(brand) {
  const over = brand ? brandOverrides[brand] : null;
  for (const [fg, bg, min] of CONTRAST) {
    if (!byPath.has(fg) || !byPath.has(bg)) { warn(`Contrast pair ${fg} on ${bg}: token missing, pair skipped.`); continue; }
    for (const mode of CONTRAST_MODES) {
      const f = rgbOf(contrastValue(fg, mode, over)), b = rgbOf(contrastValue(bg, mode, over));
      if (!f || !b || f[3] < 1 || b[3] < 1) continue;
      const need = mode === 'high' || mode === 'high-dark' ? (min >= 4.5 ? 7 : min) : min;
      const r = ratio(f, b);
      if (!brand) contrastRows.push({ fg, bg, mode, ratio: r, min: need });
      if (r + 1e-9 < need) fail(`Contrast${brand ? ` (brand ${brand})` : ''}${mode.startsWith('high') ? ` ${mode}` : ''}: ${fg} on ${bg} in ${mode} is ${r.toFixed(2)}:1, needs ${need}:1.`);
    }
  }
}
contrastPass(null);
for (const b of brandNames) if (brandOverrides[b].size) contrastPass(b);

// ---------------------------------------------------------------- 8b. contrast coverage matrix
// The documented pairs above are the baseline. This matrix generates pairs across the surfaces,
// states, status tones, inverse and navigation surfaces, focus rings and the 6 chart series, and
// checks them in light, dark, high and high-dark for the default brand and one sample brand override.
const MATRIX_PAIRS = [];
const addMatrix = (cat, fg, bg, min) => MATRIX_PAIRS.push({ cat, fg, bg, min });
{
  const surfaces = ['color.bg.canvas','color.bg.surface','color.bg.surface-raised','color.bg.surface-sunken','color.bg.hover','color.bg.active','color.bg.selected','color.bg.brand-subtle','color.bg.brand-muted','color.bg.accent-subtle','color.bg.highlight','color.bg.input-readonly'];
  for (const fg of ['color.text.primary','color.text.secondary','color.text.tertiary','color.text.link','color.text.link-hover','color.text.brand','color.text.accent','color.text.required','color.text.on-highlight']) for (const bg of surfaces) addMatrix('core', fg, bg, 4.5);
  for (const bg of surfaces) addMatrix('core', 'color.text.placeholder', bg, 4.5);
  for (const bg of surfaces) addMatrix('core', 'color.text.visited', bg, 4.5);
  addMatrix('core', 'color.text.primary', 'color.bg.selection', 4.5);
  for (const bg of surfaces) addMatrix('icons', 'color.caret', bg, 3);
  for (const fg of ['color.text.inverse','color.text.inverse-secondary','color.text.link-inverse']) for (const bg of ['color.bg.inverse','color.bg.inverse-subtle']) addMatrix('core', fg, bg, 4.5);
  for (const fg of ['color.border.strong','color.border.input','color.border.input-hover','color.border.danger','color.border.selected','color.border.brand']) for (const bg of ['color.bg.canvas','color.bg.surface']) addMatrix('core', fg, bg, 3);

  for (const fg of ['color.icon.primary','color.icon.secondary']) for (const bg of ['color.bg.canvas','color.bg.surface','color.bg.surface-raised']) addMatrix('icons', fg, bg, 3);
  for (const tok of ['comment','punctuation','keyword','string','number','function','type','variable','constant']) addMatrix('syntax', `color.code.${tok}`, 'color.bg.surface-sunken', 4.5);
  for (const bg of ['color.code.inline-bg','color.code.line-highlight']) {
    addMatrix('syntax', 'color.text.primary', bg, 4.5);
    for (const tok of ['comment','punctuation','keyword','string','number','function','type','variable','constant']) addMatrix('syntax', `color.code.${tok}`, bg, 4.5);
  }

  for (const tone of ['info','success','warning','danger']) {
    for (const bg of [`color.status.${tone}.bg`,'color.bg.canvas','color.bg.surface','color.bg.surface-raised']) addMatrix('status', `color.status.${tone}.text`, bg, 4.5);
    addMatrix('status', `color.status.${tone}.solid-text`, `color.status.${tone}.solid-bg`, 4.5);
    for (const bg of [`color.status.${tone}.bg`,'color.bg.canvas','color.bg.surface','color.bg.surface-raised']) addMatrix('status', `color.status.${tone}.icon`, bg, 3);
  }

  for (const tone of ['primary','secondary','danger']) {
    addMatrix('interactive', `color.action.${tone}.text`, `color.action.${tone}.bg`, 4.5);
    addMatrix('interactive', `color.action.${tone}.text`, `color.action.${tone}.bg-hover`, 4.5);
    addMatrix('interactive', `color.action.${tone}.text`, `color.action.${tone}.bg-active`, 4.5);
  }
  for (const bg of ['color.bg.canvas','color.bg.surface']) addMatrix('interactive', 'color.action.secondary.border', bg, 3);
  addMatrix('interactive', 'color.action.secondary.border', 'color.action.secondary.bg', 3);
  for (const fg of ['color.action.ghost.text','color.action.danger-ghost.text']) for (const bg of ['color.bg.canvas','color.bg.surface']) addMatrix('interactive', fg, bg, 4.5);
  addMatrix('interactive', 'color.action.ghost.text', 'color.action.ghost.bg-hover', 4.5);
  addMatrix('interactive', 'color.action.ghost.text', 'color.action.ghost.bg-active', 4.5);
  addMatrix('interactive', 'color.action.danger-ghost.text', 'color.action.danger-ghost.bg-hover', 4.5);
  for (const bg of ['color.action.inverse.bg','color.action.inverse.bg-hover','color.action.inverse.bg-active']) addMatrix('interactive', 'color.action.inverse.text', bg, 4.5);
  for (const bg of ['color.bg.inverse','color.action.inverse-ghost.bg-hover','color.action.inverse-ghost.bg-active']) addMatrix('interactive', 'color.action.inverse-ghost.text', bg, 4.5);
  addMatrix('interactive', 'color.accent.on', 'color.accent.bg', 4.5);
  for (const fg of ['color.text.primary','color.text.secondary','color.icon.primary']) for (const bg of ['color.bg.hover','color.bg.active','color.bg.selected']) addMatrix('interactive', fg, bg, fg === 'color.icon.primary' ? 3 : 4.5);
  addMatrix('interactive', 'color.text.brand', 'color.bg.selected', 4.5);
  addMatrix('interactive', 'color.text.link', 'color.bg.selected', 4.5);
  addMatrix('interactive', 'color.border.selected', 'color.bg.selected', 3);
  // Filled controls must be distinguishable from the page behind them (WCAG 1.4.11, 3:1).
  for (const bg of ['color.bg.canvas','color.bg.surface']) { addMatrix('interactive', 'color.action.primary.bg', bg, 3); addMatrix('interactive', 'color.action.danger.bg', bg, 3); }

  for (const bg of ['color.bg.canvas','color.bg.surface','color.bg.disabled']) addMatrix('disabled', 'color.text.disabled', bg, 3);
  addMatrix('disabled', 'color.action.inverse-disabled.text', 'color.action.inverse-disabled.bg', 3);
  addMatrix('disabled', 'color.action.inverse-disabled.text', 'color.bg.inverse', 3);
  for (const fg of ['color.text.primary','color.text.secondary']) addMatrix('disabled', fg, 'color.bg.input-readonly', 4.5);

  for (const fg of ['color.text.on-nav','color.text.on-nav-muted']) for (const bg of ['color.bg.nav','color.bg.nav-hover','color.bg.nav-selected']) addMatrix('inverse', fg, bg, 4.5);
  addMatrix('inverse', 'color.border.inverse', 'color.bg.inverse', 3);
  addMatrix('inverse', 'color.border.inverse-muted', 'color.bg.inverse', 3);

  for (const bg of ['color.bg.canvas','color.bg.surface','color.bg.surface-raised','color.bg.surface-sunken','color.bg.hover','color.bg.active','color.bg.selected','color.bg.brand-subtle']) addMatrix('focus', 'color.border.focus', bg, 3);
  for (const bg of ['color.bg.inverse','color.bg.inverse-subtle']) addMatrix('focus', 'color.border.focus-on-inverse', bg, 3);
  for (const bg of ['color.bg.nav','color.bg.nav-hover','color.bg.nav-selected']) addMatrix('focus', 'color.border.focus-on-nav', bg, 3);

  for (let i = 1; i <= 6; i += 1) for (const bg of ['color.bg.canvas','color.bg.surface']) addMatrix('dataviz', `color.dataviz.${i}`, bg, 3);
}
// The sample brand override is the template in _core/brands.json (brand and accent ramps replaced with hex values).
const sampleBrand = new Map();
{
  const walk = (node, trail) => {
    for (const [key, v] of Object.entries(node || {})) {
      const k = K(key);
      if (k.startsWith('$')) continue;
      const p = [...trail, k];
      if (v && typeof v === 'object' && '~$value' in v) {
        const t = byPath.get(p.join('.'));
        if (t && t.layer === 'primitive' && /^color\.(brand|accent)\./.test(t.id)) sampleBrand.set(t.cssVar, v['~$value']);
      } else if (v && typeof v === 'object') walk(v, p);
    }
  };
  walk(BRANDS['~_template'].color, ['color']);
}
const matrixStats = { checks: 0, byMode: {}, byCat: {}, failures: 0, minCvd: null };
const matrixLowest = (mode, kind, r, entry) => {
  const key = `${mode}|${kind}`;
  if (!matrixStats.byMode[key] || r < matrixStats.byMode[key].r) matrixStats.byMode[key] = { r, ...entry };
};
for (const brand of [null, sampleBrand]) {
  const brandName = brand ? 'sample brand (_template)' : 'default';
  for (const { cat, fg, bg, min } of MATRIX_PAIRS) {
    if (!byPath.has(fg) || !byPath.has(bg)) { fail(`Contrast matrix: ${cat} pair ${fg} on ${bg}: token missing.`); matrixStats.failures += 1; continue; }
    for (const mode of CONTRAST_MODES) {
      const f = rgbOf(contrastValue(fg, mode, brand)), b = rgbOf(contrastValue(bg, mode, brand));
      if (!f || !b || f[3] < 1 || b[3] < 1) continue;
      const need = mode.startsWith('high') ? (min >= 4.5 ? 7 : min) : min;
      const r = ratio(f, b);
      matrixStats.checks += 1;
      matrixStats.byCat[cat] = (matrixStats.byCat[cat] || 0) + 1;
      const entry = { cat, fg, bg, brand: brandName, need };
      matrixLowest(mode, min >= 4.5 ? 'text' : 'ui', r, entry);
      if (r + 1e-9 < need) {
        matrixStats.failures += 1;
        fail(`Contrast matrix${brand ? ` (${brandName})` : ''}: ${cat} ${fg} on ${bg} in ${mode} is ${r.toFixed(2)}:1, needs ${need}:1.`);
      }
    }
  }
}
// Data-visualisation separation: 6 series stay distinct in OKLab under normal, protan and deutan simulation (Machado 2009, severity 1).
{
  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const mul3 = (M, v) => M.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  const M1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
  const M2 = [[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]];
  const PROTAN = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]];
  const DEUTAN = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]];
  const sims = { normal: (v) => v, protan: (v) => mul3(PROTAN, v), deutan: (v) => mul3(DEUTAN, v) };
  const oklab = (lin) => mul3(M2, mul3(M1, lin).map((x) => Math.sign(x) * Math.cbrt(Math.abs(x))));
  const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  for (const theme of ['light', 'dark']) {
    const series = [];
    for (let i = 1; i <= 6; i += 1) {
      const c = rgbOf(contrastValue(`color.dataviz.${i}`, theme, null));
      if (!c) { fail(`Data-visualisation separation: color.dataviz.${i} in ${theme} did not resolve to a colour.`); continue; }
      series.push(c.slice(0, 3).map((x) => toLin(x / 255)));
    }
    for (const [sim, fn] of Object.entries(sims)) {
      const labs = series.map((lin) => oklab(fn(lin)));
      for (let i = 0; i < labs.length; i += 1) for (let j = i + 1; j < labs.length; j += 1) {
        const d = dist(labs[i], labs[j]);
        if (!matrixStats.minCvd || d < matrixStats.minCvd.d) matrixStats.minCvd = { d, theme, sim, pair: `${i + 1}-${j + 1}` };
        if (d + 1e-9 < 0.08) fail(`Data-visualisation separation: series ${i + 1} and ${j + 1} in ${theme} under ${sim} are ${d.toFixed(3)} OKLab apart, need 0.08.`);
      }
    }
  }
}
if (!matrixStats.failures) {
  const fmtLow = (mode, kind) => { const v = matrixStats.byMode[`${mode}|${kind}`]; return `${v.r.toFixed(2)}:1 (${v.fg} on ${v.bg})`; };
  const cats = Object.keys(matrixStats.byCat).join(', ');
  warnings.push(`contrast coverage matrix: ${MATRIX_PAIRS.length} pairs across ${Object.keys(matrixStats.byCat).length} categories (${cats}), 4 modes, default and sample brand: ${matrixStats.checks} checks pass. Lowest ratios per mode: light text ${fmtLow('light', 'text')}, UI ${fmtLow('light', 'ui')}; dark text ${fmtLow('dark', 'text')}, UI ${fmtLow('dark', 'ui')}; high text ${fmtLow('high', 'text')}, UI ${fmtLow('high', 'ui')}; high-dark text ${fmtLow('high-dark', 'text')}, UI ${fmtLow('high-dark', 'ui')}. Dataviz separation OKLab min ${matrixStats.minCvd.d.toFixed(3)} (${matrixStats.minCvd.theme}, ${matrixStats.minCvd.sim}, series ${matrixStats.minCvd.pair}), target 0.080`);
}

// ---------------------------------------------------------------- 9. documents (see buildDocs at the end of this file)
for (const [p, text] of Object.entries(buildDocs())) write(p, text);

// ---------------------------------------------------------------- 10. write and report
write('_core/atlas.css', css);
write('_core/atlas.js', js);
write('_core/atlas.data.js', dataPreamble + DATA_HEAD + JSON.stringify(D, null, 1) + ';\n');

if (!errors.length) for (const [full, text, p] of pending) { fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, text); written.push(p); }

// ---------------------------------------------------------------- 10b. version-pinned assets (R3)
// /v<version>/_core/ publishes this release's own _core tree so a page can pin a version in its links.
// The folder is written once and a later build never changes it; older v*/ folders stay as they are.
if (!errors.length) {
  const pinRoot = `v${version}`;
  const pinFiles = [];
  (function walkPin(dir) {
    for (const ent of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name.startsWith('.')) continue;
      const p = `${dir}/${ent.name}`;
      if (ent.isDirectory()) walkPin(p); else pinFiles.push(p);
    }
  })('_core');
  let added = 0, stalePins = 0;
  for (const p of pinFiles) {
    const src = fs.readFileSync(path.join(ROOT, p));
    const to = path.join(ROOT, pinRoot, p);
    const old = fs.existsSync(to) ? fs.readFileSync(to) : null;
    if (old && old.equals(src)) continue;
    if (CHECK) { stalePins += 1; if (stalePins === 1) fail(`${pinRoot}/${p} is out of date. Run: node _core/build/build.mjs`); continue; }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, src);
    added += 1;
  }
  if (!CHECK && added) written.push(`${pinRoot}/ (${added} files)`);
  warnings.push(`version pins: ${pinRoot}/_core holds ${pinFiles.length} files${CHECK ? '' : `, ${added} written`}${stalePins ? `, ${stalePins} stale` : ''}`);
}

// README summary line: hand-written, so check its counts against the build.
{
  const rd = read('README.md');
  const m = rd.match(/(\d+) components and (\d+) foundations \((\d+) specifications, (\d+) routes\), (\d+) primitive, (\d+) semantic and (\d+) component tokens, (\d+) generated contracts, (\d+) documented contrast checks/);
  const pageIds = [...((G.pages && G.pages.guides) || []), ...((G.pages && G.pages.foundations) || [])].map((pg) => pg.id).filter((id) => id !== 'overview' && !specNames.has(id));
  const routes = specs.length + pageIds.length + 2 + ((MG.examples || []).length ? 1 : 0);
  const c0 = D.registry.counts;
  const want = [specs.filter((sp) => sp.type === 'component').length, ((G.pages && G.pages.foundations) || []).length, specs.length, routes, c0.primitiveTokens, c0.semanticTokens, c0.componentTokens, c0.contracts, contrastRows.length];
  if (!m) fail('README.md: the summary counts line is missing.');
  else m.slice(1).map(Number).forEach((v, i) => { if (v !== want[i]) fail(`README.md summary count ${i + 1} is ${v}, expected ${want[i]}.`); });
  warnings.push('README summary counts checked: ' + want.join(', '));
}
for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`error    ${e}`);
const c = D.registry.counts;
console.log(`Atlas Design ${version}: ${c.primitiveTokens} primitive (${c.experimentalPrimitiveTokens} experimental, ${c.deprecatedPrimitiveTokens} deprecated), ${c.semanticTokens} semantic (${c.experimentalSemanticTokens} experimental, ${c.deprecatedSemanticTokens} deprecated) and ${c.componentTokens} component tokens, ${c.contracts} contracts, ${c.total} specifications, ${contrastRows.length} contrast checks.`);
if (c.experimentalPrimitiveTokens || c.deprecatedPrimitiveTokens) console.log(`primitive token status: ${c.experimentalPrimitiveTokens} experimental, ${c.deprecatedPrimitiveTokens} deprecated (marked in $extensions.atlas.status and labelled in the token docs)`);
if (c.experimentalSemanticTokens || c.deprecatedSemanticTokens) console.log(`semantic token status: ${c.experimentalSemanticTokens} experimental, ${c.deprecatedSemanticTokens} deprecated`);
if (!errors.length) console.log(written.length ? `Updated: ${written.join(', ')}` : CHECK ? 'Checked: everything is up to date.' : 'Everything was already up to date.');
if (errors.length) { console.log(`${errors.length} error(s).${pending.length ? ' Nothing was written; fix them and run again.' : ''}`); process.exit(1); }

// ==========================================================================
// Documents: rendered in memory for llms-full.txt (every document in one file); the build writes no Markdown files.
// Every sentence here comes from the token files or from atlas.data.js, so the documents cannot drift.
// ==========================================================================
function checkMachineContract(out) {

  // Machine-readable contract: the site's own JSON-LD parses and names the system, every example that
  // shows money or a date carries its machine twin, and the root files agree with the data the site
  // renders.
  {
    const html = read('index.html');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    const found = {};
    for (const m of blocks) {
      let obj;
      try { obj = JSON.parse(m[1]); } catch (e) { fail(`index.html JSON-LD does not parse: ${e.message}`); continue; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { fail('index.html JSON-LD is not a single object.'); continue; }
      if (obj['@type']) found[obj['@type']] = obj;
    }
    const need = (type, pairs) => {
      const o = found[type];
      if (!o) { fail(`index.html JSON-LD has no ${type}.`); return; }
      for (const [k, v] of pairs) {
        const val = k.split('.').reduce((x, key) => (x ? x[key] : undefined), o);
        if (val === undefined) fail(`index.html JSON-LD ${type}: ${k} is missing.`);
        else if (v !== true && val !== v) fail(`index.html JSON-LD ${type}: ${k} is ${JSON.stringify(val)}, expected ${JSON.stringify(v)}.`);
      }
    };
    need('SoftwareApplication', [['name', 'Atlas Design'], ['applicationCategory', 'DesignApplication'], ['description', true], ['version', version], ['offers.price', '0'], ['license', true]]);
    need('WebSite', [['name', 'Atlas Design'], ['url', SITE_URL + '/']]);
    need('Organization', [['name', 'Atlas Design'], ['url', SITE_URL + '/']]);
    const mv = html.match(/<meta name="atlas-version" content="([^"]+)">/);
    if (!mv || mv[1] !== version) fail(`index.html: <meta name="atlas-version"> is ${mv ? mv[1] : 'missing'}, expected ${version}.`);
    if (!/getElementById\('ds-route-ld'\)/.test(html)) fail('index.html: the dynamic BreadcrumbList script (ds-route-ld) is missing.');
    if (!/<footer\b/.test(html)) fail('index.html: the footer landmark is missing.');
    if (!/data-font="abeezee"/.test(html)) fail('index.html: the default docs chrome font (data-font="abeezee") is missing.');
    if (!/id="ds-mcp"/.test(html)) fail('index.html: the Build with AI agents (MCP) section is missing.');
    if (/id="ds-version"/.test(html)) fail('index.html: the header version chip (ds-version) must stay removed; the version lives in the footer.');
    if (!/id="ds-foot-version"/.test(html)) fail('index.html: the footer version (ds-foot-version) is missing.');
    for (const s of ['Claude Desktop', 'Claude Code', 'Cursor', '.cursor/mcp.json', 'claude_desktop_config.json', 'claude mcp add atlas-design', 'claude mcp add --transport http atlas-design https://atlas-designs.tabish-kumri.workers.dev/mcp', 'Get me the Atlas button component with its classes and examples', 'Paste it into your app', 'stdio']) if (!html.includes(s)) fail(`index.html: the Build with AI agents (MCP) section is missing "${s}".`);
    const htmlTag = (html.match(/<html[^>]*>/) || [''])[0];
    if (!/data-density="spacious"/.test(htmlTag)) fail('index.html: the site default density (data-density="spacious" on <html>) is missing.');
    if (/data-density="comfortable"|data-density="compact"/.test(htmlTag)) fail('index.html: the site default density on <html> must be spacious.');
    for (const id of ['overview', 'foundations', 'components', 'accessibility']) if (!html.includes(`class="ds-nav-link" href="#${id}"`)) fail(`index.html: the header link #${id} is missing.`);
    if (html.includes('class="ds-nav-link" href="#motion-gallery"')) fail('index.html: #motion-gallery is a section of the Foundations page now; it has no header link.');
    if (!/name="description"/.test(html)) fail('index.html: the meta description is missing.');
    let timesChecked = 0;
    const checkMachine = (where, text) => {
      for (const m of String(text).matchAll(/<time\b[^>]*>/g)) {
        timesChecked += 1;
        const d = (m[0].match(/datetime="([^"]*)"/) || [])[1];
        if (!d || !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/.test(d) || Number.isNaN(Date.parse(d))) fail(`${where}: <time> needs an ISO datetime (got ${d === undefined ? 'none' : d}).`);
      }
      for (const m of String(text).matchAll(/<span[^>]*class="atlas-badge"[^>]*>\s*<\/span>/g)) fail(`${where}: an empty badge carries status by colour only.`);
    };
    for (const sp of specs) for (const ex of sp.examples || []) checkMachine(`spec ${sp.name} / ${ex.title}`, ex.html);
    for (const pg of PAGE_EX) for (const ex of pg.examples || []) checkMachine(`page ${pg.id} / ${ex.title}`, ex.html);
    for (const f of ['ai/llms.txt', 'ai/llms-full.txt', 'ai/robots.txt', 'ai/sitemap.xml', '_redirects', '_headers']) if (!Object.prototype.hasOwnProperty.call(out, f)) fail(`the build does not generate ${f}.`);
    for (const f of ['ai/llms.txt', 'ai/llms-full.txt']) {
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ufffd]/.test(out[f] || '') || /[\u202a-\u202e\u2066-\u2069]/.test(out[f] || '')) fail(`${f}: contains a control, bidi or replacement character; the llms files stay clean plain text.`);
      if (out[f].includes('\uFFFD')) fail(`${f}: contains a replacement character.`);
    }
    for (const old of ['llms.txt', 'llms-full.txt']) if (exists(old)) fail(`${old} still sits at the repo root; the AI docs live in ai/.`);
    if (out['ai/robots.txt'] && !out['ai/robots.txt'].includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) fail('ai/robots.txt: the Sitemap line is missing.');
    if (out['_redirects']) { for (const rule of ['/robots.txt /ai/robots.txt 200', '/sitemap.xml /ai/sitemap.xml 200', '/llms.txt /ai/llms.txt 200', '/llms-full.txt /ai/llms-full.txt 200']) if (!out['_redirects'].includes(rule)) fail(`_redirects: missing rule ${rule}.`); }
    if (out['_headers']) {
      for (const block of ['/_core/*\n  Access-Control-Allow-Origin: *', '/_external/*\n  Access-Control-Allow-Origin: *', '/ai/*\n  Access-Control-Allow-Origin: *']) if (!out['_headers'].includes(block)) fail(`_headers: missing the CORS block for ${block.split('\n')[0]}.`);
      if (!out['_headers'].includes(`/v${version}/_core/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=31536000, immutable`)) fail(`_headers: the version-pinned block for v${version} is missing or does not set CORS and immutable caching.`);
    }
    // Version pins: every published /v<version>/_core/ folder keeps its stylesheet, script and data.
    for (const e of fs.readdirSync(ROOT, { withFileTypes: true })) if (e.isDirectory() && /^v\d+(?:\.\d+)+$/.test(e.name)) for (const f of ['_core/atlas.css', '_core/atlas.js', '_core/atlas.data.js']) if (!exists(`${e.name}/${f}`)) fail(`${e.name}: the version-pinned copy is missing ${f}.`);
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot']) if (out['ai/robots.txt'] && !out['ai/robots.txt'].includes(`User-agent: ${bot}\nAllow: /`)) fail(`robots.txt: ${bot} is not allowed.`);
    if (out['ai/sitemap.xml']) {
      const locs = [...out['ai/sitemap.xml'].matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
      const expectedCount = 1 + G.pages.guides.length - 1 + G.pages.foundations.length + specs.length + 3;
      if (locs.length !== expectedCount) fail(`sitemap.xml lists ${locs.length} routes, expected ${expectedCount}.`);
      for (const s of specs) if (!locs.includes(`${SITE_URL}/#c/${s.name}`)) fail(`sitemap.xml is missing #c/${s.name}.`);
      for (const id of ['foundations', 'components', 'get-started']) if (!locs.includes(`${SITE_URL}/#${id}`)) fail(`sitemap.xml is missing #${id}.`);
      if (!out['ai/sitemap.xml'].startsWith('<?xml version="1.0" encoding="UTF-8"?>')) fail('ai/sitemap.xml: XML declaration missing.');
    }
    if (out['ai/llms.txt']) {
      if (!out['ai/llms.txt'].includes('ai/llms-full.txt')) fail('ai/llms.txt: no reference to ai/llms-full.txt.');
      if (/\.md\b/.test(out['ai/llms.txt'])) fail('ai/llms.txt references a Markdown file; the build emits no Markdown files.');
      if (!out['ai/llms.txt'].startsWith('# Atlas Design\n\n> ')) fail('ai/llms.txt: expected an H1 and a blockquote summary.');
      if (!out['ai/llms.txt'].includes('_core/mcp/server.mjs')) fail('ai/llms.txt: the MCP server is not listed.');
    }
    // Atlas MCP server: the manifest matches the server's tools, prompts and release version.
    {
      const mf = JSON.parse(read('_core/mcp/manifest.json'));
      if (mf.name !== MCP_SERVER_NAME) fail(`_core/mcp/manifest.json: name ${mf.name} does not match ${MCP_SERVER_NAME}.`);
      if (mf.version !== version) fail(`_core/mcp/manifest.json: version ${mf.version} does not match ${version}.`);
      if (JSON.stringify(mf.tools) !== JSON.stringify(MCP_TOOLS.map((t) => t.name))) fail('_core/mcp/manifest.json: tools do not match MCP_TOOLS in _core/mcp/core.mjs.');
      if (JSON.stringify(mf.prompts) !== JSON.stringify(MCP_PROMPTS.map((p) => p.name))) fail('_core/mcp/manifest.json: prompts do not match MCP_PROMPTS in _core/mcp/core.mjs.');
      if (mf.entry !== '_core/mcp/server.mjs' || mf.command !== 'node' || !Array.isArray(mf.args) || mf.args[0] !== '_core/mcp/server.mjs') fail('_core/mcp/manifest.json: command, args and entry must run node _core/mcp/server.mjs.');
      for (const f of ['_core/mcp/server.mjs', '_core/mcp/core.mjs', '_core/mcp/manifest.json', '_core/proofs/mcp-proof.mjs']) if (!exists(f)) fail(`${f} is missing.`);
      for (const t of MCP_TOOLS) if (!t.description || !t.inputSchema || t.inputSchema.type !== 'object') fail(`_core/mcp/core.mjs tool ${t.name}: description and an object inputSchema are required.`);
      if (out['ai/llms-full.txt'] && !out['ai/llms-full.txt'].includes('node _core/mcp/server.mjs')) fail('ai/llms-full.txt: the MCP server section is missing.');
      // 3.24: the hosted endpoint: the Worker entry, its config and the manifest http block must agree.
      const wranglerRaw = read('wrangler.jsonc');
      let wrangler = null;
      try { wrangler = JSON.parse(wranglerRaw); } catch (e) { fail(`wrangler.jsonc does not parse: ${e.message}`); }
      if (wrangler) {
        if (wrangler.name !== 'atlas-designs') fail('wrangler.jsonc: name must be atlas-designs (the live Worker).');
        if (wrangler.main !== '_core/mcp/worker.mjs') fail('wrangler.jsonc: main must be _core/mcp/worker.mjs.');
        if (!wrangler.assets || wrangler.assets.directory !== '.' || wrangler.assets.binding !== 'ASSETS') fail('wrangler.jsonc: assets must bind the root directory as ASSETS.');
        if (!Array.isArray(wrangler.assets.run_worker_first) || !wrangler.assets.run_worker_first.includes('/mcp')) fail('wrangler.jsonc: assets.run_worker_first must route /mcp to the worker.');
        if (!Array.isArray(wrangler.compatibility_flags) || !wrangler.compatibility_flags.includes('nodejs_compat')) fail('wrangler.jsonc: compatibility_flags must include nodejs_compat.');
      }
      for (const f of ['_core/mcp/worker.mjs', '_core/mcp/rpc.mjs', 'wrangler.jsonc']) if (!exists(f)) fail(`${f} is missing.`);
      if (!mf.http || mf.http.url !== SITE_URL + '/mcp' || mf.http.transport !== 'streamable-http' || mf.http.entry !== '_core/mcp/worker.mjs') fail('_core/mcp/manifest.json: the http block must publish the hosted endpoint at /mcp.');
      if (!out['ai/llms.txt'] || !out['ai/llms.txt'].includes(`${SITE_URL}/mcp`)) fail('ai/llms.txt: the hosted MCP endpoint is not listed.');
      if (!out['ai/llms-full.txt'] || !out['ai/llms-full.txt'].includes(`${SITE_URL}/mcp`)) fail('ai/llms-full.txt: the hosted MCP endpoint is not listed.');
      warnings.push(`MCP server checked: ${MCP_TOOLS.length} tools, ${MCP_PROMPTS.length} prompts, manifest matches ${MCP_SERVER_NAME} ${version}, hosted at ${SITE_URL}/mcp`);
    }
    warnings.push(`machine contract checked: ${timesChecked} time elements, ${blocks.length} JSON-LD blocks in index.html`);
  }

}

function buildDocs() {
  const c = D.registry.counts;
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const statusLabel = (t) => (t.status === 'experimental' ? 'Experimental' : t.status === 'deprecated' ? 'Deprecated' : '');
  const varOf = (id) => `--atlas-${id.replace(/\./g, '-')}`;
  const mer = (s) => String(s).replace(/"/g, '#quot;').replace(/</g, '#lt;').replace(/>/g, '#gt;');
  const nType = (k) => specs.filter((s) => s.type === k).length;
  const GROUPS = Object.fromEntries(D.groups);
  const COLOR_TITLE = { bg: 'Surfaces', text: 'Text', border: 'Borders', action: 'Actions', accent: 'Accent', status: 'Status', dataviz: 'Data visualisation', icon: 'Icons', code: 'Code and syntax', shadow: 'Shadow colours', brand: 'Brand roles' };

  // token values for display, per mode
  const show = (t, mode) => {
    if (t.set === 'densitySpace') { const base = byPath.get(refsOf(t.value)[0]); return `${base ? resolve(base, null) : ''} × density scale`; }
    return resolve(t, mode);
  };
  const mv = (t, mode) => ({ value: show(t, mode), alias: aliasOf(rawIn(t, mode)) });
  const MODECOL = { 'theme:light': null, 'theme:dark': 'dark', 'density:comfortable': null, 'density:compact': 'compact', 'density:spacious': 'spacious', 'motion:full': null, 'motion:reduced': 'reduced' };
  const derive = (v) => {
    const b = v.replace(/^--atlas-color-/, ''); let m;
    if ((m = b.match(/^(.+)-(hover|active)$/))) return `${m[2] === 'hover' ? 'Hover' : 'Pressed'} state of ${m[1]}.`;
    if ((m = b.match(/^status-(\w+)-border$/))) return `Border of a ${m[1]} alert, badge or field.`;
    if ((m = b.match(/^status-(\w+)-solid-text$/))) return `Text and icons on the solid ${m[1]} fill.`;
    if ((m = b.match(/^action-(\w+)-(text|border)$/))) return `${m[2] === 'text' ? 'Text' : 'Border'} of the ${m[1]} button.`;
    if ((m = b.match(/^dataviz-(\d+)$/))) return `Categorical chart series ${m[1]}, used in order.`;
    if ((m = b.match(/^dataviz-seq-(\d+)$/))) return `Sequential chart scale, step ${m[1]} (light to strong).`;
    if ((m = b.match(/^dataviz-div-(\d+)$/))) return `Diverging chart scale, step ${m[1]}.`;
    if ((m = b.match(/^code-(\w+)$/))) return `Syntax highlighting: ${m[1]} in code blocks.`;
    return '';
  };
  const desc = (t) => t.description || (t.type === 'color' && t.layer === 'semantic' ? derive(t.cssVar) : '');
  const pick = (re) => tokens.filter((t) => re.test(t.cssVar));
  const val = (x) => (x.value !== '' ? `\`${cell(x.value)}\`` : '');
  const ali = (x, t) => (t && t.expression ? `Atlas calc expression (\`${t.expression.formula}\`)` : x.alias ? `\`${varOf(x.alias)}\`` : '');
  const simpleTable = (rows, withAlias = true) => [
    `| Token | Value |${withAlias ? ' Refers to |' : ''} Use | Status |`, `|---|---|${withAlias ? '---|' : ''}---|---|`,
    ...rows.map((t) => { const x = mv(t, null); return `| \`${t.cssVar}\` | ${val(x)} |${withAlias ? ` ${ali(x, t)} |` : ''} ${cell(desc(t))} | ${statusLabel(t)} |`; }),
  ].join('\n');
  const modeTable = (rows, keys, labels) => [
    `| Token | ${labels.join(' | ')} | Use | Status |`, `|---|${keys.map(() => '---').join('|')}|---|---|`,
    ...rows.map((t) => `| \`${t.cssVar}\` | ${keys.map((k) => { const x = mv(t, MODECOL[k]); return `${val(x)}${t.expression ? ` (Atlas calc expression: ${t.expression.formula})` : x.alias ? ` (${x.alias})` : ''}`; }).join(' | ')} | ${cell(desc(t))} | ${statusLabel(t)} |`),
  ].join('\n');

  // ---------------------------------------------------------------- sections (body only; the caller adds the heading)
  const S = {};
  S.load = (L) => `\`\`\`html
<!doctype html>
<html lang="en" dir="ltr" data-theme="light" data-brand="default" data-density="comfortable">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page title</title>
  <link rel="stylesheet" href="_core/atlas.css">
  <link rel="stylesheet" href="_core/brands.css">
  <script src="_core/atlas.js"></script> <!-- in head, no defer: applies saved theme, density and brand before first paint -->
</head>
<body>
  <a class="atlas-skip-link" href="#main">Skip to main content</a>
  <main id="main" tabindex="-1"> ... exactly one h1 ... </main>
</body>
</html>
\`\`\`

Set the modes on \`<html>\`; any container can override theme or density for its own subtree (see Architecture). Keep \`data-theme\` and \`data-brand\` on the same element.

### JavaScript API

\`_core/atlas.js\` sets \`window.Atlas\`:

| Name | Use | What it does |
|---|---|---|
${G.api.map((x) => `| \`${x.name}\` | \`${cell(x.use)}\` | ${cell(x.text.replace('X.Y.Z', version))} |`).join('\n')}

Events are \`atlas:<name>\` on the component root or \`document\` (open, close, select, change, dismiss, sort, page, toggle, copy, save, saved, invalid, prefschange). CSS works without JavaScript for native elements; enhanced widgets need the script.

### Groups

Every specification belongs to one group, and has one type. The JavaScript for newer components lives in the \`Atlas.extended\` namespace whatever their group.

| Group | Id | Components | Foundation specs |
|---|---|---|---|
${D.groups.map(([g, l]) => { const n = (k) => specs.filter((x) => x.group === g && x.type === k).length; return `| ${l} | \`${g}\` | ${n('component')} | ${n('foundation')} |`; }).join('\n')}
| **All** | | **${c.component}** | **${nType('foundation')}** |

### The folder

| Path | What it is | An app needs it |
|---|---|---|
${G.folder.map((f) => `| ${f.path.split(', ').map((x) => `\`${x}\``).join(', ')} | ${cell(f.what)} | ${f.app ? 'Yes' : 'No'} |`).join('\n')}
`;


  S.rules = () => `${G.rules.map((r) => `- ${r}`).join('\n')}
- Browser floor: ${Object.entries(G.browsers.floors).map(([k, v]) => `${k} ${v}`).join(', ')}.

### CSS browser support policy

${G.browsers.policy}

| Tier | Rule | Examples |
|---|---|---|
${G.browsers.tiers.map((t) => `| ${t.tier} | ${cell(t.rule)} | ${cell(t.examples)} |`).join('\n')}

${G.browsers.notes.map((x) => `- ${x}`).join('\n')}

The CSS3 audit of the stylesheet and script is recorded in the CSS3 audit (\`_core/docs/css-audit.md\`): 12 findings (1 high, 4 medium, 5 low, 2 informational), 8 fixed in CSS or JS, 2 documented as accepted exceptions, 2 verified clean, with the cascade, token, layout, colour, typography, motion, forms, states, browser-support and performance counts behind them.`;

  S.overview = (L) => `### What Atlas is

A general, industry-agnostic design system: one stylesheet, one script and one data file. ${c.component} components and ${c.foundation} foundations (${c.total} specifications), ${c.primitiveTokens} primitive, ${c.semanticTokens} semantic and ${componentTokens.length} component tokens, ${Object.keys(contracts).length} generated component contracts, checked by the build and proven in Chromium, Firefox and WebKit.

- **General and neutral.** Industry-agnostic tokens, components and rules in English, left to right, with one neutral default brand.
- **Tokens, one value each.** ${c.primitiveTokens} primitive, ${c.semanticTokens} semantic and ${componentTokens.length} component tokens across light, dark, high contrast, density and motion.
- **Readable by AI agents.** \`ai/llms.txt\`, \`ai/llms-full.txt\` and a machine-readable contract for every component (\`_core/contracts/\`), validated by a zero-dependency validator.
- **Headless primitives.** \`Atlas.headless\` controllers for dialog, menu, tabs, listbox, combobox, toggle and tooltip plus a focus trap: state, ARIA and keyboard on plain semantic HTML with no styling, proven in Chromium, Firefox and WebKit.
- **Proven in three engines.** Chromium, Firefox and WebKit: every route smoke-tested, seven widths checked for overflow and touch targets.
- **Free and self-contained.** No framework, no build step, no dependency.

### Get started

1. **Load the assets.** Copy \`_core\`, then link the stylesheet, the brand overrides and the script in the head.
2. **Compose with Atlas.** Open a component page, then copy only Atlas classes and \`data-*\` variants.

See every component live in [index.html](${L.index}) (double-click it).

The docs browser has a header blended into the page canvas: no sticky bar, no separate surface colour, no border or shadow band. The brand mark is gone; the **Atlas Design** wordmark is set 2px larger in ABeeZee with no version chip beside it (the version lives in the footer), four visible links (Overview, Foundations, Components, Accessibility, with the current section marked) sit centred, and Search is a quiet icon at the end of that menu right after Accessibility: clicking it swaps it for the text field in place, it folds back to the icon after five seconds with nothing typed (never once you start typing), Escape and a click outside collapse it, and \`/\` opens it; arrow keys move through the results and Enter opens the first match. The whole page sits on one solid background colour from header to footer: no header tint, divider, gradient or glow behind the hero. Theme auto and density Spacious are the page defaults; the theme switcher sits by the footer, the density control lives in the Live components tray and the Font picker is gone, with the docs chrome staying in ABeeZee through \`data-font\` on \`<html>\`; the exported token default stays Inter for product code. The Live components tray mounts all 116 components, grouped into Forms, Display, Overlays, Navigation and Feedback: a group switch above the picks swaps the pick row, and each pick mounts the component's first live example. Form fields and pickers sit at 16rem, buttons and toggle buttons at half that, the switch track at half a button, wide surfaces such as tables, cards, navigation and alerts at up to 48rem, and compact items at their natural width, with a density control and a separator before the Light/Dark preview. The Build with AI agents section walks through connecting the MCP server in Claude Desktop, Claude Code, Cursor or any stdio client, an example prompt, and pasting the returned HTML, classes and tokens into an app. New Foundations and Components index pages list every foundation and every component by group.`;



  S.accessibility = (L) => {
    const fmt = (r) => `${r.toFixed(2)}:1`;
    const pairs = new Map();
    for (const r of contrastRows) { const k = `${r.fg}|${r.bg}`; if (!pairs.has(k)) pairs.set(k, { ...r }); pairs.get(k)[r.mode] = r.ratio; }
    const wcag = new Map();
    for (const s of specs) for (const w of (s.a11y && s.a11y.wcag) || []) { if (!wcag.has(w)) wcag.set(w, []); wcag.get(w).push(s.name); }
    const crit = [...wcag.keys()].sort((a, b) => a.split('.').map(Number).reduce((x, y, i) => x || y - b.split('.').map(Number)[i], 0) || 0);
    const kb = specs.filter((s) => s.keyboard && s.keyboard.length);
    return `${G.accessibility.map((a) => `- **${a.title}.** ${a.text}`).join('\n')}

### Contrast, measured by the build

Standard light and dark modes check WCAG 2.2 AA (text 4.5:1, borders, icons and focus 3:1). High-contrast mode (\`data-contrast="high"\`) checks text pairs at AAA (7:1) and UI pairs at 3:1 or better in both light and dark.

| Foreground | Background | Light | Dark | High light | High dark | Needs |
|---|---|---|---|---|---|---|
${[...pairs.values()].map((p) => `| \`${varOf(p.fg)}\` | \`${varOf(p.bg)}\` | ${p.light ? fmt(p.light) : ''} | ${p.dark ? fmt(p.dark) : ''} | ${p.high ? fmt(p.high) : ''} | ${p['high-dark'] ? fmt(p['high-dark']) : ''} | ${p.min}:1 |`).join('\n')}

### WCAG 2.2 success criteria by component

| Criterion | Components |
|---|---|
${crit.map((w) => `| ${w} | ${wcag.get(w).length > 12 ? `${wcag.get(w).length} components` : wcag.get(w).join(', ')} |`).join('\n')}

### Keyboard

| Component | Keys |
|---|---|
${kb.map((s) => `| [${s.name}](${L.index}#c/${s.name}) | ${cell(s.keyboard.map((k) => `${k.keys}: ${k.action}`).join('; '))} |`).join('\n')}`;
  };


  const classRowsMd = (rows) => `| Class | Attributes | What it does |
|---|---|---|
${rows.map((u) => `| \`${cell(u.classes)}\` | ${cell(u.attributes)} | ${cell(u.what)} |`).join('\n')}`;
  const classBlock = (id, label = 'Classes') => { const rows = (G.foundationClasses || {})[id]; return rows && rows.length ? `

### ${label}

${classRowsMd(rows)}${id === 'layout' && G.foundationNote ? `

${G.foundationNote}` : ''}` : ''; };
  const semColor = tokens.filter((t) => t.type === 'color' && t.layer === 'semantic');
  const primColor = tokens.filter((t) => t.type === 'color' && t.layer === 'primitive');
  S.scales = () => {
    const fam = (t) => t.cssVar.replace(/^--atlas-p-color-/, '').replace(/-\d+$/, '');
    const scales = [...new Set(primColor.map(fam))];
    const row = (s) => { const steps = primColor.filter((t) => fam(t) === s); return `| \`--atlas-p-color-${s}${steps.length > 1 || /-\d+$/.test(steps[0].cssVar) ? '-*' : ''}\` | ${steps.map((t) => `${t.cssVar.split('-').pop()} \`${resolve(t, null)}\`${t.status === 'experimental' ? ' **Experimental**' : t.status === 'deprecated' ? ' **Deprecated**' : ''}`).join(', ')} | ${cell(D.scaleDesc[s] || '')} |`; };
    const table = (list) => `| Scale | Steps | About |\n|---|---|---|\n${list.map(row).join('\n')}`;
    const pal = D.colorPalettes || {};
    const first = scales.findIndex((x) => pal[x]);
    const head = first < 0 ? [] : scales.slice(0, first).filter((x) => !pal[x]);
    const tail = first < 0 ? [] : scales.slice(first).filter((x) => !pal[x]);
    const out = [];
    if (head.length) out.push(table(head));
    for (const pn of [...new Set(Object.values(pal))]) out.push(`### ${pn}\n\n${table(scales.filter((x) => pal[x] === pn))}`);
    if (tail.length) out.push(table(tail));
    return out.join('\n\n');
  };
  S.colors = () => {
    const groupOf = (t) => t.cssVar.startsWith('--atlas-color-') ? t.cssVar.split('-')[4] : 'brand';
    const groups = [...new Set(semColor.map(groupOf))];
    return `Light and dark values are shown with the primitive each one points at in brackets. Chart, syntax and scrim colours alias dedicated primitive palettes. Every token carries a status: stable (no label), Experimental or Deprecated in the Status column. Deprecated aliases are listed together in [Deprecated aliases](#deprecated-aliases); semantic tokens are checked by the contrast coverage matrix in Accessibility.\n\n${groups.map((g) => `### ${COLOR_TITLE[g] || g}\n\n${modeTable(semColor.filter((t) => groupOf(t) === g), ['theme:light', 'theme:dark'], ['Light', 'Dark'])}`).join('\n\n')}${classBlock('colors')}`;
  };

  const tyRoleTokens = tokens.filter((t) => t.id.startsWith('typography.'));
  const tyRolePaths = [...new Set(tyRoleTokens.map((t) => t.id.split('.').slice(1, -1).join('.')))];
  const tyRoleParts = (role) => { const o = {}; for (const tk of tyRoleTokens) { const parts = tk.id.split('.'); const prop = parts[parts.length - 1]; if (parts.slice(1, -1).join('.') === role) o[prop] = tk; } return o; };
  const tySummaryTable = () => {
    const rows = tyRolePaths.map((role) => {
      const p = tyRoleParts(role);
      const fam = (resolve(p.family, null).match(/^['"]?([^'",]+)/) || ['', ''])[1].trim();
      return `| \`${role}\` | \`${cell(resolve(p.family, null))}\` | \`${cell(resolve(p.size, null))}\` | ${cell(resolve(p.weight, null))} | \`${cell(resolve(p.leading, null))}\` | \`${cell(resolve(p.tracking, null))}\` | ${cell(groupDesc.get('typography.' + role) || '')} |`;
    }).join('\n');
    return `| Role | Family | Size | Weight | Leading | Tracking | Use |\n|---|---|---|---|---|---|---|\n${rows}`;
  };
  S.type = () => {
    const famOf = (v) => { const t = byVar.get(v); const r = t ? resolve(t, null) : String(v); return /mono|SF Mono|Menlo/i.test(r) ? 'mono' : (/ABeeZee/i.test(r) ? 'display' : 'sans'); };
    const styleRows = (D.typeStyles || []).map((g) => {
      const v = (name) => { const t = byVar.get(name); return t ? resolve(t, null) : ''; };
      const fam = famOf(g.family);
      return `| ${g.roles.join(', ')} | \`${g.size}\` (${v(g.size)}) | \`${g.leading}\` (${v(g.leading)}) | \`${g.tracking}\` (${v(g.tracking)}) | ${fam} |`;
    }).join('\n');
    return `The fonts are self-hosted in \`_core/assets/fonts/\` under the SIL Open Font License 1.1: **ABeeZee** for display and headings, **Inter** for body and UI, plus the system monospace stack for code.

### Typography strategy

Atlas uses two families on purpose. **ABeeZee** carries display roles and headings h1 to h4 at weight 400 only; synthetic bold is disabled with \`font-synthesis-weight: none\` so no faux bold can appear. **Inter** carries body, label, overline, code, stat and quote roles and headings h5 and h6 with real weights 400, 500, 600 and 700: h5 and h6 are Inter 600; \`strong\`, \`b\`, \`th\`, \`summary\` and \`legend\` are semibold 600 in the inherited text colour (no brand colour on strong); labels use 500 or 600, statistics 600 and overlines 700. Adding a display weight later means changing the display family stack or a role's weight, with no component changes. The docs browser's chrome sets its own body and UI text in ABeeZee through \`data-font\` on \`<html>\`; the exported token default for body and UI stays Inter.

**Modular scale rule.** Fixed sizes sit on a 2px grid: 12, 14, 16, 18, 20, 24, 28, 32. Display sizes step up on a 4:3 ratio (36, 48, 64) and the fluid display size clamps between 32px and 40px. The 10px and 22px steps are retired: no role uses below 12px or a 22px size.

**Leading rule.** Leading tightens as text grows: 1.5 for 12 to 16px text (18/12, 22/14, 24/16), 1.33 to 1.4 for 18 to 24px (24/18, 28/20, 32/24), 1.17 to 1.29 for 28 to 36px (36/28, 44/36) and 1.125 to 1.17 for 48 to 64px display (56/48, 72/64). Each leading token pairs with its size; no role uses a unitless line-height.

**Merged roles.** The seven 12px roles were consolidated to four: \`body.small\` (Inter 400, tracking 0; absorbs the former caption and legal roles), \`label.medium\` (Inter 500, 0.02em; absorbs label.small), \`overline\` (Inter 700, 0.08em uppercase) and \`code.base\` (monospace). Typography code roles are \`code.base\` (12px) and \`code.large\` (14px).

### Type styles

Class \`atlas-type-<style>\` in markup composes the semantic typography role tokens below. One \`h1\` per page; \`h4\` for card titles, \`h5\` for groups inside a card. Styles that share role tokens share one row; display sizes have \`atlas-type-display-2xl\`, \`atlas-type-display-xl\`, \`atlas-type-display\` and \`atlas-type-display-md\`, and body.xlarge is \`atlas-type-body-xl\`.

| Style | Size | Leading | Tracking | Family |
|---|---|---|---|---|
${styleRows}

\`--atlas-typography-display-large-size\` is fluid through its size token: 32px up to a 500px-wide viewport, growing to 40px from 1000px. Every other size is fixed. The build compares the emitted CSS declaration of every clamp token with its \`$extensions.atlas.expression\` formula and fails if a fluid token is flattened to its 2.5rem DTCG fallback; the pure DTCG export carries that typed fallback.

### Semantic typography roles

Each role is a composite of \`family\`, \`size\`, \`weight\`, \`leading\` and \`tracking\` tokens exported as \`--atlas-typography-<role>-<part>\`. Base HTML and the \`atlas-type-*\` classes consume these roles; no raw typography primitives are used in the typography foundation.

${tySummaryTable()}

### Typography role tokens

${simpleTable(tyRoleTokens)}

### Families

${simpleTable(pick(/^--atlas-p-font-family-/), false)}

**Language coverage.** Inter ships the latin subset (\`unicode-range: U+0000-00FF\`, woff2 variable 100-900, normal and italic). Latin Extended characters (U+0100 and above) are not in the subset, so they fall through the font stack to \`ui-sans-serif\`, \`system-ui\`, \`-apple-system\`, \`Segoe UI\`, \`Tahoma\` and \`Arial\`, which cover them. Non-Latin scripts and RTL are out of scope for now: no Arabic, Hebrew, Devanagari or CJK faces ship and a non-Latin page uses the system fallback chain.

### Type primitives

${simpleTable(pick(/^--atlas-p-(font-size|font-weight|leading|tracking)-/), false)}${classBlock('type', 'Type and text classes')}`;
  };
  S.space = () => `### Semantic spacing roles\n\n${simpleTable(pick(/^--atlas-space-(inline|stack|page-gutter)/))}\n\n### Spacing primitives\n\nThe space scale is named by pixel value (\`space.px16\` is 16px).\n\n${simpleTable(pick(/^--atlas-p-space-/), true)}`;
  S.density = () => `In your own CSS use \`--atlas-density-space-*\` for padding, margin and gap, so your screens follow density too. Components never use \`--atlas-space-*\` for those; they use \`--atlas-density-space-*\`, the same steps multiplied by \`--atlas-density-scale\`.

| | Compact | Comfortable | Spacious |
|---|---|---|---|
| \`data-density\` | \`compact\` | \`comfortable\` (default) | \`spacious\` |
| Scale | 0.75 | 1 | 1.25 |
| Medium control height | ${['compact', null, 'spacious'].map((m) => { const t = byVar.get('--atlas-size-control-md'); const v = t ? resolve(t, m) : ''; return /rem$/.test(v) ? `${parseFloat(v) * 16}px` : v; }).join(' | ')} |
| Suits | Tables and back-office screens | Most screens | Touch-first or occasional-use flows |

${modeTable(pick(/^--atlas-density-(?!space-)/), ['density:compact', 'density:comfortable', 'density:spacious'], ['Compact', 'Comfortable', 'Spacious'])}

Density spacing steps (\`--atlas-density-space-*\`):

${simpleTable(pick(/^--atlas-density-space-/), true)}`;
  S.radius = () => `### Semantic radius roles\n\n${simpleTable(pick(/^--atlas-radius-(zero|tiny|small|inner|control|surface|overlay|large|pill)$/))}\n\n### Radius primitives\n\n${simpleTable(pick(/^--atlas-p-radius-/))}` + classBlock('radius');
  S.borders = () => `### Semantic border width roles\n\n${simpleTable(pick(/^--atlas-border-(none|default|emphasis|heavy)$/))}\n\n### Border and focus roles and primitives\n\n${simpleTable([...pick(/^--atlas-focus-/), ...pick(/^--atlas-p-border-width-/)])}`;
  S.elevation = () => modeTable(tokens.filter((t) => t.type === 'shadow' && t.layer === 'semantic'), ['theme:light', 'theme:dark'], ['Light', 'Dark']) + `\n\nEvery elevation layer composes precomposed \`shadow.color.*\` primitives: colour and alpha live in one typed value and there is no separate alpha scale. The build fails if an elevation layer references anything else or a shadow colour loses its alpha.\n\n### Shadow primitives\n\n` + simpleTable(pick(/^--atlas-p-shadow-(offset|blur|spread|color)/), false) + classBlock('elevation');
  S.layers = () => `### Semantic layer roles\n\n${simpleTable(pick(/^--atlas-layer-/))}\n\n### Stacking primitives\n\n${simpleTable(pick(/^--atlas-p-z-/), false)}`;
  S.motion = () => `${modeTable(pick(/^--atlas-motion-duration-/), ['motion:full', 'motion:reduced'], ['Full', 'Reduced'])}\n\n### Semantic easing roles\n\n${simpleTable(pick(/^--atlas-motion-easing-/))}\n\n### Duration and easing primitives\n\n${simpleTable([...pick(/^--atlas-p-duration-/), ...pick(/^--atlas-p-easing-/)], false)}${classBlock('motion')}`;
  S.feedback = () => {
    const hap = tokens.filter((t) => t.cue === 'haptic');
    const aud = tokens.filter((t) => t.cue === 'audio');
    const table = (rows, cols, cells) => `| ${cols.join(' | ')} |\n|${cols.map(() => '---').join('|')}|\n${rows.map((t) => `| \`${t.cssVar}\` | ${cells(t).join(' | ')} |`).join('\n')}`;
    return `Feedback cues live in \`_core/feedback.json\` as DTCG 2025.10 typed duration tokens (\`atlas.feedback/1\`, pattern recorded in \`$extensions.atlas.pattern\`), are declared as \`--atlas-*\` custom properties and are checked by the build: every haptic pattern has a duration in milliseconds and an intensity from 0 to 1, every audio cue has a duration and a tone and is opt-in. Nothing plays on its own: a product fires a pattern through the platform's own haptics or sound API, audio stays off until the product turns it on, and both respect the device's reduced-motion, haptics and sound settings.

### Haptic patterns

${table(hap, ['Token', 'Value', 'Duration', 'Intensity', 'Use'], (t) => [`\`${cell(t.value)}\``, `${t.durationMs} ms`, String(t.intensity), cell(t.description)])}

### Audio cues (opt-in)

${table(aud, ['Token', 'Value', 'Duration', 'Tone', 'Opt-in', 'Use'], (t) => [`\`${cell(t.value)}\``, `${t.durationMs} ms`, cell(t.tone), t.optIn ? 'Yes' : 'No', cell(t.description)])}`;
  };
  S.layout = () => `### Semantic container and layout roles\n\n${simpleTable([...pick(/^--atlas-container-/), ...pick(/^--atlas-layout-/), ...pick(/^--atlas-offset-/)])}\n\n**Breakpoint rule.** The five \`breakpoint.*\` primitives (sm 40rem / 640px, md 48rem / 768px, lg 64rem / 1024px, xl 80rem / 1280px, 2xl 96rem / 1536px) are the single source for viewport rules. In \`_core/atlas.css\` every width query carries a binding comment, \`@media (min-width: 48rem) /* atlas-bp: md */\`, and the build substitutes the width from \`_core/primitives.json\`, so changing a breakpoint updates every rule that uses it. \`max-width\` is always the breakpoint minus one pixel (0.0625rem, for example 47.9375rem for md), so adjacent ranges partition cleanly without overlapping. Any \`@media\` width without a binding, an unknown binding, or a value that does not equal its breakpoint or one pixel under it fails the build. JavaScript reads the semantic container roles (\`--atlas-container-sm\` to \`--atlas-container-2xl\`), which mirror the five widths; the same rem values are exposed as \`--atlas-p-breakpoint-*\`.\n\n### Breakpoint, container and measure primitives\n\n${simpleTable([...pick(/^--atlas-p-dimension-container-/), ...pick(/^--atlas-p-breakpoint-/), ...pick(/^--atlas-p-measure-/), ...pick(/^--atlas-p-offset-/)], false)}` + classBlock('layout');
  S.other = () => `### Semantic size roles\n\nControl heights have one canonical semantic namespace: \`size.control-sm\`, \`size.control-md\` and \`size.control-lg\`, each an alias of a \`dimension.control.*\` primitive with compact and spacious density modes. There is no duplicate \`density.control-height-*\` alias; the build fails if one reappears.\n\n${simpleTable(pick(/^--atlas-size-(control|icon|avatar|tap|target)/))}\n\n### State roles\n\n${simpleTable(pick(/^--atlas-state-/))}\n\n### Dimension, size alias and opacity primitives\n\n${simpleTable([...pick(/^--atlas-p-dimension-(icon|target|avatar|control)/), ...pick(/^--atlas-p-size-/), ...pick(/^--atlas-p-opacity-/)], false)}`;
  S.unused = () => `Computed by the build across the stylesheet, atlas.js, index.html, the example data and the component tokens, following references in default and mode-specific values, composite shadow and expression values, contrast-high overrides and brand overrides. Every token is classified into exactly one category, checked in the order deprecated, experimental, internal consumer, public API, external platform consumer, orphaned (no consumer, which fails the build). External platform consumers are declared for native surfaces and tools (haptic and audio cues in \`_core/feedback.json\`), not consumed by web CSS; public API tokens must be exercised by an example. The allowlist of direct primitive references is ${Object.keys(PRIMITIVE_ALLOWLIST).length ? Object.entries(PRIMITIVE_ALLOWLIST).map(([k, v]) => `\`${k}\` (${v})`).join(', ') : 'empty'}.

| Category | Tokens |
|---|---|
| Internal consumer | ${consumerReport.internal} |
| External platform consumer | ${consumerReport.external.length}${consumerReport.external.length ? ` (${consumerReport.external.map((v) => `\`${v}\``).join(', ')})` : ''} |
| Public API | ${consumerReport.publicApi.length}${consumerReport.publicApi.length ? ` (${consumerReport.publicApi.map((v) => `\`${v}\``).join(', ')})` : ''} |
| Experimental | ${consumerReport.experimental.length}${consumerReport.experimental.length ? ` (${consumerReport.experimental.map((v) => `\`${v}\``).join(', ')})` : ''} |
| Deprecated | ${consumerReport.deprecated.length} (listed in Deprecated aliases above) |
| Orphaned | ${consumerReport.orphaned.length}${consumerReport.orphaned.length ? ` (${consumerReport.orphaned.map((v) => `\`${v}\``).join(', ')})` : ' (none)'} |

Total ${consumerReport.total} tokens.
`;
  S.expressions = () => {
    const ex = tokens.filter((t) => t.expression);
    const calcN = tokens.filter((t) => t.expression && t.expression.type === 'calc').length;
    const clampN = tokens.filter((t) => t.expression && t.expression.type === 'clamp').length;
    const emN = tokens.filter((t) => t.expression && t.expression.type === 'em').length;
    return `Atlas pins the DTCG Design Tokens Format Module to version **2025.10**. Every $value is a typed 2025.10 value: colours \`{ colorSpace: "srgb", components: [r, g, b], alpha? }\`, dimensions \`{ value, unit: "px" | "rem" }\`, durations \`{ value, unit: "ms" | "s" }\`, numbers and font weights as JSON numbers, cubic-bezier and font-family arrays, and shadow objects; a plain single reference such as \`{space.px16}\` stays a standard DTCG alias string. Atlas metadata lives under \`$extensions.atlas\` (\`cssVar\`, \`modes\`, \`status\`, \`expression\`, \`pattern\`), and every deprecated token also carries the standard \`"$deprecated": true\` beside its Atlas status.\n\nAn Atlas expression such as \`{space.px16} * {density.scale}\`, the clamp on \`font.size.fluid-32-40\`, or the em formula on the tracking primitives is not a 2025.10 $value: it is declared in \`$extensions.atlas.expression { type, formula }\` against a typed fallback in \`$value\` (for example the clamp's 2.5rem upper bound, or an em value's px fallback at a 16px base). The build renders the CSS from the expression, checks that the expression matches its fallback, compares the emitted CSS declaration of every clamp token with its expression formula so a fluid token cannot be flattened, and rejects any $value that is not a typed 2025.10 value or alias. Mode values under \`$extensions.atlas.modes\` are an Atlas extension: standard DTCG has no modes.\n\nThe interop-safe artifact is \`_external/tokens/atlas-tokens.dtcg.json\`: every token in pure DTCG 2025.10 with all expressions pre-resolved to typed standard values (for example \`0.75rem\` in compact mode), no expression extension, aliases preserved, and \`$deprecated: true\` on deprecated tokens. The build validates this export against the vendored official DTCG 2025.10 JSON Schema (\`_core/schemas/dtcg-2025.10.json\`, with source and SHA-256 in \`_core/schemas/README.md\`) with the zero-dependency validator \`_core/build/dtcg-schema.mjs\`, and fails on any schema error; CI checks the validator's good and bad fixtures and the export again. The flat resolved export at \`_external/platforms/atlas-tokens.resolved.json\` also carries no expressions and includes the resolved typography roles. ${ex.length} tokens carry an Atlas expression (${calcN} calc, ${clampN} clamp, ${emN} em).`;
  };
  S.deprecatedAliases = () => {
    const dep = tokens.filter((t) => t.status === 'deprecated');
    const rows = dep.map((t) => {
      const refs = refsOf(rawIn(t, null));
      const target = refs.length ? refs.join(', ') : ((String(rawIn(t, null)).match(/^\{([^}]+)\}$/) || [])[1] || '');
      return `| \`${t.cssVar}\` | ${target ? `\`${target}\`` : 'n/a'} | ${t.layer} | ${t.removalVersion || ''} | ${cell(t.description)} |`;
    }).join('\n');
    return `Every token carries one of three statuses: **stable** (unmarked), **experimental** (usable, may change before it is promoted) or **deprecated** (still shipped and checked, no longer recommended; use the named replacement). The build rejects any other status value and requires every deprecated token to name its removal release in \`$extensions.atlas.removalVersion\`. ${dep.length ? dep.length + ' deprecated aliases stay shipped' : 'No deprecated aliases are shipped since 4.0.'}${dep.length ? '' : ''} so nothing breaks in a minor release; removal happens in the named major release under the governance deprecation window.

| Deprecated token | Replaced by | Layer | Removal release | Why and what to use instead |
|---|---|---|---|---|
${rows}`;
  };
  S.componentTokens = () => {
    const comps = [...new Set(componentTokens.map((t) => t.component))];
    const rowsFor = (comp) => componentTokens.filter((t) => t.component === comp).map((t) => {
      const ref = String(t.value).match(/^\{([^}]+)\}$/)[1];
      const target = byPath.get(ref);
      return `| \`${t.cssVar}\` | \`${target.cssVar}\` | \`${cell(resolve(target, null))}\` | ${cell(t.description)} |`;
    }).join('\n');
    const samples = {};
    for (const t of componentTokens) samples[t.component] = `--atlas-component-${t.component}-*`;
    return `Tier 3 component tokens are scoped override points. Every component spec has at least one token and every token is a single reference to a tier-2 semantic token, never a literal and never a primitive direct: the binding is validated by the build, which also fails if a component token is not wired into its own component's CSS or if one component repeats the same semantic value under two names (one token per value). Naming is \`component.<component>.<part>.<property>[.<state>]\` to \`--atlas-component-<component>-<part>-<property>[-<state>]\`, generated into the token layer of \`_core/atlas.css\` after the semantic blocks. Override one variable on a selector to restyle one component without touching the semantic tier. ${componentTokens.length} tokens across ${comps.length} components.

${comps.map((comp) => `### ${comp}

| Component token | Refers to | Resolved value (default mode) | Use |
|---|---|---|---|
${rowsFor(comp)}`).join('\n\n')}`;
  };
  S.contrastModes = () => {
    const hs = contrastRows.filter((r) => r.mode === 'high' || r.mode === 'high-dark');
    const txt = hs.filter((r) => r.min >= 7);
    const ui = hs.filter((r) => r.min < 7);
    const minOf = (list) => (list.length ? Math.min(...list.map((r) => r.ratio)).toFixed(2) : 'n/a');
    const refVal = (v) => { const m = String(v).match(/^\{([^}]+)\}$/); const t = m ? byPath.get(m[1]) : null; return t ? resolve(t, null) : String(v); };
    const rows = [...highOverrides.values()].map((h) => `| Semantic \`${h.cssVar}\` | \`${cell(refVal(h.light))}\` | \`${cell(refVal(h.dark))}\` | ${cell(h.description)} |`).join('\n');
    return `Atlas has three mode axes on the root element, and any of them can be overridden on a container for a subtree:

| Axis | Attribute | Values |
|---|---|---|
| Theme | \`data-theme\` | \`light\`, \`dark\`, \`auto\` (follows the OS) |
| Contrast | \`data-contrast\` | standard by default; \`high\`; \`standard\` pins standard when the OS asks for more |
| Density | \`data-density\` | \`compact\`, \`comfortable\` (default), \`spacious\` |
| Motion | OS setting | full by default; \`prefers-reduced-motion: reduce\` switches it off |

### High contrast

\`data-contrast="high"\` replaces the semantic tokens that carry text, borders, focus, actions, status tones and surfaces with high-contrast values in both light and dark. The OS \`prefers-contrast: more\` setting turns it on automatically unless \`data-contrast="standard"\` pins standard. The build measures ${hs.length} high-contrast pairs across light and dark: the lowest text pair is ${minOf(txt)}:1 against a 7:1 AAA target, and the lowest UI pair is ${minOf(ui)}:1 against the 3:1 target. The AAA claim applies to those tested text pairs, not to every colour role: high contrast overrides ${highOverrides.size} of ${tokens.filter((t) => t.layer === 'semantic' && t.type === 'color').length} semantic colour tokens, and the rest inherit their standard values.\n\nThe contrast coverage matrix checks ${MATRIX_PAIRS.length} generated pairs across ${Object.keys(matrixStats.byCat).length} categories (${Object.keys(matrixStats.byCat).join(', ')}) in light, dark, high and high-dark for the default brand and the sample brand override: ${matrixStats.checks} checks in all. The data-visualisation check keeps the 6 chart series at least 0.08 apart in OKLab under normal, protan and deutan simulation (Machado matrices), with a measured minimum of ${matrixStats.minCvd ? matrixStats.minCvd.d.toFixed(3) : 'n/a'} (${matrixStats.minCvd ? `${matrixStats.minCvd.theme}, ${matrixStats.minCvd.sim}, series ${matrixStats.minCvd.pair}` : ''}).

| Semantic token | High light value | High dark value | Use |
|---|---|---|---|
${rows}`;
  };
  S.machine = () => {
    const stateRows = Object.entries(AGENT.states || {}).map(([name, st]) => `| \`${name}\` | \`${st.attr || 'data-agent-state'}="${st.value || name}"\` | ${cell((st.must || []).slice(0, 3).join('; '))} |`).join('\n');
    const eventRows = ((AGENT.confirmation && AGENT.confirmation.events) || []).map((e) => `| \`${e.name}\` | \`${cell(e.detail)}\` |`).join('\n');
    const contractList = Object.values(contracts).slice(0, 3).map((c) => `\`_core/contracts/${c.name}.json\``).join(', ');
    return `### Machine-readable files

| File | What it contains |
|---|---|
| \`_core/contracts/<name>.json\` | One contract per component (${Object.keys(contracts).length} generated from the specs): root selector and elements, data-* and ARIA props with allowed values, slots and anatomy, states, accessibility roles, keyboard map and WCAG criteria, events, component tokens, AI hints and minimal markup. Example: ${contractList}. |
| \`_core/contracts/index.json\` | The contract index: name, version, status, root and file for every component. |
| \`_core/contracts/schema.json\` | JSON Schema 2020-12 for \`atlas.component/1\`. |
| \`_core/component-tokens.json\` | Tier-3 component tokens for all ${new Set(componentTokens.map((t) => t.component)).size} component specs: plain single-reference DTCG 2025.10 aliases to semantic tokens. |
| \`_core/schemas/dtcg-2025.10.json\`, \`_core/build/dtcg-schema.mjs\` | Vendored official DTCG 2025.10 JSON Schema (source and SHA-256 in \`_core/schemas/README.md\`) and the zero-dependency validator: \`node _core/build/dtcg-schema.mjs _external/tokens/atlas-tokens.dtcg.json\`. The build and CI validate the export and the good and bad fixtures. |
| \`_external/tokens/atlas-tokens.dtcg.json\` | Pure DTCG 2025.10 interop export of every token: typed values, all Atlas expressions pre-resolved, no expression extension, standard aliases preserved, \`$deprecated: true\` on deprecated tokens; validated against the official schema in build and CI. |
| \`_core/contrast-high.json\` | High-contrast semantic overrides in light and dark. |
| \`_core/agent-interaction.json\` | The agent interaction pattern set (\`atlas.agent/1\`). |
| \`_core/build/validate.mjs\` | Zero-dependency validator: \`node _core/build/validate.mjs [--contracts _core/contracts] [--css _core/atlas.css] [--json] <files...>\`; exits 1 on errors. |
| \`_core/mcp/server.mjs\`, \`_core/mcp/core.mjs\`, \`_core/mcp/rpc.mjs\`, \`_core/mcp/worker.mjs\`, \`_core/mcp/manifest.json\`, \`wrangler.jsonc\` | The Atlas MCP server (Model Context Protocol, zero dependencies): tools that read components, contracts, tokens, rules and examples and validate HTML, resources for the docs, data and contracts, and prompts for the Atlas workflow. Hosted at \`${SITE_URL}/mcp\` (Streamable HTTP on the site's Cloudflare Worker, \`_core/mcp/worker.mjs\` + \`wrangler.jsonc\`; the worker reads the site's own assets, so no data is bundled) and locally over stdio with \`node _core/mcp/server.mjs\`; both share \`_core/mcp/rpc.mjs\`. Proof \`node _core/proofs/mcp-proof.mjs\`. |
| \`_external/platforms/\` | Generated platform exports: Swift, Kotlin, Dart and React Native tokens, plus a compact native contract for every component, index, schema and six starter primitives per native platform (\`{swift,kotlin,flutter,react-native}/contracts/\` and \`primitives/\`, with a README each); email static CSS and tables, embedded palette and notes, voice prompt tokens and patterns, desktop guidance and the resolved JSON; \`MANIFEST.json\` lists each. |

The build regenerates the contracts from \`_core/atlas.data.js\`, runs the drift check (contract fields must match their specs), validates every spec example against the contracts, and proves the validator with a positive fixture (passes) and a negative fixture (fails with structured \`code\`, \`component\`, \`part\`, \`expected\` and \`got\` fields). The JSON output of \`--json\` is a stable consumer shape: \`{ validator, contracts, files, ok, errors }\`.

### Agent interaction patterns

\`_core/agent-interaction.json\` defines the shared state vocabulary for AI-assembled or agent-driven UI. An agent may propose; only a person may confirm an action with a side effect.

| State (\`data-agent-state\`) | Attribute | What it must do |
|---|---|---|
${stateRows}

Provenance uses \`data-agent-origin="generated|suggested|automated"\` with a visible, machine-readable label. Confirmation uses an alert-dialog for destructive or irreversible actions and a dialog otherwise; it must name the actor, exact action, affected items and cost or recovery window, keep cancel visible, put initial focus on cancel for destructive actions, return focus to the invoker, and expire rather than auto-approve. The agent never emits the confirm event.

| Confirmation event | Detail |
|---|---|
${eventRows}

### Telemetry and privacy

Atlas ships no analytics and makes no network calls by default. The one opt-in channel is \`Atlas.telemetry\` in \`_core/atlas.js\`, off until a product calls \`Atlas.telemetry.enable(endpoint)\` with its own http(s) endpoint: while off, nothing is queued, sent or timed; \`track(event, props)\` accepts only the six aggregate events (\`component.render\`, \`contract.violation\`, \`token.override\`, \`a11y.finding\`, \`pattern.use\`, \`flow.ship\`) with flat scalar props, no personal data and no per-user identifiers; the queue is bounded in memory and \`flush()\` sends it to that endpoint; \`disable()\` clears it. \`enabled()\`, \`pending()\` and \`sent()\` report state and \`events\` lists the allowed names. The smoke test proves that nothing is sent by default.`;
  };

  S.mcp = () => `Atlas ships a Model Context Protocol (MCP) server two ways. The hosted endpoint is \`${SITE_URL}/mcp\` (Streamable HTTP, stateless, no install and no copy of the repo): \`POST\` JSON-RPC 2.0 messages to that URL and the Worker answers with JSON. The local server is \`_core/mcp/server.mjs\` (stdio, newline-delimited JSON-RPC 2.0, zero dependencies). Both expose the same tools, resources and prompts and read the same generated contracts, DTCG tokens, specs, examples and stylesheet the site ships.

Hosted endpoint, for any client that takes a URL (Claude Desktop under Settings, Connectors, Add custom connector; Cursor and other JSON-configured clients):

\`\`\`json
{
  "mcpServers": {
    "atlas-design": {
      "url": "${SITE_URL}/mcp"
    }
  }
}
\`\`\`

Claude Code: \`claude mcp add --transport http atlas-design ${SITE_URL}/mcp\`.

Local stdio server instead, run with \`node _core/mcp/server.mjs\` (protocol versions 2025-06-18, 2025-03-26 and 2024-11-05). Configure a client:

\`\`\`json
{
  "mcpServers": {
    "atlas-design": {
      "command": "node",
      "args": ["_core/mcp/server.mjs"]
    }
  }
}
\`\`\`

| Tool | What it does |
|---|---|
${MCP_TOOLS.map((t) => `| \`${t.name}\` | ${cell(t.description)} |`).join('\n')}

| Resource | What it serves |
|---|---|
| \`atlas://docs/llms.txt\`, \`atlas://docs/llms-full.txt\` | The short index and the full documentation. |
| \`atlas://data/components\`, \`atlas://data/rules\`, \`atlas://data/tokens\` | Component summaries, usage rules and accessibility guidance, and every token. |
| \`atlas://contracts/index\`, \`atlas://contracts/<name>\` | The contract index and each component's machine contract. |

Prompts: \`use_atlas\` and \`atlas_component_reference\`. The manifest is \`_core/mcp/manifest.json\`; \`node _core/proofs/mcp-proof.mjs\` drives the server over stdio and checks the handshake, every tool, resources, prompts, validation and protocol errors.`;

  S.headless = () => {
    const rows = [
      ['`focusTrap(container, { onEscape, initialFocus })`', 'Wraps Tab and Shift+Tab among the focusable descendants, calls `onEscape`, and restores focus to the element focused before `activate()`.', 'Tab, Shift+Tab, Escape', 'none'],
      ['`dialog(el, { trigger, modal, closeOnEscape, backdrop, initialFocus, label, labelledBy, open })`', 'Sets `role="dialog"` and `aria-modal`, and `aria-expanded` plus `aria-controls` on the trigger; traps focus, returns focus to the trigger on close and toggles `hidden`.', 'Escape, Tab', '`atlas:open`, `atlas:close`'],
      ['`menu(el, { trigger, closeOnSelect, typeahead, open })`', 'Sets `role="menu"` and a roving `tabindex` on the items, skipping disabled items; clicking or Enter/Space picks an item.', 'ArrowUp, ArrowDown, Home, End, Enter, Space, Escape, Tab, letters', '`atlas:open`, `atlas:close`, `atlas:select`'],
      ['`tabs(el, { selected, orientation, panels })`', 'Sets `role="tablist"`, `tab` and `tabpanel`, `aria-selected`, roving `tabindex` and the `hidden` panel.', 'ArrowLeft/Right (Up/Down when vertical), Home, End, Enter, Space', '`atlas:change`'],
      ['`listbox(el, { multiple, selected })`', 'Sets `role="listbox"` and `option`, `aria-activedescendant` and `aria-selected`; focus stays on the listbox.', 'ArrowUp, ArrowDown, Home, End, Enter, Space, letters', '`atlas:select`'],
      ['`combobox(input, { listbox })`', 'Sets `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-activedescendant`; filters the options with `hidden` as the input changes.', 'ArrowDown, ArrowUp, Alt+ArrowDown, Enter, Escape, Tab, Home, End', '`atlas:open`, `atlas:close`, `atlas:select`, `atlas:change`'],
      ['`toggle(el)`', 'Sets `role="switch"` (or `checkbox`) and `aria-checked`, or drives a native checkbox; toggles on click and, on a non-button element, Space and Enter.', 'Click, Space, Enter', '`atlas:change`'],
      ['`tooltip(trigger, { tooltip })`', 'Sets `role="tooltip"`, toggles `hidden` and adds the tooltip id to `aria-describedby` while shown, restored on hide.', 'Pointer enter/leave, focus/blur, Escape', '`atlas:open`, `atlas:close`'],
    ];
    return `Behaviour-only controllers that work on plain semantic HTML with no styling: no class, no inline style, no motion logic. Mount one as \`mount(el, options)\`; it returns the controller's actions, a live \`state\` snapshot and \`destroy()\`. Mounting the same kind twice on one element returns the same controller (idempotent), and \`destroy()\` removes its listeners so it can be mounted again. \`Atlas.headless.focusables(el)\` lists the focusable descendants.

| Controller | What it manages | Keys | Events |
|---|---|---|---|
${rows.map((r) => '| ' + r[0] + ' | ' + r[1] + ' | ' + r[2] + ' | ' + r[3] + ' |').join('\n')}

\`\`\`js
const tabs = Atlas.headless.tabs(document.querySelector('[role="tablist"]'), { selected: 0 })
tabs.select('tab-2')   // programmatic selection; emits atlas:change
tabs.state             // { selected, count }
tabs.destroy()
\`\`\`

Every controller emits Atlas events (\`atlas:<name>\`, \`CustomEvent\`, bubbling and composed) from the element it controls. The proof is \`_core/proofs/headless-proof.mjs\`, run in Chromium, Firefox and WebKit with reduced motion emulated.`;
  };

  S.components = (L) => {
    const list = (a) => (a && a.length ? a.map((x) => `\`${cell(x)}\``).join(', ') : '');
    const block = (s) => {
      const R = [`#### ${s.name}`, '', `${s.description} [See it live](${L.index}#c/${s.name}).`, ''];
      if (s.ai?.whenToUse) R.push(`- **Use for:** ${s.ai.whenToUse}`);
      if (s.ai?.whenNotToUse) R.push(`- **Not for:** ${s.ai.whenNotToUse}`);
      R.push(`- **Type:** ${s.type}. **CSS section:** \`${s.cssSection}\`. **JS enhancer:** ${s.jsEnhancer ? `\`${s.jsEnhancer}\`` : 'none (CSS-only or native)'}. **Native base:** ${s.native}. **Status:** ${s.status}.`);
      const parts = (s.anatomy || []).map((a) => `\`${a.selector}\`${a.required ? '' : ' (optional)'}`);
      if (parts.length) R.push(`- **Anatomy:** ${parts.join(', ')}`);
      if (s.variants) R.push(`- **Variants:** ${Object.entries(s.variants).map(([k, v]) => `\`${k}\` ${v.join(' / ')}`).join('; ')}`);
      if (s.states?.length) R.push(`- **States:** ${s.states.map((x) => `${x.name} (\`${cell(x.how)}\`)`).join(', ')}`);
      if (s.keyboard?.length) R.push(`- **Keyboard:** ${s.keyboard.map((k) => `${k.keys}: ${k.action}`).join('; ')}`);
      if (s.a11y?.pattern || s.a11y?.roles?.length) R.push(`- **Accessibility:** ${[s.a11y.pattern, s.a11y.roles?.length ? `roles ${s.a11y.roles.join(', ')}` : '', s.a11y.minTarget ? `min target ${s.a11y.minTarget}` : ''].filter(Boolean).join('; ')}${s.a11y.notes?.length ? `. ${s.a11y.notes.join(' ')}` : ''}`);
      if (s.events?.length) R.push(`- **Events:** ${s.events.map((e) => `\`${e.name}\``).join(', ')}`);
      if (s.api) { const a = Object.entries(s.api).filter(([, v]) => v && v.length).map(([k, v]) => `${k} ${list(v)}`); if (a.length) R.push(`- **API:** ${a.join('; ')}`); }
      if (s.doDont?.do?.length) R.push(`- **Do:** ${s.doDont.do.join('; ')}`);
      if (s.doDont?.dont?.length) R.push(`- **Don't:** ${s.doDont.dont.join('; ')}`);
      if (s.ai?.usageHints?.length) R.push(`- **Notes:** ${s.ai.usageHints.map((x) => x.replace(/[.:]?\s*$/, '.')).join(' ')}`);
      if (s.related?.length) R.push(`- **Related:** ${s.related.join(', ')}`);
      // A component keeps to its canonical example; the rest are live in index.html.
      const exs = (s.examples || []).slice(0, 1);
      for (const ex of exs) R.push('', `${ex.title}:`, '', '```html', ex.html.trim(), '```');
      return R.join('\n');
    };
    const ofType = (g, k) => specs.filter((s) => s.group === g && s.type === k);
    return `Copy the markup, then change only text, values and ids. Every entry in \`_core/atlas.data.js\` has further examples, and \`index.html\` shows them live.

Each specification has a **type**: \`component\` (a reusable UI element, ${nType('component')}) or \`foundation\` (styles for native HTML or layout primitives, ${nType('foundation')}: \`text\` and \`layout\`). A component names its **CSS section** in \`_core/atlas.css\` and its **JS enhancer** in \`_core/atlas.js\`. Every component has its own section, named after it (${c.cssSections} sections); the ${nType('foundation')} foundation specs live in the Base and Layout primitives sections, so ${c.cssSections} + ${nType('foundation')} = ${c.component}. Only interactive entries have a JavaScript enhancer: ${c.jsEnhancers} of ${c.component}. The rest are CSS-only or native HTML by design.

${Object.keys(GROUPS).filter((g) => specs.some((s) => s.group === g && s.type === 'component')).map((g) => { const l = ofType(g, 'component'); return `### ${GROUPS[g]} (${l.length})\n\n${l.map(block).join('\n\n')}`; }).join('\n\n')}
`;
  };


  // ---------------------------------------------------------------- assemble
  const GEN = `<!-- Generated by node _core/build/build.mjs from _core/primitives.json, _core/semantics.json, _core/atlas.data.js and _core/brands.json. Edit those, not this file. -->`;
  const tidy = (t) => t.replace(/\n{3,}/g, '\n\n').replace(/\s*$/, '\n');
  const out = {};

  // Sections follow the pages of index.html (atlas.data.js guides.pages), so the browser and the documents share one structure.
  const page = (id) => [...G.pages.guides, ...G.pages.foundations].find((x) => x.id === id);
  // A page with examples that also has its own token (or class) table, which every foundation page does.
  const pageTokens = (id) => ((G.pages.foundations || []).some((x) => x.id === id) ? '\n\n### Tokens\n\n' : '');
  const pageEx = (id) => ((page(id).examples || []).length ? `### Examples\n\nEach one is live on the ${page(id).title} page of \`index.html\`.\n\n${page(id).examples.map((e) => `${e.title}:\n\n\`\`\`html\n${e.html.trim()}\n\`\`\``).join('\n\n')}${pageTokens(id)}` : '');
  const sec = (id) => [page(id).title, (L) => `${page(id).lead}\n\n${pageEx(id)}${S[id](L)}`];
  const comps = [`Components and foundations (${c.total})`, S.components];
  S.governance = () => governanceDoc(version);
  S.platforms = () => platformsDoc(PLAT);

  // The documents are rendered in memory and written only as llms-full.txt: the build emits no
  // Markdown files.
  const docsOut = {};
  const L2 = { index: 'index.html' };
  const fids = G.pages.foundations.map((x) => x.id);
  const DOCS = [
    ['overview', 'Overview', 'What Atlas is and how it is built.', [sec('overview'), ['Machine interface, agent patterns and telemetry', S.machine], ['MCP server', S.mcp], ['Load Atlas, API and folder', S.load]]],
    ['components', 'Components', 'The rules, which component to use, and every component with its markup.', [['Rules', S.rules], ['Headless primitives', S.headless], comps]],
    ['tokens', 'Tokens', 'Every primitive, semantic and component token with its value in each mode. Primitive verdicts and reasons are recorded in the primitive audit (\`_core/docs/primitive-audit.md\`); semantic verdicts and reasons in the semantic audit (\`_core/docs/semantic-audit.md\`).', [...fids.map(sec), ['DTCG 2025.10 typed tokens, aliases and Atlas expressions', S.expressions], ['Deprecated aliases', S.deprecatedAliases], ['Component tokens (tier 3)', S.componentTokens], ['Contrast coverage matrix and modes', S.contrastModes], ['Unused token report', S.unused]]],
    ['accessibility', 'Accessibility', 'How Atlas meets WCAG 2.2 AA, with the contrast the build measures.', [sec('accessibility')]],
    ['governance', 'Governance', 'Ownership of core, changes by RFC pull request, semver, deprecation, the changelog, axe and telemetry.', [['Charter', S.governance]]],
    ['platforms', 'Platforms', 'The platform matrix, the generated token exports and the native contracts and primitives each surface receives.', [['Matrix and exports', S.platforms]]],
  ];
  const nav = (self) => DOCS.map(([f, t]) => (f === self ? t : t)).join(' · ');
  for (const [file, title, lead, parts] of DOCS) {
    docsOut[file] = tidy(`${GEN}
# Atlas Design ${version}: ${title}

${lead}

${nav(file)} · [Live browser](${L2.index})

${parts.length > 1 ? `## Contents\n${parts.map(([t], i) => `${i + 1}. ${t}`).join('\n')}\n\n` : ''}${parts.map(([t, f]) => `## ${t}\n\n${f(L2)}`).join('\n\n')}
`);
  }
  // ---------------------------------------------------------------- machine-readable root files
  // The site's own discovery surface, generated from the same data the pages render: llms.txt (a
  // concise index with links), llms-full.txt (the documents concatenated), robots.txt (AI crawlers
  // welcome, sitemap named) and sitemap.xml (every route). Written under ai/ and served at the
  // root /robots.txt and /sitemap.xml by the _redirects rewrite rules, which the
  // static site serves as its root.
  {
    const SITE = SITE_URL;
    const latest = (D.releases || [])[D.releases.length - 1] || { date: '' };
    const day = new Date(latest.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026' : s; };
    const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const guideLines = G.pages.guides.map((p) => `- [${p.title}](${p.id === 'overview' ? SITE + '/' : SITE + '/#' + p.id}): ${cut(p.lead, 150)}`).join('\n');
    const foundLines = G.pages.foundations.map((p) => `- [${p.title}](${SITE}/#${p.id}): ${cut(p.lead, 150)}`).join('\n');
    const groupLines = D.groups.map(([g, label]) => {
      const list = specs.filter((s) => s.group === g && s.type === 'component').sort((a, b) => a.name.localeCompare(b.name));
      const first = list[0];
      return first ? `- [${label}](${SITE}/#c/${first.name}): ${list.length} components` : '';
    }).filter(Boolean).join('\n');
    const asciiLlms = (s) => String(s)
      .replace(/\u2026/g, '...').replace(/[\u2014\u2013]/g, '-').replace(/\u00b7/g, '-')
      .replace(/\u2192/g, '->').replace(/\u00d7/g, 'x').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
      .replace(/\u21bb/g, 'cycle').replace(/\u00a9/g, '(c)').replace(/\u2264/g, '<=').replace(/\u2265/g, '>=')
      .replace(/\u00a0/g, ' ').replace(/[\u200b-\u200d\ufeff]/g, '');
    out['ai/llms.txt'] = asciiLlms([
      '# Atlas Design',
      '',
      `> A general, industry-agnostic design system: one stylesheet, one script and one data file. ${c.primitiveTokens} primitive, ${c.semanticTokens} semantic and ${componentTokens.length} component tokens, ${c.component} components and ${c.foundation} foundations (${c.total} specifications), rules, examples and contracts.`,
      '',
      `Version ${version}, released ${day}. Live at ${SITE}/.`,
      '',
      'Read `ai/llms-full.txt` for every document in one file: overview and rules, components, tokens, accessibility, governance and platforms. Pages use Atlas classes only.',
      'Tokens use DTCG 2025.10 typed values pinned to version 2025.10. The pure export `_external/tokens/atlas-tokens.dtcg.json` is validated against the vendored official DTCG 2025.10 schema (`_core/schemas/dtcg-2025.10.json`) by the zero-dependency validator `_core/build/dtcg-schema.mjs` in the build and CI; the build also enforces that no stable semantic or component token depends on an experimental or deprecated primitive in any mode, contrast-high or brand context.',
      '',
      '## Quick start',
      'Save this as index.html and open it in a browser: it links the version-pinned stylesheet and script on the live site, so it works from any folder with no copy of the repo.',
      '```html',
      '<!doctype html>',
      '<html lang="en" data-theme="auto" data-density="comfortable">',
      '<head>',
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      '  <title>Atlas page</title>',
      `  <link rel="stylesheet" href="${SITE}/v${version}/_core/atlas.css">`,
      `  <script src="${SITE}/v${version}/_core/atlas.js"><` + '/script>',
      '</head>',
      '<body>',
      '  <a class="atlas-skip-link" href="#main">Skip to main content</a>',
      '  <main id="main" tabindex="-1" class="atlas-container atlas-stack" data-gap="4">',
      '    <h1 class="atlas-type-h2">Atlas page</h1>',
      '    <button type="button" class="atlas-button" data-variant="primary">Continue</button>',
      '  </main>',
      '</body>',
      '</html>',
      '```',
      'AI agents: connect the hosted Atlas MCP server at `https://atlas-designs.tabish-kumri.workers.dev/mcp` (Streamable HTTP, nothing to install; `claude mcp add --transport http atlas-design https://atlas-designs.tabish-kumri.workers.dev/mcp`) or run the local stdio server with `node _core/mcp/server.mjs` from the kit or a copy of the repo; the manifest is `_core/mcp/manifest.json`.',
      '',
      '## Docs',
      `- [ai/llms-full.txt](${SITE}/ai/llms-full.txt): every document in one file: overview and rules, components, tokens, accessibility, governance and platforms.`,
      `- [Overview](${SITE}/): what Atlas is, how it is built and the rules.`,
      `- [Foundations](${SITE}/#foundations): the foundations with their markup and notes.`,
      `- [Components](${SITE}/#components): every component with its markup, anatomy and notes, and the headless primitives.`,
      `- [Get started](${SITE}/#get-started): install Atlas on a page and connect the MCP server to AI tools and agents.`,
      `- [Accessibility](${SITE}/#accessibility): WCAG 2.2 AA patterns, measured contrast and keyboard.`,
      `- [Motion gallery](${SITE}/#motion-gallery): the motion utilities in use, a section of the Foundations page.`,
      '',
      '## Files',
      `- [Stylesheet](${SITE}/_core/atlas.css)`,
      `- [Script](${SITE}/_core/atlas.js): component enhancers and the headless primitives (Atlas.headless).`,
      `- [Data](${SITE}/_core/atlas.data.js)`,
      `- [Component contracts index](${SITE}/_core/contracts/index.json): one machine-readable contract per component (${Object.keys(contracts).length}), with schema at _core/contracts/schema.json.`,
      `- [Component tokens](${SITE}/_core/component-tokens.json): tier-3 component tokens.`,
      `- [Pure DTCG 2025.10 tokens](${SITE}/_external/tokens/atlas-tokens.dtcg.json): interop-safe typed DTCG 2025.10 export, expressions pre-resolved, validated against the official schema in build and CI.`,
      `- [DTCG 2025.10 schema](${SITE}/_core/schemas/dtcg-2025.10.json) and [validator](${SITE}/_core/build/dtcg-schema.mjs): the vendored official schema and zero-dependency validator.`,
      `- [High-contrast overrides](${SITE}/_core/contrast-high.json): data-contrast="high" values in light and dark.`,
      `- [Agent interaction patterns](${SITE}/_core/agent-interaction.json): generating, streaming, confirmation and empty, loading and error states.`,
      `- [Platform exports](${SITE}/_external/platforms/MANIFEST.json): Swift, Kotlin, Dart, React Native, email, embedded and voice tokens, 116 native component contracts and six starter primitives per native platform, desktop guidance, embedded notes, voice patterns and the resolved JSON; the manifest names every file.`,
      `- [Validator](${SITE}/_core/build/validate.mjs): zero-dependency contract validator CLI and export.`,
      `- [MCP server](${SITE}/_core/mcp/server.mjs) and [manifest](${SITE}/_core/mcp/manifest.json): Model Context Protocol server with tools, resources and prompts for components, tokens, contracts, rules and HTML validation; hosted at ${SITE}/mcp (Streamable HTTP, no install) and locally over stdio with node _core/mcp/server.mjs.`,
      `- [Components kit](${SITE}/dist/atlas-design-${version}.zip): offline copy with every component rendered.`,
      `- [Feedback cues](${SITE}/_core/feedback.json): haptic patterns and opt-in audio cues (atlas.feedback/1).`,
      `- [Sitemap](${SITE}/sitemap.xml) and [robots.txt](${SITE}/robots.txt)`,
      '',
      'Telemetry: off by default. `Atlas.telemetry` sends nothing until a product calls `Atlas.telemetry.enable(endpoint)` with its own endpoint; aggregate events only, no personal data.',
      '',
      '## Guides',
      '',
      guideLines,
      '',
      '## Foundations',
      '',
      foundLines,
      '',
      '## Components by group',
      '',
      groupLines,
      '',
    ].join('\n'));
    const FULL = ['overview', 'components', 'tokens', 'accessibility', 'governance', 'platforms'];
    out['ai/llms-full.txt'] = asciiLlms(tidy(`# Atlas Design ${version}, full documentation\n\n${FULL.map((f) => (docsOut[f] || '').replace(/^<!--[^\n]*-->\n/, '').trim()).join('\n\n---\n\n')}\n`));
    out['ai/robots.txt'] = [
      '# Atlas Design documentation: every page is public and AI crawlers are welcome.',
      'User-agent: *',
      'Allow: /',
      '',
      '# AI crawlers, named so an allowlist-based crawler reads the intent.',
      ...['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'anthropic-ai', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'cohere-ai', 'meta-externalagent'].flatMap((a) => [`User-agent: ${a}`, 'Allow: /', '']),
      `Sitemap: ${SITE}/sitemap.xml`,
      '',
    ].join('\n');
    const route = (u) => `  <url><loc>${xml(u)}</loc><lastmod>${latest.date}</lastmod></url>`;
    const urls = [SITE + '/', ...['foundations', 'components', 'get-started'].map((id) => `${SITE}/#${id}`), ...G.pages.guides.filter((p) => p.id !== 'overview').map((p) => `${SITE}/#${p.id}`), ...G.pages.foundations.map((p) => `${SITE}/#${p.id}`), ...specs.map((s) => `${SITE}/#c/${s.name}`)];
    out['ai/sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(route).join('\n')}\n</urlset>\n`;
    out['_redirects'] = [
      '# Atlas Design: AI and crawler files live under ai/ and stay served at the root URLs crawlers fetch.',
      '/robots.txt /ai/robots.txt 200',
      '/sitemap.xml /ai/sitemap.xml 200',
      '/llms.txt /ai/llms.txt 200',
      '/llms-full.txt /ai/llms-full.txt 200',
      '',
    ].join('\n');
    // Cloudflare _headers: a page on another site that links atlas.css loads its fonts cross-origin when
    // /_core/*, /_external/* and /ai/* send Access-Control-Allow-Origin: *, and every published
    // version-pinned /v<version>/_core/* tree is cached as immutable because it never changes.
    const pinned = fs.readdirSync(ROOT, { withFileTypes: true })
      .filter((e) => e.isDirectory() && /^v\d+(?:\.\d+)+$/.test(e.name))
      .map((e) => e.name);
    if (!pinned.includes(`v${version}`)) pinned.push(`v${version}`);
    pinned.sort((a, b) => cmpVersion(a.slice(1), b.slice(1)));
    out['_headers'] = [
      '# Atlas Design: cross-origin access for the kit files a page on another site links, and immutable caching for version-pinned asset URLs.',
      '/_core/*',
      '  Access-Control-Allow-Origin: *',
      '/_external/*',
      '  Access-Control-Allow-Origin: *',
      '/ai/*',
      '  Access-Control-Allow-Origin: *',
      '',
      ...pinned.flatMap((v) => [`/${v}/_core/*`, '  Access-Control-Allow-Origin: *', '  Cache-Control: public, max-age=31536000, immutable', '']),
    ].join('\n');
  }

  {
    const tokMd = docsOut.tokens || '';
    // The dedicated Deprecated aliases table restates deprecated tokens on purpose; the main value tables are unique per token.
    const tokMdMain = tokMd.replace(/^## Deprecated aliases[\s\S]*?(?=^## |(?![\s\S]))/m, '');
    const names = [...tokMdMain.matchAll(/^\| `(--atlas-[\w-]+)` \|/gm)].map((m) => m[1]);
    const counts = new Map();
    for (const n of names) counts.set(n, (counts.get(n) || 0) + 1);
    const dups = [...counts.entries()].filter(([, c]) => c > 1).map(([n]) => n);
    if (dups.length) fail(`tokens document: token rows appear more than once: ${dups.join(', ')}.`);
    const seen = new Set(names);
    const expected = [...tokens.filter((t) => !(t.layer === 'primitive' && t.type === 'color')).map((t) => t.cssVar), ...componentTokens.map((t) => t.cssVar)];
    const missing = expected.filter((v) => !seen.has(v));
    if (missing.length) fail(`tokens document: tokens missing from the tables: ${missing.join(', ')}.`);
  }

  // Every markdown table row closes its pipe: the generated documents and the hand-written audits alike.
  {
    const mdFiles = Object.fromEntries(Object.entries(docsOut).map(([f, txt]) => [`document ${f}`, txt]));
    for (const f of ['_core/docs/semantic-audit.md', '_core/docs/primitive-audit.md', '_core/docs/css-audit.md']) if (exists(f)) mdFiles[f] = read(f);
    for (const [f, txt] of Object.entries(mdFiles)) {
      const bad = txt.split('\n').map((l, i) => [l, i + 1]).filter(([l]) => /^\s*\|/.test(l) && !/\|\s*$/.test(l));
      if (bad.length) fail(`${f}: ${bad.length} table row(s) do not end with a pipe (first at line ${bad[0][1]}).`);
    }
  }

  // Platform token exports.
  for (const [p, t] of Object.entries(PLAT.files)) out[p] = t;

  checkMachineContract(out);

  return out;
}
