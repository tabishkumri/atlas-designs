// ==========================================================================
// Atlas Design MCP server core (zero dependencies).
// Data loading, token resolution, the tools, resources and prompts that
// _core/mcp/server.mjs exposes over the Model Context Protocol (stdio).
// ==========================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateHtml, loadContracts } from '../build/validate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(HERE, '..', '..');
export const SERVER_NAME = 'atlas-design';
export const SITE_URL = 'https://atlas-designs.tabish-kumri.workers.dev';

export class McpToolError extends Error {}

const readText = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const readJson = (root, rel) => JSON.parse(readText(root, rel));
const titleCase = (s) => { const x = String(s).replace(/-/g, ' ').trim(); return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
const cut = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026' : s; };
const clone = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- DTCG token loading and resolution
function walkTokens(tree, basePath, out) {
  for (const [k, v] of Object.entries(tree || {})) {
    if (k.startsWith('$')) continue;
    if (v && typeof v === 'object' && !Array.isArray(v) && '$value' in v) {
      const ext = (v.$extensions && v.$extensions.atlas) || {};
      out.push({
        path: [...basePath, k].join('.'),
        type: v.$type || 'string',
        value: v.$value,
        description: v.$description || '',
        modes: ext.modes && typeof ext.modes === 'object' ? ext.modes : null,
        cssVar: ext.cssVar || null,
        expression: ext.expression && ext.expression.formula ? ext.expression.formula : null,
        status: ext.status || (v.$deprecated ? 'deprecated' : 'stable'),
        deprecated: !!v.$deprecated,
      });
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      walkTokens(v, [...basePath, k], out);
    }
  }
}

function hexByte(x) { return Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0'); }
function formatTyped(type, raw) {
  if (raw == null) return '';
  if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') return String(raw);
  if (Array.isArray(raw)) {
    if (type === 'fontFamily') return raw.map((x) => (/\s/.test(String(x)) ? `"${x}"` : x)).join(', ');
    if (type === 'cubicBezier') return `cubic-bezier(${raw.join(', ')})`;
    if (type === 'shadow') return raw.map((x) => formatTyped('shadow', x)).join(', ');
    return raw.join(', ');
  }
  if (typeof raw === 'object') {
    if (type === 'color' && Array.isArray(raw.components)) {
      const hex = raw.hex || `#${raw.components.map(hexByte).join('')}`;
      if (raw.alpha !== undefined && raw.alpha < 1) return `rgba(${raw.components.map((c) => Math.round(c * 255)).join(', ')}, ${+Number(raw.alpha).toFixed(3)})`;
      return hex.toLowerCase();
    }
    if ((type === 'dimension' || type === 'duration') && 'value' in raw && 'unit' in raw) return `${raw.value}${raw.unit}`;
    if (type === 'shadow' && 'offsetX' in raw) {
      const spread = raw.spread === undefined ? '0px' : formatTyped('dimension', raw.spread);
      return `${formatTyped('dimension', raw.offsetX)} ${formatTyped('dimension', raw.offsetY)} ${formatTyped('dimension', raw.blur)} ${spread} ${formatTyped('color', raw.color)}`;
    }
    if ('value' in raw && 'unit' in raw) return `${raw.value}${raw.unit}`;
  }
  return JSON.stringify(raw);
}

function makeResolver(tokensByPath, tokensByVar) {
  function tokenForRef(ref) {
    const p = ref.startsWith('--atlas-') ? tokensByVar.get(ref) : tokensByPath.get(ref);
    return p || null;
  }
  function resolvePath(p, mode, depth = 0) {
    if (depth > 24) return '(cycle)';
    const t = tokensByPath.get(p);
    if (!t) return null;
    let raw = mode && t.modes && t.modes[mode] !== undefined ? t.modes[mode] : t.value;
    if (typeof raw === 'string') {
      const m = raw.trim().match(/^\{([^{}]+)\}$/);
      if (m) return resolvePath(m[1], mode, depth + 1);
    }
    return formatTyped(t.type, raw);
  }
  function valueOf(t, mode) {
    if (!t) return '';
    if (t.layer === 'component') {
      const m = String(t.rawValue || '').trim().match(/^\{([^{}]+)\}$/);
      return m ? (resolvePath(m[1], null) ?? String(t.rawValue)) : String(t.rawValue || '');
    }
    if (t.expression) {
      const formula = t.expression.replace(/\{([^{}]+)\}/g, (all, ref) => {
        const r = resolvePath(ref, mode);
        return r == null ? all : r;
      });
      return `calc(${formula})`;
    }
    return resolvePath(t.path, mode) ?? '';
  }
  return { valueOf, resolvePath, tokenForRef };
}

function flattenComponentTokens(tree) {
  const out = [];
  const walk = (node, component, trail) => {
    for (const [k, v] of Object.entries(node || {})) {
      if (k.startsWith('$') || !v || typeof v !== 'object') continue;
      if ('$value' in v) {
        const ext = (v.$extensions && v.$extensions.atlas) || {};
        out.push({
          path: ['component', component, ...trail, k].join('.'),
          cssVar: ext.cssVar || null,
          layer: 'component',
          component,
          type: v.$type || 'string',
          rawValue: v.$value,
          description: v.$description || '',
          status: v.$deprecated ? 'deprecated' : 'stable',
          deprecated: !!v.$deprecated,
        });
      } else walk(v, component, [...trail, k]);
    }
  };
  for (const [component, node] of Object.entries(tree || {})) if (!component.startsWith('$')) walk(node, component, []);
  return out;
}

// ---------------------------------------------------------------- tools
const EMPTY_SCHEMA = { type: 'object', properties: {}, additionalProperties: false };

export const MCP_TOOLS = [
  {
    name: 'atlas_info',
    description: 'Atlas Design at a glance: version, counts, files, asset URLs and the recommended workflow for building UI with Atlas.',
    inputSchema: EMPTY_SCHEMA,
  },
  {
    name: 'atlas_search',
    description: 'Search Atlas Design components, tokens, rules and guides by words or a plain question ("how do I install atlas", "show a sidebar"). Ignores filler words and generic verbs, matches whole words and their prefixes, corrects a misspelled word to the closest component or page name (buton, datpicker), expands common aliases (a11y, dropdown, modal, sidebar, dark mode, accessible, script tag, install) and ranks name matches first. A CSS class name (atlas-dialog__title) is looked up as a class: the owning component ranks first and only strong matches come back (components owning the class or another class with the same base), 10 by default, pass limit for more. Returns ranked matches with the tool to call next, a group row (kind "group") when a word names a component group, and a hint when the question is about getting started, counts, tokens, page building, names a component group, or has no matches.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words to search for, such as "date picker" or "focus ring".' },
        kind: { type: 'string', enum: ['all', 'component', 'token', 'rule', 'page'], default: 'all', description: 'Restrict the search to one kind of item.' },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_list_components',
    description: 'List Atlas components and foundations (name, group, status, summary, when to use). Filter by group or words.',
    inputSchema: {
      type: 'object',
      properties: {
        group: { type: 'string', description: 'A group id from groups in the response, such as forms.' },
        query: { type: 'string', description: 'Words matching the name or description.' },
        type: { type: 'string', enum: ['component', 'foundation'], description: 'Only components, or only foundations (text and layout helpers).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_get_component',
    description: 'Read one Atlas component in full: description, do\'s and don\'ts, AI usage hints, anatomy, variants, states, accessibility, keyboard, events, tokens, its CSS classes, CSS section and JS enhancer, every example and the full machine contract. Pass name for one component, or names (up to 20) to read several in one call; an unknown name in names comes back as an entry with its error instead of failing the batch.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Component name, such as button, text-field or date-picker.' },
        names: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 20, description: 'Several component names to read in one call (up to 20).' },
      },
      anyOf: [{ required: ['name'] }, { required: ['names'] }],
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_list_tokens',
    description: 'List Atlas tokens (primitive, semantic and component) with CSS variable, type, description and default value. Filter by layer, type or words.',
    inputSchema: {
      type: 'object',
      properties: {
        layer: { type: 'string', enum: ['primitive', 'semantic', 'component'] },
        query: { type: 'string', description: 'Words matching the token name or description.' },
        type: { type: 'string', enum: ['color', 'dimension', 'fontFamily', 'fontWeight', 'number', 'duration', 'cubicBezier', 'shadow'], description: 'Token type: color, dimension, fontFamily, fontWeight, number, duration, cubicBezier or shadow.' },
        limit: { type: 'integer', minimum: 1, maximum: 200, default: 50 },
        offset: { type: 'integer', minimum: 0, default: 0 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_get_token',
    description: 'Read one Atlas token: CSS variable or DTCG path, description, resolved value in the default and every defined mode (dark, compact, spacious, reduced), alias target and the components that use it.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'CSS variable (--atlas-color-bg-surface) or DTCG path (color.bg.surface / color.action.primary.bg).' },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_get_foundation',
    description: 'Read a foundation or guide page: colours, typography, spacing, density, radius, borders, elevation, layers, motion, feedback, layout, sizes, accessibility or overview, with its tokens.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Page id or title, such as colors, type, spacing, density, accessibility, borders.' },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_get_rules',
    description: 'Read the Atlas usage rules, accessibility guidance, browser floor and the step-by-step workflow for producing valid Atlas markup.',
    inputSchema: {
      type: 'object',
      properties: {
        section: { type: 'string', enum: ['all', 'rules', 'accessibility', 'browsers', 'contrast', 'workflow'], default: 'all' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_scaffold_page',
    description: 'Return a complete, contract-valid Atlas page for a list of components: the skip link, header, main and footer landmarks, the exact head tags, the html attributes (comfortable density by default), each component canonical example markup with stable ids, the tokens it uses, its accessibility notes and the validation result for the whole page. Paste it into a project as it is; with the default assets "link" the version-pinned asset URLs make it work from any folder.',
    inputSchema: {
      type: 'object',
      properties: {
        components: { type: 'array', items: { type: 'string' }, minItems: 1, description: 'Component names in the order they should appear, such as [page-header, text-field, button].' },
        title: { type: 'string', description: 'Page title used for the title element and the main heading.' },
        theme: { type: 'string', enum: ['auto', 'light', 'dark'], default: 'auto' },
        density: { type: 'string', enum: ['comfortable', 'spacious', 'compact'], default: 'comfortable', description: 'Page density; comfortable unless you ask for spacious or compact.' },
        assets: { type: 'string', enum: ['link', 'local'], default: 'link', description: 'link (default): version-pinned full URLs to atlas.css and atlas.js on the live site, so the page opens from any folder; local: relative _core/ paths for a project that copies the kit.' },
      },
      required: ['components'],
      additionalProperties: false,
    },
  },
  {
    name: 'atlas_validate_html',
    description: 'Validate HTML against the Atlas component contracts and stylesheet classes. Returns ok, error count and each error with line, code, component, message and expected value. Use it before returning Atlas markup.',
    inputSchema: {
      type: 'object',
      properties: {
        html: { type: 'string', description: 'The HTML markup to validate.' },
        demoHandlers: { type: 'boolean', default: false, description: 'Allow the documentation demo inline handlers (return false).' },
      },
      required: ['html'],
      additionalProperties: false,
    },
  },
];

// Every tool is a read: it answers from the bundled data and writes nothing, so clients may
// call it without asking. MCP 2025-06-18 tool annotations.
const TOOL_TITLES = {
  atlas_info: 'Atlas overview',
  atlas_search: 'Search Atlas',
  atlas_list_components: 'List components',
  atlas_get_component: 'Get component',
  atlas_list_tokens: 'List tokens',
  atlas_get_token: 'Get token',
  atlas_get_foundation: 'Get foundation',
  atlas_get_rules: 'Get rules',
  atlas_scaffold_page: 'Scaffold page',
  atlas_validate_html: 'Validate HTML',
};
for (const t of MCP_TOOLS) {
  t.title = TOOL_TITLES[t.name] || t.name;
  t.annotations = { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
}

export const MCP_PROMPTS = [
  {
    name: 'use_atlas',
    description: 'Workflow prompt: build UI with Atlas Design using the Atlas MCP tools.',
    arguments: [{ name: 'task', description: 'What to build, optional.', required: false }],
  },
  {
    name: 'atlas_component_reference',
    description: 'Workflow prompt: get a component, its rules and examples before writing its markup.',
    arguments: [{ name: 'component', description: 'Component name, such as button or dialog.', required: true }],
  },
];

const WORKFLOW = [
  'Search with atlas_search or list with atlas_list_components; read the chosen component in full with atlas_get_component.',
  'Write HTML with Atlas classes, data-* attributes and semantic tokens only; copy the canonical example and change text, values and ids.',
  'Use atlas_list_tokens and atlas_get_token for any colour, spacing, size, radius, shadow, motion or component token; never hard-code a value.',
  'Read atlas_get_rules for the rules, accessibility guidance and browser floor, and atlas_get_foundation for a foundation page.',
  'Run atlas_validate_html on the finished markup and fix every reported error before returning it.',
];

const PAGE_TOKEN_PATTERNS = {
  scales: [/^--atlas-p-color-/],
  colors: [/^--atlas-color-/],
  type: [/^--atlas-typography-/, /^--atlas-(font-|leading-|tracking-)/],
  space: [/^--atlas-space-/, /^--atlas-density-space-/, /^--atlas-density-gap-/, /^--atlas-density-row-height/],
  density: [/^--atlas-density-/],
  radius: [/^--atlas-radius-/],
  borders: [/^--atlas-border-/, /^--atlas-focus-/],
  elevation: [/^--atlas-elevation-/, /^--atlas-shadow-/],
  layers: [/^--atlas-layer-/],
  motion: [/^--atlas-motion-/, /^--atlas-easing-/, /^--atlas-duration-/],
  feedback: [/^--atlas-haptic-/, /^--atlas-audio-/],
  layout: [/^--atlas-container-/, /^--atlas-layout-/, /^--atlas-size-(480|640|768|1024|1280|1536|68ch)$/],
  other: [/^--atlas-size-/, /^--atlas-opacity-/],
};

const PAGE_ALIASES = {
  color: 'colors', colours: 'colors', palette: 'scales', typography: 'type', font: 'type', fonts: 'type',
  spacing: 'space', 'border-radius': 'radius', corners: 'radius', shadows: 'elevation', shadow: 'elevation',
  z: 'layers', stacking: 'layers', animation: 'motion', animations: 'motion', transitions: 'motion',
  haptics: 'feedback', audio: 'feedback', breakpoints: 'layout', sizes: 'other', opacity: 'other',
  a11y: 'accessibility', wcag: 'accessibility', rules: 'overview',
};

const ID_REF_ATTRS = new Set(['for', 'list', 'form', 'headers', 'commandfor', 'popovertarget', 'anchor', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-details', 'aria-errormessage', 'aria-flowto', 'itemref', 'data-atlas-context-menu', 'data-atlas-hover-card', 'data-atlas-lightbox', 'data-atlas-tour-start', 'data-atlas-value']);
function remapIds(markup, remap) {
  const mapTokens = (val, hash) => val.split(/(\s+)/).map((tok) => {
    const pre = hash && tok.startsWith('#') ? '#' : '';
    const id = pre ? tok.slice(1) : tok;
    return remap.has(id) ? pre + remap.get(id) : tok;
  }).join('');
  let out = markup.replace(/\b([a-zA-Z_:][-a-zA-Z0-9_:.]*)="([^"]*)"/g, function (all, attr, val) {
    const a = attr.toLowerCase();
    if (a === 'id') return remap.has(val) ? 'id="' + remap.get(val) + '"' : all;
    if (ID_REF_ATTRS.has(a)) return attr + '="' + mapTokens(val, false) + '"';
    if (a === 'href' || a.startsWith('data-atlas-')) return attr + '="' + mapTokens(val, true) + '"';
    return all;
  });
  out = out.replace(/getElementById\((['"])([^'"]+)\1\)/g, function (all, q, id) { return remap.has(id) ? 'getElementById(' + q + remap.get(id) + q + ')' : all; });
  out = out.replace(/querySelector(?:All)?\((['"])#([A-Za-z][\w-]*)\1\)/g, function (all, q, id) { return remap.has(id) ? all.replace('#' + id, '#' + remap.get(id)) : all; });
  return out;
}

function editDistance(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export async function createAtlasMcp(root = DEFAULT_ROOT, opts = {}) {
  // vfs: an optional Map of repo-relative path -> file text. The hosted worker passes one so the
  // core reads the files the site already serves instead of the local filesystem.
  const vfs = opts && opts.vfs ? opts.vfs : null;
  const text = (rel) => {
    if (vfs) {
      if (!vfs.has(rel)) throw new Error(`Atlas MCP: ${rel} is missing from the asset map`);
      return vfs.get(rel);
    }
    return fs.readFileSync(path.join(root, rel), 'utf8');
  };
  const json = (rel) => JSON.parse(text(rel));
  const dataSrc = text('_core/atlas.data.js');
  const marker = 'window.ATLAS_DATA = ';
  const at = dataSrc.indexOf(marker);
  if (at < 0) throw new Error('_core/atlas.data.js: window.ATLAS_DATA not found');
  const D = JSON.parse(dataSrc.slice(at + marker.length).trim().replace(/;\s*$/, ''));
  const manifest = json('_core/mcp/manifest.json');
  const contracts = vfs
    ? await loadContracts(new Map([...vfs].filter(([k]) => /^_core\/contracts\/[a-z0-9-]+\.json$/.test(k)).map(([k, v]) => [k.slice('_core/contracts/'.length), v])))
    : await loadContracts(path.join(root, '_core', 'contracts'));
  const cssText = text('_core/atlas.css');
  const cssClasses = new Set([...cssText.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(atlas-[a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
  // Classes of each component's own CSS section (atlas.css header "N. Component: <name> (<group>)").
  const componentClassMap = (() => {
    const map = new Map();
    const re = /\/\* =+\n\s+\d+\. Component: ([a-z0-9-]+) \([^)]*\)\n\s+=+ \*\//g;
    const marks = [];
    let m;
    while ((m = re.exec(cssText))) marks.push({ name: m[1], start: m.index });
    marks.forEach((mk, i) => {
      const body = cssText.slice(mk.start, i + 1 < marks.length ? marks[i + 1].start : cssText.length).replace(/\/\*[\s\S]*?\*\//g, ' ');
      map.set(mk.name, [...new Set([...body.matchAll(/\.(atlas-[a-zA-Z0-9_-]+)/g)].map((x) => x[1]))].sort());
    });
    return map;
  })();
  // A CSS class name maps to its owning component (its own prefix wins when a section also styles another component's class).
  const classOwner = (() => {
    const owners = new Map();
    for (const [comp, list] of componentClassMap) for (const c of list) {
      if (!owners.has(c)) owners.set(c, []);
      owners.get(c).push(comp);
    }
    for (const [c, list] of owners) list.sort((a, b) => {
      const own = (n) => (c === 'atlas-' + n || c.startsWith('atlas-' + n + '__') || c.startsWith('atlas-' + n + '--')) ? 0 : 1;
      return own(a) - own(b) || a.localeCompare(b);
    });
    return owners;
  })();

  // Tokens: primitives and semantics from DTCG JSON, component tokens from component-tokens.json.
  const prim = json('_core/primitives.json');
  const sem = json('_core/semantics.json');
  const baseTokens = [];
  walkTokens(prim, [], baseTokens);
  const primCount = baseTokens.length;
  walkTokens(sem, [], baseTokens);
  walkTokens(json('_core/feedback.json'), [], baseTokens);
  for (const t of baseTokens) t.layer = baseTokens.indexOf(t) < primCount ? 'primitive' : 'semantic';
  const compTokens = flattenComponentTokens(json('_core/component-tokens.json'));
  const allTokens = [...baseTokens, ...compTokens];
  const tokensByPath = new Map(allTokens.filter((t) => t.path).map((t) => [t.path, t]));
  const tokensByVar = new Map(allTokens.filter((t) => t.cssVar).map((t) => [t.cssVar, t]));
  const resolver = makeResolver(tokensByPath, tokensByVar);
  // Component tokens resolve their DTCG alias to the semantic token.
  for (const t of compTokens) {
    const m = String(t.rawValue || '').trim().match(/^\{([^{}]+)\}$/);
    t.refersTo = m && tokensByPath.get(m[1]) ? tokensByPath.get(m[1]).cssVar || m[1] : null;
  }
  const usedBy = new Map();
  for (const s of D.specs) for (const v of s.tokens || []) { if (!usedBy.has(v)) usedBy.set(v, []); const list = usedBy.get(v); if (!list.includes(s.name)) list.push(s.name); }
  for (const t of compTokens) if (t.component && Number.isInteger(t.component.charCodeAt(0))) { /* noop */ }
  const knownTokenVars = new Set(allTokens.map((t) => t.cssVar).filter(Boolean));
  const nonTokenRefs = new Map();
  for (const s of D.specs) for (const v of s.tokens || []) if (v.startsWith('--') && !knownTokenVars.has(v)) {
    if (!nonTokenRefs.has(v)) nonTokenRefs.set(v, []);
    if (!nonTokenRefs.get(v).includes(s.name)) nonTokenRefs.get(v).push(s.name);
  }
  const cssVarFallbacks = (() => {
    const map = new Map();
    let i = 0;
    while ((i = cssText.indexOf('var(', i)) >= 0) {
      let j = i + 4;
      while (j < cssText.length && /\s/.test(cssText[j])) j++;
      const start = j;
      while (j < cssText.length && /[-\w]/.test(cssText[j])) j++;
      const vname = cssText.slice(start, j);
      while (j < cssText.length && /\s/.test(cssText[j])) j++;
      if (cssText[j] === ',') {
        let k = j + 1, depth = 1, str = '', q = null;
        for (; k < cssText.length; k++) {
          const ch = cssText[k];
          if (q) { if (ch === q && cssText[k - 1] !== '\\') q = null; str += ch; continue; }
          if (ch === '"' || ch === "'") { q = ch; str += ch; continue; }
          if (ch === '(') depth++;
          if (ch === ')') { depth--; if (depth === 0) break; }
          str += ch;
        }
        const fb = str.trim();
        if (fb && !map.has(vname)) map.set(vname, fb);
      }
      i += 4;
    }
    return map;
  })();

  const specsByName = new Map(D.specs.map((s) => [s.name, s]));
  const groupLabels = new Map((D.groups || []).map(([id, label]) => [id, label]));
  const pages = [...(D.guides.pages.guides || []), ...(D.guides.pages.foundations || [])];
  const pagesById = new Map(pages.map((p) => [p.id, p]));
  const foundationIds = new Set((D.guides.pages.foundations || []).map((p) => p.id));
  const guideIds = new Set((D.guides.pages.guides || []).map((p) => p.id));

  const version = (() => { const m = text('_core/atlas.js').match(/^const version = '([^']+)';$/m); return m ? m[1] : manifest.version; })();

  // ---------------------------------------------------------------- search index
  const SEARCH_ALIASES = {
    a11y: ['accessibility'],
    dropdown: ['select', 'combobox'],
    autocomplete: ['combobox'],
    typeahead: ['combobox'],
    modal: ['dialog'],
    popup: ['dialog', 'popover'],
    snackbar: ['toast'],
    hamburger: ['sidenav', 'drawer'],
    sidebar: ['sidenav'],
    responsive: ['layout', 'breakpoints'],
    heading: ['typography'],
    headings: ['typography'],
    grid: ['layout'],
    dark: ['colors'],
    light: ['colors'],
    theme: ['colors'],
    themes: ['colors'],
    contrast: ['accessibility'],
    ring: ['borders'],
    loading: ['spinner'],
    install: ['overview'],
    setup: ['overview'],
    quickstart: ['overview'],
    stylesheet: ['overview'],
    stylesheets: ['overview'],
    accessible: ['accessibility'],
    accessibly: ['accessibility'],
    docs: ['overview'],
    documentation: ['overview'],
    script: ['overview'],
    scripts: ['overview'],
    import: ['overview'],
    importing: ['overview'],
    include: ['overview'],
    including: ['overview'],
    cdn: ['overview'],
  };
  // Function words carry no subject: dropped when the query has other words, so "how do I add atlas to my project" searches "add atlas project".
  const STOPWORDS = new Set(['a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'am', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'it', 'its', 'this', 'that', 'these', 'those', 'how', 'what', 'when', 'where', 'which', 'who', 'why', 'to', 'do', 'does', 'did', 'can', 'could', 'should', 'would', 'will', 'of', 'for', 'in', 'on', 'at', 'by', 'with', 'and', 'or', 'from', 'as', 'about', 'into', 'vs', 'versus', 'please', 'some', 'any', 'there', 'here', 'if', 'then', 'so', 'not', 'no', 'build', 'make', 'create', 'creating', 'render', 'get', 'getting', 'want', 'need', 'put', 'give', 'use', 'using', 'many', 'page', 'pages']);
  const componentText = (s) => {
    const a11y = s.a11y || {};
    return [
      s.name, s.description, s.ai && s.ai.whenToUse, s.ai && s.ai.whenNotToUse,
      ...((s.ai && s.ai.usageHints) || []), ...((s.ai && s.ai.commonMistakes) || []),
      ...((s.doDont && s.doDont.do) || []), ...((s.doDont && s.doDont.dont) || []), ...(s.related || []),
      a11y.pattern, a11y.minTarget, ...(a11y.roles || []), ...(a11y.aria || []), ...(a11y.notes || []), ...(a11y.wcag || []),
      ...(s.keyboard || []).flatMap((k) => [k.keys, k.action]),
      ...(s.events || []).map((e) => e.name),
      ...(s.anatomy || []).flatMap((a) => [a.part, a.selector]),
      ...(s.states || []).map((x) => x.name),
      Object.keys(s.variants || {}),
      ...((s.api && s.api.attributes) || []), ...((s.api && s.api.methods) || []), ...((s.api && s.api.cssHooks) || []),
      ...(componentClassMap.get(s.cssSection) || []),
    ].filter(Boolean).join(' ').toLowerCase();
  };
  const searchDocs = [];
  for (const s of D.specs) {
    searchDocs.push({
      kind: s.type === 'foundation' ? 'page' : 'component', id: s.name, title: titleCase(s.name),
      description: s.description || (s.ai && s.ai.whenToUse) || '',
      groupLabel: groupLabels.get(s.group) || '',
      route: `${SITE_URL}/#c/${s.name}`,
      text: componentText(s),
    });
  }
  for (const p of pages) searchDocs.push({ kind: 'page', id: p.id, title: p.title, description: p.lead || '', route: `${SITE_URL}/#${p.id}`, text: [p.id, p.title, p.lead].join(' ').toLowerCase() });
  (D.guides.rules || []).forEach((r, i) => searchDocs.push({ kind: 'rule', id: `rule-${i + 1}`, title: `Rule ${i + 1}`, description: r, route: `${SITE_URL}/#accessibility`, text: String(r).toLowerCase() }));
  (D.guides.accessibility || []).forEach((r, i) => searchDocs.push({ kind: 'rule', id: `accessibility-${i + 1}`, title: r.title || `Accessibility ${i + 1}`, description: r.text || '', route: `${SITE_URL}/#accessibility`, text: [r.title, r.text].join(' ').toLowerCase() }));
  for (const t of allTokens) searchDocs.push({ kind: 'token', id: t.cssVar || t.path, title: t.cssVar || t.path, description: t.description, route: null, text: [t.cssVar, t.path, t.type, t.description].filter(Boolean).join(' ').toLowerCase() });

  // 2 = the query word is a whole word in the text (a plural s counts), 1 = it is the start of a longer word, 0 = no match.
  // Substrings inside a longer word do not count: "aria" does not match "variable", "form" does not match "format".
  function hitIn(hay, w) {
    if (!hay || !w) return 0;
    let i = 0, prefix = false;
    while ((i = hay.indexOf(w, i)) >= 0) {
      const before = i === 0 ? '' : hay[i - 1];
      if (!before || !/[a-z0-9]/.test(before)) {
        const after = hay[i + w.length] || '';
        const plural = after === 's' && (!hay[i + w.length + 1] || !/[a-z0-9]/.test(hay[i + w.length + 1]));
        if (!after || !/[a-z0-9]/.test(after) || plural) return 2;
        if (w.length >= 3) prefix = true;
      }
      i += 1;
    }
    return prefix ? 1 : 0;
  }

  const squash = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // Typo tolerance: a word matching nothing is corrected to the closest component or page word
  // (buton -> button, datpicker -> datepicker, feild -> field).
  const FUZZY_WORDS = (() => {
    const set = new Set();
    for (const s of D.specs) { if (squash(s.name).length >= 4) set.add(squash(s.name)); for (const part of String(s.name).split('-')) if (part.length >= 3) set.add(part.toLowerCase()); }
    for (const pg of pages) { if (squash(pg.id).length >= 4) set.add(squash(pg.id)); for (const part of String(pg.id).split('-')) if (part.length >= 3) set.add(part.toLowerCase()); }
    return [...set];
  })();
  function isTransposition(a, b) {
    if (a.length !== b.length) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (i >= a.length - 1) return false;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  function nearWord(a, b) {
    const x = String(a || '').toLowerCase(), y = String(b || '').toLowerCase();
    if (!x || !y) return false;
    if (x === y || squash(x) === squash(y)) return true;
    const d = editDistance(x, y);
    if (d <= 1) return true;
    if (Math.min(x.length, y.length) >= 8 && d === 2) return true;
    if (d === 2 && isTransposition(x, y)) return true;
    const sx = squash(x), sy = squash(y);
    if ((sx !== x || sy !== y) && Math.min(sx.length, sy.length) >= 5 && editDistance(sx, sy) <= 1) return true;
    return false;
  }
  function scoreDoc(doc, groups, phrase) {
    let score = 0, all = true;
    const title = String(doc.title || '').toLowerCase();
    const id = String(doc.id || '').toLowerCase();
    const desc = String(doc.description || '').toLowerCase();
    const text = String(doc.text || '').toLowerCase();
    const groupLabel = String(doc.groupLabel || '').toLowerCase();
    if (phrase && (title.replace(/[^a-z0-9]+/g, ' ').trim() === phrase || id.replace(/[^a-z0-9]+/g, ' ').trim() === phrase)) score += 45;
    for (const group of groups) {
      let best = 0;
      for (const w of group) {
        if (doc.kind === 'token' && (w === 'component' || w === 'components')) { all = false; continue; }
        let hit = 0;
        const th = hitIn(title, w), ih = hitIn(id, w), dh = hitIn(desc, w), xh = hitIn(text, w);
        if (title === w || id === w || (w.length >= 4 && (squash(title) === squash(w) || squash(id) === squash(w)))) hit += 60;
        else if (th === 2 || ih === 2) hit += 28;
        else if (th === 1 || ih === 1) hit += 6;
        if (dh === 2) hit += 8; else if (dh === 1) hit += 2;
        if (groupLabel && hitIn(groupLabel, w)) hit += 8;
        if (xh === 2) hit += 2; else if (xh === 1) hit += 1;
        if (hit > best) best = hit;
      }
      if (!best) all = false;
      score += best;
    }
    if (score > 0) score += doc.kind === 'component' || doc.kind === 'page' ? 6 : doc.kind === 'rule' ? 2 : 0;
    return all ? score + 20 : (score > 0 && !all ? score : 0);
  }

  function info() {
    const c = D.registry.counts;
    return {
      name: SERVER_NAME, title: 'Atlas Design', version, live: `${SITE_URL}/`, repo: 'https://github.com/tabishkumri/atlas-designs',
      description: 'A general, industry-agnostic design system: one stylesheet, one script and one data file, with tokens, components, contracts and rules for pages that people and AI agents can read.',
      counts: c,
      assets: { stylesheet: '_core/atlas.css', brandOverrides: '_core/brands.css', script: '_core/atlas.js', data: '_core/atlas.data.js', contracts: '_core/contracts/', tokens: '_core/primitives.json, _core/semantics.json, _core/component-tokens.json', kit: `${SITE_URL}/dist/atlas-design-${version}.zip` },
      usage: 'Link _core/atlas.css and _core/brands.css and load _core/atlas.js in <head> without defer. Set data-theme, data-density and data-brand on <html>. Write Atlas classes and data-* attributes only.',
      tools: MCP_TOOLS.map((t) => t.name),
      workflow: WORKFLOW,
    };
  }

  // Class-name lookup: strong matches only. A component matches when it owns a queried class (exact)
  // or another class with the same base (atlas-button--primary for atlas-button); its own prefix ranks first.
  function classMatches(known) {
    const bases = new Set(known.map((c) => c.replace(/(__|--).*$/, '')));
    const byComp = new Map();
    for (const [cls, owners] of classOwner) {
      const exact = known.includes(cls);
      if (!exact && !bases.has(cls.replace(/(__|--).*$/, ''))) continue;
      for (const comp of owners) {
        let m = byComp.get(comp);
        if (!m) { m = { comp, exact: 0, strong: 0, own: 0, classes: [] }; byComp.set(comp, m); }
        if (exact) {
          m.exact += 1;
          m.classes.push(cls);
          if (cls === 'atlas-' + comp || cls.startsWith('atlas-' + comp + '__') || cls.startsWith('atlas-' + comp + '--')) m.own += 1;
        } else m.strong += 1;
      }
    }
    return [...byComp.values()].map((m) => ({
      ...m,
      score: 100 + (m.own ? 20 : 0) + m.exact * 4 + Math.min(m.strong, 6),
      classes: m.classes.sort((a, b) => (Number(b === 'atlas-' + m.comp) - Number(a === 'atlas-' + m.comp)) || a.length - b.length || a.localeCompare(b)),
    })).sort((a, b) => b.score - a.score || a.comp.localeCompare(b.comp));
  }

  const STARTER_HINT = 'To add Atlas to a project: link _core/atlas.css and _core/brands.css and load _core/atlas.js in <head> (no defer), then call atlas_info for the asset URLs and workflow, or atlas_scaffold_page({ components: [...] }) for a complete page.';
  function classSearch(query, kind, limit, knownClassWords) {
    const matches = classMatches(knownClassWords);
    const rows = matches.slice(0, limit).map((m) => {
      const s = specsByName.get(m.comp);
      return {
        kind: 'component', id: m.comp, title: titleCase(m.comp),
        description: cut((s && s.description) || '', 260),
        route: `${SITE_URL}/#c/${m.comp}`, score: m.score,
        matchedClasses: m.classes.slice(0, 8),
        next: `atlas_get_component({ name: "${m.comp}" })`,
      };
    });
    const out = { query, kind, total: matches.length, results: rows };
    const top = rows[0];
    if (top) {
      out.hint = `The CSS class ${knownClassWords[0]} belongs to the ${top.id} component: call atlas_get_component({ name: "${top.id}" }) for its classes, examples and contract.`;
      if (matches.length > rows.length) out.hint += ` ${matches.length} strong matches in all; pass limit to see the rest.`;
    } else {
      out.hint = `No component owns the CSS class ${knownClassWords[0]}. Call atlas_list_components for every component or atlas_search with a component name.`;
    }
    return out;
  }

  function search(args) {
    const query = String(args.query || '').trim().toLowerCase();
    if (!query) throw new McpToolError('query is required');
    const kind = args.kind || 'all';
    const limit = Math.min(100, Math.max(1, Number(args.limit) || 20));
    const limitGiven = args.limit !== undefined && args.limit !== null;
    // A CSS class name (atlas-dialog__title, or dialog__title / button--primary) is a class lookup:
    // strong matches only, the owning component first, 10 unless limit is given.
    const classWords = kind === 'all' || kind === 'component'
      ? [...new Set(query.split(/[^a-z0-9_-]+/)
        .filter((w) => /^atlas-[a-z0-9]/.test(w) || (/^[a-z0-9-]+(__|--)[a-z0-9_-]+$/.test(w) && classOwner.has('atlas-' + w)))
        .map((w) => (w.startsWith('atlas-') ? w : 'atlas-' + w)))]
      : [];
    const knownClassWords = classWords.filter((w) => classOwner.has(w));
    const unknownClassWords = classWords.filter((w) => !classOwner.has(w));
    if (knownClassWords.length) return classSearch(query, kind, limitGiven ? limit : Math.min(limit, 10), knownClassWords);
    let searchQuery = query;
    for (const w of unknownClassWords) {
      const rest = w.slice(6);
      if (rest) searchQuery = searchQuery.split(w).join(rest); else searchQuery = searchQuery.split(w).join(' ');
    }
    const phrase = (searchQuery.trim() ? searchQuery : query).replace(/[^a-z0-9]+/g, ' ').trim();
    if (!phrase) return { query, kind, total: 0, results: [], hint: 'No matches. Call atlas_info for the overview and assets, atlas_list_components for every component, or atlas_get_rules for the rules and workflow.' };
    const rawWords = phrase.split(/\s+/).filter(Boolean);
    const contentWords = rawWords.filter((w) => !STOPWORDS.has(w));
    const words0 = contentWords.length ? contentWords : rawWords;
    const pool = searchDocs.filter((d) => kind === 'all' || d.kind === kind);
    const wordForms = (w) => [w, ...(w.length > 3 && w.endsWith('s') ? [w.slice(0, -1)] : [])];
    const anyHit = (w) => pool.some((d) => {
      const title = String(d.title || '').toLowerCase(), id = String(d.id || '').toLowerCase(), desc = String(d.description || '').toLowerCase(), text = String(d.text || '').toLowerCase();
      return wordForms(w).some((x) => hitIn(title, x) || hitIn(id, x) || hitIn(desc, x) || hitIn(text, x));
    });
    const corrections = [];
    const words = words0.map((w) => {
      if (w.length < 4 || SEARCH_ALIASES[w] || anyHit(w)) return w;
      let best = null;
      for (const v of FUZZY_WORDS) {
        if (!nearWord(w, v)) continue;
        const d = editDistance(squash(w), squash(v));
        if (!best || d < best.d || (d === best.d && v.length < best.v.length)) best = { v, d };
      }
      if (best) { corrections.push(w + ' -> ' + best.v); return best.v; }
      return w;
    });
    const groups = words.map((w) => [w, ...(w.length > 3 && w.endsWith('s') ? [w.slice(0, -1)] : []), ...(SEARCH_ALIASES[w] || [])]);
    const ask = (re) => re.test(query) || re.test(phrase);
    const mcpAsk = (kind === 'all' || kind === 'page') && ask(/\b(mcp|model context protocol|claude|cursor|windsurf|cline)\b/);
    const versionAsk = ask(/\b(version|changelog|change ?log|release notes|what'?s new|what is new|latest release)\b/);
    const doDontAsk = ask(/\bdos? and don'?ts?\b|\bdo'?s and don'?ts?\b/);
    const scaffoldAsk = (kind === 'all' || kind === 'page') && ask(/\bscaffold\b|\b(build|make|make me|create|generate|start) (a|me a) (whole |full |complete |starter )?page\b|\b(whole|full|complete|starter) page\b/);
    const validateAsk = ask(/\bvalidate(_html)?\b|\bcheck (my|this|the) (html|markup)\b|\bis (this|my) (html|markup) valid\b/);
    const listAsk = ask(/\ball (components|specs)\b|\blist (all )?(the )?components\b|\bcomponent list\b|\bwhich components\b|\bwhat components\b/);
    const infoAsk = ask(/\batlas info\b|\b(what|which) tools\b|\bwhat can you (do|build)\b|\byour tools\b/);
    const countAsk = /\bhow many\b/.test(phrase) && /\b(components?|specs?|foundations?|tokens?|rules?|contracts?|prompts?|enhancers?)\b/.test(phrase);
    const starter = (kind === 'all' || kind === 'page') && (/\b(install|set ?up|quick ?start|getting started|get started|stylesheet|css file|script tag|cdn|documentation)\b/.test(phrase)
      || (/\batlas\b/.test(phrase) && /\b(add|use|using|start|project|import|include|link|css|what|about|overview|introduction|download|who)\b/.test(phrase)));
    const tokenAsk = /\b(tokens?|variables?|vars?)\b/.test(phrase);
    const groupHits = (kind === 'all' || kind === 'component' ? (D.groups || []) : []).filter(([id, label]) => words.some((w) => hitIn(String(label).toLowerCase(), w) === 2 || id.toLowerCase() === w || (w.length > 3 && w.endsWith('s') && id.toLowerCase() === w.slice(0, -1))))
      .map(([id, label]) => {
        const inGroup = D.specs.filter((sp) => sp.group === id);
        const componentCount = inGroup.filter((sp) => sp.type !== 'foundation').length;
        const foundationCount = inGroup.length - componentCount;
        return { id, label, components: componentCount, ...(foundationCount ? { foundations: foundationCount } : {}), total: inGroup.length, next: `atlas_list_components({ group: "${id}" })` };
      });
    const searchPhrase = corrections.length ? words.join(' ') : phrase;
    let scored = pool.map((d) => ({ d, s: scoreDoc(d, groups, searchPhrase) })).filter((x) => x.s > 0);
    // A query naming a CSS class (atlas-dialog__title) puts the class's component first.
    const classHits = (kind === 'all' || kind === 'component')
      ? [...String(args.query || '').toLowerCase().matchAll(/atlas-[a-z0-9_-]+/g)].map((m) => ({ cls: m[0], owners: classOwner.get(m[0]) || [] })).filter((h) => h.owners.length)
      : [];
    if (classHits.length) {
      const base = scored.reduce((mx, x) => Math.max(mx, x.s), 0);
      for (const h of classHits) {
        const d = searchDocs.find((x) => x.kind === 'component' && x.id === h.owners[0]);
        if (!d) continue;
        const ex = scored.find((x) => x.d === d);
        if (ex) ex.s = Math.max(ex.s, base + 80); else scored.push({ d, s: base + 80 });
      }
    }
    if (!scored.length && groups.length > 1) scored = pool.map((d) => ({ d, s: groups.reduce((a, g) => a + Math.max(0, ...g.map((w) => scoreDoc(d, [[w]]) - 20)), 0) })).filter((x) => x.s > 0);
    if (countAsk && words.length === 1) scored = scored.filter((x) => x.d.kind !== 'token');
    if (starter || mcpAsk) {
      const top = scored.reduce((m, x) => Math.max(m, x.s), 0) + 50;
      const ov = scored.find((x) => x.d.kind === 'page' && x.d.id === 'overview');
      if (ov) ov.s = Math.max(ov.s, top);
      else if (kind === 'all' || kind === 'page') scored.push({ d: searchDocs.find((d) => d.kind === 'page' && d.id === 'overview'), s: top });
    }
    scored.sort((a, b) => b.s - a.s || a.d.kind.localeCompare(b.d.kind) || String(a.d.id).localeCompare(String(b.d.id)));
    const topScore = scored.length ? scored[0].s : 0;
    const rows = scored.slice(0, limit).map(({ d, s }) => ({
      kind: d.kind, id: d.id, title: d.title, description: cut(d.description, 260), route: d.route || undefined, score: s,
      next: d.kind === 'component' ? `atlas_get_component({ name: "${d.id}" })` : d.kind === 'token' ? `atlas_get_token({ name: "${d.id}" })` : d.kind === 'page' ? `atlas_get_foundation({ name: "${d.id}" })` : 'atlas_get_rules',
    }));
    // A query that names a component group ("login form") gets a group row with its own next call,
    // ahead of arbitrary group members when nothing else matches the query's title.
    if (groupHits.length) {
      const gScore = topScore >= 40 ? 45 : Math.max(50, topScore + 6);
      for (const g of groupHits) rows.push({
        kind: 'group', id: g.id, title: g.label + ' group',
        description: `${g.components} components${g.foundations ? ` and ${g.foundations} foundations` : ''} in the ${g.label} group.`,
        score: gScore, next: g.next,
      });
      rows.sort((a, b) => b.score - a.score || String(a.kind).localeCompare(String(b.kind)) || String(a.id).localeCompare(String(b.id)));
    }
    const out = { query, kind, total: scored.length + groupHits.length, results: rows.slice(0, limit) };
    if (groupHits.length) out.groups = groupHits;
    const counts = D.registry.counts;
    const pageAsk = /\b(page|screen|view)\b/.test(phrase) && topScore < 40;
    if (mcpAsk) out.hint = `The MCP server ships in the kit at _core/mcp/server.mjs (stdio, zero dependencies): register it in any MCP client with command "node" and args ["<atlas-design>/_core/mcp/server.mjs"]. Its manifest is _core/mcp/manifest.json; atlas_info lists its ${MCP_TOOLS.length} tools and workflow, and the overview page documents it under Build with AI agents.`;
    else if (versionAsk) out.hint = `Atlas Design is at version ${version}. Call atlas_info for counts, assets, tools and workflow; the release history is on ${SITE_URL}/.`;
    else if (starter) out.hint = STARTER_HINT;
    else if (countAsk) out.hint = `Atlas Design ships ${counts.component} components and ${counts.foundation} foundations (${counts.total} specs), ${counts.primitiveTokens} primitive, ${counts.semanticTokens} semantic and ${counts.componentTokens} component tokens, ${counts.contracts} contracts and ${MCP_PROMPTS.length} prompts. Call atlas_info for counts, assets and workflow; atlas_list_components lists every component.`;
    else if (tokenAsk) out.hint = 'Tokens: atlas_list_tokens({ query: "..." }) lists them with CSS variables, or atlas_get_token({ name }) reads one; the token foundations are scales (primitive), colors (semantic) and each foundation page lists its own tokens.';
    else if (groupHits.length) out.hint = `The query names the ${groupHits[0].label} group: call atlas_list_components({ group: "${groupHits[0].id}" }) for its ${groupHits[0].components} components${groupHits[0].foundations ? ` and ${groupHits[0].foundations} foundations` : ''}.`;
    else if (validateAsk) out.hint = 'To check markup, call atlas_validate_html({ html }): it validates Atlas class names, data-* values, required slots, ARIA and every component contract (pass demoHandlers: true to accept inline demo handlers).';
    else if (scaffoldAsk) out.hint = 'To build a whole page, call atlas_scaffold_page({ components: ["page-header", "text-field", "button"], title }): it returns a complete, validated page with the three assets, theme and density set; atlas_validate_html checks your own markup.';
    else if (pageAsk) out.hint = 'Atlas ships components, not page templates: call atlas_scaffold_page({ components: ["page-header", ...] }) with the components the page needs, or atlas_list_components({ group }) to pick them from "forms", "overlays" or "data".';
    else if (listAsk) out.hint = `Call atlas_list_components for every component (${counts.component}) or pass a group: "forms", "overlays" or "data"; atlas_get_foundation reads the ${counts.foundation} foundation pages.`;
    else if (infoAsk) out.hint = 'Call atlas_info for the version, counts, asset paths, tool list and workflow; atlas_list_components lists every component.';
    else if (doDontAsk) out.hint = "Every component spec carries do and don't guidance: call atlas_get_component({ name }) and read its doDont fields.";
    else if (classHits.length) out.hint = `The CSS class ${classHits[0].cls} belongs to the ${classHits[0].owners[0]} component: call atlas_get_component({ name: "${classHits[0].owners[0]}" }) for its classes, examples and contract.`;
    else if (unknownClassWords.length) out.hint = `No Atlas CSS class named ${unknownClassWords[0]}; searched "${phrase}" instead. Class names are atlas-<component> (atlas-button) or atlas-<component>__<part> (atlas-dialog__title); call atlas_list_components for every component.`;
    else if (corrections.length) out.hint = `No exact match for ${corrections.join(', ')}: searched the closest Atlas name instead. Call atlas_list_components for every exact component name.`;
    else if (!scored.length) {
      const phraseSlug = phrase.replace(/\s+/g, '-');
      const near = D.specs.map((s) => s.name).filter((n) => nearWord(phraseSlug, n) || nearWord(squash(phrase), squash(n))).slice(0, 5);
      const clsNear = unknownClassWords.length
        ? [...classOwner.keys()].map((c) => ({ c, d: editDistance(squash(c), squash(unknownClassWords[0])) })).filter((x) => x.d <= 5).sort((a, b) => a.d - b.d || a.c.localeCompare(b.c)).slice(0, 5).map((x) => x.c)
        : [];
      out.hint = 'No matches. ' + (near.length ? `Did you mean: ${near.join(', ')}? ` : '') + (clsNear.length ? `Closest CSS classes: ${clsNear.join(', ')}. ` : '') + 'Call atlas_info for the overview and assets, atlas_list_components for every component, or atlas_get_rules for the rules and workflow.';
    }
    return out;
  }

  function listComponents(args = {}) {
    const q = args.query ? String(args.query).toLowerCase().split(/\s+/).filter(Boolean) : [];
    const group = args.group ? String(args.group).toLowerCase() : null;
    const type = args.type || null;
    const list = D.specs.filter((s) => {
      if (type && s.type !== type) return false;
      if (group && String(s.group).toLowerCase() !== group && String(groupLabels.get(s.group) || '').toLowerCase() !== group) return false;
      if (q.length) { const text = [s.name, s.description, s.ai && s.ai.whenToUse].join(' ').toLowerCase(); if (!q.every((w) => hitIn(text, w) > 0)) return false; }
      return true;
    });
    return {
      total: list.length, groups: (D.groups || []).map(([id, label]) => ({ id, label })),
      components: list.map((s) => ({
        name: s.name, title: titleCase(s.name), group: s.group, groupLabel: groupLabels.get(s.group) || s.group, type: s.type, status: s.status, since: s.since,
        description: cut(s.description, 240), whenToUse: s.ai && s.ai.whenToUse, whenNotToUse: s.ai && s.ai.whenNotToUse,
      })),
    };
  }

  function resolveSpecName(input) {
    const raw = String(input || '').trim();
    const norm = raw.toLowerCase().replace(/[\s_]+/g, '-');
    if (specsByName.has(norm)) return specsByName.get(norm);
    if (specsByName.has(raw.toLowerCase())) return specsByName.get(raw.toLowerCase());
    const byTitle = D.specs.find((s) => titleCase(s.name).toLowerCase() === raw.toLowerCase());
    if (byTitle) return byTitle;
    const limit = Math.max(2, Math.floor(norm.length / 4));
    const near = D.specs.map((s) => s.name).map((n) => ({ n, d: editDistance(norm, n), sub: n.includes(norm) || norm.includes(n) ? 1 : 0 }))
      .filter((x) => x.d <= limit || x.sub)
      .sort((a, b) => a.d - b.d || b.sub - a.sub || a.n.length - b.n.length)
      .slice(0, 6).map((x) => x.n);
    throw new McpToolError(`Unknown component "${raw}".${near.length ? ` Did you mean: ${near.join(', ')}?` : ' Call atlas_list_components to see every component.'}`);
  }

  function readComponent(s) {
    const contract = contracts[s.name] || null;
    return {
      name: s.name, title: titleCase(s.name), status: s.status, since: s.since, type: s.type, group: s.group, groupLabel: groupLabels.get(s.group) || s.group,
      cssSection: s.cssSection, jsEnhancer: s.jsEnhancer || null, classes: componentClassMap.get(s.cssSection) || [],
      description: s.description,
      whenToUse: s.ai && s.ai.whenToUse, whenNotToUse: s.ai && s.ai.whenNotToUse,
      usageHints: (s.ai && s.ai.usageHints) || [], commonMistakes: (s.ai && s.ai.commonMistakes) || [],
      anatomy: s.anatomy || [], variants: s.variants || {}, states: s.states || [], events: s.events || [],
      api: { attributes: (s.api && s.api.attributes) || [], methods: (s.api && s.api.methods) || [], cssHooks: (s.api && s.api.cssHooks) || [] },
      a11y: s.a11y || {}, keyboard: s.keyboard || [],
      tokens: s.tokens || [], doDont: s.doDont || { do: [], dont: [] },
      examples: (s.examples || []).map((e) => (/(?:^|\s)on[a-z]+\s*=\s*["']return\s+false;?["']/i.test(String(e.html || '')) ? { ...e, demoHandlers: true } : e)), related: s.related || [],
      contract: contract ? { $contract: contract.$contract, version: contract.version, status: contract.status, root: contract.root, props: contract.props, slots: contract.slots, states: contract.states, a11y: contract.a11y, events: contract.events, ai: contract.ai, examples: contract.examples } : null,
      live: `${SITE_URL}/#c/${s.name}`, contractFile: `_core/contracts/${s.name}.json`,
    };
  }

  function getComponent(args) {
    const hasName = args && typeof args.name === 'string' && args.name.trim();
    const hasNames = args && Array.isArray(args.names) && args.names.length;
    if (!hasName && !hasNames) throw new McpToolError('name is required (or names, an array of component names).');
    if (hasName && hasNames) throw new McpToolError('Pass name or names, not both.');
    if (hasNames) {
      const out = [];
      for (const n of args.names) {
        try { out.push(readComponent(resolveSpecName(n))); }
        catch (e) { if (e instanceof McpToolError) out.push({ name: String(n), error: e.message }); else throw e; }
      }
      return { count: out.length, components: out };
    }
    return readComponent(resolveSpecName(args.name));
  }

  function tokenSummary(t) {
    return { name: t.path, cssVar: t.cssVar, layer: t.layer, type: t.type, description: t.description, status: t.status, ...(t.component ? { component: t.component } : {}) };
  }

  function listTokens(args = {}) {
    const layer = args.layer || null, type = args.type || null;
    const q = args.query ? String(args.query).toLowerCase().split(/\s+/).filter(Boolean) : [];
    const limit = Math.min(200, Math.max(1, Number(args.limit) || 50));
    const offset = Math.max(0, Number(args.offset) || 0);
    const list = allTokens.filter((t) => {
      if (layer && t.layer !== layer) return false;
      if (type && t.type !== type) return false;
      if (q.length) { const text = [t.cssVar, t.path, t.description, t.component].filter(Boolean).join(' ').toLowerCase(); if (!q.every((w) => text.includes(w))) return false; }
      return true;
    });
    return {
      total: list.length, offset, limit,
      tokens: list.slice(offset, offset + limit).map((t) => ({ ...tokenSummary(t), value: resolver.valueOf(t) })),
      note: list.length > offset + limit ? `Showing ${offset + 1}-${offset + limit} of ${list.length}; call again with offset ${offset + limit} or narrow query/layer.` : undefined,
    };
  }

  function getToken(args) {
    if (!args || !args.name) throw new McpToolError('name is required');
    const raw = String(args.name).trim();
    let t = tokensByVar.get(raw) || tokensByVar.get('--atlas-' + raw.replace(/^--atlas-/, '')) || tokensByPath.get(raw);
    if (!t) {
      const norm = raw.toLowerCase().replace(/^--atlas-/, '');
      const match = allTokens.find((x) => String(x.cssVar || '').toLowerCase().replace(/^--atlas-/, '') === norm || String(x.path || '').toLowerCase() === norm);
      if (match) t = match;
    }
    if (!t) {
      const hookKey = raw.startsWith('--atlas-') ? raw : ('--atlas-' + raw.replace(/^--atlas-/, ''));
      if (nonTokenRefs.has(hookKey)) {
        const fb = cssVarFallbacks.get(hookKey) || null;
        return {
          name: hookKey, cssVar: hookKey, layer: 'css-hook', type: 'cssCustomProperty', status: 'stable', deprecated: false,
          description: 'Component CSS custom property: atlas.css reads it with a fallback, and a stylesheet or element style can override it. It is a CSS hook, not a design token and not counted in the token totals.',
          value: fb, fallback: fb, usedBy: nonTokenRefs.get(hookKey),
        };
      }
      const norm = raw.toLowerCase().replace(/^--atlas-/, '');
      const near = allTokens.filter((x) => String(x.cssVar || x.path).toLowerCase().includes(norm.split('-').pop() || norm)).slice(0, 6).map((x) => x.cssVar || x.path);
      throw new McpToolError(`Unknown token "${raw}".${near.length ? ` Similar: ${near.join(', ')}.` : ' Call atlas_list_tokens or atlas_search.'}`);
    }
    const out = {
      name: t.path, cssVar: t.cssVar, layer: t.layer, type: t.type, description: t.description, status: t.status, deprecated: !!t.deprecated,
      value: resolver.valueOf(t),
    };
    if (t.expression) out.expression = t.expression;
    if (t.layer === 'component') { out.component = t.component; out.refersTo = t.refersTo || null; }
    else {
      const alias = typeof t.value === 'string' && /^\{[^{}]+\}$/.test(t.value.trim()) ? t.value.trim().slice(1, -1) : null;
      if (alias) out.alias = tokensByPath.get(alias)?.cssVar || alias;
      if (t.modes) {
        out.modes = {};
        for (const m of ['dark', 'compact', 'spacious', 'reduced']) {
          const rawMode = t.modes[m];
          if (rawMode === undefined) continue;
          const tmp = { ...t, value: rawMode, modes: null };
          out.modes[m] = { value: resolver.valueOf(tmp) };
        }
      }
      out.usedBy = usedBy.get(t.cssVar) || [];
    }
    return out;
  }

  function getFoundation(args) {
    if (!args || !args.name) throw new McpToolError('name is required');
    const raw = String(args.name).trim().toLowerCase();
    const id = pagesById.has(raw) ? raw : PAGE_ALIASES[raw] || raw;
    const page = pagesById.get(id);
    if (!page) throw new McpToolError(`Unknown foundation or guide "${args.name}". Pages: ${pages.map((p) => p.id).join(', ')}.`);
    const out = {
      id: page.id, title: page.title, kind: foundationIds.has(id) ? 'foundation' : 'guide', lead: page.lead || '',
      live: page.id === 'overview' ? `${SITE_URL}/` : `${SITE_URL}/#${page.id}`,
    };
    const patterns = PAGE_TOKEN_PATTERNS[id] || [];
    if (patterns.length) {
      const matched = allTokens.filter((t) => t.cssVar && patterns.some((re) => re.test(t.cssVar)));
      out.tokenCount = matched.length;
      out.tokens = matched.slice(0, 160).map((t) => ({ name: t.path, cssVar: t.cssVar, layer: t.layer, type: t.type, value: resolver.valueOf(t), description: t.description }));
      if (matched.length > out.tokens.length) out.note = `Showing ${out.tokens.length} of ${matched.length} tokens; use atlas_list_tokens with a query or layer for the rest.`;
    }
    if (id === 'accessibility') out.guidance = clone(D.guides.accessibility || []);
    if (id === 'overview') out.rules = clone(D.guides.rules || []);
    return out;
  }

  function getRules(args = {}) {
    const section = args.section || 'all';
    const parts = {
      rules: clone(D.guides.rules || []),
      accessibility: clone(D.guides.accessibility || []),
      browsers: clone(D.guides.browsers || {}),
      contrast: clone(D.guides.contrast || []),
      workflow: WORKFLOW,
    };
    if (section === 'all') return { sections: Object.keys(parts), ...parts, notes: 'Atlas ships no telemetry and makes no network calls by default.' };
    if (!(section in parts)) throw new McpToolError(`Unknown section "${section}". Use one of: all, ${Object.keys(parts).join(', ')}.`);
    return { section, [section]: parts[section] };
  }

  function validateHtmlTool(args) {
    if (!args || typeof args.html !== 'string') throw new McpToolError('html is required');
    if (!args.html.trim()) return { ok: false, errorCount: 1, errors: [{ line: 1, code: 'ATLAS_EMPTY', component: null, part: null, message: 'No markup to validate: html is empty.', expected: 'Atlas component markup', got: '' }], contractsChecked: Object.keys(contracts).length, hint: 'Pass the Atlas markup you want checked.' };
    const errors = validateHtml(args.html, contracts, { cssClasses, demoHandlers: !!args.demoHandlers });
    return {
      ok: errors.length === 0, errorCount: errors.length,
      errors: errors.map((e) => ({ line: e.line, code: e.code, component: e.component, part: e.part, message: e.message, expected: e.expected, got: e.got })),
      contractsChecked: Object.keys(contracts).length,
      hint: errors.length
        ? (errors.every((e) => e.code === 'ATLAS_INLINE_HANDLER' && /return\s+false/.test(String(e.got || '')))
          ? 'These are Atlas documentation demo handlers (return false). In your own markup remove inline handlers and bind through atlas.js; to validate an Atlas example as-is, pass demoHandlers: true.'
          : 'Fix every error. Read the component with atlas_get_component for its canonical markup, props and do\'s and don\'ts.')
        : 'Markup matches the Atlas contracts.',
    };
  }

  function scaffoldPage(args = {}) {
    const names = Array.isArray(args.components) ? args.components : (args.components ? [args.components] : []);
    if (!names.length) throw new McpToolError('components is required: pass an array of component names.');
    const specs = names.map(function (n) { return resolveSpecName(n); });
    const slug = function (v) { return String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); };
    const sentence = function (v) { const s = String(v).replace(/-/g, ' ').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
    const title = String(args.title || (specs.length === 1 ? sentence(specs[0].name) : 'Atlas page')).trim();
    const escHtml = function (v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    const theme = args.theme || 'auto';
    const density = args.density || 'comfortable';
    const assetsMode = args.assets || 'link';
    const pinned = SITE_URL + '/v' + version + '/_core/';
    const sections = [];
    const notes = [];
    const used = {};
    const issuedIds = new Set();
    for (const sp of specs) {
      const ex = (sp.examples || [])[0];
      if (!ex) { notes.push(sentence(sp.name) + ' has no example markup; read it with atlas_get_component.'); continue; }
      const prefix = slug(sp.name);
      used[prefix] = (used[prefix] || 0) + 1;
      let markup = String(ex.html).trim();
      const remap = new Map();
      for (const m of markup.matchAll(/\bid="([^"]+)"/g)) {
        const oldId = m[1];
        if (remap.has(oldId)) continue;
        let next = prefix + '-' + oldId;
        if (issuedIds.has(next)) { let k = used[prefix] > 1 ? used[prefix] : 2; while (issuedIds.has(next + '-' + k)) k++; next = next + '-' + k; }
        issuedIds.add(next);
        remap.set(oldId, next);
      }
      if (remap.size) markup = remapIds(markup, remap);
      sections.push({
        component: sp.name, title: sentence(sp.name), example: ex.title, markup: markup,
        tokens: sp.tokens || [], a11y: sp.a11y || {}, keyboard: sp.keyboard || [],
        do: (sp.doDont && sp.doDont.do) || [], dont: (sp.doDont && sp.doDont.dont) || [],
        live: SITE_URL + '/#c/' + sp.name,
      });
    }
    const indent = function (text, pad) { return text.split(String.fromCharCode(10)).map(function (l) { return pad + l; }).join(String.fromCharCode(10)); };
    const NL = String.fromCharCode(10);
    const body = sections.map(function (x) { return '    <section class="atlas-stack" data-gap="3">' + NL + '      <h2>' + escHtml(x.title) + '</h2>' + NL + indent(x.markup, '      ') + NL + '    </section>'; }).join(NL);
    const head = assetsMode === 'local'
      ? [
          '<link rel="stylesheet" href="_core/atlas.css">',
          '<link rel="stylesheet" href="_core/brands.css">',
          '<script src="_core/atlas.js"></script>',
        ].join(NL + '    ')
      : [
          '<link rel="stylesheet" href="' + pinned + 'atlas.css">',
          '<script src="' + pinned + 'atlas.js"></script>',
        ].join(NL + '    ');
    const page = '<!doctype html>' + NL + '<html lang="en" data-theme="' + theme + '" data-density="' + density + '">' + NL + '  <head>' + NL + '    <meta charset="utf-8">' + NL + '    <meta name="viewport" content="width=device-width, initial-scale=1">' + NL + '    <title>' + escHtml(title) + '</title>' + NL + '    ' + head + NL + '  </head>' + NL + '  <body>' + NL + '    <a class="atlas-skip-link" href="#main">Skip to main content</a>' + NL + '    <header class="atlas-container">' + NL + '      <p class="atlas-type-body-sm">Atlas Design</p>' + NL + '    </header>' + NL + '    <main id="main" tabindex="-1" class="atlas-container">' + NL + '      <div class="atlas-stack" data-gap="6">' + NL + '        <header class="atlas-page-header">' + NL + '          <h1 class="atlas-page-header__title">' + escHtml(title) + '</h1>' + NL + '        </header>' + NL + body + NL + '      </div>' + NL + '    </main>' + NL + '    <footer class="atlas-container">' + NL + '      <p class="atlas-type-body-sm">Built with Atlas Design.</p>' + NL + '    </footer>' + NL + '  </body>' + NL + '</html>' + NL;
    const check = validateHtml(page, contracts, { cssClasses: cssClasses, demoHandlers: true });
    return {
      page: page, title: title, theme: theme, density: density, assetsMode: assetsMode,
      file: slug(title) + '.html',
      assets: assetsMode === 'local'
        ? { mode: 'local', stylesheet: '_core/atlas.css', brands: '_core/brands.css', script: '_core/atlas.js' }
        : { mode: 'link', stylesheet: pinned + 'atlas.css', script: pinned + 'atlas.js' },
      sections: sections,
      validation: { ok: check.length === 0, errorCount: check.length, errors: check.slice(0, 20).map(function (e) { return { line: e.line, code: e.code, component: e.component, message: e.message }; }) },
      notes: notes,
      next: assetsMode === 'local'
        ? 'Save the page beside the _core folder (atlas.css, brands.css, atlas.js) and open it, then change text and values inside the markup. Validate any edit with atlas_validate_html.'
        : 'Save the page as ' + slug(title) + '.html and open it in a browser: the version-pinned URLs make it work from any folder. Then change text and values inside the markup. Validate any edit with atlas_validate_html.',
    };
  }

  function validateToolArgs(tool, args) {
    const schema = tool.inputSchema;
    const props = schema.properties || {};
    if (!args || typeof args !== 'object' || Array.isArray(args)) throw new McpToolError(`${tool.name}: arguments must be an object.`);
    for (const req of schema.required || []) if (args[req] === undefined || args[req] === null) throw new McpToolError(`${req} is required for ${tool.name}.`);
    for (const key of Object.keys(args)) {
      if (!(key in props)) {
        const allowed = Object.keys(props);
        throw new McpToolError(`Unknown argument "${key}" for ${tool.name}.${allowed.length ? ` Allowed: ${allowed.join(', ')}.` : ' This tool takes no arguments.'}`);
      }
      const spec = props[key];
      const val = args[key];
      if (val === undefined || val === null) continue;
      if (spec.type === 'string' && typeof val !== 'string') throw new McpToolError(`${key} for ${tool.name} must be a string.`);
      if (spec.type === 'boolean' && typeof val !== 'boolean') throw new McpToolError(`${key} for ${tool.name} must be true or false.`);
      if (spec.type === 'integer' && !Number.isInteger(val)) throw new McpToolError(`${key} for ${tool.name} must be an integer.`);
      if (spec.type === 'array') {
        if (!Array.isArray(val)) throw new McpToolError(`${key} for ${tool.name} must be an array.`);
        if (spec.items && spec.items.type === 'string' && val.some((v) => typeof v !== 'string')) throw new McpToolError(`${key} for ${tool.name} must be an array of strings.`);
        if (spec.minItems !== undefined && val.length < spec.minItems) throw new McpToolError(`${key} for ${tool.name} needs at least ${spec.minItems} item${spec.minItems === 1 ? '' : 's'}.`);
        if (spec.maxItems !== undefined && val.length > spec.maxItems) throw new McpToolError(`${key} for ${tool.name} takes at most ${spec.maxItems} items.`);
      }
      if (spec.enum && !spec.enum.includes(val)) throw new McpToolError(`${key} for ${tool.name} must be one of: ${spec.enum.join(', ')}. Got "${val}".`);
      if (typeof val === 'number') {
        if (spec.minimum !== undefined && val < spec.minimum) throw new McpToolError(`${key} for ${tool.name} must be at least ${spec.minimum}.`);
        if (spec.maximum !== undefined && val > spec.maximum) throw new McpToolError(`${key} for ${tool.name} must be at most ${spec.maximum}.`);
      }
    }
  }

  function callTool(name, args = {}) {
    const tool = MCP_TOOLS.find((t) => t.name === name);
    if (!tool) throw new McpToolError(`Unknown tool "${name}".`);
    if (name === 'atlas_scaffold_page' && args) {
      if (typeof args.components === 'string') args = { ...args, components: [args.components] };
      if (Array.isArray(args.components) && args.components.length === 0) throw new McpToolError('components is required: pass an array of component names.');
    }
    validateToolArgs(tool, args);
    switch (name) {
      case 'atlas_info': return info();
      case 'atlas_search': return search(args);
      case 'atlas_list_components': return listComponents(args);
      case 'atlas_get_component': return getComponent(args);
      case 'atlas_list_tokens': return listTokens(args);
      case 'atlas_get_token': return getToken(args);
      case 'atlas_get_foundation': return getFoundation(args);
      case 'atlas_get_rules': return getRules(args);
      case 'atlas_validate_html': return validateHtmlTool(args);
      case 'atlas_scaffold_page': return scaffoldPage(args);
      default: throw new McpToolError(`Unknown tool "${name}".`);
    }
  }

  // ---------------------------------------------------------------- resources and prompts
  function resourcesList() {
    const list = [
      { uri: 'atlas://docs/llms.txt', name: 'llms.txt', title: 'Atlas Design short index', mimeType: 'text/plain', description: 'The short AI-facing index: documents, files, guides, foundations and components by group.' },
      { uri: 'atlas://docs/llms-full.txt', name: 'llms-full.txt', title: 'Atlas Design full documentation', mimeType: 'text/plain', description: 'Every document in one file: overview and rules, components, tokens, accessibility, governance and platforms.' },
      { uri: 'atlas://data/components', name: 'components', title: 'Component list', mimeType: 'application/json', description: 'Every component and foundation summary with when to use it.' },
      { uri: 'atlas://data/rules', name: 'rules', title: 'Usage rules and accessibility guidance', mimeType: 'application/json', description: 'The usage rules, accessibility guidance and browser floor.' },
      { uri: 'atlas://data/tokens', name: 'tokens', title: 'Token list', mimeType: 'application/json', description: 'Every primitive, semantic and component token with CSS variable, type and description.' },
      { uri: 'atlas://contracts/index', name: 'contracts-index', title: 'Contract index', mimeType: 'application/json', description: 'The index of all machine contracts.' },
    ];
    for (const name of Object.keys(contracts).sort()) {
      list.push({ uri: `atlas://contracts/${name}`, name: `contract-${name}`, title: `${titleCase(name)} contract`, mimeType: 'application/json', description: contracts[name].description || `Machine contract for ${name}.` });
    }
    return { resources: list };
  }

  function resourceRead(uri) {
    const u = String(uri || '');
    if (u === 'atlas://docs/llms.txt') return { contents: [{ uri: u, mimeType: 'text/plain', text: text('ai/llms.txt') }] };
    if (u === 'atlas://docs/llms-full.txt') return { contents: [{ uri: u, mimeType: 'text/plain', text: text('ai/llms-full.txt') }] };
    if (u === 'atlas://data/components') return { contents: [{ uri: u, mimeType: 'application/json', text: JSON.stringify(listComponents({}), null, 1) }] };
    if (u === 'atlas://data/rules') return { contents: [{ uri: u, mimeType: 'application/json', text: JSON.stringify({ rules: D.guides.rules || [], accessibility: D.guides.accessibility || [], browsers: D.guides.browsers || {} }, null, 1) }] };
    if (u === 'atlas://data/tokens') return { contents: [{ uri: u, mimeType: 'application/json', text: JSON.stringify({ total: allTokens.length, tokens: allTokens.map(tokenSummary) }, null, 1) }] };
    if (u === 'atlas://contracts/index') return { contents: [{ uri: u, mimeType: 'application/json', text: text('_core/contracts/index.json') }] };
    const m = u.match(/^atlas:\/\/contracts\/([a-z0-9-]+)$/);
    if (m && contracts[m[1]]) return { contents: [{ uri: u, mimeType: 'application/json', text: text(`_core/contracts/${m[1]}.json`) }] };
    throw new McpToolError(`Unknown resource "${u}".`);
  }

  function promptsList() { return { prompts: MCP_PROMPTS }; }
  function promptsGet(args) {
    const name = args && args.name;
    const fill = (text) => (text || '').replace(/\{([a-z_]+)\}/g, (all, k) => (args && args.arguments && args.arguments[k]) || all);
    if (name === 'use_atlas') {
      const task = (args.arguments && args.arguments.task) || 'The UI I am about to write';
      return { description: 'Build UI with Atlas Design using the Atlas MCP tools.', messages: [{ role: 'user', content: { type: 'text', text: `${task}: build it with Atlas Design. Use the Atlas MCP tools before writing any markup: atlas_info, atlas_search or atlas_list_components, atlas_get_component for every component you use, atlas_get_rules for the rules, atlas_list_tokens or atlas_get_token for every value, and atlas_validate_html on the finished HTML. Use only Atlas classes, data-* attributes and semantic tokens; never invent a class or hard-code a colour, space, radius, shadow or font.` } }] };
    }
    if (name === 'atlas_component_reference') {
      const rawComp = args && args.arguments && typeof args.arguments === 'object' ? args.arguments.component : undefined;
      if (!rawComp || !String(rawComp).trim()) throw new McpToolError('component is required for atlas_component_reference.');
      const comp = resolveSpecName(rawComp).name;
      return { description: `Get ${comp} with its rules and examples.`, messages: [{ role: 'user', content: { type: 'text', text: `Call atlas_get_component for ${comp}. Follow its do's and don'ts, AI usage hints and contract. Start from its canonical example, change only text, values and ids, then validate the result with atlas_validate_html.` } }] };
    }
    throw new McpToolError(`Unknown prompt "${name}".`);
  }

  return {
    root, version, manifest, data: D, tokens: allTokens, info, search, listComponents, getComponent, listTokens, getToken, getFoundation, getRules, validateHtmlTool,
    callTool, resourcesList, resourceRead, promptsList, promptsGet, tools: MCP_TOOLS, prompts: MCP_PROMPTS,
  };
}
