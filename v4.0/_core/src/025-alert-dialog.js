// ==========================================================================
// Component: alert-dialog (Atlas.overlays)
// ==========================================================================
// Alert dialog: dialog + role="alertdialog". Initial focus goes to the least destructive action,
// Esc can be blocked with data-escape="block", light dismiss is never allowed.

function leastDestructive(el) {
  const marked = el.querySelector('[data-atlas-initial-focus], [autofocus]');
  if (marked) return marked;
  const buttons = [...el.querySelectorAll('.atlas-alert-dialog__footer button')];
  return buttons.find((b) => b.getAttribute('data-variant') !== 'danger') || buttons[0] || null;
}

const init$W = enhancer('dialog.atlas-alert-dialog', (el) => {
  if (!el.hasAttribute('role')) el.setAttribute('role', 'alertdialog');
  if (!el.hasAttribute('aria-describedby')) {
    const desc = el.querySelector('.atlas-alert-dialog__description');
    if (desc) { desc.id ||= uid('atlas-alert-desc'); el.setAttribute('aria-describedby', desc.id); }
  }
  return setupDialog(el, { alert: true, initialFocus: leastDestructive });
});

