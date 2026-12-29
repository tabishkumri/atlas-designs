// ==========================================================================
// Helper: live-region
// ==========================================================================
// Screen reader announcements. Use for results that change without moving focus (toasts, filters, async saves).
const regions = {};

function region(politeness) {
  if (regions[politeness]?.isConnected) return regions[politeness];
  const el = document.createElement('div');
  el.className = 'atlas-sr-only';
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  if (politeness === 'assertive') el.setAttribute('role', 'alert');
  else el.setAttribute('role', 'status');
  document.body.appendChild(el);
  return (regions[politeness] = el);
}

function announce(message, { politeness = 'polite' } = {}) {
  if (typeof document === 'undefined') return;
  const el = region(politeness);
  el.textContent = '';
  // Re-setting text on the next frame makes repeated identical messages announce again.
  requestAnimationFrame(() => { el.textContent = message; });
}

