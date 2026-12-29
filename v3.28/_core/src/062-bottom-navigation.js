// ==========================================================================
// Component: bottom-navigation (Atlas.extended)
// ==========================================================================
// bottom-navigation: a <nav> of 3 to 5 destinations. Links and Tab work without JS.
// This adds: aria-current follows the activated item, atlas:select, a destination-count warning, and
// data-atlas-current="auto" (mark the link that matches the current URL on load).

const ITEM$3 = '.atlas-bottom-nav__item';

const init$k = enhancer('.atlas-bottom-nav', (nav) => {
  const d = disposer();
  const items = () => [...nav.querySelectorAll(ITEM$3)];
  const n = items().length;
  if (n < 3 || n > 5) console.warn(`[atlas] bottom-navigation has ${n} destinations; use 3 to 5`, nav);
  if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) console.warn('[atlas] bottom-navigation needs aria-label (it is a navigation landmark)', nav);

  const setCurrent = (item) => {
    for (const i of items()) { if (i === item) i.setAttribute('aria-current', i.getAttribute('data-atlas-current-value') || 'page'); else i.removeAttribute('aria-current'); }
  };
  if (hook(nav, 'current') === 'auto') {
    const here = new URL(location.href);
    const hit = items().find((i) => i.tagName === 'A' && i.href && (() => { const u = new URL(i.href, location.href); return u.pathname === here.pathname && (u.hash === '' || u.hash === here.hash); })());
    if (hit) setCurrent(hit);
  }

  d.listen(nav, 'click', (e) => {
    const item = e.target.closest(ITEM$3);
    if (!item || !nav.contains(item)) return;
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (hook(nav, 'select') === 'off') return;
    setCurrent(item);
    emit(nav, 'select', { value: hook(item, 'value') ?? item.getAttribute('href') ?? item.textContent.trim(), item, source: nav.id || null });
  });
  return d.run;
});

