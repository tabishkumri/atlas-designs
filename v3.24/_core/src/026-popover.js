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

