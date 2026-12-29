// ==========================================================================
// Component: drawer (Atlas.overlays)
// ==========================================================================
// Drawer: <dialog class="atlas-drawer"> is modal; <aside popover class="atlas-drawer"> is non-modal and NOT a dialog.

const init$U = enhancer('.atlas-drawer', (el) => (el instanceof HTMLDialogElement
  ? setupDialog(el)
  : el.hasAttribute('popover') ? setupPopover(el, { position: false }) : undefined));

