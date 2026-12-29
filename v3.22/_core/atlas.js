// ==========================================================================
// Atlas Design 3.22: all component scripting in one file, assembled from _core/src/*.js. Edit the sources, not this file.
// Load it in <head> without defer: part 1 applies the saved theme and brand and the page's density and font before
// the page paints (no flash); the rest waits for the DOM, then enhances every Atlas component.
// Only interactive components have a section here (73 of 116 components); the rest are CSS-only or native HTML.
// Public API: window.Atlas (init, prefs, theme, density, language, toast, announce, openDialog, ...).
//
// Contents
//     1. Pre-paint preferences (runs immediately; ES5 on purpose)
//     2. Helper: events
//     3. Helper: id
//     4. Helper: live-region
//     5. Helper: theme
//     6. Helper: position
//     7. Shared: helpers for Atlas.forms
//     8. Component: toggle-button (Atlas.forms)
//     9. Component: field (Atlas.forms)
//    10. Component: password-field (Atlas.forms)
//    11. Component: textarea (Atlas.forms)
//    12. Component: search-field (Atlas.forms)
//    13. Component: number-field (Atlas.forms)
//    14. Component: checkbox (Atlas.forms)
//    15. Component: slider (Atlas.forms)
//    16. Component: listbox (Atlas.forms)
//    17. Component: file-upload (Atlas.forms)
//    18. Component: pin-input (Atlas.forms)
//    19. Component: error-summary (Atlas.forms)
//    20. Component: combobox (Atlas.forms)
//    21. Component: date-picker (Atlas.forms)
//    22. Component: datetime (Atlas.forms)
//    23. Namespace: Atlas.forms (registers its components)
//    24. Shared: helpers for Atlas.overlays
//    25. Component: dialog (Atlas.overlays)
//    26. Component: alert-dialog (Atlas.overlays)
//    27. Component: popover (Atlas.overlays)
//    28. Component: drawer (Atlas.overlays)
//    29. Component: tooltip (Atlas.overlays)
//    30. Component: icon tooltip (auto composition for icon-only controls)
//    31. Component: toggletip (Atlas.overlays)
//    32. Component: menu (Atlas.overlays)
//    33. Component: toast (Atlas.overlays)
//    34. Component: alert (Atlas.overlays)
//    35. Component: banner (Atlas.overlays)
//    36. Component: tabs (Atlas.overlays)
//    37. Component: stepper (Atlas.overlays)
//    38. Component: accordion (Atlas.overlays)
//    39. Component: disclosure (Atlas.overlays)
//    40. Component: pagination (Atlas.overlays)
//    41. Component: navbar (Atlas.overlays)
//    42. Navbar megamenu enhancement (Atlas.overlays)
//    43. Component: sidenav (Atlas.overlays)
//    44. Component: toolbar (Atlas.overlays)
//    45. Component: tree-view (Atlas.overlays)
//    46. Namespace: Atlas.overlays (registers its components)
//    47. Shared: helpers for Atlas.data
//    48. Component: table (Atlas.data)
//    49. Component: tag (Atlas.data)
//    50. Component: carousel (Atlas.data)
//    51. Component: code-block (Atlas.data)
//    52. Component: data-grid (Atlas.data)
//    53. Namespace: Atlas.data (registers its components)
//    54. Shared: calendar engine for Atlas.extended
//    55. Component: calendar (Atlas.extended)
//    56. Component: date-range (Atlas.extended)
//    57. Component: time-picker (Atlas.extended)
//    58. Component: tag-input (Atlas.extended)
//    59. Component: rating (Atlas.extended)
//    60. Component: split-button (Atlas.extended)
//    61. Component: avatar-group (Atlas.extended)
//    62. Component: load-more (pattern enhancer)
//    63. Component: meter (Atlas.extended)
//    64. Component: progress-circle (Atlas.extended)
//    65. Component: kbd (Atlas.extended)
//    66. Component: fab (Atlas.extended)
//    67. Component: bottom-navigation (Atlas.extended)
//    68. Component: menubar (Atlas.extended)
//    69. Component: hover-card (Atlas.extended)
//    70. Component: command-palette (Atlas.extended)
//    71. Component: toc (Atlas.extended)
//    72. Component: navigation-rail (Atlas.extended)
//    73. Component: context-menu (Atlas.extended)
//    74. Component: sparkline (Atlas.extended)
//    75. Component: filter-bar (Atlas.extended)
//    76. Component: split-pane (Atlas.extended)
//    77. Component: transfer-list (Atlas.extended)
//    78. Component: inline-edit (Atlas.extended)
//    79. Component: copy-button (Atlas.extended)
//    80. Component: bottom-sheet (Atlas.extended)
//    81. Component: range-slider (Atlas.extended)
//    82. Component: color-picker (Atlas.extended)
//    83. Component: masked-input (Atlas.extended)
//    84. Component: lightbox (Atlas.extended)
//    85. Component: tour (Atlas.extended)
//    86. Namespace: Atlas.extended (registers its components)
//    87. Format: numbers, money and dates
//    88. Telemetry: opt-in adoption events (off by default)
//    89. Component: passkey-button (Atlas.forms)
//    90. Component: notification-row (Atlas.extended)
//    91. Shared helper: the current year (no specification of its own)
//    92. Component: filter-pills (Atlas.extended)
//    93. Headless primitives: behaviour separated from styling (Atlas.headless)
//    94. Motion helpers (Atlas): count-up
//    95. Shared helper: focus ring for embedded frames (no specification of its own)
//    96. Entry
// ==========================================================================

// ==========================================================================
// Pre-paint preferences (runs immediately; ES5 on purpose)
// ==========================================================================
(function () {
  var d = document.documentElement, p = {};
  var attr = { theme: 'data-theme', brand: 'data-brand', density: 'data-density', font: 'data-font' };
  var opt = { theme: ['light', 'dark', 'auto'], density: ['compact', 'comfortable', 'spacious'], font: ['abeezee', 'inter'] };
  var def = { theme: 'light', brand: 'default', density: 'comfortable', font: 'inter' };
  // Theme and brand are stored preferences. Density and font belong to the page: a stored value from
  // an older version never overrides the page's own attributes.
  var stored = { theme: 1, brand: 1 };
  function ok(k, v) {
    if (k === 'brand') return typeof v === 'string' && /^[a-z0-9-]+$/i.test(v);
    return opt[k].indexOf(v) > -1;
  }
  try { p = JSON.parse(localStorage.getItem('atlas:prefs')) || {}; } catch (e) { p = {}; }
  if (typeof p !== 'object') p = {};
  if (p.theme === 'high-contrast') p.theme = 'auto'; // removed theme name
  try {
    for (var k in def) {
      var v = stored[k] ? p[k] : undefined;
      if (!ok(k, v)) { v = d.getAttribute(attr[k]); if (!ok(k, v)) v = def[k]; }
      d.setAttribute(attr[k], v);
    }
  } catch (e) {}
})();

var Atlas = (function (exports) {
'use strict';
// ==========================================================================
// Helper: events
// ==========================================================================
// Event contract: every Atlas event is a CustomEvent named "atlas:<name>", bubbles and is composed.
const NS$2 = 'atlas';

function emit(target, name, detail = {}, { cancelable = false } = {}) {
  const event = new CustomEvent(`${NS$2}:${name}`, { detail, bubbles: true, composed: true, cancelable });
  target.dispatchEvent(event);
  return event;
}

function on(target, name, handler, options) {
  const type = `${NS$2}:${name}`;
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

// ==========================================================================
// Helper: id
// ==========================================================================
// Unique, stable-per-page ids for aria-labelledby, aria-controls and friends.
let n = 0;
const uid = (prefix = 'atlas') => `${prefix}-${++n}`;

// ==========================================================================
// Helper: live-region
// ==========================================================================
// Screen reader announcements. Use for results that change without moving focus (toasts, filters, async saves).
const regions = {};

function region(politeness) {
  if (regions[politeness]?.isConnected) return regions[politeness];
  const el = document.createElement('div');
  el.className = 'atlas-sr-only';
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  if (politeness === 'assertive') el.setAttribute('role', 'alert');
  else el.setAttribute('role', 'status');
  document.body.appendChild(el);
  return (regions[politeness] = el);
}

function announce(message, { politeness = 'polite' } = {}) {
  if (typeof document === 'undefined') return;
  const el = region(politeness);
  el.textContent = '';
  // Re-setting text on the next frame makes repeated identical messages announce again.
  requestAnimationFrame(() => { el.textContent = message; });
}

// ==========================================================================
// Helper: theme
// ==========================================================================
// Preferences: theme and brand are stored per browser and applied as attributes on <html>. Density and font belong to the page (data-density, data-font): a stored value never changes them, so the site keeps spacious density and ABeeZee outside the Live components preview. Motion follows the operating system setting.

const KEY = 'atlas:prefs';
const root = () => document.documentElement;

const options = {
  theme: ['light', 'dark', 'auto'],
  density: ['compact', 'comfortable', 'spacious'],
  font: ['abeezee', 'inter'],
};

const attr = { theme: 'data-theme', brand: 'data-brand', density: 'data-density', font: 'data-font' };
const fallback = { theme: 'light', brand: 'default', density: 'comfortable', font: 'inter' };
const STORED = ['theme', 'brand'];

// Storage: one key, localStorage inside try/catch, with an in-memory copy when storage is blocked.
let memory = {};
const readStore = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return { ...memory }; }
};
const writeStore = (v) => { memory = { ...v }; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked: memory copy only */ } };

function valid(key, value) {
  if (key === 'brand') return typeof value === 'string' && /^[a-z0-9-]+$/i.test(value);
  return !!options[key]?.includes(value);
}

/** Keep only valid pairs. A removed theme name (for example "high-contrast") becomes "auto". */
function clean(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const src = { ...raw };
  if (src.theme === 'high-contrast') src.theme = 'auto';
  for (const k of Object.keys(attr)) if (valid(k, src[k])) out[k] = src[k];
  return out;
}

/** Stored preferences are theme and brand only: density and font are set by the page. */
function cleanStored(raw) {
  const all = clean(raw);
  const out = {};
  for (const k of STORED) if (all[k] !== undefined) out[k] = all[k];
  return out;
}

function get() {
  const el = root();
  const out = {};
  for (const k of Object.keys(fallback)) { const v = el.getAttribute(attr[k]); out[k] = valid(k, v) ? v : fallback[k]; }
  return out;
}

/** The theme actually showing, with "auto" resolved against the OS. */
function resolvedTheme() {
  const t = get().theme;
  if (t !== 'auto') return t;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(partial) {
  const el = root();
  const changed = {};
  for (const [k, v] of Object.entries(partial)) {
    if (!(k in attr) || !valid(k, v)) continue;
    if (el.getAttribute(attr[k]) !== v) { el.setAttribute(attr[k], v); changed[k] = v; }
  }
  return changed;
}

function set(partial, { persist = true } = {}) {
  const input = clean(partial);
  const changed = apply(input);
  if (persist) {
    const keep = {};
    for (const k of STORED) if (input[k] !== undefined) keep[k] = input[k];
    if (Object.keys(keep).length) writeStore({ ...cleanStored(readStore()), ...keep });
  }
  if (Object.keys(changed).length) emit(document, 'prefschange', { changed, prefs: get() });
  syncControls();
  return get();
}

function reset() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  memory = {};
  const el = root();
  for (const k of STORED) el.removeAttribute(attr[k]);
  emit(document, 'prefschange', { changed: {}, prefs: get(), reset: true });
  syncControls();
}

/** Make every stored preference explicit and drop stale density/font keys an older version saved. */
function applyStored() {
  const raw = readStore();
  const saved = cleanStored(raw);
  if (raw && typeof raw === 'object' && Object.keys(raw).some((k) => !STORED.includes(k) || clean(raw)[k] !== raw[k])) {
    try { if (Object.keys(saved).length) localStorage.setItem(KEY, JSON.stringify(saved)); else localStorage.removeItem(KEY); } catch { /* ignore */ }
  }
  const cur = get();
  const toApply = { ...cur, ...saved };
  const changed = apply(toApply);
  if (Object.keys(changed).length) emit(document, 'prefschange', { changed, prefs: get() });
  syncControls();
}

// Local switchers: any <select data-pref="data-theme|data-brand|data-density"> reads and writes the shared store.
const prefKey = (name) => Object.keys(attr).find((k) => attr[k] === name);
function syncControls() {
  if (typeof document === 'undefined') return;
  const p = get();
  for (const el of document.querySelectorAll('select[data-pref]')) {
    const k = prefKey(el.getAttribute('data-pref'));
    if (k && el.value !== p[k] && [...el.options].some((o) => o.value === p[k])) el.value = p[k];
  }
}

let booted = false;
/** Apply saved preferences and keep following them (other tabs, a parent docs page, local switchers). Safe to call more than once. */
function init$19() {
  applyStored();
  if (booted || typeof window === 'undefined') return get();
  booted = true;
  // Other tabs and windows.
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) applyStored(); });
  // Back/forward cache restores a page without running scripts: re-read the store.
  window.addEventListener('pageshow', (e) => { if (e.persisted) applyStored(); });
  // A parent page (the docs preview frames) pushes its prefs here. Never persisted from this side.
  window.addEventListener('message', (e) => {
    const p = e.data && e.data.atlasPrefs;
    if (!p || e.source !== window.parent || window.parent === window) return;
    const input = clean(p);
    const changed = apply(input);
    if (Object.keys(changed).length) emit(document, 'prefschange', { changed, prefs: get(), fromParent: true });
    syncControls();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLSelectElement) || !el.hasAttribute('data-pref')) return;
    const k = prefKey(el.getAttribute('data-pref'));
    if (k) set({ [k]: el.value });
  });
  return get();
}

// Convenience shortcuts
const theme$1 = { get: () => get().theme, set: (v) => set({ theme: v }), resolved: resolvedTheme,
  toggle: () => set({ theme: resolvedTheme() === 'dark' ? 'light' : 'dark' }) };
const brand$1 = { get: () => get().brand, set: (v) => set({ brand: v }) };
const density$1 = { get: () => get().density, set: (v) => set({ density: v }) };

var theme$2 = /*#__PURE__*/Object.freeze({
__proto__: null,
brand: brand$1,
density: density$1,
get: get,
init: init$19,
options: options,
reset: reset,
resolvedTheme: resolvedTheme,
set: set,
theme: theme$1
});
// ==========================================================================
// Helper: position
// ==========================================================================
// Atlas positioner: place a top-layer floating element next to an anchor. Logical, RTL-aware, flips, clamps.
//
// API
//   place(anchor, floating, { side, align, offset, matchWidth, flip })
//     side:   'block-end' (default) | 'block-start' | 'inline-end' | 'inline-start'   (logical, mirrored in RTL)
//     align:  'start' (default) | 'center' | 'end'                                      (cross axis, logical)
//     offset: gap in px (default 4);  matchWidth: min inline size = anchor width;  flip: use opposite side if no room
//   autoPlace(anchor, floating, options) -> stop()   place now and re-place on scroll / resize / floating resize
//   isRtl(el)
// Writes ONLY custom properties on `floating`: --_x (inline-start offset), --_y (block-start offset),
// --_max-block, --_min-inline; and attributes data-side (final side), data-placed.
// CSS maps them: `inset-block: var(--_y) auto; inset-inline: var(--_x) auto; position: fixed; margin: 0;`
// Opt in to CSS anchor positioning with data-atlas-positioning="anchor" (JS path stays the default;
// html.atlas-no-anchor disables the enhancement). Floating element must be in the top layer (popover/dialog).
const isRtl$2 = (el) => getComputedStyle(el).direction === 'rtl';


const SIDE$1 = { 'block-end': 'bottom', 'block-start': 'top', 'inline-end': 'inline-end', 'inline-start': 'inline-start' };
const OPPOSITE = { 'block-end': 'block-start', 'block-start': 'block-end', 'inline-end': 'inline-start', 'inline-start': 'inline-end' };
const MARGIN = 8;
const supportsAnchor = () => typeof CSS !== 'undefined' && CSS.supports && CSS.supports('anchor-name', '--a') && !document.documentElement.classList.contains('atlas-no-anchor');
let anchorCount = 0;

/**
 * Place a top-layer floating element next to an anchor.
 * Writes only custom properties: --_x (inline-start offset), --_y (block-start offset),
 * --_max-block, --_min-inline. CSS turns them into logical insets.
 * Opt in to CSS anchor positioning with data-atlas-positioning="anchor" on the floating element.
 */
function place(anchor, floating, { side = 'block-end', align = 'start', offset = 4, matchWidth = false, flip = true } = {}) {
  if (floating.getAttribute('data-atlas-positioning') === 'anchor' && supportsAnchor()) {
    if (!anchor.style.getPropertyValue('--_anchor')) {
      const name = `--atlas-anchor-${++anchorCount}`;
      anchor.style.setProperty('--_anchor', name);
      floating.style.setProperty('--_anchor', name);
    }
    const span = align === 'end' ? 'span-inline-start' : align === 'center' ? '' : 'span-inline-end';
    const areaSide = side.startsWith('block') ? side : side;
    floating.style.setProperty('--_area', `${areaSide} ${span}`.trim());
    floating.setAttribute('data-placed', '');
    floating.setAttribute('data-side', side);
    return;
  }
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const rtl = isRtl$2(floating);
  floating.style.setProperty('--_x', '0px');
  floating.style.setProperty('--_y', '0px');
  floating.style.setProperty('--_min-inline', matchWidth ? `${anchor.getBoundingClientRect().width}px` : '0px');
  floating.style.setProperty('--_max-block', `${vh - MARGIN * 2}px`);
  const a = anchor.getBoundingClientRect();
  let w = floating.offsetWidth;
  let h = floating.offsetHeight;

  const physical = (s) => (s === 'inline-end' ? (rtl ? 'left' : 'right') : s === 'inline-start' ? (rtl ? 'right' : 'left') : SIDE$1[s]);
  const room = (s) => {
    const p = physical(s);
    return p === 'bottom' ? vh - a.bottom - offset - MARGIN : p === 'top' ? a.top - offset - MARGIN
      : p === 'right' ? vw - a.right - offset - MARGIN : a.left - offset - MARGIN;
  };
  const need = (s) => (physical(s) === 'top' || physical(s) === 'bottom' ? h : w);
  let chosen = side;
  if (flip && room(side) < need(side) && room(OPPOSITE[side]) > room(side)) chosen = OPPOSITE[side];

  const p = physical(chosen);
  let left; let top;
  if (p === 'bottom' || p === 'top') {
    top = p === 'bottom' ? a.bottom + offset : a.top - h - offset;
    if (align === 'center') left = a.left + (a.width - w) / 2;
    else if ((align === 'start') !== rtl) left = a.left; // start in LTR, end in RTL: left edges align
    else left = a.right - w;
  } else {
    left = p === 'right' ? a.right + offset : a.left - w - offset;
    if (align === 'center') top = a.top + (a.height - h) / 2;
    else top = align === 'end' ? a.bottom - h : a.top;
  }
  // Keep inside the viewport, then constrain height so long menus scroll instead of overflowing.
  if (p === 'bottom' || p === 'top') {
    const avail = Math.max(room(chosen), 96);
    if (h > avail) { floating.style.setProperty('--_max-block', `${avail}px`); h = Math.min(h, avail); if (p === 'top') top = a.top - h - offset; }
  }
  left = Math.min(Math.max(left, MARGIN), Math.max(MARGIN, vw - w - MARGIN));
  top = Math.min(Math.max(top, MARGIN), Math.max(MARGIN, vh - h - MARGIN));
  floating.style.setProperty('--_x', `${rtl ? vw - (left + w) : left}px`);
  floating.style.setProperty('--_y', `${top}px`);
  floating.setAttribute('data-side', chosen);
  floating.setAttribute('data-placed', '');
}

/** Place now and keep placed on scroll/resize until stop() is called. */
function autoPlace$1(anchor, floating, options) {
  let frame = 0;
  const run = () => { frame = 0; if (anchor.isConnected && floating.isConnected) place(anchor, floating, options); };
  const queue = () => { if (!frame) frame = requestAnimationFrame(run); };
  place(anchor, floating, options);
  window.addEventListener('scroll', queue, { capture: true, passive: true });
  window.addEventListener('resize', queue, { passive: true });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(queue) : null;
  ro?.observe(floating);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', queue, { capture: true });
    window.removeEventListener('resize', queue);
    ro?.disconnect();
    floating.removeAttribute('data-placed');
  };
}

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

// ==========================================================================
// Component: toggle-button (Atlas.forms)
// ==========================================================================
// toggle-button: flips aria-pressed on click. Label never changes.

function init$18(root = document) {
  return enhance('toggle-button', root, '.atlas-toggle-button', (el) => {
    const added = !el.hasAttribute('aria-pressed');
    if (added) el.setAttribute('aria-pressed', 'false');
    const onClick = () => {
      if (isDisabled(el)) return;
      const value = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', String(value));
      emit(el, 'change', { value, source: 'toggle-button' });
    };
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('click', onClick);
      if (added) el.removeAttribute('aria-pressed');
    };
  });
}

// ==========================================================================
// Component: field (Atlas.forms)
// ==========================================================================
// field: wires label, hint and error ids into aria-describedby, syncs aria-invalid with the error text,
// and (with data-atlas-validate; data-validate is deprecated) shows native validation messages on blur/change.

const CONTROL = 'input:not([type="hidden"]):not([type="button"]):not([type="submit"]), select, textarea, [role="combobox"], [role="listbox"], [role="slider"]';

function init$17(root = document) {
  return enhance('field', root, '.atlas-field', (field) => {
    const isFieldset = field.localName === 'fieldset';
    const controls = [...field.querySelectorAll(CONTROL)].filter((c) => !c.closest('.atlas-field__error, .atlas-field__hint'));
    const target = isFieldset ? field : controls[0];
    if (!target) return;

    const labelEl = field.querySelector('.atlas-field__label');
    if (labelEl && !isFieldset && labelEl.localName === 'label' && !labelEl.hasAttribute('for') && !target.closest('label')) {
      if (!target.id) target.id = uid('atlas-field-control');
      labelEl.setAttribute('for', target.id);
    }

    const hint = field.querySelector('.atlas-field__hint');
    let error = field.querySelector('.atlas-field__error');
    // data-atlas-validate needs an error paragraph to show the message in; add one when the markup has none.
    if (!error && !isFieldset && hasHook$1(field, 'validate')) {
      error = document.createElement('p');
      error.className = 'atlas-field__error';
      error.hidden = true;
      field.appendChild(error);
    }
    const counter = field.querySelector('.atlas-field__counter');
    for (const part of [hint, error]) if (part && !part.id) part.id = uid('atlas-field-part');
    if (hint) describe(target, hint.id);

    const syncError = () => {
      if (!error) return;
      const shown = !error.hidden && error.textContent.trim() !== '';
      describe(target, error.id, shown);
      if (isFieldset) return;
      if (shown) target.setAttribute('aria-invalid', 'true');
      else if (target.getAttribute('aria-invalid') === 'true') target.removeAttribute('aria-invalid');
    };
    syncError();
    let mo;
    if (error && typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(syncError);
      mo.observe(error, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
    }
    if (counter) {
      if (!counter.id) counter.id = uid('atlas-field-part');
      // Counter text is read on demand (aria-describedby on focus), not announced per keystroke. A counter the
      // textarea enhancer marks aria-hidden is dropped from the description, so only join it while it is exposed.
      describe(target, counter.id, !counter.hasAttribute('aria-hidden'));
    }

    const cleanups = [() => mo && mo.disconnect()];
    if (hasHook$1(field, 'validate') && error && !isFieldset) {
      let said = '';
      const validate = () => {
        const ok = target.validity ? target.validity.valid : true; // not checkValidity(): it would re-fire 'invalid'
        const message = ok ? '' : (hook$1(field, 'error-message') || target.validationMessage);
        error.textContent = message;
        error.hidden = ok;
        syncError();
        // Announce a message that appears on blur, once per message, so it is heard without moving focus back.
        if (message && message !== said) announce(message);
        said = message;
      };
      const onInvalid = (e) => { e.preventDefault(); validate(); };
      target.addEventListener('blur', validate);
      target.addEventListener('change', validate);
      target.addEventListener('invalid', onInvalid);
      cleanups.push(() => {
        target.removeEventListener('blur', validate);
        target.removeEventListener('change', validate);
        target.removeEventListener('invalid', onInvalid);
      });
    }
    return all$1(...cleanups);
  });
}

// ==========================================================================
// Component: password-field (Atlas.forms)
// ==========================================================================
// password-field: show/hide toggle. Label stays "Show password"; aria-pressed carries the state. Paste is never blocked.

function init$16(root = document) {
  return enhance('password-field', root, '.atlas-password-field', (host) => {
    const input = host.querySelector('.atlas-password-field__input, input[type="password"], input[type="text"]');
    if (!input) return;
    let toggle = host.querySelector('.atlas-password-field__toggle');
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'atlas-password-field__toggle';
      toggle.innerHTML = SVG.eye + SVG.eyeOff;
      host.appendChild(toggle);
    }
    if (!toggle.hasAttribute('aria-label') && !toggle.textContent.trim()) toggle.setAttribute('aria-label', label$2(host, 'show-password', 'Show password'));
    toggle.setAttribute('aria-pressed', String(input.type === 'text'));
    toggle.type = 'button';
    // A toggle the script created (or an authored one) follows a disabled input.
    if (input.disabled) toggle.disabled = true;

    const set = (visible) => {
      const start = input.selectionStart, end = input.selectionEnd;
      input.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(visible));
      try { input.setSelectionRange(start, end); } catch (_) { /* some types have no selection */ }
      emit(host, 'toggle', { open: visible, source: 'password-field' });
    };
    const onClick = () => set(input.type === 'password');
    // Hide again on submit so the value never lingers visible after a navigation or back button.
    const form = input.form;
    const onSubmit = () => { if (input.type === 'text') set(false); };
    toggle.addEventListener('click', onClick);
    if (form) form.addEventListener('submit', onSubmit);
    return () => {
      toggle.removeEventListener('click', onClick);
      if (form) form.removeEventListener('submit', onSubmit);
    };
  });
}

// ==========================================================================
// Component: textarea (Atlas.forms)
// ==========================================================================
// textarea: character counter. Visible count updates per key (aria-hidden); screen readers hear thresholds only.
// data-max is a soft limit: from the first input the script sets aria-invalid when the count passes it and clears it
// when the count comes back. An author's own aria-invalid survives init, and the error message stays theirs to write.

const THRESHOLDS = [0.8, 0.9, 1];

function init$15(root = document) {
  return enhance('textarea', root, '.atlas-textarea', (ta) => {
    const field = ta.closest('.atlas-field');
    const counter = field && field.querySelector('.atlas-field__counter');
    const max = Number(ta.getAttribute('maxlength') || ta.getAttribute('data-max') || 0);
    if (!counter || !max) return;
    const soft = !ta.hasAttribute('maxlength');
    let said = -1;
    let over = null; // the soft limit's own state; the author's aria-invalid is never touched at init
    const render = (silent) => {
      const n = ta.value.length;
      counter.textContent = `${n} / ${max}`;
      counter.setAttribute('aria-hidden', 'true');
      counter.dataset.state = n > max ? 'over' : n === max ? 'limit' : 'ok';
      // data-max is a soft limit: only the script's own over state changes aria-invalid, and the error text stays the author's.
      if (soft) {
        const nowOver = n > max;
        if (nowOver !== over) {
          over = nowOver;
          ta.setAttribute('aria-invalid', nowOver ? 'true' : 'false');
        }
      }
      const level = THRESHOLDS.reduce((acc, t, i) => (n >= max * t ? i : acc), -1);
      if (level > said && silent !== true) announce(label$2(ta, 'remaining', '{n} characters remaining', { n: Math.max(max - n, 0) }));
      said = level;
    };
    const onInput = () => render();
    ta.addEventListener('input', onInput);
    render(true); // initial value is not announced
    return () => ta.removeEventListener('input', onInput);
  });
}

// ==========================================================================
// Component: search-field (Atlas.forms)
// ==========================================================================
// search-field: clear button visibility, Escape to clear, atlas:change on clear.

function init$14(root = document) {
  return enhance('search-field', root, '.atlas-search-field', (host) => {
    const input = host.querySelector('input[type="search"], .atlas-search-field__input');
    if (!input) return;
    let clear = host.querySelector('.atlas-search-field__clear');
    let created = false;
    let named = false;
    if (!clear) {
      clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'atlas-search-field__clear';
      clear.innerHTML = SVG.x;
      host.appendChild(clear);
      created = true;
    }
    if (!clear.hasAttribute('aria-label') && !clear.textContent.trim()) {
      clear.setAttribute('aria-label', label$2(host, 'clear', 'Clear search'));
      named = true;
    }
    clear.type = 'button';

    const locked = () => input.disabled || input.readOnly;
    const sync = () => {
      clear.hidden = input.value === '';
      clear.disabled = input.disabled;
    };
    const doClear = (source) => {
      if (locked() || input.value === '') return;
      input.value = '';
      fireNative(input);
      sync();
      input.focus();
      emit(host, 'change', { value: '', source });
    };
    const onKey = (e) => { if (e.key === 'Escape' && !locked() && input.value !== '') { e.preventDefault(); doClear('escape'); } };
    const onClear = () => doClear('button');
    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
    input.addEventListener('search', sync);
    input.addEventListener('keydown', onKey);
    clear.addEventListener('click', onClear);
    sync();
    return () => {
      input.removeEventListener('input', sync);
      input.removeEventListener('change', sync);
      input.removeEventListener('search', sync);
      input.removeEventListener('keydown', onKey);
      clear.removeEventListener('click', onClear);
      if (named) clear.removeAttribute('aria-label');
      if (created) clear.remove();
    };
  });
}
// ==========================================================================
// Component: number-field (Atlas.forms)
// ==========================================================================
// number-field: stepper buttons (pointer only, tabindex=-1, aria-hidden), PageUp/PageDown big step, hold-to-repeat.
// Native <input type=number> keeps ArrowUp/ArrowDown. For type=text inputmode=decimal the same steps are applied by hand.

const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-width="2" stroke-linecap="round"/></svg>';
const MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke-width="2" stroke-linecap="round"/></svg>';

function step(input, dir, mult = 1) {
  if (input.disabled || input.readOnly) return false;
  const s = Number(input.step) > 0 ? Number(input.step) : 1;
  const min = input.min !== '' ? Number(input.min) : -Infinity;
  const max = input.max !== '' ? Number(input.max) : Infinity;
  const cur = Number(input.value === '' ? (dir > 0 ? (isFinite(min) ? min - s : 0) : (isFinite(max) ? max + s : 0)) : input.value);
  const decimals = (String(s).split('.')[1] || '').length;
  let next = cur + dir * s * mult;
  next = Math.min(max, Math.max(min, next));
  input.value = String(Number(next.toFixed(Math.max(decimals, 6))));
  fireNative(input);
}

function init$13(root = document) {
  return enhance('number-field', root, '.atlas-number-field', (host) => {
    const input = host.querySelector('.atlas-number-field__input, input');
    if (!input) return;
    let down = host.querySelector(hookSel('step','down'));
    let up = host.querySelector(hookSel('step','up'));
    const make = (kind, svg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atlas-number-field__step';
      b.setAttribute('data-atlas-step', kind);
      b.innerHTML = svg;
      return b;
    };
    if (!down && hasHook$1(host, 'steppers')) { down = make('down', MINUS); input.before(down); }
    if (!up && hasHook$1(host, 'steppers')) { up = make('up', PLUS); input.after(up); }
    for (const b of [down, up]) if (b) { b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }

    const big = () => Number(hook$1(host, 'big-step')) || 10;
    const locked = () => input.disabled || input.readOnly;
    const bounds = () => {
      const v = Number(input.value), min = input.min !== '' ? Number(input.min) : -Infinity, max = input.max !== '' ? Number(input.max) : Infinity;
      if (down) down.disabled = locked() || (input.value !== '' && v <= min);
      if (up) up.disabled = locked() || (input.value !== '' && v >= max);
    };

    let timer, interval;
    const stop = () => { clearTimeout(timer); clearInterval(interval); };
    const press = (dir) => (e) => {
      if (locked()) { bounds(); return; }
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault(); // keep focus where it was
      input.focus();
      step(input, dir);
      timer = setTimeout(() => { interval = setInterval(() => step(input, dir), 80); }, 400);
    };
    const handlers = [];
    const bind = (el, type, fn) => { el.addEventListener(type, fn); handlers.push(() => el.removeEventListener(type, fn)); };
    if (down) { bind(down, 'pointerdown', press(-1)); bind(down, 'click', (e) => { if (e.detail === 0) step(input, -1); }); }
    if (up) { bind(up, 'pointerdown', press(1)); bind(up, 'click', (e) => { if (e.detail === 0) step(input, 1); }); }
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) { if (down) bind(down, t, stop); if (up) bind(up, t, stop); }

    bind(input, 'keydown', (e) => {
      if (locked()) return;
      if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); step(input, e.key === 'PageUp' ? 1 : -1, big()); }
      // text + inputmode=decimal has no native stepping
      if (input.type !== 'number' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); step(input, e.key === 'ArrowUp' ? 1 : -1); }
    });
    bind(input, 'input', bounds);
    bind(input, 'change', bounds);
    bounds();
    const attrObserver = new MutationObserver(bounds);
    attrObserver.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly', 'min', 'max', 'step', 'value'] });
    return () => { stop(); attrObserver.disconnect(); handlers.forEach((f) => f()); };
  });
}

// ==========================================================================
// Component: checkbox (Atlas.forms)
// ==========================================================================
// checkbox: indeterminate from [data-indeterminate]; optional select-all parent via data-atlas-all="<css selector of children>".

function init$12(root = document) {
  return enhance('checkbox', root, 'input.atlas-checkbox__input[type="checkbox"]', (box) => {
    if (hasHook$1(box, 'indeterminate')) box.indeterminate = true;
    const clear = () => { if (box.indeterminate && !box.hasAttribute('data-atlas-all')) { box.indeterminate = false; box.removeAttribute('data-indeterminate'); box.removeAttribute('data-atlas-indeterminate'); } };
    box.addEventListener('change', clear);
    const cleanups = [() => box.removeEventListener('change', clear)];

    const sel = box.getAttribute('data-atlas-all');
    if (sel) {
      const scope = box.closest('form, fieldset, [data-atlas-scope]') || document;
      const kids = () => [...scope.querySelectorAll(sel)].filter((k) => k !== box);
      const sync = () => {
        const list = kids().filter((k) => !k.disabled);
        const n = list.filter((k) => k.checked).length;
        box.checked = list.length > 0 && n === list.length;
        box.indeterminate = n > 0 && n < list.length;
      };
      const onParent = () => {
        for (const k of kids()) if (!k.disabled && k.checked !== box.checked) { k.checked = box.checked; k.dispatchEvent(new Event('change', { bubbles: true })); }
        box.indeterminate = false;
        emit(box, 'change', { value: box.checked, source: 'select-all' });
      };
      const onKid = (e) => { if (e.target !== box && e.target.matches && e.target.matches(sel)) sync(); };
      box.addEventListener('change', onParent);
      scope.addEventListener('change', onKid);
      sync();
      cleanups.push(() => { box.removeEventListener('change', onParent); scope.removeEventListener('change', onKid); });
    }
    return () => cleanups.forEach((f) => f());
  });
}

// ==========================================================================
// Component: slider (Atlas.forms)
// ==========================================================================
// slider: fill percentage for single sliders; dual thumb (data-range) with two overlaid ranges, never crossing,
// plus optional numeric inputs [data-atlas-slider-number="min|max"] as the non-drag alternative (WCAG 2.5.7).
// Events: atlas:input while moving, atlas:change on commit; detail { value, source }, value a number or [min, max] with data-range.

const pct = (input, v = input.value) => {
  const min = Number(input.min || 0), max = Number(input.max || 100);
  return max === min ? 0 : ((Number(v) - min) / (max - min)) * 100;
};

function init$11(root = document) {
  return enhance('slider', root, '.atlas-slider', (host) => {
    const inputs = [...host.querySelectorAll('input[type="range"]')];
    if (!inputs.length) return;
    const out = host.querySelector('.atlas-slider__output');
    const unit = hook$1(host, 'unit') || '';
    const range = host.hasAttribute('data-range') && inputs.length === 2;
    const [a, b] = inputs;
    const numMin = host.querySelector(hookSel('slider-number','min'));
    const numMax = host.querySelector(hookSel('slider-number','max'));
    const control = host.querySelector('.atlas-slider__control') || host;

    const text = (v) => `${v}${unit}`;
    // aria-valuetext only carries the unit; without a unit the native value is announced as usual.
    const setValueText = (el, v) => { if (unit) el.setAttribute('aria-valuetext', text(v)); else el.removeAttribute('aria-valuetext'); };
    const render = () => {
      if (range) {
        const lo = Number(a.value), hi = Number(b.value);
        control.style.setProperty('--_start', `${pct(a)}%`);
        control.style.setProperty('--_end', `${pct(b)}%`);
        setValueText(a, lo);
        setValueText(b, hi);
        if (out) out.textContent = `${text(lo)} – ${text(hi)}`;
        if (numMin) numMin.value = a.value;
        if (numMax) numMax.value = b.value;
      } else {
        a.style.setProperty('--_fill', `${pct(a)}%`);
        setValueText(a, a.value);
        if (out) out.textContent = text(a.value);
      }
    };
    const clamp = (src) => {
      if (!range) return;
      if (Number(a.value) > Number(b.value)) { if (src === a) a.value = b.value; else b.value = a.value; }
    };
    const value = () => (range ? [Number(a.value), Number(b.value)] : Number(a.value));
    const onInput = (e) => { clamp(e.target); render(); emit(host, 'input', { value: value(), source: 'slider' }); };
    const onChange = (e) => { clamp(e.target); render(); emit(host, 'change', { value: value(), source: 'slider' }); };
    inputs.forEach((i) => { i.addEventListener('input', onInput); i.addEventListener('change', onChange); });

    const fromNumber = (target, num) => () => {
      const raw = String(num.value).trim();
      if (raw === '') { render(); return; }            /* empty: keep the slider where it is */
      const v = Number(raw);
      if (!Number.isFinite(v)) { render(); return; }
      const next = Math.min(Number(target.max), Math.max(Number(target.min), v));
      if (String(next) === target.value) { render(); return; }
      target.value = String(next);
      clamp(target);
      render();
      fireNative(target);
    };
    const onNumberBlur = () => { render(); };          /* restore the box to the slider value if left empty */
    const nm = numMin && fromNumber(a, numMin), nx = numMax && fromNumber(b, numMax);
    if (nm) { numMin.addEventListener('input', nm); numMin.addEventListener('change', nm); numMin.addEventListener('blur', onNumberBlur); }
    if (nx) { numMax.addEventListener('input', nx); numMax.addEventListener('change', nx); numMax.addEventListener('blur', onNumberBlur); }
    render();
    return () => {
      inputs.forEach((i) => { i.removeEventListener('input', onInput); i.removeEventListener('change', onChange); });
      if (nm) { numMin.removeEventListener('input', nm); numMin.removeEventListener('change', nm); numMin.removeEventListener('blur', onNumberBlur); }
      if (nx) { numMax.removeEventListener('input', nx); numMax.removeEventListener('change', nx); numMax.removeEventListener('blur', onNumberBlur); }
    };
  });
}

// ==========================================================================
// Component: listbox (Atlas.forms)
// ==========================================================================
// listbox (APG): one tab stop on the container, aria-activedescendant moves, options are not individually focusable.
// Single or multiple (aria-multiselectable). Typeahead, Home/End, Shift+Arrow ranges, Ctrl+A, Space toggles.

function init$10(root = document) {
  return enhance('listbox', root, '.atlas-listbox', (box) => {
    if (box.getAttribute('role') !== 'listbox') box.setAttribute('role', 'listbox');
    for (const o of box.querySelectorAll('.atlas-listbox__option')) { if (!o.hasAttribute('role')) o.setAttribute('role', 'option'); }
    if (!box.hasAttribute('tabindex')) box.tabIndex = 0;
    const multi = () => box.getAttribute('aria-multiselectable') === 'true';
    const horizontal = () => box.getAttribute('aria-orientation') === 'horizontal';
    const options = () => [...box.querySelectorAll('[role="option"]')];
    const enabled = () => options().filter((o) => o.getAttribute('aria-disabled') !== 'true');
    const val = (o) => (o.dataset.value !== undefined ? o.dataset.value : o.textContent.trim());
    const locked = () => box.getAttribute('aria-disabled') === 'true' || box.getAttribute('aria-readonly') === 'true' || box.hasAttribute('disabled');
    for (const o of options()) { if (!o.id) o.id = uid('atlas-option'); if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false'); }

    const hiddenName = hook$1(box, 'name');
    const syncHidden = () => {
      if (!hiddenName) return;
      box.querySelectorAll('input[data-atlas-hidden]').forEach((h) => h.remove());
      for (const o of options().filter((x) => x.getAttribute('aria-selected') === 'true')) {
        const h = document.createElement('input');
        h.type = 'hidden'; h.name = hiddenName; h.value = val(o); h.setAttribute('data-atlas-hidden', '');
        box.appendChild(h);
      }
    };
    const selectedValues = () => options().filter((o) => o.getAttribute('aria-selected') === 'true').map(val);

    let active = null, anchor = null, buffer = '', bufTimer;
    const setActive = (o) => {
      if (active) active.removeAttribute('data-active');
      active = o;
      if (!o) { box.removeAttribute('aria-activedescendant'); return; }
      o.setAttribute('data-active', '');
      box.setAttribute('aria-activedescendant', o.id);
      o.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const announceChange = (item, selected) => {
      if (!item) return; // an empty list has nothing to announce, and reading a value off nothing throws
      syncHidden();
      emit(box, 'select', { value: val(item), item, selected });
      emit(box, 'change', { value: multi() ? selectedValues() : (selectedValues()[0] ?? '') });
    };
    const choose = (o, on) => {
      if (!o || o.getAttribute('aria-disabled') === 'true' || box.getAttribute('aria-disabled') === 'true' || box.getAttribute('aria-readonly') === 'true') return;
      if (multi()) {
        const next = on === undefined ? o.getAttribute('aria-selected') !== 'true' : on;
        o.setAttribute('aria-selected', String(next));
        announceChange(o, next);
      } else {
        for (const x of options()) x.setAttribute('aria-selected', String(x === o));
        announceChange(o, true);
      }
    };
    const move = (list, from, delta) => {
      const i = list.indexOf(from);
      return list[Math.min(list.length - 1, Math.max(0, (i < 0 ? 0 : i + delta)))];
    };
    const rangeSelect = (to) => {
      if (!to) return;
      const list = enabled();
      const [lo, hi] = [list.indexOf(anchor), list.indexOf(to)].sort((x, y) => x - y);
      list.forEach((o, i) => o.setAttribute('aria-selected', String(i >= lo && i <= hi)));
      announceChange(to, true);
    };

    const onFocus = () => {
      if (!active || !box.contains(active)) setActive(options().find((o) => o.getAttribute('aria-selected') === 'true') || enabled()[0]);
      anchor = anchor || active;
    };
    const onKey = (e) => {
      if (e.altKey || e.metaKey) return;
      const list = enabled();
      let next = null;
      const prevKey = horizontal() ? (isRtl$1(box) ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
      const nextKey = horizontal() ? (isRtl$1(box) ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
      switch (e.key) {
        case nextKey: next = move(list, active, 1); break;
        case prevKey: next = move(list, active, -1); break;
        case 'Home': next = list[0]; break;
        case 'End': next = list[list.length - 1]; break;
        case ' ': e.preventDefault(); choose(active); return;
        case 'Enter': if (!multi()) { e.preventDefault(); choose(active, true); } return;
        case 'a': case 'A':
          if (e.ctrlKey && multi()) {
            e.preventDefault();
            if (locked() || !list.length) return; // nothing enabled to select, or the list takes no input
            list.forEach((o) => o.setAttribute('aria-selected', 'true'));
            anchor = active && list.includes(active) ? active : list[0];
            announceChange(anchor, true);
            return;
          }
          break;
      }
      if (!next && e.key.length === 1 && !e.ctrlKey) {
        buffer += e.key.toLowerCase();
        clearTimeout(bufTimer); bufTimer = setTimeout(() => { buffer = ''; }, 600);
        const start = Math.max(0, list.indexOf(active) + (buffer.length === 1 ? 1 : 0));
        const ordered = list.slice(start).concat(list.slice(0, start));
        next = ordered.find((o) => o.textContent.trim().toLowerCase().startsWith(buffer));
        if (!next) return;
      }
      if (!next) return;
      e.preventDefault();
      if (multi() && e.shiftKey && (e.key === nextKey || e.key === prevKey || e.key === 'Home' || e.key === 'End')) {
        setActive(next); rangeSelect(next);
      } else {
        setActive(next); anchor = next;
      }
    };
    const onClick = (e) => {
      const o = e.target.closest('[role="option"]');
      if (!o || !box.contains(o) || o.getAttribute('aria-disabled') === 'true') return;
      setActive(o);
      if (multi() && e.shiftKey && anchor) rangeSelect(o);
      else { anchor = o; choose(o); }
    };
    box.addEventListener('focus', onFocus);
    box.addEventListener('keydown', onKey);
    box.addEventListener('click', onClick);
    syncHidden();
    return () => {
      clearTimeout(bufTimer);
      box.removeEventListener('focus', onFocus);
      box.removeEventListener('keydown', onKey);
      box.removeEventListener('click', onClick);
      box.querySelectorAll('input[data-atlas-hidden]').forEach((h) => h.remove());
      if (active) active.removeAttribute('data-active');
      box.removeAttribute('aria-activedescendant');
    };
  });
}

// ==========================================================================
// Component: file-upload (Atlas.forms)
// ==========================================================================
// file-upload: real <input type=file> stays the primary control. Drag and drop is additive (2.5.7).
// Validates size/type/count, lists files with remove buttons, announces changes politely.
// Labels: data-atlas-label-type-rejected, -too-large, -too-many-one, -too-many-other, -remove, -removed, -selected-one, -selected-other.

function matchesAccept(file, accept) {
  if (!accept) return true;
  return accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).some((rule) => {
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
    return file.type.toLowerCase() === rule;
  });
}

function init$$(root = document) {
  return enhance('file-upload', root, '.atlas-file-upload', (host) => {
    const input = host.querySelector('input[type="file"]');
    if (!input) return;
    const zone = host.querySelector('.atlas-file-upload__zone');
    let list = host.querySelector('.atlas-file-upload__list');
    if (!list) {
      list = document.createElement('ul');
      list.className = 'atlas-file-upload__list';
      list.setAttribute('role', 'list');
      host.appendChild(list);
    }
    const maxSize = Number(hook$1(host, 'max-size') || 0); // bytes
    const maxFiles = Number(hook$1(host, 'max-files') || 0);
    const size = (n) => {
      const unit = n >= 1048576 ? 'megabyte' : n >= 1024 ? 'kilobyte' : 'byte';
      const value = n >= 1048576 ? n / 1048576 : n >= 1024 ? n / 1024 : n;
      return new Intl.NumberFormat(lang(host), { style: 'unit', unit, unitDisplay: unit === 'byte' ? 'long' : 'short', maximumFractionDigits: 1 }).format(value);
    };
    // A row shows the file's type label beside its name: the extension when it has one, else the MIME subtype.
    const typeOf = (file) => {
      const dot = file.name.lastIndexOf('.');
      const ext = dot > 0 ? file.name.slice(dot + 1) : '';
      if (ext && ext.length <= 8 && /^[a-z0-9]+$/i.test(ext)) return ext.toUpperCase();
      const sub = (file.type || '').split('/')[1] || '';
      return sub ? sub.split(/[+.]/)[0].slice(0, 8).toUpperCase() : '';
    };

    let accepted = [];  // File[] currently in the input
    let rejected = [];  // { file, reason }[]
    let internal = false; // true while the enhancer dispatches native events itself

    const setInputFiles = (files) => {
      const dt = new DataTransfer();
      files.forEach((f) => dt.items.add(f));
      input.files = dt.files;
    };
    // Native-looking input and change events for listeners bound outside Atlas; the guard keeps our own change listener out of it.
    const fireNativeQuiet = () => {
      internal = true;
      try { fireNative(input); } finally { internal = false; }
    };
    const isInactive = () => input.disabled || host.getAttribute('aria-disabled') === 'true';
    const reasonFor = (file) => {
      if (!matchesAccept(file, input.accept)) return label$2(host, 'type-rejected', '{name} is not an accepted file type', { name: file.name });
      if (maxSize && file.size > maxSize) return label$2(host, 'too-large', '{name} is larger than {size}', { name: file.name, size: size(maxSize) });
      return '';
    };

    const render = () => {
      list.replaceChildren();
      const row = (file, reason) => {
        const li = document.createElement('li');
        li.className = 'atlas-file-upload__item';
        if (reason) li.dataset.state = 'error';
        const name = document.createElement('span'); name.className = 'atlas-file-upload__name'; name.textContent = file.name;
        li.appendChild(name);
        const type = typeOf(file);
        if (type) { const ty = document.createElement('span'); ty.className = 'atlas-file-upload__type'; ty.textContent = type; li.appendChild(ty); }
        const meta = document.createElement('span'); meta.className = 'atlas-file-upload__meta'; meta.textContent = size(file.size);
        li.appendChild(meta);
        const rm = document.createElement('button');
        rm.type = 'button'; rm.className = 'atlas-file-upload__remove'; rm.innerHTML = SVG.x;
        rm.setAttribute('aria-label', label$2(host, 'remove', 'Remove {name}', { name: file.name }));
        rm.addEventListener('click', () => remove(file, rm));
        li.appendChild(rm);
        if (reason) { const er = document.createElement('p'); er.className = 'atlas-file-upload__error'; er.textContent = reason; li.appendChild(er); }
        return li;
      };
      accepted.forEach((f) => list.appendChild(row(f, '')));
      rejected.forEach(({ file, reason }) => list.appendChild(row(file, reason)));
      if (rejected.length) host.setAttribute('aria-invalid', 'true'); else host.removeAttribute('aria-invalid');
    };

    const remove = (file, button) => {
      const items = [...list.querySelectorAll('.atlas-file-upload__remove')];
      const idx = items.indexOf(button);
      accepted = accepted.filter((f) => f !== file);
      rejected = rejected.filter((r) => r.file !== file);
      setInputFiles(accepted);
      render();
      const after = [...list.querySelectorAll('.atlas-file-upload__remove')];
      (after[Math.min(idx, after.length - 1)] || input).focus();
      announce(label$2(host, 'removed', '{name} removed', { name: file.name }));
      emit(host, 'change', { value: accepted.map((f) => f.name), files: accepted });
      fireNativeQuiet();
    };

    const add = (incoming, fromDrop = false) => {
      if (!incoming.length) return;
      if (host.getAttribute('aria-disabled') === 'true') { setInputFiles(accepted); return; }
      const multiple = input.multiple;
      const next = multiple ? accepted.slice() : [];
      const capMessage = maxFiles
        ? (maxFiles === 1
          ? label$2(host, 'too-many-one', 'Only {n} file is allowed', { n: maxFiles })
          : label$2(host, 'too-many-other', 'Only {n} files are allowed', { n: maxFiles }))
        : '';
      rejected = [];
      for (const file of incoming) {
        const reason = reasonFor(file) || (maxFiles && next.length >= maxFiles ? capMessage : '');
        if (reason) rejected.push({ file, reason }); else next.push(file);
      }
      accepted = multiple ? next : next.slice(0, 1);
      setInputFiles(accepted);
      render();
      announce(rejected.length
        ? [...new Set(rejected.map((r) => r.reason))].join('. ')
        : accepted.length === 1
          ? label$2(host, 'selected-one', '{n} file selected', { n: 1 })
          : label$2(host, 'selected-other', '{n} files selected', { n: accepted.length }));
      emit(host, 'change', { value: accepted.map((f) => f.name), files: accepted });
      if (fromDrop) fireNativeQuiet();
    };

    const onChange = () => { if (!internal) add([...input.files]); };
    input.addEventListener('change', onChange);
    const cleanups = [() => input.removeEventListener('change', onChange)];

    if (zone) {
      const over = (e) => { e.preventDefault(); if (!isInactive()) zone.dataset.state = 'dragover'; };
      const leave = (e) => { if (!zone.contains(e.relatedTarget)) delete zone.dataset.state; };
      const drop = (e) => {
        e.preventDefault();
        delete zone.dataset.state;
        if (isInactive()) return;
        add([...(e.dataTransfer ? e.dataTransfer.files : [])], true);
      };
      zone.addEventListener('dragenter', over);
      zone.addEventListener('dragover', over);
      zone.addEventListener('dragleave', leave);
      zone.addEventListener('drop', drop);
      cleanups.push(() => {
        zone.removeEventListener('dragenter', over); zone.removeEventListener('dragover', over);
        zone.removeEventListener('dragleave', leave); zone.removeEventListener('drop', drop);
      });
    }
    if (input.files && input.files.length) { accepted = [...input.files]; render(); }
    return () => cleanups.forEach((f) => f());
  });
}
// ==========================================================================
// Component: pin-input (Atlas.forms)
// ==========================================================================
// pin-input (OTP): single input or split inputs (data-split). Paste always allowed (3.3.8), digits only by default.

function init$_(root = document) {
  return enhance('pin-input', root, '.atlas-pin-input', (host) => {
    const split = hasHook$1(host, 'split');
    const wanted = Number(hook$1(host, 'length') || 6);
    const length = [4, 5, 6, 8].includes(wanted) ? wanted : 6;
    // A malformed pattern falls back to digits instead of throwing and stopping every later form component.
    let pattern;
    try { pattern = new RegExp(hook$1(host, 'pattern') || '[0-9]', 'g'); }
    catch (_) { pattern = new RegExp('[0-9]', 'g'); }
    const digitsOnly = pattern.source === '[0-9]';
    const clean = (s) => (s.match(pattern) || []).join('');
    const hiddenName = hook$1(host, 'name');
    let hidden = null;
    if (hiddenName) {
      hidden = document.createElement('input');
      hidden.type = 'hidden'; hidden.name = hiddenName;
      host.appendChild(hidden);
    }
    const done = (value) => {
      if (hidden) hidden.value = value;
      const complete = length > 0 && value.length === length;
      if (complete) host.setAttribute('data-atlas-complete', ''); else host.removeAttribute('data-atlas-complete');
      emit(host, 'change', { value, complete });
    };

    if (!split) {
      const input = host.querySelector('.atlas-pin-input__input, input');
      if (!input) return;
      input.maxLength = length;
      if (!input.hasAttribute('autocomplete')) input.setAttribute('autocomplete', 'one-time-code');
      if (!input.hasAttribute('inputmode') && digitsOnly) input.setAttribute('inputmode', 'numeric');
      const onInput = () => {
        const v = clean(input.value).slice(0, length);
        if (v !== input.value) input.value = v;
        done(v);
      };
      input.addEventListener('input', onInput);
      return () => input.removeEventListener('input', onInput);
    }

    // Split mode
    const digits = [...host.querySelectorAll('.atlas-pin-input__digit')];
    digits.forEach((d, i) => {
      d.maxLength = 1;
      if (!d.hasAttribute('inputmode') && digitsOnly) d.setAttribute('inputmode', 'numeric');
      d.setAttribute('autocomplete', i === 0 ? 'one-time-code' : 'off');
      if (!d.hasAttribute('aria-label')) d.setAttribute('aria-label', label$2(host, 'digit', 'Digit {n} of {total}', { n: i + 1, total: length }));
    });
    const value = () => digits.map((d) => d.value).join('');
    const fill = (start, text) => {
      const chars = clean(text);
      for (let k = start; k < digits.length; k += 1) digits[k].value = '';
      chars.split('').slice(0, digits.length - start).forEach((c, k) => { digits[start + k].value = c; });
      const last = Math.min(start + chars.length, digits.length - 1);
      if (chars.length) digits[last].focus();
      done(value());
    };
    const onInput = (e) => {
      const d = e.target, i = digits.indexOf(d);
      if (i < 0) return;
      const raw = d.value;
      d.value = '';
      if (raw.length > 1) { fill(i, raw); return; } // autofill delivered the whole code into one box
      const c = clean(raw);
      d.value = c;
      if (c && digits[i + 1]) digits[i + 1].focus();
      done(value());
    };
    const onKey = (e) => {
      const d = e.target, i = digits.indexOf(d);
      if (i < 0) return;
      if (e.key === 'ArrowLeft' && digits[i - 1]) { e.preventDefault(); digits[i - 1].focus(); } // container is direction:ltr
      else if (e.key === 'ArrowRight' && digits[i + 1]) { e.preventDefault(); digits[i + 1].focus(); }
      else if (e.key === 'Backspace' && d.value === '' && digits[i - 1]) { e.preventDefault(); digits[i - 1].value = ''; digits[i - 1].focus(); done(value()); }
    };
    const onPaste = (e) => {
      const i = digits.indexOf(e.target);
      if (i < 0) return;
      e.preventDefault();
      fill(i, (e.clipboardData || window.clipboardData).getData('text'));
    };
    const onFocus = (e) => { if (digits.includes(e.target)) e.target.select(); };
    host.addEventListener('input', onInput);
    host.addEventListener('keydown', onKey);
    host.addEventListener('paste', onPaste);
    host.addEventListener('focusin', onFocus);
    return () => {
      host.removeEventListener('input', onInput); host.removeEventListener('keydown', onKey);
      host.removeEventListener('paste', onPaste); host.removeEventListener('focusin', onFocus);
    };
  });
}

// ==========================================================================
// Component: error-summary (Atlas.forms)
// ==========================================================================
// error-summary: focuses the heading when shown, moves focus to the field from each link, and (data-form="<form id>")
// validates on submit (data-atlas-form; data-form deprecated), filling the list from each field's error text or native validation message.

function focusTarget(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  // A fieldset or wrapper is not focusable: go to its first control.
  const target = el.matches('input, select, textarea, button, [tabindex], [role="combobox"]') ? el : el.querySelector('input:not([type="hidden"]), select, textarea, [role="combobox"]');
  const field = target || el;
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: 'center' });
  return true;
}

function init$Z(root = document) {
  return enhance('error-summary', root, '.atlas-error-summary', (box) => {
    const title = box.querySelector('.atlas-error-summary__title');
    if (title && !title.hasAttribute('tabindex')) title.tabIndex = -1;
    const list = box.querySelector('.atlas-error-summary__list');

    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || !box.contains(a)) return;
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      if (focusTarget(id)) e.preventDefault();
    };
    box.addEventListener('click', onClick);
    const cleanups = [() => box.removeEventListener('click', onClick)];

    const formId = hook$1(box, 'form');
    const form = formId ? document.getElementById(formId) : null;
    if (form) {
      form.noValidate = true; // we show our own messages; server validation still applies
      const onSubmit = (e) => {
        const items = [];
        const seenRadios = new Set();
        for (const c of form.elements) {
          if (!c.willValidate || c.checkValidity()) {
            const f = c.closest && c.closest('.atlas-field');
            if (f && c.checkValidity && c.checkValidity()) { const er = f.querySelector('.atlas-field__error'); if (er && hasHook$1(f, 'validate')) { er.hidden = true; er.textContent = ''; } }
            continue;
          }
          c.setAttribute('aria-invalid', 'true');
          // A radio group is one choice: one error row for the group, linking to its first radio.
          if (c.type === 'radio' && c.name) {
            if (seenRadios.has(c.name)) continue;
            seenRadios.add(c.name);
          }
          const f = c.closest('.atlas-field');
          const er = f && f.querySelector('.atlas-field__error');
          const msg = (f && hook$1(f, 'error-message')) || c.validationMessage;
          if (er) { er.textContent = msg; er.hidden = false; }
          if (!c.id) c.id = uid('atlas-control');
          let lab = (f && f.querySelector('.atlas-field__label')) || (c.labels && c.labels[0]);
          if (c.type === 'radio') { const fs = c.closest('fieldset'); const lg = fs && fs.querySelector('legend'); if (lg) lab = lg; }
          items.push({ id: c.id, label: lab ? lab.textContent.replace(/\*|\(.*?\)/g, '').trim() : c.name, message: msg });
        }
        if (!items.length) { box.hidden = true; return; }
        e.preventDefault();
        if (title) {
          const plural = new Intl.PluralRules(lang(box)).select(items.length) === 'one' ? 'one' : 'other';
          title.textContent = plural === 'one'
            ? label$2(box, 'title-one', 'There is 1 problem', { n: items.length })
            : label$2(box, 'title-other', 'There are {n} problems', { n: items.length });
        }
        if (list) {
          list.replaceChildren(...items.map((it) => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.className = 'atlas-error-summary__link';
            a.href = `#${it.id}`;
            a.textContent = `${it.label}: ${it.message}`;
            li.appendChild(a);
            return li;
          }));
        }
        box.hidden = false;
        (title || box).focus();
        emit(box, 'invalid', { count: items.length, items });
      };
      form.addEventListener('submit', onSubmit);
      cleanups.push(() => form.removeEventListener('submit', onSubmit));
    } else if (!box.hidden && title) {
      // Server-rendered summary shown on page load after a failed submit: focus the heading.
      queueMicrotask(() => title.focus());
    }
    return () => cleanups.forEach((f) => f());
  });
}

// ==========================================================================
// Component: combobox (Atlas.forms)
// ==========================================================================
// atlas-combobox: Custom Element, light DOM. APG Combobox (editable, list autocomplete) and select-only variant.
// Server markup first: <atlas-combobox name=".."><input class="atlas-combobox__input" list="dl"><datalist id="dl">...</datalist></atlas-combobox>
// works as a native datalist input before upgrade. Upgrade builds control, listbox, status and a hidden input that carries the value
// (hidden input rather than ElementInternals: portable and works inside any <form>).

const strip = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
const canPopover$3 = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

class AtlasCombobox extends HTMLElement {
  static get observedAttributes() { return ['disabled', 'value']; }

  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this._build();
  }

  disconnectedCallback() {
    if (!this._ready) return;
    this._teardown();
    this._ready = false;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._ready || oldV === newV) return;
    if (name === 'disabled') this._syncDisabled();
    if (name === 'value' && this._internalValue !== newV) this.value = this.multiple ? (newV || '').split(',').filter(Boolean) : (newV || '');
  }

  // Public API ---------------------------------------------------------------
  get multiple() { return this.hasAttribute('multiple'); }
  get selectOnly() { return this.hasAttribute('select-only'); }
  get name() { return this.getAttribute('name') || ''; }
  get value() { return this.multiple ? this._values.map((v) => v.value) : (this._values[0] ? this._values[0].value : (this._allowCustom() ? this.input.value : '')); }
  set value(v) {
    const list = Array.isArray(v) ? v : (v === '' || v == null ? [] : [v]);
    this._values = list.map((val) => this._options.find((o) => o.value === String(val)) || { value: String(val), label: String(val) });
    if (!this.multiple) this.input.value = this._values[0] ? this._values[0].label : '';
    this._renderChips();
    this._syncHidden();
  }
  get options() { return this._options.map(({ value, label: l, disabled }) => ({ value, label: l, disabled })); }
  setOptions(list) {
    this._options = list.map((o) => (typeof o === 'string' ? { value: o, label: o } : { value: String(o.value), label: o.label ?? String(o.value), disabled: !!o.disabled }));
    this._filter(this.selectOnly ? '' : this.input.value, { keepActive: false });
    this._renderAnnounce();
  }
  get loading() { return this.hasAttribute('aria-busy'); }
  set loading(on) {
    this.control.toggleAttribute('aria-busy', !!on);
    if (on) { this.control.setAttribute('aria-busy', 'true'); this.listbox.setAttribute('aria-busy', 'true'); this.setAttribute('aria-busy', 'true'); }
    else { this.control.removeAttribute('aria-busy'); this.listbox.removeAttribute('aria-busy'); this.removeAttribute('aria-busy'); }
  }
  get open() { return this.input.getAttribute('aria-expanded') === 'true'; }
  set open(on) { on ? this._show() : this._hide('programmatic'); }
  clear() { this._values = []; this.input.value = ''; this._renderChips(); this._syncHidden(); this._changed(); }

  // Build ----------------------------------------------------------------------
  _allowCustom() { return this.hasAttribute('allow-custom'); }
  _t(key, def, vars) { return label$2(this, key, def, vars); }

  _build() {
    this._made = []; // nodes created here, removed again in _teardown so a reconnect rebuilds instead of duplicating
    this.input = this.querySelector('input.atlas-combobox__input') || this.querySelector('input:not([type="hidden"])');
    if (!this.input) { this.input = document.createElement('input'); this.input.type = 'text'; this.input.className = 'atlas-combobox__input'; this.appendChild(this.input); this._made.push(this.input); }
    const input = this.input;
    input.classList.add('atlas-combobox__input');

    // Options: existing listbox first, then datalist.
    this.listbox = this.querySelector('.atlas-combobox__listbox, [role="listbox"]');
    let source = [];
    let selectedAttr = [];
    if (this.listbox) {
      source = [...this.listbox.querySelectorAll('[role="option"]')].map((el) => ({ value: el.dataset.value ?? el.textContent.trim(), label: el.textContent.trim(), disabled: el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled'), sel: el.getAttribute('aria-selected') === 'true' }));
    } else {
      const dl = input.list || this.querySelector('datalist');
      if (dl) {
        source = [...dl.options].map((o) => ({ value: o.value, label: o.label || o.textContent.trim() || o.value, disabled: o.disabled, sel: o.hasAttribute('selected') }));
        input.removeAttribute('list');
        this._datalist = dl; // kept, not destroyed: a reconnect needs it to rebuild the options
        dl.remove();
      }
    }
    this._options = source.map(({ value, label: l, disabled }) => ({ value, label: l, disabled }));
    selectedAttr = source.filter((o) => o.sel).map((o) => o.value);

    if (!this.hasAttribute('name') && input.name) this.setAttribute('name', input.name);
    input.removeAttribute('name');

    // control wrapper
    this.control = input.closest('.atlas-combobox__control');
    if (!this.control) {
      this.control = document.createElement('div');
      this.control.className = 'atlas-combobox__control';
      input.before(this.control);
      this.control.appendChild(input);
      this._made.push(this.control);
    }
    this.chipsEl = this.control.querySelector('.atlas-combobox__chips');
    if (this.multiple && !this.chipsEl) {
      this.chipsEl = document.createElement('span');
      this.chipsEl.className = 'atlas-combobox__chips';
      input.before(this.chipsEl);
      this._made.push(this.chipsEl);
    }

    // toggle button (pointer convenience; not a tab stop)
    this.toggleBtn = this.control.querySelector('.atlas-combobox__toggle');
    if (!this.toggleBtn) {
      this.toggleBtn = document.createElement('button');
      this.toggleBtn.type = 'button';
      this.toggleBtn.className = 'atlas-combobox__toggle';
      this.toggleBtn.innerHTML = SVG.chevron;
      this.control.appendChild(this.toggleBtn);
      this._made.push(this.toggleBtn);
    }
    this.toggleBtn.tabIndex = -1;
    this.toggleBtn.setAttribute('aria-label', this.toggleBtn.getAttribute('aria-label') || this._t('show-options', 'Show options'));

    // listbox
    if (!this.listbox) { this.listbox = document.createElement('ul'); this.listbox.className = 'atlas-combobox__listbox'; this.appendChild(this.listbox); this._made.push(this.listbox); }
    this.listbox.classList.add('atlas-combobox__listbox');
    this.listbox.id = this.listbox.id || uid('atlas-combobox-list');
    this.listbox.setAttribute('role', 'listbox');
    if (this.multiple) this.listbox.setAttribute('aria-multiselectable', 'true');
    if (input.id) this.listbox.setAttribute('aria-labelledby', (input.labels && input.labels[0] && input.labels[0].id) || '');
    if (!this.listbox.getAttribute('aria-labelledby')) this.listbox.removeAttribute('aria-labelledby');
    if (!this.listbox.hasAttribute('aria-label') && !this.listbox.hasAttribute('aria-labelledby')) this.listbox.setAttribute('aria-label', input.getAttribute('aria-label') || (input.labels && input.labels[0] ? input.labels[0].textContent.trim() : this._t('options', 'Options')));
    this.listbox.hidden = true;
    if (canPopover$3) this.listbox.setAttribute('popover', 'manual');

    // ARIA on the input
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-haspopup', 'listbox');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', this.listbox.id);
    input.setAttribute('aria-autocomplete', this.selectOnly ? 'none' : (this.getAttribute('autocomplete') || 'list'));
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('spellcheck', 'false');
    if (this.selectOnly) input.readOnly = true;

    this._hiddenWrap = document.createElement('span');
    this._hiddenWrap.hidden = true;
    this.appendChild(this._hiddenWrap);
    this._made.push(this._hiddenWrap);

    // initial value
    this._initial = this.hasAttribute('value') ? this.getAttribute('value') : null;
    const initVals = selectedAttr.length ? selectedAttr : (this._initial ? (this.multiple ? this._initial.split(',') : [this._initial]) : (!this.multiple && input.value ? [input.value] : []));
    this._values = [];
    this.value = this.multiple ? initVals : (initVals[0] ?? '');
    if (!this.multiple && initVals[0] && !this._options.find((o) => o.value === initVals[0])) this.input.value = initVals[0];
    this._required = input.required;
    this._syncRequired();
    this._syncDisabled();

    this._active = -1;
    this._shown = [];
    this._buffer = '';
    this._bind();
    this._filter('', { keepActive: false, silent: true });
  }

  _bind() {
    const off = [];
    const on = (t, type, fn, opt) => { t.addEventListener(type, fn, opt); off.push(() => t.removeEventListener(type, fn, opt)); };
    const { input } = this;
    on(input, 'input', (e) => this._onInput(e));
    on(input, 'keydown', (e) => this._onKey(e));
    on(input, 'click', () => { if (this.selectOnly) (this.open ? this._hide('action') : this._show()); });
    on(input, 'focusout', (e) => {
      if (this.contains(e.relatedTarget)) return;
      this._onBlur();
    });
    on(this.toggleBtn, 'mousedown', (e) => e.preventDefault());
    on(this.toggleBtn, 'click', () => { if (input.disabled) return; input.focus(); this.open ? this._hide('action') : this._show(); });
    on(this.listbox, 'mousedown', (e) => e.preventDefault()); // keep focus in the input
    on(this.listbox, 'click', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li && this.listbox.contains(li) && li.getAttribute('aria-disabled') !== 'true') this._commit(this._shown[Number(li.dataset.index)]);
    });
    if (this.chipsEl) on(this.chipsEl, 'click', (e) => {
      const b = e.target.closest('.atlas-combobox__chip-remove');
      if (!b) return;
      this._removeValue(b.dataset.value);
      input.focus();
    });
    const form = this.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { this.value = this.multiple ? (this._initial ? this._initial.split(',') : []) : (this._initial || ''); }));
    on(window, 'resize', () => this.open && this._position());
    on(window, 'scroll', () => this.open && this._position(), true);
    this._off = off;
  }

  _teardown() {
    (this._off || []).forEach((f) => f());
    this._off = [];
    clearTimeout(this._annTimer);
    for (const node of this._made || []) node.remove();
    this._made = [];
    if (this._datalist) {
      if (!this._datalist.isConnected) this.appendChild(this._datalist);
      if (this._datalist.id) this.input.setAttribute('list', this._datalist.id);
      this._datalist = null;
    }
    this.listbox = null; this.control = null; this.chipsEl = null; this.toggleBtn = null; this._hiddenWrap = null;
  }

  // Rendering ------------------------------------------------------------------
  // Two hooks a subclass overrides, and nothing else changes. The default is what this component has
  // always done: an option matches on its label, and its row is that label as text. other consumers
  // carries codes and a dialling code beside the label, so it overrides both.
  _matches(o, q) { return strip(o.label).includes(q); }
  _renderOption(li, o) { li.textContent = o.label; }

  _filter(query, { keepActive = true, silent = false } = {}) {
    const q = strip(query);
    const noFilter = this.getAttribute('filter') === 'none' || this.selectOnly || q === '';
    this._shown = this._options.filter((o) => noFilter || this._matches(o, q));
    this.listbox.replaceChildren();
    this._shown.forEach((o, i) => {
      const li = document.createElement('li');
      li.className = 'atlas-combobox__option';
      li.setAttribute('role', 'option');
      li.id = `${this.listbox.id}-o${i}`;
      li.dataset.index = String(i);
      li.dataset.value = o.value;
      li.setAttribute('aria-selected', String(this._values.some((v) => v.value === o.value)));
      if (o.disabled) li.setAttribute('aria-disabled', 'true');
      this._renderOption(li, o);
      this.listbox.appendChild(li);
    });
    if (!this._shown.length) {
      const li = document.createElement('li');
      li.className = 'atlas-combobox__empty';
      li.setAttribute('role', 'presentation');
      li.textContent = this._t('no-results', 'No results');
      this.listbox.appendChild(li);
    }
    if (!keepActive) this._setActive(-1);
    else this._setActive(Math.min(this._active, this._shown.length - 1));
    if (!silent && this.open) this._renderAnnounce();
  }

  _renderAnnounce() {
    clearTimeout(this._annTimer);
    this._annTimer = setTimeout(() => {
      const n = this._shown.length;
      if (!n) { announce(this._t('no-results', 'No results')); return; }
      // Plural-aware: data-atlas-label-results-one / -other (legacy data-atlas-label-results still honoured for "other").
      const form = new Intl.PluralRules(lang(this)).select(n) === 'one' ? 'one' : 'other';
      announce(form === 'one'
        ? this._t('results-one', '{n} result available', { n })
        : this._t('results-other', this.closest('[data-atlas-label-results]') ? this._t('results', '{n} results available', { n }) : '{n} results available', { n }));
    }, 300);
  }

  _renderChips() {
    if (!this.chipsEl) return;
    this.chipsEl.replaceChildren(...this._values.map((v) => {
      const chip = document.createElement('span');
      chip.className = 'atlas-combobox__chip';
      chip.append(document.createTextNode(v.label));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atlas-combobox__chip-remove';
      b.dataset.value = v.value;
      b.setAttribute('aria-label', this._t('remove', 'Remove {label}', { label: v.label }));
      b.innerHTML = SVG.x;
      b.disabled = this.hasAttribute('disabled');
      chip.appendChild(b);
      return chip;
    }));
  }

  _syncHidden() {
    this._syncRequired && this._syncRequired();
    this._internalValue = this.multiple ? this._values.map((v) => v.value).join(',') : (this.value || '');
    this._hiddenWrap.replaceChildren();
    if (!this.name) return;
    const vals = this.multiple ? this._values.map((v) => v.value) : [this.value];
    for (const v of vals) {
      if (v === '' && !this.multiple) continue;
      const h = document.createElement('input');
      h.type = 'hidden'; h.name = this.name; h.value = v;
      this._hiddenWrap.appendChild(h);
    }
  }

  // With chips, required on the visible (empty) input would block submit although values exist: only require while nothing is selected.
  _syncRequired() { if (this._required && this.multiple) this.input.required = this._values.length === 0; }

  _syncDisabled() {
    const d = this.hasAttribute('disabled');
    this.input.disabled = d;
    this.toggleBtn.disabled = d;
    this._hiddenWrap.querySelectorAll('input').forEach((h) => { h.disabled = d; });
    this._renderChips();
  }

  // Open / close -------------------------------------------------------------
  _position() { placeFixed(this.listbox, this.control); }

  _show() {
    if (this.input.disabled || this.input.readOnly && !this.selectOnly || this.open) return;
    if (!this._shown.length && !this._options.length && this.getAttribute('filter') !== 'none') ;
    this.listbox.hidden = false;
    if (canPopover$3) { try { this.listbox.showPopover(); } catch (_) { /* already open */ } }
    this.input.setAttribute('aria-expanded', 'true');
    this.control.dataset.state = 'open';
    this._position();
    this._renderAnnounce();
    emit(this, 'open', { source: 'combobox' });
  }

  _hide(reason = 'action') {
    if (!this.open) return;
    if (canPopover$3) { try { this.listbox.hidePopover(); } catch (_) { /* not open */ } }
    this.listbox.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
    this._setActive(-1);
    delete this.control.dataset.state;
    emit(this, 'close', { reason, source: 'combobox' });
  }

  _setActive(i) {
    const items = [...this.listbox.querySelectorAll('[role="option"]')];
    items.forEach((li) => li.removeAttribute('data-active'));
    this._active = i;
    if (i < 0 || !items[i]) { this.input.removeAttribute('aria-activedescendant'); return; }
    items[i].setAttribute('data-active', '');
    this.input.setAttribute('aria-activedescendant', items[i].id);
    items[i].scrollIntoView({ block: 'nearest' });
  }

  _step(delta) {
    const n = this._shown.length;
    if (!n) return;
    let i = this._active;
    for (let k = 0; k < n; k++) {
      i = i + delta;
      if (i >= n) i = this.hasAttribute('wrap') ? 0 : n - 1;
      if (i < 0) { if (this.hasAttribute('wrap')) i = n - 1; else { this._setActive(-1); return; } }
      if (!this._shown[i].disabled) { this._setActive(i); return; }
    }
  }

  // Values -----------------------------------------------------------------------
  _commit(opt) {
    if (!opt || opt.disabled) return;
    if (this.multiple) {
      const has = this._values.some((v) => v.value === opt.value);
      this._values = has ? this._values.filter((v) => v.value !== opt.value) : [...this._values, opt];
      this.input.value = '';
      this._renderChips();
      this._syncHidden();
      this._filter('', { keepActive: true, silent: true });
    } else {
      this._values = [opt];
      this.input.value = opt.label;
      this._syncHidden();
      this._filter('', { keepActive: false, silent: true });
      this._hide('action');
    }
    emit(this, 'select', { value: opt.value, item: opt });
    this._changed();
  }

  _removeValue(value) {
    this._values = this._values.filter((v) => v.value !== value);
    this._renderChips(); this._syncHidden(); this._filter(this.input.value, { keepActive: false, silent: true });
    this._changed();
  }

  _changed() {
    emit(this, 'change', { value: this.value });
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _onBlur() {
    this._hide('outside');
    if (this.selectOnly) return;
    if (this.multiple) { this.input.value = ''; return; }
    const typed = this.input.value;
    const current = this._values[0];
    if (this._allowCustom()) {
      if (!current || current.label !== typed) { this._values = typed ? [{ value: typed, label: typed }] : []; this._syncHidden(); this._changed(); }
    } else if (current) this.input.value = current.label;
    else if (typed) {
      const exact = this._options.find((o) => strip(o.label) === strip(typed) && !o.disabled);
      if (exact) this._commit(exact); else this.input.value = '';
    }
  }

  _onInput(e) {
    if (this.selectOnly) return;
    const v = this.input.value;
    if (!this.multiple && this._values.length && this._values[0].label !== v) { this._values = []; this._syncHidden(); }
    this._filter(v, { keepActive: false });
    if (!this.open) this._show();
    else this._position();
    // aria-autocomplete="both": complete inline with the first match
    if (this.input.getAttribute('aria-autocomplete') === 'both' && v && e.inputType && e.inputType.startsWith('insert') && this._shown[0] && strip(this._shown[0].label).startsWith(strip(v))) {
      this.input.value = v + this._shown[0].label.slice(v.length);
      this.input.setSelectionRange(v.length, this.input.value.length);
      this._setActive(0);
    }
  }

  _onKey(e) {
    const k = e.key;
    if (e.isComposing) return;
    if (k === 'ArrowDown') {
      e.preventDefault();
      if (!this.open) { this._show(); if (!e.altKey) { const sel = this._shown.findIndex((o) => this._values.some((v) => v.value === o.value)); this._setActive(sel >= 0 ? sel : this._shown.findIndex((o) => !o.disabled)); } return; }
      if (e.altKey) return;
      this._step(1);
    } else if (k === 'ArrowUp') {
      e.preventDefault();
      if (e.altKey) { this._hide('action'); return; }
      if (!this.open) { this._show(); let i = this._shown.length - 1; while (i > 0 && this._shown[i].disabled) i--; this._setActive(i); return; }
      this._step(-1);
    } else if (k === 'Enter') {
      if (this.open && this._active >= 0) { e.preventDefault(); this._commit(this._shown[this._active]); }
      else if (this.selectOnly) { e.preventDefault(); this.open ? this._hide('action') : this._show(); }
    } else if (k === 'Escape') {
      if (this.open) { e.preventDefault(); e.stopPropagation(); this._hide('escape'); }
      else if (!this.selectOnly && (this.input.value || this._values.length)) { e.preventDefault(); if (this.multiple) this.input.value = ''; else this.clear(); }
    } else if (k === 'Tab') {
      if (this.open && this._active >= 0 && !this.multiple) this._commit(this._shown[this._active]);
      else this._hide('outside');
    } else if (k === 'Backspace' && this.multiple && this.input.value === '' && this._values.length) {
      this._removeValue(this._values[this._values.length - 1].value);
    } else if (this.selectOnly) {
      if (k === 'Home' || k === 'End') { e.preventDefault(); if (!this.open) this._show(); this._setActive(k === 'Home' ? 0 : this._shown.length - 1); }
      else if (k === ' ' && !this._buffer) { e.preventDefault(); this.open ? (this._active >= 0 ? this._commit(this._shown[this._active]) : this._hide('action')) : this._show(); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) {
        this._buffer += k;
        clearTimeout(this._bufTimer); this._bufTimer = setTimeout(() => { this._buffer = ''; }, 600);
        const q = strip(this._buffer);
        const start = this._buffer.length === 1 ? this._active + 1 : this._active;
        const order = this._shown.map((_, i) => i).slice(Math.max(start, 0)).concat(this._shown.map((_, i) => i).slice(0, Math.max(start, 0)));
        const hit = order.find((i) => !this._shown[i].disabled && strip(this._shown[i].label).startsWith(q));
        if (hit !== undefined) { if (!this.open) this._show(); this._setActive(hit); }
      }
    } else if (k === 'PageDown' && this.open) { e.preventDefault(); for (let n = 0; n < 10; n++) this._step(1); }
    else if (k === 'PageUp' && this.open) { e.preventDefault(); for (let n = 0; n < 10; n++) this._step(-1); }
  }
}

function define$4(tag = 'atlas-combobox') {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, AtlasCombobox);
}

// ==========================================================================
// Component: date-picker (Atlas.forms)
// ==========================================================================
// atlas-date-picker: Custom Element, light DOM. APG Date Picker Dialog with a typed-entry text input (always allowed).
// Server markup first: <atlas-date-picker><input type="date" name="..."></atlas-date-picker> works natively before upgrade.
// Upgrade swaps it for a text input + calendar button + dialog, keeping an ISO value in hidden inputs (names preserved).
// Range: put two inputs inside and add the `range` attribute. Calendar systems via the `calendar` attribute (popup only; the typed value
// stays numeric Gregorian in the page locale, see report).

const canPopover$2 = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const DAY$1 = 86400000;
const utc$1 = (y, m, d) => new Date(Date.UTC(y, m, d));
const addDays$1 = (d, n) => new Date(d.getTime() + n * DAY$1);
const iso$1 = (d) => d.toISOString().slice(0, 10);
const parseIso$1 = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = utc$1(+m[1], +m[2] - 1, +m[3]);
  return iso$1(d) === s ? d : null;
};
const sameDay$1 = (a, b) => a && b && iso$1(a) === iso$1(b);
const latn$1 = (s) => s.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0);

class AtlasDatePicker extends HTMLElement {
  static get observedAttributes() { return ['disabled', 'value', 'min', 'max']; }

  connectedCallback() { if (this._ready) return; this._ready = true; this._build(); }
  disconnectedCallback() {
    if (!this._ready) return;
    (this._off || []).forEach((f) => f());
    this._off = [];
    // Remove only the nodes this enhancer built, so a reconnect rebuilds rather than duplicating.
    for (const node of this._made || []) node.remove();
    this._made = [];
    this.control = null; this.toggleBtn = null; this._hiddenWrap = null; this.popup = null;
    this._ready = false;
  }
  attributeChangedCallback(n, o, v) {
    if (!this._ready || o === v) return;
    if (n === 'disabled') this._syncDisabled();
    else if (n === 'value' && v !== this.value) this.value = v;
    else if (n === 'min' || n === 'max') this._validate();
  }

  // Public API ---------------------------------------------------------------
  get range() { return this.hasAttribute('range'); }
  get value() { return this.range ? this._vals.map((d) => (d ? iso$1(d) : '')).join('/') : (this._vals[0] ? iso$1(this._vals[0]) : ''); }
  set value(v) {
    const parts = String(v || '').split('/');
    this._vals = this.range ? [parseIso$1(parts[0]), parseIso$1(parts[1])] : [parseIso$1(parts[0])];
    this._inputs.forEach((inp, i) => { inp.value = this._vals[i] ? this._fmt(this._vals[i]) : ''; });
    this._syncHidden();
    this._validate();
  }
  get valueAsDate() { return this._vals[0] || null; }
  get open() { return !this.popup.hidden; }
  set open(on) { on ? this._show() : this._hide('programmatic'); }

  // Locale helpers -----------------------------------------------------------
  get _locale() { return this.getAttribute('locale') || lang(this) || (typeof navigator !== 'undefined' ? navigator.language : 'en'); }
  get _calendar() { return this.getAttribute('calendar') || 'gregory'; }
  get _min() { return parseIso$1(this.getAttribute('min')); }
  get _max() { return parseIso$1(this.getAttribute('max')); }
  _t(k, d, v) { return label$2(this, k, d, v); }
  _nf() { const n = this.getAttribute('data-numerals'); return n ? { numberingSystem: n } : { numberingSystem: 'latn' }; }
  // Direction marks (U+200E, U+200F, U+061C) that some locales add are dropped: the typed value is always numeric and left to right, and the marks scramble it in WebKit.
  _fmt(d) { return new Intl.DateTimeFormat(this._locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC', ...this._nf() }).format(d).replace(/[\u200e\u200f\u061c]/g, ''); }
  _order() {
    const parts = new Intl.DateTimeFormat(this._locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' }).formatToParts(utc$1(2026, 11, 31));
    const order = parts.filter((p) => ['day', 'month', 'year'].includes(p.type)).map((p) => p.type);
    const sep = (parts.find((p) => p.type === 'literal') || { value: '/' }).value.trim() || '/';
    return { order, sep };
  }
  _hint() {
    if (this.hasAttribute('format-hint')) return this.getAttribute('format-hint');
    const { order, sep } = this._order();
    return order.map((t) => ({ day: 'DD', month: 'MM', year: 'YYYY' })[t]).join(sep);
  }
  _parse(text) {
    const t = latn$1(text.trim());
    if (!t) return null;
    const nums = t.split(/\D+/).filter(Boolean);
    if (nums.length !== 3) return null;
    let y, m, d;
    if (nums[0].length === 4) [y, m, d] = nums.map(Number);
    else {
      const { order } = this._order();
      const by = {}; order.forEach((k, i) => { by[k] = Number(nums[i]); });
      ({ year: y, month: m, day: d } = by);
      if (y < 100) y += 2000;
    }
    const date = utc$1(y, m - 1, d);
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
  }
  _cal(d) { // calendar-aware y/m/d of a UTC date
    this._calFmt = this._calFmt || new Intl.DateTimeFormat(`${this._locale}-u-ca-${this._calendar}`, { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' });
    const o = {};
    for (const p of this._calFmt.formatToParts(d)) if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
    return { y: o.year, m: o.month, d: o.day };
  }
  _monthStart(d) { return addDays$1(d, -(this._cal(d).d - 1)); }
  _monthLength(start) { let n = 1; while (n < 32 && this._cal(addDays$1(start, n)).d !== 1) n++; return n; }
  _firstDay() {
    if (this.hasAttribute('first-day')) return Number(this.getAttribute('first-day')) % 7;
    try {
      const l = new Intl.Locale(this._locale);
      const w = (l.getWeekInfo ? l.getWeekInfo() : l.weekInfo);
      if (w && w.firstDay) return w.firstDay % 7;
    } catch (_) { /* fall through */ }
    return /-(US|CA|SA|IL|JP|BR|IN)\b/.test(this._locale) || /^ar\b/.test(this._locale) ? 0 : 1;
  }

  // Build ----------------------------------------------------------------------
  _build() {
    this._made = []; // nodes created here, removed in disconnectedCallback
    const found = [...this.querySelectorAll('input:not([type="hidden"])')];
    this._inputs = found.length ? found.slice(0, this.range ? 2 : 1) : [document.createElement('input')];
    if (!found.length) { this.prepend(this._inputs[0]); this._made.push(this._inputs[0]); }
    this._names = this._inputs.map((i, k) => i.name || (k === 0 ? this.getAttribute('name') : '') || '');
    this._initial = this.hasAttribute('value') ? this.getAttribute('value') : this._inputs.map((i) => i.value).join(this.range ? '/' : '');
    const hint = this._hint();
    this._inputs.forEach((inp, i) => {
      inp.type = 'text';
      inp.removeAttribute('name');
      inp.classList.add('atlas-date-picker__input');
      inp.setAttribute('inputmode', 'numeric');
      if (!inp.hasAttribute('autocomplete')) inp.setAttribute('autocomplete', 'off');
      if (!inp.placeholder) inp.placeholder = hint;
      inp.dir = 'ltr';
      if (this.range) {
        // aria-labelledby would override aria-label and give both inputs the same name: fold the group label into a distinct aria-label.
        const own = this._t(i === 0 ? 'start' : 'end', i === 0 ? 'Start date' : 'End date');
        const ids = (inp.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
        const group = ids.map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim();
        if (ids.length) inp.removeAttribute('aria-labelledby');
        if (!inp.hasAttribute('aria-label') || ids.length) inp.setAttribute('aria-label', group ? `${group}, ${own}` : own);
      }
      if (!inp.min && this.getAttribute('min') == null && inp.getAttribute('min')) this.setAttribute('min', inp.getAttribute('min'));
      if (!inp.max && this.getAttribute('max') == null && inp.getAttribute('max')) this.setAttribute('max', inp.getAttribute('max'));
      inp.removeAttribute('min'); inp.removeAttribute('max');
    });

    this.control = this._inputs[0].closest('.atlas-date-picker__control');
    if (!this.control) {
      this.control = document.createElement('div');
      this.control.className = 'atlas-date-picker__control';
      this._inputs[0].before(this.control);
      this._inputs.forEach((i, k) => { if (k) { const sep = document.createElement('span'); sep.className = 'atlas-date-picker__sep'; sep.setAttribute('aria-hidden', 'true'); sep.textContent = '–'; this.control.appendChild(sep); } this.control.appendChild(i); });
      this._made.push(this.control);
    }
    this.toggleBtn = this.querySelector('.atlas-date-picker__toggle');
    if (!this.toggleBtn) {
      this.toggleBtn = document.createElement('button');
      this.toggleBtn.type = 'button';
      this.toggleBtn.className = 'atlas-date-picker__toggle';
      this.toggleBtn.innerHTML = SVG.calendar;
      this.control.appendChild(this.toggleBtn);
      this._made.push(this.toggleBtn);
    }
    this.toggleBtn.setAttribute('aria-haspopup', 'dialog');
    this.toggleBtn.setAttribute('aria-expanded', 'false');
    if (!this.toggleBtn.hasAttribute('aria-label')) this.toggleBtn.setAttribute('aria-label', this._t('choose-date', 'Choose date'));

    this._hiddenWrap = document.createElement('span');
    this._hiddenWrap.hidden = true;
    this.appendChild(this._hiddenWrap);
    this._made.push(this._hiddenWrap);

    this.popup = document.createElement('div');
    this.popup.className = 'atlas-date-picker__popup';
    this.popup.id = uid('atlas-date-picker');
    this.popup.setAttribute('role', 'dialog');
    this.popup.setAttribute('aria-modal', 'true');
    this.popup.setAttribute('aria-label', this._t('dialog', 'Choose date'));
    this.popup.hidden = true;
    if (canPopover$2) this.popup.setAttribute('popover', 'manual');
    this.toggleBtn.setAttribute('aria-controls', this.popup.id);
    // SECURITY: every string (including data-atlas-label-* values) is set with textContent/setAttribute, never parsed as HTML.
    const mk = (tag, cls, attrs = {}, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const navBtn = (dir, key, def, arrow) => {
      const bt = mk('button', 'atlas-date-picker__nav', { type: 'button', 'data-nav': String(dir), 'aria-label': this._t(key, def) });
      bt.innerHTML = arrow; // static constant, no interpolation
      return bt;
    };
    const header = mk('div', 'atlas-date-picker__header');
    header.append(
      navBtn(-1, 'prev-month', 'Previous month', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
      mk('div', 'atlas-date-picker__title', { 'aria-live': 'polite', 'aria-atomic': 'true' }),
      navBtn(1, 'next-month', 'Next month', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'));
    const table = mk('table', 'atlas-date-picker__grid', { role: 'grid' });
    table.append(document.createElement('thead'), document.createElement('tbody'));
    table.firstChild.appendChild(document.createElement('tr'));
    const footer = mk('div', 'atlas-date-picker__footer');
    footer.append(
      mk('button', 'atlas-date-picker__action', { type: 'button', 'data-action': 'today' }, this._t('today', 'Today')),
      mk('button', 'atlas-date-picker__action', { type: 'button', 'data-action': 'clear' }, this._t('clear', 'Clear')));
    this.popup.append(header, table, footer);
    this.appendChild(this.popup);
    this._made.push(this.popup);
    this.titleEl = this.popup.querySelector('.atlas-date-picker__title');
    this.titleEl.id = uid('atlas-date-title');
    this.grid = this.popup.querySelector('table');
    this.grid.setAttribute('aria-labelledby', this.titleEl.id);

    this._vals = this.range ? [null, null] : [null];
    this.value = this._initial || '';
    this._pick = 0;
    this._syncDisabled();
    this._bind();
  }

  _bind() {
    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    this._inputs.forEach((inp, i) => {
      on(inp, 'change', () => this._typed(inp, i));
      on(inp, 'keydown', (e) => { if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); this._pick = i; this._show(); } });
    });
    on(this.toggleBtn, 'click', () => {
      if (this.open) { this._hide('action'); return; }
      this._pick = this.range && this._vals[0] && !this._vals[1] ? 1 : 0;
      this._show();
    });
    on(this.popup, 'click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { if (nav.getAttribute('aria-disabled') !== 'true') this._moveMonth(Number(nav.dataset.nav)); return; }
      const act = e.target.closest('[data-action]');
      if (act) { act.dataset.action === 'today' ? this._select(this._today()) : this._clear(); return; }
      const day = e.target.closest('[data-date]');
      if (day && day.getAttribute('aria-disabled') !== 'true') this._select(parseIso$1(day.dataset.date));
    });
    on(this.popup, 'keydown', (e) => this._onKey(e));
    on(document, 'pointerdown', (e) => { if (this.open && !this.contains(e.target)) this._hide('outside'); });
    on(window, 'resize', () => this.open && this._position());
    on(window, 'scroll', () => this.open && this._position(), true);
    const form = this.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { this.value = this._initial || ''; }));
    this._off = off;
  }

  // Value plumbing -------------------------------------------------------------
  _syncHidden() {
    this._hiddenWrap.replaceChildren();
    this._names.forEach((n, i) => {
      if (!n) return;
      const h = document.createElement('input');
      h.type = 'hidden'; h.name = n; h.value = this._vals[i] ? iso$1(this._vals[i]) : '';
      h.disabled = this.hasAttribute('disabled');
      this._hiddenWrap.appendChild(h);
    });
  }
  _syncDisabled() {
    const d = this.hasAttribute('disabled');
    this._inputs.forEach((i) => { i.disabled = d; });
    this.toggleBtn.disabled = d || this._inputs.every((i) => i.readOnly);
    this._syncHidden();
  }
  _inRange(d) { return !(this._min && d < this._min) && !(this._max && d > this._max); }
  _validate() {
    this._inputs.forEach((inp, i) => {
      const d = this._vals[i];
      let msg = '';
      if (inp.value.trim() && !d) msg = this._t('invalid', 'Enter a date as {format}', { format: this._hint() });
      else if (d && !this._inRange(d)) msg = this._t('out-of-range', 'Choose a date between {min} and {max}', { min: this._min ? this._fmt(this._min) : '…', max: this._max ? this._fmt(this._max) : '…' });
      inp.setCustomValidity(msg);
      if (msg) inp.setAttribute('aria-invalid', 'true'); else if (inp.getAttribute('aria-invalid') === 'true') inp.removeAttribute('aria-invalid');
    });
  }
  _typed(inp, i) {
    const text = inp.value;
    const d = this._parse(text);
    this._vals[i] = d;
    if (d) inp.value = this._fmt(d);
    this._syncHidden();
    this._validate();
    this._changed(d);
  }
  _changed(d) {
    emit(this, 'change', { value: this.value });
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
  _today() { const n = new Date(); return utc$1(n.getFullYear(), n.getMonth(), n.getDate()); }
  _clear() {
    this._vals = this.range ? [null, null] : [null];
    this._inputs.forEach((i) => { i.value = ''; });
    this._syncHidden(); this._validate(); this._changed(null);
    this._pick = 0; this._render();
  }

  _select(d) {
    if (!d || !this._inRange(d)) return;
    if (this.range) {
      if (this._pick === 0 || !this._vals[0]) { this._vals = [d, null]; this._pick = 1; this._inputs[1].value = ''; }
      else { const [a] = this._vals; this._vals = d < a ? [d, a] : [a, d]; this._pick = 0; }
      this._inputs.forEach((inp, i) => { inp.value = this._vals[i] ? this._fmt(this._vals[i]) : ''; });
      this._focus = d;
      this._syncHidden(); this._validate(); this._render(true);
      emit(this, 'select', { value: iso$1(d), date: d });
      if (this._vals[1]) { this._changed(d); this._hide('action'); } 
      return;
    }
    this._vals = [d];
    this._inputs[0].value = this._fmt(d);
    this._syncHidden(); this._validate();
    emit(this, 'select', { value: iso$1(d), date: d });
    this._changed(d);
    this._hide('action');
  }

  // Popup ----------------------------------------------------------------------
  _position() { placeFixed(this.popup, this.control); }

  _show() {
    if (this.toggleBtn.disabled || this.open) return;
    const base = this._vals[this._pick] || this._vals[0] || this._today();
    this._focus = this._inRange(base) ? base : (this._min || this._max || base);
    this._view = this._monthStart(this._focus);
    this.popup.hidden = false;
    if (canPopover$2) { try { this.popup.showPopover(); } catch (_) { /* already open */ } }
    this.toggleBtn.setAttribute('aria-expanded', 'true');
    this._render(true);
    this._position();
    emit(this, 'open', { source: 'date-picker' });
  }

  _hide(reason = 'action') {
    if (!this.open) return;
    if (canPopover$2) { try { this.popup.hidePopover(); } catch (_) { /* not open */ } }
    this.popup.hidden = true;
    this.toggleBtn.setAttribute('aria-expanded', 'false');
    emit(this, 'close', { reason, source: 'date-picker' });
    if (reason !== 'outside') this.toggleBtn.focus();
  }

  _moveMonth(n, keepDay = false) {
    let start = this._view;
    for (let k = 0; k < Math.abs(n); k++) start = n > 0 ? addDays$1(start, this._monthLength(start)) : this._monthStart(addDays$1(start, -1));
    const day = this._cal(this._focus).d;
    const len = this._monthLength(start);
    // Never move to a month entirely outside min/max (also for PageUp/PageDown and Shift+Page keys).
    if ((this._max && start > this._max) || (this._min && addDays$1(start, len - 1) < this._min)) return;
    this._view = start;
    let f = addDays$1(start, Math.min(day, len) - 1);
    if (this._min && f < this._min) f = this._min;
    if (this._max && f > this._max) f = this._max;
    this._focus = f;
    this._render(keepDay);
  }

  _render(focusDay = false) {
    const loc = `${this._locale}-u-ca-${this._calendar}`;
    const fd = this._firstDay();
    const nf = this._nf();
    this.titleEl.textContent = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC', ...nf }).format(this._view);
    const head = this.grid.querySelector('thead tr');
    head.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const wd = utc$1(2023, 0, 1 + ((fd + i) % 7)); // 2023-01-01 is a Sunday
      const th = document.createElement('th');
      th.scope = 'col';
      th.abbr = new Intl.DateTimeFormat(this._locale, { weekday: 'long', timeZone: 'UTC' }).format(wd);
      th.textContent = new Intl.DateTimeFormat(this._locale, { weekday: 'short', timeZone: 'UTC' }).format(wd);
      head.appendChild(th);
    }
    const body = this.grid.querySelector('tbody');
    body.replaceChildren();
    const len = this._monthLength(this._view);
    const lead = (this._view.getUTCDay() - fd + 7) % 7;
    const dayFmt = new Intl.DateTimeFormat(loc, { day: 'numeric', timeZone: 'UTC', ...nf });
    const fullFmt = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', ...nf });
    const today = this._today();
    const [a, b] = this._vals;
    let tr = document.createElement('tr');
    for (let i = 0; i < lead; i++) tr.appendChild(document.createElement('td'));
    for (let n = 0; n < len; n++) {
      const d = addDays$1(this._view, n);
      if (tr.children.length === 7) { body.appendChild(tr); tr = document.createElement('tr'); }
      const td = document.createElement('td');
      td.setAttribute('role', 'gridcell');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-date-picker__day';
      btn.dataset.date = iso$1(d);
      btn.textContent = dayFmt.format(d);
      btn.setAttribute('aria-label', fullFmt.format(d));
      btn.tabIndex = sameDay$1(d, this._focus) ? 0 : -1;
      const selected = sameDay$1(d, a) || sameDay$1(d, b);
      td.setAttribute('aria-selected', String(!!selected));
      if (this.range && a && b && d > a && d < b) btn.dataset.inRange = '';
      if (sameDay$1(d, today)) btn.setAttribute('aria-current', 'date');
      if (!this._inRange(d)) btn.setAttribute('aria-disabled', 'true');
      td.appendChild(btn);
      tr.appendChild(td);
    }
    while (tr.children.length < 7) tr.appendChild(document.createElement('td'));
    body.appendChild(tr);
    if (focusDay) { const f = body.querySelector('[tabindex="0"]'); if (f) f.focus(); }
    const prev = this.popup.querySelector('[data-nav="-1"]'), next = this.popup.querySelector('[data-nav="1"]');
    prev.setAttribute('aria-disabled', String(!!this._min && addDays$1(this._view, -1) < this._min));
    next.setAttribute('aria-disabled', String(!!this._max && addDays$1(this._view, len) > this._max));
  }

  _onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._hide('escape'); return; }
    if (e.key === 'Tab') { // modal: keep focus inside
      const f = [...this.popup.querySelectorAll('button:not([disabled]), [tabindex="0"]')].filter((x) => x.tabIndex >= 0);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (!e.target.closest('.atlas-date-picker__grid')) return;
    const rtl = isRtl$1(this.popup);
    const fd = this._firstDay();
    let d = this._focus;
    switch (e.key) {
      case 'ArrowLeft': d = addDays$1(d, rtl ? 1 : -1); break;
      case 'ArrowRight': d = addDays$1(d, rtl ? -1 : 1); break;
      case 'ArrowUp': d = addDays$1(d, -7); break;
      case 'ArrowDown': d = addDays$1(d, 7); break;
      case 'Home': d = addDays$1(d, -((d.getUTCDay() - fd + 7) % 7)); break;
      case 'End': d = addDays$1(d, 6 - ((d.getUTCDay() - fd + 7) % 7)); break;
      case 'PageUp': e.preventDefault(); this._moveMonth(e.shiftKey ? -12 : -1, true); return;
      case 'PageDown': e.preventDefault(); this._moveMonth(e.shiftKey ? 12 : 1, true); return;
      default: return;
    }
    e.preventDefault();
    this._focus = d;
    const same = iso$1(this._monthStart(d)) === iso$1(this._view);
    if (!same) this._view = this._monthStart(d);
    this._render(true);
  }
}

function define$3(tag = 'atlas-date-picker') {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, AtlasDatePicker);
}

// ==========================================================================
// Component: datetime (Atlas.forms)
// ==========================================================================
// atlas-datetime: progressive enhancement of .atlas-datetime (a date field and a time field as one group).
// Server markup keeps native input[type=date] and input[type=time]. With the script, the date input is
// wrapped in <atlas-date-picker>, so the picker opens the Atlas calendar dialog (typed entry and the APG
// grid in the Atlas calendar UI) instead of the browser's native date popup, and the time input is wrapped
// in the Atlas time picker (listbox variant), so it opens the Atlas scrollable time list instead of the
// browser's native time dropdown. Both keep typed entry.

function init$dt(root = document) {
  return enhance('datetime', root, '.atlas-datetime', (el) => {
    if (typeof customElements === 'undefined' || !customElements.get('atlas-date-picker')) return undefined;
    const date = el.querySelector('.atlas-datetime__fields input[type="date"]');
    const time = el.querySelector('.atlas-datetime__fields input[type="time"]');
    if (!date && !time) return undefined;
    const undo = [];

    if (date) {
      const parent = date.parentNode;
      const next = date.nextSibling;
      const orig = {
        className: date.className,
        type: date.getAttribute('type'),
        name: date.getAttribute('name'),
        placeholder: date.getAttribute('placeholder'),
        autocomplete: date.getAttribute('autocomplete'),
        inputmode: date.getAttribute('inputmode'),
        dir: date.getAttribute('dir'),
        min: date.getAttribute('min'),
        max: date.getAttribute('max'),
        value: date.value,
      };
      const wrap = document.createElement('atlas-date-picker');
      wrap.className = 'atlas-datetime__field';
      if (date.hasAttribute('disabled')) wrap.setAttribute('disabled', '');
      if (orig.min !== null) wrap.setAttribute('min', orig.min);
      if (orig.max !== null) wrap.setAttribute('max', orig.max);
      date.classList.remove('atlas-text-field', 'atlas-datetime__field');
      wrap.appendChild(date);
      parent.insertBefore(wrap, next);
      undo.push(() => {
        const current = wrap.value || orig.value;
        if (wrap.parentNode) wrap.parentNode.insertBefore(date, wrap);
        wrap.remove();
        date.type = orig.type || 'date';
        date.className = orig.className;
        for (const k of ['name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'min', 'max']) {
          if (orig[k] === null) date.removeAttribute(k); else date.setAttribute(k, orig[k]);
        }
        date.value = current;
      });
    }

    if (time) {
      const parent = time.parentNode;
      const next = time.nextSibling;
      const orig = {
        className: time.className,
        type: time.getAttribute('type'),
        name: time.getAttribute('name'),
        placeholder: time.getAttribute('placeholder'),
        autocomplete: time.getAttribute('autocomplete'),
        inputmode: time.getAttribute('inputmode'),
        dir: time.getAttribute('dir'),
        min: time.getAttribute('min'),
        max: time.getAttribute('max'),
        value: time.value,
      };
      const wrap = document.createElement('div');
      wrap.className = 'atlas-time-picker atlas-datetime__field';
      wrap.setAttribute('data-variant', 'listbox');
      wrap.setAttribute('data-atlas-time-picker', '');
      if (orig.min) wrap.setAttribute('data-atlas-min', orig.min);
      if (orig.max) wrap.setAttribute('data-atlas-max', orig.max);
      if (orig.value) wrap.setAttribute('data-atlas-value', orig.value);
      time.classList.remove('atlas-text-field', 'atlas-datetime__field');
      wrap.appendChild(time);
      parent.insertBefore(wrap, next);
      undo.push(() => {
        if (wrap.parentNode) wrap.parentNode.insertBefore(time, wrap);
        wrap.remove();
        time.type = orig.type || 'time';
        time.className = orig.className;
        for (const k of ['name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'min', 'max']) {
          if (orig[k] === null) time.removeAttribute(k); else time.setAttribute(k, orig[k]);
        }
        time.value = orig.value;
      });
    }

    return () => undo.forEach((fn) => fn());
  });
}
// ==========================================================================
// Namespace: Atlas.forms (registers its components)
// ==========================================================================
// Forms group entry. Each init(root) is idempotent and returns a teardown. Custom Elements are defined only when define() runs.

const inits$1 = {
  datetime: init$dt,
  'toggle-button': init$18,
  field: init$17,
  'password-field': init$16,
  textarea: init$15,
  'search-field': init$14,
  'number-field': init$13,
  checkbox: init$12,
  slider: init$11,
  listbox: init$10,
  'file-upload': init$$,
  'pin-input': init$_,
  'error-summary': init$Z,
};

/** Register every Custom Element in the Forms group: atlas-combobox, atlas-date-picker and atlas-passkey-button (safe to call twice). */
function define$2() {
  define$4();
  define$3();
  define$6();
}

/** Run every Forms enhancer under root; returns one teardown. */
function init$Y(root = document) {
  define$2();
  const teardowns = Object.values(inits$1).map((fn) => fn(root));
  return () => teardowns.forEach((t) => t && t());
}

var _index$3 = /*#__PURE__*/Object.freeze({
__proto__: null,
AtlasCombobox: AtlasCombobox,
AtlasDatePicker: AtlasDatePicker,
define: define$2,
init: init$Y,
inits: inits$1
});

// ==========================================================================
// Shared: helpers for Atlas.overlays
// ==========================================================================
// Shared helpers for the overlay / feedback / navigation enhancers. Not a public component.
// Zero dependencies. Everything here is plain DOM.

/** Like core autoPlace, but a side-by-side placement falls back to below the anchor when neither inline side has room (narrow screens). */
function autoPlace(anchor, floating, options = {}) {
  const o = { ...options };
  if (typeof o.side === 'string' && o.side.startsWith('inline')) {
    const vw = document.documentElement.clientWidth;
    const a = anchor.getBoundingClientRect();
    const need = floating.offsetWidth + (o.offset ?? 4) + 8;
    if (a.left < need && vw - a.right < need) { o.side = 'block-end'; o.align = 'start'; }
  }
  return autoPlace$1(anchor, floating, o);
}

/** Behaviour hook: data-atlas-<name>, falling back to the older data-<name> for one release. */
const hook = (el, name) => el.getAttribute(`data-atlas-${name}`) ?? el.getAttribute(`data-${name}`);
const hasHook = (el, name) => el.hasAttribute(`data-atlas-${name}`) || el.hasAttribute(`data-${name}`);

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])',
  'textarea:not([disabled])', 'summary', '[tabindex]:not([tabindex="-1"])', '[contenteditable="true"]',
].join(',');

const isVisible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
const focusables = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((el) => !el.closest('[inert],[hidden]') && isVisible(el));
const cssEscape = (s) => (window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/[^\w-]/g, '\\$&'));

/** Default English strings. Override per element with data-atlas-label-<key> (brief 7.10). */
const DEFAULTS = {
  close: 'Close', dismiss: 'Dismiss', 'close-tab': 'Close tab', page: 'Page {n} of {total}',
  'toast-region': 'Notifications', expand: 'Expand', collapse: 'Collapse',
};
function label$1(el, key, vars = {}) {
  const own = el?.closest?.(`[data-atlas-label-${key}]`)?.getAttribute(`data-atlas-label-${key}`);
  let text = own ?? DEFAULTS[key] ?? key;
  for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, v);
  return text;
}

/**
 * Build an idempotent enhancer. setup(el) returns an optional teardown.
 * init(root) returns a teardown for everything it enhanced in this call.
 */
function enhancer(selector, setup) {
  const live = new WeakMap();
  return function init(root = document) {
    const found = [];
    if (root.matches && root.matches(selector)) found.push(root);
    root.querySelectorAll(selector).forEach((el) => found.push(el));
    const mine = [];
    for (const el of found) {
      if (live.has(el)) continue;
      const cleanup = setup(el);
      // Nothing to enhance (a drawer that is neither a dialog nor a popover, say): leave it unregistered
      // so adding what it needs later can still initialise it.
      if (!cleanup) continue;
      live.set(el, cleanup);
      el.setAttribute('data-atlas-ready', '');
      mine.push(el);
    }
    return () => {
      for (const el of mine) { live.get(el)?.(); live.delete(el); el.removeAttribute('data-atlas-ready'); }
    };
  };
}

/** Collect teardown functions. */
function disposer() {
  const fns = [];
  const add = (fn) => { fns.push(fn); return fn; };
  const listen = (target, type, handler, opts) => { target.addEventListener(type, handler, opts); add(() => target.removeEventListener(type, handler, opts)); };
  const run = () => { while (fns.length) fns.pop()(); };
  return { add, listen, run };
}

// ---------------------------------------------------------------- popover support

const hasPopover = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
const isOpen = (el) => (hasPopover ? el.matches(':popover-open') : el.getAttribute('data-state') === 'open');
function showPop(el) {
  if (hasPopover) { if (!isOpen(el)) el.showPopover(); return; }
  el.hidden = false; el.setAttribute('data-state', 'open');
  el.dispatchEvent(new Event('toggle'));
}
function hidePop(el) {
  if (hasPopover) { if (isOpen(el)) el.hidePopover(); return; }
  el.hidden = true; el.setAttribute('data-state', 'closed');
  el.dispatchEvent(new Event('toggle'));
}
const popState = (e, el) => (hasPopover ? (e.newState ?? (isOpen(el) ? 'open' : 'closed')) : el.getAttribute('data-state'));

// ---------------------------------------------------------------- keyboard helpers

/** Left/Right keys that move toward inline-end / inline-start for the element's direction. */
function inlineKeys(el) {
  const rtl = isRtl$2(el);
  return { next: rtl ? 'ArrowLeft' : 'ArrowRight', prev: rtl ? 'ArrowRight' : 'ArrowLeft' };
}

/** Type-ahead: returns a function (event, items, current) -> matched item or null. */
function typeahead(getText = (el) => el.textContent) {
  let buffer = ''; let timer = 0;
  return (event, items, current) => {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.key === ' ' && !buffer) return null;
    buffer += event.key.toLowerCase();
    clearTimeout(timer);
    timer = setTimeout(() => { buffer = ''; }, 600);
    const start = items.indexOf(current);
    const ordered = [...items.slice(start + 1), ...items.slice(0, start + 1)];
    const single = buffer.split('').every((c) => c === buffer[0]);
    const needle = single ? buffer[0] : buffer;
    return ordered.find((it) => getText(it).trim().toLowerCase().startsWith(needle)) || null;
  };
}

/** Roving tabindex helper: exactly one item has tabindex 0. */
function roving(items, active) {
  items.forEach((it) => it.setAttribute('tabindex', it === active ? '0' : '-1'));
}

/** Move focus after removing an element so keyboard users are not dropped on <body>. */
function focusAfter(el) {
  const all = focusables(document.body);
  const next = all.find((n) => (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) && !el.contains(n));
  const prev = [...all].reverse().find((n) => (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_PRECEDING) && !n.contains(el));
  (next || prev)?.focus();
}

/** Generic dismiss for alert and banner: hides, emits atlas:dismiss, repairs focus. */
function bindDismiss(root, d) {
  d.listen(root, 'click', (e) => {
    const btn = e.target.closest('[data-atlas-dismiss]');
    if (!btn || !root.contains(btn) || btn.closest('.atlas-alert, .atlas-banner') !== root) return;
    const ev = emit(root, 'beforeclose', { reason: 'action', source: btn.id || null }, { cancelable: true });
    if (ev.defaultPrevented) return;
    const hadFocus = root.contains(document.activeElement);
    if (hadFocus) focusAfter(root);
    root.hidden = true;
    emit(root, 'dismiss', { id: root.id || null, source: btn.id || null, reason: 'action' });
  });
}

/** Toggle buttons that control a region via aria-expanded / aria-controls. */
function bindDisclosureButton(btn, d, onChange) {
  const target = () => { const id = btn.getAttribute('aria-controls'); return id ? document.getElementById(id) : null; };
  const panel = target();
  // hidden="until-found": the browser can reveal the panel for find-in-page and fragment links.
  const findable = panel?.getAttribute('hidden') === 'until-found';
  const set = (open, reason = 'action') => {
    btn.setAttribute('aria-expanded', String(open));
    const t = target();
    if (t) {
      if (open) t.hidden = false;
      else if (findable) t.setAttribute('hidden', 'until-found');
      else t.hidden = true;
      t.setAttribute('data-state', open ? 'open' : 'closed');
    }
    onChange?.(open, reason, btn, t);
  };
  set(btn.getAttribute('aria-expanded') === 'true', 'init');
  d.listen(btn, 'click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  if (findable) d.listen(panel, 'beforematch', () => set(true, 'find'));
  return set;
}

// ==========================================================================
// Component: dialog (Atlas.overlays)
// ==========================================================================
// Dialog enhancer. Native <dialog> does focus trap (inert page), Esc and top layer.
// This adds: opener tracking + focus restore, atlas:open/close/beforeclose, [data-atlas-close],
// invoker-command fallback, closedby="any" fallback, aria wiring.

let lastInvoker = null;
let tracking = 0;
let stopTracking = null;

const supportsCommand = typeof HTMLButtonElement !== 'undefined' && 'command' in HTMLButtonElement.prototype;
const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

function track() {
  if (tracking++) return () => untrack();
  const click = (e) => {
    const t = e.target.closest?.('button, a[href], [role="button"], summary, input');
    if (t && !t.closest('dialog:modal')) lastInvoker = t;
    // Fallback for browsers without Invoker Commands.
    const cmd = e.target.closest?.('button[command][commandfor]');
    if (cmd && !supportsCommand && !cmd.hasAttribute('data-atlas-close')) {
      const target = document.getElementById(cmd.getAttribute('commandfor'));
      if (target instanceof HTMLDialogElement) {
        const c = cmd.getAttribute('command');
        if (c === 'show-modal') openDialog$1(target, cmd);
        else if (c === 'close') closeDialog$1(target, 'action');
        else if (c === 'request-close') requestClose(target, 'action');
      }
    }
  };
  const focusin = (e) => { if (!e.target.closest?.('dialog:modal')) lastInvoker = e.target; };
  document.addEventListener('click', click, true);
  document.addEventListener('focusin', focusin, true);
  stopTracking = () => { document.removeEventListener('click', click, true); document.removeEventListener('focusin', focusin, true); };
  return () => untrack();
}
function untrack() { if (--tracking === 0) stopTracking?.(); }

/** Open a modal dialog and remember which element should get focus back. */
function openDialog$1(dialog, opener = document.activeElement) {
  dialog._atlasOpener = opener;
  if (!dialog.open) dialog.showModal();
}
/** Close without asking. */
function closeDialog$1(dialog, reason = 'programmatic') {
  dialog._atlasReason = reason;
  dialog.close();
}
/** Ask first: fires cancelable atlas:beforeclose, then closes. Returns true when closed. */
function requestClose(dialog, reason = 'programmatic', source = null) {
  const ev = emit(dialog, 'beforeclose', { reason, source }, { cancelable: true });
  if (ev.defaultPrevented) return false;
  closeDialog$1(dialog, reason);
  return true;
}

/** Shared by dialog, alert-dialog and the modal drawer. */
function setupDialog(el, { alert = false, initialFocus } = {}) {
  const d = disposer();
  d.add(track());
  let opener = null;
  let escapePressed = false;
  let downOnBackdrop = false;
  let wasOpen = el.open;

  if (!el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) {
    const title = el.querySelector('[class$="__title"]');
    if (title) { title.id ||= uid('atlas-dialog-title'); el.setAttribute('aria-labelledby', title.id); }
  }

  const onOpened = () => {
    opener = el._atlasOpener || lastInvoker;
    el._atlasOpener = null;
    el._atlasReason = null;
    const target = initialFocus?.(el) || el.querySelector('[data-atlas-initial-focus]');
    if (target) target.focus();
    emit(el, 'open', { source: opener?.id || null });
  };
  const mo = new MutationObserver(() => {
    if (el.open && !wasOpen) onOpened();
    wasOpen = el.open;
  });
  mo.observe(el, { attributes: true, attributeFilter: ['open'] });
  d.add(() => mo.disconnect());
  if (el.open) onOpened();

  d.listen(el, 'keydown', (e) => { if (e.key === 'Escape') escapePressed = true; }, true);
  d.listen(el, 'cancel', (e) => {
    const reason = escapePressed ? 'escape' : 'outside';
    escapePressed = false;
    if (hook(el, 'escape') === 'block' && reason === 'escape') { e.preventDefault(); return; }
    const ev = emit(el, 'beforeclose', { reason, source: null }, { cancelable: true }); // escape and outside have no button: the key is always there, empty
    if (ev.defaultPrevented) e.preventDefault(); else el._atlasReason = reason;
  });
  d.listen(el, 'close', () => {
    const reason = el._atlasReason || (el.returnValue ? 'action' : 'programmatic');
    el._atlasReason = null;
    emit(el, 'close', { reason, returnValue: el.returnValue, source: opener?.id || null });
    // Safari and others do not always restore focus: do it explicitly.
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
  // <form method="dialog"> submits bypass the click path: route them through requestClose so atlas:beforeclose can veto.
  d.listen(el, 'submit', (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || form.method !== 'dialog') return;
    e.preventDefault();
    const value = e.submitter?.value || '';
    const ev = emit(el, 'beforeclose', { reason: 'action', returnValue: value, source: e.submitter?.id || null }, { cancelable: true });
    if (ev.defaultPrevented) return;
    el.returnValue = value;
    closeDialog$1(el, 'action');
  });
  d.listen(el, 'click', (e) => {
    const btn = e.target.closest('[data-atlas-close]');
    if (btn && el.contains(btn)) {
      e.preventDefault(); // also cancels a native command="close" so a prevented atlas:beforeclose really keeps it open
      requestClose(el, 'action', btn.id || null);
    }
  });
  // closedby="any" fallback (Chrome 134+ does it natively).
  if (!alert && !supportsClosedBy) {
    d.listen(el, 'pointerdown', (e) => { downOnBackdrop = e.target === el; });
    d.listen(el, 'click', (e) => {
      if (e.target === el && downOnBackdrop && el.getAttribute('closedby') === 'any') {
        const r = el.getBoundingClientRect();
        const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (outside) requestClose(el, 'outside');
      }
      downOnBackdrop = false;
    });
  }
  if (alert && el.hasAttribute('closedby')) el.setAttribute('closedby', 'closerequest');
  return d.run;
}

const init$X = enhancer('dialog.atlas-dialog', (el) => setupDialog(el));

// ==========================================================================
// Component: alert-dialog (Atlas.overlays)
// ==========================================================================
// Alert dialog: dialog + role="alertdialog". Initial focus goes to the least destructive action,
// Esc can be blocked with data-escape="block", light dismiss is never allowed.

function leastDestructive(el) {
  const marked = el.querySelector('[data-atlas-initial-focus], [autofocus]');
  if (marked) return marked;
  const buttons = [...el.querySelectorAll('.atlas-alert-dialog__footer button')];
  return buttons.find((b) => b.getAttribute('data-variant') !== 'danger') || buttons[0] || null;
}

const init$W = enhancer('dialog.atlas-alert-dialog', (el) => {
  if (!el.hasAttribute('role')) el.setAttribute('role', 'alertdialog');
  if (!el.hasAttribute('aria-describedby')) {
    const desc = el.querySelector('.atlas-alert-dialog__description');
    if (desc) { desc.id ||= uid('atlas-alert-desc'); el.setAttribute('aria-describedby', desc.id); }
  }
  return setupDialog(el, { alert: true, initialFocus: leastDestructive });
});

// ==========================================================================
// Component: popover (Atlas.overlays)
// ==========================================================================
// Popover enhancer. Native popover="auto" gives Esc, light dismiss and top layer.
// This adds: aria-expanded sync, JS positioning (anchor positioning is opt-in enhancement),
// focus restore, atlas:open/close, and a hidden/data-state fallback when popover is unsupported.

function triggersOf(el) {
  const id = cssEscape(el.id);
  return [...document.querySelectorAll(`[popovertarget="${id}"], [data-atlas-popover="${id}"]`)];
}

/** Shared by popover, toggletip and the non-modal drawer. */
function setupPopover(el, { position = true, dismissOnFocusOut = false, triggers = () => triggersOf(el), onOpen, onClose } = {}) {
  const d = disposer();
  el.id ||= uid('atlas-popover');
  let active = null;
  let stop = null;
  let reason = null;
  let hadFocus = false;

  const sync = (open) => triggers().forEach((t) => t.setAttribute('aria-expanded', String(open && t === active)));
  triggers().forEach((t) => {
    if (!t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
    d.listen(t, 'click', () => {
      active = t;
      if (!hasPopover && t.hasAttribute('data-atlas-popover')) (isOpen(el) ? hidePop : showPop)(el);
      if (isOpen(el)) reason = 'action';
    });
  });
  if (!hasPopover) el.hidden = !isOpen(el);

  const onKey = (e) => { if (e.key === 'Escape' && isOpen(el)) reason = 'escape'; };
  const onDown = (e) => { if (isOpen(el) && !el.contains(e.target) && !triggers().some((t) => t.contains(e.target))) reason = 'outside'; };
  d.listen(document, 'keydown', onKey, true);
  d.listen(document, 'pointerdown', onDown, true);
  d.listen(el, 'click', (e) => { const c = e.target.closest('[data-atlas-close]'); if (c && el.contains(c)) { reason = 'action'; hidePop(el); } });

  // Non-modal popovers also close when keyboard focus leaves them (unless it goes back to the trigger).
  if (dismissOnFocusOut) {
    d.listen(el, 'focusout', (e) => {
      const to = e.relatedTarget;
      if (!to || el.contains(to) || triggers().some((t) => t.contains(to))) return;
      if (isOpen(el)) { reason = 'blur'; hidePop(el); }
    });
  }
  d.listen(el, 'beforetoggle', (e) => {
    if (e.newState === 'closed') hadFocus = el.contains(document.activeElement);
    if (e.newState === 'open' && e.source) active = e.source.closest?.('[popovertarget]') || e.source;
  });
  d.listen(el, 'toggle', (e) => {
    const state = popState(e, el);
    if (state === 'open') {
      active ||= triggers()[0] || null;
      reason = null;
      if (position && active) {
        stop = autoPlace(active, el, { side: hook(el, 'placement') || 'block-end', align: hook(el, 'align') || 'start', matchWidth: hasHook(el, 'match-width') });
      }
      sync(true);
      if (hook(el, 'focus') === 'first') focusables(el)[0]?.focus();
      onOpen?.(el, active);
      emit(el, 'open', { source: active?.id || null });
    } else {
      stop?.(); stop = null;
      sync(false);
      if (hadFocus && !el._atlasSkipRestore && active?.isConnected) active.focus({ preventScroll: true });
      hadFocus = false;
      el._atlasSkipRestore = false;
      onClose?.(el, active);
      emit(el, 'close', { reason: reason || 'programmatic', source: active?.id || null });
      reason = null;
    }
  });
  d.add(() => { stop?.(); });
  return d.run;
}

const init$V = enhancer('.atlas-popover[popover], .atlas-popover[data-atlas-popover-fallback]', (el) => setupPopover(el, { dismissOnFocusOut: true }));

// ==========================================================================
// Component: drawer (Atlas.overlays)
// ==========================================================================
// Drawer: <dialog class="atlas-drawer"> is modal; <aside popover class="atlas-drawer"> is non-modal and NOT a dialog.

const init$U = enhancer('.atlas-drawer', (el) => (el instanceof HTMLDialogElement
  ? setupDialog(el)
  : el.hasAttribute('popover') ? setupPopover(el, { position: false }) : undefined));

// ==========================================================================
// Component: tooltip (Atlas.overlays)
// ==========================================================================
// Tooltip (APG): describes a trigger, never contains interactive content.
// WCAG 1.4.13: dismissible (Esc), hoverable (pointer may enter it), persistent (stays until trigger loses hover/focus).
// Touch does not show tooltips on purpose: use toggletip for content touch users need.

let current$1 = null;
const SHOW_DELAY = 300;
const HIDE_DELAY = 120;

const init$T = enhancer('.atlas-tooltip', (el) => {
  const d = disposer();
  el.id ||= uid('atlas-tooltip');
  if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
  el.setAttribute('role', 'tooltip');
  const id = cssEscape(el.id);
  const triggers = [...document.querySelectorAll(`[aria-describedby~="${id}"], [data-atlas-tooltip="${id}"]`)];
  let showTimer = 0; let hideTimer = 0; let stop = null; let active = null;

  const show = (trigger) => {
    clearTimeout(hideTimer); clearTimeout(showTimer);
    if (!el.isConnected || !trigger.isConnected) return;
    if (current$1 && current$1 !== api) current$1.hide();
    if (isOpen(el) && active === trigger) return;
    active = trigger;
    showPop(el);
    stop?.(); stop = autoPlace(trigger, el, { side: hook(el, 'placement') || 'block-start', align: hook(el, 'align') || 'center', offset: 6 });
    current$1 = api;
    emit(el, 'open', { source: trigger.id || null });
  };
  const hide = (reason = 'programmatic') => {
    clearTimeout(hideTimer); clearTimeout(showTimer);
    if (!isOpen(el)) return;
    stop?.(); stop = null;
    if (el.isConnected) hidePop(el);
    if (current$1 === api) current$1 = null;
    emit(el, 'close', { reason, source: active?.id || null });
  };
  const api = { hide };
  const later = (fn, ms) => { clearTimeout(hideTimer); hideTimer = setTimeout(fn, ms); };

  for (const t of triggers) {
    if (t.hasAttribute('data-atlas-tooltip') && !(t.getAttribute('aria-describedby') || '').split(' ').includes(el.id)) {
      t.setAttribute('aria-describedby', `${t.getAttribute('aria-describedby') || ''} ${el.id}`.trim());
    }
    d.listen(t, 'pointerenter', (e) => { if (e.pointerType === 'touch') return; clearTimeout(hideTimer); clearTimeout(showTimer); showTimer = setTimeout(() => show(t), SHOW_DELAY); });
    d.listen(t, 'pointerleave', () => { clearTimeout(showTimer); later(() => hide('pointer'), HIDE_DELAY); });
    d.listen(t, 'focusin', () => { if (t.matches(':focus-visible')) show(t); });
    d.listen(t, 'focusout', () => hide('blur'));
  }
  // Hoverable: moving the pointer onto the tooltip keeps it open.
  d.listen(el, 'pointerenter', () => clearTimeout(hideTimer));
  d.listen(el, 'pointerleave', () => later(() => hide('pointer'), HIDE_DELAY));
  // Dismissible: Esc hides it without moving focus, and does not also close a dialog around it.
  d.listen(document, 'keydown', (e) => {
    if (e.key === 'Escape' && isOpen(el)) { e.preventDefault(); e.stopPropagation(); hide('escape'); }
  }, true);
  d.add(() => { clearTimeout(showTimer); clearTimeout(hideTimer); hide(); });
  return d.run;
});

// ==========================================================================
// Component: icon tooltip (auto composition for icon-only controls)
// ==========================================================================
// Every icon-only .atlas-icon-button or .atlas-toolbar__button with an accessible name gets a Tooltip automatically.
// Text is data-atlas-tip when present, else aria-label. Opt out with data-atlas-tooltip-off, or wire your own tooltip.
const initIconTips = enhancer('.atlas-icon-button, .atlas-toolbar__button', (el) => {
  if (el.hasAttribute('data-atlas-tooltip-off') || el.hasAttribute('data-atlas-tooltip')) return;
  if ((el.getAttribute('aria-describedby') || '').trim()) return;
  if (el.textContent.trim() !== '') return;
  const name = () => {
    const tip = (el.getAttribute('data-atlas-tip') || '').trim();
    if (tip) return tip;
    const label = (el.getAttribute('aria-label') || '').trim();
    if (label) return label;
    const by = (el.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)).find(Boolean);
    return by ? by.textContent.trim() : '';
  };
  if (!name()) return;
  const tip = document.createElement('div');
  tip.className = 'atlas-tooltip'; tip.id = uid('atlas-icon-tip'); tip.setAttribute('popover', 'manual'); tip.setAttribute('role', 'tooltip');
  tip.setAttribute('data-atlas-placement', 'block-start');
  tip.textContent = name();
  el.after(tip);
  el.setAttribute('data-atlas-tooltip', tip.id);
  const stop = init$T(tip);
  const d = disposer();
  const sync = () => { const t = name(); if (t) tip.textContent = t; };
  d.listen(el, 'pointerenter', sync);
  d.listen(el, 'focus', sync);
  return () => { stop(); tip.remove(); d.run(); };
});

// Live version: also picks up icon-only controls created later by enhanced components (transfer list, inline edit, copy).
function initIconTooltips(root = document) {
  const stops = [initIconTips(root)];
  let obs = null;
  if (typeof MutationObserver !== 'undefined' && root.body) {
    obs = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes') { if (m.target.nodeType === 1) stops.push(initIconTips(m.target)); continue; }
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1 || (n.classList && n.classList.contains('atlas-tooltip'))) continue;
          stops.push(initIconTips(n));
        }
      }
    });
    obs.observe(root.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'data-atlas-tip'] });
  }
  return () => { if (obs) obs.disconnect(); stops.forEach((s) => s && s()); };
}
// ==========================================================================
// Component: toggletip (Atlas.overlays)
// ==========================================================================
// Toggletip: a button that opens a short status message. For content touch users need (a tooltip is hover/focus only).

const init$S = enhancer('.atlas-toggletip', (root) => {
  const trigger = root.querySelector('.atlas-toggletip__trigger');
  const content = root.querySelector('.atlas-toggletip__content');
  if (!trigger || !content) return undefined;
  content.id ||= `${trigger.id || 'atlas-toggletip'}-content`;
  trigger.setAttribute('data-atlas-popover', content.id);
  if (!trigger.hasAttribute('popovertarget')) trigger.setAttribute('popovertarget', content.id);
  if (!content.hasAttribute('popover')) content.setAttribute('popover', 'auto');
  if (!content.hasAttribute('role')) content.setAttribute('role', 'status');
  return setupPopover(content, {
    triggers: () => [trigger],
    // Re-write the text while visible so the live region (role=status) announces it, even on repeat opens.
    onOpen: (el) => {
      if (el.children.length) return;
      const text = el.textContent;
      el.textContent = '';
      requestAnimationFrame(() => { el.textContent = text; });
    },
  });
});

// ==========================================================================
// Component: menu (Atlas.overlays)
// ==========================================================================
// Menu button (APG): popover + roving focus. For actions, never for site navigation.
// Submenus must be nested in the DOM inside their parent menu so light dismiss keeps the parent open.

const ITEM$4 = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
const itemsOf$1 = (menu) => [...menu.querySelectorAll(ITEM$4)].filter((i) => i.closest('[role="menu"]') === menu);
const rootOf = (menu) => { let m = menu; while (m.parentElement?.closest('[role="menu"]')) m = m.parentElement.closest('[role="menu"]'); return m; };

const init$R = enhancer('.atlas-menu[role="menu"]', (menu) => {
  const d = disposer();
  menu.id ||= uid('atlas-menu');
  if (!menu.hasAttribute('popover')) menu.setAttribute('popover', 'auto');
  const trigger = document.querySelector(`[aria-controls="${cssEscape(menu.id)}"][aria-haspopup]`);
  if (!trigger) return undefined;
  trigger.id ||= uid('atlas-menu-trigger');
  if (!menu.hasAttribute('aria-labelledby') && !menu.hasAttribute('aria-label')) menu.setAttribute('aria-labelledby', trigger.id);
  trigger.setAttribute('aria-haspopup', 'menu');
  if (!trigger.hasAttribute('popovertarget')) trigger.setAttribute('popovertarget', menu.id);
  trigger.setAttribute('data-atlas-popover', menu.id);
  const isSub = !!trigger.closest('[role="menu"]');
  if (isSub) { if (!hook(menu, 'placement')) menu.setAttribute('data-atlas-placement', 'inline-end'); }

  const find = typeahead();
  let pending = 'first';
  const focusItem = (item) => { if (!item) return; roving(itemsOf$1(menu), item); item.focus({ preventScroll: false }); };

  const teardownPopover = setupPopover(menu, {
    triggers: () => [trigger],
    onOpen: () => {
      const items = itemsOf$1(menu);
      roving(items, null);
      const checked = items.find((i) => i.getAttribute('aria-checked') === 'true');
      focusItem(pending === 'last' ? items[items.length - 1] : pending === 'first' ? items[0] : checked || items[0]);
      pending = 'first';
    },
  });
  d.add(teardownPopover);
  roving(itemsOf$1(menu), null);

  const openWith = (which) => { pending = which; showPop(menu); };
  const toggleOurselves = () => { if (!trigger.hasAttribute('popovertarget') || !hasPopover) (isOpen(menu) ? hidePop : showPop)(menu); };

  // Trigger: Down/Up open and choose first/last item. Enter/Space come through the native click.
  d.listen(trigger, 'keydown', (e) => {
    if (isSub) return; // parent menu handles submenu opening keys
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openWith(e.key === 'ArrowDown' ? 'first' : 'last'); }
  });
  if (!hasPopover) d.listen(trigger, 'click', toggleOurselves);

  d.listen(menu, 'keydown', (e) => {
    if (e.target.closest('[role="menu"]') !== menu) return;
    const items = itemsOf$1(menu);
    const cur = e.target.closest(ITEM$4);
    const i = items.indexOf(cur);
    const { next, prev } = inlineKeys(menu);
    const go = (item) => { e.preventDefault(); focusItem(item); };
    switch (e.key) {
      case 'ArrowDown': go(items[(i + 1) % items.length]); return;
      case 'ArrowUp': go(items[(i - 1 + items.length) % items.length]); return;
      case 'Home': go(items[0]); return;
      case 'End': go(items[items.length - 1]); return;
      case 'Tab': {
        const root = rootOf(menu);
        const rootTrigger = document.querySelector(`[aria-controls="${cssEscape(root.id)}"][aria-haspopup]`);
        root._atlasSkipRestore = true;
        rootTrigger?.focus({ preventScroll: true });
        hidePop(root);
        return; // no preventDefault: Tab continues from the trigger
      }
      case 'Escape':
        if (!hasPopover) { e.preventDefault(); hidePop(menu); trigger.focus(); }
        return;
      case 'Enter': case ' ':
        if (cur && cur.tagName !== 'BUTTON' && cur.tagName !== 'A') { e.preventDefault(); cur.click(); }
        return;
    }
    if (e.key === next && cur?.hasAttribute('aria-haspopup')) {
      e.preventDefault();
      const sub = document.getElementById(cur.getAttribute('aria-controls'));
      if (sub) showPop(sub);
      return;
    }
    if (e.key === prev && isSub) { e.preventDefault(); e.stopPropagation(); hidePop(menu); trigger.focus(); return; }
    const hit = find(e, items, cur);
    if (hit) go(hit);
  });

  d.listen(menu, 'pointermove', (e) => {
    const item = e.target.closest?.(ITEM$4);
    if (item && item.closest('[role="menu"]') === menu && e.pointerType === 'mouse' && document.activeElement !== item) focusItem(item);
  });

  d.listen(menu, 'click', (e) => {
    const item = e.target.closest(ITEM$4);
    if (!item || item.closest('[role="menu"]') !== menu) return;
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (item.hasAttribute('aria-haspopup')) return;
    const role = item.getAttribute('role');
    if (role === 'menuitemcheckbox') item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
    if (role === 'menuitemradio') {
      const group = item.closest('[role="group"]') || menu;
      group.querySelectorAll('[role="menuitemradio"]').forEach((r) => { if (r.closest('[role="menu"]') === menu) r.setAttribute('aria-checked', String(r === item)); });
    }
    emit(menu, 'select', { source: menu.id, value: hook(item, 'value') ?? item.textContent.trim(), item, checked: role === 'menuitemcheckbox' || role === 'menuitemradio' ? item.getAttribute('aria-checked') === 'true' : undefined });
    if (!hasHook(item, 'keep-open')) hidePop(rootOf(menu));
  });
  return d.run;
});

// ==========================================================================
// Component: toast (Atlas.overlays)
// ==========================================================================
// Toast: transient status message. Announced through the core live regions (not by role on the toast itself,
// because live roles on freshly inserted nodes are unreliable). Pauses on hover/focus (2.2.1), Esc dismisses,
// region reserves scroll padding so focused elements are not hidden behind it (2.4.11).

// Icons are built from path data with createElementNS (no innerHTML).
const ICON = {
  info: ['circle:10,10,8', 'M10 9v5M10 6.5v.01'],
  success: ['circle:10,10,8', 'm6.5 10.2 2.3 2.3 4.7-4.9'],
  warning: ['M10 3 18 17H2z', 'M10 8v4M10 14.5v.01'],
  danger: ['circle:10,10,8', 'm7.5 7.5 5 5m0-5-5 5'],
  close: ['m5 5 10 10m0-10L5 15'],
};
const NS$1 = 'http://www.w3.org/2000/svg';
const svg$2 = (name, cls) => {
  const s = document.createElementNS(NS$1, 'svg');
  s.setAttribute('viewBox', '0 0 20 20');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.5');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  if (cls) s.setAttribute('class', cls);
  for (const part of ICON[name]) {
    if (part.startsWith('circle:')) {
      const [cx, cy, r] = part.slice(7).split(',');
      const c = document.createElementNS(NS$1, 'circle');
      c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', r);
      s.append(c);
    } else {
      const p = document.createElementNS(NS$1, 'path');
      p.setAttribute('d', part);
      s.append(p);
    }
  }
  return s;
};

const MIN_MS = 6000; // WCAG 2.2.1: never shorter than 6 s
const DEFAULT_MS = 8000;
const MAX_VISIBLE = 5;

function setupRegion(region) {
  const d = disposer();
  if (!region.hasAttribute('aria-label')) region.setAttribute('aria-label', label$1(region, 'toast-region'));
  if (!region.hasAttribute('popover')) region.setAttribute('popover', 'manual');
  const root = document.documentElement;
  const measure = () => {
    if (region.querySelector('.atlas-toast')) root.style.setProperty('--atlas-toast-block-size', `${region.offsetHeight}px`);
    else root.style.removeProperty('--atlas-toast-block-size');
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
  ro?.observe(region);
  const mo = new MutationObserver(() => {
    const any = !!region.querySelector('.atlas-toast');
    if (any && !isOpen(region)) showPop(region);
    if (!any && isOpen(region)) hidePop(region);
    measure();
  });
  mo.observe(region, { childList: true });
  d.listen(region, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    const t = e.target.closest('.atlas-toast');
    if (t) { e.preventDefault(); e.stopPropagation(); t._atlasDismiss?.('escape'); }
  });
  let from = null;
  d.listen(region, 'focusin', (e) => { if (e.relatedTarget && !region.contains(e.relatedTarget)) from = e.relatedTarget; });
  region._atlasReturnFocus = () => from;
  d.add(() => { ro?.disconnect(); mo.disconnect(); root.style.removeProperty('--atlas-toast-block-size'); });
  return d.run;
}

const init$Q = enhancer('.atlas-toast-region', setupRegion);

function mainRegion() {
  let region = document.querySelector('body > .atlas-toast-region, .atlas-toast-region:not(dialog *)');
  if (!region) {
    region = document.createElement('section');
    region.className = 'atlas-toast-region';
    document.body.append(region);
  }
  if (!region.hasAttribute('data-atlas-ready')) init$Q(region.parentNode || document);
  return region;
}

/** A modal dialog makes everything outside it inert, so while one is open toasts live inside it (still in the top layer). */
function getRegion() {
  const modals = [...document.querySelectorAll('dialog:modal')];
  if (!modals.length) return mainRegion();
  // The topmost modal is the one that is not covered by a later one: hit-test a point inside each, newest in the DOM first.
  const modal = [...modals].reverse().find((m) => {
    const b = m.getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 48));
    return !!hit && (m === hit || m.contains(hit));
  }) || modals[modals.length - 1];
  let region = modal.querySelector(':scope > .atlas-toast-region');
  if (!region) {
    region = document.createElement('section');
    region.className = 'atlas-toast-region';
    region.setAttribute('data-atlas-in-dialog', '');
    modal.append(region);
    init$Q(modal);
    // When the dialog closes, hand surviving toasts back to the page region.
    modal.addEventListener('close', () => {
      const home = mainRegion();
      [...region.querySelectorAll('.atlas-toast')].forEach((t) => { t._atlasRegion = home; home.append(t); });
      region.remove();
    }, { once: true });
  }
  return region;
}

/**
 * Show a toast. Returns { el, dismiss }.
 * duration: ms (min 6000), or 0 / Infinity for persistent. Errors and toasts with an action persist by default.
 * An action in a toast must also be reachable elsewhere in the UI (toasts time out).
 */
function toast$1(message, { tone = 'info', appearance, title = '', duration, action, dismissible = true, id } = {}) {
  const region = getRegion();
  while (region.querySelectorAll('.atlas-toast').length >= MAX_VISIBLE) region.querySelector('.atlas-toast')._atlasDismiss?.('programmatic');

  const el = document.createElement('div');
  el.className = 'atlas-toast';
  el.setAttribute('data-tone', tone);
  if (appearance) el.setAttribute('data-appearance', appearance);
  el.id = id || uid('atlas-toast');
  el.append(svg$2(tone in ICON ? tone : 'info', 'atlas-toast__icon'));
  const body = document.createElement('div');
  body.className = 'atlas-toast__body';
  if (title) { const t = document.createElement('p'); t.className = 'atlas-toast__title'; t.textContent = title; body.append(t); }
  const m = document.createElement('p'); m.className = 'atlas-toast__message'; m.textContent = message; body.append(m);
  el.append(body);
  if (action?.label) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'atlas-toast__action'; b.textContent = action.label;
    b.addEventListener('click', () => { action.onClick?.(); dismiss('action'); });
    el.append(b);
  }
  if (dismissible) {
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'atlas-toast__dismiss';
    x.setAttribute('aria-label', label$1(region, 'dismiss'));
    x.append(svg$2('close'));
    x.addEventListener('click', () => dismiss('action'));
    el.append(x);
  }

  const persistent = duration === 0 || duration === Infinity || (duration === undefined && (tone === 'danger' || !!action?.label));
  let remaining = persistent ? 0 : Math.max(duration ?? DEFAULT_MS, MIN_MS);
  let started = 0; let timer = 0; let closing = false;
  const pause = () => { if (!timer) return; clearTimeout(timer); timer = 0; remaining = Math.max(remaining - (performance.now() - started), 1000); };
  const resume = () => { if (!remaining || timer || closing) return; started = performance.now(); timer = setTimeout(() => dismiss('timeout'), remaining); };

  function dismiss(reason = 'programmatic') {
    if (closing) return;
    closing = true; clearTimeout(timer); timer = 0;
    const reg = el._atlasRegion || region;
    const hadFocus = el.contains(document.activeElement);
    const back = reg._atlasReturnFocus?.();
    el.setAttribute('data-state', 'closing');
    const ms = parseFloat(getComputedStyle(el).transitionDuration) * (/ms/.test(getComputedStyle(el).transitionDuration) ? 1 : 1000) || 0;
    const remove = () => {
      el.remove();
      if (hadFocus) { if (back?.isConnected) back.focus({ preventScroll: true }); else document.body.focus?.(); }
      emit(reg, 'close', { id: el.id, reason, source: el.id });
      if (reason === 'action' || reason === 'escape') emit(reg, 'dismiss', { id: el.id, reason, source: el.id });
    };
    if (ms > 1) setTimeout(remove, ms + 30); else remove();
  }
  el._atlasDismiss = dismiss;

  el.addEventListener('pointerenter', pause);
  el.addEventListener('pointerleave', () => { if (!el.contains(document.activeElement)) resume(); });
  el.addEventListener('focusin', pause);
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget) && !el.matches(':hover')) resume(); });
  const vis = () => (document.hidden ? pause() : (!el.matches(':hover') && !el.contains(document.activeElement) && resume()));
  document.addEventListener('visibilitychange', vis);
  const origRemove = el.remove.bind(el);
  el.remove = () => { document.removeEventListener('visibilitychange', vis); origRemove(); };

  region.append(el);
  announce(title ? `${title}. ${message}` : message, { politeness: tone === 'danger' ? 'assertive' : 'polite' });
  emit(region, 'open', { id: el.id, tone, source: el.id });
  resume();
  return { el, dismiss };
}

// ==========================================================================
// Component: alert (Atlas.overlays)
// ==========================================================================
// Inline alert: optional dismiss button. Static alerts need no JS and no live role.

const init$P = enhancer('.atlas-alert', (el) => {
  const d = disposer();
  bindDismiss(el, d);
  return d.run;
});

// ==========================================================================
// Component: banner (Atlas.overlays)
// ==========================================================================
// Page banner: optional dismiss button. Persistence of the dismissal is the app's job (listen for atlas:dismiss).

const init$O = enhancer('.atlas-banner', (el) => {
  const d = disposer();
  bindDismiss(el, d);
  return d.run;
});

// ==========================================================================
// Component: tabs (Atlas.overlays)
// ==========================================================================
// Tabs (APG). Roving tabindex, automatic activation by default, data-activation="manual" for Enter/Space.
// Left/Right follow the visual direction (flipped in RTL); vertical tablists use Up/Down.

const init$N = enhancer('.atlas-tabs', (root) => {
  const d = disposer();
  const list = root.querySelector('[role="tablist"]');
  if (!list) return undefined;
  const tabs = () => [...list.querySelectorAll('[role="tab"]')].filter((t) => t.closest('.atlas-tabs') === root);
  const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));

  // Wire ids when the markup only gave order.
  const panels = [...root.querySelectorAll('[role="tabpanel"]')].filter((p) => p.closest('.atlas-tabs') === root);
  tabs().forEach((tab, i) => {
    tab.id ||= uid('atlas-tab');
    if (!tab.hasAttribute('aria-controls') && panels[i]) { panels[i].id ||= uid('atlas-tabpanel'); tab.setAttribute('aria-controls', panels[i].id); }
    const p = panelOf(tab);
    if (p && !p.hasAttribute('aria-labelledby')) p.setAttribute('aria-labelledby', tab.id);
  });

  const manual = () => hook(root, 'activation') === 'manual';
  const vertical = () => list.getAttribute('aria-orientation') === 'vertical';
  const disabled = (t) => t.getAttribute('aria-disabled') === 'true';

  function select(tab, { focus = false, reason = 'action', silent = false } = {}) {
    if (disabled(tab)) return;
    const prev = tabs().find((t) => t.getAttribute('aria-selected') === 'true');
    tabs().forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      const p = panelOf(t);
      if (p) p.hidden = !on;
    });
    roving(tabs(), tab);
    const p = panelOf(tab);
    // Panels without focusable content get a tab stop so keyboard users can reach them.
    if (p && !p.querySelector('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]')) p.setAttribute('tabindex', '0');
    if (focus) tab.focus();
    if (prev !== tab && !silent) emit(root, 'change', { value: hook(tab, 'value') ?? tab.id, tab, reason, source: tab.id });
  }

  const all = tabs();
  const initial = all.find((t) => t.getAttribute('aria-selected') === 'true' && !disabled(t)) || all.find((t) => !disabled(t));
  if (initial) select(initial, { silent: true, reason: 'init' });

  d.listen(list, 'click', (e) => { const t = e.target.closest('[role="tab"]'); if (t && tabs().includes(t)) select(t); });
  d.listen(list, 'keydown', (e) => {
    const t = e.target.closest('[role="tab"]');
    if (!t || !tabs().includes(t)) return;
    const items = tabs(); const i = items.indexOf(t);
    const { next, prev } = inlineKeys(list);
    const nextKey = vertical() ? 'ArrowDown' : next;
    const prevKey = vertical() ? 'ArrowUp' : prev;
    let target = null;
    if (e.key === nextKey) target = items[(i + 1) % items.length];
    else if (e.key === prevKey) target = items[(i - 1 + items.length) % items.length];
    else if (e.key === 'Home') target = items[0];
    else if (e.key === 'End') target = items[items.length - 1];
    else if ((e.key === 'Enter' || e.key === ' ') && manual()) { e.preventDefault(); select(t); return; }
    else if (e.key === 'Delete' && hasHook(t, 'closable')) { e.preventDefault(); emit(root, 'dismiss', { id: t.id, tab: t, source: t.id }); return; }
    if (!target) return;
    e.preventDefault();
    roving(items, target);
    target.focus();
    if (!manual()) select(target);
  });
  return d.run;
});

// ==========================================================================
// Component: stepper (Atlas.overlays)
// ==========================================================================
// Stepper wizard enhancer: steps are buttons (aria-controls -> panel) that switch panels on click or
// keyboard. The active step li carries aria-current="step"; data-state follows order (complete /
// current / upcoming); inactive panels carry hidden. This is a stepper, not tabs: never role="tablist".

const initStepper = enhancer('.atlas-stepper[data-variant="wizard"]', (root) => {
  const d = disposer();
  const steps = () => [...root.querySelectorAll('.atlas-stepper__step')].filter((li) => li.closest('.atlas-stepper') === root);
  const buttons = () => steps().map((li) => li.querySelector('button.atlas-stepper__link')).filter(Boolean);
  if (!buttons().length) return undefined;
  if (!buttons().every((b) => b.getAttribute('aria-controls'))) return undefined;
  const panelOf = (b) => { const id = b.getAttribute('aria-controls'); return id ? document.getElementById(id) : null; };
  const labelOf = (b) => (b.querySelector('.atlas-stepper__label')?.textContent.trim() || b.textContent.trim());
  const valueOf = (b) => hook(b, 'value') ?? b.id;
  const disabled = (b) => b.disabled || b.getAttribute('aria-disabled') === 'true';

  function activate(btn, { focus = false, silent = false, reason = 'action' } = {}) {
    if (!btn || disabled(btn)) return;
    const list = buttons();
    const i = list.indexOf(btn);
    if (i < 0) return;
    const prev = list.find((b) => b.closest('.atlas-stepper__step')?.getAttribute('aria-current') === 'step');
    list.forEach((b, j) => {
      const li = b.closest('.atlas-stepper__step');
      const on = j === i;
      if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.setAttribute('data-state', j < i ? 'complete' : on ? 'current' : 'upcoming');
      const p = panelOf(b);
      if (p) {
        p.hidden = !on;
        if (on && !p.querySelector('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]')) p.setAttribute('tabindex', '0');
      }
    });
    if (focus) btn.focus();
    if (!silent && prev !== btn) {
      announce(label$2(root, 'step-changed', 'Step {n} of {total}: {label}', { n: i + 1, total: list.length, label: labelOf(btn) }));
      emit(root, 'change', { value: valueOf(btn), index: i, label: labelOf(btn), panel: panelOf(btn), step: steps()[i], source: btn.id || null, reason });
    }
  }

  const list = buttons();
  const initial = list.find((b) => b.closest('.atlas-stepper__step')?.getAttribute('aria-current') === 'step') || list.find((b) => !disabled(b)) || list[0];
  if (initial) activate(initial, { silent: true, reason: 'init' });

  d.listen(root, 'click', (e) => {
    const b = e.target.closest('button.atlas-stepper__link');
    if (b && buttons().includes(b)) activate(b);
  });
  const vertical = () => root.getAttribute('data-orientation') === 'vertical';
  d.listen(root, 'keydown', (e) => {
    const b = e.target.closest('button.atlas-stepper__link');
    if (!b || !buttons().includes(b)) return;
    const items = buttons();
    const i = items.indexOf(b);
    const { next, prev } = inlineKeys(root);
    const nextKey = vertical() ? 'ArrowDown' : next;
    const prevKey = vertical() ? 'ArrowUp' : prev;
    let target = null;
    if (e.key === nextKey) target = items[(i + 1) % items.length];
    else if (e.key === prevKey) target = items[(i - 1 + items.length) % items.length];
    else if (e.key === 'Home') target = items[0];
    else if (e.key === 'End') target = items[items.length - 1];
    if (!target) return;
    e.preventDefault();
    target.focus();
    activate(target, { reason: 'keyboard' });
  });

  root.atlasStepper = {
    goTo(i) {
      const items = buttons();
      const b = items[typeof i === 'number' ? i : items.findIndex((x) => valueOf(x) === String(i))];
      if (b) activate(b, { reason: 'api' });
      return b || null;
    },
    get step() {
      const items = buttons();
      const b = items.find((x) => x.closest('.atlas-stepper__step')?.getAttribute('aria-current') === 'step');
      const i = b ? items.indexOf(b) : -1;
      return i < 0 ? null : { index: i, value: valueOf(b), label: labelOf(b) };
    },
  };
  d.add(() => delete root.atlasStepper);
  return d.run;
});
// ==========================================================================
// Component: accordion (Atlas.overlays)
// ==========================================================================
// Accordion over native <details>. Native does toggling and exclusive groups (details[name]).
// This adds Up/Down/Home/End between summaries and atlas:toggle.

const init$M = enhancer('.atlas-accordion', (root) => {
  const d = disposer();
  const summaries = () => [...root.querySelectorAll('.atlas-accordion__item > summary')];
  d.listen(root, 'toggle', (e) => {
    const item = e.target;
    if (item.matches?.('.atlas-accordion__item')) emit(item, 'toggle', { open: item.open, source: item.id || null });
  }, true);
  d.listen(root, 'keydown', (e) => {
    const s = e.target.closest('summary');
    if (!s || e.target !== s) return;
    const all = summaries(); const i = all.indexOf(s);
    let t = null;
    if (e.key === 'ArrowDown') t = all[(i + 1) % all.length];
    else if (e.key === 'ArrowUp') t = all[(i - 1 + all.length) % all.length];
    else if (e.key === 'Home') t = all[0];
    else if (e.key === 'End') t = all[all.length - 1];
    if (t) { e.preventDefault(); t.focus(); }
  });
  return d.run;
});

// ==========================================================================
// Component: disclosure (Atlas.overlays)
// ==========================================================================
// Disclosure. <details class="atlas-disclosure"> needs no JS; the button form (aria-expanded + aria-controls) does.

const init$L = enhancer('.atlas-disclosure', (root) => {
  const d = disposer();
  if (root.tagName === 'DETAILS') {
    d.listen(root, 'toggle', () => emit(root, 'toggle', { open: root.open, source: root.id || null }));
    return d.run;
  }
  const btn = root.querySelector('.atlas-disclosure__trigger');
  if (btn) bindDisclosureButton(btn, d, (open, reason) => { if (reason !== 'init') emit(root, 'toggle', { open, source: btn.id || null }); });
  return d.run;
});

// ==========================================================================
// Component: pagination (Atlas.overlays)
// ==========================================================================
// Pagination. Link-based pagination needs no JS. For client-side paging, buttons with data-page get
// aria-current handling, atlas:page and a polite announcement (4.1.3).

const init$K = enhancer('.atlas-pagination', (root) => {
  const d = disposer();
  d.listen(root, 'click', (e) => {
    const b = e.target.closest('button[data-atlas-page], button[data-page]');
    if (!b || !root.contains(b) || b.getAttribute('aria-disabled') === 'true') return;
    const page = Number(hook(b, 'page'));
    // Only the button controls are re-marked on the next line, so only they are cleared: a link carries the
    // app's own aria-current and a mixed pagination must keep its marker.
    root.querySelectorAll('button[aria-current="page"]').forEach((c) => c.removeAttribute('aria-current'));
    root.querySelectorAll('button[data-atlas-page], button[data-page]').forEach((c) => { if (Number(hook(c, 'page')) === page && !(c.hasAttribute('data-atlas-nav') || c.hasAttribute('data-nav'))) c.setAttribute('aria-current', 'page'); });
    const total = hook(root, 'total') || '';
    if (total) announce(label$1(root, 'page', { n: page, total }));
    emit(root, 'page', { page, source: b.id || null });
  });
  return d.run;
});

// ==========================================================================
// Component: navbar (Atlas.overlays)
// ==========================================================================
// Navbar: site navigation is a disclosure pattern (APG Disclosure Navigation), never role="menu".
// Mobile toggle, per-item disclosure buttons, Esc closes and returns focus, sticky height published for scroll-padding.

const init$J = enhancer('.atlas-navbar', (root) => {
  const d = disposer();
  const toggle = root.querySelector('.atlas-navbar__toggle');
  const buttons = [...root.querySelectorAll('.atlas-navbar__nav [aria-controls][aria-expanded], .atlas-navbar__drawer [aria-controls][aria-expanded]')];
  const setters = new Map();
  let syncMenu = () => {};

  const closeSubs = (except) => buttons.forEach((b) => { if (b !== except && b.getAttribute('aria-expanded') === 'true') setters.get(b)(false, 'outside'); });
  buttons.forEach((b) => {
    setters.set(b, bindDisclosureButton(b, d, (open, reason) => {
      if (open) closeSubs(b);
      if (reason !== 'init') emit(root, 'toggle', { open, source: b.id || null });
    }));
  });

  if (toggle) {
    toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') || 'false');
    // The stylesheet reveals the nav through a sibling combinator, which only reaches a nav that follows the
    // toggle, so the enhancer drives the panel with hidden the way the disclosure enhancer does; the CSS rule
    // stays as the no-JS fallback. Above 48rem, where the toggle is not shown, the nav is always visible.
    const panel = () => document.getElementById(toggle.getAttribute('aria-controls') || '') || root.querySelector('.atlas-navbar__nav');
    const narrow = typeof matchMedia === 'function' ? matchMedia('(max-width: 48rem)') : null;
    syncMenu = () => {
      if (!narrow) return; // no matchMedia: leave the reveal to the stylesheet
      const target = panel();
      const nav = root.querySelector('.atlas-navbar__nav');
      if (target) target.hidden = narrow.matches && toggle.getAttribute('aria-expanded') !== 'true';
      if (nav && target !== nav) nav.hidden = narrow.matches;
    };
    d.listen(toggle, 'click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      syncMenu();
      emit(root, 'toggle', { open, source: 'menu' });
    });
    if (narrow) { narrow.addEventListener('change', syncMenu); d.add(() => narrow.removeEventListener('change', syncMenu)); }
    syncMenu();
  }

  d.listen(root, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = buttons.find((b) => b.getAttribute('aria-expanded') === 'true' && (b.parentElement.contains(e.target)));
    if (open) { e.preventDefault(); setters.get(open)(false, 'escape'); open.focus(); return; }
    if (toggle && toggle.getAttribute('aria-expanded') === 'true' && root.contains(e.target)) {
      e.preventDefault(); toggle.setAttribute('aria-expanded', 'false'); syncMenu(); toggle.focus(); emit(root, 'toggle', { open: false, source: 'menu' });
    }
  });
  d.listen(document, 'click', (e) => {
    if (!root.contains(e.target)) { closeSubs(); return; }
    buttons.forEach((b) => {
      if (b.getAttribute('aria-expanded') === 'true' && !b.parentElement.contains(e.target)) setters.get(b)(false, 'outside');
    });
  });
  d.listen(root, 'focusout', (e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) closeSubs();
    else if (e.relatedTarget) buttons.forEach((b) => { if (b.getAttribute('aria-expanded') === 'true' && !b.parentElement.contains(e.relatedTarget)) setters.get(b)(false, 'blur'); });
  });

  // 2.4.11: a sticky navbar must not hide the focused element. Publish its height for scroll-padding.
  if (root.hasAttribute('data-sticky') && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--atlas-layout-sticky-offset', `${root.offsetHeight}px`));
    ro.observe(root);
    d.add(() => { ro.disconnect(); document.documentElement.style.removeProperty('--atlas-layout-sticky-offset'); });
  }
  return d.run;
});

// ==========================================================================
// Navbar megamenu enhancement (Atlas.overlays)
// ==========================================================================
// Hover-intent for megamenu disclosures on fine pointers only. Click, keyboard, Escape, focus leave
// and outside click are handled by the navbar enhancer; this opens on pointerenter and closes after
// the pointer leaves, unless focus is still inside the item.

const initNavbarMegamenu = enhancer('.atlas-navbar', (root) => {
  const d = disposer();
  const fine = typeof matchMedia === 'function' ? matchMedia('(hover: hover) and (pointer: fine)') : null;
  if (!fine) return undefined;
  const timers = new Set();
  root.querySelectorAll('.atlas-navbar__megamenu').forEach((panel) => {
    if (!panel.id) return;
    const trigger = root.querySelector('[aria-controls="' + cssEscape(panel.id) + '"]');
    if (!trigger) return;
    const item = trigger.parentElement || trigger;
    let timer = 0;
    const clear = () => { if (timer) { clearTimeout(timer); timers.delete(timer); timer = 0; } };
    const open = () => {
      clear();
      if (!fine.matches) return;
      if (trigger.getAttribute('aria-expanded') !== 'true') trigger.click();
    };
    const close = () => {
      clear();
      if (!fine.matches) return;
      timer = setTimeout(() => {
        timers.delete(timer);
        timer = 0;
        if (trigger.getAttribute('aria-expanded') === 'true' && !item.contains(document.activeElement)) trigger.click();
      }, 150);
      timers.add(timer);
    };
    d.listen(item, 'pointerenter', open);
    d.listen(item, 'pointerleave', close);
    d.listen(item, 'focusin', clear);
  });
  d.add(() => { timers.forEach((id) => clearTimeout(id)); timers.clear(); });
  return d.run;
});
// ==========================================================================
// Component: sidenav (Atlas.overlays)
// ==========================================================================
// Sidenav: native links, disclosure buttons for groups, optional collapse to a rail.

const init$I = enhancer('.atlas-sidenav', (root) => {
  const d = disposer();
  root.querySelectorAll('.atlas-sidenav__group-toggle[aria-controls]').forEach((btn) => {
    const target = document.getElementById(btn.getAttribute('aria-controls'));
    // Groups holding the current page start open so users see where they are.
    if (target?.querySelector('[aria-current="page"]')) btn.setAttribute('aria-expanded', 'true');
    bindDisclosureButton(btn, d, (open, reason) => { if (reason !== 'init') emit(root, 'toggle', { open, source: btn.getAttribute('aria-controls') }); });
  });
  const collapse = root.querySelector('.atlas-sidenav__collapse');
  if (collapse) {
    const apply = (expanded) => {
      collapse.setAttribute('aria-expanded', String(expanded));
      root.setAttribute('data-state', expanded ? 'expanded' : 'collapsed');
    };
    apply(root.getAttribute('data-state') !== 'collapsed');
    d.listen(collapse, 'click', () => {
      const expanded = collapse.getAttribute('aria-expanded') !== 'true';
      apply(expanded);
      emit(root, 'toggle', { open: expanded, source: 'sidenav' }); // the app decides whether to persist it
    });
  }
  return d.run;
});

// ==========================================================================
// Component: toolbar (Atlas.overlays)
// ==========================================================================
// Toolbar (APG): one tab stop, arrow keys move between controls. Left/Right flip in RTL; vertical uses Up/Down.

const TEXTUAL = 'input:not([type="button"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="reset"]), textarea, select';

const init$H = enhancer('.atlas-toolbar[role="toolbar"]', (root) => {
  const d = disposer();
  const items = () => [...root.querySelectorAll(`${FOCUSABLE}, [tabindex="-1"]`)].filter((el) => el.closest('.atlas-toolbar') === root && !hasHook(el, 'roving-off') && !el.disabled && isVisible(el));
  const vertical = () => root.getAttribute('aria-orientation') === 'vertical';
  let active = items().find((i) => i.getAttribute('tabindex') === '0') || items()[0];
  roving(items(), active);

  d.listen(root, 'focusin', (e) => { const t = items().find((i) => i === e.target || i.contains(e.target)); if (t) { active = t; roving(items(), t); } });
  d.listen(root, 'keydown', (e) => {
    const list = items(); const i = list.indexOf(e.target);
    if (i < 0) return;
    if (e.target.matches(TEXTUAL)) return; // arrow keys belong to text editing
    const { next, prev } = inlineKeys(root);
    const nextKey = vertical() ? 'ArrowDown' : next; const prevKey = vertical() ? 'ArrowUp' : prev;
    let t = null;
    if (e.key === nextKey) t = list[(i + 1) % list.length];
    else if (e.key === prevKey) t = list[(i - 1 + list.length) % list.length];
    else if (e.key === 'Home') t = list[0];
    else if (e.key === 'End') t = list[list.length - 1];
    if (!t) return;
    e.preventDefault(); roving(list, t); t.focus();
  });
  return d.run;
});

// ==========================================================================
// Component: tree-view (Atlas.overlays)
// ==========================================================================
// Tree view (APG). Nested DOM: li[role=treeitem] > .atlas-tree__row + ul[role=group].
// Right/Left expand/collapse follow the visual direction (flipped in RTL).

const init$G = enhancer('.atlas-tree[role="tree"]', (root) => {
  const d = disposer();
  const all = () => [...root.querySelectorAll('[role="treeitem"]')];
  const isParent = (it) => it.hasAttribute('aria-expanded');
  const visible = () => all().filter((it) => {
    let p = it.parentElement?.closest('[role="treeitem"]');
    while (p) { if (p.getAttribute('aria-expanded') !== 'true') return false; p = p.parentElement?.closest('[role="treeitem"]'); }
    return true;
  });
  const labelOf = (it) => (it.querySelector(':scope > .atlas-tree__row') || it).textContent;
  const parentOf = (it) => it.parentElement?.closest('[role="treeitem"]') || null;
  const find = typeahead(labelOf);

  // Indentation level for the row padding (custom property only).
  const levelOf = (it) => { let n = 0; let p = parentOf(it); while (p) { n++; p = parentOf(p); } return n; };
  all().forEach((it) => { it.style.setProperty('--_level', String(levelOf(it))); });

  const selectedOrFirst = () => all().find((i) => i.getAttribute('aria-selected') === 'true') || all()[0];
  const start = all().find((i) => i.getAttribute('tabindex') === '0') || selectedOrFirst();
  roving(all(), start);

  const focusItem = (it) => { if (!it) return; roving(all(), it); it.focus(); };
  const setOpen = (it, open) => {
    if (!isParent(it) || (it.getAttribute('aria-expanded') === 'true') === open) return;
    it.setAttribute('aria-expanded', String(open));
    emit(it, 'toggle', { open, source: it.id || null });
  };
  const select = (it, activated = false) => {
    all().forEach((i) => { if (i.hasAttribute('aria-selected')) i.setAttribute('aria-selected', String(i === it)); });
    it.setAttribute('aria-selected', 'true');
    emit(root, 'select', { value: hook(it, 'value') ?? labelOf(it).trim(), item: it, source: root.id || null, activated });
  };

  d.listen(root, 'click', (e) => {
    const it = e.target.closest('[role="treeitem"]');
    if (!it || !root.contains(it)) return;
    const row = e.target.closest('.atlas-tree__row');
    if (!row || row.parentElement !== it) return;
    focusItem(it);
    if (e.target.closest('.atlas-tree__toggle')) { setOpen(it, it.getAttribute('aria-expanded') !== 'true'); return; }
    select(it);
    if (isParent(it) && hasHook(it, 'toggle-on-select')) setOpen(it, it.getAttribute('aria-expanded') !== 'true');
  });

  d.listen(root, 'keydown', (e) => {
    const it = e.target.closest('[role="treeitem"]');
    if (!it || e.target !== it) return;
    const list = visible(); const i = list.indexOf(it);
    const { next, prev } = inlineKeys(root);
    const go = (t) => { e.preventDefault(); focusItem(t); };
    if (e.key === 'ArrowDown') return go(list[Math.min(i + 1, list.length - 1)]);
    if (e.key === 'ArrowUp') return go(list[Math.max(i - 1, 0)]);
    if (e.key === 'Home') return go(list[0]);
    if (e.key === 'End') return go(list[list.length - 1]);
    if (e.key === next) {
      if (!isParent(it)) return;
      e.preventDefault();
      if (it.getAttribute('aria-expanded') !== 'true') setOpen(it, true);
      else go(it.querySelector(':scope > [role="group"] > [role="treeitem"]'));
      return;
    }
    if (e.key === prev) {
      e.preventDefault();
      if (isParent(it) && it.getAttribute('aria-expanded') === 'true') setOpen(it, false);
      else go(parentOf(it));
      return;
    }
    if (e.key === '*') { e.preventDefault(); const sibs = [...(it.parentElement?.children || [])].filter((s) => s.matches?.('[role="treeitem"]')); sibs.forEach((s) => setOpen(s, true)); return; }
    if (e.key === 'Enter') {
      e.preventDefault(); select(it, true);
      it.querySelector(':scope > .atlas-tree__row a[href]')?.click();
      return;
    }
    if (e.key === ' ') { e.preventDefault(); select(it); return; }
    const hit = find(e, list, it);
    if (hit) go(hit);
  });
  // Items that appear later (lazy children) still need indentation and a roving state.
  const mo = new MutationObserver(() => { all().forEach((it) => { if (!it.style.getPropertyValue('--_level')) it.style.setProperty('--_level', String(levelOf(it))); if (!it.hasAttribute('tabindex')) it.setAttribute('tabindex', '-1'); }); });
  mo.observe(root, { childList: true, subtree: true });
  d.add(() => mo.disconnect());
  return d.run;
});

// ==========================================================================
// Namespace: Atlas.overlays (registers its components)
// ==========================================================================
// Overlay, feedback and navigation enhancers. Import what you use, or call init() for all of them.

const all = [init$X, init$W, init$U, init$V, init$S, init$R, init$T, init$Q, init$P, init$O,
  init$N, initStepper, init$M, init$L, init$K, init$J, initNavbarMegamenu, init$I, init$H, init$G];

/** Enhance everything under root. Returns one teardown function. Safe to call repeatedly. */
function init$F(root = document) {
  const stops = all.map((fn) => fn(root));
  return () => stops.forEach((s) => s());
}

var _index$2 = /*#__PURE__*/Object.freeze({
__proto__: null,
closeDialog: closeDialog$1,
init: init$F,
initAccordion: init$M,
initAlert: init$P,
initAlertDialog: init$W,
initBanner: init$O,
initDialog: init$X,
initDisclosure: init$L,
initDrawer: init$U,
initMenu: init$R,
initNavbar: init$J,
initPagination: init$K,
initPopover: init$V,
initSidenav: init$I,
initTabs: init$N,
initStepper: initStepper,
initToast: init$Q,
initToggletip: init$S,
initToolbar: init$H,
initTooltip: init$T,
initTreeView: init$G,
openDialog: openDialog$1,
requestClose: requestClose,
toast: toast$1
});

// ==========================================================================
// Shared: helpers for Atlas.data
// ==========================================================================
// Shared helpers for the data group. Not part of the public API.
const isRtl = (el) => getComputedStyle(el).direction === 'rtl';

// Value used for sorting a cell: data-atlas-sort-value wins, then text. Numbers and ISO dates compare naturally.
function cellValue(cell) {
  if (!cell) return '';
  const raw = cell.getAttribute('data-atlas-sort-value') ?? cell.textContent.trim();
  return raw;
}

function makeComparer(lang) {
  const collator = new Intl.Collator(lang || undefined, { numeric: true, sensitivity: 'base' });
  return (a, b) => {
    const na = Number(a), nb = Number(b);
    if (a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    return collator.compare(a, b);
  };
}

// Message lookup: labels come from data-atlas-label-<key> on the root (or an ancestor), English default here.
// Core has no shared message helper yet; swap this for Atlas.messages when it lands.
function label(el, key, fallback) {
  const attr = `data-atlas-label-${key}`;
  const host = el.closest(`[${attr}]`);
  return host ? host.getAttribute(attr) : fallback;
}

// ==========================================================================
// Component: table (Atlas.data)
// ==========================================================================
// Atlas table: progressive sorting for <table class="atlas-table"> with <button class="atlas-table__sort"> in <th>.
// Works without JS (server-side sort links/buttons). data-atlas-sort="manual" on the table only emits the event and flips aria-sort.

const ready$6 = new WeakSet();

function init$E(root = document) {
  const cleanups = [];
  root.querySelectorAll('.atlas-table').forEach((table) => {
    if (ready$6.has(table) || !table.querySelector('.atlas-table__sort')) return;
    ready$6.add(table);
    table.setAttribute('data-atlas-ready', '');
    const onClick = (event) => {
      const button = event.target.closest('.atlas-table__sort');
      if (!button || !table.contains(button)) return;
      const th = button.closest('th');
      const current = th.getAttribute('aria-sort');
      const direction = current === 'ascending' ? 'descending' : 'ascending';
      table.querySelectorAll('thead th[aria-sort]').forEach((other) => { if (other !== th) other.removeAttribute('aria-sort'); });
      th.setAttribute('aria-sort', direction);
      const index = [...th.parentElement.children].indexOf(th);
      const key = th.getAttribute('data-atlas-key') || String(index);
      if (table.getAttribute('data-atlas-sort') !== 'manual') sortRows(table, index, direction);
      emit(table, 'sort', { key, direction, source: 'table' });
      const name = button.textContent.trim();
      announce(`${label(table, 'sorted', 'Sorted by')} ${name}, ${direction}`);
    };
    table.addEventListener('click', onClick);
    cleanups.push(() => { table.removeEventListener('click', onClick); ready$6.delete(table); table.removeAttribute('data-atlas-ready'); });
  });
  return () => cleanups.forEach((fn) => fn());
}

function sortRows(table, index, direction) {
  const body = table.tBodies[0];
  if (!body) return;
  const compare = makeComparer(table.closest('[lang]')?.lang);
  const sign = direction === 'ascending' ? 1 : -1;
  const rows = [...body.rows];
  rows.sort((a, b) => sign * compare(cellValue(a.cells[index]), cellValue(b.cells[index])));
  body.append(...rows);
}

// ==========================================================================
// Component: tag (Atlas.data)
// ==========================================================================
// Atlas tag: removable tags. Click on .atlas-tag__remove removes the tag, announces, and moves focus to a sensible neighbour.

const ready$5 = new WeakSet();

function init$D(root = document) {
  const cleanups = [];
  const targets = new Set();
  root.querySelectorAll('.atlas-tag-group').forEach((group) => targets.add(group));
  if (root.nodeType === 1 && root.matches?.('.atlas-tag-group')) targets.add(root);
  targets.forEach((group) => {
    if (ready$5.has(group)) return;
    ready$5.add(group);
    group.setAttribute('data-atlas-ready', '');
    const onClick = (event) => {
      const button = event.target.closest('.atlas-tag__remove');
      if (!button || !group.contains(button)) return;
      const tag = button.closest('.atlas-tag');
      const item = tag.closest('li') || tag;
      const text = tag.querySelector('.atlas-tag__label')?.textContent.trim() ?? '';
      const siblings = [...group.querySelectorAll('.atlas-tag__remove')];
      const next = siblings[siblings.indexOf(button) + 1] || siblings[siblings.indexOf(button) - 1];
      const detail = { value: tag.getAttribute('data-atlas-value') ?? text, item: tag, source: 'tag' };
      if (emit(tag, 'beforedismiss', detail, { cancelable: true }).defaultPrevented) return;
      emit(tag, 'dismiss', detail); // same element as beforedismiss; bubbles to the group, fires before the node leaves the DOM
      item.remove();
      announce(`${text} ${label(group, 'removed', 'removed')}`);
      // Focus must land somewhere: next remove button, else the group itself (made programmatically focusable).
      if (next) next.focus();
      else { if (!group.hasAttribute('tabindex')) group.setAttribute('tabindex', '-1'); group.focus(); }
    };
    group.addEventListener('click', onClick);
    cleanups.push(() => { group.removeEventListener('click', onClick); ready$5.delete(group); group.removeAttribute('data-atlas-ready'); });
  });
  return () => cleanups.forEach((fn) => fn());
}

// ==========================================================================
// Component: carousel (Atlas.data)
// ==========================================================================
// Atlas carousel: Prev/Next buttons over a scroll-snap viewport. No autoplay. Off-screen slides are made inert so focus cannot land in hidden slides.

const ready$4 = new WeakSet();

function init$C(root = document) {
  const cleanups = [];
  const targets = new Set(root.querySelectorAll('.atlas-carousel'));
  if (root.nodeType === 1 && root.matches?.('.atlas-carousel')) targets.add(root);
  targets.forEach((carousel) => {
    if (ready$4.has(carousel)) return;
    const viewport = carousel.querySelector('.atlas-carousel__viewport');
    const slides = [...carousel.querySelectorAll('.atlas-carousel__slide')];
    const prev = carousel.querySelector('[data-atlas-carousel="prev"]');
    const next = carousel.querySelector('[data-atlas-carousel="next"]');
    if (!viewport || !slides.length) return;
    ready$4.add(carousel);
    carousel.setAttribute('data-atlas-ready', '');
    const status = carousel.querySelector('.atlas-carousel__status');
    let current = 0;

    // Only a slide with no visible pixels leaves the tab order. An earlier rule made any slide under 60%
    // visible inert, which with two or three slides per view took a partly shown slide out of reach entirely.
    const ratios = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.intersectionRatio > 0) ratios.set(e.target, e.intersectionRatio); else ratios.delete(e.target); });
      slides.forEach((s) => { if (ratios.has(s)) s.removeAttribute('inert'); else s.setAttribute('inert', ''); });
      // The current slide is the one showing most of itself, so a partially visible neighbour never steals it.
      let best = -1; let bestRatio = 0;
      slides.forEach((s, i) => { const r = ratios.get(s) || 0; if (r > bestRatio) { bestRatio = r; best = i; } });
      if (best !== -1 && best !== current) { current = best; emit(carousel, 'change', { value: current, index: current, source: 'carousel' }); }
      sync();
    }, { root: viewport, threshold: [0, 0.01, 0.25, 0.5, 0.75, 1] });
    slides.forEach((s) => io.observe(s));

    function sync() {
      const last = slides.reduce((acc, s, i) => (ratios.has(s) ? i : acc), 0);
      if (prev) prev.setAttribute('aria-disabled', String(current <= 0));
      if (next) next.setAttribute('aria-disabled', String(last >= slides.length - 1));
      if (status) status.textContent = `${current + 1} / ${slides.length}`;
    }
    const step = (dir) => {
      const index = Math.min(slides.length - 1, Math.max(0, current + dir));
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // scrollIntoView honours direction (RTL) and gaps; block: nearest avoids vertical page jumps.
      slides[index].scrollIntoView({ inline: 'start', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      announce(`${label(carousel, 'slide', 'Slide')} ${Math.min(slides.length, Math.max(1, current + dir + 1))} / ${slides.length}`);
    };
    const onClick = (e) => {
      const b = e.target.closest('[data-atlas-carousel]');
      if (!b || !carousel.contains(b) || b.getAttribute('aria-disabled') === 'true') return;
      step(b.getAttribute('data-atlas-carousel') === 'next' ? 1 : -1);
    };
    carousel.addEventListener('click', onClick);
    sync();
    cleanups.push(() => { io.disconnect(); carousel.removeEventListener('click', onClick); ready$4.delete(carousel); carousel.removeAttribute('data-atlas-ready'); slides.forEach((s) => s.removeAttribute('inert')); });
  });
  return () => cleanups.forEach((fn) => fn());
}

// ==========================================================================
// Component: code-block (Atlas.data)
// ==========================================================================
// Atlas code-block: copy button. Button name stays static ("Copy code"); the result is announced and shown in the status slot.

const ready$3 = new WeakSet();

function init$B(root = document) {
  const cleanups = [];
  const targets = new Set(root.querySelectorAll('.atlas-code-block'));
  if (root.nodeType === 1 && root.matches?.('.atlas-code-block')) targets.add(root);
  targets.forEach((block) => {
    if (ready$3.has(block)) return;
    ready$3.add(block);
    block.setAttribute('data-atlas-ready', '');
    const onClick = async (event) => {
      const button = event.target.closest('.atlas-code-block__copy');
      if (!button || !block.contains(button)) return;
      const code = block.querySelector('.atlas-code-block__pre code, .atlas-code-block__pre');
      const text = code ? code.textContent : '';
      const status = block.querySelector('.atlas-code-block__status');
      let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { ok = fallbackCopy(text); }
      const message = ok ? label(block, 'copied', 'Copied') : label(block, 'copy-failed', 'Copy failed');
      if (status) { status.textContent = message; clearTimeout(block._atlasCopyTimer); block._atlasCopyTimer = setTimeout(() => { status.textContent = ''; }, 2000); }
      announce(message);
      if (ok) emit(block, 'copy', { length: text.length, source: 'code-block' }); // the copied text itself is not exposed
    };
    block.addEventListener('click', onClick);
    cleanups.push(() => { block.removeEventListener('click', onClick); ready$3.delete(block); block.removeAttribute('data-atlas-ready'); });
  });
  return () => cleanups.forEach((fn) => fn());
}

function fallbackCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.className = 'atlas-sr-only';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}

// ==========================================================================
// Component: data-grid (Atlas.data)
// ==========================================================================
// Atlas data-grid: light-DOM Custom Element <atlas-data-grid> wrapping a server-rendered <table>.
// Without JS (or before define) it is a normal scrollable table. With JS the table becomes an APG Data Grid:
//   - one tab stop (roving tabindex on cells), arrows / Home / End / Ctrl+Home / Ctrl+End / PageUp / PageDown
//   - Enter / F2 edit a [data-atlas-editable] cell, Esc cancels; Enter on cells with links/buttons moves focus into them, Esc returns
//   - Space toggles row selection (selectable="single|multiple"), Ctrl+A selects all
//   - Enter / Space on a [data-atlas-sortable] header sorts (aria-sort); sort="manual" only emits the event
//   - column resize: pointer drag, plus the WCAG 2.5.7 alternatives Ctrl+Shift+Arrow (keyboard) and click on the handle (single pointer)
//   - RTL aware: Left/Right follow visual direction; "widen" always means towards the inline end
// No side effects on import: call define() (or Atlas.init in atlas.js) to register the element.

const INTERACTIVE = 'a[href], button, input:not(.atlas-data-grid__editor), select, textarea, [tabindex]:not(td):not(th)';
const REM = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const MIN_COL = 5;   // rem, mirrors --atlas-data-grid-min-col default
const MAX_COL = 40;  // rem

class AtlasDataGrid extends HTMLElement {
  static get observedAttributes() { return ['selectable', 'page-size']; }

  get selectable() { return this.getAttribute('selectable') || 'none'; }
  set selectable(v) { this.setAttribute('selectable', v); }
  get pageSize() { return Number(this.getAttribute('page-size')) || 10; }
  set pageSize(v) { this.setAttribute('page-size', String(v)); }
  get table() { return this.querySelector('table'); }
  get selectedRows() { return [...this.querySelectorAll('tbody tr[aria-selected="true"]')]; }

  connectedCallback() {
    if (this._abort || !this.table) return;
    this._abort = new AbortController();
    this.setAttribute('data-atlas-ready', '');
    this._pos = { r: 0, c: 0 };
    this._setup();
    const { signal } = this._abort;
    this.addEventListener('keydown', (e) => this._onKeydown(e), { signal });
    this.addEventListener('focusin', (e) => this._onFocusin(e), { signal });
    this.addEventListener('click', (e) => this._onClick(e), { signal });
    this.addEventListener('change', (e) => this._onChange(e), { signal });
    this.addEventListener('pointerdown', (e) => this._onPointerdown(e), { signal });
    this.addEventListener('dblclick', (e) => this._onDblclick(e), { signal });
    // Consumers that window or replace rows just mutate tbody; we re-sync roving tabindex and indices.
    this._observer = new MutationObserver(() => { cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => this.refresh()); });
    this._observer.observe(this.table, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    this._abort?.abort();
    this._abort = null;
    this._observer?.disconnect();
    this.removeAttribute('data-atlas-ready');
  }

  attributeChangedCallback() { if (this._abort) this.refresh(); }

  // ---- model -------------------------------------------------------------
  get _rows() { return [...this.table.rows]; }
  get _bodyRows() { return [...(this.table.tBodies[0]?.rows ?? [])]; }
  _cell(r, c) {
    const row = this._rows[r];
    if (!row) return null;
    return row.cells[Math.max(0, Math.min(c, row.cells.length - 1))] ?? null;
  }
  _locate(cell) {
    const row = cell.parentElement;
    return { r: this._rows.indexOf(row), c: [...row.cells].indexOf(cell) };
  }

  _setup() {
    const table = this.table;
    table.setAttribute('role', 'grid');
    if (!table.hasAttribute('aria-label') && !table.hasAttribute('aria-labelledby')) {
      const cap = table.caption;
      if (cap) { if (!cap.id) cap.id = uid('atlas-data-grid-caption'); table.setAttribute('aria-labelledby', cap.id); }
    }
    this._ensureCols();
    this._buildResizers();
    this.refresh();
  }

  refresh() {
    const table = this.table;
    if (!table) return;
    const multi = this.selectable === 'multiple';
    if (this.selectable !== 'none') {
      if (multi) table.setAttribute('aria-multiselectable', 'true'); else table.removeAttribute('aria-multiselectable');
      this._bodyRows.forEach((row) => { if (!row.hasAttribute('aria-selected')) row.setAttribute('aria-selected', 'false'); });
    } else {
      table.removeAttribute('aria-multiselectable');
    }
    // Windowed data: when aria-rowcount is larger than the DOM, keep author indices; fill any that are missing.
    if (table.hasAttribute('aria-rowcount')) {
      this._rows.forEach((row, i) => {
        if (!row.hasAttribute('aria-rowindex')) row.setAttribute('aria-rowindex', String(i + 1));
      });
    }
    // aria-readonly: on the grid when nothing is editable, otherwise on each non-editable data cell.
    const anyEditable = !!table.querySelector('td[data-atlas-editable]');
    if (anyEditable) table.removeAttribute('aria-readonly'); else table.setAttribute('aria-readonly', 'true');
    this._rows.forEach((row) => [...row.cells].forEach((cell, i) => {
      if (cell.tagName === 'TD' && !cell.hasAttribute('role')) cell.setAttribute('role', 'gridcell');
      if (cell.tagName === 'TD' && anyEditable && !cell.hasAttribute('data-atlas-editable')) cell.setAttribute('aria-readonly', 'true');
      if (table.hasAttribute('aria-colcount') && !cell.hasAttribute('aria-colindex')) cell.setAttribute('aria-colindex', String(i + 1));
      if (!cell.hasAttribute('tabindex')) cell.setAttribute('tabindex', '-1');
      cell.querySelectorAll(INTERACTIVE).forEach((el) => el.setAttribute('tabindex', '-1'));
    }));
    this._ensureCols(); // columns can arrive after init; keep one <col> per column before any resize reads them
    this._buildResizers();
    // Keep roving position inside bounds (rows may have been removed), then give it the single tab stop.
    const rows = this._rows;
    this._pos.r = Math.min(this._pos.r, Math.max(0, rows.length - 1));
    this._applyRoving();
    this._syncSelectionUi();
  }

  _applyRoving() {
    const active = this._cell(this._pos.r, this._pos.c);
    this.table.querySelectorAll('[role="gridcell"][tabindex="0"], th[tabindex="0"]').forEach((c) => { if (c !== active) c.setAttribute('tabindex', '-1'); });
    active?.setAttribute('tabindex', '0');
  }

  focusCell(r, c, { focus = true } = {}) {
    const rows = this._rows;
    const row = Math.max(0, Math.min(r, rows.length - 1));
    const cell = this._cell(row, c);
    if (!cell) return;
    this._pos = { r: row, c: [...cell.parentElement.cells].indexOf(cell) };
    this._applyRoving();
    if (focus) cell.focus();
  }

  // ---- events ------------------------------------------------------------
  _onFocusin(e) {
    const cell = e.target.closest?.('th, td');
    if (!cell || !this.table.contains(cell)) return;
    this._pos = this._locate(cell);
    this._applyRoving();
  }

  _onKeydown(e) {
    const target = e.target;
    const cell = target.closest?.('th, td');
    if (!cell || !this.table.contains(cell)) return;
    // Inside an editor
    if (target.classList.contains('atlas-data-grid__editor')) {
      if (e.key === 'Enter') { e.preventDefault(); this._endEdit(cell, true); }
      else if (e.key === 'Escape') { e.preventDefault(); this._endEdit(cell, false); }
      else if (e.key === 'Tab') this._endEdit(cell, true); // focus returns to the cell, then Tab continues from there
      return;
    }
    // Inside a widget (link/button/input) within a cell: Esc returns to the cell, everything else is native.
    if (target !== cell) {
      if (e.key === 'Escape') { e.preventDefault(); cell.focus(); }
      return;
    }
    const rtl = isRtl(this);
    const { r, c } = this._locate(cell);
    const last = this._rows.length - 1;
    const lastCol = cell.parentElement.cells.length - 1;
    const ctrl = e.ctrlKey || e.metaKey;
    let handled = true;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowLeft': {
        const visual = e.key === 'ArrowRight' ? 1 : -1; // direction on screen
        if (ctrl && e.shiftKey) { this._resizeStep(cell, rtl ? -visual : visual); break; } // widen = towards inline end
        this.focusCell(r, c + (rtl ? -visual : visual)); // logical column step flips in RTL
        break;
      }
      case 'ArrowDown': this.focusCell(r + 1, c); break;
      case 'ArrowUp': this.focusCell(r - 1, c); break;
      case 'Home': ctrl ? this.focusCell(0, 0) : this.focusCell(r, 0); break;
      case 'End': ctrl ? this.focusCell(last, lastCol) : this.focusCell(r, lastCol); break;
      case 'PageDown': this.focusCell(r + this.pageSize, c); break;
      case 'PageUp': this.focusCell(r - this.pageSize, c); break;
      case 'Enter': case 'F2': {
        if (cell.tagName === 'TH' && cell.hasAttribute('data-atlas-sortable') && e.key === 'Enter') this._sortBy(cell);
        else if (cell.matches('td[data-atlas-editable]')) this._startEdit(cell);
        else { const widget = cell.querySelector(INTERACTIVE); if (widget) widget.focus(); else handled = false; }
        break;
      }
      case ' ': {
        if (cell.tagName === 'TH' && cell.hasAttribute('data-atlas-sortable')) this._sortBy(cell);
        else if (cell.tagName === 'TH' && cell.querySelector('.atlas-data-grid__select-cell input, input[type="checkbox"]') && this.selectable === 'multiple') this._toggleAll();
        else if (this.selectable !== 'none' && cell.parentElement.parentElement === this.table.tBodies[0]) this._toggleRow(cell.parentElement);
        else handled = false;
        break;
      }
      case '+': case '=': case '-': case '_': case '0': {
        // Second keyboard route for column width (Ctrl+Arrow is Spaces/Mission Control on macOS): + widens, - narrows, 0 resets.
        if (cell.tagName !== 'TH' || !cell.hasAttribute('data-atlas-resizable') || ctrl || e.altKey) { handled = false; break; }
        if (e.key === '0') this._resetWidth(cell); else this._resizeStep(cell, e.key === '-' || e.key === '_' ? -1 : 1);
        break;
      }
      case 'a': case 'A':
        if (ctrl && this.selectable === 'multiple') this._setAll(true); else handled = false;
        break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }

  _onClick(e) {
    const btn = e.target.closest('.atlas-data-grid__resize-btn');
    if (btn && this.table.contains(btn)) {
      const th = btn.closest('th');
      this._resizeStep(th, btn.getAttribute('data-atlas-resize') === 'wider' ? 1 : -1);
      e.stopPropagation();
      return;
    }
    if (e.target.closest('.atlas-data-grid__resizer')) return;
    const th = e.target.closest('th[data-atlas-sortable]');
    if (th && this.table.contains(th)) this._sortBy(th);
  }

  _onChange(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox' || this.selectable === 'none') return;
    const cell = input.closest('th, td');
    if (!cell || !this.table.contains(cell)) return;
    if (cell.tagName === 'TH') this._setAll(input.checked);
    else this._setRow(cell.parentElement, input.checked);
  }

  // ---- sorting -----------------------------------------------------------
  _sortBy(th, direction) {
    const dir = direction || (th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending');
    this.table.querySelectorAll('thead th[aria-sort]').forEach((o) => { if (o !== th) o.removeAttribute('aria-sort'); });
    th.setAttribute('aria-sort', dir);
    const index = [...th.parentElement.cells].indexOf(th);
    const key = th.getAttribute('data-atlas-key') || String(index);
    if (this.getAttribute('sort') !== 'manual') {
      const body = this.table.tBodies[0];
      const compare = makeComparer(this.closest('[lang]')?.lang);
      const sign = dir === 'ascending' ? 1 : -1;
      const rows = [...body.rows].sort((a, b) => sign * compare(cellValue(a.cells[index]), cellValue(b.cells[index])));
      body.append(...rows);
    }
    emit(this, 'sort', { key, direction: dir, source: 'data-grid' });
    announce(`${label(this, 'sorted', 'Sorted by')} ${this._thText(th)}, ${dir}`);
  }

  sort(key, direction = 'ascending') {
    const th = [...this.table.querySelectorAll('thead th[data-atlas-sortable]')].find((h, i) => (h.getAttribute('data-atlas-key') || String(i)) === String(key));
    if (th) this._sortBy(th, direction);
  }

  // ---- selection ---------------------------------------------------------
  _rowId(row) { return row.getAttribute('data-atlas-id') ?? String(this._bodyRows.indexOf(row)); }

  _setRow(row, on, { silent = false } = {}) {
    if (this.selectable === 'single' && on) this._bodyRows.forEach((o) => { if (o !== row) o.setAttribute('aria-selected', 'false'); });
    row.setAttribute('aria-selected', String(on));
    this._syncSelectionUi();
    if (!silent) this._announceSelection(row);
  }
  _toggleRow(row) { this._setRow(row, row.getAttribute('aria-selected') !== 'true'); }
  _toggleAll() { this._setAll(this.selectedRows.length !== this._bodyRows.length); }
  _setAll(on) {
    this._bodyRows.forEach((row) => row.setAttribute('aria-selected', String(on)));
    this._syncSelectionUi();
    this._announceSelection(null);
  }
  _announceSelection(item) {
    const value = this.selectedRows.map((r) => this._rowId(r));
    emit(this, 'select', { value, item, source: 'data-grid' });
    announce(`${value.length} ${label(this, 'selected', 'selected')}`);
  }
  _syncSelectionUi() {
    const rows = this._bodyRows;
    rows.forEach((row) => {
      const cb = row.querySelector('input[type="checkbox"]');
      if (cb) cb.checked = row.getAttribute('aria-selected') === 'true';
    });
    const head = this.table.tHead?.querySelector('input[type="checkbox"]');
    if (head) {
      const n = this.selectedRows.length;
      head.checked = rows.length > 0 && n === rows.length;
      head.indeterminate = n > 0 && n < rows.length;
    }
  }

  // ---- editing -----------------------------------------------------------
  _startEdit(cell) {
    if (cell.hasAttribute('data-atlas-editing')) return;
    const previous = cell.getAttribute('data-atlas-value') ?? cell.textContent.trim();
    cell._atlasNodes = [...cell.childNodes];
    const input = document.createElement('input');
    input.className = 'atlas-data-grid__editor';
    input.type = cell.getAttribute('data-atlas-type') === 'number' ? 'number' : 'text';
    input.value = previous;
    const th = this.table.tHead?.rows[0]?.cells[this._locate(cell).c];
    input.setAttribute('aria-label', th ? this._thText(th) : label(this, 'cell', 'Cell'));
    cell.setAttribute('data-atlas-editing', '');
    cell.textContent = '';
    cell.append(input);
    cell._atlasPrevious = previous;
    input.focus();
    input.select();
    input.addEventListener('blur', () => { if (cell.hasAttribute('data-atlas-editing')) this._endEdit(cell, true, { refocus: false }); }, { once: true });
  }

  _endEdit(cell, commit, { refocus = true } = {}) {
    const input = cell.querySelector('.atlas-data-grid__editor');
    if (!input) return;
    const previous = cell._atlasPrevious;
    const value = input.value;
    const { r, c } = this._locate(cell);
    const th = this.table.tHead?.rows[0]?.cells[c];
    const detail = { value, previous, key: th?.getAttribute('data-atlas-key') || String(c), item: cell.parentElement, source: 'data-grid' };
    if (commit && value !== previous) {
      if (emit(this, 'beforechange', detail, { cancelable: true }).defaultPrevented) { input.focus(); return; }
      cell.textContent = value;
      if (cell.hasAttribute('data-atlas-value')) cell.setAttribute('data-atlas-value', value);
      cell.removeAttribute('data-atlas-editing');
      emit(this, 'change', detail);
    } else {
      cell.replaceChildren(...cell._atlasNodes);
      cell.removeAttribute('data-atlas-editing');
    }
    cell._atlasNodes = null;
    if (refocus) this.focusCell(r, c);
  }

  // ---- column resize -----------------------------------------------------
  _ensureCols() {
    const table = this.table;
    const head = table.tHead?.rows[0];
    if (!head) return;
    let group = table.querySelector('colgroup');
    if (!group) {
      group = document.createElement('colgroup');
      table.prepend(group);
    }
    // Markup may ship its own colgroup. Expand a spanning col into one col per column it covers, then top up
    // anything still missing, so every column position maps to its own <col> and nothing indexes undefined.
    group.querySelectorAll('col[span]').forEach((col) => {
      const span = Math.max(1, Number(col.getAttribute('span')) || 1);
      col.removeAttribute('span');
      const width = col.style.getPropertyValue('--_w');
      for (let i = 1; i < span; i += 1) {
        const copy = document.createElement('col');
        if (width) copy.style.setProperty('--_w', width);
        col.after(copy);
      }
    });
    const have = group.querySelectorAll('col').length;
    if (have >= head.cells.length) return;
    [...head.cells].slice(have).forEach((th) => {
      const col = document.createElement('col');
      const w = parseFloat(th.getAttribute('data-atlas-width'));
      if (w) col.style.setProperty('--_w', `${w}rem`);
      group.append(col);
    });
  }

  _buildResizers() {
    const head = this.table.tHead?.rows[0];
    if (!head) return;
    const all = this.hasAttribute('resizable');
    [...head.cells].forEach((th) => {
      if (!(all || th.hasAttribute('data-atlas-resizable'))) return;
      if (th.classList.contains('atlas-data-grid__select-cell')) { th.removeAttribute('data-atlas-resizable'); return; }
      th.setAttribute('data-atlas-resizable', '');
      if (th.querySelector('.atlas-data-grid__resizer')) return;
      const handle = document.createElement('span');
      handle.className = 'atlas-data-grid__resizer';
      handle.setAttribute('aria-hidden', 'true');
      th.append(handle);
      const name = this._thText(th);
      const group = document.createElement('span');
      group.className = 'atlas-data-grid__resize-buttons';
      group.setAttribute('aria-hidden', 'true'); // pointer/touch route only; keyboard and screen reader users have + / - / 0 and Ctrl+Shift+Arrow
      [['narrower', '\u2212', label(this, 'narrower', 'Narrower')], ['wider', '+', label(this, 'wider', 'Wider')]].forEach(([dir, glyph, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-data-grid__resize-btn';
        b.setAttribute('data-atlas-resize', dir);
        b.setAttribute('tabindex', '-1');
        b.setAttribute('aria-label', `${text}: ${name}`);
        b.textContent = glyph;
        group.append(b);
      });
      th.append(group);
    });
  }

  _colFor(th) { return this.table.querySelectorAll('col')[[...th.parentElement.cells].indexOf(th)]; }

  // Freeze every column at its rendered width so a single column can change without the others shifting.
  _materialize() {
    if (this._materialized) return;
    this._materialized = true;
    const head = this.table.tHead.rows[0];
    const rem = REM();
    // Two passes: measure everything first, then write, otherwise each write re-flows the columns still to be measured.
    const widths = [...head.cells].map((th) => th.getBoundingClientRect().width / rem);
    [...head.cells].forEach((th, i) => {
      const col = this._colFor(th);
      if (col) col.style.setProperty('--_w', `${widths[i]}rem`);
      th.setAttribute('data-atlas-initial-width', String(widths[i]));
    });
    this.setAttribute('data-sized', '');
  }

  _setWidth(th, rems) {
    const width = Math.max(MIN_COL, Math.min(MAX_COL, rems));
    this._materialize();
    this._colFor(th).style.setProperty('--_w', `${width}rem`);
    const total = [...this.table.querySelectorAll('col')].reduce((sum, col) => sum + parseFloat(col.style.getPropertyValue('--_w') || '0'), 0);
    this.table.style.setProperty('--_total-w', `${total}rem`);
    return width;
  }

  _currentWidth(th) { return th.getBoundingClientRect().width / REM(); }

  // direction: +1 widens, -1 narrows (always relative to the inline end, so it is RTL-correct).
  _resizeStep(th, direction) {
    if (!th.hasAttribute('data-atlas-resizable')) return;
    const step = Number(this.getAttribute('resize-step')) || 2;
    const width = this._setWidth(th, this._currentWidth(th) + direction * step);
    emit(this, 'resize', { key: this._thKey(th), value: width, source: 'data-grid' });
    announce(`${this._thText(th)} ${label(this, 'width', 'width')} ${Math.round(width * REM())}px`);
  }

  _resetWidth(th) {
    this._materialize();
    const width = this._setWidth(th, parseFloat(th.getAttribute('data-atlas-initial-width')) || MIN_COL);
    emit(this, 'resize', { key: this._thKey(th), value: width, source: 'data-grid' });
  }

  // Header text without the resize grips and buttons we injected.
  _thText(th) {
    return [...th.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('.atlas-data-grid__resizer, .atlas-data-grid__resize-buttons'))).map((n) => n.textContent).join('').trim();
  }

  _thKey(th) { return th.getAttribute('data-atlas-key') || String([...th.parentElement.cells].indexOf(th)); }

  _onPointerdown(e) {
    const handle = e.target.closest('.atlas-data-grid__resizer');
    if (!handle || e.button !== 0) return;
    const th = handle.closest('th');
    e.preventDefault();
    const rtl = isRtl(this);
    const startX = e.clientX;
    const startWidth = this._currentWidth(th);
    let moved = false;
    handle.setPointerCapture(e.pointerId);
    handle.setAttribute('data-active', '');
    this.setAttribute('data-resizing', '');
    const move = (ev) => {
      const delta = (ev.clientX - startX) * (rtl ? -1 : 1);
      if (Math.abs(delta) > 3) moved = true;
      if (moved) this._setWidth(th, startWidth + delta / REM());
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      handle.removeAttribute('data-active');
      this.removeAttribute('data-resizing');
      // A press and release without movement does nothing: a slip must never change a column width.
      if (moved) emit(this, 'resize', { key: this._thKey(th), value: this._currentWidth(th), source: 'data-grid' });
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }

  _onDblclick(e) {
    const handle = e.target.closest('.atlas-data-grid__resizer');
    if (handle) {
      this._resetWidth(handle.closest('th'));
      return;
    }
    const cell = e.target.closest('td[data-atlas-editable]');
    if (cell && this.table.contains(cell)) this._startEdit(cell);
  }
}

function define$1(name = 'atlas-data-grid') {
  if (typeof customElements !== 'undefined' && !customElements.get(name)) customElements.define(name, AtlasDataGrid);
}

// Atlas.init() contract: registers the element (idempotent) and returns a no-op teardown (elements clean up themselves).
function init$A(root = document) {
  define$1();
  return () => {};
}

// ==========================================================================
// Namespace: Atlas.data (registers its components)
// ==========================================================================
// Atlas data display and layout group. Each init(root) is idempotent and returns a teardown function.
// Importing this file has no side effects; nothing is registered until you call an init function or define().

/** Enhance every data display and layout component under root. Idempotent; returns one teardown. */
function init$w(root = document) {
  const teardowns = [init$E, init$D, init$C, init$B, init$A].map((fn) => fn(root));
  return () => teardowns.forEach((fn) => fn());
}
/** @deprecated use init(). Kept so existing callers keep working. */
const initAll = init$w;

var _index$1 = /*#__PURE__*/Object.freeze({
__proto__: null,
AtlasDataGrid: AtlasDataGrid,
defineDataGrid: define$1,
init: init$w,
initAll: initAll,
initCarousel: init$C,
initCodeBlock: init$B,
initDataGrid: init$A,
initTable: init$E,
initTag: init$D
});

// ==========================================================================
// Shared: calendar engine for Atlas.extended
// ==========================================================================
// Shared month-grid engine for calendar and date-range (extended group). Not a public component.
// All date maths is done on UTC midnight Date objects, so DST never shifts a day.
// SECURITY: every string is set with textContent/setAttribute; nothing is parsed as HTML.

const DAY = 86400000;
const utc = (y, m, d) => new Date(Date.UTC(y, m, d));
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const iso = (d) => d.toISOString().slice(0, 10);
const parseIso = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s || '').trim());
  if (!m) return null;
  const d = utc(+m[1], +m[2] - 1, +m[3]);
  return iso(d) === s.trim() ? d : null;
};
const sameDay = (a, b) => !!a && !!b && a.getTime() === b.getTime();
const todayUtc = () => { const n = new Date(); return utc(n.getFullYear(), n.getMonth(), n.getDate()); };
const monthStart = (d) => utc(d.getUTCFullYear(), d.getUTCMonth(), 1);
const addMonths = (d, n) => utc(d.getUTCFullYear(), d.getUTCMonth() + n, 1);
const monthLen = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
const clampDate = (d, min, max) => (min && d < min ? min : max && d > max ? max : d);

function firstDayOf(locale, override) {
  if (override !== null && override !== undefined && override !== '' && !Number.isNaN(Number(override))) return ((Number(override) % 7) + 7) % 7;
  try {
    const l = new Intl.Locale(locale);
    const w = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo;
    if (w && w.firstDay) return w.firstDay % 7;
  } catch (_) { /* fall through */ }
  return /-(US|CA|SA|IL|JP|BR|IN)\b/.test(locale) || /^ar\b/.test(locale) ? 0 : 1;
}

const CHEVRON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PREV = CHEVRON('M15 6l-6 6 6 6');
const NEXT = CHEVRON('M9 6l6 6-6 6');

const mk$1 = (tag, cls, attrs = {}, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

/**
 * Month grid(s) inside `host`.
 * o: { months, locale, numerals, firstDay, min, max, isDisabled(d), cell(d) -> {selected, range, preview},
 *      onActivate(d), onFocus(d), onNavigate(view), t(key, fallback, vars), rtl() }
 * Returns a controller: { view, focusDate, setFocus, paint, rebuild, destroy, focusButton }.
 */
function createEngine(host, o) {
  const months = Math.max(1, o.months || 1);
  const id = uid('atlas-cal');
  const t = o.t || ((k, d) => d);
  let focus = o.initialFocus || todayUtc();
  let view = monthStart(focus);
  let live;
  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };

  const wrap = mk$1('div', 'atlas-calendar__months');
  live = mk$1('div', 'atlas-calendar__live', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  host.append(wrap, live);

  const nf = () => ({ numberingSystem: o.numerals || 'latn' });
  const fmt = (opts) => new Intl.DateTimeFormat(o.locale, { timeZone: 'UTC', ...opts, ...nf() });
  const inBounds = (d) => !(o.min && d < o.min) && !(o.max && d > o.max);
  const disabled = (d) => !inBounds(d) || !!(o.isDisabled && o.isDisabled(d));
  const lastVisible = () => addDays(addMonths(view, months), -1);
  const monthTitle = (m) => fmt({ month: 'long', year: 'numeric' }).format(m);
  const rangeTitle = () => (months === 1 ? monthTitle(view) : t('range-title', '{start} to {end}', { start: monthTitle(view), end: monthTitle(addMonths(view, months - 1)) }));

  function rebuild(announce = false) {
    const ae = document.activeElement;
    const hadFocus = wrap.contains(ae) ? (ae.dataset.nav ? `[data-nav="${ae.dataset.nav}"]` : '.atlas-calendar__day[tabindex="0"]') : null;
    wrap.replaceChildren();
    const fd = firstDayOf(o.locale, o.firstDay);
    for (let i = 0; i < months; i++) {
      const first = addMonths(view, i);
      const len = monthLen(first);
      const block = mk$1('div', 'atlas-calendar__month');
      const header = mk$1('div', 'atlas-calendar__header');
      const title = mk$1('div', 'atlas-calendar__title', { id: `${id}-t${i}` }, monthTitle(first));
      const nav = (dir, label, svg) => {
        const b = mk$1('button', 'atlas-calendar__nav', { type: 'button', 'data-nav': String(dir), 'aria-label': label });
        b.innerHTML = svg; // static constant
        return b;
      };
      header.append(
        i === 0 ? nav(-1, t('prev-month', 'Previous month'), PREV) : mk$1('span', 'atlas-calendar__nav-gap', { 'aria-hidden': 'true' }),
        title,
        i === months - 1 ? nav(1, t('next-month', 'Next month'), NEXT) : mk$1('span', 'atlas-calendar__nav-gap', { 'aria-hidden': 'true' }));
      const table = mk$1('table', 'atlas-calendar__grid', { role: 'grid', 'aria-labelledby': title.id });
      const thead = mk$1('thead');
      const hr = mk$1('tr');
      for (let k = 0; k < 7; k++) {
        const wd = utc(2023, 0, 1 + ((fd + k) % 7)); // 2023-01-01 is a Sunday
        const th = mk$1('th', '', { scope: 'col', abbr: fmt({ weekday: 'long' }).format(wd) }, fmt({ weekday: 'short' }).format(wd));
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      const tbody = mk$1('tbody');
      const lead = (first.getUTCDay() - fd + 7) % 7;
      let tr = mk$1('tr');
      for (let k = 0; k < lead; k++) tr.appendChild(mk$1('td', 'atlas-calendar__blank', { role: 'presentation' }));
      const dayFmt = fmt({ day: 'numeric' });
      const fullFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      for (let n = 0; n < len; n++) {
        const d = addDays(first, n);
        if (tr.children.length === 7) { tbody.appendChild(tr); tr = mk$1('tr'); }
        const td = mk$1('td', 'atlas-calendar__cell', { role: 'gridcell' });
        const btn = mk$1('button', 'atlas-calendar__day', { type: 'button', 'data-date': iso(d), 'aria-label': fullFmt.format(d), tabindex: '-1' }, dayFmt.format(d));
        td.appendChild(btn);
        tr.appendChild(td);
      }
      while (tr.children.length < 7) tr.appendChild(mk$1('td', 'atlas-calendar__blank', { role: 'presentation' }));
      tbody.appendChild(tr);
      table.append(thead, tbody);
      block.append(header, table);
      wrap.appendChild(block);
    }
    paint();
    if (announce) live.textContent = rangeTitle();
    if (hadFocus) { const again = wrap.querySelector(hadFocus); if (again) again.focus({ preventScroll: true }); }
  }

  function paint() {
    const today = todayUtc();
    for (const btn of wrap.querySelectorAll('.atlas-calendar__day')) {
      const d = parseIso(btn.dataset.date);
      const td = btn.parentElement;
      const st = (o.cell && o.cell(d)) || {};
      td.setAttribute('aria-selected', String(!!st.selected));
      if (st.range) td.setAttribute('data-range', st.range); else td.removeAttribute('data-range');
      if (st.preview) td.setAttribute('data-preview', st.preview); else td.removeAttribute('data-preview');
      if (sameDay(d, today)) btn.setAttribute('aria-current', 'date'); else btn.removeAttribute('aria-current');
      if (disabled(d)) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
      btn.tabIndex = sameDay(d, focus) ? 0 : -1;
    }
    const prev = wrap.querySelector('[data-nav="-1"]');
    const next = wrap.querySelector('[data-nav="1"]');
    if (prev) prev.setAttribute('aria-disabled', String(!!o.min && addDays(view, -1) < o.min));
    if (next) next.setAttribute('aria-disabled', String(!!o.max && addDays(lastVisible(), 1) > o.max));
    if (!wrap.querySelector('.atlas-calendar__day[tabindex="0"]')) {
      // Focus date is outside the visible months (programmatic change): fall back to the first enabled day.
      const first = wrap.querySelector('.atlas-calendar__day');
      if (first) first.tabIndex = 0;
    }
  }

  const buttonFor = (d) => wrap.querySelector(`.atlas-calendar__day[data-date="${iso(d)}"]`);
  const visible = (d) => d >= view && d <= lastVisible();

  /** Move the roving focus date (clamped to min/max), scroll the view to show it, optionally focus the button. */
  function setFocus(d, { move = true, announce = true } = {}) {
    d = clampDate(d, o.min, o.max);
    const changed = !visible(d);
    focus = d;
    if (changed) {
      view = d < view ? monthStart(d) : addMonths(monthStart(d), -(months - 1));
      rebuild(announce);
      if (o.onNavigate) o.onNavigate(view);
    } else paint();
    if (move) { const b = buttonFor(d); if (b) b.focus(); }
    if (o.onFocus) o.onFocus(d);
  }

  function moveMonths(n, { keepFocus = true } = {}) {
    let nv = addMonths(view, n);
    // Never leave a month window that is entirely outside min/max.
    if ((o.max && nv > o.max) || (o.min && addDays(addMonths(nv, months), -1) < o.min)) return false;
    const day = focus.getUTCDate();
    view = nv;
    const base = addMonths(focus, n);
    focus = clampDate(utc(base.getUTCFullYear(), base.getUTCMonth(), Math.min(day, monthLen(base))), o.min, o.max);
    if (!visible(focus)) focus = clampDate(focus < view ? view : lastVisible(), o.min, o.max);
    rebuild(true);
    if (o.onNavigate) o.onNavigate(view);
    if (keepFocus) { const b = buttonFor(focus); if (b) b.focus(); }
    if (o.onFocus) o.onFocus(focus);
    return true;
  }

  on(wrap, 'click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      if (nav.getAttribute('aria-disabled') !== 'true') {
        moveMonths(Number(nav.dataset.nav), { keepFocus: false }); // rebuild() puts focus back on the same nav button
      }
      return;
    }
    const day = e.target.closest('.atlas-calendar__day');
    if (!day) return;
    const d = parseIso(day.dataset.date);
    focus = d;
    paint();
    if (day.getAttribute('aria-disabled') === 'true') return;
    if (o.onActivate) o.onActivate(d);
  });
  on(wrap, 'focusin', (e) => {
    const day = e.target.closest('.atlas-calendar__day');
    if (!day) return;
    const d = parseIso(day.dataset.date);
    if (!sameDay(d, focus)) { focus = d; wrap.querySelectorAll('.atlas-calendar__day[tabindex="0"]').forEach((b) => { b.tabIndex = -1; }); day.tabIndex = 0; }
    if (o.onFocus) o.onFocus(d);
  });
  on(wrap, 'pointerover', (e) => {
    const day = e.target.closest?.('.atlas-calendar__day');
    if (day && o.onHover) o.onHover(parseIso(day.dataset.date));
  });
  on(wrap, 'pointerleave', () => { if (o.onHover) o.onHover(null); });
  on(wrap, 'keydown', (e) => {
    const day = e.target.closest('.atlas-calendar__day');
    if (!day || e.ctrlKey || e.metaKey || e.altKey) return;
    const rtl = o.rtl ? o.rtl() : false;
    const fd = firstDayOf(o.locale, o.firstDay);
    const dow = (focus.getUTCDay() - fd + 7) % 7;
    let d = focus;
    switch (e.key) {
      case 'ArrowLeft': d = addDays(focus, rtl ? 1 : -1); break;
      case 'ArrowRight': d = addDays(focus, rtl ? -1 : 1); break;
      case 'ArrowUp': d = addDays(focus, -7); break;
      case 'ArrowDown': d = addDays(focus, 7); break;
      case 'Home': d = addDays(focus, -dow); break;
      case 'End': d = addDays(focus, 6 - dow); break;
      case 'PageUp': e.preventDefault(); moveMonths(e.shiftKey ? -12 : -1); return;
      case 'PageDown': e.preventDefault(); moveMonths(e.shiftKey ? 12 : 1); return;
      default: return;
    }
    e.preventDefault();
    if (!inBounds(d)) return; // stay put at the min/max edge
    setFocus(d);
  });

  rebuild();
  return {
    get view() { return view; },
    get focus() { return focus; },
    paint,
    rebuild,
    setFocus,
    setView(d) { view = monthStart(d); focus = clampDate(visible(focus) ? focus : d, o.min, o.max); rebuild(); },
    options: o,
    destroy() { off.forEach((f) => f()); wrap.remove(); live.remove(); },
  };
}

/** Build an isDisabled(d) function from data-atlas-disabled-dates ("2026-12-25, 2026-12-28..2026-12-31") and data-atlas-disabled-weekdays ("0,6"). */
function disabledMatcher(datesAttr, weekdaysAttr) {
  const singles = new Set();
  const spans = [];
  for (const part of String(datesAttr || '').split(/[\s,]+/).filter(Boolean)) {
    const [a, b] = part.split('..');
    if (b) { const x = parseIso(a); const y = parseIso(b); if (x && y) spans.push([x, y]); } else if (parseIso(a)) singles.add(a);
  }
  const days = new Set(String(weekdaysAttr || '').split(/[\s,]+/).filter((x) => x !== '').map(Number));
  return (d) => singles.has(iso(d)) || days.has(d.getUTCDay()) || spans.some(([x, y]) => d >= x && d <= y);
}

// ==========================================================================
// Component: calendar (Atlas.extended)
// ==========================================================================
// Calendar: inline month grid (APG date grid). Progressive enhancement of <div class="atlas-calendar" data-atlas-calendar>.
// Native first: an <input type="date"> inside the root is the no-JS fallback; enhancing replaces it with the grid and a hidden input that keeps name and value.
// Attributes (all optional): data-atlas-value, -min, -max, -first-day, -locale, -numerals, -name, -disabled-dates, -disabled-weekdays, -show-today, -readonly; aria-disabled="true".

const WATCH$1 = ['data-atlas-value', 'data-atlas-min', 'data-atlas-max', 'data-atlas-first-day', 'data-atlas-locale', 'data-atlas-numerals', 'data-atlas-disabled-dates', 'data-atlas-disabled-weekdays', 'data-atlas-readonly', 'aria-disabled', 'lang'];
const controllers$1 = new WeakMap();

function init$v(root = document) {
  return enhance('calendar', root, '[data-atlas-calendar]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const native = el.querySelector('input[type="date"]');
    let name = a('name') || '';
    let initial = a('value');
    if (native) {
      name ||= native.name;
      if (initial === null) initial = native.value;
      if (!el.hasAttribute('data-atlas-min') && native.min) el.setAttribute('data-atlas-min', native.min);
      if (!el.hasAttribute('data-atlas-max') && native.max) el.setAttribute('data-atlas-max', native.max);
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
        const lab = native.labels && native.labels[0];
        if (lab) el.setAttribute('aria-label', lab.textContent.trim());
      }
      native.remove();
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', label$2(el, 'calendar', 'Calendar'));
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    if (name) hidden.name = name;
    el.appendChild(hidden);

    let value = parseIso(initial || '');
    const state = () => ({
      locale: a('locale') || lang(el) || 'en',
      min: parseIso(a('min')), max: parseIso(a('max')),
      off: disabledMatcher(a('disabled-dates'), a('disabled-weekdays')),
    });
    let s = state();
    const locked = () => el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('data-atlas-readonly');
    const sync = () => { hidden.value = value ? iso(value) : ''; hidden.disabled = el.getAttribute('aria-disabled') === 'true'; };

    const engine = createEngine(el, {
      months: 1,
      initialFocus: value || todayUtc(),
      get locale() { return s.locale; },
      get numerals() { return a('numerals') || 'latn'; },
      get firstDay() { return a('first-day'); },
      get min() { return s.min; },
      get max() { return s.max; },
      isDisabled: (d) => s.off(d) || el.getAttribute('aria-disabled') === 'true',
      cell: (d) => ({ selected: sameDay(d, value) }),
      rtl: () => isRtl$1(el),
      t: (k, d, v) => label$2(el, k, d, v),
      onActivate: (d) => select(d),
      onNavigate: (view) => emit(el, 'navigate', { month: iso(view).slice(0, 7) }),
    });
    // When the value is invalid for the bounds, start at the nearest allowed day.
    if (value) engine.setFocus(value, { move: false, announce: false });

    function select(d) {
      if (locked() || (s.min && d < s.min) || (s.max && d > s.max) || s.off(d)) return;
      value = d;
      el.setAttribute('data-atlas-value', iso(d));
      sync();
      engine.paint();
      emit(el, 'select', { value: iso(d), date: d });
      emit(el, 'change', { value: iso(d) });
      fireNative(hidden);
    }

    let footer = null;
    const syncFooter = () => {
      const want = el.hasAttribute('data-atlas-show-today');
      if (want && !footer) {
        footer = document.createElement('div');
        footer.className = 'atlas-calendar__footer';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-calendar__action';
        b.setAttribute('data-action', 'today');
        b.textContent = label$2(el, 'today', 'Today');
        footer.appendChild(b);
        el.appendChild(footer);
      } else if (!want && footer) { footer.remove(); footer = null; }
    };
    syncFooter();
    const onFooter = (e) => {
      if (!e.target.closest('[data-action="today"]')) return;
      const t = todayUtc();
      engine.setFocus(t, { move: true });
      select(t);
    };
    el.addEventListener('click', onFooter);

    const refresh = () => {
      s = state();
      const v = parseIso(a('value') || '');
      if (a('value') !== null && !sameDay(v, value)) value = v;
      sync();
      engine.rebuild();
    };
    const mo = new MutationObserver((recs) => {
      recs = recs.filter((r) => !(r.attributeName === 'data-atlas-value' && a('value') === (value ? iso(value) : '')));
      if (!recs.length) return;
      if (recs.some((r) => r.attributeName === 'data-atlas-show-today')) syncFooter();
      refresh();
    });
    mo.observe(el, { attributes: true, attributeFilter: [...WATCH$1, 'data-atlas-show-today'] });
    const form = el.closest('form');
    const onReset = () => setTimeout(() => { value = parseIso(initial || ''); sync(); engine.rebuild(); });
    if (form) form.addEventListener('reset', onReset);
    sync();

    const api = {
      get value() { return value ? iso(value) : ''; },
      set value(v) { value = parseIso(v || ''); sync(); if (value) engine.setFocus(value, { move: false }); else engine.paint(); },
      focus() { const b = el.querySelector('.atlas-calendar__day[tabindex="0"]'); if (b) b.focus(); },
      goTo(isoMonth) { const d = parseIso(`${isoMonth}-01`.slice(0, 10)); if (d) engine.setView(d); },
      refresh,
    };
    controllers$1.set(el, api);
    el.atlasCalendar = api;
    return () => {
      mo.disconnect();
      el.removeEventListener('click', onFooter);
      if (form) form.removeEventListener('reset', onReset);
      engine.destroy();
      footer?.remove();
      hidden.remove();
      controllers$1.delete(el);
      delete el.atlasCalendar;
    };
  });
}

// ==========================================================================
// Component: date-range (Atlas.extended)
// ==========================================================================
// Date range: inline range calendar (one or two months) with optional presets. Progressive enhancement of
// <div class="atlas-date-range" data-atlas-date-range>. Native first: two <input type="date"> inside the root are the no-JS fallback.
// Attributes: data-atlas-value ("start/end"), -months (1|2), -min, -max, -first-day, -locale, -numerals, -name-start, -name-end,
// -disabled-dates, -disabled-weekdays, -presets ("today yesterday last-7 last-30 this-month last-month this-quarter"), -readonly; aria-disabled="true".

const WATCH = ['data-atlas-value', 'data-atlas-min', 'data-atlas-max', 'data-atlas-first-day', 'data-atlas-locale', 'data-atlas-numerals', 'data-atlas-disabled-dates', 'data-atlas-disabled-weekdays', 'data-atlas-readonly', 'aria-disabled', 'lang'];
const PRESETS = {
  today: ['Today', (t) => [t, t]],
  yesterday: ['Yesterday', (t) => [addDays(t, -1), addDays(t, -1)]],
  'last-7': ['Last 7 days', (t) => [addDays(t, -6), t]],
  'last-30': ['Last 30 days', (t) => [addDays(t, -29), t]],
  'this-quarter': ['This quarter', (t) => [addMonths(monthStart(t), -(t.getUTCMonth() % 3)), t]],
  'this-month': ['This month', (t) => [monthStart(t), utc(t.getUTCFullYear(), t.getUTCMonth(), monthLen(t))]],
  'last-month': ['Last month', (t) => { const f = addMonths(t, -1); return [f, utc(f.getUTCFullYear(), f.getUTCMonth(), monthLen(f))]; }],
};
const controllers = new WeakMap();

function init$u(root = document) {
  return enhance('date-range', root, '[data-atlas-date-range]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const natives = [...el.querySelectorAll('input[type="date"]')].slice(0, 2);
    let names = [a('name-start') || '', a('name-end') || ''];
    let initial = a('value');
    if (natives.length) {
      names = names.map((n, i) => n || (natives[i] ? natives[i].name : ''));
      if (initial === null) initial = natives.map((n) => n.value).join('/');
      natives.forEach((n) => n.remove());
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', label$2(el, 'date-range', 'Date range'));
    const hiddens = names.map((n) => { const h = document.createElement('input'); h.type = 'hidden'; if (n) h.name = n; return h; });

    const parts = String(initial || '').split('/');
    let start = parseIso(parts[0] || '');
    let end = parseIso(parts[1] || '');
    if (start && end && end < start) [start, end] = [end, start];
    let committed = [start, end];
    let draft = [start, end];
    let pending = false; // start chosen, waiting for the end
    let hover = null;

    const s0 = () => ({ locale: a('locale') || lang(el) || 'en', min: parseIso(a('min')), max: parseIso(a('max')), off: disabledMatcher(a('disabled-dates'), a('disabled-weekdays')) });
    let s = s0();
    const disabledAll = () => el.getAttribute('aria-disabled') === 'true';
    const locked = () => disabledAll() || el.hasAttribute('data-atlas-readonly');
    const ok = (d) => !((s.min && d < s.min) || (s.max && d > s.max) || s.off(d));
    const months = () => (a('months') === '1' ? 1 : 2);
    const fmtDate = (d) => `\u2068${fmtRaw(d)}\u2069`;
    const fmtRaw = (d) => new Intl.DateTimeFormat(s.locale, { dateStyle: 'medium', timeZone: 'UTC', numberingSystem: a('numerals') || 'latn' }).format(d);

    // Layout: presets column + calendars + summary.
    const body = document.createElement('div');
    body.className = 'atlas-date-range__body';
    const cals = document.createElement('div');
    cals.className = 'atlas-date-range__calendars atlas-calendar';
    cals.setAttribute('data-variant', 'embedded');
    const summary = document.createElement('div');
    summary.className = 'atlas-date-range__summary';
    const output = document.createElement('p');
    output.className = 'atlas-date-range__output';
    output.setAttribute('role', 'status');
    output.setAttribute('aria-live', 'polite');
    const actions = document.createElement('div');
    actions.className = 'atlas-date-range__actions';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'atlas-date-range__clear';
    clear.textContent = label$2(el, 'clear', 'Clear');
    const apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'atlas-button atlas-date-range__apply';
    apply.dataset.variant = 'primary';
    apply.dataset.size = 'sm';
    apply.textContent = label$2(el, 'apply', 'Apply');
    actions.append(clear, apply);
    summary.append(output, actions);
    const existingPresets = el.querySelector('.atlas-date-range__presets');
    let presets = existingPresets;
    const want = (a('presets') || '').split(/\s+/).filter((k) => PRESETS[k]);
    if (!presets && want.length) {
      presets = document.createElement('div');
      presets.className = 'atlas-date-range__presets';
      presets.setAttribute('role', 'group');
      presets.setAttribute('aria-label', label$2(el, 'presets', 'Quick ranges'));
      for (const k of want) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-date-range__preset';
        b.setAttribute('data-atlas-preset', k);
        b.textContent = label$2(el, `preset-${k}`, PRESETS[k][0]);
        presets.appendChild(b);
      }
    }
    if (presets) body.appendChild(presets);
    body.append(cals);
    el.append(body, summary, ...hiddens);

    const dirty = () => !!(draft[0] && draft[1] && !(committed[0] && committed[1] && iso(draft[0]) === iso(committed[0]) && iso(draft[1]) === iso(committed[1])));
    const sync = () => {
      hiddens[0].value = committed[0] ? iso(committed[0]) : '';
      hiddens[1].value = committed[1] ? iso(committed[1]) : '';
      hiddens.forEach((h) => { h.disabled = disabledAll(); });
      const both = draft[0] && draft[1];
      if (pending) output.textContent = label$2(el, 'pick-end', '{start}, choose the end date', { start: fmtDate(start) });
      else if (both) output.textContent = sameDay(draft[0], draft[1]) ? fmtDate(draft[0]) : label$2(el, 'summary', '{start} to {end}', { start: fmtDate(draft[0]), end: fmtDate(draft[1]) });
      else output.textContent = label$2(el, 'none', 'No dates selected');
      clear.hidden = !(committed[0] || pending || draft[0]);
      clear.disabled = locked();
      apply.disabled = locked() || pending || !both;
      el.toggleAttribute('data-atlas-picking', pending);
      el.toggleAttribute('data-atlas-draft', dirty());
    };

    const cell = (d) => {
      if (pending) {
        const sel = sameDay(d, start);
        if (!hover || sameDay(hover, start)) return { selected: sel, range: sel ? 'single' : null };
        const fwd = hover > start;
        const [lo, hi] = fwd ? [start, hover] : [hover, start];
        if (sel) return { selected: true, range: fwd ? 'start' : 'end' };
        if (d > lo && d < hi) return { preview: 'in' };
        if (sameDay(d, hover)) return { preview: fwd ? 'end' : 'start' };
        return {};
      }
      const [x, y] = draft;
      if (!x || !y) return { selected: !!x && sameDay(d, x), range: x && sameDay(d, x) ? 'single' : null };
      if (sameDay(x, y)) return { selected: sameDay(d, x), range: sameDay(d, x) ? 'single' : null };
      if (sameDay(d, x)) return { selected: true, range: 'start' };
      if (sameDay(d, y)) return { selected: true, range: 'end' };
      return { selected: false, range: d > x && d < y ? 'in' : null };
    };

    const engine = createEngine(cals, {
      get months() { return months(); },
      initialFocus: committed[0] || todayUtc(),
      get locale() { return s.locale; },
      get numerals() { return a('numerals') || 'latn'; },
      get firstDay() { return a('first-day'); },
      get min() { return s.min; },
      get max() { return s.max; },
      isDisabled: (d) => s.off(d) || disabledAll(),
      cell,
      rtl: () => isRtl$1(el),
      t: (k, d, v) => label$2(el, k, d, v),
      onActivate: (d) => activate(d),
      onFocus: (d) => { if (pending) { hover = d; engine.paint(); } },
      onHover: (d) => { if (pending) { hover = d || hover; engine.paint(); } },
      onNavigate: (view) => emit(el, 'navigate', { month: iso(view).slice(0, 7) }),
    });
    cals.classList.add('atlas-date-range__grids');

    const commit = (x, y, source) => {
      committed = [x, y];
      draft = [x, y];
      start = x; end = y; pending = false; hover = null;
      if (x) el.setAttribute('data-atlas-value', `${iso(x)}/${y ? iso(y) : ''}`); else el.removeAttribute('data-atlas-value');
      sync();
      engine.paint();
      emit(el, 'change', { start: x ? iso(x) : '', end: y ? iso(y) : '', value: x && y ? `${iso(x)}/${iso(y)}` : '', source });
      fireNative(hiddens[0]);
    };

    function activate(d) {
      if (locked() || !ok(d)) return;
      if (!pending) {
        start = d; end = null; pending = true; hover = d; draft = [null, null];
        sync();
        engine.paint();
        emit(el, 'select', { date: iso(d), value: iso(d), phase: 'start' });
        return;
      }
      const [x, y] = d < start ? [d, start] : [start, d];
      start = x; end = y; draft = [x, y]; pending = false; hover = null;
      sync();
      engine.paint();
      emit(el, 'select', { date: iso(d), value: iso(d), phase: 'end' });
      announce(output.textContent);
    }

    const cancel = () => { start = committed[0]; end = committed[1]; draft = [committed[0], committed[1]]; pending = false; hover = null; sync(); engine.paint(); };
    const onKey = (e) => { if (e.key === 'Escape' && (pending || dirty())) { e.preventDefault(); e.stopPropagation(); cancel(); } };
    el.addEventListener('keydown', onKey);

    const onClick = (e) => {
      const p = e.target.closest('[data-atlas-preset]');
      if (p && el.contains(p)) {
        if (locked()) return;
        const def = PRESETS[p.getAttribute('data-atlas-preset')];
        if (!def) return;
        let [x, y] = def[1](todayUtc());
        if (s.min && x < s.min) x = s.min;
        if (s.max && y > s.max) y = s.max;
        if (x > y) return;
        commit(x, y, 'preset');
        engine.setFocus(x, { move: false });
        announce(output.textContent);
        return;
      }
      if (e.target.closest('.atlas-date-range__apply')) {
        if (apply.disabled || pending || !(draft[0] && draft[1])) return;
        commit(draft[0], draft[1], 'apply');
        announce(output.textContent);
        return;
      }
      if (e.target.closest('.atlas-date-range__clear')) { commit(null, null, 'clear'); const f = el.querySelector('.atlas-calendar__day[tabindex="0"]'); if (f) f.focus(); }
    };
    el.addEventListener('click', onClick);

    const refresh = () => {
      s = s0();
      const raw = a('value');
      if (raw !== null) {
        const p = raw.split('/');
        let x = parseIso(p[0] || ''); let y = parseIso(p[1] || '');
        if (x && y && y < x) [x, y] = [y, x];
        committed = [x, y]; draft = [x, y]; start = x; end = y; pending = false; hover = null;
      }
      sync();
      engine.rebuild();
    };
    const mo = new MutationObserver((recs) => {
      const cur = committed[0] ? `${iso(committed[0])}/${committed[1] ? iso(committed[1]) : ''}` : '';
      recs = recs.filter((r) => !(r.attributeName === 'data-atlas-value' && (a('value') || '') === cur));
      if (recs.length) refresh();
    });
    mo.observe(el, { attributes: true, attributeFilter: WATCH });
    const form = el.closest('form');
    const onReset = () => setTimeout(() => { const p = String(initial || '').split('/'); committed = [parseIso(p[0] || ''), parseIso(p[1] || '')]; draft = [committed[0], committed[1]]; start = committed[0]; end = committed[1]; pending = false; sync(); engine.rebuild(); });
    if (form) form.addEventListener('reset', onReset);
    sync();
    if (committed[0]) engine.setFocus(committed[0], { move: false, announce: false });

    const api = {
      get value() { return committed[0] && committed[1] ? `${iso(committed[0])}/${iso(committed[1])}` : ''; },
      set value(v) { const p = String(v || '').split('/'); const x = parseIso(p[0] || ''); const y = parseIso(p[1] || ''); commit(x && y ? (y < x ? y : x) : null, x && y ? (y < x ? x : y) : null, 'api'); },
      get start() { return committed[0] ? iso(committed[0]) : ''; },
      get end() { return committed[1] ? iso(committed[1]) : ''; },
      clear() { commit(null, null, 'api'); },
      focus() { const b = el.querySelector('.atlas-calendar__day[tabindex="0"]'); if (b) b.focus(); },
      refresh,
    };
    controllers.set(el, api);
    el.atlasDateRange = api;
    return () => {
      mo.disconnect();
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('click', onClick);
      if (form) form.removeEventListener('reset', onReset);
      engine.destroy();
      body.remove(); summary.remove(); hiddens.forEach((h) => h.remove());
      controllers.delete(el);
      delete el.atlasDateRange;
    };
  });
}

// ==========================================================================
// Component: time-picker (Atlas.extended)
// ==========================================================================
// Time picker, listbox variant. Progressive enhancement of <div class="atlas-time-picker" data-variant="listbox" data-atlas-time-picker>.
// The native variant (<input type="time"> inside .atlas-time-picker) needs no JavaScript.
// Pattern: APG editable combobox with listbox popup (aria-activedescendant, DOM focus stays in the input). Typed entry always works.
// Attributes: data-atlas-hour-cycle (12|24), -step (minutes, default 30), -min, -max (HH:MM), -value (HH:MM), -name, -locale.
// data-atlas-value and data-atlas-name are observed: changing the attribute resets the value or the submitted name.
// The error message is the component's own paragraph (.atlas-time-picker__error.atlas-field__error) placed after the
// component; an authored .atlas-field__error is never overwritten, and a picker outside .atlas-field still shows it.

const canPopover$1 = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 7v5l3 2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const latn = (s) => s.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0);
const pad = (n) => String(n).padStart(2, '0');
const toMin = (v) => { const m = /^(\d{2}):(\d{2})$/.exec(v || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
const toVal = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

function init$t(root = document) {
  return enhance('time-picker', root, '.atlas-time-picker[data-atlas-time-picker]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const input = el.querySelector('input:not([type="hidden"])');
    if (!input) return undefined;
    const locale = () => a('locale') || lang(el) || 'en';
    const intl = (options) => { try { return new Intl.DateTimeFormat(locale(), options); } catch (_) { return new Intl.DateTimeFormat('en', options); } };
    const cycle12 = () => (a('hour-cycle') ? a('hour-cycle') === '12' : (intl({ hour: 'numeric' }).resolvedOptions().hour12 ?? false));
    const step = () => Math.max(1, parseInt(a('step') || '30', 10) || 30);
    const lo = () => toMin(a('min')) ?? 0;
    const hi = () => toMin(a('max')) ?? 24 * 60 - 1;
    const fmt = (min) => intl({ hour: 'numeric', minute: '2-digit', hourCycle: cycle12() ? 'h12' : 'h23', timeZone: 'UTC', numberingSystem: 'latn' }).format(new Date(Date.UTC(1970, 0, 1, 0, min)));
    const example = () => fmt(cycle12() ? 9 * 60 + 30 : 14 * 60 + 30);

    const origAttrs = {};
    for (const k of ['type', 'name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'role', 'aria-autocomplete', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant', 'aria-invalid', 'aria-describedby']) origAttrs[k] = input.getAttribute(k);
    const origClass = input.classList.contains('atlas-time-picker__input');
    const name = a('name') || input.name || '';
    let initial = a('value') ?? input.getAttribute('value') ?? '';
    input.type = 'text';
    input.removeAttribute('name');
    input.classList.add('atlas-time-picker__input');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('inputmode', 'numeric');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-haspopup', 'listbox');
    input.setAttribute('aria-expanded', 'false');
    input.dir = 'ltr';
    if (!input.placeholder) input.placeholder = example();

    const msgEl = document.createElement('p');
    msgEl.className = 'atlas-time-picker__error atlas-field__error';
    msgEl.id = uid('atlas-time-msg');
    msgEl.hidden = true;
    el.insertAdjacentElement('afterend', msgEl);

    const hidden = document.createElement('input');
    // type=text + hidden (not type=hidden) so the field styles in atlas.css floating labels, which match any input that is not :placeholder-shown, are not fooled.
    hidden.type = 'text';
    hidden.hidden = true;
    hidden.tabIndex = -1;
    hidden.placeholder = ' ';
    if (name) hidden.name = name;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'atlas-time-picker__toggle';
    toggle.tabIndex = -1;
    toggle.innerHTML = CLOCK;
    toggle.setAttribute('aria-label', label$2(el, 'choose-time', 'Choose time'));
    const list = document.createElement('ul');
    list.className = 'atlas-time-picker__list';
    list.id = uid('atlas-time-list');
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', label$2(el, 'times', 'Times'));
    list.hidden = true;
    if (canPopover$1) list.setAttribute('popover', 'manual');
    input.setAttribute('aria-controls', list.id);
    el.append(toggle, hidden, list);

    let value = toMin(initial);
    let activeIdx = -1;
    let options = [];
    const isOpen = () => !list.hidden;
    const inRange = (m) => m >= lo() && m <= hi();

    const buildOptions = () => {
      list.replaceChildren();
      options = [];
      for (let m = lo(); m <= hi(); m += step()) {
        const li = document.createElement('li');
        li.className = 'atlas-time-picker__option';
        li.setAttribute('role', 'option');
        li.id = `${list.id}-${m}`;
        li.dataset.value = toVal(m);
        li.setAttribute('aria-selected', 'false');
        li.textContent = fmt(m);
        list.appendChild(li);
        options.push({ m, li });
      }
    };
    const markSelected = () => options.forEach(({ m, li }) => li.setAttribute('aria-selected', String(m === value)));
    const setActive = (i, scroll = true) => {
      if (activeIdx >= 0 && options[activeIdx]) options[activeIdx].li.removeAttribute('data-active');
      activeIdx = i;
      if (i < 0 || !options[i]) { input.removeAttribute('aria-activedescendant'); return; }
      const { li } = options[i];
      li.setAttribute('data-active', '');
      input.setAttribute('aria-activedescendant', li.id);
      if (scroll) { // scroll the list only (scrollIntoView could also scroll the page)
        const top = li.offsetTop; const pad = 4;
        if (top - pad < list.scrollTop) list.scrollTop = top - pad;
        else if (top + li.offsetHeight + pad > list.scrollTop + list.clientHeight) list.scrollTop = top + li.offsetHeight + pad - list.clientHeight;
      }
    };
    const nearest = (m) => { let best = -1; let d = Infinity; options.forEach((o, i) => { const x = Math.abs(o.m - m); if (x < d) { d = x; best = i; } }); return best; };

    let scriptInvalid = false;
    const setError = (msg) => {
      input.setCustomValidity?.(msg);
      if (msg) { scriptInvalid = true; input.setAttribute('aria-invalid', 'true'); }
      else if (scriptInvalid && input.getAttribute('aria-invalid') === 'true') { input.removeAttribute('aria-invalid'); scriptInvalid = false; }
      msgEl.textContent = msg;
      msgEl.hidden = !msg;
      describe(input, msgEl.id, !!msg);
    };
    const write = () => { input.value = value === null ? '' : fmt(value); hidden.value = value === null ? '' : toVal(value); };

    function parse(text) {
      const t = latn(text.trim().toLowerCase().replace(/[.\s]/g, ''));
      if (!t) return { empty: true };
      const m = /^(\d{1,2}):?(\d{2})?(a|p|am|pm|ص|م)?$/.exec(t);
      if (!m) return null;
      let h = +m[1]; const mi = m[2] ? +m[2] : 0; const ap = m[3];
      if (mi > 59) return null;
      if (ap) { if (h < 1 || h > 12) return null; const pm = ap[0] === 'p' || ap === 'م'; h = (h % 12) + (pm ? 12 : 0); }
      if (h > 23) return null;
      return { min: h * 60 + mi };
    }

    function commit(source) {
      const r = parse(input.value);
      if (r && r.empty) { value = null; write(); setError(''); change(source); return; }
      if (!r) { value = null; hidden.value = ''; setError(label$2(el, 'invalid', 'Enter a time such as {example}', { example: example() })); change(source); return; }
      if (!inRange(r.min)) { value = null; hidden.value = ''; setError(label$2(el, 'out-of-range', 'Choose a time between {min} and {max}', { min: fmt(lo()), max: fmt(hi()) })); change(source); return; }
      value = r.min; write(); markSelected(); setError(''); change(source);
    }
    let last = hidden.value;
    function change(source) {
      if (hidden.value === last) return;
      last = hidden.value;
      emit(el, 'change', { value: hidden.value, source });
      fireNative(hidden);
    }

    const position = () => placeFixed(list, el);
    function show() {
      if (isOpen() || input.disabled || input.readOnly) return;
      list.hidden = false;
      if (canPopover$1) { try { list.showPopover(); } catch (_) { /* already open */ } }
      input.setAttribute('aria-expanded', 'true');
      position();
      markSelected();
      const r = parse(input.value);
      const m = value ?? (r && !r.empty ? r.min : null);
      setActive(m === null ? 0 : nearest(m));
      emit(el, 'open', { source: 'time-picker' });
    }
    function hide(reason = 'action') {
      if (!isOpen()) return;
      if (canPopover$1) { try { list.hidePopover(); } catch (_) { /* not open */ } }
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
      emit(el, 'close', { reason, source: 'time-picker' });
    }
    function pick(i) {
      if (!options[i]) return;
      value = options[i].m;
      write(); markSelected(); setError('');
      change('list');
      hide('action');
      input.focus();
      input.select();
    }

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    on(input, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen()) show(); else setActive(Math.min(options.length - 1, activeIdx + 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!isOpen()) show(); else setActive(Math.max(0, activeIdx - 1));
          break;
        case 'PageDown': if (isOpen()) { e.preventDefault(); setActive(Math.min(options.length - 1, activeIdx + 6)); } break;
        case 'PageUp': if (isOpen()) { e.preventDefault(); setActive(Math.max(0, activeIdx - 6)); } break;
        case 'Enter':
          if (isOpen() && activeIdx >= 0) { e.preventDefault(); pick(activeIdx); } else commit('keyboard');
          break;
        case 'Escape':
          if (isOpen()) { e.preventDefault(); e.stopPropagation(); hide('escape'); } else { write(); setError(''); }
          break;
        case 'Tab': if (isOpen()) hide('blur'); break;
      }
    });
    on(input, 'input', () => {
      if (!isOpen()) return;
      const r = parse(input.value);
      if (r && !r.empty) setActive(nearest(r.min));
    });
    on(input, 'blur', () => commit('blur'));
    on(toggle, 'pointerdown', (e) => e.preventDefault()); // keep focus in the input
    on(toggle, 'click', () => { if (isOpen()) hide('action'); else { input.focus(); show(); } });
    on(list, 'pointerdown', (e) => e.preventDefault());
    on(list, 'click', (e) => { const li = e.target.closest('[role="option"]'); if (li) pick(options.findIndex((o) => o.li === li)); });
    on(list, 'pointermove', (e) => { const li = e.target.closest('[role="option"]'); if (li) { const i = options.findIndex((o) => o.li === li); if (i !== activeIdx) setActive(i, false); } });
    on(document, 'pointerdown', (e) => { if (isOpen() && !el.contains(e.target)) hide('outside'); });
    on(window, 'resize', () => isOpen() && position());
    on(window, 'scroll', () => isOpen() && position(), true);
    const form = el.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { value = toMin(initial); write(); setError(''); markSelected(); last = hidden.value; }));
    const refresh = () => { buildOptions(); markSelected(); if (value !== null) write(); input.placeholder = input.getAttribute('placeholder') || example(); };
    const mo = new MutationObserver((records) => {
      const changed = new Set(records.map((r) => r.attributeName));
      if (changed.has('data-atlas-name')) hidden.name = a('name') || name;
      const rebuild = ['data-atlas-hour-cycle', 'data-atlas-step', 'data-atlas-min', 'data-atlas-max', 'data-atlas-locale', 'lang'].some((k) => changed.has(k));
      if (rebuild) refresh();
      if (changed.has('data-atlas-min') || changed.has('data-atlas-max')) {
        if (value !== null && !inRange(value)) {
          value = null; write();
          setError(label$2(el, 'out-of-range', 'Choose a time between {min} and {max}', { min: fmt(lo()), max: fmt(hi()) }));
          change('range');
        } else setError('');
      }
      if (changed.has('data-atlas-value')) {
        value = toMin(a('value'));
        write(); markSelected(); setError(''); change('attribute');
      }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['data-atlas-hour-cycle', 'data-atlas-step', 'data-atlas-min', 'data-atlas-max', 'data-atlas-locale', 'lang', 'data-atlas-value', 'data-atlas-name'] });
    const moLang = new MutationObserver(refresh);
    moLang.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    const syncDisabled = () => { toggle.disabled = input.disabled || input.readOnly; hidden.disabled = input.disabled; };
    const mo2 = new MutationObserver(syncDisabled);
    mo2.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });

    buildOptions();
    write();
    markSelected();
    last = hidden.value;
    syncDisabled();
    el.atlasTimePicker = {
      get value() { return hidden.value; },
      set value(v) {
        const raw = String(v ?? '').trim();
        if (!raw) { value = null; write(); setError(''); change('api'); return; }
        const m = toMin(raw);
        if (m === null) {
          // same rule as a typed value: refuse it rather than clear silently
          value = null; write();
          setError(label$2(el, 'invalid', 'Enter a time such as {example}', { example: example() }));
          change('api');
          return;
        }
        if (!inRange(m)) {
          // same rule as a typed value: refuse it rather than put an out-of-range time in the form
          value = null; write();
          setError(label$2(el, 'out-of-range', 'Choose a time between {min} and {max}', { min: fmt(lo()), max: fmt(hi()) }));
          change('api');
          return;
        }
        value = m; write(); markSelected(); setError(''); change('api');
      },
    };
    return () => {
      off.forEach((f) => f());
      mo.disconnect(); mo2.disconnect(); moLang.disconnect();
      hide('programmatic');
      toggle.remove(); hidden.remove(); list.remove(); msgEl.remove();
      input.setCustomValidity?.('');
      for (const [k, v] of Object.entries(origAttrs)) { if (v === null) input.removeAttribute(k); else input.setAttribute(k, v); }
      if (!origClass) input.classList.remove('atlas-time-picker__input');
      delete el.atlasTimePicker;
    };
  });
}

// ==========================================================================
// Component: tag-input (Atlas.extended)
// ==========================================================================
// Tag input: free-text entry that turns into removable chips. Progressive enhancement of <div class="atlas-tag-input" data-atlas-tag-input>.
// Native first: the <input> inside works as a plain text field holding a comma separated list until JavaScript runs.
// Attributes: data-atlas-name, -value (comma list), -type (text|email), -pattern (regex), -max (chip count), -max-length (per chip),
// -duplicates (reject|ignore|allow), -suggestions (comma list; or a <datalist> on the input), -allow-custom (false = suggestions only),
// -add-on-blur, -delimiters (default ","). Every visible string can be overridden with data-atlas-label-<key> on the control or an ancestor
// (selected, suggestions, remove, added, removed, duplicate, max, too-long, invalid-email, invalid, not-listed, no-suggestions).

const canPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const norm$1 = (s) => s.trim().replace(/\s+/g, ' ');

function init$s(root = document) {
  return enhance('tag-input', root, '.atlas-tag-input[data-atlas-tag-input]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const input = el.querySelector('input:not([type="hidden"])');
    if (!input) return undefined;
    const name = a('name') || input.name || '';
    const wasRequired = input.required;
    input.removeAttribute('name');
    input.classList.add('atlas-tag-input__input');
    const hadAutocomplete = input.getAttribute('autocomplete');
    if (!hadAutocomplete) input.setAttribute('autocomplete', 'off');
    if (!input.hasAttribute('placeholder')) input.setAttribute('placeholder', ' ');
    const placeholder = input.getAttribute('placeholder');

    const list = document.createElement('ul');
    list.className = 'atlas-tag-input__chips';
    list.setAttribute('aria-label', label$2(el, 'selected', 'Selected values'));
    el.insertBefore(list, input);
    const hiddenWrap = document.createElement('span');
    hiddenWrap.hidden = true;
    el.appendChild(hiddenWrap);

    // Suggestions (optional combobox popup)
    let suggestions = (a('suggestions') || '').split(',').map(norm$1).filter(Boolean);
    const dl = input.getAttribute('list') ? document.getElementById(input.getAttribute('list')) : null;
    if (dl) { suggestions = suggestions.concat([...dl.options].map((o) => norm$1(o.value))); input.removeAttribute('list'); }
    const customAllowed = () => a('allow-custom') !== 'false';
    let pop = null;
    let opts = [];
    let active = -1;
    if (suggestions.length) {
      pop = document.createElement('ul');
      pop.className = 'atlas-tag-input__suggestions';
      pop.id = uid('atlas-tag-suggest');
      pop.setAttribute('role', 'listbox');
      pop.setAttribute('aria-label', label$2(el, 'suggestions', 'Suggestions'));
      pop.hidden = true;
      if (canPopover) pop.setAttribute('popover', 'manual');
      el.appendChild(pop);
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', pop.id);
    }

    // Error message: reuse the field's, else create one with the same classes.
    const field = el.closest('.atlas-field');
    let err = field ? field.querySelector('.atlas-field__error') : null;
    let ownErr = false;
    if (!err) {
      err = document.createElement('p');
      err.className = 'atlas-field__error';
      err.id = uid('atlas-tag-error');
      err.hidden = true;
      el.after(err);
      ownErr = true;
    }
    if (!err.id) err.id = uid('atlas-tag-error');
    let scriptInvalid = false;
    const setError = (msg) => {
      err.textContent = msg;
      err.hidden = !msg;
      if (msg) { input.setAttribute('aria-invalid', 'true'); scriptInvalid = true; announce(msg); }
      else if (scriptInvalid) { input.removeAttribute('aria-invalid'); scriptInvalid = false; }
      describe(input, err.id, !!msg);
    };

    let values = [];
    const lockedNow = () => input.disabled || input.readOnly;
    const has = (v) => values.some((x) => x.toLowerCase() === v.toLowerCase());

    const syncHidden = () => {
      hiddenWrap.replaceChildren();
      if (name) values.forEach((v) => {
        const h = document.createElement('input');
        h.type = 'text'; h.hidden = true; h.tabIndex = -1; h.placeholder = ' '; // see time-picker: keeps floating labels honest
        h.name = name; h.value = v; h.disabled = input.disabled;
        hiddenWrap.appendChild(h);
      });
      input.required = wasRequired && values.length === 0;
    };
    const chipButtons = () => [...list.querySelectorAll('.atlas-tag-input__remove')];
    const renderChips = () => {
      list.replaceChildren();
      for (const v of values) {
        const li = document.createElement('li');
        li.className = 'atlas-tag-input__chip';
        li.setAttribute('data-atlas-value', v);
        const t = document.createElement('span');
        t.className = 'atlas-tag-input__text';
        t.textContent = v;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-tag-input__remove';
        b.tabIndex = -1;
        b.disabled = lockedNow();
        b.setAttribute('aria-label', label$2(el, 'remove', 'Remove {value}', { value: v }));
        b.innerHTML = SVG.x; // static constant
        li.append(t, b);
        list.appendChild(li);
      }
      el.toggleAttribute('data-empty', values.length === 0);
    };
    const changed = (source) => {
      renderChips(); syncHidden();
      el.setAttribute('data-atlas-value', values.join(', '));
      emit(el, 'change', { values: [...values], value: values.join(','), source });
      if (name && hiddenWrap.firstChild) fireNative(hiddenWrap.firstChild); else input.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const parseList = (s) => {
      const d = a('delimiters') || ',';
      return s.split(new RegExp(`[${d.replace(/[\]\\^-]/g, '\\$&')}\\n;]`)).map(norm$1).filter(Boolean);
    };
    const reason = (v) => {
      if (a('max') && values.length >= +a('max')) return label$2(el, 'max', 'You can add up to {max} values', { max: a('max') });
      if (a('max-length') && v.length > +a('max-length')) return label$2(el, 'too-long', '{value} is longer than {max} characters', { value: v, max: a('max-length') });
      if (a('type') === 'email' && !EMAIL.test(v)) return label$2(el, 'invalid-email', '{value} is not a valid email address', { value: v });
      if (a('pattern') && !new RegExp(a('pattern')).test(v)) return label$2(el, 'invalid', '{value} is not an accepted value', { value: v });
      if (!customAllowed() && !suggestions.some((s) => s.toLowerCase() === v.toLowerCase())) return label$2(el, 'not-listed', 'Choose {value} from the suggestions', { value: v });
      return '';
    };

    /** Try to add one value. Returns true when the chip list changed or the value was harmlessly ignored. */
    function add(raw, source = 'keyboard', batch = false) {
      const v = norm$1(raw);
      if (!v || lockedNow()) return false;
      if (has(v)) {
        const mode = a('duplicates') || 'reject';
        if (mode === 'allow') ; else if (mode === 'ignore') { announce(label$2(el, 'duplicate', '{value} is already added', { value: v })); return true; } else { setError(label$2(el, 'duplicate', '{value} is already added', { value: v })); emit(el, 'invalid', { value: v, reason: 'duplicate' }); return false; }
      }
      const why = reason(v);
      if (why) { setError(why); emit(el, 'invalid', { value: v, reason: 'rule' }); return false; }
      if (emit(el, 'beforeadd', { value: v }, { cancelable: true }).defaultPrevented) return false;
      values.push(v);
      setError('');
      if (!batch) changed(source);
      emit(el, 'add', { value: v });
      announce(label$2(el, 'added', '{value} added', { value: v }));
      return true;
    }
    function remove(v, source = 'keyboard') {
      const i = values.findIndex((x) => x.toLowerCase() === String(v).toLowerCase());
      if (i < 0 || lockedNow()) return;
      values.splice(i, 1);
      setError('');
      changed(source);
      emit(el, 'remove', { value: v });
      announce(label$2(el, 'removed', '{value} removed', { value: v }));
    }
    const commitText = (source) => {
      const parts = parseList(input.value);
      if (!parts.length) return true;
      let okAll = true;
      const rest = [];
      let added = false;
      for (const p of parts) { if (add(p, source, true)) added = true; else { okAll = false; rest.push(p); } }
      if (added) changed(source);
      input.value = rest.join(', ');
      return okAll;
    };

    // Suggestions popup
    const isOpen = () => pop && !pop.hidden;
    const renderOptions = () => {
      const q = input.value.trim().toLowerCase();
      pop.replaceChildren();
      opts = suggestions.filter((s) => (!q || s.toLowerCase().includes(q)) && (a('duplicates') === 'allow' || !has(s)));
      opts.forEach((s, i) => {
        const li = document.createElement('li');
        li.className = 'atlas-tag-input__option';
        li.id = `${pop.id}-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        li.textContent = s;
        pop.appendChild(li);
      });
      if (!opts.length) { const e = document.createElement('li'); e.className = 'atlas-tag-input__empty'; e.setAttribute('role', 'presentation'); e.textContent = label$2(el, 'no-suggestions', 'No suggestions'); pop.appendChild(e); }
    };
    const setActive = (i) => {
      active = i;
      pop.querySelectorAll('[role="option"]').forEach((o, k) => { o.setAttribute('aria-selected', String(k === i)); });
      const o = pop.querySelectorAll('[role="option"]')[i];
      if (o) { input.setAttribute('aria-activedescendant', o.id); const top = o.offsetTop; if (top < pop.scrollTop) pop.scrollTop = top; else if (top + o.offsetHeight > pop.scrollTop + pop.clientHeight) pop.scrollTop = top + o.offsetHeight - pop.clientHeight; } else input.removeAttribute('aria-activedescendant');
    };
    const show = () => {
      if (!pop || lockedNow()) return;
      renderOptions();
      if (!opts.length && !input.value) return;
      if (pop.hidden) {
        pop.hidden = false;
        if (canPopover) { try { pop.showPopover(); } catch (_) { /* already open */ } }
        input.setAttribute('aria-expanded', 'true');
        emit(el, 'open', { source: 'tag-input' });
      }
      placeFixed(pop, el);
      setActive(-1);
    };
    const hide = (why = 'action') => {
      if (!pop || pop.hidden) return;
      if (canPopover) { try { pop.hidePopover(); } catch (_) { /* not open */ } }
      pop.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
      emit(el, 'close', { reason: why, source: 'tag-input' });
    };

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    const isRtl = () => getComputedStyle(el).direction === 'rtl';

    on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      const delim = (a('delimiters') || ',').includes(e.key) && e.key.length === 1;
      if (e.key === 'Enter') {
        if (isOpen() && active >= 0) { e.preventDefault(); const v = opts[active]; hide(); input.value = ''; add(v, 'suggestion'); return; }
        if (input.value.trim()) { e.preventDefault(); if (commitText('keyboard')) hide(); }
        return;
      }
      if (delim && input.value.trim()) { e.preventDefault(); commitText('keyboard'); hide(); return; }
      if (delim) { e.preventDefault(); return; }
      if (e.key === 'Backspace' && !input.value && values.length && input.selectionStart === 0) {
        e.preventDefault();
        remove(values[values.length - 1], 'keyboard');
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const toStart = (e.key === 'ArrowLeft') !== isRtl();
        if (toStart && input.selectionStart === 0 && input.selectionEnd === 0) { const b = chipButtons(); if (b.length) { e.preventDefault(); b[b.length - 1].focus(); } }
        return;
      }
      if (!pop) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!isOpen()) show(); const n = pop.querySelectorAll('[role="option"]').length; if (n) setActive(Math.min(n - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { if (isOpen()) { e.preventDefault(); setActive(Math.max(0, active - 1)); } }
      else if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); hide('escape'); }
      else if (e.key === 'Tab') hide('blur');
    });
    on(input, 'input', () => { if (pop) { show(); } if (err && !err.hidden) setError(''); });
    on(input, 'blur', () => { if (a('add-on-blur') !== null && input.value.trim()) commitText('blur'); });
    on(input, 'paste', (e) => {
      const text = e.clipboardData && e.clipboardData.getData('text');
      if (!text || !/[,;\n]/.test(text)) return;
      e.preventDefault();
      const before = input.value;
      input.value = before.slice(0, input.selectionStart) + text + before.slice(input.selectionEnd);
      commitText('paste');
    });
    on(list, 'click', (e) => {
      const b = e.target.closest('.atlas-tag-input__remove');
      if (!b) return;
      const all = chipButtons();
      const idx = all.indexOf(b);
      remove(b.closest('li').getAttribute('data-atlas-value'), 'pointer');
      // Pointer goes back to the field; a keyboard activation keeps the caret in the list, on the next chip.
      if (e.detail > 0) input.focus();
      else { const rest = chipButtons(); (rest[idx] || rest[idx - 1] || input).focus(); }
    });
    on(list, 'keydown', (e) => {
      const b = e.target.closest('.atlas-tag-input__remove');
      if (!b) return;
      const all = chipButtons();
      const i = all.indexOf(b);
      const next = (e.key === 'ArrowRight') !== isRtl();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (next) { if (i === all.length - 1) input.focus(); else all[i + 1].focus(); } else if (i > 0) all[i - 1].focus();
      } else if (e.key === 'Home') { e.preventDefault(); all[0].focus(); } else if (e.key === 'End') { e.preventDefault(); input.focus(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const v = b.closest('li').getAttribute('data-atlas-value');
        remove(v, 'keyboard');
        const rest = chipButtons();
        (rest[i] || rest[i - 1] || input).focus();
      }
    });
    on(el, 'pointerdown', (e) => { if (e.target === el || e.target === list || e.target.classList.contains('atlas-tag-input__text') || e.target.classList.contains('atlas-tag-input__chip')) { e.preventDefault(); input.focus(); } });
    if (pop) {
      on(pop, 'pointerdown', (e) => e.preventDefault());
      on(pop, 'click', (e) => { const o = e.target.closest('[role="option"]'); if (o) { hide(); input.value = ''; add(o.textContent, 'suggestion'); input.focus(); } });
      on(pop, 'pointermove', (e) => { const o = e.target.closest('[role="option"]'); if (o) { const i = [...pop.querySelectorAll('[role="option"]')].indexOf(o); if (i !== active) setActive(i); } });
      on(document, 'pointerdown', (e) => { if (isOpen() && !el.contains(e.target)) hide('outside'); });
      on(window, 'resize', () => isOpen() && placeFixed(pop, el));
      on(window, 'scroll', () => isOpen() && placeFixed(pop, el), true);
    }
    const form = el.closest('form');
    const initialValues = () => parseList(a('value') ?? input.value);
    const initial = initialValues();
    if (form) on(form, 'reset', () => setTimeout(() => { values = [...initial]; input.value = ''; setError(''); renderChips(); syncHidden(); }));
    const mo = new MutationObserver(() => { renderChips(); syncHidden(); });
    mo.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });

    values = [];
    const dropped = [];
    for (const v of initial) { if (a('duplicates') === 'allow' || !has(v)) values.push(v); else dropped.push(v); }
    if (dropped.length && a('duplicates') !== 'allow') { setError(label$2(el, 'duplicate', '{value} is already added', { value: dropped[0] })); dropped.forEach((v) => emit(el, 'invalid', { value: v, reason: 'duplicate' })); }
    input.value = '';
    renderChips(); syncHidden();
    el.setAttribute('data-atlas-value', values.join(', '));
    el.atlasTagInput = {
      get values() { return [...values]; },
      add: (v) => add(v, 'api'),
      remove: (v) => remove(v, 'api'),
      clear() { values = []; changed('api'); },
    };
    return () => {
      off.forEach((f) => f());
      mo.disconnect();
      hide('programmatic');
      list.remove(); hiddenWrap.remove(); pop?.remove();
      if (ownErr) err.remove();
      input.value = values.join(', ');
      input.placeholder = placeholder;
      if (name) input.name = name;
      if (hadAutocomplete === null) input.removeAttribute('autocomplete'); else input.setAttribute('autocomplete', hadAutocomplete);
      if (ownErr && input.getAttribute('aria-describedby') === err.id) input.removeAttribute('aria-describedby');
      ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant'].forEach((k) => input.removeAttribute(k));
      delete el.atlasTagInput;
    };
  });
}

// ==========================================================================
// Component: rating (Atlas.extended)
// ==========================================================================
// Rating enhancer. The radio group works without JavaScript; this adds read-only, aria-disabled and invalid sync, clearing and events.
// <div class="atlas-rating" data-atlas-rating [data-atlas-clearable] [data-readonly] [data-invalid]> inside a <fieldset> or div role=radiogroup. Value is the checked radio's value.

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' ', 'PageUp', 'PageDown']);

function init$r(root = document) {
  return enhance('rating', root, '.atlas-rating[data-atlas-rating]', (el) => {
    const inputs = () => [...el.querySelectorAll('input[type="radio"]')];
    const readonly = () => el.hasAttribute('data-readonly');
    const clearable = () => el.hasAttribute('data-atlas-clearable');
    const locked = () => readonly() || el.getAttribute('aria-disabled') === 'true';
    const checked = () => inputs().find((i) => i.checked) || null;
    let was = null; // radio that was checked when the pointer went down
    let lastValue = checked()?.value ?? '';

    // The group is the fieldset or role=radiogroup that holds the rating; a bare root becomes its own radio group.
    const touched = []; // [node, attribute, previous value], restored in reverse on teardown
    const setAttr = (node, name, value) => {
      const prev = node.getAttribute(name);
      if (prev === value) return;
      touched.push([node, name, prev]);
      if (value === null) node.removeAttribute(name); else node.setAttribute(name, value);
    };
    const invalidMarked = new Set(); // radios this enhancer gave aria-invalid, taken back when data-invalid goes
    const syncState = () => {
      const group = el.closest('fieldset, [role="radiogroup"]') || el;
      if (group.tagName === 'FIELDSET' || group === el) setAttr(group, 'role', 'radiogroup');
      setAttr(group, 'aria-readonly', readonly() ? 'true' : null);
      const invalid = el.hasAttribute('data-invalid');
      for (const i of inputs()) {
        if (invalid) {
          if (!i.hasAttribute('aria-invalid')) { i.setAttribute('aria-invalid', 'true'); invalidMarked.add(i); }
        } else if (invalidMarked.has(i)) {
          i.removeAttribute('aria-invalid'); invalidMarked.delete(i);
        }
      }
    };
    syncState();
    const stateObserver = new MutationObserver(syncState);
    stateObserver.observe(el, { attributes: true, attributeFilter: ['data-readonly', 'aria-disabled', 'data-invalid'] });

    // One change path for pointer, keyboard and the API: set the radios, fire the native events, then atlas:change.
    function commit(input, source) {
      const prevRadio = checked();
      const prev = prevRadio?.value ?? '';
      for (const i of inputs()) i.checked = i === input;
      const v = input ? input.value : '';
      if (v === prev) return;
      lastValue = v;
      const target = input || prevRadio;
      if (target) {
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
      emit(el, 'change', { value: v, source });
    }
    function sync(source) {
      const v = checked()?.value ?? '';
      if (v === lastValue) return;
      lastValue = v;
      emit(el, 'change', { value: v, source });
    }
    const onPointerDown = (e) => { was = e.target.closest('label, input') ? checked() : null; };
    const onClick = (e) => {
      const target = e.target.closest('input[type="radio"], label');
      if (!target) return;
      if (locked()) { e.preventDefault(); return; }
      const input = target.matches('input') ? target : (target.control || null);
      if (!input) return;
      // Clicking the checked star again clears the rating. Act on the radio's own click (a label click re-dispatches one),
      // so the value is cleared synchronously and nothing re-checks it afterwards.
      if (clearable() && was && input === was && target.matches('input') && input.checked) {
        was = null; commit(null, 'pointer');
      }
    };
    const onChange = (e) => { if (e.target.matches('input[type="radio"]')) sync('input'); };
    const onKeyDown = (e) => {
      if (!e.target.matches('input[type="radio"]')) return;
      if (locked() && ARROWS.has(e.key)) { e.preventDefault(); return; }
      if (clearable() && !locked() && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); const c = checked(); if (c) commit(null, 'keyboard'); }
    };
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('keydown', onKeyDown);
    el.atlasRating = {
      get value() { return checked()?.value ?? ''; },
      set value(v) { commit(inputs().find((i) => i.value === String(v)) || null, 'api'); },
    };
    return () => {
      stateObserver.disconnect();
      for (const i of invalidMarked) i.removeAttribute('aria-invalid');
      invalidMarked.clear();
      for (let n = touched.length - 1; n >= 0; n -= 1) {
        const [node, name, prev] = touched[n];
        if (prev === null) node.removeAttribute(name); else node.setAttribute(name, prev);
      }
      touched.length = 0;
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('click', onClick);
      el.removeEventListener('change', onChange);
      el.removeEventListener('keydown', onKeyDown);
      delete el.atlasRating;
    };
  });
}
// ==========================================================================
// Component: split-button (Atlas.extended)
// ==========================================================================
// Split button: primary action + menu button. The menu is the Atlas menu (overlays group, popover + roving focus + positioner); this file only
// wires the pair: copies data-variant / data-size to both buttons, sets the menu button's ARIA, opens the menu with Alt+ArrowDown from the action,
// and (data-atlas-remember) turns the last chosen menu item into the primary action.

function init$q(root = document) {
  return enhance('split-button', root, '.atlas-split-button[data-atlas-split-button]', (el) => {
    const action = el.querySelector('.atlas-split-button__action');
    const toggle = el.querySelector('.atlas-split-button__toggle');
    if (!action || !toggle) return undefined;
    for (const b of [action, toggle]) {
      b.classList.add('atlas-button');
      for (const k of ['data-variant', 'data-size']) if (el.hasAttribute(k) && !b.hasAttribute(k)) b.setAttribute(k, el.getAttribute(k));
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    toggle.setAttribute('aria-haspopup', 'menu');
    if (!toggle.hasAttribute('aria-expanded')) toggle.setAttribute('aria-expanded', 'false');
    const menu = (toggle.getAttribute('aria-controls') && document.getElementById(toggle.getAttribute('aria-controls'))) || el.querySelector('[role="menu"]');
    if (menu) {
      if (!menu.id) menu.id = uid('atlas-split-menu');
      if (!toggle.hasAttribute('aria-controls')) toggle.setAttribute('aria-controls', menu.id);
      if (!toggle.hasAttribute('popovertarget') && menu.hasAttribute('popover')) toggle.setAttribute('popovertarget', menu.id);
      if (!menu.hasAttribute('data-atlas-align')) menu.setAttribute('data-atlas-align', 'end');
    }

    const onKey = (e) => {
      if (e.key === 'ArrowDown' && e.altKey && !toggle.disabled && toggle.getAttribute('aria-expanded') !== 'true') { e.preventDefault(); toggle.click(); }
    };
    action.addEventListener('keydown', onKey);
    const onSelect = (e) => {
      const d = e.detail || {};
      if (!el.hasAttribute('data-atlas-remember') || !d.item || d.checked !== undefined) return;
      const text = d.item.querySelector('.atlas-menu__label')?.textContent.trim() || d.item.textContent.trim();
      const labelEl = action.querySelector('.atlas-button__label');
      if (labelEl) labelEl.textContent = text;
      else if (action.querySelector('svg')) {
        for (const n of [...action.childNodes]) if (n.nodeType === 3) n.remove();
        action.appendChild(document.createTextNode(text));
      } else action.textContent = text;
      const v = hook$1(d.item, 'value');
      if (v !== null) action.setAttribute('data-atlas-value', v); else action.removeAttribute('data-atlas-value');
      emit(el, 'change', { value: v ?? text, label: text });
    };
    menu?.addEventListener('atlas:select', onSelect);
    const onAction = () => emit(el, 'action', { value: hook$1(action, 'value') ?? action.textContent.trim() });
    action.addEventListener('click', onAction);
    return () => {
      action.removeEventListener('keydown', onKey);
      action.removeEventListener('click', onAction);
      menu?.removeEventListener('atlas:select', onSelect);
    };
  });
}

// ==========================================================================
// Component: avatar-group (Atlas.extended)
// ==========================================================================
// Avatar group enhancer. The stack works without JavaScript; this adds data-max overflow: members past the limit are hidden and
// replaced by a real-text count ("+3 more members"). Call el.atlasAvatarGroup.update() after adding or removing members.
// <ul class="atlas-avatar-group" aria-label=".." data-atlas-avatar-group data-max="4"> <li>avatar</li> ... </ul>

function init$p(root = document) {
  return enhance('avatar-group', root, '.atlas-avatar-group[data-atlas-avatar-group]', (el) => {
    let more = null;
    let last = null;
    const members = () => [...el.children].filter((li) => li !== more && !li.hasAttribute('data-atlas-avatar-group-more') && !li.querySelector('.atlas-avatar-group__more'));
    function update(source = 'api') {
      const max = parseInt(el.getAttribute('data-max') || '', 10);
      const all = members();
      all.forEach((li) => { li.hidden = false; });
      const hiddenCount = Number.isFinite(max) && max > 0 && all.length > max ? all.length - max : 0;
      if (hiddenCount) all.slice(max).forEach((li) => { li.hidden = true; });
      if (!hiddenCount) { more?.remove(); more = null; }
      else {
        if (!more) {
          more = document.createElement('li');
          more.setAttribute('data-atlas-avatar-group-more', '');
          el.append(more);
        }
        more.innerHTML = '';
        const badge = document.createElement('span');
        badge.className = 'atlas-avatar-group__more';
        badge.append(`+${hiddenCount}`);
        const hint = document.createElement('span');
        hint.className = 'atlas-sr-only';
        hint.textContent = ' ' + label$2(el, 'more', hiddenCount === 1 ? 'more member' : 'more members', { n: hiddenCount });
        badge.append(hint);
        more.append(badge);
        el.append(more); // keep the count last
      }
      const total = all.length;
      if (last !== null && total !== last && source === 'api') {
        announce(label$2(el, 'count', `${total} members`, { n: total }));
      }
      if (last !== total) emit(el, 'change', { total, hidden: hiddenCount, source });
      last = total;
    }
    update('init');
    el.atlasAvatarGroup = { update, get total() { return members().length; }, get hidden() { return members().filter((li) => li.hidden).length; } };
    return () => { delete el.atlasAvatarGroup; };
  });
}

// ==========================================================================
// Component: load-more (pattern enhancer)
// ==========================================================================
// Live progressive-load demo for .atlas-load-more[data-atlas-load-more]: moves the next batch from its
// <template data-atlas-load-more-next> into the list, sets the loading state while it waits, keeps the status
// line announcing progress, focuses the first newly added item, and ends with the exhausted message.
function initLoadMore(root = document) {
  return enhance('load-more', root, '.atlas-load-more[data-atlas-load-more]', (el) => {
    const list = el.querySelector('[data-atlas-load-more-list]');
    const status = el.querySelector('.atlas-load-more__status');
    const btn = el.querySelector('[data-atlas-load-more-button]');
    const tpl = el.querySelector('template[data-atlas-load-more-next]');
    if (!list || !status || !btn || !tpl) return;
    const noun = el.getAttribute('data-noun') || 'items';
    const pageSize = Math.max(1, parseInt(el.getAttribute('data-page-size') || '3', 10) || 3);
    let timer = null;
    let busy = false;
    const remaining = () => tpl.content.querySelectorAll('li').length;
    const total = () => list.querySelectorAll('li').length + remaining();
    function settle() {
      el.removeAttribute('data-state');
      btn.removeAttribute('aria-busy');
      btn.removeAttribute('aria-disabled');
      btn.textContent = 'Load ' + pageSize + ' more';
      busy = false;
      if (!remaining()) {
        el.setAttribute('data-state', 'exhausted');
        btn.hidden = true;
        status.textContent = 'All ' + list.querySelectorAll('li').length + ' ' + noun + ' shown.';
      } else {
        status.textContent = 'Showing ' + list.querySelectorAll('li').length + ' of ' + total() + ' ' + noun;
      }
    }
    function load() {
      if (busy) return;
      if (!remaining()) { settle(); return; }
      busy = true;
      el.setAttribute('data-state', 'loading');
      btn.setAttribute('aria-busy', 'true');
      btn.setAttribute('aria-disabled', 'true');
      btn.textContent = 'Loading';
      status.textContent = 'Loading the next ' + pageSize + ' ' + noun + '…';
      timer = setTimeout(() => {
        timer = null;
        const firstNew = tpl.content.querySelector('li');
        for (let i = 0; i < pageSize && tpl.content.querySelector('li'); i += 1) list.append(tpl.content.querySelector('li'));
        settle();
        const items = list.querySelectorAll('li');
        items.forEach((li) => li.removeAttribute('tabindex'));
        if (firstNew) { firstNew.setAttribute('tabindex', '-1'); firstNew.focus(); }
      }, 300);
    }
    btn.addEventListener('click', load);
    return () => { clearTimeout(timer); btn.removeEventListener('click', load); };
  });
}
// ==========================================================================
// Component: meter (Atlas.extended)
// ==========================================================================
// Meter enhancer. The native <meter> works without JavaScript; this keeps the text value and status word in step with it,
// sets data-status on the root (optimum | suboptimum | poor, from the HTML low/high/optimum rules) and announces status changes.
// <div class="atlas-meter" data-atlas-meter> ... <meter class="atlas-meter__bar" ...> ... <span class="atlas-meter__value"> <span class="atlas-meter__status"> </div>
// Optional: data-atlas-format="percent" (default shows the raw value), data-atlas-announce (polite announcement when the status changes).

const num$3 = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };

/** HTML meter algorithm: which region the value sits in. */
function statusOf({ min, max, low, high, optimum, value }) {
  const region = (x) => (x < low ? 0 : x > high ? 2 : 1);
  const o = region(optimum); const v = region(value);
  if (o === v) return 'optimum';
  return Math.abs(o - v) === 1 ? 'suboptimum' : 'poor';
}

function init$o(root = document) {
  return enhance('meter', root, '.atlas-meter[data-atlas-meter]', (el) => {
    const bar = el.querySelector('.atlas-meter__bar');
    if (!bar) return undefined;
    const native = bar.tagName === 'METER';
    const valueEl = el.querySelector('.atlas-meter__value');
    const statusEl = el.querySelector('.atlas-meter__status');
    const fixed = el.hasAttribute('data-tone') || el.hasAttribute('data-series');
    let lastStatus = null;
    const read = () => {
      const g = (a, n, d) => num$3(native ? bar[n] : bar.getAttribute(a), d);
      const min = g('aria-valuemin', 'min', 0); const max = g('aria-valuemax', 'max', 100);
      const value = Math.min(max, Math.max(min, g('aria-valuenow', 'value', 0)));
      const low = num$3(bar.getAttribute(native ? 'low' : 'data-low'), min);
      const high = num$3(bar.getAttribute(native ? 'high' : 'data-high'), max);
      const optimum = num$3(bar.getAttribute(native ? 'optimum' : 'data-optimum'), (min + max) / 2);
      return { min, max, value, low: Math.max(min, low), high: Math.min(max, Math.max(low, high)), optimum };
    };
    const words = () => ({
      optimum: label$2(el, 'optimum', 'Good'), suboptimum: label$2(el, 'suboptimum', 'Fair'), poor: label$2(el, 'poor', 'Critical'),
    });
    function sync(source = 'init') {
      const m = read();
      const status = statusOf(m);
      if (!fixed) el.setAttribute('data-status', status);
      if (!native) {
        bar.style.setProperty('--atlas-meter-ratio', String(m.max > m.min ? (m.value - m.min) / (m.max - m.min) : 0));
      }
      const fmt = el.getAttribute('data-atlas-format');
      const shown = fmt === 'percent' ? `${Math.round(m.max > m.min ? ((m.value - m.min) / (m.max - m.min)) * 100 : 0)}%` : String(m.value);
      if (valueEl && source !== 'init') valueEl.textContent = shown;
      if (valueEl && source === 'init' && !valueEl.textContent.trim()) valueEl.textContent = shown;
      const word = fixed ? null : words()[status];
      if (statusEl && word && (source !== 'init' || !statusEl.textContent.trim())) statusEl.textContent = word;
      if (!native && !bar.hasAttribute('aria-valuetext')) bar.setAttribute('aria-valuetext', word ? `${shown}, ${word}` : shown);
      if (!native && source !== 'init') bar.setAttribute('aria-valuetext', word ? `${shown}, ${word}` : shown);
      if (lastStatus !== null && status !== lastStatus && el.hasAttribute('data-atlas-announce') && !fixed) {
        const name = (bar.labels && bar.labels[0]?.textContent) || bar.getAttribute('aria-label') || '';
        announce(`${name} ${shown}, ${word}`.trim());
      }
      if (status !== lastStatus && lastStatus !== null) emit(el, 'change', { value: m.value, status, source });
      lastStatus = status;
    }
    sync('init');
    // Native meter has no change event: observe attribute changes (and value set through the API).
    const mo = new MutationObserver(() => sync('attribute'));
    mo.observe(bar, { attributes: true, attributeFilter: ['value', 'min', 'max', 'low', 'high', 'optimum', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'data-low', 'data-high', 'data-optimum'] });
    el.atlasMeter = {
      get value() { return read().value; },
      set value(v) { const next = Number(v); if (Number.isFinite(next)) bar.setAttribute(native ? 'value' : 'aria-valuenow', String(next)); },
      get status() { return statusOf(read()); },
    };
    return () => { mo.disconnect(); delete el.atlasMeter; };
  });
}

// ==========================================================================
// Component: progress-circle (Atlas.extended)
// ==========================================================================
// Progress circle enhancer. The ring is drawn from CSS and aria-valuenow, so it works without JavaScript; this adds a value API that keeps
// aria-valuenow, --atlas-progress-value and the centre label together, and announces milestones and completion (polite).
// <div class="atlas-progress-circle" role="progressbar" data-atlas-progress-circle [data-atlas-announce] ...>

function init$n(root = document) {
  return enhance('progress-circle', root, '.atlas-progress-circle[data-atlas-progress-circle]', (el) => {
    const labelEl = el.querySelector('.atlas-progress-circle__label');
    const min = () => parseFloat(el.getAttribute('aria-valuemin') ?? '0') || 0;
    const max = () => parseFloat(el.getAttribute('aria-valuemax') ?? '100') || 100;
    const pct = (v) => { const span = max() - min(); return span > 0 ? Math.round(((v - min()) / span) * 100) : 0; };
    let lastBand = null;
    const read = () => {
      if (!el.hasAttribute('aria-valuenow')) return null;
      const n = parseFloat(el.getAttribute('aria-valuenow'));
      return Number.isFinite(n) ? n : null; // a hand-written NaN in the markup reads as no value, not as NaN
    };
    function set(v, source = 'api') {
      if (v === null || v === undefined || v === '') {
        el.removeAttribute('aria-valuenow'); el.style.removeProperty('--atlas-progress-value'); el.removeAttribute('aria-valuetext');
        if (labelEl) labelEl.textContent = label$2(el, 'loading', 'Loading');
        emit(el, 'change', { value: null, source });
        return;
      }
      const raw = Number(v);
      if (!Number.isFinite(raw)) return; // refuse anything that is not a number rather than write NaN into aria and the ring
      const n = Math.min(max(), Math.max(min(), raw));
      const p = pct(n);
      el.setAttribute('aria-valuenow', String(n));
      el.style.setProperty('--atlas-progress-value', String(p));
      if (labelEl) labelEl.textContent = `${p}%`;
      if (p >= 100) el.setAttribute('data-complete', ''); else el.removeAttribute('data-complete');
      emit(el, 'change', { value: n, percent: p, source });
      if (el.hasAttribute('data-atlas-announce')) {
        const band = p >= 100 ? 'done' : Math.floor(p / 25);
        if (lastBand !== null && band !== lastBand) {
          const name = el.getAttribute('aria-label') || '';
          announce(p >= 100 ? label$2(el, 'complete', '{name} complete', { name }) : label$2(el, 'percent', '{name} {p}%', { name, p }));
        }
        lastBand = band;
      }
    }
    const p0 = read();
    if (p0 !== null) { const p = pct(p0); lastBand = p >= 100 ? 'done' : Math.floor(p / 25); if (!el.style.getPropertyValue('--atlas-progress-value')) el.style.setProperty('--atlas-progress-value', String(p)); }
    el.atlasProgressCircle = { get value() { return read(); }, set value(v) { set(v); } };
    return () => { delete el.atlasProgressCircle; };
  });
}

// ==========================================================================
// Component: kbd (Atlas.extended)
// ==========================================================================
// kbd: platform-aware key display. Static <kbd class="atlas-kbd">Esc</kbd> needs no JS.
// With JS: <kbd class="atlas-kbd" data-atlas-key="mod"> or <span class="atlas-kbd-group" data-atlas-combo="mod+shift+p"> is
// rendered with the symbols of the reader's platform (data-atlas-platform="mac|windows|auto" on the element or any ancestor).
// A glyph (command, option, arrows) always gets a visually hidden full name so screen readers say a word, not a symbol.

const APPLE = /mac|iphone|ipad|ipod/i;
function detectPlatform() {
  if (typeof navigator === 'undefined') return 'other';
  const p = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return APPLE.test(p) ? 'mac' : 'other';
}

// name: [mac glyph or text, other text, mac spoken name, other spoken name]
const KEYS = {
  mod: ['⌘', 'Ctrl', 'Command', 'Control'],
  ctrl: ['⌃', 'Ctrl', 'Control', 'Control'],
  alt: ['⌥', 'Alt', 'Option', 'Alt'],
  option: ['⌥', 'Alt', 'Option', 'Alt'],
  shift: ['⇧', 'Shift', 'Shift', 'Shift'],
  meta: ['⌘', 'Win', 'Command', 'Windows'],
  enter: ['↵', '↵', 'Enter', 'Enter'],
  backspace: ['⌫', 'Backspace', 'Delete', 'Backspace'],
  delete: ['⌦', 'Del', 'Forward delete', 'Delete'],
  esc: ['Esc', 'Esc', 'Escape', 'Escape'],
  tab: ['⇥', 'Tab', 'Tab', 'Tab'],
  space: ['␣', 'Space', 'Space', 'Space'],
  up: ['↑', '↑', 'Up arrow', 'Up arrow'],
  down: ['↓', '↓', 'Down arrow', 'Down arrow'],
  left: ['←', '←', 'Left arrow', 'Left arrow'],
  right: ['→', '→', 'Right arrow', 'Right arrow'],
  pageup: ['⇞', 'PgUp', 'Page up', 'Page up'],
  pagedown: ['⇟', 'PgDn', 'Page down', 'Page down'],
  home: ['↖', 'Home', 'Home', 'Home'],
  end: ['↘', 'End', 'End', 'End'],
};
const GLYPH = /^[^A-Za-z0-9]/;

function platformOf(el) {
  const v = el.closest('[data-atlas-platform]')?.getAttribute('data-atlas-platform');
  return v === 'mac' ? 'mac' : v === 'windows' || v === 'other' ? 'other' : detectPlatform();
}

/** Visible and spoken text for one key name on a platform. */
function keyText(name, platform = detectPlatform()) {
  const def = KEYS[String(name).toLowerCase()];
  if (def) return platform === 'mac' ? { visible: def[0], spoken: def[2] } : { visible: def[1], spoken: def[3] };
  const text = name.length === 1 ? name.toUpperCase() : name;
  return { visible: text, spoken: text };
}

function fill(el, name, platform) {
  const { visible, spoken } = keyText(name, platform);
  el.textContent = '';
  if (visible !== spoken && GLYPH.test(visible)) {
    const sym = document.createElement('span');
    sym.className = 'atlas-kbd__sym'; sym.setAttribute('aria-hidden', 'true'); sym.textContent = visible;
    const sr = document.createElement('span');
    sr.className = 'atlas-visually-hidden'; sr.textContent = spoken;
    el.append(sym, sr);
  } else el.textContent = visible;
  el.setAttribute('data-atlas-resolved', platform);
}

/** Build a group element for "mod+shift+p" (used by the enhancer; also handy in scripts). */
function buildCombo(combo, { platform = detectPlatform(), size, variant } = {}) {
  const group = document.createElement('span');
  group.className = 'atlas-kbd-group';
  group.setAttribute('data-atlas-combo', combo);
  renderCombo(group, combo, platform, size, variant);
  return group;
}

function renderCombo(group, combo, platform, size, variant) {
  group.textContent = '';
  const keys = combo.split('+').map((k) => k.trim()).filter(Boolean);
  keys.forEach((k, i) => {
    if (i) {
      const sep = document.createElement('span');
      sep.className = 'atlas-kbd-group__sep'; sep.textContent = '+';
      group.append(sep);
    }
    const kbd = document.createElement('kbd');
    kbd.className = 'atlas-kbd';
    if (size) kbd.setAttribute('data-size', size);
    if (variant) kbd.setAttribute('data-variant', variant);
    fill(kbd, k, platform);
    group.append(kbd);
  });
  if (!group.hasAttribute('data-sep') && platform === 'mac') group.setAttribute('data-sep', 'none');
  group.setAttribute('data-atlas-resolved', platform);
}

const init$m = enhancer('.atlas-kbd[data-atlas-key], .atlas-kbd-group[data-atlas-combo]', (el) => {
  const original = el.innerHTML;
  const hadSep = el.hasAttribute('data-sep');
  const platform = platformOf(el);
  if (el.hasAttribute('data-atlas-combo')) {
    renderCombo(el, el.getAttribute('data-atlas-combo'), platform, el.getAttribute('data-size'), el.getAttribute('data-variant'));
  } else fill(el, el.getAttribute('data-atlas-key'), platform);
  return () => {
    el.innerHTML = original;
    el.removeAttribute('data-atlas-resolved');
    if (!hadSep) el.removeAttribute('data-sep');
  };
});

var kbd = /*#__PURE__*/Object.freeze({
__proto__: null,
buildCombo: buildCombo,
detectPlatform: detectPlatform,
init: init$m,
keyText: keyText,
platformOf: platformOf
});

// ==========================================================================
// Component: fab (Atlas.extended)
// ==========================================================================
// fab: floating action button. Native <button>; this adds a tooltip for icon-only buttons and optional collapse-on-scroll
// for extended ones. Icon-only buttons must have aria-label (the enhancer warns when the name is missing).

const SIDE = { end: 'inline-start', start: 'inline-end', center: 'block-start' };

const init$l = enhancer('.atlas-fab', (fab) => {
  const d = disposer();
  if (fab.tagName === 'BUTTON' && !fab.hasAttribute('type')) fab.setAttribute('type', 'button');
  const extended = fab.hasAttribute('data-extended');
  const name = (fab.getAttribute('aria-label') || fab.textContent || '').trim();
  if (!name && !fab.hasAttribute('aria-labelledby')) console.warn('[atlas] fab needs an accessible name (aria-label for icon-only)', fab);

  // Tooltip for icon-only FABs (also when collapsed). Opt out with data-atlas-tooltip-off.
  let tip = null;
  const text = hook(fab, 'tip') || fab.getAttribute('aria-label');
  if (!extended && text && !hasHook(fab, 'tooltip-off') && !fab.hasAttribute('data-atlas-tooltip') && !fab.hasAttribute('aria-describedby')) {
    tip = document.createElement('div');
    tip.className = 'atlas-tooltip';
    tip.id = uid('atlas-fab-tip');
    tip.setAttribute('popover', 'manual');
    tip.setAttribute('role', 'tooltip');
    tip.setAttribute('data-atlas-placement', SIDE[fab.getAttribute('data-position')] || 'block-start');
    tip.textContent = text;
    fab.after(tip);
    fab.setAttribute('data-atlas-tooltip', tip.id);
    const stopTip = init$T(tip);
    // The name already says the same thing: do not announce it twice.
    if (text === fab.getAttribute('aria-label')) {
      const ids = (fab.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== tip.id);
      if (ids.length) fab.setAttribute('aria-describedby', ids.join(' ')); else fab.removeAttribute('aria-describedby');
    }
    d.add(() => { stopTip(); tip.remove(); fab.removeAttribute('data-atlas-tooltip'); });
  }

  // Collapse on scroll: extended FAB shrinks to its icon while the user scrolls down, expands on scroll up or at the top.
  const spec = hook(fab, 'collapse-on-scroll');
  if (extended && spec !== null) {
    const scroller = spec && spec !== 'true' ? document.querySelector(spec) : null;
    const target = scroller || window;
    const pos = () => (scroller ? scroller.scrollTop : window.scrollY);
    let last = pos();
    const set = (c) => {
      if (fab.hasAttribute('data-collapsed') === c) return;
      fab.toggleAttribute('data-collapsed', c);
      emit(fab, 'collapse', { collapsed: c });
    };
    d.listen(target, 'scroll', () => {
      const y = pos(); const dy = y - last;
      if (y < 16) set(false); else if (dy > 8) set(true); else if (dy < -8) set(false);
      if (Math.abs(dy) > 8) last = y;
    }, { passive: true });
    d.add(() => fab.removeAttribute('data-collapsed'));
  }
  return d.run;
});

// ==========================================================================
// Component: bottom-navigation (Atlas.extended)
// ==========================================================================
// bottom-navigation: a <nav> of 3 to 5 destinations. Links and Tab work without JS.
// This adds: aria-current follows the activated item, atlas:select, a destination-count warning, and
// data-atlas-current="auto" (mark the link that matches the current URL on load).

const ITEM$3 = '.atlas-bottom-nav__item';

const init$k = enhancer('.atlas-bottom-nav', (nav) => {
  const d = disposer();
  const items = () => [...nav.querySelectorAll(ITEM$3)];
  const n = items().length;
  if (n < 3 || n > 5) console.warn(`[atlas] bottom-navigation has ${n} destinations; use 3 to 5`, nav);
  if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) console.warn('[atlas] bottom-navigation needs aria-label (it is a navigation landmark)', nav);

  const setCurrent = (item) => {
    for (const i of items()) { if (i === item) i.setAttribute('aria-current', i.getAttribute('data-atlas-current-value') || 'page'); else i.removeAttribute('aria-current'); }
  };
  if (hook(nav, 'current') === 'auto') {
    const here = new URL(location.href);
    const hit = items().find((i) => i.tagName === 'A' && i.href && (() => { const u = new URL(i.href, location.href); return u.pathname === here.pathname && (u.hash === '' || u.hash === here.hash); })());
    if (hit) setCurrent(hit);
  }

  d.listen(nav, 'click', (e) => {
    const item = e.target.closest(ITEM$3);
    if (!item || !nav.contains(item)) return;
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (hook(nav, 'select') === 'off') return;
    setCurrent(item);
    emit(nav, 'select', { value: hook(item, 'value') ?? item.getAttribute('href') ?? item.textContent.trim(), item, source: nav.id || null });
  });
  return d.run;
});

// ==========================================================================
// Component: menubar (Atlas.extended)
// ==========================================================================
// Menubar (APG): one tab stop (roving tabindex), arrows move between triggers, each trigger opens an .atlas-menu popover.
// The dropdown menus themselves are enhanced by the menu component in atlas.js (Up/Down, Home/End, typeahead, submenus, Escape).
// This adds: bar navigation, switching menus with Left/Right while one is open (RTL aware), hover switching, atlas:select for plain items.

const ITEM$2 = '.atlas-menubar__item';

const init$j = enhancer('.atlas-menubar[role="menubar"]', (bar) => {
  const d = disposer();
  const items = () => [...bar.querySelectorAll(ITEM$2)].filter((i) => i.closest('.atlas-menubar') === bar);
  const menuOf = (item) => (item.hasAttribute('aria-controls') ? document.getElementById(item.getAttribute('aria-controls')) : null);
  const openItem = () => items().find((i) => { const m = menuOf(i); return m && isOpen(m); });
  if (!bar.hasAttribute('aria-label') && !bar.hasAttribute('aria-labelledby')) console.warn('[atlas] menubar needs aria-label', bar);

  for (const i of items()) {
    if (!i.hasAttribute('role')) i.setAttribute('role', 'menuitem');
    if (menuOf(i)) i.setAttribute('aria-haspopup', 'menu');
  }
  let active = items().find((i) => i.getAttribute('tabindex') === '0') || items()[0];
  roving(items(), active);

  /** Focus another bar item; keep a menu open across the move when one was open. */
  const go = (to, { keepOpen = false } = {}) => {
    if (!to) return;
    const cur = openItem();
    if (keepOpen && cur === to) return; // a single menu: nothing to switch to
    active = to; roving(items(), to);
    if (cur && cur !== to) { const m = menuOf(cur); m._atlasSkipRestore = true; hidePop(m); }
    to.focus();
    const m = menuOf(to);
    if (keepOpen && cur && m) showPop(m);
  };

  const find = typeahead();
  d.listen(bar, 'focusin', (e) => {
    const t = e.target.closest?.(ITEM$2);
    if (t && items().includes(t)) { active = t; roving(items(), t); }
  });

  d.listen(bar, 'keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const { next, prev } = inlineKeys(bar);
    const list = items();
    const menu = e.target.closest?.('[role="menu"]');
    if (menu && bar.contains(menu)) {
      // Focus is inside an open menu. the menu component already used the keys it owns (submenu open and close call preventDefault).
      if (e.key !== next && e.key !== prev) return;
      let top = menu; while (top.parentElement?.closest('[role="menu"]')) top = top.parentElement.closest('[role="menu"]');
      const trigger = list.find((i) => menuOf(i) === top);
      if (!trigger) return;
      e.preventDefault();
      const i = list.indexOf(trigger);
      const step = e.key === next ? 1 : -1;
      go(list[(i + step + list.length) % list.length], { keepOpen: true });
      return;
    }
    const item = e.target.closest?.(ITEM$2);
    const i = list.indexOf(item);
    if (i < 0) return;
    let to = null;
    if (e.key === next) to = list[(i + 1) % list.length];
    else if (e.key === prev) to = list[(i - 1 + list.length) % list.length];
    else if (e.key === 'Home') to = list[0];
    else if (e.key === 'End') to = list[list.length - 1];
    else { to = find(e, list, item); if (!to) return; }
    e.preventDefault();
    go(to, { keepOpen: !!openItem() });
  });

  // Hover switching (mouse only): while a menu is open, pointing at another trigger opens that one.
  d.listen(bar, 'pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest?.(ITEM$2);
    if (!t || t === openItem() || !items().includes(t) || !openItem()) return;
    go(t, { keepOpen: true });
  });

  d.listen(bar, 'click', (e) => {
    const t = e.target.closest?.(ITEM$2);
    if (!t || !items().includes(t) || menuOf(t)) return;
    if (t.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    emit(bar, 'select', { value: hook(t, 'value') ?? t.textContent.trim(), item: t, source: bar.id || null });
  });
  return d.run;
});

// ==========================================================================
// Component: hover-card (Atlas.extended)
// ==========================================================================
// Hover card: a rich, non-modal preview on a manual popover. WCAG 1.4.13:
//   dismissible (Escape closes it without moving focus), hoverable (the pointer may enter the card),
//   persistent (stays until the pointer leaves trigger and card, focus leaves both, or Escape).
// Opens on pointer hover (after a delay) and on keyboard focus (focus-visible). Touch never opens it: the trigger link is the alternative.
// The card sits right after its trigger in the DOM, so Tab from the trigger moves into the card. It never traps focus.

let current = null;
const OPEN_DELAY = 500;
const CLOSE_DELAY = 250;
const num$2 = (el, name, fallback) => { const v = Number(hook(el, name)); return Number.isFinite(v) && hook(el, name) !== null ? v : fallback; };

const init$i = enhancer('.atlas-hover-card', (el) => {
  const d = disposer();
  el.id ||= uid('atlas-hover-card');
  if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
  if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
  const id = cssEscape(el.id);
  const triggers = [...document.querySelectorAll(`[data-atlas-hover-card="${id}"]`)];
  if (!triggers.length) return undefined;
  if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
    const title = el.querySelector('.atlas-hover-card__title');
    if (title) { title.id ||= uid('atlas-hover-card-title'); el.setAttribute('aria-labelledby', title.id); }
    else el.setAttribute('aria-label', triggers[0].textContent.trim() || 'Preview');
  }
  let openTimer = 0; let closeTimer = 0; let stop = null; let active = null;

  const show = (trigger) => {
    clearTimeout(openTimer); clearTimeout(closeTimer);
    if (current && current !== api) current.hide('programmatic');
    if (isOpen(el) && active === trigger) return;
    active = trigger;
    showPop(el);
    stop?.(); stop = autoPlace(trigger, el, { side: hook(el, 'placement') || 'block-end', align: hook(el, 'align') || 'start', offset: 8 });
    triggers.forEach((t) => t.setAttribute('aria-expanded', String(t === trigger)));
    current = api;
    emit(el, 'open', { source: trigger.id || null });
  };
  const hide = (reason = 'programmatic') => {
    clearTimeout(openTimer); clearTimeout(closeTimer);
    if (!isOpen(el)) return;
    stop?.(); stop = null;
    hidePop(el);
    triggers.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    if (current === api) current = null;
    emit(el, 'close', { reason, source: active?.id || null });
  };
  const api = { hide };
  const openSoon = (t, ms) => { clearTimeout(closeTimer); clearTimeout(openTimer); openTimer = setTimeout(() => show(t), ms); };
  const closeSoon = (reason) => { clearTimeout(openTimer); clearTimeout(closeTimer); closeTimer = setTimeout(() => hide(reason), num$2(el, 'close-delay', CLOSE_DELAY)); };
  const focusIn = (n) => n && (el.contains(n) || triggers.some((t) => t.contains(n)));
  const keyboardFocus = () => { const a = document.activeElement; return !!a && focusIn(a) && a.matches(':focus-visible'); };

  for (const t of triggers) {
    t.setAttribute('aria-expanded', 'false');
    d.listen(t, 'pointerenter', (e) => { if (e.pointerType === 'touch') return; openSoon(t, num$2(el, 'open-delay', OPEN_DELAY)); });
    d.listen(t, 'pointerleave', () => { if (!keyboardFocus()) closeSoon('pointer'); });
    d.listen(t, 'focusin', () => { if (t.matches(':focus-visible')) show(t); });
    d.listen(t, 'focusout', (e) => { if (!focusIn(e.relatedTarget)) closeSoon('blur'); });
  }
  // Hoverable and persistent: pointer or focus inside the card keeps it open.
  d.listen(el, 'pointerenter', () => { clearTimeout(closeTimer); });
  d.listen(el, 'pointerleave', () => { if (!keyboardFocus()) closeSoon('pointer'); });
  d.listen(el, 'focusin', () => clearTimeout(closeTimer));
  d.listen(el, 'focusout', (e) => { if (!focusIn(e.relatedTarget)) closeSoon('blur'); });
  // Dismissible: Escape closes it, focus stays where it is, and an enclosing dialog does not also close.
  d.listen(document, 'keydown', (e) => {
    if (e.key === 'Escape' && isOpen(el)) { e.preventDefault(); e.stopPropagation(); hide('escape'); }
  }, true);
  d.listen(document, 'pointerdown', (e) => {
    if (isOpen(el) && !el.contains(e.target) && !triggers.some((t) => t.contains(e.target))) hide('outside');
  }, true);
  d.add(() => { hide(); triggers.forEach((t) => t.removeAttribute('aria-expanded')); });
  return d.run;
});

// ==========================================================================
// Component: command-palette (Atlas.extended)
// ==========================================================================
// Command palette: native <dialog> (showModal) with a search input (role=combobox) and a listbox of commands.
// Focus never leaves the input; the active option is exposed with aria-activedescendant. Opt-in global hotkey: data-atlas-hotkey="mod+k".
// Filtering is client side by default (label plus data-atlas-keywords); data-atlas-filter="none" leaves filtering to you (listen to atlas:input).

const openCommandPalette = (dialog, opener = document.activeElement) => openDialog$1(dialog, opener);
const closeCommandPalette = (dialog) => closeDialog$1(dialog, 'programmatic');

const norm = (s) => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** 0 = no match. Every word must occur; earlier and word-start matches rank higher. */
function score(query, haystack) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const hay = norm(haystack);
  let total = 0;
  for (const w of words) {
    const i = hay.indexOf(w);
    if (i < 0) return 0;
    total += i === 0 ? 3 : /[\s\-_/.]/.test(hay[i - 1]) ? 2 : 1;
  }
  return total;
}

function parseHotkey(spec) {
  const parts = spec.toLowerCase().split('+').map((p) => p.trim()).filter(Boolean);
  const key = parts.pop();
  const mods = new Set(parts);
  return (e) => {
    const mod = mods.has('mod') ? (e.ctrlKey || e.metaKey) : (mods.has('ctrl') === e.ctrlKey && mods.has('meta') === e.metaKey);
    return mod && mods.has('shift') === e.shiftKey && mods.has('alt') === e.altKey && e.key.toLowerCase() === key;
  };
}
const editable = (t) => !!t?.closest?.('input, textarea, select, [contenteditable="true"]');

const init$h = enhancer('dialog.atlas-command-palette', (dlg) => {
  const d = disposer();
  dlg.id ||= uid('atlas-command-palette');
  const input = dlg.querySelector('.atlas-command-palette__input');
  const list = dlg.querySelector('.atlas-command-palette__list');
  if (!input || !list) { console.warn('[atlas] command-palette needs .atlas-command-palette__input and __list', dlg); return undefined; }
  if (!dlg.hasAttribute('aria-label') && !dlg.hasAttribute('aria-labelledby')) dlg.setAttribute('aria-label', 'Command palette');
  d.add(setupDialog(dlg, { initialFocus: () => input }));

  list.id ||= uid('atlas-command-palette-list');
  list.setAttribute('role', 'listbox');
  if (!list.hasAttribute('aria-label') && !list.hasAttribute('aria-labelledby')) list.setAttribute('aria-label', 'Results');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-haspopup', 'listbox');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('spellcheck', 'false');
  const empty = dlg.querySelector('.atlas-command-palette__empty');
  const queryEl = dlg.querySelector('[data-atlas-query]');
  let status = dlg.querySelector('.atlas-command-palette__status');
  if (!status) {
    status = document.createElement('div');
    status.className = 'atlas-command-palette__status atlas-visually-hidden';
    status.setAttribute('role', 'status');
    dlg.append(status);
  }

  const text = (key, fallback, vars = {}) => {
    let s = dlg.getAttribute(`data-atlas-label-${key}`) ?? fallback;
    for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
  const options = () => [...list.querySelectorAll('[role="option"]')];
  const usable = () => options().filter((o) => !o.hidden && o.getAttribute('aria-disabled') !== 'true');
  const filtering = () => hook(dlg, 'filter') !== 'none';
  let active = null;

  const prepare = () => {
    for (const o of options()) {
      o.id ||= uid('atlas-command');
      if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
    }
    list.querySelectorAll('[role="group"]').forEach((g) => {
      const label = g.querySelector('.atlas-command-palette__group-label');
      if (label && !g.hasAttribute('aria-labelledby') && !g.hasAttribute('aria-label')) { label.id ||= uid('atlas-command-group'); g.setAttribute('aria-labelledby', label.id); }
    });
  };
  const setActive = (o) => {
    if (active && active !== o) active.setAttribute('aria-selected', 'false');
    active = o || null;
    if (!active) { input.removeAttribute('aria-activedescendant'); return; }
    active.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', active.id);
    active.scrollIntoView({ block: 'nearest' });
  };

  let timer = 0;
  const announceCount = (n) => {
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = n ? text(n === 1 ? 'result' : 'results', n === 1 ? '1 result' : '{n} results', { n }) : text('none', 'No results'); }, 150);
  };
  const apply = (q, { say = true } = {}) => {
    prepare();
    let n = 0;
    for (const o of options()) {
      const hay = `${o.querySelector('.atlas-command-palette__label')?.textContent ?? o.textContent} ${o.getAttribute('data-atlas-keywords') ?? ''}`;
      const ok = !filtering() || score(q, hay) > 0;
      o.hidden = !ok;
      if (ok) n++;
    }
    list.querySelectorAll('[role="group"]').forEach((g) => { g.hidden = ![...g.querySelectorAll('[role="option"]')].some((o) => !o.hidden); });
    list.hidden = n === 0;
    if (empty) empty.hidden = n !== 0;
    if (queryEl) queryEl.textContent = q.trim();
    input.setAttribute('aria-expanded', String(n > 0));
    setActive(usable()[0] || null);
    if (say) announceCount(n);
  };

  const move = (delta) => {
    const u = usable(); if (!u.length) return;
    const i = u.indexOf(active);
    setActive(u[(i + delta + u.length) % u.length]);
  };
  const run = (o) => {
    if (!o || o.getAttribute('aria-disabled') === 'true') return;
    const detail = { value: hook(o, 'value') ?? o.querySelector('.atlas-command-palette__label')?.textContent.trim() ?? o.textContent.trim(), item: o, query: input.value, source: dlg.id };
    if (!hasHook(o, 'keep-open')) closeDialog$1(dlg, 'action');
    emit(dlg, 'select', detail);
    const href = hook(o, 'href');
    if (href) location.href = href;
  };

  d.listen(input, 'input', () => { emit(dlg, 'input', { query: input.value, source: dlg.id }); apply(input.value); });
  d.listen(input, 'keydown', (e) => {
    if (e.isComposing) return;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); move(1); break;
      case 'ArrowUp': e.preventDefault(); move(-1); break;
      case 'PageDown': e.preventDefault(); move(5); break;
      case 'PageUp': e.preventDefault(); move(-5); break;
      case 'Enter': e.preventDefault(); run(active); break;
    }
  });
  d.listen(list, 'mousedown', (e) => { if (e.target.closest('[role="option"]')) e.preventDefault(); }); // keep focus in the input
  d.listen(list, 'pointermove', (e) => {
    const o = e.target.closest?.('[role="option"]');
    if (o && e.pointerType === 'mouse' && o !== active && !o.hidden && o.getAttribute('aria-disabled') !== 'true') setActive(o);
  });
  d.listen(list, 'click', (e) => { const o = e.target.closest('[role="option"]'); if (o) run(o); });

  // Fresh state on every open (data-atlas-keep-query keeps the previous search).
  d.listen(dlg, 'atlas:open', () => {
    if (!hasHook(dlg, 'keep-query')) input.value = '';
    apply(input.value, { say: false });
    status.textContent = '';
    input.focus();
  });
  // Items added later (async results) are picked up.
  const mo = new MutationObserver(() => { prepare(); if (!active || !active.isConnected || active.hidden) setActive(usable()[0] || null); });
  mo.observe(list, { childList: true, subtree: true });
  d.add(() => mo.disconnect());

  // Opt-in global hotkey, e.g. data-atlas-hotkey="mod+k".
  const hot = hook(dlg, 'hotkey');
  if (hot) {
    const match = parseHotkey(hot);
    const bare = !/\+/.test(hot);
    d.listen(document, 'keydown', (e) => {
      if (e.defaultPrevented || e.isComposing || !match(e)) return;
      if (bare && editable(e.target)) return;
      const other = document.querySelector('dialog:modal');
      if (other && other !== dlg) return;
      e.preventDefault();
      if (dlg.open) closeDialog$1(dlg, 'action'); else openDialog$1(dlg, document.activeElement);
    });
  }
  prepare();
  apply(input.value, { say: false });
  d.add(() => clearTimeout(timer));
  return d.run;
});

var commandPalette = /*#__PURE__*/Object.freeze({
__proto__: null,
closeCommandPalette: closeCommandPalette,
init: init$h,
openCommandPalette: openCommandPalette,
score: score
});

// ==========================================================================
// Component: toc (Atlas.extended)
// ==========================================================================
// toc (on this page): scrollspy with IntersectionObserver marks the link of the section being read with aria-current="location".
// Links are native in-page anchors, so hash navigation works without JS. This adds the spy, optional generation from headings
// (data-atlas-toc-for="#article", data-atlas-levels="2,3"), and the collapse behind <details> below 64rem.

const LINK = '.atlas-toc__link';

function generate(nav, scope, levels) {
  const heads = [...scope.querySelectorAll(levels.map((l) => `h${l}`).join(','))].filter((h) => !h.closest('.atlas-toc'));
  const root = document.createElement('ol'); root.className = 'atlas-toc__list';
  const stack = [{ level: 0, list: root }];
  for (const h of heads) {
    h.id ||= uid('atlas-toc-h');
    const level = Number(h.tagName[1]);
    while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
    const li = document.createElement('li');
    const a = document.createElement('a'); a.className = 'atlas-toc__link'; a.href = `#${h.id}`; a.textContent = h.textContent.trim();
    li.append(a);
    stack[stack.length - 1].list.append(li);
    stack.push({ level, li, get list() { let l = li.querySelector(':scope > .atlas-toc__list'); if (!l) { l = document.createElement('ol'); l.className = 'atlas-toc__list'; li.append(l); } return l; } });
  }
  (nav.querySelector('.atlas-toc__details') || nav).append(root);
}

const init$g = enhancer('.atlas-toc', (nav) => {
  const d = disposer();
  if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) {
    const t = nav.querySelector('.atlas-toc__title, .atlas-toc__summary');
    if (t) { t.id ||= uid('atlas-toc-title'); nav.setAttribute('aria-labelledby', t.id); } else console.warn('[atlas] toc needs aria-label or a title', nav);
  }
  const forSel = hook(nav, 'toc-for');
  if (forSel && !nav.querySelector(LINK)) {
    const scope = document.querySelector(forSel);
    if (scope) generate(nav, scope, (hook(nav, 'levels') || '2,3').split(',').map((n) => Number(n.trim())).filter(Boolean));
  }
  const links = () => [...nav.querySelectorAll(LINK)];
  const targetOf = (a) => { const h = a.getAttribute('href'); if (!h || h[0] !== '#' || h.length < 2) return null; try { return document.getElementById(decodeURIComponent(h.slice(1))); } catch { return null; } };
  const pairs = () => links().map((a) => ({ a, t: targetOf(a) })).filter((p) => p.t);

  let current = null;
  const setCurrent = (a, reason) => {
    if (a === current) return;
    current = a;
    for (const l of links()) { if (l === a) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); }
    if (a) {
      // Keep the active link visible inside a scrolling sticky list.
      if (nav.scrollHeight > nav.clientHeight) { const r = a.getBoundingClientRect(); const n = nav.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) a.scrollIntoView({ block: 'nearest' }); }
      emit(nav, 'change', { id: targetOf(a)?.id || null, link: a, reason });
    }
  };

  // Scrollspy: the current section is the last heading that has crossed the line near the top of the viewport.
  let lock = 0;
  const rootSel = hook(nav, 'root');
  const scroller = rootSel ? document.querySelector(rootSel) : null; // a scrolling container instead of the page
  const offset = () => { const v = parseFloat(getComputedStyle(nav).getPropertyValue('--atlas-toc-spy-offset')); return Number.isFinite(v) ? v : 0.25; };
  const spy = () => {
    if (lock) return;
    const ps = pairs(); if (!ps.length) return;
    const box = scroller ? scroller.getBoundingClientRect() : { top: 0, height: innerHeight };
    const line = box.top + box.height * offset();
    let hit = null;
    for (const p of ps) { if (p.t.getBoundingClientRect().top <= line) hit = p; else break; }
    if (!hit) hit = null;
    const atEnd = scroller ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2 : innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (atEnd && ps.length) hit = ps[ps.length - 1];
    setCurrent(hit ? hit.a : (current && (scroller ? scroller.scrollTop : scrollY) > 0 ? current : null), 'scroll');
  };
  let frame = 0;
  const queue = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; spy(); }); };
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    // Observing each target is enough to learn when a section enters or leaves the band; the position test above picks the winner.
    io = new IntersectionObserver(queue, { root: scroller, rootMargin: '0px 0px -60% 0px', threshold: [0, 1] });
    for (const p of pairs()) io.observe(p.t);
    d.add(() => io.disconnect());
  }
  d.listen(scroller || window, 'scroll', queue, { passive: true });
  d.listen(window, 'resize', queue, { passive: true });

  // Hash links: mark immediately and hold the spy until the jump settles, so the mark does not flicker through every section passed.
  d.listen(nav, 'click', (e) => {
    const a = e.target.closest?.(LINK); if (!a || !nav.contains(a)) return;
    setCurrent(a, 'click');
    // Move focus to the section so keyboard users continue reading from there (the browser would otherwise drop it on <body>).
    const t = targetOf(a);
    if (t && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      if (!t.hasAttribute('tabindex')) { t.setAttribute('tabindex', '-1'); t.addEventListener('blur', () => t.removeAttribute('tabindex'), { once: true }); }
      requestAnimationFrame(() => t.focus({ preventScroll: true }));
    }
    clearTimeout(lock); lock = setTimeout(() => { lock = 0; queue(); }, 700);
  });
  d.listen(window, 'hashchange', () => { const a = links().find((l) => l.hash === location.hash); if (a) { setCurrent(a, 'hash'); clearTimeout(lock); lock = setTimeout(() => { lock = 0; queue(); }, 700); } });
  d.add(() => clearTimeout(lock));
  const start = links().find((l) => l.hash && l.hash === location.hash);
  if (start) setCurrent(start, 'hash');
  queue();

  // Collapse behind <details> on small screens: closed by default there, always open at 64rem and up.
  const details = nav.querySelector('.atlas-toc__details');
  if (details && window.matchMedia) {
    const mq = matchMedia('(min-width: 64rem)');
    const apply = () => { details.open = mq.matches; };
    apply();
    d.listen(mq, 'change', apply);
    // Choosing a link on a small screen folds the list away again.
    d.listen(details, 'click', (e) => { if (!mq.matches && e.target.closest?.(LINK)) details.open = false; });
  }
  return d.run;
});

// ==========================================================================
// Component: navigation-rail (Atlas.extended)
// ==========================================================================
// navigation-rail: a <nav> of links (or buttons for in-page views). Links and Tab work without JS. This adds: aria-current follows the
// activated item (data-atlas-select="off" opts out), expand/collapse toggle, tooltips for icon-only rails, optional roving tabindex
// (data-atlas-roving: one tab stop, Up/Down/Home/End), and data-atlas-current="auto" (mark the link matching the URL).

const ITEM$1 = '.atlas-nav-rail__item';

const init$f = enhancer('.atlas-nav-rail', (nav) => {
  const d = disposer();
  const items = () => [...nav.querySelectorAll(ITEM$1)];
  if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) console.warn('[atlas] navigation-rail needs aria-label (it is a navigation landmark)', nav);
  if (items().length > 7) console.warn(`[atlas] navigation-rail has ${items().length} destinations; use 7 or fewer`, nav);

  const setCurrent = (item) => { for (const i of items()) { if (i === item) i.setAttribute('aria-current', i.getAttribute('data-atlas-current-value') || 'page'); else i.removeAttribute('aria-current'); } };
  if (hook(nav, 'current') === 'auto') {
    const here = new URL(location.href);
    const hit = items().find((i) => i.tagName === 'A' && i.href && (() => { const u = new URL(i.href, location.href); return u.pathname === here.pathname && (u.hash === '' || u.hash === here.hash); })());
    if (hit) setCurrent(hit);
  }

  // Expand / collapse. Collapsed means the rail look (or icons only); expanded is the full side navigation.
  const toggle = nav.querySelector('.atlas-nav-rail__toggle');
  const applyState = (expanded) => {
    nav.setAttribute('data-state', expanded ? 'expanded' : 'collapsed');
    toggle?.setAttribute('aria-expanded', String(expanded));
    const tl = toggle?.querySelector('.atlas-nav-rail__label');
    if (tl) tl.textContent = (expanded ? hook(toggle, 'label-collapse') : hook(toggle, 'label-expand')) || (expanded ? 'Collapse menu' : 'Expand menu');
    syncTips();
  };

  // Tooltips: icon-only items name themselves with a tooltip; not needed when the label is drawn.
  const tips = [];
  const iconOnly = () => nav.getAttribute('data-variant') === 'icons' && nav.getAttribute('data-state') !== 'expanded';
  function syncTips() {
    const want = iconOnly() && !hasHook(nav, 'tooltips-off');
    if (want && !tips.length) {
      for (const it of [...items(), ...(toggle ? [toggle] : [])]) {
        const label = it.querySelector('.atlas-nav-rail__label')?.textContent.trim() || it.getAttribute('aria-label');
        if (!label || it.hasAttribute('data-atlas-tooltip')) continue;
        const tip = document.createElement('div');
        tip.className = 'atlas-tooltip'; tip.id = uid('atlas-nav-rail-tip'); tip.setAttribute('popover', 'manual'); tip.setAttribute('role', 'tooltip');
        tip.setAttribute('data-atlas-placement', 'inline-end'); tip.textContent = label;
        it.after(tip);
        it.setAttribute('data-atlas-tooltip', tip.id);
        // The accessible name already says the same thing: do not announce it twice.
        tips.push({ it, tip, stop: init$T(tip) });
        const ids = (it.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== tip.id);
        if (ids.length) it.setAttribute('aria-describedby', ids.join(' ')); else it.removeAttribute('aria-describedby');
      }
    } else if (!want && tips.length) {
      for (const t of tips.splice(0)) { t.stop(); t.tip.remove(); t.it.removeAttribute('data-atlas-tooltip'); }
    }
  }
  if (toggle) {
    if (!toggle.hasAttribute('type')) toggle.setAttribute('type', 'button');
    applyState(nav.getAttribute('data-state') === 'expanded');
    d.listen(toggle, 'click', () => {
      const expanded = toggle.getAttribute('aria-expanded') !== 'true';
      applyState(expanded);
      emit(nav, 'toggle', { open: expanded, source: nav.id || null });
    });
  } else syncTips();
  d.add(() => { for (const t of tips.splice(0)) { t.stop(); t.tip.remove(); t.it.removeAttribute('data-atlas-tooltip'); } });

  d.listen(nav, 'click', (e) => {
    const item = e.target.closest(ITEM$1);
    if (!item || !nav.contains(item)) return;
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (hook(nav, 'select') === 'off') return;
    setCurrent(item);
    emit(nav, 'select', { value: hook(item, 'value') ?? item.getAttribute('href') ?? item.textContent.trim(), item, source: nav.id || null });
  });

  // Optional roving tabindex: one tab stop for the whole rail.
  if (hasHook(nav, 'roving')) {
    const live = () => items().filter((i) => i.getAttribute('aria-disabled') !== 'true');
    let active = items().find((i) => i.hasAttribute('aria-current')) || live()[0];
    roving(items(), active);
    const find = typeahead();
    d.listen(nav, 'focusin', (e) => { const t = e.target.closest?.(ITEM$1); if (t && items().includes(t)) { active = t; roving(items(), t); } });
    d.listen(nav, 'keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const list = live(); const cur = e.target.closest?.(ITEM$1); const i = list.indexOf(cur);
      if (i < 0) return;
      let to = null;
      if (e.key === 'ArrowDown') to = list[(i + 1) % list.length];
      else if (e.key === 'ArrowUp') to = list[(i - 1 + list.length) % list.length];
      else if (e.key === 'Home') to = list[0];
      else if (e.key === 'End') to = list[list.length - 1];
      else { to = find(e, list, cur); if (!to) return; }
      e.preventDefault(); active = to; roving(items(), to); to.focus();
    });
  }
  return d.run;
});

// ==========================================================================
// Component: context-menu (Atlas.extended)
// ==========================================================================
// context-menu: the .atlas-menu surface opened at the pointer (right-click), at the focused element (Shift+F10 / Menu key) or after a touch long press.
// A region opts in with data-atlas-context-menu="<menu id>". Items, separators, checkbox and radio items and submenus use the menu markup;
// submenus are enhanced by the menu component in atlas.js (they have a real trigger), the root is handled here. Placement uses the position helper in atlas.js with a virtual anchor.

const ITEM = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
const itemsOf = (menu) => [...menu.querySelectorAll(ITEM)].filter((i) => i.closest('[role="menu"]') === menu && i.getAttribute('aria-disabled') !== 'true');
const allItemsOf = (menu) => [...menu.querySelectorAll(ITEM)].filter((i) => i.closest('[role="menu"]') === menu);
const LONG_PRESS = 500;
const SLOP = 10;

const pointAnchor = (x, y) => ({ isConnected: true, getBoundingClientRect: () => ({ left: x, right: x, top: y, bottom: y, width: 0, height: 0, x, y }) });

const init$e = enhancer('.atlas-context-menu', (menu) => {
  const d = disposer();
  menu.id ||= uid('atlas-context-menu');
  menu.setAttribute('role', 'menu');
  if (!menu.hasAttribute('popover')) menu.setAttribute('popover', 'auto');
  if (!menu.hasAttribute('aria-label') && !menu.hasAttribute('aria-labelledby')) { menu.setAttribute('aria-label', 'Context menu'); }
  const regions = () => [...document.querySelectorAll(`[data-atlas-context-menu="${cssEscape(menu.id)}"]`)];
  if (!regions().length) return undefined;
  const find = typeahead();
  let origin = null; let region = null; let target = null; let openedAt = 0; let pending = 'first'; let reason = null; let hadFocus = false;
  roving(allItemsOf(menu), null);
  const focusItem = (item) => { if (!item) return; roving(allItemsOf(menu), item); item.focus(); };

  const openAt = (x, y, { from, via, focusWhich = 'first', touch = false }) => {
    if (isOpen(menu)) hidePop(menu);
    region = from; target = via; origin = document.activeElement && document.activeElement !== document.body ? document.activeElement : from;
    pending = focusWhich; openedAt = touch ? Date.now() : 0;
    menu.removeAttribute('data-placed');
    showPop(menu);
    place(pointAnchor(x, y), menu, { side: 'block-end', align: 'start', offset: 0 });
    region.setAttribute('data-state', 'open');
  };

  // Placement runs after the popover is shown (it needs the menu size); focus follows once it is placed.
  d.listen(menu, 'toggle', (e) => {
    const open = hasPopover ? (e.newState === 'open') : isOpen(menu);
    if (open) {
      const items = itemsOf(menu); roving(allItemsOf(menu), null);
      focusItem(pending === 'last' ? items[items.length - 1] : items[0]);
      reason = null;
      emit(menu, 'open', { source: menu.id, target, x: undefined });
    } else {
      region?.removeAttribute('data-state');
      menu.removeAttribute('data-placed');
      if (hadFocus || menu._atlasWantFocus) { if (!menu._atlasSkipRestore && origin?.isConnected) origin.focus({ preventScroll: true }); }
      hadFocus = false; menu._atlasSkipRestore = false; menu._atlasWantFocus = false;
      emit(menu, 'close', { reason: reason || 'programmatic', source: menu.id });
      reason = null; origin = null;
    }
  });
  d.listen(menu, 'beforetoggle', (e) => { if (e.newState === 'closed') hadFocus = menu.contains(document.activeElement); });
  d.listen(document, 'keydown', (e) => { if (e.key === 'Escape' && isOpen(menu)) reason = 'escape'; }, true);
  d.listen(document, 'pointerdown', (e) => { if (isOpen(menu) && !menu.contains(e.target)) reason = 'outside'; }, true);
  // A context menu closes when the page scrolls or resizes under it (it is anchored to a point, not an element).
  d.listen(window, 'scroll', (e) => { if (isOpen(menu) && !menu.contains(e.target)) { reason = 'scroll'; hidePop(menu); } }, { capture: true, passive: true });
  d.listen(window, 'resize', () => { if (isOpen(menu)) { reason = 'resize'; hidePop(menu); } });

  const editable = (t) => !!t?.closest?.('input, textarea, select, [contenteditable="true"]');
  for (const r of regions()) {
    // Mouse and the contextmenu key on platforms that synthesise the event.
    d.listen(r, 'contextmenu', (e) => {
      if (e.defaultPrevented || (editable(e.target) && !hasHook(r, 'inputs'))) return;
      if (menu._atlasTouchOpen) { e.preventDefault(); return; }
      e.preventDefault();
      const synthetic = e.clientX === 0 && e.clientY === 0 && e.button === 0 && !e.pointerType;
      if (synthetic) return openFromKeyboard(r, e.target);
      openAt(e.clientX, e.clientY, { from: r, via: e.target });
    });
    // Keyboard: Shift+F10 and the Menu key, from anywhere inside the region.
    d.listen(r, 'keydown', (e) => {
      if (e.defaultPrevented || e.target.closest?.('[role="menu"]')) return;
      if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
      if (editable(e.target) && !hasHook(r, 'inputs')) return;
      e.preventDefault();
      openFromKeyboard(r, e.target);
    });
    // Touch: long press. A normal tap or a scroll cancels it.
    let timer = 0; let sx = 0; let sy = 0;
    const cancel = () => { clearTimeout(timer); timer = 0; };
    d.listen(r, 'pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      sx = e.clientX; sy = e.clientY; cancel();
      const ms = Number(hook(r, 'long-press')) || LONG_PRESS;
      timer = setTimeout(() => { timer = 0; menu._atlasTouchOpen = true; setTimeout(() => { menu._atlasTouchOpen = false; }, 600); openAt(sx, sy, { from: r, via: e.target, touch: true }); }, ms);
    });
    d.listen(r, 'pointermove', (e) => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > SLOP) cancel(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) d.listen(r, t, cancel);
  }
  function openFromKeyboard(r, via) {
    const el = (document.activeElement && r.contains(document.activeElement) ? document.activeElement : r);
    const b = el.getBoundingClientRect();
    openAt(Math.max(b.left, 0) + (b.width ? Math.min(b.width, 24) / 2 : 0), b.bottom, { from: r, via: via || el, focusWhich: 'first' });
  }

  d.listen(menu, 'keydown', (e) => {
    if (e.target.closest('[role="menu"]') !== menu) return;
    const items = itemsOf(menu); const cur = e.target.closest(ITEM); const i = items.indexOf(cur);
    const { next } = inlineKeys(menu);
    const go = (item) => { e.preventDefault(); focusItem(item); };
    switch (e.key) {
      case 'ArrowDown': go(items[(i + 1) % items.length]); return;
      case 'ArrowUp': go(items[(i - 1 + items.length) % items.length]); return;
      case 'Home': go(items[0]); return;
      case 'End': go(items[items.length - 1]); return;
      case 'Tab': menu._atlasSkipRestore = true; origin?.focus({ preventScroll: true }); reason = 'tab'; hidePop(menu); return;
      case 'Enter': case ' ':
        if (cur && cur.tagName !== 'BUTTON' && cur.tagName !== 'A') { e.preventDefault(); cur.click(); }
        return;
    }
    if (e.key === next && cur?.hasAttribute('aria-haspopup')) { e.preventDefault(); const sub = document.getElementById(cur.getAttribute('aria-controls')); if (sub) showPop(sub); return; }
    const hit = find(e, items, cur);
    if (hit) go(hit);
  });
  d.listen(menu, 'pointermove', (e) => { const it = e.target.closest?.(ITEM); if (it && it.closest('[role="menu"]') === menu && e.pointerType === 'mouse' && document.activeElement !== it) focusItem(it); });
  d.listen(menu, 'click', (e) => {
    const item = e.target.closest(ITEM);
    if (!item || item.closest('[role="menu"]') !== menu) return;
    if (openedAt && Date.now() - openedAt < 350) { e.preventDefault(); return; } // the finger that long-pressed is still lifting
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (item.hasAttribute('aria-haspopup')) return;
    const role = item.getAttribute('role');
    if (role === 'menuitemcheckbox') item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
    if (role === 'menuitemradio') { const g = item.closest('[role="group"]') || menu; g.querySelectorAll('[role="menuitemradio"]').forEach((r) => { if (r.closest('[role="menu"]') === menu) r.setAttribute('aria-checked', String(r === item)); }); }
    menu._atlasWantFocus = true; reason = 'action';
    emit(menu, 'select', { source: menu.id, value: hook(item, 'value') ?? item.textContent.trim(), item, target, checked: role === 'menuitemcheckbox' || role === 'menuitemradio' ? item.getAttribute('aria-checked') === 'true' : undefined });
    if (!hasHook(item, 'keep-open')) hidePop(menu);
  });
  d.add(() => { if (isOpen(menu)) hidePop(menu); });
  return d.run;
});

// ==========================================================================
// Component: sparkline (Atlas.extended)
// ==========================================================================
// Sparkline enhancer: draws the SVG for one series and gives it a text alternative.
// <figure class="atlas-sparkline" data-atlas-sparkline data-variant="line|bar|area" data-atlas-label="Name" data-atlas-values="1,2,3"
//   [data-atlas-labels="Mon,Tue,Wed"] [data-atlas-unit=" ms"] [data-atlas-summary="custom text"] [data-atlas-min / data-atlas-max]>
// Values come from data-atlas-values, else from the rows of a .atlas-sparkline__table inside (th = label, last td = value).

const NS = 'http://www.w3.org/2000/svg';
const num$1 = (s) => { const n = parseFloat(String(s).replace(/[^\d.eE+-]/g, '')); return Number.isFinite(n) ? n : NaN; };

function readData(el) {
  const raw = el.getAttribute('data-atlas-values');
  if (raw !== null) {
    const labels = (el.getAttribute('data-atlas-labels') || '').split(',').map((s) => s.trim());
    return raw.split(',').map((s, i) => ({ v: parseFloat(s), l: labels[i] || '' })).filter((p) => Number.isFinite(p.v));
  }
  const rows = [...el.querySelectorAll('.atlas-sparkline__table tbody tr')];
  return rows.map((r) => {
    const cells = [...r.children];
    const th = cells.find((c) => c.tagName === 'TH');
    const td = cells.filter((c) => c.tagName === 'TD').pop();
    return { v: td ? num$1(td.getAttribute('data-value') ?? td.textContent) : NaN, l: th ? th.textContent.trim() : '' };
  }).filter((p) => Number.isFinite(p.v));
}

const svg$1 = (name, attrs = {}) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const r2 = (n) => Math.round(n * 100) / 100;

function init$d(root = document) {
  return enhance('sparkline', root, '.atlas-sparkline[data-atlas-sparkline]', (el) => {
    let chart = null;

    function summary(data, name) {
      const custom = el.getAttribute('data-atlas-summary');
      if (custom) return custom;
      const fmt = new Intl.NumberFormat(lang(el));
      const unit = el.getAttribute('data-atlas-unit') || '';
      const f = (n) => fmt.format(n) + unit;
      if (!data.length) return label$2(el, 'empty', '{name}: no data', { name });
      const vs = data.map((p) => p.v);
      const first = vs[0], last = vs[vs.length - 1];
      const trend = last > first ? label$2(el, 'up', 'up') : last < first ? label$2(el, 'down', 'down') : label$2(el, 'flat', 'flat');
      const hi = data[vs.indexOf(Math.max(...vs))], lo = data[vs.indexOf(Math.min(...vs))];
      const at = (p) => (p.l ? ` (${p.l})` : '');
      return label$2(el, 'summary', '{name}: {trend}, from {first} to {last} over {count} points. Highest {high}{highAt}, lowest {low}{lowAt}.', {
        name, trend, first: f(first), last: f(last), count: fmt.format(vs.length), high: f(hi.v), highAt: at(hi), low: f(lo.v), lowAt: at(lo),
      });
    }

    function render() {
      const data = readData(el);
      const type = el.getAttribute('data-variant') || 'line';
      const name = el.getAttribute('data-atlas-label') || el.querySelector('.atlas-sparkline__caption')?.textContent.trim() || el.querySelector('.atlas-sparkline__table caption')?.textContent.trim() || label$2(el, 'name', 'Trend');
      chart?.remove();
      chart = svg$1('svg', { class: 'atlas-sparkline__svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none', role: 'img', focusable: 'false', 'aria-label': summary(data, name) });
      el.prepend(chart);
      if (!data.length) return;
      const vs = data.map((p) => p.v);
      const n = vs.length;
      const hasMin = el.hasAttribute('data-atlas-min'), hasMax = el.hasAttribute('data-atlas-max');
      let lo = hasMin ? parseFloat(el.getAttribute('data-atlas-min')) : Math.min(...vs);
      let hi = hasMax ? parseFloat(el.getAttribute('data-atlas-max')) : Math.max(...vs);
      if (type === 'bar') { lo = hasMin ? lo : Math.min(0, lo); hi = hasMax ? hi : Math.max(0, hi); }
      const span = hi - lo;
      const Y = (v) => (span === 0 ? 50 : r2(100 - ((Math.min(hi, Math.max(lo, v)) - lo) / span) * 100));
      if (type === 'bar') {
        const slot = 100 / n, w = r2(slot * 0.7), y0 = span === 0 ? 100 : Y(0);
        data.forEach((p, i) => {
          const y = Y(p.v);
          const top = Math.min(y, y0), h = Math.abs(y - y0);
          chart.append(svg$1('rect', { class: 'atlas-sparkline__bar', x: r2(i * slot + (slot - w) / 2), y: top, width: w, height: span === 0 ? 100 : h }));
        });
        chart.append(svg$1('path', { class: 'atlas-sparkline__baseline', d: `M0 ${y0}H100` }));
        return;
      }
      const pts = vs.map((v, i) => [n === 1 ? 50 : r2((i * 100) / (n - 1)), Y(v)]);
      const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
      if (type === 'area') chart.append(svg$1('path', { class: 'atlas-sparkline__area', d: `${line}L${pts[n - 1][0]} 100L${pts[0][0]} 100Z` }));
      chart.append(svg$1('path', { class: 'atlas-sparkline__line', d: n === 1 ? `M0 ${pts[0][1]}H100` : line }));
      const [lx, ly] = pts[n - 1];
      chart.append(svg$1('path', { class: 'atlas-sparkline__end', d: `M${lx} ${ly}h0.01` }));
    }

    render();
    const mo = new MutationObserver((ms) => { if (ms.some((m) => m.type === 'attributes')) render(); });
    mo.observe(el, { attributes: true, attributeFilter: ['data-atlas-values', 'data-atlas-labels', 'data-variant', 'data-atlas-label', 'data-atlas-unit', 'data-atlas-summary', 'data-atlas-min', 'data-atlas-max'] });
    el.atlasSparkline = {
      get values() { return readData(el).map((p) => p.v); },
      set values(v) { el.setAttribute('data-atlas-values', [...v].join(',')); },
      render,
    };
    return () => { mo.disconnect(); chart?.remove(); delete el.atlasSparkline; };
  });
}

// ==========================================================================
// Component: filter-bar (Atlas.extended)
// ==========================================================================
// Filter bar enhancer: chips with remove, an add-filter menu (the Atlas menu), clear all, and live announcements.
// <div class="atlas-filter-bar" data-atlas-filter-bar role="group" aria-label="Filters">
//   <ul class="atlas-filter-bar__list"><li class="atlas-tag atlas-filter-bar__chip" data-atlas-field="status" data-atlas-value="open">..</li></ul>
//   <button class="atlas-filter-bar__add" aria-haspopup="menu" aria-controls="menu-id">..</button> <div class="atlas-menu" id="menu-id" role="menu">
//     <button class="atlas-menu__item" role="menuitem" data-atlas-field="status" data-atlas-value="open">Status: Open</button> ..</div>
//   <button class="atlas-filter-bar__clear">Clear all</button> <p class="atlas-filter-bar__empty">No filters applied</p></div>

function init$c(root = document) {
  return enhance('filter-bar', root, '.atlas-filter-bar[data-atlas-filter-bar]', (el) => {
    const list = el.querySelector('.atlas-filter-bar__list');
    const add = el.querySelector('.atlas-filter-bar__add');
    const clear = el.querySelector('.atlas-filter-bar__clear');
    const empty = el.querySelector('.atlas-filter-bar__empty');
    if (!list) return undefined;
    const menu = add?.getAttribute('aria-controls') ? document.getElementById(add.getAttribute('aria-controls')) : null;
    const options = menu ? [...menu.querySelectorAll('[role="menuitem"]')] : [];
    const field = (n) => hook$1(n, 'field') ?? '';
    const value = (n) => hook$1(n, 'value') ?? '';
    const chips = () => [...list.querySelectorAll('.atlas-filter-bar__chip')];
    const textOf = (chip) => chip.querySelector('.atlas-tag__label')?.textContent.trim() || '';
    const same = (a, b) => field(a) === field(b) && value(a) === value(b);

    function removeButton(chip) {
      let b = chip.querySelector('.atlas-tag__remove');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-tag__remove';
        b.innerHTML = SVG.x;
        chip.append(b);
      }
      b.setAttribute('aria-label', label$2(el, 'remove', 'Remove filter: {name}', { name: textOf(chip) }));
      return b;
    }
    chips().forEach(removeButton);
    // A chip rendered without a matching menu option gets one, so removing the chip offers the option again.
    if (menu) {
      const proto = options[0];
      const made = chips().filter((c) => !options.some((o) => same(c, o))).map((c) => {
        const o = document.createElement('button');
        o.type = 'button';
        o.className = proto ? proto.className : 'atlas-menu__item';
        o.setAttribute('role', 'menuitem');
        o.setAttribute('data-atlas-field', field(c));
        o.setAttribute('data-atlas-value', value(c));
        o.textContent = textOf(c);
        return o;
      });
      options.unshift(...made);
    }

    const state = () => chips().map((c) => ({ field: field(c), value: value(c), label: textOf(c) }));

    function sync() {
      const n = chips().length;
      const active = chips();
      // Menu options that are already applied leave the menu; the rest keep their original order.
      if (menu) menu.append(...options.filter((o) => !active.some((c) => same(c, o))));
      options.forEach((o) => { if (active.some((c) => same(c, o))) o.remove(); });
      list.hidden = n === 0;
      if (empty) empty.hidden = n > 0;
      if (clear) clear.hidden = n === 0;
      if (add && menu) add.hidden = !options.some((o) => o.isConnected);
      el.setAttribute('data-count', String(n));
    }

    function focusAfter(preferred) {
      const target = preferred && preferred.isConnected && !preferred.hidden ? preferred : (add && !add.hidden ? add : clear && !clear.hidden ? clear : el);
      if (target === el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      target.focus();
    }

    function addChip(f, v, text) {
      if (chips().some((c) => field(c) === f && value(c) === v)) return null;
      const li = document.createElement('li');
      li.className = 'atlas-tag atlas-filter-bar__chip';
      li.setAttribute('data-atlas-field', f);
      li.setAttribute('data-atlas-value', v);
      const span = document.createElement('span');
      span.className = 'atlas-tag__label';
      span.textContent = text;
      li.append(span);
      removeButton(li);
      if (el.hasAttribute('data-tone')) li.setAttribute('data-tone', el.getAttribute('data-tone'));
      list.append(li);
      return li;
    }

    const count = () => chips().length;
    function change(action, detail) {
      sync();
      emit(el, 'change', { action, filters: state(), ...detail });
    }

    function add_(f, v, text, source = 'api') {
      const chip = addChip(f, v, text);
      if (!chip) return false;
      change('add', { field: f, value: v, source });
      announce(label$2(el, 'added', 'Filter added: {name}. {count} active.', { name: text, count: count() }));
      // The chosen item left the menu while it was focused: put focus back on Add filter (or Clear all when Add leaves).
      if (source === 'menu') setTimeout(() => { const a = document.activeElement; if (!a || a === document.body || menu?.contains(a)) focusAfter(add); }, 0);
      return true;
    }
    function remove_(chip, source = 'api', refocus = false) {
      const all = chips();
      const i = all.indexOf(chip);
      if (i < 0) return;
      const neighbour = all[i + 1] || all[i - 1];
      const name = textOf(chip);
      const f = field(chip), v = value(chip);
      chip.remove();
      change('remove', { field: f, value: v, source });
      announce(count() ? label$2(el, 'removed', 'Filter removed: {name}. {count} active.', { name, count: count() }) : label$2(el, 'removed-last', 'Filter removed: {name}. No filters active.', { name }));
      if (refocus) focusAfter(neighbour ? neighbour.querySelector('.atlas-tag__remove') : null);
    }
    function clear_(source = 'api', refocus = false) {
      const n = count();
      if (!n) return;
      chips().forEach((c) => c.remove());
      change('clear', { source });
      announce(label$2(el, 'cleared', 'All filters cleared. No filters active.'));
      if (refocus) focusAfter(add);
    }

    const onClick = (e) => {
      const rm = e.target.closest('.atlas-tag__remove');
      if (rm && list.contains(rm)) { if (!rm.disabled) remove_(rm.closest('.atlas-filter-bar__chip'), e.detail === 0 ? 'keyboard' : 'pointer', true); return; }
      if (clear && e.target.closest('.atlas-filter-bar__clear') === clear && !clear.disabled) clear_(e.detail === 0 ? 'keyboard' : 'pointer', true);
    };
    el.addEventListener('click', onClick);
    const onSelect = (e) => {
      const item = e.detail?.item;
      if (!item) return;
      add_(field(item), value(item), item.textContent.trim(), 'menu');
    };
    menu?.addEventListener('atlas:select', onSelect);
    sync();

    el.atlasFilterBar = {
      get filters() { return state(); },
      add: (f, v, text) => add_(String(f), String(v), text ?? `${f}: ${v}`),
      remove(f, v) { const c = chips().find((x) => field(x) === String(f) && value(x) === String(v)); if (c) remove_(c); },
      clear: () => clear_(),
    };
    return () => {
      el.removeEventListener('click', onClick);
      menu?.removeEventListener('atlas:select', onSelect);
      delete el.atlasFilterBar;
    };
  });
}

// ==========================================================================
// Component: split-pane (Atlas.extended)
// ==========================================================================
// Split pane enhancer: WAI-ARIA window splitter. The separator is focusable, moves with arrow keys, Home/End, PageUp/PageDown, collapses with Enter, and drags with the pointer.
// <div class="atlas-split-pane" data-atlas-split-pane data-orientation="horizontal|vertical" [data-atlas-min="15"] [data-atlas-max="85"] [data-atlas-step="5"] [data-atlas-size="40"] [data-atlas-collapsible="false"]>
//   <div class="atlas-split-pane__pane" id="a">..</div> <div class="atlas-split-pane__separator" role="separator" aria-label=".."></div> <div class="atlas-split-pane__pane">..</div></div>
// Sizes are percentages of the space beside the separator, for the primary (first) pane.

const clamp$2 = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const numHook = (el, name, dflt) => { const v = parseFloat(hook$1(el, name)); return Number.isFinite(v) ? v : dflt; };

function init$b(root = document) {
  return enhance('split-pane', root, '.atlas-split-pane[data-atlas-split-pane]', (el) => {
    const sep = el.querySelector(':scope > .atlas-split-pane__separator');
    const panes = [...el.querySelectorAll(':scope > .atlas-split-pane__pane')];
    const primary = panes[0];
    if (!sep || !primary) return undefined;
    const stacked = () => el.getAttribute('data-orientation') === 'vertical';
    const min = clamp$2(numHook(el, 'min', 15), 0, 90);
    const max = clamp$2(numHook(el, 'max', 85), min, 100);
    const step = numHook(el, 'step', 5);
    const collapsible = hook$1(el, 'collapsible') !== 'false';
    const disabled = () => sep.getAttribute('aria-disabled') === 'true';

    if (!el.hasAttribute('data-orientation')) el.setAttribute('data-orientation', 'horizontal');
    sep.setAttribute('role', 'separator');
    if (!sep.hasAttribute('tabindex')) sep.setAttribute('tabindex', '0');
    primary.id ||= uid('atlas-pane');
    sep.setAttribute('aria-controls', primary.id);
    if (!sep.hasAttribute('aria-label') && !sep.hasAttribute('aria-labelledby')) sep.setAttribute('aria-label', label$2(el, 'resize', 'Resize panes'));
    sep.setAttribute('aria-orientation', stacked() ? 'horizontal' : 'vertical'); // a separator between side by side panes is a vertical line
    sep.setAttribute('aria-valuemin', String(collapsible ? 0 : min));
    sep.setAttribute('aria-valuemax', String(max));

    let value = clamp$2(numHook(el, 'size', parseFloat(sep.getAttribute('aria-valuenow')) || 50), min, max);
    let restore = value;
    let collapsed = collapsible && el.hasAttribute('data-collapsed');

    function apply(source, silent) {
      el.style.setProperty('--_size', String(collapsed ? 0 : value));
      sep.setAttribute('aria-valuenow', String(Math.round(collapsed ? 0 : value)));
      if (collapsed) sep.setAttribute('aria-valuetext', label$2(el, 'collapsed', 'Collapsed')); else sep.removeAttribute('aria-valuetext');
      el.toggleAttribute('data-collapsed', collapsed);
      primary.inert = collapsed;
      if (!silent) emit(el, 'resize', { value: collapsed ? 0 : Math.round(value * 10) / 10, collapsed, source });
    }
    function set(v, source) {
      const next = clamp$2(v, min, max);
      if (!collapsed && next === value) return;
      collapsed = false;
      value = next;
      apply(source);
    }
    function collapse(source) { if (!collapsible || collapsed) return; restore = value; collapsed = true; apply(source); }
    function expand(source) { if (!collapsed) return; collapsed = false; value = clamp$2(restore, min, max); apply(source); }
    const toggle = (source) => (collapsed ? expand(source) : collapse(source));

    const current = () => (collapsed ? 0 : value);
    const onKey = (e) => {
      if (disabled() || e.altKey || e.ctrlKey || e.metaKey) return;
      const rtl = isRtl$1(el);
      const grow = stacked() ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
      const shrink = stacked() ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
      let handled = true;
      switch (e.key) {
        case grow: set(current() + step, 'keyboard'); break;
        case shrink: set(current() - step, 'keyboard'); break;
        case 'PageUp': case 'PageDown': set(current() + (e.key === 'PageUp' ? 1 : -1) * step * 4, 'keyboard'); break;
        case 'Home': set(min, 'keyboard'); break;
        case 'End': set(max, 'keyboard'); break;
        case 'Enter': if (collapsible) toggle('keyboard'); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
    };

    // Pointer: the position under the pointer becomes the separator's centre.
    const fromPointer = (e) => {
      const r = el.getBoundingClientRect();
      const sepSize = stacked() ? sep.offsetHeight : sep.offsetWidth;
      let pos; let total;
      if (stacked()) { pos = e.clientY - r.top - el.clientTop; total = el.clientHeight; }
      else if (isRtl$1(el)) { pos = r.right - el.clientLeft - e.clientX; total = el.clientWidth; }
      else { pos = e.clientX - r.left - el.clientLeft; total = el.clientWidth; }
      const space = total - sepSize;
      return space > 0 ? ((pos - sepSize / 2) / space) * 100 : value;
    };
    let dragging = false;
    const onDown = (e) => {
      if (disabled() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true;
      sep.setPointerCapture?.(e.pointerId);
      el.setAttribute('data-dragging', '');
      sep.focus({ preventScroll: true });
      e.preventDefault();
    };
    const onMove = (e) => { if (dragging) set(fromPointer(e), 'pointer'); };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      el.removeAttribute('data-dragging');
      if (sep.hasPointerCapture?.(e.pointerId)) sep.releasePointerCapture(e.pointerId);
    };
    const onDbl = () => { if (!disabled() && collapsible) toggle('pointer'); };

    sep.addEventListener('keydown', onKey);
    sep.addEventListener('pointerdown', onDown);
    sep.addEventListener('pointermove', onMove);
    sep.addEventListener('pointerup', onUp);
    sep.addEventListener('pointercancel', onUp);
    sep.addEventListener('dblclick', onDbl);
    apply('init', true);

    el.atlasSplitPane = {
      get value() { return current(); },
      set value(v) { const next = Number(v); if (Number.isFinite(next)) set(next, 'api'); },
      get collapsed() { return collapsed; },
      collapse: () => collapse('api'),
      expand: () => expand('api'),
      toggle: () => toggle('api'),
    };
    return () => {
      sep.removeEventListener('keydown', onKey);
      sep.removeEventListener('pointerdown', onDown);
      sep.removeEventListener('pointermove', onMove);
      sep.removeEventListener('pointerup', onUp);
      sep.removeEventListener('pointercancel', onUp);
      sep.removeEventListener('dblclick', onDbl);
      el.style.removeProperty('--_size');
      primary.inert = false;
      delete el.atlasSplitPane;
    };
  });
}

// ==========================================================================
// Component: transfer-list (Atlas.extended)
// ==========================================================================
// Transfer list (dual listbox): two multi-select listboxes and buttons that move items between them.
// Progressive enhancement of <div class="atlas-transfer-list" data-atlas-transfer-list role="group"> holding two
// <ul role="listbox" data-atlas-list> elements (first = available, second = chosen) with <li role="option"> items.
// Attributes: data-atlas-name (chosen values are submitted as one hidden field each), data-disabled, data-readonly,
// data-layout="stacked" (forces the stacked layout; otherwise it follows the container width).
// Keys (listbox, APG multi-select): Arrow, Home, End, PageUp/Down move focus; Space toggles; Shift+Arrow/Shift+Space select a range;
// Ctrl+A selects all; Enter or Alt+Arrow moves the selected (or focused) items to the other list; Escape clears the selection.

const ICON_ONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_ALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l6 6-6 6M13 6l6 6-6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STACK_AT_REM = 28;

function init$a(root = document) {
  return enhance('transfer-list', root, '.atlas-transfer-list[data-atlas-transfer-list]', (el) => {
    const lists = [...el.querySelectorAll('[data-atlas-list]')];
    if (lists.length !== 2) return undefined;
    const [A, B] = lists;
    const other = (L) => (L === A ? B : A);
    const name = el.getAttribute('data-atlas-name') || '';
    const isDisabled = () => el.hasAttribute('data-disabled');
    const isReadonly = () => el.hasAttribute('data-readonly');
    const locked = () => isDisabled() || isReadonly();
    const rtl = () => getComputedStyle(el).direction === 'rtl';
    const ownStacked = !el.hasAttribute('data-stacked');

    const opts = (L) => [...L.querySelectorAll('[role="option"]')];
    const isOptOff = (o) => o.getAttribute('aria-disabled') === 'true';
    const movable = (L) => opts(L).filter((o) => !isOptOff(o));
    const sel = (L) => movable(L).filter((o) => o.getAttribute('aria-selected') === 'true');
    const val = (o) => o.getAttribute('data-atlas-value') ?? o.textContent.trim();
    const title = (L) => { const t = L.getAttribute('aria-labelledby') && document.getElementById(L.getAttribute('aria-labelledby').split(/\s+/)[0]); return t ? t.textContent.trim() : (L.getAttribute('aria-label') || ''); };

    // Original order, so an item returns to where it started.
    const order = new Map();
    const preAttr = new Map();
    [...opts(A), ...opts(B)].forEach((o, i) => {
      order.set(o, i);
      preAttr.set(o, { id: o.getAttribute('id'), selected: o.getAttribute('aria-selected') });
      if (!o.id) o.id = uid('atlas-tl-opt');
      if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
    });
    const initialChosen = opts(B).map((o) => o.id);

    const state = new Map(); // list -> { active, anchor, buffer, timer }
    for (const L of lists) state.set(L, { active: null, anchor: null, buffer: '', timer: 0 });

    // Panel chrome: count, hint, move buttons, hidden fields.
    const counts = new Map();
    const ownCounts = new Set(); // count elements this enhancer created, never ones authored in the markup
    const hints = new Map();
    for (const L of lists) {
      L.setAttribute('aria-multiselectable', 'true');
      L.setAttribute('tabindex', '0');
      if (!L.getAttribute('aria-labelledby') && !L.getAttribute('aria-label')) L.setAttribute('aria-label', label$2(el, L === A ? 'available' : 'chosen', L === A ? 'Available' : 'Chosen'));
      const panel = L.closest('.atlas-transfer-list__panel');
      const header = panel && panel.querySelector('.atlas-transfer-list__header');
      let c = header && header.querySelector('.atlas-transfer-list__count');
      if (header && !c) { c = document.createElement('span'); c.className = 'atlas-transfer-list__count'; header.appendChild(c); ownCounts.add(c); }
      counts.set(L, c);
      const h = document.createElement('span');
      h.className = 'atlas-sr-only'; h.id = uid('atlas-tl-hint');
      L.after(h); hints.set(L, h);
      const d = (L.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean); d.push(h.id);
      L.setAttribute('aria-describedby', d.join(' '));
      L.setAttribute('data-empty-text', label$2(el, 'empty', 'No items'));
    }

    let actions = el.querySelector('.atlas-transfer-list__actions');
    const ownActions = !actions;
    if (!actions) { actions = document.createElement('div'); actions.className = 'atlas-transfer-list__actions'; A.closest('.atlas-transfer-list__panel').after(actions); }
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', label$2(el, 'move', 'Move items'));
    const mk = (kind, from) => {
      const to = other(from);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atlas-icon-button';
      b.setAttribute('data-variant', 'secondary');
      b.setAttribute('data-atlas-move', kind);
      b.setAttribute('data-atlas-dir', from === A ? 'forward' : 'back');
      b.innerHTML = kind === 'all' ? ICON_ALL : ICON_ONE; // static constants
      b._from = from;
      b.setAttribute('aria-label', label$2(el, kind === 'all' ? 'move-all' : 'move-selected', kind === 'all' ? 'Move all to {list}' : 'Move selected to {list}', { list: title(to) }));
      return b;
    };
    const buttons = [mk('all', A), mk('selected', A), mk('selected', B), mk('all', B)];
    buttons.forEach((b) => actions.appendChild(b));

    const hiddenWrap = document.createElement('span');
    hiddenWrap.hidden = true;
    el.appendChild(hiddenWrap);

    const syncChrome = () => {
      for (const L of lists) {
        const all = opts(L).length;
        const n = sel(L).length;
        const c = counts.get(L);
        if (c) c.textContent = label$2(el, 'count', '{selected} of {total} selected', { selected: n, total: all });
        hints.get(L).textContent = label$2(el, 'hint', 'Space selects. Enter moves the selected items to {list}.', { list: title(other(L)) });
        if (isDisabled()) L.setAttribute('aria-disabled', 'true'); else L.removeAttribute('aria-disabled');
        if (isReadonly()) L.setAttribute('aria-readonly', 'true'); else L.removeAttribute('aria-readonly');
        L.setAttribute('tabindex', isDisabled() ? '-1' : '0');
      }
      for (const b of buttons) {
        const pool = b.getAttribute('data-atlas-move') === 'all' ? movable(b._from) : sel(b._from);
        b.setAttribute('aria-disabled', String(locked() || pool.length === 0));
      }
      hiddenWrap.replaceChildren();
      if (name) for (const o of opts(B)) {
        const h = document.createElement('input');
        h.type = 'hidden'; h.name = name; h.value = val(o); h.disabled = isDisabled();
        hiddenWrap.appendChild(h);
      }
      el.setAttribute('data-atlas-value', opts(B).map(val).join(', '));
    };

    const reveal = (L, o) => {
      const top = o.offsetTop; const bottom = top + o.offsetHeight;
      if (top < L.scrollTop) L.scrollTop = top; else if (bottom > L.scrollTop + L.clientHeight) L.scrollTop = bottom - L.clientHeight;
    };
    const setActive = (L, o, scroll = true) => {
      const s = state.get(L);
      if (s.active) s.active.removeAttribute('data-active');
      s.active = o || null;
      if (!o) { L.removeAttribute('aria-activedescendant'); return; }
      o.setAttribute('data-active', '');
      L.setAttribute('aria-activedescendant', o.id);
      if (scroll) reveal(L, o);
    };
    const ensureActive = (L) => { const s = state.get(L); if (!s.active || !s.active.isConnected || s.active.parentElement !== L) setActive(L, opts(L)[0] || null, false); };
    const choose = (o) => {
      if (isOptOff(o) || locked()) return;
      o.setAttribute('aria-selected', String(o.getAttribute('aria-selected') !== 'true'));
    };
    const range = (L, to) => {
      if (!to) return; // an empty list leaves nothing to range over
      const s = state.get(L); const list = opts(L);
      const a = list.indexOf(s.anchor || s.active); const b = list.indexOf(to);
      const [lo, hi] = a < 0 ? [b, b] : [Math.min(a, b), Math.max(a, b)];
      list.forEach((o, i) => { if (!isOptOff(o)) o.setAttribute('aria-selected', String(i >= lo && i <= hi)); });
    };

    const insertSorted = (L, o) => {
      const mine = order.get(o);
      const next = opts(L).find((x) => order.get(x) > mine);
      if (next) L.insertBefore(o, next); else L.appendChild(o);
    };

    /** Move option elements from one list to the other. Returns the number moved. */
    function transfer(from, items, source) {
      const to = other(from);
      items = items.filter((o) => o.parentElement === from && !isOptOff(o));
      if (!items.length || locked()) return 0;
      const values = items.map(val);
      if (emit(el, 'beforemove', { values, from: from === A ? 'available' : 'chosen', to: to === A ? 'available' : 'chosen', source }, { cancelable: true }).defaultPrevented) return 0;
      const list = opts(from);
      const firstIdx = Math.min(...items.map((o) => list.indexOf(o)));
      for (const o of items) { o.removeAttribute('data-active'); o.setAttribute('aria-selected', 'false'); insertSorted(to, o); }
      const remaining = opts(from);
      setActive(from, remaining[Math.min(firstIdx, remaining.length - 1)] || null, document.activeElement === from);
      state.get(from).anchor = state.get(from).active;
      setActive(to, items[0], false);
      state.get(to).anchor = items[0];
      syncChrome();
      emit(el, 'move', { values, to: to === A ? 'available' : 'chosen', source });
      emit(el, 'change', { values: opts(B).map(val), available: opts(A).map(val), moved: values, source });
      el.dispatchEvent(new Event('change', { bubbles: true }));
      announce(items.length === 1
        ? label$2(el, 'moved-one', '{item} moved to {list}', { item: items[0].textContent.trim(), list: title(to) })
        : label$2(el, 'moved-many', '{count} items moved to {list}', { count: items.length, list: title(to) }));
      return items.length;
    }
    const moveSelected = (L, source) => {
      const chosen = sel(L);
      const s = state.get(L);
      return transfer(L, chosen.length ? chosen : (s.active && !isOptOff(s.active) ? [s.active] : []), source);
    };

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };

    for (const L of lists) {
      on(L, 'focus', () => { ensureActive(L); const a = state.get(L).active; if (a) reveal(L, a); });
      on(L, 'keydown', (e) => {
        if (e.isComposing || isDisabled()) return;
        const s = state.get(L);
        const list = opts(L);
        ensureActive(L);
        const cur = Math.max(0, list.indexOf(s.active));
        const go = (i) => {
          const o = list[Math.min(list.length - 1, Math.max(0, i))];
          if (!o) return;
          if (e.shiftKey && !e.ctrlKey && !e.metaKey) range(L, o);
          else if (!e.ctrlKey && !e.metaKey) s.anchor = o;
          setActive(L, o);
          syncChrome();
        };
        const page = Math.max(1, Math.floor(L.clientHeight / (list[0] ? list[0].offsetHeight || 1 : 1)) - 1);
        const k = e.key;
        if (e.altKey && !e.ctrlKey && !e.metaKey) {
          const fwd = L === A;
          const towardOther = k === (fwd ? 'ArrowDown' : 'ArrowUp') || k === (fwd === !rtl() ? 'ArrowRight' : 'ArrowLeft');
          if (towardOther) { e.preventDefault(); moveSelected(L, 'keyboard'); }
          return;
        }
        if (k === 'ArrowDown') { e.preventDefault(); go(cur + 1); }
        else if (k === 'ArrowUp') { e.preventDefault(); go(cur - 1); }
        else if (k === 'Home') { e.preventDefault(); go(0); if (e.shiftKey && (e.ctrlKey || e.metaKey)) range(L, list[0]); }
        else if (k === 'End') { e.preventDefault(); go(list.length - 1); if (e.shiftKey && (e.ctrlKey || e.metaKey)) range(L, list[list.length - 1]); }
        else if (k === 'PageDown') { e.preventDefault(); go(cur + page); }
        else if (k === 'PageUp') { e.preventDefault(); go(cur - page); }
        else if (k === ' ') {
          e.preventDefault();
          if (!s.active || locked()) return;
          if (e.shiftKey) range(L, s.active); else { choose(s.active); s.anchor = s.active; }
          syncChrome();
        } else if ((k === 'a' || k === 'A') && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          if (locked()) return;
          const all = movable(L);
          if (!all.length) return; // nothing to select, and nothing to announce
          const every = all.every((o) => o.getAttribute('aria-selected') === 'true');
          all.forEach((o) => o.setAttribute('aria-selected', String(!every)));
          syncChrome();
        } else if (k === 'Enter') {
          e.preventDefault();
          moveSelected(L, 'keyboard');
        } else if (k === 'Escape') {
          if (!locked() && sel(L).length) { e.preventDefault(); e.stopPropagation(); list.forEach((o) => o.setAttribute('aria-selected', 'false')); syncChrome(); }
        } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          clearTimeout(s.timer); s.buffer += k.toLowerCase(); s.timer = setTimeout(() => { s.buffer = ''; }, 600);
          const from = s.buffer.length > 1 ? cur : cur + 1;
          const ordered = [...list.slice(from), ...list.slice(0, from)];
          const hit = ordered.find((o) => o.textContent.trim().toLowerCase().startsWith(s.buffer));
          if (hit) { s.anchor = hit; setActive(L, hit); }
        }
      });
      on(L, 'click', (e) => {
        const o = e.target.closest('[role="option"]');
        if (!o || o.parentElement !== L || isDisabled()) return;
        const s = state.get(L);
        L.focus({ preventScroll: true });
        if (!locked()) { if (e.shiftKey) range(L, o); else { choose(o); s.anchor = o; } }
        setActive(L, o);
        syncChrome();
      });
      on(L, 'dblclick', (e) => {
        const o = e.target.closest('[role="option"]');
        if (o && o.parentElement === L) transfer(L, [o], 'pointer');
      });
    }
    on(actions, 'click', (e) => {
      const b = e.target.closest('button[data-atlas-move]');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      const kind = b.getAttribute('data-atlas-move');
      if (kind === 'all') transfer(b._from, movable(b._from), 'pointer'); else transfer(b._from, sel(b._from), 'pointer');
    });

    const form = el.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { api.value = initialChosen.map((id) => val(document.getElementById(id))); }));
    const mo = new MutationObserver(syncChrome);
    mo.observe(el, { attributes: true, attributeFilter: ['data-disabled', 'data-readonly'] });

    let ro;
    if (!el.hasAttribute('data-layout') && ownStacked && typeof ResizeObserver !== 'undefined') {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      let roRaf = 0;
      ro = new ResizeObserver(() => {
        if (roRaf) return;
        roRaf = requestAnimationFrame(() => { roRaf = 0; const w = el.getBoundingClientRect().width; if (!w) return; const want = w < STACK_AT_REM * rem; if (el.hasAttribute('data-stacked') !== want) el.toggleAttribute('data-stacked', want); });
      });
      ro.observe(el);
    }

    const api = {
      get values() { return opts(B).map(val); },
      get available() { return opts(A).map(val); },
      get selected() { return [...sel(A), ...sel(B)].map(val); },
      set value(vs) {
        const want = new Set(vs.map(String));
        for (const o of [...opts(A), ...opts(B)].sort((x, y) => order.get(x) - order.get(y))) { o.setAttribute('aria-selected', 'false'); insertSorted(want.has(val(o)) ? B : A, o); }
        for (const L of lists) { state.get(L).active = null; ensureActive(L); }
        syncChrome();
      },
      get value() { return opts(B).map(val); },
      move(vs, to = 'chosen') {
        const from = to === 'chosen' ? A : B; const want = new Set(vs.map(String));
        return transfer(from, opts(from).filter((o) => want.has(val(o))), 'api');
      },
      moveAll(to = 'chosen') { const from = to === 'chosen' ? A : B; return transfer(from, movable(from), 'api'); },
    };
    el.atlasTransferList = api;
    for (const L of lists) ensureActive(L);
    syncChrome();
    return () => {
      off.forEach((f) => f());
      for (const L of lists) clearTimeout(state.get(L).timer);
      mo.disconnect();
      if (ro) { ro.disconnect(); if (roRaf) cancelAnimationFrame(roRaf); }
      hiddenWrap.remove();
      if (ownActions) actions.remove(); else buttons.forEach((b) => b.remove());
      for (const L of lists) {
        hints.get(L).remove();
        const countEl = counts.get(L);
        if (countEl && ownCounts.has(countEl)) countEl.remove();
        ['aria-activedescendant', 'aria-multiselectable', 'tabindex', 'aria-disabled', 'aria-readonly', 'data-empty-text'].forEach((a) => L.removeAttribute(a));
        const d = (L.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && !x.startsWith('atlas-tl-hint'));
        if (d.length) L.setAttribute('aria-describedby', d.join(' ')); else L.removeAttribute('aria-describedby');
      }
      if (ownStacked) el.removeAttribute('data-stacked');
      for (const [o, a] of preAttr) {
        o.removeAttribute('data-active');
        if (a.id === null) o.removeAttribute('id'); else o.setAttribute('id', a.id);
        if (a.selected === null) o.removeAttribute('aria-selected'); else o.setAttribute('aria-selected', a.selected);
      }
      el.removeAttribute('data-atlas-value');
      delete el.atlasTransferList;
    };
  });
}

// ==========================================================================
// Component: inline-edit (Atlas.extended)
// ==========================================================================
// Inline edit: text that turns into an input in place. Progressive enhancement of
// <div class="atlas-inline-edit" data-atlas-inline-edit> holding a <label> (optional) and an <input> or <textarea class="atlas-inline-edit__input">.
// Without JavaScript the input is a normal always-editable field. With it, a button shows the value; click, Enter, Space or F2 starts editing.
// Enter saves (Ctrl/Cmd+Enter in a textarea), Escape cancels, focus returns to the display button.
// Attributes: data-atlas-blur (save|cancel|none, default save), data-atlas-buttons="false" (hide the save/cancel buttons),
// data-atlas-placeholder (text shown when empty), data-atlas-trim="false". Native input attributes drive validation, disabled, readonly and invalid.

const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-width="2" stroke-linecap="round"/></svg>';

function init$9(root = document) {
  return enhance('inline-edit', root, '.atlas-inline-edit[data-atlas-inline-edit]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const input = el.querySelector('.atlas-inline-edit__input, input:not([type="hidden"]), textarea');
    if (!input) return undefined;
    input.classList.add('atlas-inline-edit__input');
    const multiline = input.tagName === 'TEXTAREA';
    if (multiline) el.setAttribute('data-multiline', '');
    const lab = el.querySelector('label.atlas-inline-edit__label, label');
    if (!input.id) input.id = uid('atlas-ie');
    const autoPlaceholder = !!a('placeholder') && !input.hasAttribute('placeholder');
    if (autoPlaceholder) input.setAttribute('placeholder', a('placeholder'));

    const fieldName = () => (lab ? lab.textContent.trim() : (input.getAttribute('aria-label') || '')) || label$2(el, 'field', 'value');
    const placeholderText = () => a('placeholder') || input.getAttribute('placeholder') || label$2(el, 'empty', 'Add a value');
    const trimOn = () => a('trim') !== 'false' && !multiline;

    // Display (view) part.
    const view = document.createElement('div');
    view.className = 'atlas-inline-edit__view';
    const value = document.createElement('span');
    value.className = 'atlas-inline-edit__value';
    let display = null;
    let icon = null;
    const buildDisplay = () => {
      if (display) display.remove();
      const interactive = !input.readOnly;
      display = document.createElement(interactive ? 'button' : 'span');
      display.className = 'atlas-inline-edit__display';
      if (interactive) {
        display.type = 'button';
        display.disabled = input.disabled;
        icon = document.createElement('span');
        icon.className = 'atlas-inline-edit__icon';
        icon.innerHTML = PENCIL; // static constant
        display.append(value, icon);
      } else { display.append(value); icon = null; }
      view.appendChild(display);
    };
    // Editor part: the author's input plus save and cancel.
    const editor = document.createElement('span');
    editor.className = 'atlas-inline-edit__editor';
    editor.hidden = true;
    const hint = document.createElement('span');
    hint.className = 'atlas-sr-only';
    hint.id = uid('atlas-ie-hint');
    const mkBtn = (cls, icn, key, fb) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `atlas-icon-button atlas-inline-edit__${cls}`;
      b.setAttribute('data-variant', cls === 'save' ? 'primary' : 'secondary');
      if (el.hasAttribute('data-size')) b.setAttribute('data-size', el.getAttribute('data-size'));
      b.setAttribute('aria-label', label$2(el, key, fb, { label: fieldName() }));
      b.innerHTML = icn; // static constants
      return b;
    };
    const showButtons = a('buttons') !== 'false';
    const saveBtn = showButtons ? mkBtn('save', CHECK, 'save', 'Save {label}') : null;
    const cancelBtn = showButtons ? mkBtn('cancel', X, 'cancel', 'Cancel editing {label}') : null;
    input.before(view);
    view.after(editor);
    editor.append(input, hint);
    if (saveBtn) editor.append(saveBtn, cancelBtn);

    // Error text
    let err = el.querySelector('.atlas-field__error');
    let ownErr = false;
    if (!err) { err = document.createElement('p'); err.className = 'atlas-field__error'; err.hidden = true; el.appendChild(err); ownErr = true; }
    if (!err.id) err.id = uid('atlas-ie-error');
    const wasInvalidAtStart = input.getAttribute('aria-invalid') === 'true';
    err.hidden = !(wasInvalidAtStart && err.textContent.trim());
    const setError = (msg) => {
      err.textContent = msg || '';
      err.hidden = !msg;
      if (msg) { input.setAttribute('aria-invalid', 'true'); announce(msg); } else input.removeAttribute('aria-invalid');
      describe(input, err.id, !!msg);
      el.toggleAttribute('data-invalid', !!msg || input.getAttribute('aria-invalid') === 'true');
    };
    describe(input, hint.id, true);
    hint.textContent = label$2(el, 'hint', multiline ? 'Press Control or Command Enter to save, Escape to cancel.' : 'Press Enter to save, Escape to cancel.');

    let committed = input.value;
    let editing = false;
    const lockedNow = () => input.disabled || input.readOnly;
    const renderValue = () => {
      const empty = committed === '';
      value.textContent = empty ? placeholderText() : committed;
      el.toggleAttribute('data-empty', empty);
      if (display && display.tagName === 'BUTTON') display.setAttribute('aria-label', label$2(el, 'edit', 'Edit {label}: {value}', { label: fieldName(), value: empty ? placeholderText() : committed }));
      if (display && display.tagName !== 'BUTTON' && empty) display.removeAttribute('aria-label');
      el.toggleAttribute('data-disabled', input.disabled);
      el.toggleAttribute('data-readonly', input.readOnly);
      el.toggleAttribute('data-invalid', input.getAttribute('aria-invalid') === 'true');
    };
    const rebuild = () => { buildDisplay(); renderValue(); view.hidden = editing; };

    function exit(returnFocus) {
      editing = false;
      editor.hidden = true; view.hidden = false;
      el.removeAttribute('data-editing');
      if (returnFocus && display && display.tagName === 'BUTTON') display.focus();
    }
    function start(source = 'keyboard') {
      if (editing || lockedNow()) return;
      if (emit(el, 'beforeedit', { value: committed, source }, { cancelable: true }).defaultPrevented) return;
      editing = true;
      view.hidden = true; editor.hidden = false;
      el.setAttribute('data-editing', '');
      input.focus();
      if (multiline) input.setSelectionRange(input.value.length, input.value.length); else input.select();
      emit(el, 'edit', { value: committed, source });
    }
    function save(source = 'keyboard', returnFocus = true) {
      if (!editing) return true;
      if (trimOn()) input.value = input.value.trim();
      const v = input.value;
      if (!input.checkValidity()) {
        setError(input.validationMessage || label$2(el, 'invalid', 'Enter a valid value'));
        emit(el, 'invalid', { value: v, source });
        if (source !== 'blur') input.focus();
        return false;
      }
      if (v === committed) { setError(''); exit(returnFocus); return true; }
      if (emit(el, 'beforesave', { value: v, previous: committed, source }, { cancelable: true }).defaultPrevented) {
        if (source !== 'blur') input.focus();
        return false; // the listener explains why through atlasInlineEdit.setError()
      }
      const previous = committed;
      committed = v;
      setError('');
      renderValue();
      exit(returnFocus);
      emit(el, 'save', { value: v, previous, source });
      announce(label$2(el, 'saved', '{label} saved', { label: fieldName() }));
      return true;
    }
    function cancel(source = 'keyboard', returnFocus = true) {
      if (!editing) return;
      input.value = committed;
      setError('');
      renderValue();
      exit(returnFocus);
      emit(el, 'cancel', { value: committed, source });
      announce(label$2(el, 'cancelled', 'Edit cancelled'));
    }

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    on(view, 'click', (e) => { if (e.target.closest('button.atlas-inline-edit__display')) start(e.detail > 0 ? 'pointer' : 'keyboard'); });
    on(view, 'keydown', (e) => { if (e.key === 'F2' && e.target.closest('button.atlas-inline-edit__display')) { e.preventDefault(); start('keyboard'); } });
    if (lab) on(lab, 'click', (e) => { if (!editing && !lockedNow()) { e.preventDefault(); start('pointer'); } });
    on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel('keyboard'); return; }
      if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey) && !e.shiftKey) { e.preventDefault(); save('keyboard'); }
    });
    on(input, 'input', () => { if (input.getAttribute('aria-invalid') === 'true' && editing) setError(''); });
    on(editor, 'pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // keep focus in the input so the buttons do not trigger blur handling
    on(editor, 'click', (e) => {
      const b = e.target.closest('button');
      if (b === saveBtn) save(e.detail > 0 ? 'pointer' : 'keyboard');
      else if (b === cancelBtn) cancel(e.detail > 0 ? 'pointer' : 'keyboard');
    });
    on(editor, 'focusout', (e) => {
      if (!editing || (e.relatedTarget && editor.contains(e.relatedTarget)) || !document.hasFocus()) return;
      const blurAttr = a('blur');
      const mode = blurAttr === 'cancel' || blurAttr === 'none' ? blurAttr : 'save';
      if (mode === 'save') save('blur', false); else if (mode === 'cancel') cancel('blur', false);
    });
    const form = el.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { if (editing) exit(false); committed = input.value; setError(''); renderValue(); }));
    // A committed value that fails validation would otherwise block submit on an input hidden inside the closed editor.
    on(input, 'invalid', (e) => {
      if (editing) return;
      e.preventDefault();
      start('submit');
      if (editing) save('submit');
    });
    let lockKey = `${input.disabled}${input.readOnly}`;
    const mo = new MutationObserver(() => {
      const k = `${input.disabled}${input.readOnly}`;
      if (k === lockKey) { renderValue(); return; } // only aria-invalid changed: keep the focused button
      lockKey = k;
      if (editing && lockedNow()) exit(false);
      rebuild();
    });
    mo.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly', 'aria-invalid'] });

    rebuild();
    if (wasInvalidAtStart) el.setAttribute('data-invalid', '');
    el.atlasInlineEdit = {
      get value() { return committed; },
      set value(v) { committed = String(v); input.value = committed; renderValue(); },
      get editing() { return editing; },
      edit: () => start('api'),
      save: () => save('api'),
      cancel: () => cancel('api'),
      setError,
    };
    return () => {
      off.forEach((f) => f());
      mo.disconnect();
      if (editing) { input.value = committed; }
      view.remove();
      editor.before(input);
      editor.remove();
      if (ownErr) err.remove();
      describe(input, hint.id, false);
      if (autoPlaceholder) input.removeAttribute('placeholder');
      el.removeAttribute('data-editing'); el.removeAttribute('data-empty'); el.removeAttribute('data-multiline');
      delete el.atlasInlineEdit;
    };
  });
}

// ==========================================================================
// Component: copy-button (Atlas.extended)
// ==========================================================================
// Copy button: copies text to the clipboard and confirms it. Progressive enhancement of a button that also has .atlas-button or .atlas-icon-button:
// <button type="button" class="atlas-button atlas-copy-button" data-atlas-copy-button data-atlas-copy-text="npm i atlas">Copy</button>
// Source: data-atlas-copy-text (literal) or data-atlas-copy-target (selector of an element or field whose text/value is copied).
// Uses navigator.clipboard where available (secure context), else a selection and execCommand('copy') fallback.
// Confirmation: icon and label swap for data-atlas-reset ms (default 2000) and the polite live region announces it. Icon-only buttons keep their aria-label.
// Labels: data-atlas-label-copied, -copy-failed, -announce-copied. State is exposed as data-state="idle|copied|error".

const svg = (kind, d) => `<svg viewBox="0 0 24 24" aria-hidden="true" data-icon="${kind}">${d}</svg>`;
const ICONS = svg('copy', '<rect x="9" y="9" width="11" height="11" rx="2" stroke-width="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9" stroke-width="2" stroke-linecap="round"/>')
  + svg('check', '<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
  + svg('error', '<circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 7.5v5.5M12 16.5v.01" stroke-width="2" stroke-linecap="round"/>');

/** Selection-based fallback for insecure contexts and older browsers. Returns true when the browser accepted the copy. */
function legacyCopy(text, host) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.setAttribute('aria-hidden', 'true');
  ta.tabIndex = -1;
  ta.className = 'atlas-copy-buffer';
  (host.closest('dialog[open], [popover]') || document.body).appendChild(ta);
  const prev = document.activeElement;
  const sel = document.getSelection();
  const saved = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
  ta.remove();
  if (saved && sel) { sel.removeAllRanges(); sel.addRange(saved); }
  if (prev && prev.focus) prev.focus({ preventScroll: true });
  return ok;
}

function init$8(root = document) {
  return enhance('copy-button', root, '.atlas-copy-button[data-atlas-copy-button]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const original = el.innerHTML;
    const text = el.textContent.trim();
    const iconOnly = !text;
    const icon = document.createElement('span');
    icon.className = 'atlas-copy-button__icon';
    icon.innerHTML = ICONS; // static constants
    let lab = null; let idle = null; let done = null;
    el.textContent = '';
    el.appendChild(icon);
    if (!iconOnly) {
      lab = document.createElement('span');
      lab.className = 'atlas-copy-button__label';
      idle = document.createElement('span'); idle.textContent = text; idle.setAttribute('data-for', 'idle');
      done = document.createElement('span'); done.setAttribute('data-for', 'done'); done.setAttribute('aria-hidden', 'true');
      lab.append(idle, done);
      el.appendChild(lab);
    }
    el.setAttribute('data-state', 'idle');
    let timer = 0;

    const source = () => {
      if (a('copy-text') !== null) return a('copy-text');
      const t = a('copy-target') && document.querySelector(a('copy-target'));
      if (!t) return '';
      return 'value' in t && typeof t.value === 'string' ? t.value : t.textContent.trim();
    };
    const setState = (s) => {
      el.setAttribute('data-state', s);
      if (!lab) return;
      // The visible text swaps; the hidden twin keeps the width stable so the layout does not jump.
      const showDone = s !== 'idle';
      idle.toggleAttribute('data-hidden', showDone); idle.setAttribute('aria-hidden', String(showDone));
      done.toggleAttribute('data-hidden', !showDone); done.setAttribute('aria-hidden', String(!showDone));
      done.textContent = s === 'error' ? label$2(el, 'copy-failed', 'Copy failed') : label$2(el, 'copied', 'Copied');
    };
    if (lab) setState('idle');

    async function copy(src = 'keyboard') {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
      const value = source();
      if (emit(el, 'beforecopy', { text: value, source: src }, { cancelable: true }).defaultPrevented) return false;
      let method = null;
      if (value !== '' && navigator.clipboard && window.isSecureContext) {
        try { await navigator.clipboard.writeText(value); method = 'clipboard'; } catch (_) { method = null; }
      }
      if (!method && value !== '') method = legacyCopy(value, el) ? 'fallback' : null;
      clearTimeout(timer);
      if (method) {
        setState('copied');
        announce(label$2(el, 'announce-copied', 'Copied to clipboard'));
        emit(el, 'copy', { text: value, method, source: src });
      } else {
        setState('error');
        announce(label$2(el, 'announce-failed', 'Copy failed. Select the text and copy it manually.'), { politeness: 'assertive' });
        emit(el, 'copyerror', { reason: value === '' ? 'empty' : 'blocked', source: src });
      }
      const ms = Number(a('reset'));
      timer = setTimeout(() => setState('idle'), Number.isFinite(ms) && a('reset') !== null ? ms : 2000);
      return !!method;
    }
    const onClick = (e) => copy(e.detail > 0 ? 'pointer' : 'keyboard');
    el.addEventListener('click', onClick);
    el.atlasCopyButton = { copy: () => copy('api'), get state() { return el.getAttribute('data-state'); } };
    return () => {
      el.removeEventListener('click', onClick);
      clearTimeout(timer);
      el.innerHTML = original;
      el.removeAttribute('data-state');
      delete el.atlasCopyButton;
    };
  });
}

// ==========================================================================
// Component: bottom-sheet (Atlas.extended)
// ==========================================================================
// bottom-sheet: native <dialog>. Modal (showModal) gets the browser focus trap, inert page, Esc and top layer from the dialog component in atlas.js;
// data-atlas-modal="false" opens it non-modal (show()) with Escape handled here. Adds: triggers (data-atlas-sheet="id"),
// drag to resize or dismiss on the handle, snap points (data-atlas-snaps="40,70,100", percent of the viewport height) with a
// keyboard operable handle button (ArrowUp/Down, Home/End), and atlas:snap.

const openBottomSheet = (el, opener = document.activeElement) => {
  if (el.getAttribute('data-atlas-modal') === 'false') { el._atlasOpener = opener; if (!el.open) el.show(); } else openDialog$1(el, opener);
};

const DISMISS_RATIO = 0.35;

const init$7 = enhancer('dialog.atlas-bottom-sheet', (el) => {
  const d = disposer();
  el.id ||= uid('atlas-bottom-sheet');
  d.add(setupDialog(el));
  const modal = () => el.getAttribute('data-atlas-modal') !== 'false';
  const vh = () => document.documentElement.clientHeight;
  const snaps = (hook(el, 'snaps') || '').split(',').map((n) => Number(n.trim())).filter((n) => n > 0 && n <= 100).sort((a, b) => a - b);
  let snap = Math.max(0, Number(hook(el, 'snap-start')) || 0);
  const handle = el.querySelector('.atlas-bottom-sheet__handle');
  if (handle?.tagName === 'BUTTON') {
    if (!handle.hasAttribute('aria-label') && !handle.hasAttribute('aria-labelledby')) handle.setAttribute('aria-label', 'Resize sheet');
    if (snaps.length) { handle.setAttribute('aria-controls', el.id); }
  } else if (handle) handle.setAttribute('aria-hidden', 'true');
  const narrow = () => !matchMedia('(min-width: 48rem)').matches;

  const apply = (i, { silent = false } = {}) => {
    snap = Math.min(Math.max(i, 0), snaps.length - 1);
    if (snaps.length) el.style.setProperty('--_snap', `${snaps[snap]}dvh`);
    if (!silent) emit(el, 'snap', { index: snap, percent: snaps[snap] ?? null });
  };
  if (snaps.length) apply(snap, { silent: true });

  // A body that scrolls must be reachable by keyboard when it holds nothing focusable (2.1.1).
  const body = el.querySelector('.atlas-bottom-sheet__body');
  const fixScroll = () => {
    if (!body) return;
    const scrolls = body.scrollHeight > body.clientHeight + 1;
    const hasFocusable = !!body.querySelector('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])');
    if (scrolls && !hasFocusable) { body.setAttribute('tabindex', '0'); body.setAttribute('data-atlas-scroll-focus', ''); } else if (body.hasAttribute('data-atlas-scroll-focus')) { body.removeAttribute('tabindex'); body.removeAttribute('data-atlas-scroll-focus'); }
  };
  if (body && typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(fixScroll); ro.observe(body); ro.observe(el); d.add(() => ro.disconnect()); }
  d.listen(el, 'atlas:snap', fixScroll);

  // Triggers: data-atlas-sheet="id" (modal or non-modal). A modal sheet also opens from commandfor/command="show-modal" (the dialog component in atlas.js).
  const triggers = [...document.querySelectorAll(`[data-atlas-sheet="${cssEscape(el.id)}"]`)];
  for (const t of triggers) {
    d.listen(t, 'click', () => { if (el.open && !modal()) requestClose(el, 'action'); else openBottomSheet(el, t); });
    t.setAttribute('aria-haspopup', 'dialog');
  }

  // Non-modal sheets are not closed by the browser on Escape.
  d.listen(el, 'keydown', (e) => { if (e.key === 'Escape' && el.open && !el.matches(':modal') && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); requestClose(el, 'escape'); } });

  // Handle keyboard (snap points).
  if (handle?.tagName === 'BUTTON' && snaps.length) {
    d.listen(handle, 'keydown', (e) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); apply(snap + 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); apply(snap - 1); }
      else if (e.key === 'Home') { e.preventDefault(); apply(0); }
      else if (e.key === 'End') { e.preventDefault(); apply(snaps.length - 1); }
    });
    d.listen(handle, 'click', () => { if (!handle._dragged) apply((snap + 1) % snaps.length); handle._dragged = false; });
  }

  // Drag on the handle and header: down dismisses (or lowers the snap), up raises the snap. Only on narrow screens.
  const surfaces = [handle, el.querySelector('.atlas-bottom-sheet__header')].filter(Boolean);
  for (const s of surfaces) {
    let id = null; let y0 = 0; let h0 = 0; let moved = false;
    d.listen(s, 'pointerdown', (e) => {
      if (!narrow() || !e.isPrimary || (e.button && e.button !== 0) || e.target.closest('button:not(.atlas-bottom-sheet__handle), a, input')) return;
      id = e.pointerId; y0 = e.clientY; h0 = el.getBoundingClientRect().height; moved = false;
      try { s.setPointerCapture?.(id); } catch { /* synthetic pointer */ }
    });
    d.listen(s, 'pointermove', (e) => {
      if (e.pointerId !== id) return;
      const dy = e.clientY - y0;
      if (!moved && Math.abs(dy) < 6) return;
      if (!moved) { moved = true; el.setAttribute('data-dragging', ''); if (handle) handle._dragged = true; }
      if (dy > 0 || !snaps.length) { el.style.setProperty('--_drag', `${Math.max(dy, 0)}px`); }
      else el.style.setProperty('--_snap', `${Math.min(h0 - dy, vh() * 0.92)}px`);
      if (dy > 0 && snaps.length && snap > 0) { el.style.setProperty('--_snap', `${Math.max(h0 - dy, 0)}px`); el.style.setProperty('--_drag', '0px'); }
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      try { s.releasePointerCapture?.(id); } catch { /* already released */ } id = null;
      if (!moved) return;
      const dy = e.clientY - y0; const h = el.getBoundingClientRect().height;
      el.removeAttribute('data-dragging');
      el.style.setProperty('--_drag', '0px');
      if (snaps.length) {
        const px = snaps.map((p) => (p / 100) * vh());
        const target = Math.min(h0 - dy, vh() * 0.92);
        if (target < px[0] * (1 - DISMISS_RATIO) && dy > 0) { apply(0, { silent: true }); requestClose(el, 'drag'); return; }
        let best = 0; px.forEach((p, i) => { if (Math.abs(p - target) < Math.abs(px[best] - target)) best = i; });
        apply(best);
      } else if (dy > Math.max(h * DISMISS_RATIO, 80)) requestClose(el, 'drag');
    };
    d.listen(s, 'pointerup', end);
    d.listen(s, 'pointercancel', (e) => { if (e.pointerId === id) { id = null; el.removeAttribute('data-dragging'); el.style.setProperty('--_drag', '0px'); if (snaps.length) apply(snap, { silent: true }); } });
  }
  d.add(() => { if (el.open) el.close(); });
  return d.run;
});

// ==========================================================================
// Component: range-slider (Atlas.extended)
// ==========================================================================
// Range slider: one or two thumbs on a custom track (APG slider and multi-thumb slider). Progressive enhancement.
// Without JavaScript the native <input type="range"> elements inside the control stay visible and working.
// <div class="atlas-range-slider" data-atlas-range-slider role="group" aria-labelledby=".."> .. <div class="atlas-range-slider__control"> <input type="range"> [<input type="range">] </div></div>
// Attributes: data-atlas-large-step (PageUp/PageDown, default a tenth of the range), data-atlas-min-gap (smallest distance between two thumbs),
// data-atlas-prefix / -suffix (value text), data-atlas-ticks (tick step, with data-atlas-tick-labels), data-orientation="vertical",
// data-disabled, data-readonly, data-invalid. min, max, step, value and name come from the native inputs, which keep the form value.

const clamp$1 = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const decimals = (n) => { const s = String(n); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };

function init$6(root = document) {
  return enhance('range-slider', root, '.atlas-range-slider[data-atlas-range-slider]', (el) => {
    const inputs = [...el.querySelectorAll('input[type="range"]')].slice(0, 2);
    if (!inputs.length) return undefined;
    const dual = inputs.length === 2;
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const min = num(inputs[0].getAttribute('min'), 0);
    const max = num(inputs[0].getAttribute('max'), 100);
    const step = num(inputs[0].getAttribute('step'), 1) > 0 ? num(inputs[0].getAttribute('step'), 1) : 1;
    const digits = Math.max(decimals(step), decimals(min));
    const large = num(a('large-step'), Math.max(step, Math.round((max - min) / 10 / step) * step));
    const gap = Math.min(Math.max(0, num(a('min-gap'), 0)), max - min);
    const prefix = a('prefix') || '';
    const suffix = a('suffix') || '';
    const snap = (v) => Number((min + Math.round((v - min) / step) * step).toFixed(digits));
    const vertical = () => el.getAttribute('data-orientation') === 'vertical';
    const nf = new Intl.NumberFormat(lang(el), { maximumFractionDigits: digits, minimumFractionDigits: digits });
    const fmt = (v) => `${prefix}${nf.format(v)}${suffix}`;

    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
      const lab = el.querySelector('.atlas-range-slider__label');
      if (lab) { if (!lab.id) lab.id = uid('atlas-range-label'); el.setAttribute('aria-labelledby', lab.id); }
    }
    const control = el.querySelector('.atlas-range-slider__control') || inputs[0].parentElement;
    const output = el.querySelector('.atlas-range-slider__output');
    const groupLabel = (() => {
      const id = el.getAttribute('aria-labelledby');
      const n = id ? document.getElementById(id.split(/\s+/)[0]) : el.querySelector('.atlas-range-slider__label');
      return n ? n.textContent.trim() : el.getAttribute('aria-label') || '';
    })();
    // Order the thumbs and enforce data-atlas-min-gap inside [min, max] so every ARIA range stays valid.
    const orderVals = (arr) => {
      if (!dual) return [arr[0]];
      let lo = arr[0] <= arr[1] ? arr[0] : arr[1];
      let hi = arr[0] <= arr[1] ? arr[1] : arr[0];
      if (hi - lo < gap) {
        lo = clamp$1(lo, min, max - gap);
        hi = clamp$1(hi < lo + gap ? lo + gap : hi, lo + gap, max);
        if (hi - lo < gap) lo = Math.max(min, hi - gap);
      }
      return [lo, hi];
    };
    let vals = orderVals(inputs.map((i) => clamp$1(snap(num(i.value, min)), min, max)));
    vals.forEach((v, i) => { inputs[i].value = String(v); });
    const defaults = vals.slice();

    // Track, fill, ticks, thumbs. The native inputs stay in the DOM (hidden) so the form value and events keep working.
    const track = document.createElement('span');
    track.className = 'atlas-range-slider__track';
    track.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.className = 'atlas-range-slider__fill';
    track.appendChild(fill);
    control.insertBefore(track, control.firstChild);
    let ticks = null;
    const tickStep = num(a('ticks'), 0);
    if (tickStep > 0 && max > min) {
      ticks = document.createElement('div');
      ticks.className = 'atlas-range-slider__ticks';
      ticks.setAttribute('aria-hidden', 'true');
      const showLabels = el.hasAttribute('data-atlas-tick-labels');
      for (let v = min; v <= max + 1e-9; v += tickStep) {
        const t = document.createElement('span');
        t.className = 'atlas-range-slider__tick';
        t.style.setProperty('--_p', String((v - min) / (max - min)));
        if (showLabels) t.textContent = fmt(Number(v.toFixed(digits)));
        ticks.appendChild(t);
      }
      control.insertAdjacentElement('afterend', ticks);
    }
    const names = inputs.map((inp, i) => inp.getAttribute('aria-label') || (inp.labels && inp.labels[0] && inp.labels[0].textContent.trim())
      || (dual ? `${groupLabel}, ${i ? label$2(el, 'max', 'maximum') : label$2(el, 'min', 'minimum')}` : groupLabel));
    const thumbs = inputs.map((inp, i) => {
      const t = document.createElement('span');
      t.className = 'atlas-range-slider__thumb';
      t.id = uid('atlas-range-thumb');
      t.setAttribute('role', 'slider');
      t.setAttribute('tabindex', '0');
      t.setAttribute('aria-label', names[i]);
      t.dataset.index = String(i);
      control.appendChild(t);
      inp.hidden = true;
      inp.setAttribute('tabindex', '-1');
      return t;
    });

    let disabled = false;
    let readonly = false;
    const limits = (i) => [i === 1 ? vals[0] + gap : min, i === 0 && dual ? vals[1] - gap : max];
    function render() {
      const span = max - min || 1;
      const p = vals.map((v) => (v - min) / span);
      control.style.setProperty('--_pa', dual ? String(p[0]) : '0');
      control.style.setProperty('--_pb', String(dual ? p[1] : p[0]));
      thumbs.forEach((t, i) => {
        const [lo, hi] = limits(i);
        t.style.setProperty('--_p', String(p[i]));
        t.setAttribute('aria-valuemin', String(lo));
        t.setAttribute('aria-valuemax', String(hi));
        t.setAttribute('aria-valuenow', String(vals[i]));
        t.setAttribute('aria-valuetext', fmt(vals[i]));
      });
      if (output) output.textContent = dual ? label$2(el, 'range', '{min} – {max}', { min: fmt(vals[0]), max: fmt(vals[1]) }) : fmt(vals[0]);
    }
    function refresh() {
      // data-disabled hides the real controls behind the thumbs; the native inputs carry the form value,
      // so they have to be disabled as well or a disabled slider still submits.
      const offByAttr = el.hasAttribute('data-disabled');
      inputs.forEach((inp) => {
        if (offByAttr && !inp.disabled) { inp.disabled = true; inp._atlasAttrDisabled = true; }
        else if (!offByAttr && inp._atlasAttrDisabled) { inp.disabled = false; inp._atlasAttrDisabled = false; }
      });
      disabled = offByAttr || inputs.some((i) => i.matches(':disabled'));
      readonly = el.hasAttribute('data-readonly');
      const describedby = el.getAttribute('aria-describedby');
      thumbs.forEach((t) => {
        t.setAttribute('aria-orientation', vertical() ? 'vertical' : 'horizontal');
        t.setAttribute('tabindex', disabled ? '-1' : '0');
        if (disabled) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        if (readonly) t.setAttribute('aria-readonly', 'true'); else t.removeAttribute('aria-readonly');
        if (el.hasAttribute('data-invalid')) t.setAttribute('aria-invalid', 'true'); else t.removeAttribute('aria-invalid');
        if (describedby) t.setAttribute('aria-describedby', describedby); else t.removeAttribute('aria-describedby');
      });
    }
    function setVal(i, v, source, commit) {
      if (disabled || readonly) return false;
      const [lo, hi] = limits(i);
      const next = clamp$1(snap(v), lo, hi);
      const changed = next !== vals[i];
      if (changed) {
        vals[i] = next;
        inputs[i].value = String(next);
        render();
        inputs[i].dispatchEvent(new Event('input', { bubbles: true }));
        emit(el, 'input', detail(source));
      }
      if (commit && changed) finish(i, source);
      return changed;
    }
    const detail = (source) => ({ value: dual ? vals.slice() : vals[0], values: vals.slice(), source });
    let dirty = -1;
    const finish = (i, source) => {
      inputs[i].dispatchEvent(new Event('change', { bubbles: true }));
      emit(el, 'change', detail(source));
      dirty = -1;
    };

    // Keyboard (APG slider). Arrows follow the reading direction on a horizontal slider.
    const onKeyDown = (e) => {
      const t = e.target.closest('.atlas-range-slider__thumb');
      if (!t || e.altKey || e.ctrlKey || e.metaKey) return;
      const i = Number(t.dataset.index);
      const rtl = !vertical() && isRtl$1(el);
      const [lo, hi] = limits(i);
      let v;
      switch (e.key) {
        case 'ArrowRight': v = vals[i] + (rtl ? -step : step); break;
        case 'ArrowUp': v = vals[i] + step; break;
        case 'ArrowLeft': v = vals[i] + (rtl ? step : -step); break;
        case 'ArrowDown': v = vals[i] - step; break;
        case 'PageUp': v = vals[i] + large; break;
        case 'PageDown': v = vals[i] - large; break;
        case 'Home': v = lo; break;
        case 'End': v = hi; break;
        default: return;
      }
      e.preventDefault();
      setVal(i, v, 'keyboard', true);
    };

    // Pointer: press on a thumb drags it; press on the track moves the nearest thumb there (a single pointer alternative to dragging).
    let drag = -1;
    let grab = 0;
    const fraction = (e) => {
      const r = control.getBoundingClientRect();
      const thumb = thumbs[0].getBoundingClientRect();
      const size = vertical() ? thumb.height : thumb.width;
      let f;
      if (vertical()) f = 1 - (e.clientY - r.top - size / 2) / ((r.height - size) || 1);
      else { f = (e.clientX - r.left - size / 2) / ((r.width - size) || 1); if (isRtl$1(el)) f = 1 - f; }
      return clamp$1(f, 0, 1);
    };
    const toValue = (f) => min + f * (max - min);
    const onPointerDown = (e) => {
      if (e.button > 0 || disabled || readonly) return;
      const onThumb = e.target.closest('.atlas-range-slider__thumb');
      const f = fraction(e);
      const v = toValue(f);
      let i = 0;
      if (onThumb) { i = Number(onThumb.dataset.index); grab = (vals[i] - min) / (max - min || 1) - f; }
      else {
        grab = 0;
        if (dual) i = Math.abs(v - vals[0]) < Math.abs(v - vals[1]) || (vals[0] === vals[1] && v < vals[0]) ? 0 : 1;
      }
      e.preventDefault();
      thumbs[i].focus({ preventScroll: true });
      drag = i;
      dirty = -1;
      try { control.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      el.setAttribute('data-dragging', '');
      if (setVal(i, toValue(clamp$1(f + grab, 0, 1)), 'pointer', false)) dirty = i;
    };
    const onPointerMove = (e) => {
      if (drag < 0) return;
      const v = toValue(clamp$1(fraction(e) + grab, 0, 1));
      if (dual && vals[0] === vals[1] && v !== vals[0]) {
        const j = v > vals[0] ? 1 : 0;
        if (j !== drag) { drag = j; dirty = -1; thumbs[j].focus({ preventScroll: true }); }
      }
      if (setVal(drag, v, 'pointer', false)) dirty = drag;
    };
    const onPointerUp = (e) => {
      if (drag < 0) return;
      const i = drag;
      drag = -1;
      el.removeAttribute('data-dragging');
      try { control.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (dirty >= 0) finish(i, 'pointer');
    };
    const onFocusIn = (e) => {
      const t = e.target.closest && e.target.closest('.atlas-range-slider__thumb');
      if (t) thumbs.forEach((x) => { if (x === t) x.setAttribute('data-active', ''); else x.removeAttribute('data-active'); });
    };

    const form = el.closest('form');
    const onReset = () => setTimeout(() => {
      vals = orderVals(inputs.map((inp, i) => clamp$1(snap(num(inp.value, defaults[i])), min, max)));
      vals.forEach((v, i) => { inputs[i].value = String(v); });
      render();
    }, 0);
    const mo = new MutationObserver(() => { refresh(); });
    mo.observe(el, { attributes: true, attributeFilter: ['data-disabled', 'data-readonly', 'data-invalid', 'data-orientation', 'aria-describedby'] });

    control.addEventListener('keydown', onKeyDown);
    control.addEventListener('pointerdown', onPointerDown);
    control.addEventListener('pointermove', onPointerMove);
    control.addEventListener('pointerup', onPointerUp);
    control.addEventListener('pointercancel', onPointerUp);
    control.addEventListener('focusin', onFocusIn);
    if (form) form.addEventListener('reset', onReset);
    refresh();
    render();

    el.atlasRangeSlider = {
      get value() { return dual ? vals.slice() : vals[0]; },
      set value(v) {
        const before = vals.slice();
        const next = [].concat(v).slice(0, thumbs.length).map((x, i) => clamp$1(snap(num(x, vals[i])), min, max));
        while (next.length < thumbs.length) next.push(vals[next.length]);
        vals = orderVals(next);
        if (!vals.some((n, i) => n !== before[i])) return;
        vals.forEach((n, i) => { inputs[i].value = String(n); });
        render();
        inputs.forEach((inp, i) => {
          if (vals[i] !== before[i]) { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
        });
        emit(el, 'input', detail('api'));
        emit(el, 'change', detail('api'));
      },
      get values() { return vals.slice(); },
      get disabled() { return disabled; },
      set disabled(on) { el.toggleAttribute('data-disabled', !!on); refresh(); },
      refresh,
    };
    return () => {
      mo.disconnect();
      control.removeEventListener('keydown', onKeyDown);
      control.removeEventListener('pointerdown', onPointerDown);
      control.removeEventListener('pointermove', onPointerMove);
      control.removeEventListener('pointerup', onPointerUp);
      control.removeEventListener('pointercancel', onPointerUp);
      control.removeEventListener('focusin', onFocusIn);
      if (form) form.removeEventListener('reset', onReset);
      thumbs.forEach((t) => t.remove());
      track.remove();
      if (ticks) ticks.remove();
      inputs.forEach((i) => { i.hidden = false; i.removeAttribute('tabindex'); });
      delete el.atlasRangeSlider;
    };
  });
}

// ==========================================================================
// Component: color-picker (Atlas.extended)
// ==========================================================================
// Color picker: saturation/brightness area, hue slider, optional alpha slider, hex input and preset swatches. Progressive enhancement.
// <div class="atlas-color-picker" data-atlas-color-picker role="group" aria-label=".."><input class="atlas-color-picker__input" type="color" name="c" value="#1f6f4a"></div>
// Without JavaScript the native colour input is shown. Once enhanced it is hidden and a hidden field with the same name carries the value (#rrggbb, or #rrggbbaa when alpha is below 1).
// Attributes: data-atlas-alpha (adds the opacity slider and 8 digit hex), data-atlas-value (start colour), data-atlas-swatches ("#hex, Name=#hex"),
// data-disabled, data-readonly, data-invalid. Events: atlas:input while changing, atlas:change when committed, detail {value, rgb, hsv, source}.

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`).join(', ');
const hex2 = (n) => n.toString(16).padStart(2, '0');

function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
  return [r + m, g + m, b + m].map((n) => Math.round(n * 255));
}
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}
function parseHex(str, alpha = true) {
  const m = /^#?([0-9a-f]{3,8})$/i.exec(String(str).trim());
  if (!m) return null;
  let t = m[1];
  if (t.length === 3 || t.length === 4) t = [...t].map((c) => c + c).join('');
  if (t.length !== 6 && t.length !== 8) return null;
  if (t.length === 8 && !alpha) return null;
  return { r: parseInt(t.slice(0, 2), 16), g: parseInt(t.slice(2, 4), 16), b: parseInt(t.slice(4, 6), 16), a: t.length === 8 ? parseInt(t.slice(6), 16) / 255 : 1 };
}
const mk = (tag, cls, attrs = {}) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };

function init$5(root = document) {
  return enhance('color-picker', root, '.atlas-color-picker[data-atlas-color-picker]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const alphaOn = el.hasAttribute('data-atlas-alpha');
    const native = el.querySelector('input[type="color"], input.atlas-color-picker__input');
    const name = (native && native.name) || a('name') || '';
    const start = parseHex(a('value') || (native && native.value) || '#000000', alphaOn) || { r: 0, g: 0, b: 0, a: 1 };
    let { h, s, v } = rgbToHsv(start.r, start.g, start.b);
    let alpha = start.a;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    el.style.setProperty('--_hue-stops', HUE_STOPS);

    const rgb = () => hsvToRgb(h, s, v);
    function hexOf() {
      const [r, g, b] = rgb();
      return `#${hex2(r)}${hex2(g)}${hex2(b)}${alphaOn && alpha < 1 ? hex2(Math.round(alpha * 255)) : ''}`;
    }

    // Parts
    const area = mk('div', 'atlas-color-picker__area');
    const areaThumb = mk('span', 'atlas-color-picker__thumb', { role: 'slider', tabindex: '0', 'aria-label': label$2(el, 'area', 'Saturation and brightness'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'data-part': 'area' });
    area.appendChild(areaThumb);
    const row = mk('div', 'atlas-color-picker__row');
    const preview = mk('span', 'atlas-color-picker__preview', { 'aria-hidden': 'true' });
    const channels = mk('div', 'atlas-color-picker__channels');
    const hue = mk('div', 'atlas-color-picker__hue');
    const hueThumb = mk('span', 'atlas-color-picker__thumb', { role: 'slider', tabindex: '0', 'aria-label': label$2(el, 'hue', 'Hue'), 'aria-valuemin': '0', 'aria-valuemax': '360', 'data-part': 'hue' });
    hue.appendChild(hueThumb);
    channels.appendChild(hue);
    let alphaEl = null;
    let alphaThumb = null;
    if (alphaOn) {
      alphaEl = mk('div', 'atlas-color-picker__alpha');
      alphaThumb = mk('span', 'atlas-color-picker__thumb', { role: 'slider', tabindex: '0', 'aria-label': label$2(el, 'alpha', 'Opacity'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'data-part': 'alpha' });
      alphaEl.appendChild(alphaThumb);
      channels.appendChild(alphaEl);
    }
    row.append(preview, channels);

    const fields = mk('div', 'atlas-color-picker__fields');
    const hexId = uid('atlas-color-hex');
    const hexLabel = mk('label', 'atlas-color-picker__label', { for: hexId });
    hexLabel.textContent = label$2(el, 'hex', 'Hex');
    const hexInput = mk('input', 'atlas-text-field atlas-color-picker__hex', { id: hexId, type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', dir: 'ltr', maxlength: alphaOn ? '9' : '7' });
    fields.append(hexLabel, hexInput);
    let eyedropper = null;
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      eyedropper = mk('button', 'atlas-color-picker__eyedropper', { type: 'button', 'aria-label': label$2(el, 'eyedropper', 'Pick a colour from the screen') });
      eyedropper.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l4 4M4 20l1-4 9.5-9.5a2 2 0 012.8 0l.2.2a2 2 0 010 2.8L8 19l-4 1z"/><path d="M15 5l4 4"/></svg>';
      fields.appendChild(eyedropper);
    }
    const err = mk('p', 'atlas-field__error', { id: uid('atlas-color-err'), hidden: '' });
    const errText = label$2(el, 'invalid', alphaOn ? 'Enter a hex colour such as #1f6f4a or #1f6f4a80.' : 'Enter a hex colour such as #1f6f4a.');
    err.textContent = errText;

    const swatchSpecs = (a('swatches') || '').split(',').map((t) => t.trim()).filter(Boolean).map((t) => {
      const eq = t.indexOf('=');
      const nm = eq > 0 ? t.slice(0, eq).trim() : '';
      const c = parseHex(eq > 0 ? t.slice(eq + 1) : t, alphaOn);
      return c ? { name: nm, c, hex: `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${c.a < 1 ? hex2(Math.round(c.a * 255)) : ''}` } : null;
    }).filter(Boolean);
    let presets = null;
    const swatchBtns = [];
    if (swatchSpecs.length) {
      presets = mk('div', 'atlas-color-picker__swatches', { role: 'group', 'aria-label': label$2(el, 'presets', 'Preset colours') });
      for (const sp of swatchSpecs) {
        const b = mk('button', 'atlas-color-picker__swatch', { type: 'button', 'aria-label': sp.name ? `${sp.name} ${sp.hex}` : sp.hex, 'aria-pressed': 'false' });
        b.style.setProperty('--_swatch', `rgb(${sp.c.r} ${sp.c.g} ${sp.c.b} / ${sp.c.a})`);
        b.dataset.hex = sp.hex;
        presets.appendChild(b);
        swatchBtns.push(b);
      }
    }
    const hidden = mk('input', '', { type: 'hidden' });
    if (name) hidden.name = name;
    if (native) { native.removeAttribute('name'); native.hidden = true; native.setAttribute('tabindex', '-1'); }
    el.append(area, row, fields, err);
    if (presets) el.appendChild(presets);
    el.appendChild(hidden);

    // State to DOM
    let editing = false;
    let disabled = false;
    let readonly = false;
    const pct = (n) => Math.round(n * 100);
    function render() {
      const [r, g, b] = rgb();
      el.style.setProperty('--_hue-color', `hsl(${h} 100% 50%)`);
      el.style.setProperty('--_opaque', `rgb(${r} ${g} ${b})`);
      el.style.setProperty('--_color', `rgb(${r} ${g} ${b} / ${alpha})`);
      area.style.setProperty('--_s', String(s));
      area.style.setProperty('--_v', String(v));
      hue.style.setProperty('--_p', String(h / 360));
      areaThumb.setAttribute('aria-valuenow', String(pct(s)));
      areaThumb.setAttribute('aria-valuetext', label$2(el, 'area-text', 'Saturation {s}%, brightness {v}%', { s: pct(s), v: pct(v) }));
      hueThumb.setAttribute('aria-valuenow', String(Math.round(h)));
      hueThumb.setAttribute('aria-valuetext', label$2(el, 'hue-text', '{h} degrees', { h: Math.round(h) }));
      if (alphaThumb) {
        alphaEl.style.setProperty('--_p', String(alpha));
        alphaThumb.setAttribute('aria-valuenow', String(pct(alpha)));
        alphaThumb.setAttribute('aria-valuetext', label$2(el, 'alpha-text', '{a}% opacity', { a: pct(alpha) }));
      }
      const hx = hexOf();
      if (!editing) hexInput.value = hx;
      const six = hx.slice(0, 7);
      hidden.value = hx;
      if (native) native.value = six;
      for (const bt of swatchBtns) bt.setAttribute('aria-pressed', String(bt.dataset.hex === hx));
    }
    const detail = (source) => ({ value: hexOf(), rgb: { r: rgb()[0], g: rgb()[1], b: rgb()[2], a: Math.round(alpha * 100) / 100 }, hsv: { h: Math.round(h), s: Math.round(s * 100) / 100, v: Math.round(v * 100) / 100 }, source });
    function changed(source, commit) {
      render();
      hidden.dispatchEvent(new Event('input', { bubbles: true }));
      emit(el, 'input', detail(source));
      if (commit) { hidden.dispatchEvent(new Event('change', { bubbles: true })); emit(el, 'change', detail(source)); }
    }
    function setFromRgb(c, source, commit) {
      const t = rgbToHsv(c.r, c.g, c.b);
      if (t.s > 0 && t.v > 0) h = t.h; // hue is undefined for grey and black: keep the last one
      if (t.v > 0) s = t.s; // saturation is undefined for black
      v = t.v;
      alpha = alphaOn ? c.a : 1;
      changed(source, commit);
    }
    const setError = (on) => {
      err.hidden = !on;
      if (on) { hexInput.setAttribute('aria-invalid', 'true'); describe(hexInput, err.id, true); }
      else { if (!el.hasAttribute('data-invalid')) hexInput.removeAttribute('aria-invalid'); describe(hexInput, err.id, false); }
    };
    function refresh() {
      disabled = el.hasAttribute('data-disabled') || (!!native && native.matches(':disabled'));
      readonly = el.hasAttribute('data-readonly');
      for (const t of [areaThumb, hueThumb, alphaThumb]) {
        if (!t) continue;
        t.setAttribute('tabindex', disabled ? '-1' : '0');
        if (disabled) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        if (readonly) t.setAttribute('aria-readonly', 'true'); else t.removeAttribute('aria-readonly');
      }
      hexInput.disabled = disabled;
      hexInput.readOnly = readonly;
      hidden.disabled = disabled;
      if (eyedropper) eyedropper.disabled = disabled || readonly;
      for (const b of swatchBtns) { b.disabled = disabled; if (readonly) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }
      if (el.hasAttribute('data-invalid')) hexInput.setAttribute('aria-invalid', 'true'); else if (err.hidden) hexInput.removeAttribute('aria-invalid');
      const db = el.getAttribute('aria-describedby');
      if (db) { for (const t of [areaThumb, hueThumb, alphaThumb]) if (t) t.setAttribute('aria-describedby', db); db.split(/\s+/).forEach((id) => describe(hexInput, id, true)); }
    }
    const locked = () => disabled || readonly;

    // Pointer: the area and the rails are the pointer surface, the thumbs are the focusable sliders.
    function bindDrag(surface, thumb, apply) {
      let on = false;
      const frac = (e) => {
        const r = surface.getBoundingClientRect();
        let fx = (e.clientX - r.left) / (r.width || 1);
        if (isRtl$1(el)) fx = 1 - fx;
        return [clamp(fx, 0, 1), clamp((e.clientY - r.top) / (r.height || 1), 0, 1)];
      };
      surface.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || locked()) return;
        e.preventDefault();
        thumb.focus({ preventScroll: true });
        on = true;
        try { surface.setPointerCapture(e.pointerId); } catch (err2) { /* synthetic */ }
        el.setAttribute('data-dragging', '');
        apply(...frac(e), 'pointer');
        changed('pointer', false);
      });
      surface.addEventListener('pointermove', (e) => { if (!on) return; apply(...frac(e), 'pointer'); changed('pointer', false); });
      const up = (e) => {
        if (!on) return;
        on = false;
        el.removeAttribute('data-dragging');
        try { surface.releasePointerCapture(e.pointerId); } catch (err2) { /* ignore */ }
        changed('pointer', true);
      };
      surface.addEventListener('pointerup', up);
      surface.addEventListener('pointercancel', up);
    }
    bindDrag(area, areaThumb, (fx, fy) => { s = fx; v = 1 - fy; });
    bindDrag(hue, hueThumb, (fx) => { h = fx * 360; });
    if (alphaEl) bindDrag(alphaEl, alphaThumb, (fx) => { alpha = Math.round(fx * 100) / 100; });

    // Keyboard (APG slider; the area is a two dimensional slider). Arrows follow the reading direction.
    const horiz = (e) => (e.key === 'ArrowRight' ? (isRtl$1(el) ? -1 : 1) : e.key === 'ArrowLeft' ? (isRtl$1(el) ? 1 : -1) : 0);
    function onKey(e) {
      const t = e.target.closest('.atlas-color-picker__thumb');
      if (!t || e.altKey || e.ctrlKey || e.metaKey || locked()) return;
      const part = t.dataset.part;
      const big = e.shiftKey ? 10 : 1;
      const dx = horiz(e);
      const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      let used = true;
      if (part === 'area') {
        if (dx) s = clamp(s + (dx * big) / 100, 0, 1);
        else if (dy) v = clamp(v + (dy * big) / 100, 0, 1);
        else if (e.key === 'PageUp') v = clamp(v + 0.1, 0, 1);
        else if (e.key === 'PageDown') v = clamp(v - 0.1, 0, 1);
        else if (e.key === 'Home') s = 0;
        else if (e.key === 'End') s = 1;
        else used = false;
      } else {
        const max = part === 'hue' ? 360 : 100;
        const cur = part === 'hue' ? h : Math.round(alpha * 100);
        const d = dx || dy;
        let nx = null;
        if (d) nx = cur + d * big;
        else if (e.key === 'PageUp') nx = cur + 10;
        else if (e.key === 'PageDown') nx = cur - 10;
        else if (e.key === 'Home') nx = 0;
        else if (e.key === 'End') nx = max;
        if (nx === null) used = false;
        else if (part === 'hue') h = clamp(nx, 0, 360); else alpha = clamp(nx, 0, 100) / 100;
      }
      if (!used) return;
      e.preventDefault();
      changed('keyboard', true);
    }
    el.addEventListener('keydown', onKey);

    // Hex field
    function commitHex(source) {
      const txt = hexInput.value.trim();
      if (!txt) { editing = false; render(); setError(false); return; }
      const c = parseHex(txt, alphaOn);
      editing = false;
      if (!c) { setError(true); return; }
      setError(false);
      setFromRgb(c, source, true);
    }
    const onHexInput = () => {
      if (locked()) return;
      const txt = hexInput.value.trim();
      const digits = txt.replace(/^#/, '');
      if (err.hidden === false) setError(false);
      if (/^[0-9a-f]+$/i.test(digits) && (digits.length === 6 || (alphaOn && digits.length === 8))) {
        editing = true;
        setFromRgb(parseHex(txt, alphaOn), 'hex', false);
      }
    };
    const onHexKey = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); commitHex('hex'); }
      else if (e.key === 'Escape') { editing = false; setError(false); render(); }
    };
    const onHexBlur = () => { if (hexInput.value.trim() || editing) commitHex('hex'); };
    hexInput.addEventListener('input', onHexInput);
    hexInput.addEventListener('keydown', onHexKey);
    hexInput.addEventListener('blur', onHexBlur);
    hexInput.addEventListener('focus', () => { editing = false; });

    const onPresets = (e) => {
      const b = e.target.closest('.atlas-color-picker__swatch');
      if (!b || locked()) return;
      setError(false);
      setFromRgb(parseHex(b.dataset.hex, alphaOn), 'swatch', true);
      announce(label$2(el, 'picked', 'Colour {hex}', { hex: b.dataset.hex }));
    };
    if (presets) presets.addEventListener('click', onPresets);
    const onDrop = () => {
      new window.EyeDropper().open().then((r) => { const c = parseHex(r.sRGBHex, false); if (c) setFromRgb(c, 'eyedropper', true); }).catch(() => {});
    };
    if (eyedropper) eyedropper.addEventListener('click', onDrop);

    const form = el.closest('form');
    const onReset = () => setTimeout(() => { const c = parseHex(startHex0, alphaOn); if (c) { editing = false; setError(false); setFromRgb(c, 'reset', false); } }, 0);
    const startHex0 = hexOf();
    if (form) form.addEventListener('reset', onReset);
    const mo = new MutationObserver(refresh);
    mo.observe(el, { attributes: true, attributeFilter: ['data-disabled', 'data-readonly', 'data-invalid', 'aria-describedby'] });
    refresh();
    render();

    el.atlasColorPicker = {
      get value() { return hexOf(); },
      set value(x) { const c = parseHex(x, alphaOn); if (c) { editing = false; setFromRgb(c, 'api', true); } },
      get rgb() { const [r, g, b] = rgb(); return { r, g, b, a: alpha }; },
      refresh,
    };
    return () => {
      mo.disconnect();
      el.removeEventListener('keydown', onKey);
      if (form) form.removeEventListener('reset', onReset);
      [area, row, fields, err, presets, hidden].forEach((n) => n && n.remove());
      if (native) { native.hidden = false; native.removeAttribute('tabindex'); if (name) native.name = name; }
      delete el.atlasColorPicker;
    };
  });
}

// ==========================================================================
// Component: masked-input (Atlas.extended)
// ==========================================================================
// Masked input: a text field that formats what you type against a pattern and keeps the caret where you expect it. Progressive enhancement.
// <input class="atlas-text-field atlas-masked-input" data-atlas-mask="(###) ###-####" aria-describedby="hint">
// Pattern: # digit, A letter, * letter or digit, \ escapes the next character, everything else is a literal that is inserted for you.
// Literals appear lazily (after the character that precedes them is typed) so Backspace never has to fight them.
// Attributes: data-atlas-transform="upper|lower", data-atlas-submit="raw" (submit the unmasked value under the field's name).
// The typed value, caret and selection are handled on beforeinput; an input-event pass catches autofill, drops and undo.
// Events: atlas:change {value, raw, complete, source} on every edit, atlas:complete when the last slot is filled.

const KINDS = { '#': /\d/u, A: /\p{L}/u, '*': /[\p{L}\d]/u };
const KIND_NAMES = { '#': 'digits', A: 'letters', '*': 'letters or digits' };

function compile(mask) {
  const slots = [];
  const lits = [''];
  for (let i = 0; i < mask.length; i++) {
    const c = mask[i];
    if (c === '\\' && i + 1 < mask.length) { lits[slots.length] += mask[++i]; continue; }
    if (KINDS[c]) { slots.push(c); lits.push(''); } else lits[slots.length] += c;
  }
  return { slots, lits };
}

function init$4(root = document) {
  return enhance('masked-input', root, 'input[data-atlas-mask]', (input) => {
    const mask = input.getAttribute('data-atlas-mask') || '';
    const { slots, lits } = compile(mask);
    if (!slots.length) return undefined;
    const n = slots.length;
    const tf = input.getAttribute('data-atlas-transform');
    const tx = (ch) => (tf === 'upper' ? ch.toUpperCase() : tf === 'lower' ? ch.toLowerCase() : ch);
    const fits = (j, ch) => KINDS[slots[j]].test(ch);
    const isLiteral = (ch) => lits.some((r) => r.includes(ch));
    const kinds = [...new Set(slots)];
    const kindText = kinds.length === 1 ? label$2(input, `kind-${kinds[0] === '#' ? 'digits' : kinds[0] === 'A' ? 'letters' : 'any'}`, KIND_NAMES[kinds[0]]) : label$2(input, 'kind-any', KIND_NAMES['*']);

    /** Feed typed or pasted text into raw. Literals that line up with the pattern are swallowed. Returns the new raw, how many characters were accepted and whether something was refused. */
    function feed(base, text) {
      let out = base;
      let lp = 0;
      let acc = 0;
      let rej = false;
      for (const ch0 of text) {
        if (out.length >= n) break;
        const run = lits[out.length];
        if (lp < run.length && ch0 === run[lp]) { lp++; continue; }
        const ch = tx(ch0);
        if (fits(out.length, ch)) { out += ch; acc++; lp = 0; } else if (!isLiteral(ch0)) rej = true;
      }
      return { raw: out, acc, rej };
    }
    function pushRaw(base, chars) {
      let out = base;
      for (const ch0 of chars) { if (out.length >= n) break; const ch = tx(ch0); if (fits(out.length, ch)) out += ch; }
      return out;
    }
    function format(raw) {
      let text = '';
      const pos = [];
      for (let j = 0; j < raw.length; j++) { text += lits[j]; pos.push(text.length); text += raw[j]; }
      if (raw.length === n) text += lits[n];
      return { text, pos };
    }

    let raw = '';
    let pos = [];
    let internal = false;
    const rawIndexAt = (p) => pos.filter((x) => x < p).length;
    const caretFor = (i, text) => (i >= raw.length ? text.length : i === 0 ? pos[0] : pos[i - 1] + 1);

    // Hint, input hints, placeholder, error
    if (!input.hasAttribute('placeholder')) input.setAttribute('placeholder', mask.replace(/\\(.)/g, '$1').replace(/[#A*]/g, '_'));
    if (!input.hasAttribute('inputmode') && kinds.length === 1 && kinds[0] === '#') input.setAttribute('inputmode', 'numeric');
    input.setAttribute('autocomplete', input.getAttribute('autocomplete') || 'off');
    input.setAttribute('spellcheck', 'false');
    if (!input.hasAttribute('autocapitalize')) input.setAttribute('autocapitalize', 'off');
    const hasHint = (input.getAttribute('aria-describedby') || '').split(/\s+/).some((id) => id && document.getElementById(id));
    let ownHint = null;
    if (!hasHint) {
      ownHint = document.createElement('span');
      ownHint.className = 'atlas-visually-hidden';
      ownHint.id = uid('atlas-mask-hint');
      ownHint.textContent = label$2(input, 'hint', 'Enter {count} {kinds}. Punctuation is added for you.', { count: n, kinds: kindText });
      input.after(ownHint);
      describe(input, ownHint.id, true);
    }
    const field = input.closest('.atlas-field');
    let err = field ? field.querySelector('.atlas-field__error[data-atlas-mask-error]') : null;
    let ownErr = false;
    if (!err) {
      err = document.createElement('p');
      err.className = 'atlas-field__error';
      err.id = uid('atlas-mask-error');
      err.hidden = true;
      (field && field.contains(input) ? field : input.parentElement).appendChild(err);
      ownErr = true;
    }
    if (!err.id) err.id = uid('atlas-mask-error');
    const incompleteMsg = () => label$2(input, 'incomplete', 'Enter all {count} {kinds}.', { count: n, kinds: kindText });
    function setError(on) {
      err.hidden = !on;
      err.textContent = on ? incompleteMsg() : '';
      if (on) { input.setAttribute('aria-invalid', 'true'); describe(input, err.id, true); announce(incompleteMsg()); }
      else { if (ownErr || input.getAttribute('aria-invalid') === 'true') input.removeAttribute('aria-invalid'); describe(input, err.id, false); }
    }

    // Raw (unmasked) submission
    const submitRaw = input.getAttribute('data-atlas-submit') === 'raw';
    let hidden = null;
    if (submitRaw && input.name) {
      hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = input.name;
      input.removeAttribute('name');
      input.after(hidden);
    }

    function sync(source, { silent = false } = {}) {
      const f = format(raw);
      pos = f.pos;
      if (input.value !== f.text) input.value = f.text;
      if (hidden) { hidden.value = raw; hidden.disabled = input.disabled; }
      const complete = raw.length === n;
      input.setCustomValidity(raw && !complete ? incompleteMsg() : '');
      if (!err.hidden && (complete || !raw)) setError(false);
      if (!silent) emit(input, 'change', { value: input.value, raw, complete, source });
      if (!silent && complete) emit(input, 'complete', { value: input.value, raw });
      return f;
    }
    function apply(nextRaw, caretRaw, inputType, data, source) {
      raw = nextRaw;
      const f = sync(source);
      const c = caretFor(caretRaw, f.text);
      internal = true;
      try { input.setSelectionRange(c, c); } catch (e) { /* type without a selection API */ }
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
      internal = false;
    }

    const onBeforeInput = (e) => {
      if (input.readOnly || input.disabled || e.isComposing) return;
      const t = e.inputType;
      const a = input.selectionStart ?? input.value.length;
      const b = input.selectionEnd ?? a;
      const rs = rawIndexAt(a);
      const re = rawIndexAt(b);
      if (/^insert(Text|ReplacementText|FromPaste|FromDrop|FromYank)$/.test(t)) {
        const text = e.data ?? (e.dataTransfer && e.dataTransfer.getData('text/plain')) ?? '';
        if (!text) return;
        e.preventDefault();
        const r = feed(raw.slice(0, rs), text);
        if (!r.acc) { if (r.rej) announce(label$2(input, 'rejected', 'Only {kinds} are accepted here.', { kinds: kindText })); return; }
        apply(pushRaw(r.raw, raw.slice(re)), r.raw.length, t, e.data, t === 'insertFromPaste' ? 'paste' : 'keyboard');
        return;
      }
      let nraw;
      let caret;
      if (t === 'deleteContentBackward' && rs === re) { if (!rs) { e.preventDefault(); return; } nraw = raw.slice(0, rs - 1) + raw.slice(rs); caret = rs - 1; }
      else if (t === 'deleteContentForward' && rs === re) { if (rs >= raw.length) { e.preventDefault(); return; } nraw = raw.slice(0, rs) + raw.slice(rs + 1); caret = rs; }
      else if (/^delete(Word|SoftLine|HardLine)Backward$/.test(t) && rs === re) { nraw = raw.slice(rs); caret = 0; }
      else if (/^delete(Word|SoftLine|HardLine)Forward$/.test(t) && rs === re) { nraw = raw.slice(0, rs); caret = rs; }
      else if (/^delete/.test(t)) { nraw = raw.slice(0, rs) + raw.slice(re); caret = rs; }
      else return;
      e.preventDefault();
      apply(nraw, caret, t, null, 'keyboard');
    };
    // Autofill, undo, IME and anything the beforeinput pass left to the browser: re-parse the whole value.
    const onInput = () => {
      if (internal) return;
      const caretAt = input.selectionStart ?? input.value.length;
      raw = feed('', input.value).raw;
      const c = feed('', input.value.slice(0, caretAt)).raw.length;
      const f = sync('input');
      const p = caretFor(c, f.text);
      try { input.setSelectionRange(p, p); } catch (e) { /* ignore */ }
    };
    const onBlur = () => { if (raw && raw.length < n) setError(true); };
    const onReset = () => setTimeout(() => { raw = feed('', input.value).raw; sync('reset', { silent: true }); }, 0);
    const form = input.form;
    input.addEventListener('beforeinput', onBeforeInput);
    input.addEventListener('input', onInput);
    input.addEventListener('blur', onBlur);
    if (form) form.addEventListener('reset', onReset);

    raw = feed('', input.value).raw;
    sync('init', { silent: true });

    input.atlasMaskedInput = {
      get raw() { return raw; },
      get value() { return input.value; },
      set value(v) { raw = feed('', String(v)).raw; sync('api'); },
      get complete() { return raw.length === n; },
      mask,
    };
    return () => {
      input.removeEventListener('beforeinput', onBeforeInput);
      input.removeEventListener('input', onInput);
      input.removeEventListener('blur', onBlur);
      if (form) form.removeEventListener('reset', onReset);
      if (hidden) { if (hidden.name) input.name = hidden.name; hidden.remove(); }
      if (ownHint) { describe(input, ownHint.id, false); ownHint.remove(); }
      if (ownErr) { describe(input, err.id, false); err.remove(); }
      input.setCustomValidity('');
      delete input.atlasMaskedInput;
    };
  });
}

// ==========================================================================
// Component: lightbox (Atlas.extended)
// ==========================================================================
// lightbox: image viewer in a native <dialog> (showModal). Thumbnails are links to the full image: [data-atlas-lightbox="<dialog id>"] (href = full image,
// data-atlas-caption or the thumbnail alt = caption). Adds: opening from a thumbnail, previous/next (buttons, arrows, Home/End, swipe),
// zoom (+ / - / 0, buttons, double click), caption and "n of total" status, preloading of the neighbours, and focus return to the current thumbnail.

const STEPS = [1, 1.5, 2, 3, 4];

const init$3 = enhancer('dialog.atlas-lightbox', (dlg) => {
  const d = disposer();
  dlg.id ||= uid('atlas-lightbox');
  if (!dlg.hasAttribute('aria-label') && !dlg.hasAttribute('aria-labelledby')) dlg.setAttribute('aria-label', 'Image viewer');
  const q = (s) => dlg.querySelector(s);
  const img = q('.atlas-lightbox__image'); const stage = q('.atlas-lightbox__stage'); const caption = q('.atlas-lightbox__caption');
  const counter = q('.atlas-lightbox__counter'); const level = q('.atlas-lightbox__zoom-level');
  const act = (a) => dlg.querySelector(`[data-atlas-lightbox-action="${a}"]`);
  if (!img || !stage) { console.warn('[atlas] lightbox needs .atlas-lightbox__image inside .atlas-lightbox__stage', dlg); return undefined; }
  const triggers = () => [...document.querySelectorAll(`[data-atlas-lightbox="${cssEscape(dlg.id)}"]`)];
  d.add(setupDialog(dlg, { initialFocus: () => dlg.querySelector('[data-atlas-close]') || dlg.querySelector('button') }));

  let status = q('.atlas-lightbox__status');
  if (!status) { status = document.createElement('div'); status.className = 'atlas-lightbox__status atlas-visually-hidden'; status.setAttribute('role', 'status'); dlg.append(status); }
  counter?.setAttribute('aria-hidden', 'true');
  if (!stage.hasAttribute('tabindex')) stage.setAttribute('tabindex', '0');
  if (!stage.hasAttribute('role')) stage.setAttribute('role', 'group');
  if (!stage.hasAttribute('aria-label')) stage.setAttribute('aria-label', 'Image. Scroll to pan when zoomed');

  let idx = 0; let zoom = 1;
  const loop = hasHook(dlg, 'loop');
  const list = () => triggers();
  const srcOf = (t) => t.getAttribute('href');
  const textOf = (t) => hook(t, 'caption') ?? '';
  const altOf = (t) => hook(t, 'alt') ?? t.querySelector('img')?.getAttribute('alt') ?? textOf(t);
  for (const t of triggers()) if (!t.getAttribute('aria-label') && !(t.textContent || '').trim()) { const name = altOf(t) || textOf(t); if (name) t.setAttribute('aria-label', name); }

  const setZoom = (z, reason = 'action') => {
    zoom = Math.min(Math.max(z, STEPS[0]), STEPS[STEPS.length - 1]);
    dlg.style.setProperty('--_zoom', String(zoom));
    dlg.toggleAttribute('data-zoomed', zoom > 1);
    if (level) level.textContent = `${Math.round(zoom * 100)}%`;
    const zi = act('zoom-in'); const zo = act('zoom-out'); const zr = act('zoom-reset');
    zi?.setAttribute('aria-disabled', String(zoom >= STEPS[STEPS.length - 1])); zo?.setAttribute('aria-disabled', String(zoom <= 1)); zr?.setAttribute('aria-disabled', String(zoom === 1));
    requestAnimationFrame(() => { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2; });
    emit(dlg, 'zoom', { level: zoom, reason });
  };
  const step = (dir) => { const i = STEPS.findIndex((s) => s >= zoom - 0.001); setZoom(STEPS[Math.min(Math.max(i + dir, 0), STEPS.length - 1)]); };

  const preload = (i) => { const t = list()[i]; if (t) { const im = new Image(); im.src = srcOf(t); } };
  let token = 0;
  const show = (i, { announce = true } = {}) => {
    const items = list(); if (!items.length) return;
    idx = loop ? (i + items.length) % items.length : Math.min(Math.max(i, 0), items.length - 1);
    const t = items[idx]; const my = ++token;
    setZoom(1, 'navigate');
    img.dataset.state = 'loading'; q('.atlas-lightbox__message')?.remove();
    img.alt = altOf(t);
    img.onload = () => { if (my === token) delete img.dataset.state; };
    img.onerror = () => {
      if (my !== token) return;
      img.dataset.state = 'error'; img.hidden = true;
      const m = document.createElement('p'); m.className = 'atlas-lightbox__message'; m.setAttribute('role', 'status'); m.textContent = 'This image could not be loaded.'; stage.append(m);
    };
    img.hidden = false; img.src = srcOf(t);
    if (caption) { caption.id ||= uid('atlas-lightbox-caption'); caption.textContent = textOf(t); }
    const text = `Image ${idx + 1} of ${items.length}`;
    if (counter) counter.textContent = `${idx + 1} / ${items.length}`;
    if (announce) status.textContent = textOf(t) ? `${text}. ${textOf(t)}` : text;
    dlg.toggleAttribute('data-single', items.length < 2);
    const prev = act('prev'); const next = act('next');
    prev?.setAttribute('aria-disabled', String(!loop && idx === 0)); next?.setAttribute('aria-disabled', String(!loop && idx === items.length - 1));
    preload(idx + 1); preload(idx - 1);
    emit(dlg, 'change', { index: idx, total: items.length, src: srcOf(t), trigger: t });
  };
  const move = (n) => { const to = idx + n; if (!loop && (to < 0 || to >= list().length)) return; show(to); };

  for (const t of triggers()) d.listen(t, 'click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    idx = Math.max(0, list().indexOf(t));
    openDialog$1(dlg, t);
    show(idx, { announce: false });
    status.textContent = `Image ${idx + 1} of ${list().length}${textOf(t) ? `. ${textOf(t)}` : ''}`;
  });
  d.listen(dlg, 'close', () => { const t = list()[idx]; if (t?.isConnected) t.focus({ preventScroll: false }); img.removeAttribute('src'); setZoom(1, 'close'); });
  d.listen(dlg, 'click', (e) => {
    const b = e.target.closest('[data-atlas-lightbox-action]'); if (b && dlg.contains(b)) {
      if (b.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      const a = b.getAttribute('data-atlas-lightbox-action');
      if (a === 'prev') move(-1); else if (a === 'next') move(1); else if (a === 'zoom-in') step(1); else if (a === 'zoom-out') step(-1); else if (a === 'zoom-reset') setZoom(1);
      else if (a === 'close') closeDialog$1(dlg, 'action');
      return;
    }
    if (e.target === img && e.detail < 2) ;
  });
  d.listen(img, 'dblclick', () => setZoom(zoom > 1 ? 1 : 2));

  d.listen(dlg, 'keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const { next, prev } = inlineKeys(dlg);
    const onStage = e.target === stage;
    if ((e.key === next || e.key === prev) && !(onStage && zoom > 1)) { e.preventDefault(); move(e.key === next ? 1 : -1); return; }
    if (e.key === 'Home') { if (zoom === 1 || !onStage) { e.preventDefault(); show(0); } return; }
    if (e.key === 'End') { if (zoom === 1 || !onStage) { e.preventDefault(); show(list().length - 1); } return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); step(1); } else if (e.key === '-' || e.key === '_') { e.preventDefault(); step(-1); } else if (e.key === '0') { e.preventDefault(); setZoom(1); }
  });

  // Swipe (optional, touch only, only when not zoomed): toward inline-start goes next.
  let sx = 0; let sy = 0; let sid = null;
  d.listen(stage, 'pointerdown', (e) => { if (e.pointerType === 'touch' && e.isPrimary && zoom === 1) { sx = e.clientX; sy = e.clientY; sid = e.pointerId; } });
  d.listen(stage, 'pointerup', (e) => {
    if (e.pointerId !== sid) return; sid = null;
    const dx = e.clientX - sx; const dy = e.clientY - sy;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const rtl = getComputedStyle(dlg).direction === 'rtl';
    move((dx < 0) !== rtl ? 1 : -1);
  });
  d.add(() => { if (dlg.open) dlg.close(); });
  return d.run;
});

// ==========================================================================
// Component: tour (Atlas.extended)
// ==========================================================================
// tour: step-by-step coachmarks. Authored steps: <ol class="atlas-tour"> of <li class="atlas-tour__step" data-atlas-target="#selector">.
// Start from [data-atlas-tour-start="<id>"] or startTour(root). One step at a time is shown in a manual popover (role="dialog") anchored to its target
// with the position helper in atlas.js, above a spotlight scrim. Focus moves into the card; Tab is kept inside it; Escape, Skip and Done end the tour and focus
// returns to the starter. Elements are placed inside the open modal dialog when there is one, so the tour is never inert and always on top.

const DEFAULT_LABELS = { next: 'Next', back: 'Back', skip: 'Skip tour', done: 'Done', step: 'Step {n} of {total}', region: 'Product tour' };
const lbl = (root, key, vars = {}) => { let t = root.getAttribute(`data-atlas-label-${key}`) ?? DEFAULT_LABELS[key]; for (const [k, v] of Object.entries(vars)) t = t.replace(`{${k}}`, v); return t; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let active = null;

function startTour(root, { from = 0, opener = document.activeElement } = {}) {
  if (active) active.end('programmatic');
  const steps = [...root.querySelectorAll(':scope > .atlas-tour__step')];
  if (!steps.length) return null;
  const host = document.querySelector('dialog:modal') || document.body;
  const d = disposer();
  const el = (tag, cls, attrs = {}) => { const n = document.createElement(tag); n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const scrim = el('div', 'atlas-tour__scrim', { popover: 'manual', 'aria-hidden': 'true' });
  const spot = el('div', 'atlas-tour__spotlight', { popover: 'manual', 'aria-hidden': 'true' });
  const card = el('div', 'atlas-tour__card', { popover: 'manual', role: 'dialog', tabindex: '-1', 'aria-label': root.getAttribute('aria-label') || lbl(root, 'region') });
  const titleSlot = el('div', 'atlas-tour__content');
  const count = el('span', 'atlas-tour__count');
  const dots = el('ol', 'atlas-tour__dots', { 'aria-hidden': 'true' });
  steps.forEach(() => dots.append(el('li', 'atlas-tour__dot')));
  const btn = (text, variant, extra = {}) => { const b = el('button', 'atlas-button', { type: 'button', 'data-variant': variant, 'data-size': 'sm', ...extra }); b.textContent = text; return b; };
  const skip = btn(lbl(root, 'skip'), 'ghost', { 'data-atlas-tour-skip': '' });
  const back = btn(lbl(root, 'back'), 'secondary', { 'data-atlas-tour-back': '' });
  const next = btn(lbl(root, 'next'), 'primary', { 'data-atlas-tour-next': '' });
  const progress = el('div', 'atlas-tour__progress'); progress.append(count, dots);
  const footer = el('div', 'atlas-tour__footer'); footer.append(skip, back, next);
  card.append(titleSlot, progress, footer);
  for (const n of [scrim, spot, card]) { n.setAttribute('data-atlas-ready', ''); host.append(n); }
  scrim.showPopover(); spot.showPopover(); card.showPopover(); // card last: it is on top of the scrim and spotlight

  let i = Math.min(Math.max(from, 0), steps.length - 1);
  let stop = 0; let ended = false; let target = null; let frame = 0;

  const targetOf = (step) => { const s = step.getAttribute('data-atlas-target'); if (!s) return null; try { const t = document.querySelector(s); return t && (t.offsetWidth || t.offsetHeight || t.getClientRects().length) ? t : null; } catch { return null; } };
  const layout = () => {
    frame = 0;
    if (ended) return;
    const step = steps[i];
    if (!target || !target.isConnected) { card.setAttribute('data-centered', ''); scrim.setAttribute('data-dim', ''); spot.setAttribute('data-hidden', ''); return; }
    const pad = Number(hook(step, 'padding')) || 4;
    const r = target.getBoundingClientRect();
    const vw = document.documentElement.clientWidth; const rtl = getComputedStyle(card).direction === 'rtl';
    const w = r.width + pad * 2; const h = r.height + pad * 2; const left = r.left - pad;
    spot.style.setProperty('--_w', `${w}px`); spot.style.setProperty('--_h', `${h}px`);
    spot.style.setProperty('--_x', `${rtl ? vw - (left + w) : left}px`); spot.style.setProperty('--_y', `${r.top - pad}px`);
    spot.removeAttribute('data-hidden'); scrim.removeAttribute('data-dim'); card.removeAttribute('data-centered');
    place(spot, card, { side: hook(step, 'placement') || 'block-end', align: hook(step, 'align') || 'start', offset: 12 });
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(layout); };
  d.listen(window, 'scroll', queue, { capture: true, passive: true });
  d.listen(window, 'resize', queue, { passive: true });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(queue) : null;
  ro?.observe(card); d.add(() => ro?.disconnect());

  const show = (n, how = 'step') => {
    i = Math.min(Math.max(n, 0), steps.length - 1);
    const step = steps[i];
    titleSlot.replaceChildren();
    const title = step.querySelector('.atlas-tour__title'); const body = step.querySelector('.atlas-tour__body');
    const t = el('h2', 'atlas-tour__title'); t.id = uid('atlas-tour-title'); t.textContent = title ? title.textContent : '';
    const b = el('div', 'atlas-tour__body'); b.id = uid('atlas-tour-body'); if (body) b.innerHTML = body.innerHTML;
    titleSlot.append(t, b);
    card.setAttribute('aria-labelledby', t.id); card.setAttribute('aria-describedby', b.id); card.removeAttribute('aria-label');
    count.textContent = lbl(root, 'step', { n: i + 1, total: steps.length });
    [...dots.children].forEach((dot, k) => { if (k === i) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current'); if (k < i) dot.setAttribute('data-state', 'done'); else dot.removeAttribute('data-state'); });
    back.hidden = i === 0;
    const last = i === steps.length - 1; next.textContent = last ? lbl(root, 'done') : lbl(root, 'next');
    target = targetOf(step);
    card.removeAttribute('data-placed');
    if (target) {
      const r = target.getBoundingClientRect();
      const inView = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
      if (!inView) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    }
    layout();
    // The target may still be scrolling: keep following until the position settles.
    let last0 = null; let still = 0; clearInterval(stop);
    stop = setInterval(() => { const r = target?.getBoundingClientRect(); const key = r ? `${Math.round(r.top)}:${Math.round(r.left)}` : ''; layout(); if (key === last0) { if (++still > 2) clearInterval(stop); } else { still = 0; last0 = key; } }, 80);
    (next).focus({ preventScroll: true });
    emit(root, 'step', { index: i, total: steps.length, id: step.id || null, target, how });
  };

  const end = (reason) => {
    if (ended) return; ended = true;
    clearInterval(stop); cancelAnimationFrame(frame); d.run();
    for (const n of [card, spot, scrim]) { try { n.hidePopover(); } catch { /* already hidden */ } n.remove(); }
    if (active && active.root === root) active = null;
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    emit(root, 'close', { reason, index: i, total: steps.length });
  };

  d.listen(next, 'click', () => { if (i >= steps.length - 1) end('finish'); else show(i + 1, 'next'); });
  d.listen(back, 'click', () => show(i - 1, 'back'));
  d.listen(skip, 'click', () => end('skip'));
  d.listen(document, 'keydown', (e) => {
    if (ended) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end('escape'); return; }
    if (e.key === 'Tab') {
      const f = [...card.querySelectorAll('button:not([hidden]):not([disabled])')];
      if (!f.length) return;
      const a = document.activeElement;
      if (!card.contains(a)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); return; }
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (!card.contains(document.activeElement) || e.altKey || e.ctrlKey || e.metaKey) return;
    const { next: nk, prev: pk } = inlineKeys(card);
    if (e.key === nk) { e.preventDefault(); if (i < steps.length - 1) show(i + 1, 'key'); } else if (e.key === pk) { e.preventDefault(); if (i > 0) show(i - 1, 'key'); }
  }, true);
  // If focus is pulled out of the card (script, screen reader), bring it back: the page behind is not part of the tour.
  d.listen(document, 'focusin', (e) => { if (!ended && !card.contains(e.target) && !e.target.closest?.('[popover]')) next.focus({ preventScroll: true }); });

  active = { root, end };
  emit(root, 'open', { source: opener?.id || null, total: steps.length });
  show(i, 'start');
  return { end, next: () => show(i + 1), back: () => show(i - 1), goTo: show, get index() { return i; } };
}

const init$2 = enhancer('.atlas-tour', (root) => {
  const d = disposer();
  root.id ||= uid('atlas-tour');
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) root.setAttribute('aria-label', DEFAULT_LABELS.region);
  root.hidden = true;
  for (const s of root.querySelectorAll(':scope > .atlas-tour__step')) s.hidden = false;
  for (const t of document.querySelectorAll(`[data-atlas-tour-start="${cssEscape(root.id)}"]`)) {
    d.listen(t, 'click', () => startTour(root, { opener: t }));
  }
  d.add(() => { if (active?.root === root) active.end('programmatic'); });
  return d.run;
});

// ==========================================================================
// Namespace: Atlas.extended (registers its components)
// ==========================================================================
// Atlas extended group entry. Each component module exports init(root) (idempotent, returns a teardown)
// and, when it is a Custom Element, define(). Importing this file has no side effects.
// Add new components by importing their module and listing it in `inits` (and `defines` for Custom Elements).


const inits = {
  'transfer-list': init$a,
  'inline-edit': init$9,
  'copy-button': init$8,
  sparkline: init$d,
  'filter-bar': init$c,
  'split-pane': init$b,
  kbd: init$m,
  fab: init$l,
  'bottom-navigation': init$k,
  menubar: init$j,
  'hover-card': init$i,
  'command-palette': init$h,
  calendar: init$v,
  'date-range': init$u,
  'time-picker': init$t,
  'tag-input': init$s,
  rating: init$r,
  'split-button': init$q,
  'avatar-group': init$p,
  'load-more': initLoadMore,
  'icon-tooltip': initIconTooltips,
  meter: init$o,
  'progress-circle': init$n,
  toc: init$g,
  tour: init$2,
  lightbox: init$3,
  'bottom-sheet': init$7,
  'context-menu': init$e,
  'navigation-rail': init$f,
  'range-slider': init$6,
  'color-picker': init$5,
  'masked-input': init$4,
  'notification-row': initNotificationList,
  'filter-pills': initFilterPills,
  motion: initMotion,
};
const defines = [];

/** Register the extended group's Custom Elements (safe to call twice). */
function define() {
  defines.forEach((fn) => fn());
}

/** Run every extended enhancer under root; returns one teardown. */
function init$1(root = document) {
  define();
  const teardowns = Object.values(inits).map((fn) => fn(root));
  return () => teardowns.forEach((t) => t && t());
}

var _index = /*#__PURE__*/Object.freeze({
__proto__: null,
commandPalette: commandPalette,
define: define,
defines: defines,
init: init$1,
inits: inits,
kbd: kbd
});

// ==========================================================================
// Format: numbers, money and dates
// ==========================================================================
// A small formatting layer over Intl for numbers, money and dates. No dependencies, no network,
// no DOM. Every function is defensive: bad input (null, undefined, '', a string with no number in
// it, an impossible date) comes back as '' instead of throwing.

// A number from a number or from typed text ("1,234.5", " 42 "). NaN when there is none.
function fmtNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (typeof value !== 'string') return NaN;
  const text = value.replace(/[\s,]/g, '');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(text)) return NaN;
  return Number(text);
}

function fmtNumberFormatter(locale, options) {
  try {
    return new Intl.NumberFormat(locale || 'en', options);
  } catch (e) {
    try {
      return new Intl.NumberFormat('en', options);
    } catch (e2) {
      return null;
    }
  }
}

/** A number in the reader's locale, grouped and rounded to the given decimals: 1,234.50. '' when the value is not a number. */
function fmtNumberText(value, options) {
  const o = options || {};
  const n = fmtNumber(value);
  if (!Number.isFinite(n)) return '';
  const digits = Number.isInteger(o.decimals) ? o.decimals : 2;
  const formatter = fmtNumberFormatter(o.locale, { useGrouping: true, minimumFractionDigits: digits, maximumFractionDigits: digits });
  return formatter ? formatter.format(n) : '';
}

/** Money in the currency's decimals with the ISO code when asked: 1,234.50, or 1,234.50 USD with showCode. */
function fmtMoney(value, options) {
  const o = options || {};
  const code = String(o.currency || 'USD').trim().toUpperCase();
  const text = fmtNumberText(value, { locale: o.locale, decimals: o.decimals !== undefined ? o.decimals : 2 });
  if (!text) return '';
  return o.showCode ? `${text} ${code}` : text;
}

// A Date from a Date, a timestamp or a string, plus whether it was a bare civil date (YYYY-MM-DD).
// A bare date is read at midnight UTC and formatted in UTC, so '2026-12-15' stays 15 December in
// every timezone; a Date or a full timestamp keeps its own moment and local date.
function fmtCivil(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : { date: value, utc: false };
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : { date: d, utc: false };
  }
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;
  const civil = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (civil) {
    const d = new Date(Date.UTC(Number(civil[1]), Number(civil[2]) - 1, Number(civil[3])));
    if (Number.isNaN(d.getTime()) || d.getUTCMonth() !== Number(civil[2]) - 1) return null;
    return { date: d, utc: true };
  }
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : { date: d, utc: false };
}

function fmtDateRead(civil, locale, sep, padDay) {
  const parts = { day: padDay ? '2-digit' : 'numeric', month: 'short', year: 'numeric' };
  if (civil.utc) parts.timeZone = 'UTC';
  const read = (tag) => {
    const formatter = new Intl.DateTimeFormat(tag, parts);
    const found = {};
    for (const part of formatter.formatToParts(civil.date)) {
      if (part.type === 'day' || part.type === 'month' || part.type === 'year') found[part.type] = part.value;
    }
    return found.day && found.month && found.year ? `${found.day}${sep}${found.month}${sep}${found.year}` : '';
  };
  try {
    return read(locale || 'en');
  } catch (e) {
    try {
      return read('en');
    } catch (e2) {
      return '';
    }
  }
}

/** A date: 15 Dec 2026, or 15/Dec/2026 with style 'dmy'. '' when the value is not a date. */
function fmtDate(value, options) {
  const o = options || {};
  const civil = fmtCivil(value);
  if (!civil) return '';
  const dmy = o.style === 'dmy';
  return fmtDateRead(civil, o.locale, dmy ? '/' : ' ', dmy);
}

/** The shorthand for the day-first date: date.dmy(value) is 15/Dec/2026. */
fmtDate.dmy = function dmy(value, options) {
  const o = options || {};
  return fmtDate(value, { locale: o.locale, style: 'dmy' });
};

// The public shape. Each name is a function; date.dmy hangs off date.
const format = {
  money: fmtMoney,
  number: fmtNumberText,
  date: fmtDate,
};
// ==========================================================================
// Telemetry: opt-in adoption events (off by default)
// ==========================================================================
// Atlas sends nothing by default. No network call, no queue and no timer exists until a product calls
// Atlas.telemetry.enable(endpoint) with its own endpoint. Events are aggregate only: one of the six
// documented names plus flat scalar props, with no personal data and no per-user identifiers.

const TELEMETRY_EVENTS = ['component.render', 'contract.violation', 'token.override', 'a11y.finding', 'pattern.use', 'flow.ship'];
const TELEMETRY_QUEUE_MAX = 100;
const TELEMETRY_BATCH = 20;

let telemetryEndpoint = '';
let telemetryActive = false;
let telemetryQueue = [];
let telemetrySent = 0;
let telemetryTimer = null;

/** Whether telemetry is enabled. False until enable(endpoint) is called. */
function telemetryEnabled() {
  return telemetryActive;
}

/** How many events wait in the queue (0 while telemetry is off). */
function telemetryPending() {
  return telemetryQueue.length;
}

/** How many events were handed to the endpoint since the page loaded. */
function telemetrySentCount() {
  return telemetrySent;
}

/** Turn telemetry on for one http(s) endpoint. Explicit only: no endpoint, no telemetry. */
function telemetryEnable(endpoint, options) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) return false;
  let url;
  try {
    url = new URL(endpoint.trim(), typeof location !== 'undefined' && location.href ? location.href : 'http://localhost/');
  } catch (e) {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  telemetryEndpoint = url.href;
  telemetryActive = true;
  const ms = options && Number(options.intervalMs) > 0 ? Math.min(Number(options.intervalMs), 600000) : 15000;
  if (telemetryTimer) clearInterval(telemetryTimer);
  if (typeof setInterval === 'function') telemetryTimer = setInterval(() => { telemetryFlush(); }, ms);
  return true;
}

/** Turn telemetry off and clear the queue. */
function telemetryDisable() {
  telemetryActive = false;
  telemetryEndpoint = '';
  telemetryQueue = [];
  if (telemetryTimer) { clearInterval(telemetryTimer); telemetryTimer = null; }
}

/** Queue one documented event with flat scalar props. A no-op (returns false) while telemetry is off. */
function telemetryTrack(event, props) {
  if (!telemetryActive) return false;
  if (TELEMETRY_EVENTS.indexOf(event) === -1) return false;
  const clean = {};
  if (props && typeof props === 'object') {
    for (const key of Object.keys(props).slice(0, 12)) {
      if (!/^[a-zA-Z][a-zA-Z0-9_.-]{0,40}$/.test(key)) continue;
      const value = props[key];
      if (typeof value === 'string') clean[key] = value.slice(0, 120);
      else if (typeof value === 'number' && Number.isFinite(value)) clean[key] = value;
      else if (typeof value === 'boolean') clean[key] = value;
    }
  }
  telemetryQueue.push({ event: event, props: clean, at: Date.now() });
  if (telemetryQueue.length > TELEMETRY_QUEUE_MAX) telemetryQueue.shift();
  if (telemetryQueue.length >= TELEMETRY_BATCH) telemetryFlush();
  return true;
}

/** Send the queued events to the enabled endpoint. Returns false when off or when nothing is queued. */
function telemetryFlush() {
  if (!telemetryActive || !telemetryQueue.length) return false;
  const batch = telemetryQueue.slice();
  const body = JSON.stringify({ atlas: version, events: batch });
  const endpoint = telemetryEndpoint;
  try {
    if (typeof fetch === 'function') {
      fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }));
    } else {
      return false;
    }
  } catch (e) {
    return false;
  }
  telemetryQueue = telemetryQueue.slice(batch.length);
  telemetrySent += batch.length;
  return true;
}

// The public shape. Off by default; only enable(endpoint) starts the queue and the timer.
const telemetry = {
  events: TELEMETRY_EVENTS.slice(),
  enable: telemetryEnable,
  disable: telemetryDisable,
  track: telemetryTrack,
  flush: telemetryFlush,
  enabled: telemetryEnabled,
  pending: telemetryPending,
  sent: telemetrySentCount,
};
// ==========================================================================
// Component: passkey-button (Atlas.forms)
// ==========================================================================
// atlas-passkey-button: Custom Element, light DOM. A real <button> for signing in with a passkey, with
// the states the ceremony goes through, and nothing else: the challenge, the allow-list and the
// verification belong to the server, so this reports what it can see and lets the page run the call.
//
// <atlas-passkey-button data-atlas-label="Sign in with a passkey">
//   <button type="button" class="atlas-passkey-button__action">Sign in with a passkey</button>
// </atlas-passkey-button>
//
// On connect it asks the browser two questions, once: is WebAuthn here at all, and does it offer
// passkeys in a field's autofill (conditional mediation). Supported renders the button; unsupported
// hides it and shows the fallback line, so the screen sends the person to the one-time code instead of
// offering something that cannot work. Everything else is state the page sets as the ceremony moves.
//
// element.state = 'pending' | 'verified' | 'failed' | 'supported' | 'unsupported'
// Event: atlas:passkey with { supported, conditional } when the button is activated.
// No dependency, no fetch, no credential stored or read here.

const PASSKEY_STATES = ['checking', 'supported', 'unsupported', 'pending', 'verified', 'failed'];

class AtlasPasskeyButton extends HTMLElement {
  static get observedAttributes() { return ['data-atlas-state', 'disabled']; }

  attributeChangedCallback(name) {
    if (!this._passkeyReady || !this.button || !this.status || !this.fallback) return;
    if (name === 'disabled' && this.hasAttribute('disabled')) this.button.disabled = true;
    this._sync();
  }

  connectedCallback() {
    if (this._passkeyReady) {
      this._sync();
      return;
    }
    this._passkeyReady = true;
    this._build();
    this._bind();
    this._detect();
  }

  disconnectedCallback() {
    (this._off || []).forEach((fn) => fn());
    this._off = [];
    (this._made || []).forEach((node) => node.remove());
    this._made = [];
    this.removeAttribute('data-atlas-conditional');
    this._passkeyReady = false;
  }

  // Public API ---------------------------------------------------------------
  /** True when the browser has WebAuthn at all. */
  get supported() { return this._supported === true; }

  /** True when the browser also offers passkeys in a field's autofill (conditional UI). */
  get conditional() { return this._conditional === true; }

  /** One of checking, supported, unsupported, pending, verified, failed. */
  get state() {
    const value = this.getAttribute('data-atlas-state');
    return PASSKEY_STATES.includes(value) ? value : 'checking';
  }

  set state(value) {
    if (!PASSKEY_STATES.includes(value)) return;
    if (value !== 'checking') this._authored = true;
    this.setAttribute('data-atlas-state', value);
    this._sync();
  }

  /** Back to the starting state, after a failure or a cancelled ceremony. */
  reset() {
    if (!this._detected) {
      this.removeAttribute('data-atlas-state');
      this._sync();
      return;
    }
    this.setAttribute('data-atlas-state', this.supported ? 'supported' : 'unsupported');
    this._sync();
  }

  // Build ----------------------------------------------------------------------
  _t(key, fallback) { return label$2(this, key, fallback); }

  _build() {
    this._made = [];
    const authored = this.getAttribute('data-atlas-state');
    this._authored = PASSKEY_STATES.includes(authored) && authored !== 'checking';
    this.button = this.querySelector('button');
    if (!this.button) {
      this.button = document.createElement('button');
      this.button.type = 'button';
      this.button.className = 'atlas-passkey-button__action';
      this.button.textContent = this._t('action', 'Sign in with a passkey');
      this.appendChild(this.button);
      this._made.push(this.button);
    }
    this.button.classList.add('atlas-passkey-button__action');
    if (!this.button.hasAttribute('type')) this.button.type = 'button';
    if (this.hasAttribute('disabled')) this.button.disabled = true;

    // The glyph is decoration: the button's own words are its name.
    if (!this.button.querySelector('svg')) {
      const icon = document.createElement('span');
      icon.className = 'atlas-passkey-button__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = SVG.key;
      this.button.prepend(icon);
      this._made.push(icon);
    }

    this.status = this.querySelector('.atlas-passkey-button__status');
    if (!this.status) {
      this.status = document.createElement('span');
      this.status.className = 'atlas-passkey-button__status';
      this.appendChild(this.status);
      this._made.push(this.status);
    }
    this.status.setAttribute('role', 'status');

    this.fallback = this.querySelector('.atlas-passkey-button__fallback');
    if (!this.fallback) {
      this.fallback = document.createElement('p');
      this.fallback.className = 'atlas-passkey-button__fallback';
      this.fallback.textContent = this._t('fallback', 'This browser cannot use a passkey. Sign in with a one-time code.');
      this.appendChild(this.fallback);
      this._made.push(this.fallback);
    }
    this.fallback.setAttribute('role', 'status');
    if (!this.hasAttribute('data-atlas-state')) this.setAttribute('data-atlas-state', 'checking');
    this._sync();
  }

  _bind() {
    const off = [];
    const click = (e) => {
      if (this.state === 'pending' || this.state === 'checking') return;
      // aria-disabled keeps the button reachable, so the reason is never a button that does nothing.
      if (this.state === 'unsupported' || this.button.getAttribute('aria-disabled') === 'true') return;
      if (this.button.disabled) return;
      e.preventDefault();
      emit(this, 'passkey', { supported: this.supported, conditional: this.conditional });
    };
    this.button.addEventListener('click', click);
    off.push(() => this.button.removeEventListener('click', click));
    this._off = off;
  }

  async _detect() {
    let supported = false;
    let conditional = false;
    try {
      supported = typeof PublicKeyCredential === 'function';
      if (supported && typeof PublicKeyCredential.isConditionalMediationAvailable === 'function') {
        conditional = await PublicKeyCredential.isConditionalMediationAvailable();
      }
    } catch (e) {
      supported = false;
      conditional = false;
    }
    this._supported = !!supported;
    this._conditional = !!conditional;
    this._detected = true;
    this.setAttribute('data-atlas-conditional', String(this._conditional));
    if (!this._authored) this.setAttribute('data-atlas-state', this._supported ? 'supported' : 'unsupported');
    this._sync();
    emit(this, 'support', { supported: this._supported, conditional: this._conditional });
  }

  _sync() {
    if (!this.button) return;
    const state = this.state;
    const words = {
      pending: this._t('status-pending', 'Waiting for your passkey…'),
      verified: this._t('status-verified', 'Verified'),
      failed: this._t('status-failed', 'That did not work. Try again, or use a one-time code.'),
    };
    // Unsupported: the button cannot work, so it is not offered; the line beside it says why.
    this.button.hidden = state === 'unsupported';
    this.fallback.hidden = state !== 'unsupported';
    this.status.textContent = words[state] || '';
    if (this.hasAttribute('disabled')) this.button.disabled = true;
    if (state === 'pending') {
      this.button.setAttribute('aria-busy', 'true');
      this.button.setAttribute('aria-disabled', 'true');
    } else {
      this.button.removeAttribute('aria-busy');
      this.button.removeAttribute('aria-disabled');
    }
  }
}

function define$6(tag = 'atlas-passkey-button') {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, AtlasPasskeyButton);
}
// ==========================================================================
// Component: notification-row (Atlas.extended)
// ==========================================================================
// notification-row: one row is the markup's business; this only keeps the list's unread count true. The count
// lives in the list, not in the rows, so a screen reader hears "2 unread" once and then the rows themselves.
//   <div class="atlas-notification-list" data-atlas-notification-list>
//     <p class="atlas-notification-list__count" role="status">2 unread</p>
//     <ul class="atlas-notification-list__items" aria-label="Notifications"> …rows… </ul>
//   </div>
// A row is unread while it carries data-unread="true"; the app flips that attribute and the count follows.

function initNotificationList(root = document) {
  return enhance('notification-row', root, '.atlas-notification-list[data-atlas-notification-list]', (el) => {
    const items = el.querySelector('.atlas-notification-list__items');
    if (!items) return undefined;
    const countEl = el.querySelector('.atlas-notification-list__count');
    const rows = () => [...items.querySelectorAll('.atlas-notification-row')];
    let last = null;
    function sync(source = 'init') {
      const unread = rows().filter((row) => row.getAttribute('data-unread') === 'true').length;
      const text = unread === 0
        ? label$2(el, 'all-read', 'All read')
        : unread === 1 ? label$2(el, 'unread-one', '1 unread') : label$2(el, 'unread-many', '{n} unread', { n: unread });
      if (countEl) countEl.textContent = text;
      // The rows are the accessible list; a count in the list's own name would be read twice.
      if (source !== 'init' && last !== null && unread !== last) emit(el, 'change', { unread, total: rows().length });
      last = unread;
    }
    sync('init');
    const mo = new MutationObserver((records) => {
      const attributeOnly = records.every((r) => r.type === 'attributes');
      sync(attributeOnly ? 'attribute' : 'structure');
    });
    mo.observe(items, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-unread'] });
    return () => mo.disconnect();
  });
}
// ==========================================================================
// Shared helper: the current year (no specification of its own)
// ==========================================================================
// A copyright line reads the calendar at render time rather than the year the build ran in, so a footer
// shipped once does not go stale on 1 January.
//   <p class="atlas-footer__legal">© <span data-atlas-year>2026</span> Atlas. All rights reserved.</p>
// The server may print a year as a fallback; this replaces it with the reader's own year on every init, so
// a page rendered from cache still shows the right one. It exports nothing: it is a fill, not an API.

function initYear(root = document) {
  if (!root || !root.querySelectorAll) return undefined;
  const year = String(new Date().getFullYear());
  root.querySelectorAll('[data-atlas-year]').forEach((el) => {
    if (el.textContent.trim() !== year) el.textContent = year;
  });
  return undefined;
}
// ==========================================================================
// Component: filter-pills (Atlas.extended)
// ==========================================================================
// Filter pills: one pressed button in a row (single select). Counts stay in the button label.
// <div class="atlas-filter-pills" data-atlas-filter-pills role="group" aria-label="Filter by category">
//   <button type="button" class="atlas-filter-pill" aria-pressed="true" data-atlas-value="all">All (8)</button> ...
// </div>
// Selecting a pill sets aria-pressed on every pill, announces the change and emits atlas:change.

function initFilterPills(root = document) {
  return enhance('filter-pills', root, '.atlas-filter-pills', (el) => {
    const pills = () => [...el.querySelectorAll('.atlas-filter-pill')];
    if (!pills().length) return undefined;
    const valueOf = (pill) => hook$1(pill, 'value') ?? pill.textContent.trim();
    const disabled = (pill) => pill.disabled || pill.getAttribute('aria-disabled') === 'true';
    const current = () => pills().find((p) => p.getAttribute('aria-pressed') === 'true');

    function select(pill, source = 'action', silent = false) {
      if (!pill || disabled(pill) || current() === pill) return false;
      pills().forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
      if (!silent) {
        const name = pill.textContent.trim();
        announce(label$2(el, 'selected', 'Showing {name}', { name }));
        emit(el, 'change', { value: valueOf(pill), label: name, pill, source });
      }
      return true;
    }

    pills().forEach((p) => { if (!p.hasAttribute('aria-pressed')) p.setAttribute('aria-pressed', 'false'); });
    if (!current()) {
      const first = pills().find((p) => !disabled(p));
      if (first) first.setAttribute('aria-pressed', 'true');
    }

    const onClick = (e) => {
      const pill = e.target.closest('.atlas-filter-pill');
      if (!pill || pill.closest('.atlas-filter-pills') !== el) return;
      select(pill, e.detail === 0 ? 'keyboard' : 'pointer');
    };
    el.addEventListener('click', onClick);
    el.atlasFilterPills = {
      select(value) { const pill = pills().find((p) => valueOf(p) === String(value)); return pill ? select(pill, 'api') : false; },
      get value() { const p = current(); return p ? valueOf(p) : null; },
    };
    return () => {
      el.removeEventListener('click', onClick);
      delete el.atlasFilterPills;
    };
  });
}
// ==========================================================================
// Headless primitives: behaviour separated from styling (Atlas.headless)
// ==========================================================================
// Behaviour-only controllers for plain semantic HTML: state, ARIA and keyboard, with no class, no
// inline style and no motion logic (reduced motion stays with CSS). mount(el, options) returns a
// controller with a live state snapshot and destroy(); mounting the same kind twice on one element
// returns the same controller. Every controller emits Atlas events (atlas:<name>, CustomEvent,
// bubbling and composed) from the element it controls.

const HL_FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])',
  'textarea:not([disabled])', 'summary', '[tabindex]:not([tabindex="-1"])', '[contenteditable="true"]',
].join(',');

const hlMounts = new WeakMap();

function hlClaim(el, kind, create) {
  let m = hlMounts.get(el);
  if (m && m[kind]) return m[kind];
  const ctrl = create();
  if (!m) { m = {}; hlMounts.set(el, m); }
  m[kind] = ctrl;
  return ctrl;
}

function hlRelease(el, kind) {
  const m = hlMounts.get(el);
  if (m) delete m[kind];
}

function hlWires() {
  const fns = [];
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    const off = () => target.removeEventListener(type, fn, opts);
    fns.push(off);
    return off;
  };
  const run = () => { while (fns.length) { const fn = fns.pop(); try { fn(); } catch (e) { /* already gone */ } } };
  return { listen, run };
}

function hlVisible(el) {
  if (!el || !el.getClientRects || !el.getClientRects().length) return false;
  if (el.closest('[hidden],[inert]')) return false;
  const view = el.ownerDocument && el.ownerDocument.defaultView;
  if (view && view.getComputedStyle(el).visibility === 'hidden') return false;
  return true;
}

/** Focusable descendants of root in DOM order, skipping disabled, hidden and inert elements. */
function headlessFocusables(root) {
  if (!root || !root.querySelectorAll) return [];
  return [...root.querySelectorAll(HL_FOCUSABLE)].filter((el) => !el.hasAttribute('disabled') && !el.closest('[hidden],[inert]') && hlVisible(el));
}

function hlFocus(el) {
  if (!el || typeof el.focus !== 'function') return false;
  try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { return false; } }
  return document.activeElement === el;
}

function hlLabel(el) {
  return String(el.getAttribute('data-atlas-label') || el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
}

function hlValueOf(el) {
  return el.getAttribute('data-atlas-value') ?? el.getAttribute('data-value') ?? hlLabel(el);
}

function hlResolveEl(ref) {
  if (!ref) return null;
  if (typeof ref !== 'string') return ref;
  return ref[0] === '#' ? document.getElementById(ref.slice(1)) : document.querySelector(ref);
}

function hlMatches(list, from, buffer) {
  const n = list.length;
  for (let k = 0; k < n; k += 1) {
    const i = ((from + k) % n + n) % n;
    if (hlLabel(list[i]).toLowerCase().startsWith(buffer)) return i;
  }
  return -1;
}

/** Trap keyboard focus inside container: Tab and Shift+Tab wrap, Escape goes to onEscape, focus is restored on deactivate. */
function headlessFocusTrap(container, options = {}) {
  if (!container) return null;
  return hlClaim(container, 'focusTrap', () => {
    const o = options || {};
    const wires = hlWires();
    const state = { active: false, returnTo: null };
    let addedTabIndex = false;
    let offKey = null;

    const keydown = (e) => {
      if (!state.active) return;
      if (e.key === 'Escape') {
        if (typeof o.onEscape === 'function' && o.onEscape(e) !== false) e.preventDefault();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = headlessFocusables(container);
      if (!list.length) {
        e.preventDefault();
        if (!container.hasAttribute('tabindex')) { container.setAttribute('tabindex', '-1'); addedTabIndex = true; }
        hlFocus(container);
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const cur = document.activeElement;
      if (e.shiftKey) {
        if (cur === first || !container.contains(cur)) { e.preventDefault(); hlFocus(last); }
      } else if (cur === last || !container.contains(cur)) {
        e.preventDefault();
        hlFocus(first);
      }
    };

    const activate = (opts = {}) => {
      if (state.active) return api;
      state.active = true;
      const back = opts.returnTo || document.activeElement;
      state.returnTo = back && back !== document.body ? back : null;
      offKey = wires.listen(document, 'keydown', keydown, true);
      const target = opts.initialFocus || hlResolveEl(o.initialFocus) || container.querySelector('[autofocus]') || headlessFocusables(container)[0] || container;
      if (target === container && !container.hasAttribute('tabindex')) { container.setAttribute('tabindex', '-1'); addedTabIndex = true; }
      hlFocus(target);
      return api;
    };

    const deactivate = ({ restoreFocus = true } = {}) => {
      if (!state.active) return api;
      state.active = false;
      if (offKey) { offKey(); offKey = null; }
      const back = state.returnTo;
      state.returnTo = null;
      if (restoreFocus && back && back.isConnected) hlFocus(back);
      return api;
    };

    const destroy = () => {
      if (state.active) deactivate({ restoreFocus: true });
      wires.run();
      if (addedTabIndex) container.removeAttribute('tabindex');
      addedTabIndex = false;
      hlRelease(container, 'focusTrap');
    };

    const api = {
      activate,
      deactivate,
      destroy,
      get state() { return { active: state.active, returnTo: state.returnTo }; },
    };
    return api;
  });
}

/** Dialog controller: role=dialog, aria-modal, focus trap, Escape to close and focus returned to the trigger. */
function headlessDialog(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'dialog', () => {
    const o = { modal: true, closeOnEscape: true, ...(options || {}) };
    const wires = hlWires();
    const state = { open: !el.hidden, reason: '' };
    let addedTabIndex = false;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    if (o.modal && !el.hasAttribute('aria-modal')) el.setAttribute('aria-modal', 'true');
    if (o.labelledBy && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-labelledby', o.labelledBy);
    if (o.label && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', o.label);
    if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); addedTabIndex = true; }
    if (!el.id) el.id = uid('hl-dialog');
    if (o.open === true) el.hidden = false;
    if (o.open === false) el.hidden = true;
    state.open = !el.hidden;
    const trigger = hlResolveEl(o.trigger);
    if (trigger) {
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', el.id);
      trigger.setAttribute('aria-expanded', String(state.open));
    }
    const trap = headlessFocusTrap(el);

    const open = () => {
      if (state.open) return api;
      state.open = true;
      state.reason = '';
      el.hidden = false;
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      trap.activate({ returnTo: trigger || null });
      emit(el, 'open', { source: trigger ? trigger.id || null : null });
      return api;
    };

    const close = (reason = 'programmatic') => {
      if (!state.open) return api;
      state.open = false;
      state.reason = reason;
      el.hidden = true;
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      trap.deactivate({ restoreFocus: true });
      emit(el, 'close', { reason, source: trigger ? trigger.id || null : null });
      return api;
    };

    const toggle = () => (state.open ? close('toggle') : open());

    if (o.closeOnEscape) {
      wires.listen(el, 'keydown', (e) => {
        if (e.key === 'Escape' && state.open) { e.preventDefault(); e.stopPropagation(); close('escape'); }
      });
    }
    if (o.backdrop) {
      const backdrop = hlResolveEl(o.backdrop);
      if (backdrop) wires.listen(backdrop, 'click', () => { if (state.open) close('outside'); });
    }
    if (trigger) wires.listen(trigger, 'click', () => { toggle(); });

    const destroy = () => {
      trap.destroy();
      wires.run();
      if (addedTabIndex) el.removeAttribute('tabindex');
      addedTabIndex = false;
      hlRelease(el, 'dialog');
    };

    const api = {
      open,
      close,
      toggle,
      destroy,
      get state() { return { open: state.open, reason: state.reason }; },
    };
    if (state.open) trap.activate({ returnTo: trigger || null });
    return api;
  });
}

/** Menu controller: roving tabindex, arrow keys, Home/End, typeahead, Enter/Space to pick, Escape to close. */
function headlessMenu(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'menu', () => {
    const o = { closeOnSelect: true, typeahead: true, ...(options || {}) };
    const wires = hlWires();
    const state = { open: !el.hidden, active: 0 };
    let buffer = '';
    let bufferAt = 0;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'menu');
    if (!el.id) el.id = uid('hl-menu');
    if (o.open === true) el.hidden = false;
    if (o.open === false) el.hidden = true;
    state.open = !el.hidden;
    const trigger = hlResolveEl(o.trigger);

    const items = () => {
      let list = [...el.querySelectorAll('[role^="menuitem"]')];
      if (!list.length) {
        list = [...el.children].filter((c) => c.nodeType === 1);
        list.forEach((c) => c.setAttribute('role', 'menuitem'));
      }
      return list.filter((it) => !it.hidden && it.getAttribute('aria-disabled') !== 'true' && !it.hasAttribute('disabled'));
    };

    const setTab = (list, at) => list.forEach((it, i) => it.setAttribute('tabindex', i === at ? '0' : '-1'));

    const focusAt = (idx, opts = {}) => {
      const list = items();
      if (!list.length) { state.active = 0; return null; }
      const i = ((idx % list.length) + list.length) % list.length;
      state.active = i;
      setTab(list, i);
      if (opts.focus !== false) hlFocus(list[i]);
      return list[i];
    };

    {
      const list = items();
      const initial = list.findIndex((it) => it.getAttribute('tabindex') === '0');
      state.active = initial >= 0 ? initial : 0;
      if (list.length) setTab(list, state.active);
    }

    const open = (opts = {}) => {
      if (state.open) return api;
      state.open = true;
      el.hidden = false;
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      const list = items();
      if (list.length) {
        const at = typeof opts.focus === 'number' ? opts.focus : opts.focus === 'last' ? list.length - 1 : Math.min(state.active, list.length - 1);
        focusAt(at);
      }
      emit(el, 'open', { source: trigger ? trigger.id || null : null });
      return api;
    };

    const close = (reason = 'programmatic', opts = {}) => {
      if (!state.open) return api;
      state.open = false;
      buffer = '';
      bufferAt = 0;
      el.hidden = true;
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (opts.restoreFocus !== false && trigger) hlFocus(trigger);
      emit(el, 'close', { reason, source: trigger ? trigger.id || null : null });
      return api;
    };

    const toggle = () => (state.open ? close('toggle') : open());

    if (trigger) {
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-controls', el.id);
      trigger.setAttribute('aria-expanded', String(state.open));
      wires.listen(trigger, 'click', () => { toggle(); });
    }

    wires.listen(el, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      const list = items();
      const count = list.length;
      const key = e.key;
      if (key === 'Escape') { if (state.open) { e.preventDefault(); e.stopPropagation(); close('escape'); } return; }
      if (key === 'Tab') { if (state.open) close('tab', { restoreFocus: false }); return; }
      if (!count) return;
      const cur = list.indexOf(document.activeElement);
      if (key === 'ArrowDown') { e.preventDefault(); buffer = ''; focusAt(cur < 0 ? 0 : cur + 1); return; }
      if (key === 'ArrowUp') { e.preventDefault(); buffer = ''; focusAt(cur < 0 ? count - 1 : cur - 1); return; }
      if (key === 'Home') { e.preventDefault(); buffer = ''; focusAt(0); return; }
      if (key === 'End') { e.preventDefault(); buffer = ''; focusAt(count - 1); return; }
      if (key === 'Enter' || key === ' ') {
        if (cur >= 0) { e.preventDefault(); list[cur].click(); }
        return;
      }
      if (o.typeahead && !e.altKey && key.length === 1 && key !== ' ') {
        const now = Date.now();
        if (!bufferAt || now - bufferAt > 700) buffer = '';
        buffer += key.toLowerCase();
        bufferAt = now;
        const from = buffer.length > 1 ? Math.max(cur, 0) : (cur < 0 ? 0 : (cur + 1) % count);
        const hit = hlMatches(list, from, buffer);
        if (hit >= 0) { e.preventDefault(); focusAt(hit); }
      }
    });

    wires.listen(el, 'click', (e) => {
      const item = e.target && e.target.closest ? e.target.closest('[role^="menuitem"]') : null;
      if (!item || !el.contains(item)) return;
      if (item.getAttribute('aria-disabled') === 'true' || item.hasAttribute('disabled')) return;
      const list = items();
      emit(el, 'select', { value: hlValueOf(item), index: list.indexOf(item), text: hlLabel(item), item });
      if (o.closeOnSelect) close('select', { restoreFocus: true });
    });

    const destroy = () => {
      wires.run();
      hlRelease(el, 'menu');
    };

    const api = {
      open,
      close,
      toggle,
      focusItem: (index) => { focusAt(index); return api; },
      destroy,
      get state() { return { open: state.open, active: state.active, count: items().length }; },
    };
    return api;
  });
}

/** Tabs controller: role=tablist/tab/tabpanel, aria-selected, roving tabindex and arrow keys with wrap. */
function headlessTabs(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'tabs', () => {
    const o = { orientation: 'horizontal', ...(options || {}) };
    const wires = hlWires();
    if (!el.hasAttribute('role')) el.setAttribute('role', 'tablist');
    if (o.orientation === 'vertical' && !el.hasAttribute('aria-orientation')) el.setAttribute('aria-orientation', 'vertical');
    if (!el.querySelector('[role="tab"]')) [...el.children].filter((c) => c.nodeType === 1).forEach((c) => c.setAttribute('role', 'tab'));
    const tabs = () => [...el.querySelectorAll('[role="tab"]')].filter((t) => !t.hidden);
    const panelFor = (tab, i) => {
      const id = tab.getAttribute('aria-controls');
      if (id) { const p = document.getElementById(id); if (p) return p; }
      const list = o.panels ? (typeof o.panels === 'string' ? [...document.querySelectorAll(o.panels)] : [...o.panels]) : [];
      const p = list[i] || null;
      if (p) {
        if (!p.id) p.id = uid('hl-panel');
        if (!tab.hasAttribute('aria-controls')) tab.setAttribute('aria-controls', p.id);
      }
      return p;
    };
    const state = { selected: -1 };

    const applySelection = (i, { focus = false, emit: shouldEmit = true } = {}) => {
      const list = tabs();
      if (!list.length) return -1;
      let idx = typeof i === 'string' ? list.findIndex((t) => t.id === i) : Number(i);
      if (!Number.isFinite(idx) || idx < 0) idx = 0;
      idx = ((Math.trunc(idx) % list.length) + list.length) % list.length;
      const next = list[idx];
      list.forEach((tab, k) => {
        const on = k === idx;
        tab.setAttribute('aria-selected', String(on));
        tab.setAttribute('tabindex', on ? '0' : '-1');
        const panel = panelFor(tab, k);
        if (panel) panel.hidden = !on;
      });
      const changed = state.selected !== idx;
      state.selected = idx;
      if (focus) hlFocus(next);
      if (shouldEmit && changed) emit(el, 'change', { index: idx, id: next.id || null, value: hlValueOf(next) });
      return idx;
    };

    {
      const list = tabs();
      list.forEach((t, i) => {
        if (!t.id) t.id = uid('hl-tab');
        const panel = panelFor(t, i);
        if (panel) {
          panel.setAttribute('role', 'tabpanel');
          if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', t.id);
        }
      });
      let initial = list.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      if (o.selected !== undefined) initial = o.selected;
      applySelection(initial, { emit: false });
    }

    wires.listen(el, 'keydown', (e) => {
      const list = tabs();
      const count = list.length;
      if (!count) return;
      const cur = list.indexOf(document.activeElement);
      const horiz = o.orientation !== 'vertical';
      const nextKey = horiz ? 'ArrowRight' : 'ArrowDown';
      const prevKey = horiz ? 'ArrowLeft' : 'ArrowUp';
      let target = -1;
      if (e.key === nextKey) target = cur < 0 ? 0 : (cur + 1) % count;
      else if (e.key === prevKey) target = cur < 0 ? count - 1 : (cur - 1 + count) % count;
      else if (e.key === 'Home') target = 0;
      else if (e.key === 'End') target = count - 1;
      else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); applySelection(cur, { focus: true }); return; }
      if (target < 0) return;
      e.preventDefault();
      applySelection(target, { focus: true });
    });

    wires.listen(el, 'click', (e) => {
      const tab = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!tab || !el.contains(tab)) return;
      const idx = tabs().indexOf(tab);
      if (idx >= 0) applySelection(idx, { focus: true });
    });

    const destroy = () => {
      wires.run();
      hlRelease(el, 'tabs');
    };

    const api = {
      select: (i, opts) => { applySelection(i, opts); return api; },
      destroy,
      get state() { return { selected: state.selected, count: tabs().length }; },
    };
    return api;
  });
}

/** Listbox controller: role=listbox/option, aria-activedescendant, aria-selected, arrow keys, typeahead, Enter/Space to select. */
function headlessListbox(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'listbox', () => {
    const o = { multiple: false, ...(options || {}) };
    const wires = hlWires();
    const state = { active: 0, selected: [] };
    let buffer = '';
    let bufferAt = 0;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'listbox');
    if (o.multiple && !el.hasAttribute('aria-multiselectable')) el.setAttribute('aria-multiselectable', 'true');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');

    const optionsList = () => {
      let list = [...el.querySelectorAll('[role="option"]')];
      if (!list.length) {
        list = [...el.children].filter((c) => c.nodeType === 1);
        list.forEach((c) => c.setAttribute('role', 'option'));
      }
      list.forEach((op) => {
        if (!op.id) op.id = uid('hl-option');
        if (!op.hasAttribute('tabindex')) op.setAttribute('tabindex', '-1');
      });
      return list;
    };

    let list = optionsList();
    state.selected = list.map((op, i) => (op.getAttribute('aria-selected') === 'true' ? i : -1)).filter((i) => i >= 0);
    if (!o.multiple && !state.selected.length && typeof o.selected === 'number') state.selected = [o.selected];
    state.active = state.selected.length ? state.selected[0] : 0;

    const paint = () => {
      list = optionsList();
      list.forEach((op, i) => op.setAttribute('aria-selected', state.selected.indexOf(i) >= 0 ? 'true' : 'false'));
      const act = list[state.active];
      if (act) el.setAttribute('aria-activedescendant', act.id);
      else el.removeAttribute('aria-activedescendant');
    };

    const move = (delta) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      state.active = ((Math.max(state.active, 0) + delta) % n + n) % n;
      paint();
    };

    const setActive = (idx) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      state.active = ((idx % n) + n) % n;
      paint();
    };

    const selectIndex = (idx, { emit: shouldEmit = true } = {}) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      buffer = '';
      bufferAt = 0;
      const i = ((idx % n) + n) % n;
      state.active = i;
      if (o.multiple) {
        const at = state.selected.indexOf(i);
        if (at >= 0) state.selected.splice(at, 1);
        else state.selected.push(i);
      } else {
        state.selected = [i];
      }
      paint();
      if (shouldEmit) emit(el, 'select', { index: i, value: hlValueOf(list[i]), selected: state.selected.slice() });
    };

    wires.listen(el, 'keydown', (e) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      const key = e.key;
      if (key === 'ArrowDown') { e.preventDefault(); buffer = ''; move(1); return; }
      if (key === 'ArrowUp') { e.preventDefault(); buffer = ''; move(-1); return; }
      if (key === 'Home') { e.preventDefault(); buffer = ''; setActive(0); return; }
      if (key === 'End') { e.preventDefault(); buffer = ''; setActive(n - 1); return; }
      if (key === 'Enter' || key === ' ') { e.preventDefault(); selectIndex(state.active); return; }
      if (!e.altKey && !e.ctrlKey && !e.metaKey && key.length === 1 && key !== ' ') {
        const now = Date.now();
        if (!bufferAt || now - bufferAt > 700) buffer = '';
        buffer += key.toLowerCase();
        bufferAt = now;
        const from = buffer.length > 1 ? Math.max(state.active, 0) : (state.active + 1) % n;
        const hit = hlMatches(list, from, buffer);
        if (hit >= 0) { e.preventDefault(); setActive(hit); }
      }
    });

    wires.listen(el, 'click', (e) => {
      const op = e.target && e.target.closest ? e.target.closest('[role="option"]') : null;
      if (!op || !el.contains(op)) return;
      const idx = optionsList().indexOf(op);
      if (idx >= 0) selectIndex(idx);
    });

    const destroy = () => {
      wires.run();
      hlRelease(el, 'listbox');
    };

    const api = {
      move: (delta) => { move(delta); return api; },
      setActive: (index) => { setActive(index); return api; },
      select: (index, opts) => { selectIndex(index, opts); return api; },
      destroy,
      get state() {
        list = optionsList();
        const act = list[state.active];
        return { active: state.active, selected: state.selected.slice(), value: act ? hlValueOf(act) : null };
      },
    };
    paint();
    return api;
  });
}

/** Combobox controller on an input and its listbox: filtering, aria-activedescendant, keyboard and value selection. */
function headlessCombobox(input, options = {}) {
  if (!input) return null;
  const pre = options || {};
  const listEl = hlResolveEl(pre.listbox) || (() => {
    const c = input.getAttribute('aria-controls');
    return c ? document.getElementById(c) : null;
  })();
  if (!listEl) return null;
  return hlClaim(input, 'combobox', () => {
    const o = { ...pre };
    const wires = hlWires();
    const state = { open: false, active: -1, value: input.value || '' };
    if (!input.hasAttribute('role')) input.setAttribute('role', 'combobox');
    if (!input.hasAttribute('aria-autocomplete')) input.setAttribute('aria-autocomplete', 'list');
    if (!listEl.hasAttribute('role')) listEl.setAttribute('role', 'listbox');
    if (!listEl.id) listEl.id = uid('hl-listbox');
    input.setAttribute('aria-controls', listEl.id);

    const optionsList = () => {
      let list = [...listEl.querySelectorAll('[role="option"]')];
      if (!list.length) {
        list = [...listEl.children].filter((c) => c.nodeType === 1);
        list.forEach((c) => c.setAttribute('role', 'option'));
      }
      list.forEach((op) => {
        if (!op.id) op.id = uid('hl-option');
        if (!op.hasAttribute('aria-selected')) op.setAttribute('aria-selected', 'false');
      });
      return list;
    };

    let all = optionsList();
    const visible = () => all.filter((op) => !op.hidden);

    const paintActive = () => {
      const act = state.active >= 0 ? all[state.active] : null;
      if (act && !act.hidden) input.setAttribute('aria-activedescendant', act.id);
      else input.removeAttribute('aria-activedescendant');
    };

    if (o.open === true) listEl.hidden = false;
    else listEl.hidden = true;
    state.open = !listEl.hidden;
    input.setAttribute('aria-expanded', String(state.open));

    const open = () => {
      if (state.open) return api;
      state.open = true;
      listEl.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (!String(input.value || '').trim()) {
        all = optionsList();
        all.forEach((op) => { op.hidden = false; });
      }
      emit(input, 'open', { source: input.id || null });
      return api;
    };

    const close = (reason = 'programmatic') => {
      if (!state.open) return api;
      state.open = false;
      listEl.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      state.active = -1;
      input.removeAttribute('aria-activedescendant');
      emit(input, 'close', { reason, source: input.id || null });
      return api;
    };

    const filter = () => {
      all = optionsList();
      const q = String(input.value || '').trim().toLowerCase();
      all.forEach((op) => {
        const label = hlLabel(op).toLowerCase();
        const val = String(op.getAttribute('data-atlas-value') ?? op.getAttribute('data-value') ?? '').toLowerCase();
        op.hidden = !!q && !label.includes(q) && !val.includes(q);
      });
    };

    const move = (delta) => {
      all = optionsList();
      const vis = visible();
      if (!vis.length) { state.active = -1; paintActive(); return; }
      const cur = state.active >= 0 ? all[state.active] : null;
      let i = cur ? vis.indexOf(cur) : -1;
      i = i < 0 ? (delta > 0 ? 0 : vis.length - 1) : (i + delta + vis.length) % vis.length;
      state.active = all.indexOf(vis[i]);
      paintActive();
    };

    const choose = (idx) => {
      all = optionsList();
      const op = all[idx];
      if (!op) return api;
      const value = hlValueOf(op);
      const label = hlLabel(op);
      state.active = idx;
      state.value = value;
      input.value = label;
      all.forEach((x, i) => x.setAttribute('aria-selected', i === idx ? 'true' : 'false'));
      close('select');
      emit(input, 'select', { index: idx, value, text: label, item: op });
      emit(input, 'change', { value });
      hlFocus(input);
      return api;
    };

    wires.listen(input, 'input', () => {
      state.value = input.value;
      filter();
      if (!state.open) open();
      const vis = visible();
      state.active = vis.length ? all.indexOf(vis[0]) : -1;
      paintActive();
    });

    wires.listen(input, 'keydown', (e) => {
      if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); open(); move(1); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!state.open) open(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (!state.open) open(); move(-1); }
      else if (e.key === 'Enter') {
        if (state.open) {
          const act = state.active >= 0 ? all[state.active] : null;
          if (act && !act.hidden) { e.preventDefault(); choose(state.active); }
        }
      } else if (e.key === 'Escape') {
        if (state.open) { e.preventDefault(); e.stopPropagation(); close('escape'); }
      } else if (e.key === 'Home' && state.open) {
        e.preventDefault();
        const vis = visible();
        if (vis.length) { state.active = all.indexOf(vis[0]); paintActive(); }
      } else if (e.key === 'End' && state.open) {
        e.preventDefault();
        const vis = visible();
        if (vis.length) { state.active = all.indexOf(vis[vis.length - 1]); paintActive(); }
      } else if (e.key === 'Tab') {
        if (state.open) close('tab');
      }
    });

    wires.listen(listEl, 'click', (e) => {
      const op = e.target && e.target.closest ? e.target.closest('[role="option"]') : null;
      if (!op || !listEl.contains(op)) return;
      const idx = all.indexOf(op);
      if (idx >= 0) choose(idx);
    });

    const destroy = () => {
      wires.run();
      hlRelease(input, 'combobox');
    };

    const api = {
      open,
      close,
      select: (index) => choose(index),
      destroy,
      get state() { return { open: state.open, active: state.active, visible: visible().length, value: state.value }; },
    };
    return api;
  });
}

/** Switch and checkbox state controller: role=switch/checkbox with aria-checked, or a native checkbox. */
function headlessToggle(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'toggle', () => {
    const o = { ...(options || {}) };
    const wires = hlWires();
    const native = String(el.tagName).toUpperCase() === 'INPUT' && String(el.getAttribute('type') || el.type || '').toLowerCase() === 'checkbox';
    const state = { checked: native ? !!el.checked : el.getAttribute('aria-checked') === 'true' };
    if (!native) {
      if (!el.hasAttribute('role')) el.setAttribute('role', o.role || 'switch');
      el.setAttribute('aria-checked', String(state.checked));
      const tag = String(el.tagName).toUpperCase();
      if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY' && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    }
    const disabled = () => (native ? !!el.disabled : el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled'));
    const paint = () => { if (!native) el.setAttribute('aria-checked', String(state.checked)); };

    const set = (next, opts = {}) => {
      const v = !!next;
      const changed = state.checked !== v;
      state.checked = v;
      if (native) el.checked = v;
      paint();
      if (changed && opts.silent !== true) emit(el, 'change', { checked: v, value: v });
      return api;
    };

    const toggle = () => set(!state.checked);

    if (native) {
      wires.listen(el, 'change', () => {
        if (state.checked !== el.checked) {
          state.checked = !!el.checked;
          paint();
          emit(el, 'change', { checked: state.checked, value: state.checked });
        }
      });
    } else {
      wires.listen(el, 'click', (e) => {
        if (disabled()) { e.preventDefault(); return; }
        toggle();
      });
      const tag = String(el.tagName).toUpperCase();
      if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') {
        wires.listen(el, 'keydown', (e) => {
          if (e.key !== ' ' && e.key !== 'Spacebar' && e.key !== 'Enter') return;
          if (disabled()) return;
          e.preventDefault();
          toggle();
        });
      }
    }

    const destroy = () => {
      wires.run();
      hlRelease(el, 'toggle');
    };

    const api = {
      set,
      toggle,
      destroy,
      get state() { return { checked: state.checked }; },
    };
    return api;
  });
}

/** Tooltip trigger controller: role=tooltip, hidden toggling, aria-describedby while shown, Escape to hide. */
function headlessTooltip(trigger, options = {}) {
  if (!trigger) return null;
  return hlClaim(trigger, 'tooltip', () => {
    const o = { ...(options || {}) };
    const wires = hlWires();
    let tip = hlResolveEl(o.tooltip);
    if (!tip) {
      const d = trigger.getAttribute('aria-describedby');
      if (d) tip = document.getElementById(d.split(/\s+/)[0]);
    }
    if (!tip) {
      const stub = {
        show() { return stub; },
        hide() { return stub; },
        destroy() { hlRelease(trigger, 'tooltip'); },
        get state() { return { open: false, reason: '', id: null }; },
      };
      return stub;
    }
    if (!tip.hasAttribute('role')) tip.setAttribute('role', 'tooltip');
    if (!tip.id) tip.id = uid('hl-tooltip');
    const baseDescribed = trigger.getAttribute('aria-describedby');
    const state = { open: false, reason: '' };
    tip.hidden = true;

    const show = () => {
      if (state.open) return api;
      state.open = true;
      state.reason = '';
      tip.hidden = false;
      const ids = (baseDescribed || '').split(/\s+/).filter(Boolean);
      if (!ids.includes(tip.id)) {
        ids.push(tip.id);
        trigger.setAttribute('aria-describedby', ids.join(' '));
      }
      emit(tip, 'open', { source: trigger.id || null });
      return api;
    };

    const hide = (reason = 'blur') => {
      if (!state.open) return api;
      state.open = false;
      state.reason = reason;
      tip.hidden = true;
      if (baseDescribed === null || baseDescribed === '') trigger.removeAttribute('aria-describedby');
      else trigger.setAttribute('aria-describedby', baseDescribed);
      emit(tip, 'close', { reason, source: trigger.id || null });
      return api;
    };

    wires.listen(trigger, 'mouseenter', show);
    wires.listen(trigger, 'mouseleave', () => hide('pointer'));
    wires.listen(trigger, 'focusin', show);
    wires.listen(trigger, 'focusout', () => hide('blur'));
    wires.listen(document, 'keydown', (e) => { if (e.key === 'Escape' && state.open) { e.preventDefault(); hide('escape'); } });

    const destroy = () => {
      if (state.open) hide('destroy');
      wires.run();
      hlRelease(trigger, 'tooltip');
    };

    const api = {
      show,
      hide,
      destroy,
      get state() { return { open: state.open, reason: state.reason, id: tip.id }; },
    };
    return api;
  });
}

// The public shape. Each name is mount(el, options) -> controller { ...methods, state, destroy() }.
const headless = {
  focusables: headlessFocusables,
  focusTrap: headlessFocusTrap,
  dialog: headlessDialog,
  menu: headlessMenu,
  tabs: headlessTabs,
  listbox: headlessListbox,
  combobox: headlessCombobox,
  toggle: headlessToggle,
  tooltip: headlessTooltip,
};
// ==========================================================================
// Motion helpers (Atlas): count-up
// ==========================================================================
// atlas-animate-count: a number counts from zero to its data-count-to value when it scrolls into view.
// The final text is already in the markup, so the number reads correctly without JavaScript and with
// reduced motion. The duration is the --atlas-motion-duration-slow token, read from the computed style.
// <bdi class="atlas-animate-count" data-count-to="48200">48,200</bdi>
// Every enhanced element exposes el.atlasCount.replay() to run the count again.

function initMotion(root = document) {
  return enhance('motion', root, '.atlas-animate-count[data-count-to]', (el) => {
    const raw = el.getAttribute('data-count-to');
    const to = Number(raw);
    if (!Number.isFinite(to)) return undefined;
    const original = el.textContent;
    const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const decimals = (String(raw).match(/\.(\d+)/) || [null, ''])[1].length;
    const lang = (el.closest('[lang]') || document.documentElement).getAttribute('lang') || 'en';
    const format = new Intl.NumberFormat(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    let raf = 0, io = null;
    const duration = () => {
      const v = getComputedStyle(el).getPropertyValue('--atlas-motion-duration-slow').trim();
      const n = parseFloat(v);
      if (!Number.isFinite(n)) return 0;
      return /ms$/.test(v) ? n : n * 1000;
    };
    const stop = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (io) { io.disconnect(); io = null; }
    };
    const run = () => {
      if (!el.isConnected) return;
      stop();
      if (reduced()) { el.textContent = original; return; }
      const ms = duration();
      if (!(ms > 1)) { el.textContent = original; return; }
      const start = performance.now();
      el.textContent = format.format(0);
      const step = (now) => {
        if (!el.isConnected) return;
        const t = Math.min(1, (now - start) / ms);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = t >= 1 ? original : format.format(to * eased);
        if (t < 1) raf = requestAnimationFrame(step);
        else raf = 0;
      };
      raf = requestAnimationFrame(step);
    };
    if (reduced()) el.textContent = original;
    else if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((entries) => {
        if (!el.isConnected) { stop(); return; }
        if (entries.some((e) => e.isIntersecting)) { stop(); run(); }
      }, { threshold: 0.4 });
      io.observe(el);
    } else run();
    el.atlasCount = { replay: run };
    return () => { stop(); delete el.atlasCount; if (el.isConnected) el.textContent = original; };
  });
}
// ==========================================================================
// Shared helper: focus ring for embedded frames (no specification of its own)
// ==========================================================================
// Chromium matches no focus selector (:focus, :focus-visible, :focus-within) on an iframe while its
// document holds focus, so a keyboard reader gets no indicator on an embedded page inside atlas-media.
// When focus moves into an iframe the window blurs with the iframe as activeElement; mark its media
// frame until focus comes back. CSS: .atlas-media__frame[data-atlas-embed-focus] draws the ring.

let embedFocusBound = false;
function initEmbedFocus() {
  if (embedFocusBound || typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  embedFocusBound = true;
  const clear = () => {
    document.querySelectorAll('.atlas-media__frame[data-atlas-embed-focus]').forEach((frame) => frame.removeAttribute('data-atlas-embed-focus'));
  };
  window.addEventListener('blur', () => {
    // Firefox reports the blur before activeElement moves to the iframe, so read it on the next tick.
    setTimeout(() => {
      const el = document.activeElement;
      if (el && el.tagName === 'IFRAME' && el.closest) {
        const frame = el.closest('.atlas-media__frame');
        if (frame) frame.setAttribute('data-atlas-embed-focus', '');
      }
    }, 0);
  });
  window.addEventListener('focus', clear);
  document.addEventListener('focusin', clear);
  return undefined;
}
// ==========================================================================
// Entry
// ==========================================================================
// Atlas core entry. Plain progressive enhancement: CSS works without this file.

const version = '3.22';
const toast = toast$1;
const openDialog = openDialog$1;
const closeDialog = closeDialog$1;

/** Enhance every Atlas component under root. Idempotent. Returns one teardown function. */
function init(root = document) {
  initYear(root);
  initEmbedFocus();
  const stops = [init$Y(root), init$F(root), initAll(root), init$1(root)];
  return () => stops.forEach((s) => s && s());
}
const theme = theme$1;
const brand = brand$1;
const density = density$1;

if (typeof document !== 'undefined') {
  const start = () => { init$19(); init(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

exports.announce = announce;
exports.brand = brand;
exports.closeDialog = closeDialog;
exports.data = _index$1;
exports.density = density;
exports.emit = emit;
exports.extended = _index;
exports.format = format;
exports.forms = _index$3;
exports.headless = headless;
exports.init = init;
exports.on = on;
exports.openDialog = openDialog;
exports.overlays = _index$2;
exports.prefs = theme$2;
exports.theme = theme;
exports.telemetry = telemetry;
exports.toast = toast;
exports.uid = uid;
exports.version = version;

return exports;

})({});
