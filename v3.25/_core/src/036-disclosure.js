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

