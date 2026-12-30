// ==========================================================================
// Shared: helpers for Atlas.forms
// ==========================================================================
// Shared helpers for the Forms group. Not a public component. Zero dependencies.

const registry = new WeakMap(); // element -> Map(name -> cleanup)

/**
 * Idempotent enhancer. Runs setup(el) once per element per name and returns a teardown for this call.
 * setup may return a cleanup function. Sets data-atlas-ready while enhanced.
 */
function enhance(name, root, selector, setup) {
  const scope = root || document;
  const els = Array.from(scope.querySelectorAll ? scope.querySelectorAll(selector) : []);
  if (scope.matches && scope.matches(selector)) els.unshift(scope);
  const mine = [];
  for (const el of els) {
    let map = registry.get(el);
    if (!map) registry.set(el, (map = new Map()));
    if (map.has(name)) continue;
    const cleanup = setup(el);
    // A setup that exits early (missing children, nothing to enhance) returns nothing.
    // Register nothing in that case, so adding the elements later can still initialise it.
    if (!cleanup) { map.delete(name); if (!map.size) el.removeAttribute('data-atlas-ready'); continue; }
    map.set(name, cleanup);
    el.setAttribute('data-atlas-ready', '');
    mine.push([el, map, cleanup]);
  }
  return () => {
    for (const [el, map, cleanup] of mine) {
      if (!map.has(name)) continue;
      cleanup();
      map.delete(name);
      if (!map.size) el.removeAttribute('data-atlas-ready');
    }
  };
}

/** User-visible string: data-atlas-label-<key> on the element or an ancestor, else the English default. {x} placeholders are filled from vars. */
function label$2(el, key, fallback, vars = {}) {
  const host = el && el.closest ? el.closest(`[data-atlas-label-${key}]`) : null;
  const text = host ? host.getAttribute(`data-atlas-label-${key}`) : fallback;
  return text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}

const lang = (el) => (el.closest('[lang]') || document.documentElement).getAttribute('lang') || undefined;
const isRtl$1 = (el) => getComputedStyle(el).direction === 'rtl';
const isDisabled = (el) => el.disabled || el.getAttribute('aria-disabled') === 'true';

// aria-disabled and aria-busy preserve focus, so block their native click activation here.
// This runs in capture before button-level and delegated application click handlers.
document.addEventListener('click', (e) => {
  const inactive = e.target.closest?.('.atlas-button[aria-disabled="true"], .atlas-button[aria-busy="true"], .atlas-icon-button[aria-disabled="true"], .atlas-icon-button[aria-busy="true"], .atlas-fab[aria-disabled="true"], .atlas-toggle-button[aria-disabled="true"]');
  if (!inactive) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);

/** Native-looking input and change events for programmatic value changes. */
function fireNative(input) {
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Combine several cleanup functions. */
const all$1 = (...fns) => () => fns.forEach((f) => f && f());

/** Add an id token to aria-describedby without losing existing ones. */
function describe(el, id, on = true) {
  const set = new Set((el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  if (on) set.add(id); else set.delete(id);
  if (set.size) el.setAttribute('aria-describedby', [...set].join(' '));
  else el.removeAttribute('aria-describedby');
}

const SVG = {
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true" data-icon="show"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke-width="2"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" aria-hidden="true" data-icon="hide"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke-width="2"/><path d="M3 3l18 18" stroke-width="2"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-width="2" stroke-linecap="round"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke-width="2" stroke-linecap="round"/></svg>',
  key: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4.5" stroke-width="2"/><path d="M12.5 12H21M18 12v3M15 12v2" stroke-width="2" stroke-linecap="round"/></svg>',
};

/** Behaviour hook: data-atlas-<name> first, then the deprecated plain data-<name> (kept for one release). */
const hook$1 = (el, name) => (el.hasAttribute(`data-atlas-${name}`) ? el.getAttribute(`data-atlas-${name}`) : el.getAttribute(`data-${name}`));
const hasHook$1 = (el, name) => el.hasAttribute(`data-atlas-${name}`) || el.hasAttribute(`data-${name}`);
/** Selector matching either spelling of a hook, optionally with a value. */
const hookSel = (name, value) => (value === undefined ? `[data-atlas-${name}], [data-${name}]` : `[data-atlas-${name}="${value}"], [data-${name}="${value}"]`);

/** Positions a popup under its anchor using the shared positioner (flips, clamps, RTL aware). */
function placeFixed(popup, anchor, { gap = 4 } = {}) {
  popup.style.setProperty('--_w', `${anchor.getBoundingClientRect().width}px`);
  place(anchor, popup, { side: 'block-end', align: 'start', offset: gap, flip: true });
}

