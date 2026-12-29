// ==========================================================================
// Component: banner (Atlas.overlays)
// ==========================================================================
// Page banner: optional dismiss button. Persistence of the dismissal is the app's job (listen for atlas:dismiss).

const init$O = enhancer('.atlas-banner', (el) => {
  const d = disposer();
  bindDismiss(el, d);
  return d.run;
});

