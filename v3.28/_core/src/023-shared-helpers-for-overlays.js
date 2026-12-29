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

