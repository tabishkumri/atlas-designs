#!/usr/bin/env node
// Atlas contract validator (zero dependencies, shared by the build and the CLI).
// Validates generated or authored HTML against _core/contracts/*.json.
//
// CLI: node _core/build/validate.mjs [--contracts _core/contracts] [--css _core/atlas.css] [--json] <files...>
// API: import { loadContracts, validateHtml } from './validate.mjs'
// Exit code 1 when any error is reported.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const ARIA_REF = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-details', 'aria-errormessage'];

function decodeEntities(s) {
  return s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" }[e]));
}

function lineStarts(html) {
  const starts = [0];
  for (let i = 0; i < html.length; i++) if (html[i] === '\n') starts.push(i + 1);
  return starts;
}

function lineAt(starts, idx) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= idx) lo = mid; else hi = mid - 1;
  }
  return lo + 1;
}

export function parseHtml(html) {
  const starts = lineStarts(html);
  const root = { tag: '#root', attrs: {}, children: [], line: 1, parent: null };
  const stack = [root];
  let i = 0;
  const n = html.length;
  const pushText = (from, to) => {
    if (to <= from) return;
    const text = decodeEntities(html.slice(from, to));
    if (!text.trim()) return;
    stack[stack.length - 1].children.push({ tag: '#text', text, line: lineAt(starts, from), parent: stack[stack.length - 1] });
  };
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) { pushText(i, n); break; }
    pushText(i, lt);
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? n : end + 3;
      continue;
    }
    const next = html[lt + 1];
    if (next === '!' || next === '?') {
      const end = html.indexOf('>', lt);
      i = end === -1 ? n : end + 1;
      continue;
    }
    if (next === '/') {
      const gt = html.indexOf('>', lt);
      const name = html.slice(lt + 2, gt).trim().toLowerCase();
      i = gt === -1 ? n : gt + 1;
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].tag === name) { stack.length = k; break; }
      }
      continue;
    }
    if (!/[a-zA-Z]/.test(next || '')) { i = lt + 1; continue; }
    let j = lt + 1, q = null;
    while (j < n) {
      const c = html[j];
      if (q) { if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === '>') break;
      j++;
    }
    const raw = html.slice(lt + 1, j);
    const m = raw.match(/^([a-zA-Z][a-zA-Z0-9:-]*)/);
    if (!m) { i = j + 1; continue; }
    const tag = m[1].toLowerCase();
    const attrStr = raw.slice(m[0].length);
    const attrs = {};
    const attrRe = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let am;
    while ((am = attrRe.exec(attrStr))) {
      const key = am[1].toLowerCase();
      if (key === '/') continue;
      const hasValue = am[2] !== undefined || am[3] !== undefined || am[4] !== undefined;
      const val = am[2] !== undefined ? am[2] : am[3] !== undefined ? am[3] : am[4] !== undefined ? am[4] : '';
      attrs[key] = hasValue ? decodeEntities(val) : true;
    }
    const el = { tag, attrs, children: [], line: lineAt(starts, lt), parent: stack[stack.length - 1] };
    stack[stack.length - 1].children.push(el);
    const selfClosing = /\/\s*$/.test(raw) || VOID.has(tag);
    if (!selfClosing) stack.push(el);
    i = j + 1;
  }
  return root;
}

export async function loadContracts(dir) {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const contracts = {};
  const accept = (name, raw) => {
    if (!name.endsWith('.json') || name === 'schema.json' || name === 'index.json') return;
    const doc = JSON.parse(raw);
    if (doc.$contract !== 'atlas.component/1') return;
    for (const field of ['name', 'version', 'root', 'props', 'slots', 'states', 'a11y', 'events']) {
      if (doc[field] === undefined) throw new Error(`${name}: missing ${field}`);
    }
    contracts[doc.name] = doc;
  };
  // A Map of file name -> text (the hosted worker reads the contracts from its asset binding) or a folder on disk.
  if (dir && typeof dir !== 'string' && typeof dir.entries === 'function' && typeof dir.get === 'function') {
    for (const [name, raw] of dir) accept(name, raw);
    return contracts;
  }
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json') || name === 'schema.json' || name === 'index.json') continue;
    const full = path.join(dir, name);
    if (!fs.statSync(full).isFile()) continue;
    accept(name, fs.readFileSync(full, 'utf8'));
  }
  return contracts;
}

// A contract root is either a class (".atlas-button") or an element name ("atlas-combobox").
function isRootElement(el, contract) {
  const sel = contract.root.selector;
  return sel.startsWith('.') ? hasClass(el, sel.slice(1)) : el.tag === sel;
}

function classes(el) {
  return typeof el.attrs.class === 'string' ? el.attrs.class.split(/\s+/).filter(Boolean) : [];
}

