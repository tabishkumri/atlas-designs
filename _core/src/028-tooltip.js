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

