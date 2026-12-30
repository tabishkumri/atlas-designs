// ==========================================================================
// Component: accordion (Atlas.overlays)
// ==========================================================================
// Accordion over native <details>. Native does toggling and exclusive groups (details[name]).
// This adds Up/Down/Home/End between summaries and atlas:toggle.

const init$M = enhancer('.atlas-accordion', (root) => {
  const d = disposer();
  const summaries = () => [...root.querySelectorAll('.atlas-accordion__item > summary')];
  d.listen(root, 'toggle', (e) => {
    const item = e.target;
    if (item.matches?.('.atlas-accordion__item')) emit(item, 'toggle', { open: item.open, source: item.id || null });
  }, true);
  d.listen(root, 'keydown', (e) => {
    const s = e.target.closest('summary');
    if (!s || e.target !== s) return;
    const all = summaries(); const i = all.indexOf(s);
    let t = null;
    if (e.key === 'ArrowDown') t = all[(i + 1) % all.length];
    else if (e.key === 'ArrowUp') t = all[(i - 1 + all.length) % all.length];
    else if (e.key === 'Home') t = all[0];
    else if (e.key === 'End') t = all[all.length - 1];
    if (t) { e.preventDefault(); t.focus(); }
  });
  return d.run;
});

