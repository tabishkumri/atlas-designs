// ==========================================================================
// Component: navigation-rail (Atlas.extended)
// ==========================================================================
// navigation-rail: a <nav> of links (or buttons for in-page views). Links and Tab work without JS. This adds: aria-current follows the
// activated item (data-atlas-select="off" opts out), expand/collapse toggle, tooltips for icon-only rails, optional roving tabindex
// (data-atlas-roving: one tab stop, Up/Down/Home/End), and data-atlas-current="auto" (mark the link matching the URL).

const ITEM$1 = '.atlas-nav-rail__item';

const init$f = enhancer('.atlas-nav-rail', (nav) => {
  const d = disposer();
  const items = () => [...nav.querySelectorAll(ITEM$1)];
  if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) console.warn('[atlas] navigation-rail needs aria-label (it is a navigation landmark)', nav);
  if (items().length > 7) console.warn(`[atlas] navigation-rail has ${items().length} destinations; use 7 or fewer`, nav);

  const setCurrent = (item) => { for (const i of items()) { if (i === item) i.setAttribute('aria-current', i.getAttribute('data-atlas-current-value') || 'page'); else i.removeAttribute('aria-current'); } };
  if (hook(nav, 'current') === 'auto') {
    const here = new URL(location.href);
    const hit = items().find((i) => i.tagName === 'A' && i.href && (() => { const u = new URL(i.href, location.href); return u.pathname === here.pathname && (u.hash === '' || u.hash === here.hash); })());
    if (hit) setCurrent(hit);
  }

  // Expand / collapse. Collapsed means the rail look (or icons only); expanded is the full side navigation.
  const toggle = nav.querySelector('.atlas-nav-rail__toggle');
  const applyState = (expanded) => {
    nav.setAttribute('data-state', expanded ? 'expanded' : 'collapsed');
    toggle?.setAttribute('aria-expanded', String(expanded));
    const tl = toggle?.querySelector('.atlas-nav-rail__label');
    if (tl) tl.textContent = (expanded ? hook(toggle, 'label-collapse') : hook(toggle, 'label-expand')) || (expanded ? 'Collapse menu' : 'Expand menu');
    syncTips();
  };

  // Tooltips: icon-only items name themselves with a tooltip; not needed when the label is drawn.
  const tips = [];
  const iconOnly = () => nav.getAttribute('data-variant') === 'icons' && nav.getAttribute('data-state') !== 'expanded';
  function syncTips() {
    const want = iconOnly() && !hasHook(nav, 'tooltips-off');
    if (want && !tips.length) {
      for (const it of [...items(), ...(toggle ? [toggle] : [])]) {
        const label = it.querySelector('.atlas-nav-rail__label')?.textContent.trim() || it.getAttribute('aria-label');
        if (!label || it.hasAttribute('data-atlas-tooltip')) continue;
        const tip = document.createElement('div');
        tip.className = 'atlas-tooltip'; tip.id = uid('atlas-nav-rail-tip'); tip.setAttribute('popover', 'manual'); tip.setAttribute('role', 'tooltip');
        tip.setAttribute('data-atlas-placement', 'inline-end'); tip.textContent = label;
        it.after(tip);
        it.setAttribute('data-atlas-tooltip', tip.id);
        // The accessible name already says the same thing: do not announce it twice.
        tips.push({ it, tip, stop: init$T(tip) });
        const ids = (it.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== tip.id);
        if (ids.length) it.setAttribute('aria-describedby', ids.join(' ')); else it.removeAttribute('aria-describedby');
      }
    } else if (!want && tips.length) {
      for (const t of tips.splice(0)) { t.stop(); t.tip.remove(); t.it.removeAttribute('data-atlas-tooltip'); }
    }
  }
  if (toggle) {
    if (!toggle.hasAttribute('type')) toggle.setAttribute('type', 'button');
    applyState(nav.getAttribute('data-state') === 'expanded');
    d.listen(toggle, 'click', () => {
      const expanded = toggle.getAttribute('aria-expanded') !== 'true';
      applyState(expanded);
      emit(nav, 'toggle', { open: expanded, source: nav.id || null });
    });
  } else syncTips();
  d.add(() => { for (const t of tips.splice(0)) { t.stop(); t.tip.remove(); t.it.removeAttribute('data-atlas-tooltip'); } });

  d.listen(nav, 'click', (e) => {
    const item = e.target.closest(ITEM$1);
    if (!item || !nav.contains(item)) return;
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (hook(nav, 'select') === 'off') return;
    setCurrent(item);
    emit(nav, 'select', { value: hook(item, 'value') ?? item.getAttribute('href') ?? item.textContent.trim(), item, source: nav.id || null });
  });

  // Optional roving tabindex: one tab stop for the whole rail.
  if (hasHook(nav, 'roving')) {
    const live = () => items().filter((i) => i.getAttribute('aria-disabled') !== 'true');
    let active = items().find((i) => i.hasAttribute('aria-current')) || live()[0];
    roving(items(), active);
    const find = typeahead();
    d.listen(nav, 'focusin', (e) => { const t = e.target.closest?.(ITEM$1); if (t && items().includes(t)) { active = t; roving(items(), t); } });
    d.listen(nav, 'keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const list = live(); const cur = e.target.closest?.(ITEM$1); const i = list.indexOf(cur);
      if (i < 0) return;
      let to = null;
      if (e.key === 'ArrowDown') to = list[(i + 1) % list.length];
      else if (e.key === 'ArrowUp') to = list[(i - 1 + list.length) % list.length];
      else if (e.key === 'Home') to = list[0];
      else if (e.key === 'End') to = list[list.length - 1];
      else { to = find(e, list, cur); if (!to) return; }
      e.preventDefault(); active = to; roving(items(), to); to.focus();
    });
  }
  return d.run;
});

