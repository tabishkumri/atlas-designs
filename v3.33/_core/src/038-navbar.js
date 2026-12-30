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

