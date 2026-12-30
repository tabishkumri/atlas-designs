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

