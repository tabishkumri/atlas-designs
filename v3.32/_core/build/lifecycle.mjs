// Atlas Design lifecycle enforcement. A stable semantic or component token may never depend on an
// experimental or deprecated primitive token in any context: default, dark, compact, spacious,
// reduced motion, contrast-high overrides or brand overrides. Zero dependencies.
const REF = /\{([^{}]+)\}/g;
const refsOf = (v) => typeof v === 'string' ? [...v.matchAll(REF)].map((m) => m[1])
  : Array.isArray(v) ? v.flatMap(refsOf)
  : (v && typeof v === 'object') ? Object.values(v).flatMap(refsOf) : [];
const unstable = (t) => !!t && t.layer === 'primitive' && (t.status === 'experimental' || t.status === 'deprecated');
const getMap = (obj, key) => obj instanceof Map ? obj.get(key) : (obj && Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined);
const hasMap = (obj, key) => obj instanceof Map ? obj.has(key) : !!(obj && Object.prototype.hasOwnProperty.call(obj, key));

export function checkLifecycle({ tokens, componentTokens = [], highOverrides = new Map(), brandOverrides = {} }) {
  const errors = [];
  const byPath = new Map(tokens.map((t) => [t.id, t]));

  function walk(tk, mode, opts, seen, out) {
    if (!tk) return;
    const key = `${tk.id}|${mode || ''}|${opts.high ? 'high:' + opts.highMode : ''}|${opts.brand || ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (unstable(tk)) { out.push(tk); return; }
    if (tk.layer === 'primitive' && opts.brand && hasMap(brandOverrides[opts.brand], tk.cssVar)) {
      const raw = getMap(brandOverrides[opts.brand], tk.cssVar);
      // In a brand context this primitive's value is replaced by the brand override (a hex literal or references).
      for (const r of refsOf(raw)) walk(byPath.get(r), mode, { ...opts, brand: null }, seen, out);
      return;
    }
    let val;
    if (tk.layer === 'semantic' && opts.high && hasMap(highOverrides, tk.id)) {
      const h = getMap(highOverrides, tk.id);
      val = opts.highMode === 'dark' ? h.dark : h.light;
    } else if (mode && tk.modes && tk.modes[mode] !== undefined) {
      val = tk.modes[mode];
    } else {
      val = tk.value;
    }
    const vals = [val];
    if (tk.expression && tk.expression.formula && tk.expression.formula !== val) vals.push(tk.expression.formula);
    for (const v of vals) for (const r of refsOf(v)) walk(byPath.get(r), mode, opts, seen, out);
    // Typed fallback or composite values may carry references too (shadow objects, aliases).
    if (tk.typed !== undefined) for (const r of refsOf(tk.typed)) walk(byPath.get(r), mode, opts, seen, out);
  }

  const unique = (list) => { const m = new Map(); for (const t of list) if (!m.has(t.id)) m.set(t.id, t); return [...m.values()]; };
  const baseContexts = [
    ['default', null, { high: false }],
    ['dark', 'dark', { high: false }],
    ['compact', 'compact', { high: false }],
    ['spacious', 'spacious', { high: false }],
    ['reduced', 'reduced', { high: false }],
    ['contrast-high light', null, { high: true, highMode: 'light' }],
    ['contrast-high dark', 'dark', { high: true, highMode: 'dark' }],
  ];
  const brandNames = Object.keys(brandOverrides || {});
  const checkDeps = (owner, label, target) => {
    if (!target) return;
    for (const [ctxLabel, mode, opts] of baseContexts) {
      const out = [];
      walk(target, mode, opts, new Set(), out);
      for (const u of unique(out)) errors.push(`${owner.id} (${ctxLabel}): ${label} depends on ${u.status} primitive ${u.id}`);
    }
    for (const brand of brandNames) {
      for (const [mLabel, mode] of [['', null], [' dark', 'dark']]) {
        const out = [];
        walk(target, mode, { high: false, brand }, new Set(), out);
        for (const u of unique(out)) errors.push(`${owner.id} (brand ${brand}${mLabel}): ${label} depends on ${u.status} primitive ${u.id} through a brand override`);
      }
    }
  };

  for (const t of tokens) {
    if (t.layer !== 'semantic' || t.status === 'experimental' || t.status === 'deprecated' || t.cue) continue;
    checkDeps(t, 'stable semantic token', t);
  }
  for (const ct of componentTokens) {
    if (ct.status === 'experimental' || ct.status === 'deprecated') continue;
    for (const r of refsOf(ct.value)) checkDeps(ct, 'stable component token', byPath.get(r));
  }
  return errors;
}