function hasClass(el, cls) { return classes(el).includes(cls); }
function has(el, attr) { return Object.prototype.hasOwnProperty.call(el.attrs, attr); }
function attrVal(el, attr) {
  const v = el.attrs[attr];
  if (v === undefined) return undefined;
  if (v === true) return '';
  return String(v);
}
function matchesWhen(el, when) {
  if (!when) return false;
  for (const [k, expected] of Object.entries(when)) {
    if (!has(el, k)) return false;
    if (expected === true) continue;
    const v = attrVal(el, k).toLowerCase();
    if (expected === false) { if (v === 'true' || v === '') return false; continue; }
    if (v !== String(expected).toLowerCase()) return false;
  }
  return true;
}
function textOf(el) {
  let out = '';
  for (const c of el.children) {
    if (c.tag === '#text') out += c.text;
    else out += textOf(c);
  }
  return out;
}
function directText(el) {
  return el.children.filter(c => c.tag === '#text').map(c => c.text).join('');
}

function parseHtmlWithText(html) {
  // parseHtml keeps elements only; for text checks re-parse lightly by stripping tags inside the element is complex.
  // Instead attach raw text between tags during parse: done here by a second, simple pass over text nodes.
  return parseHtml(html);
}

function walk(node, fn) {
  for (const c of node.children) {
    if (c.tag === '#text') continue;
    fn(c);
    walk(c, fn);
  }
}

function collectIds(root) {
  const ids = new Set();
  walk(root, el => { if (typeof el.attrs.id === 'string') ids.add(el.attrs.id); });
  return ids;
}

function collectLabels(root) {
  const labels = new Set();
  walk(root, el => {
    if (el.tag === 'label' && typeof el.attrs.for === 'string') labels.add(el.attrs.for);
  });
  return labels;
}

