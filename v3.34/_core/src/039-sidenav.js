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

