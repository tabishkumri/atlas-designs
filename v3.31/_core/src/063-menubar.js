// ==========================================================================
// Component: menubar (Atlas.extended)
// ==========================================================================
// Menubar (APG): one tab stop (roving tabindex), arrows move between triggers, each trigger opens an .atlas-menu popover.
// The dropdown menus themselves are enhanced by the menu component in atlas.js (Up/Down, Home/End, typeahead, submenus, Escape).
// This adds: bar navigation, switching menus with Left/Right while one is open (RTL aware), hover switching, atlas:select for plain items.

const ITEM$2 = '.atlas-menubar__item';

const init$j = enhancer('.atlas-menubar[role="menubar"]', (bar) => {
  const d = disposer();
  const items = () => [...bar.querySelectorAll(ITEM$2)].filter((i) => i.closest('.atlas-menubar') === bar);
  const menuOf = (item) => (item.hasAttribute('aria-controls') ? document.getElementById(item.getAttribute('aria-controls')) : null);
  const openItem = () => items().find((i) => { const m = menuOf(i); return m && isOpen(m); });
  if (!bar.hasAttribute('aria-label') && !bar.hasAttribute('aria-labelledby')) console.warn('[atlas] menubar needs aria-label', bar);

  for (const i of items()) {
    if (!i.hasAttribute('role')) i.setAttribute('role', 'menuitem');
    if (menuOf(i)) i.setAttribute('aria-haspopup', 'menu');
  }
  let active = items().find((i) => i.getAttribute('tabindex') === '0') || items()[0];
  roving(items(), active);

  /** Focus another bar item; keep a menu open across the move when one was open. */
  const go = (to, { keepOpen = false } = {}) => {
    if (!to) return;
    const cur = openItem();
    if (keepOpen && cur === to) return; // a single menu: nothing to switch to
    active = to; roving(items(), to);
    if (cur && cur !== to) { const m = menuOf(cur); m._atlasSkipRestore = true; hidePop(m); }
    to.focus();
    const m = menuOf(to);
    if (keepOpen && cur && m) showPop(m);
  };

  const find = typeahead();
  d.listen(bar, 'focusin', (e) => {
    const t = e.target.closest?.(ITEM$2);
    if (t && items().includes(t)) { active = t; roving(items(), t); }
  });

  d.listen(bar, 'keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const { next, prev } = inlineKeys(bar);
    const list = items();
    const menu = e.target.closest?.('[role="menu"]');
    if (menu && bar.contains(menu)) {
      // Focus is inside an open menu. the menu component already used the keys it owns (submenu open and close call preventDefault).
      if (e.key !== next && e.key !== prev) return;
      let top = menu; while (top.parentElement?.closest('[role="menu"]')) top = top.parentElement.closest('[role="menu"]');
      const trigger = list.find((i) => menuOf(i) === top);
      if (!trigger) return;
      e.preventDefault();
      const i = list.indexOf(trigger);
      const step = e.key === next ? 1 : -1;
      go(list[(i + step + list.length) % list.length], { keepOpen: true });
      return;
    }
    const item = e.target.closest?.(ITEM$2);
    const i = list.indexOf(item);
    if (i < 0) return;
    let to = null;
    if (e.key === next) to = list[(i + 1) % list.length];
    else if (e.key === prev) to = list[(i - 1 + list.length) % list.length];
    else if (e.key === 'Home') to = list[0];
    else if (e.key === 'End') to = list[list.length - 1];
    else { to = find(e, list, item); if (!to) return; }
    e.preventDefault();
    go(to, { keepOpen: !!openItem() });
  });

  // Hover switching (mouse only): while a menu is open, pointing at another trigger opens that one.
  d.listen(bar, 'pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest?.(ITEM$2);
    if (!t || t === openItem() || !items().includes(t) || !openItem()) return;
    go(t, { keepOpen: true });
  });

  d.listen(bar, 'click', (e) => {
    const t = e.target.closest?.(ITEM$2);
    if (!t || !items().includes(t) || menuOf(t)) return;
    if (t.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    emit(bar, 'select', { value: hook(t, 'value') ?? t.textContent.trim(), item: t, source: bar.id || null });
  });
  return d.run;
});

