// ==========================================================================
// Component: alert (Atlas.overlays)
// ==========================================================================
// Inline alert: optional dismiss button. Static alerts need no JS and no live role.

const init$P = enhancer('.atlas-alert', (el) => {
  const d = disposer();
  bindDismiss(el, d);
  return d.run;
});