export function validateHtml(html, contracts, options = {}) {
  const errors = [];
  const root = parseHtml(html);
  const ids = collectIds(root);
  const labels = collectLabels(root);
  const cssClasses = options.cssClasses || null;
  const err = (el, code, message, extra = {}) => errors.push({ line: el.line, code, component: extra.component || null, part: extra.part || null, message, ...(extra.expected !== undefined ? { expected: extra.expected } : {}), ...(extra.got !== undefined ? { got: extra.got } : {}) });
  const contractNames = Object.keys(contracts);

  // Attach a component root map and validate doc-level references.
  const roots = [];
  walk(root, el => {
    for (const name of contractNames) {
      const c = contracts[name];
      if (isRootElement(el, c)) { roots.push({ el, name, contract: c }); break; }
    }
    if (has(el, 'style')) {
      const decls = String(attrVal(el, 'style')).split(';').map(s => s.trim()).filter(Boolean);
      for (const d of decls) {
        if (!d.startsWith('--atlas-')) err(el, 'ATLAS_INLINE_STYLE', `inline style declaration "${d}" is not an --atlas-* custom property`, { expected: '--atlas-* custom property', got: d });
      }
    }
    for (const a of Object.keys(el.attrs)) {
      if (/^on/i.test(a)) {
        const hv = String(el.attrs[a] ?? '').trim();
        if (options.demoHandlers && /^return\s+false;?$/.test(hv)) continue;
        err(el, 'ATLAS_INLINE_HANDLER', `inline handler ${a} is not allowed; bind through atlas.js or the contract events`, { expected: 'no inline handlers', got: `${a}="${hv}"` });
      }
    }
    for (const a of ARIA_REF) {
      if (typeof el.attrs[a] === 'string') {
        for (const id of el.attrs[a].split(/\s+/).filter(Boolean)) {
          if (!ids.has(id)) err(el, 'ATLAS_ARIA_REF', `${a}="${id}" does not resolve to an id in the document`, { expected: 'an id in this document', got: id });
        }
      }
    }
    if (cssClasses) {
      for (const cls of classes(el)) {
        if (cls.startsWith('atlas-') && !cssClasses.has(cls)) err(el, 'ATLAS_CLASS_UNKNOWN', `class "${cls}" is not in the stylesheet`, { expected: 'a class defined in atlas.css', got: cls });
      }
    }
  });

  // Owner map: each element belongs to its nearest component root ancestor.
  const owner = new Map();
  walk(root, el => {
    const own = roots.find(r => r.el === el);
    owner.set(el, own ? own.name : (el.parent ? owner.get(el.parent) : null));
  });

  for (const { el: rootEl, name, contract } of roots) {
    const label = `component ${name}`;
    // Root tag.
    if (contract.root.el && !contract.root.el.includes(rootEl.tag)) {
      err(rootEl, 'ATLAS_ROOT_EL', `${label}: root element <${rootEl.tag}> is not one of ${contract.root.el.join(', ')}`, { component: name, part: 'root', expected: contract.root.el.join('|'), got: rootEl.tag });
    }
    // Root props: every data-* must be declared; enum values checked; required props present.
    for (const [attr, value] of Object.entries(rootEl.attrs)) {
      if (!attr.startsWith('data-')) continue;
      const declared = Object.values(contract.props).find(p => p.attr === attr);
      if (!declared) err(rootEl, 'ATLAS_PROP_UNKNOWN', `${label}: undeclared data attribute ${attr}`, { component: name, expected: Object.values(contract.props).filter((p) => p.attr.startsWith('data-')).map((p) => p.attr).join('|'), got: attr });
    }
    for (const [pname, p] of Object.entries(contract.props)) {
      if (p.required && (!p.requiredFor || p.requiredFor.includes(rootEl.tag)) && !has(rootEl, p.attr)) {
        err(rootEl, 'ATLAS_PROP_REQUIRED', `${label}: required attribute ${p.attr} is missing (${pname})`, { component: name, part: pname, expected: p.attr, got: '(missing)' });
      }
      if (has(rootEl, p.attr)) {
        const v = attrVal(rootEl, p.attr);
        if (p.type === 'enum' && !p.values.map(String).includes(String(v))) {
          err(rootEl, 'ATLAS_PROP_VALUE', `${label}: ${p.attr}="${v}" is not one of ${p.values.join('|')}`, { component: name, part: pname, expected: p.values.join('|'), got: String(v) });
        }
        if (p.type === 'boolean' && v !== '' && v !== 'true' && v !== 'false') {
          err(rootEl, 'ATLAS_PROP_VALUE', `${label}: ${p.attr}="${v}" must be true, false or present`, { component: name, part: pname, expected: 'true|false|(present)', got: String(v) });
        }
      }
    }
    // Slots: collect owned elements in subtree.
    const subtree = [];
    const slotClasses = new Set(Object.values(contract.slots).map(sl => sl.selector.replace(/^\./, '')));
    (function gather(node) {
      for (const c of node.children) {
        if (c.tag === '#text') continue;
        const own = owner.get(c);
        if (own && own !== name) {
          // A nested component root that also carries one of this contract's slot classes is this component's slot
          // (e.g. input.atlas-text-field.atlas-datetime__field); count it without descending into it.
          if ([...slotClasses].some(cls => hasClass(c, cls))) subtree.push(c);
          continue;
        }
        subtree.push(c);
        gather(c);
      }
    })(rootEl);
    subtree.unshift(rootEl);
    const skipSlots = (options.skipSlots && options.skipSlots[name]) || [];
    // A documented static-display form (root role="img", allowed by the contract) carries no interactive controls.
    const contractRoles = Array.isArray(contract.a11y && contract.a11y.role) ? contract.a11y.role : [contract.a11y && contract.a11y.role];
    const staticDisplay = attrVal(rootEl, 'role') === 'img' && contractRoles.includes('img');
    for (const [sname, slot] of Object.entries(contract.slots)) {
      const cls = slot.selector.slice(1);
      let found = subtree.filter(e => hasClass(e, cls));
      const interactiveEl = slot.el && slot.el.some(t => ['input', 'select', 'textarea', 'label', 'button'].includes(t));
      const min = slot.required && !skipSlots.includes(sname) && !(staticDisplay && interactiveEl) ? Math.max(1, slot.min ?? 1) : (slot.min ?? 0);
      // A wrapper slot (for example .atlas-select-wrap around <select>) is an ancestor of the root, not a
      // descendant: when the slot is required and the subtree has none, an ancestor carrying the class satisfies it.
      if (slot.required && found.length < min) {
        const above = [];
        for (let p = rootEl.parent; p && p.tag !== '#root'; p = p.parent) if (hasClass(p, cls)) above.push(p);
        if (above.length) found = above;
      }
      if (found.length < min) {
        err(rootEl, 'ATLAS_SLOT_MISSING', `${label}: required slot "${sname}" (${slot.selector}) is missing`, { component: name, part: sname, expected: slot.selector, got: '(missing)' });
      }
      if (slot.max !== undefined && found.length > slot.max) {
        err(rootEl, 'ATLAS_SLOT_COUNT', `${label}: slot "${sname}" (${slot.selector}) appears ${found.length} times, max ${slot.max}`, { component: name, part: sname, expected: String(slot.max), got: String(found.length) });
      }
      for (const f of found) {
        if (slot.el && !slot.el.includes(f.tag)) {
          err(f, 'ATLAS_SLOT_EL', `${label}: slot "${sname}" must be <${slot.el.join('|')}>, found <${f.tag}>`, { component: name, part: sname, expected: slot.el.join('|'), got: f.tag });
        }
        // Text check is approximated from direct text; detailed text validation lands with the real DOM build check.
        if (slot.text === 'required' && textOf(f).trim() === '') {
          err(f, 'ATLAS_SLOT_TEXT', `${label}: slot "${sname}" needs text content`, { component: name, part: sname, expected: 'text content', got: '(empty)' });
        }
      }
    }
    // States: when an element in the component subtree matches a state's `when`, its `requires` must also match.
    for (const s of subtree) {
      for (const [stname, state] of Object.entries(contract.states)) {
        if (state.when && matchesWhen(s, state.when)) {
          if (state.requires && !matchesWhen(s, state.requires)) {
            const need = Object.entries(state.requires).map(([k, v]) => `${k}="${v}"`).join(', ');
            err(s, 'ATLAS_STATE_REQUIRES', `${label}: state "${stname}" requires ${need}`, { component: name, part: stname, expected: need, got: Object.entries(state.when).map(([k, v]) => `${k}="${v}"`).join(', ') });
          }
          if (state.forbids) {
            for (const a of state.forbids) {
              if (has(s, a)) err(s, 'ATLAS_STATE_FORBIDS', `${label}: state "${stname}" forbids ${a}`, { component: name, part: stname, expected: `no ${a}`, got: a });
            }
          }
        }
      }
    }
    // A11y requirements.
    const a11y = contract.a11y || {};
    for (const attr of a11y.requiredAttrs || []) {
      if (!has(rootEl, attr)) err(rootEl, 'ATLAS_A11Y_ATTR', `${label}: required attribute ${attr} is missing`, { component: name, expected: attr, got: '(missing)' });
    }
    if (a11y.requiredAnyOf) {
      for (const group of a11y.requiredAnyOf) {
        if (!group.some(a => has(rootEl, a))) {
          err(rootEl, 'ATLAS_A11Y_ATTR', `${label}: one of ${group.join(' or ')} is required`, { component: name, expected: group.join('|'), got: '(missing)' });
        }
      }
    }
    if (a11y.labelRequired) {
      const labelled = (el) => {
        const id = attrVal(el, 'id');
        return has(el, 'aria-label') || has(el, 'aria-labelledby') ||
          (id && labels.has(id)) ||
          (function ancestorLabel(e) { while (e) { if (e.tag === 'label') return true; e = e.parent; } return false; })(el.parent);
      };
      // A wrapper-rooted field (root div, input inside) is named through its input, textarea or select;
      // a field-rooted component is named through its root.
      const FIELDS = ['input', 'textarea', 'select'];
      const fields = subtree.filter((e) => FIELDS.includes(e.tag));
      const rootIsField = FIELDS.includes(rootEl.tag);
      const target = rootIsField ? rootEl : (fields[0] || rootEl);
      const ok = rootIsField ? labelled(rootEl) : fields.length ? fields.some(labelled) : labelled(rootEl);
      if (!ok) err(target, 'ATLAS_A11Y_LABEL', `${label}: needs a <label for>, aria-label or aria-labelledby`, { component: name, expected: 'label|aria-label|aria-labelledby', got: '(missing)' });
    }
  }

  return errors;
}

