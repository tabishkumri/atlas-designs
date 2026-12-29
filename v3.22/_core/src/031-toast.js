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

