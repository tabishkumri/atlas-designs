// ==========================================================================
// Component: icon tooltip (auto composition for icon-only controls)
// ==========================================================================
// Every icon-only .atlas-icon-button or .atlas-toolbar__button with an accessible name gets a Tooltip automatically.
// Text is data-atlas-tip when present, else aria-label. Opt out with data-atlas-tooltip-off, or wire your own tooltip.
const initIconTips = enhancer('.atlas-icon-button, .atlas-toolbar__button', (el) => {
  if (el.hasAttribute('data-atlas-tooltip-off') || el.hasAttribute('data-atlas-tooltip')) return;
  if ((el.getAttribute('aria-describedby') || '').trim()) return;
  if (el.textContent.trim() !== '') return;
  const name = () => {
    const tip = (el.getAttribute('data-atlas-tip') || '').trim();
    if (tip) return tip;
    const label = (el.getAttribute('aria-label') || '').trim();
    if (label) return label;
    const by = (el.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)).find(Boolean);
    return by ? by.textContent.trim() : '';
  };
  if (!name()) return;
  const tip = document.createElement('div');
  tip.className = 'atlas-tooltip'; tip.id = uid('atlas-icon-tip'); tip.setAttribute('popover', 'manual'); tip.setAttribute('role', 'tooltip');
  tip.setAttribute('data-atlas-placement', 'block-start');
  tip.textContent = name();
  el.after(tip);
  el.setAttribute('data-atlas-tooltip', tip.id);
  const stop = init$T(tip);
  const d = disposer();
  const sync = () => { const t = name(); if (t) tip.textContent = t; };
  d.listen(el, 'pointerenter', sync);
  d.listen(el, 'focus', sync);
  return () => { stop(); tip.remove(); d.run(); };
});

// Live version: also picks up icon-only controls created later by enhanced components (transfer list, inline edit, copy).
function initIconTooltips(root = document) {
  const stops = [initIconTips(root)];
  let obs = null;
  if (typeof MutationObserver !== 'undefined' && root.body) {
    obs = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes') { if (m.target.nodeType === 1) stops.push(initIconTips(m.target)); continue; }
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1 || (n.classList && n.classList.contains('atlas-tooltip'))) continue;
          stops.push(initIconTips(n));
        }
      }
    });
    obs.observe(root.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'data-atlas-tip'] });
  }
  return () => { if (obs) obs.disconnect(); stops.forEach((s) => s && s()); };
}
