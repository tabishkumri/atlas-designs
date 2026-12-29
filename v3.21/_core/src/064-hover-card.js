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

