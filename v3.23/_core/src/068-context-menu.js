// ==========================================================================
// Component: context-menu (Atlas.extended)
// ==========================================================================
// context-menu: the .atlas-menu surface opened at the pointer (right-click), at the focused element (Shift+F10 / Menu key) or after a touch long press.
// A region opts in with data-atlas-context-menu="<menu id>". Items, separators, checkbox and radio items and submenus use the menu markup;
// submenus are enhanced by the menu component in atlas.js (they have a real trigger), the root is handled here. Placement uses the position helper in atlas.js with a virtual anchor.

const ITEM = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
const itemsOf = (menu) => [...menu.querySelectorAll(ITEM)].filter((i) => i.closest('[role="menu"]') === menu && i.getAttribute('aria-disabled') !== 'true');
const allItemsOf = (menu) => [...menu.querySelectorAll(ITEM)].filter((i) => i.closest('[role="menu"]') === menu);
const LONG_PRESS = 500;
const SLOP = 10;

const pointAnchor = (x, y) => ({ isConnected: true, getBoundingClientRect: () => ({ left: x, right: x, top: y, bottom: y, width: 0, height: 0, x, y }) });

const init$e = enhancer('.atlas-context-menu', (menu) => {
  const d = disposer();
  menu.id ||= uid('atlas-context-menu');
  menu.setAttribute('role', 'menu');
  if (!menu.hasAttribute('popover')) menu.setAttribute('popover', 'auto');
  if (!menu.hasAttribute('aria-label') && !menu.hasAttribute('aria-labelledby')) { menu.setAttribute('aria-label', 'Context menu'); }
  const regions = () => [...document.querySelectorAll(`[data-atlas-context-menu="${cssEscape(menu.id)}"]`)];
  if (!regions().length) return undefined;
  const find = typeahead();
  let origin = null; let region = null; let target = null; let openedAt = 0; let pending = 'first'; let reason = null; let hadFocus = false;
  roving(allItemsOf(menu), null);
  const focusItem = (item) => { if (!item) return; roving(allItemsOf(menu), item); item.focus(); };

  const openAt = (x, y, { from, via, focusWhich = 'first', touch = false }) => {
    if (isOpen(menu)) hidePop(menu);
    region = from; target = via; origin = document.activeElement && document.activeElement !== document.body ? document.activeElement : from;
    pending = focusWhich; openedAt = touch ? Date.now() : 0;
    menu.removeAttribute('data-placed');
    showPop(menu);
    place(pointAnchor(x, y), menu, { side: 'block-end', align: 'start', offset: 0 });
    region.setAttribute('data-state', 'open');
  };

  // Placement runs after the popover is shown (it needs the menu size); focus follows once it is placed.
  d.listen(menu, 'toggle', (e) => {
    const open = hasPopover ? (e.newState === 'open') : isOpen(menu);
    if (open) {
      const items = itemsOf(menu); roving(allItemsOf(menu), null);
      focusItem(pending === 'last' ? items[items.length - 1] : items[0]);
      reason = null;
      emit(menu, 'open', { source: menu.id, target, x: undefined });
    } else {
      region?.removeAttribute('data-state');
      menu.removeAttribute('data-placed');
      if (hadFocus || menu._atlasWantFocus) { if (!menu._atlasSkipRestore && origin?.isConnected) origin.focus({ preventScroll: true }); }
      hadFocus = false; menu._atlasSkipRestore = false; menu._atlasWantFocus = false;
      emit(menu, 'close', { reason: reason || 'programmatic', source: menu.id });
      reason = null; origin = null;
    }
  });
  d.listen(menu, 'beforetoggle', (e) => { if (e.newState === 'closed') hadFocus = menu.contains(document.activeElement); });
  d.listen(document, 'keydown', (e) => { if (e.key === 'Escape' && isOpen(menu)) reason = 'escape'; }, true);
  d.listen(document, 'pointerdown', (e) => { if (isOpen(menu) && !menu.contains(e.target)) reason = 'outside'; }, true);
  // A context menu closes when the page scrolls or resizes under it (it is anchored to a point, not an element).
  d.listen(window, 'scroll', (e) => { if (isOpen(menu) && !menu.contains(e.target)) { reason = 'scroll'; hidePop(menu); } }, { capture: true, passive: true });
  d.listen(window, 'resize', () => { if (isOpen(menu)) { reason = 'resize'; hidePop(menu); } });

  const editable = (t) => !!t?.closest?.('input, textarea, select, [contenteditable="true"]');
  for (const r of regions()) {
    // Mouse and the contextmenu key on platforms that synthesise the event.
    d.listen(r, 'contextmenu', (e) => {
      if (e.defaultPrevented || (editable(e.target) && !hasHook(r, 'inputs'))) return;
      if (menu._atlasTouchOpen) { e.preventDefault(); return; }
      e.preventDefault();
      const synthetic = e.clientX === 0 && e.clientY === 0 && e.button === 0 && !e.pointerType;
      if (synthetic) return openFromKeyboard(r, e.target);
      openAt(e.clientX, e.clientY, { from: r, via: e.target });
    });
    // Keyboard: Shift+F10 and the Menu key, from anywhere inside the region.
    d.listen(r, 'keydown', (e) => {
      if (e.defaultPrevented || e.target.closest?.('[role="menu"]')) return;
      if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
      if (editable(e.target) && !hasHook(r, 'inputs')) return;
      e.preventDefault();
      openFromKeyboard(r, e.target);
    });
    // Touch: long press. A normal tap or a scroll cancels it.
    let timer = 0; let sx = 0; let sy = 0;
    const cancel = () => { clearTimeout(timer); timer = 0; };
    d.listen(r, 'pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      sx = e.clientX; sy = e.clientY; cancel();
      const ms = Number(hook(r, 'long-press')) || LONG_PRESS;
      timer = setTimeout(() => { timer = 0; menu._atlasTouchOpen = true; setTimeout(() => { menu._atlasTouchOpen = false; }, 600); openAt(sx, sy, { from: r, via: e.target, touch: true }); }, ms);
    });
    d.listen(r, 'pointermove', (e) => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > SLOP) cancel(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) d.listen(r, t, cancel);
  }
  function openFromKeyboard(r, via) {
    const el = (document.activeElement && r.contains(document.activeElement) ? document.activeElement : r);
    const b = el.getBoundingClientRect();
    openAt(Math.max(b.left, 0) + (b.width ? Math.min(b.width, 24) / 2 : 0), b.bottom, { from: r, via: via || el, focusWhich: 'first' });
  }

  d.listen(menu, 'keydown', (e) => {
    if (e.target.closest('[role="menu"]') !== menu) return;
    const items = itemsOf(menu); const cur = e.target.closest(ITEM); const i = items.indexOf(cur);
    const { next } = inlineKeys(menu);
    const go = (item) => { e.preventDefault(); focusItem(item); };
    switch (e.key) {
      case 'ArrowDown': go(items[(i + 1) % items.length]); return;
      case 'ArrowUp': go(items[(i - 1 + items.length) % items.length]); return;
      case 'Home': go(items[0]); return;
      case 'End': go(items[items.length - 1]); return;
      case 'Tab': menu._atlasSkipRestore = true; origin?.focus({ preventScroll: true }); reason = 'tab'; hidePop(menu); return;
      case 'Enter': case ' ':
        if (cur && cur.tagName !== 'BUTTON' && cur.tagName !== 'A') { e.preventDefault(); cur.click(); }
        return;
    }
    if (e.key === next && cur?.hasAttribute('aria-haspopup')) { e.preventDefault(); const sub = document.getElementById(cur.getAttribute('aria-controls')); if (sub) showPop(sub); return; }
    const hit = find(e, items, cur);
    if (hit) go(hit);
  });
  d.listen(menu, 'pointermove', (e) => { const it = e.target.closest?.(ITEM); if (it && it.closest('[role="menu"]') === menu && e.pointerType === 'mouse' && document.activeElement !== it) focusItem(it); });
  d.listen(menu, 'click', (e) => {
    const item = e.target.closest(ITEM);
    if (!item || item.closest('[role="menu"]') !== menu) return;
    if (openedAt && Date.now() - openedAt < 350) { e.preventDefault(); return; } // the finger that long-pressed is still lifting
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (item.hasAttribute('aria-haspopup')) return;
    const role = item.getAttribute('role');
    if (role === 'menuitemcheckbox') item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
    if (role === 'menuitemradio') { const g = item.closest('[role="group"]') || menu; g.querySelectorAll('[role="menuitemradio"]').forEach((r) => { if (r.closest('[role="menu"]') === menu) r.setAttribute('aria-checked', String(r === item)); }); }
    menu._atlasWantFocus = true; reason = 'action';
    emit(menu, 'select', { source: menu.id, value: hook(item, 'value') ?? item.textContent.trim(), item, target, checked: role === 'menuitemcheckbox' || role === 'menuitemradio' ? item.getAttribute('aria-checked') === 'true' : undefined });
    if (!hasHook(item, 'keep-open')) hidePop(menu);
  });
  d.add(() => { if (isOpen(menu)) hidePop(menu); });
  return d.run;
});

