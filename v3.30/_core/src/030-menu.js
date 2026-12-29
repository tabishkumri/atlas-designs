// ==========================================================================
// Component: menu (Atlas.overlays)
// ==========================================================================
// Menu button (APG): popover + roving focus. For actions, never for site navigation.
// Submenus must be nested in the DOM inside their parent menu so light dismiss keeps the parent open.

const ITEM$4 = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
const itemsOf$1 = (menu) => [...menu.querySelectorAll(ITEM$4)].filter((i) => i.closest('[role="menu"]') === menu);
const rootOf = (menu) => { let m = menu; while (m.parentElement?.closest('[role="menu"]')) m = m.parentElement.closest('[role="menu"]'); return m; };

const init$R = enhancer('.atlas-menu[role="menu"]', (menu) => {
  const d = disposer();
  menu.id ||= uid('atlas-menu');
  if (!menu.hasAttribute('popover')) menu.setAttribute('popover', 'auto');
  const trigger = document.querySelector(`[aria-controls="${cssEscape(menu.id)}"][aria-haspopup]`);
  if (!trigger) return undefined;
  trigger.id ||= uid('atlas-menu-trigger');
  if (!menu.hasAttribute('aria-labelledby') && !menu.hasAttribute('aria-label')) menu.setAttribute('aria-labelledby', trigger.id);
  trigger.setAttribute('aria-haspopup', 'menu');
  if (!trigger.hasAttribute('popovertarget')) trigger.setAttribute('popovertarget', menu.id);
  trigger.setAttribute('data-atlas-popover', menu.id);
  const isSub = !!trigger.closest('[role="menu"]');
  if (isSub) { if (!hook(menu, 'placement')) menu.setAttribute('data-atlas-placement', 'inline-end'); }

  const find = typeahead();
  let pending = 'first';
  const focusItem = (item) => { if (!item) return; roving(itemsOf$1(menu), item); item.focus({ preventScroll: false }); };

  const teardownPopover = setupPopover(menu, {
    triggers: () => [trigger],
    onOpen: () => {
      const items = itemsOf$1(menu);
      roving(items, null);
      const checked = items.find((i) => i.getAttribute('aria-checked') === 'true');
      focusItem(pending === 'last' ? items[items.length - 1] : pending === 'first' ? items[0] : checked || items[0]);
      pending = 'first';
    },
  });
  d.add(teardownPopover);
  roving(itemsOf$1(menu), null);

  const openWith = (which) => { pending = which; showPop(menu); };
  const toggleOurselves = () => { if (!trigger.hasAttribute('popovertarget') || !hasPopover) (isOpen(menu) ? hidePop : showPop)(menu); };

  // Trigger: Down/Up open and choose first/last item. Enter/Space come through the native click.
  d.listen(trigger, 'keydown', (e) => {
    if (isSub) return; // parent menu handles submenu opening keys
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openWith(e.key === 'ArrowDown' ? 'first' : 'last'); }
  });
  if (!hasPopover) d.listen(trigger, 'click', toggleOurselves);

  d.listen(menu, 'keydown', (e) => {
    if (e.target.closest('[role="menu"]') !== menu) return;
    const items = itemsOf$1(menu);
    const cur = e.target.closest(ITEM$4);
    const i = items.indexOf(cur);
    const { next, prev } = inlineKeys(menu);
    const go = (item) => { e.preventDefault(); focusItem(item); };
    switch (e.key) {
      case 'ArrowDown': go(items[(i + 1) % items.length]); return;
      case 'ArrowUp': go(items[(i - 1 + items.length) % items.length]); return;
      case 'Home': go(items[0]); return;
      case 'End': go(items[items.length - 1]); return;
      case 'Tab': {
        const root = rootOf(menu);
        const rootTrigger = document.querySelector(`[aria-controls="${cssEscape(root.id)}"][aria-haspopup]`);
        root._atlasSkipRestore = true;
        rootTrigger?.focus({ preventScroll: true });
        hidePop(root);
        return; // no preventDefault: Tab continues from the trigger
      }
      case 'Escape':
        if (!hasPopover) { e.preventDefault(); hidePop(menu); trigger.focus(); }
        return;
      case 'Enter': case ' ':
        if (cur && cur.tagName !== 'BUTTON' && cur.tagName !== 'A') { e.preventDefault(); cur.click(); }
        return;
    }
    if (e.key === next && cur?.hasAttribute('aria-haspopup')) {
      e.preventDefault();
      const sub = document.getElementById(cur.getAttribute('aria-controls'));
      if (sub) showPop(sub);
      return;
    }
    if (e.key === prev && isSub) { e.preventDefault(); e.stopPropagation(); hidePop(menu); trigger.focus(); return; }
    const hit = find(e, items, cur);
    if (hit) go(hit);
  });

  d.listen(menu, 'pointermove', (e) => {
    const item = e.target.closest?.(ITEM$4);
    if (item && item.closest('[role="menu"]') === menu && e.pointerType === 'mouse' && document.activeElement !== item) focusItem(item);
  });

  d.listen(menu, 'click', (e) => {
    const item = e.target.closest(ITEM$4);
    if (!item || item.closest('[role="menu"]') !== menu) return;
    if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (item.hasAttribute('aria-haspopup')) return;
    const role = item.getAttribute('role');
    if (role === 'menuitemcheckbox') item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
    if (role === 'menuitemradio') {
      const group = item.closest('[role="group"]') || menu;
      group.querySelectorAll('[role="menuitemradio"]').forEach((r) => { if (r.closest('[role="menu"]') === menu) r.setAttribute('aria-checked', String(r === item)); });
    }
    emit(menu, 'select', { source: menu.id, value: hook(item, 'value') ?? item.textContent.trim(), item, checked: role === 'menuitemcheckbox' || role === 'menuitemradio' ? item.getAttribute('aria-checked') === 'true' : undefined });
    if (!hasHook(item, 'keep-open')) hidePop(rootOf(menu));
  });
  return d.run;
});

