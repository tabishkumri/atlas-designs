// ==========================================================================
// Component: tabs (Atlas.overlays)
// ==========================================================================
// Tabs (APG). Roving tabindex, automatic activation by default, data-activation="manual" for Enter/Space.
// Left/Right follow the visual direction (flipped in RTL); vertical tablists use Up/Down.

const init$N = enhancer('.atlas-tabs', (root) => {
  const d = disposer();
  const list = root.querySelector('[role="tablist"]');
  if (!list) return undefined;
  const tabs = () => [...list.querySelectorAll('[role="tab"]')].filter((t) => t.closest('.atlas-tabs') === root);
  const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));

  // Wire ids when the markup only gave order.
  const panels = [...root.querySelectorAll('[role="tabpanel"]')].filter((p) => p.closest('.atlas-tabs') === root);
  tabs().forEach((tab, i) => {
    tab.id ||= uid('atlas-tab');
    if (!tab.hasAttribute('aria-controls') && panels[i]) { panels[i].id ||= uid('atlas-tabpanel'); tab.setAttribute('aria-controls', panels[i].id); }
    const p = panelOf(tab);
    if (p && !p.hasAttribute('aria-labelledby')) p.setAttribute('aria-labelledby', tab.id);
  });

  const manual = () => hook(root, 'activation') === 'manual';
  const vertical = () => list.getAttribute('aria-orientation') === 'vertical';
  const disabled = (t) => t.getAttribute('aria-disabled') === 'true';

  function select(tab, { focus = false, reason = 'action', silent = false } = {}) {
    if (disabled(tab)) return;
    const prev = tabs().find((t) => t.getAttribute('aria-selected') === 'true');
    tabs().forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      const p = panelOf(t);
      if (p) p.hidden = !on;
    });
    roving(tabs(), tab);
    const p = panelOf(tab);
    // Panels without focusable content get a tab stop so keyboard users can reach them.
    if (p && !p.querySelector('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]')) p.setAttribute('tabindex', '0');
    if (focus) tab.focus();
    if (prev !== tab && !silent) emit(root, 'change', { value: hook(tab, 'value') ?? tab.id, tab, reason, source: tab.id });
  }

  const all = tabs();
  const initial = all.find((t) => t.getAttribute('aria-selected') === 'true' && !disabled(t)) || all.find((t) => !disabled(t));
  if (initial) select(initial, { silent: true, reason: 'init' });

  d.listen(list, 'click', (e) => { const t = e.target.closest('[role="tab"]'); if (t && tabs().includes(t)) select(t); });
  d.listen(list, 'keydown', (e) => {
    const t = e.target.closest('[role="tab"]');
    if (!t || !tabs().includes(t)) return;
    const items = tabs(); const i = items.indexOf(t);
    const { next, prev } = inlineKeys(list);
    const nextKey = vertical() ? 'ArrowDown' : next;
    const prevKey = vertical() ? 'ArrowUp' : prev;
    let target = null;
    if (e.key === nextKey) target = items[(i + 1) % items.length];
    else if (e.key === prevKey) target = items[(i - 1 + items.length) % items.length];
    else if (e.key === 'Home') target = items[0];
    else if (e.key === 'End') target = items[items.length - 1];
    else if ((e.key === 'Enter' || e.key === ' ') && manual()) { e.preventDefault(); select(t); return; }
    else if (e.key === 'Delete' && hasHook(t, 'closable')) { e.preventDefault(); emit(root, 'dismiss', { id: t.id, tab: t, source: t.id }); return; }
    if (!target) return;
    e.preventDefault();
    roving(items, target);
    target.focus();
    if (!manual()) select(target);
  });
  return d.run;
});

