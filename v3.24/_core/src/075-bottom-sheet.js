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

