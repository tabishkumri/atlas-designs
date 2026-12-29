// ==========================================================================
// Component: pagination (Atlas.overlays)
// ==========================================================================
// Pagination. Link-based pagination needs no JS. For client-side paging, buttons with data-page get
// aria-current handling, atlas:page and a polite announcement (4.1.3).

const init$K = enhancer('.atlas-pagination', (root) => {
  const d = disposer();
  d.listen(root, 'click', (e) => {
    const b = e.target.closest('button[data-atlas-page], button[data-page]');
    if (!b || !root.contains(b) || b.getAttribute('aria-disabled') === 'true') return;
    const page = Number(hook(b, 'page'));
    // Only the button controls are re-marked on the next line, so only they are cleared: a link carries the
    // app's own aria-current and a mixed pagination must keep its marker.
    root.querySelectorAll('button[aria-current="page"]').forEach((c) => c.removeAttribute('aria-current'));
    root.querySelectorAll('button[data-atlas-page], button[data-page]').forEach((c) => { if (Number(hook(c, 'page')) === page && !(c.hasAttribute('data-atlas-nav') || c.hasAttribute('data-nav'))) c.setAttribute('aria-current', 'page'); });
    const total = hook(root, 'total') || '';
    if (total) announce(label$1(root, 'page', { n: page, total }));
    emit(root, 'page', { page, source: b.id || null });
  });
  return d.run;
});