function extractCssClasses(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const set = new Set();
  const re = /\.(atlas-[a-zA-Z0-9_-]+)/g;
  let m;
  while ((m = re.exec(clean))) set.add(m[1]);
  return set;
}

async function main() {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const args = process.argv.slice(2);
  let contractsDir = path.join(path.dirname(new URL(import.meta.url).pathname), 'contracts');
  let cssFile = null, json = false;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--contracts') contractsDir = args[++i];
    else if (a === '--css') cssFile = args[++i];
    else if (a === '--json') json = true;
    else if (!a.startsWith('--')) files.push(a);
  }
  if (!files.length) {
    console.error('Usage: node _core/build/validate.mjs [--contracts dir] [--css atlas.css] [--json] <html files...>');
    process.exit(2);
  }
  const contracts = await loadContracts(contractsDir);
  const cssClasses = cssFile ? extractCssClasses(fs.readFileSync(cssFile, 'utf8')) : null;
  let allErrors = [];
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    const errors = validateHtml(html, contracts, { cssClasses });
    allErrors = allErrors.concat(errors.map(e => ({ file, ...e })));
  }
  if (json) {
    console.log(JSON.stringify({ validator: 'atlas.validate/1', contracts: Object.keys(contracts).length, files: files.length, ok: allErrors.length === 0, errors: allErrors }, null, 2));
  } else if (!allErrors.length) {
    console.log(`valid: ${files.length} file(s), ${Object.keys(contracts).length} contract(s)`);
  } else {
    for (const e of allErrors) console.error(`${e.file}:${e.line}: [${e.code}] ${e.message}`);
    console.error(`${allErrors.length} error(s)`);
  }
  process.exit(allErrors.length ? 1 : 0);
}

if (typeof process !== 'undefined' && process.argv && process.argv[1]) {
  import('node:path').then(({ default: path }) => {
    if (path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) main();
  }).catch(() => {});
}
