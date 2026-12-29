// ==========================================================================
// Component: tree-view (Atlas.overlays)
// ==========================================================================
// Tree view (APG). Nested DOM: li[role=treeitem] > .atlas-tree__row + ul[role=group].
// Right/Left expand/collapse follow the visual direction (flipped in RTL).

const init$G = enhancer('.atlas-tree[role="tree"]', (root) => {
  const d = disposer();
  const all = () => [...root.querySelectorAll('[role="treeitem"]')];
  const isParent = (it) => it.hasAttribute('aria-expanded');
  const visible = () => all().filter((it) => {
    let p = it.parentElement?.closest('[role="treeitem"]');
    while (p) { if (p.getAttribute('aria-expanded') !== 'true') return false; p = p.parentElement?.closest('[role="treeitem"]'); }
    return true;
  });
  const labelOf = (it) => (it.querySelector(':scope > .atlas-tree__row') || it).textContent;
  const parentOf = (it) => it.parentElement?.closest('[role="treeitem"]') || null;
  const find = typeahead(labelOf);

  // Indentation level for the row padding (custom property only).
  const levelOf = (it) => { let n = 0; let p = parentOf(it); while (p) { n++; p = parentOf(p); } return n; };
  all().forEach((it) => { it.style.setProperty('--_level', String(levelOf(it))); });

  const selectedOrFirst = () => all().find((i) => i.getAttribute('aria-selected') === 'true') || all()[0];
  const start = all().find((i) => i.getAttribute('tabindex') === '0') || selectedOrFirst();
  roving(all(), start);

  const focusItem = (it) => { if (!it) return; roving(all(), it); it.focus(); };
  const setOpen = (it, open) => {
    if (!isParent(it) || (it.getAttribute('aria-expanded') === 'true') === open) return;
    it.setAttribute('aria-expanded', String(open));
    emit(it, 'toggle', { open, source: it.id || null });
  };
  const select = (it, activated = false) => {
    all().forEach((i) => { if (i.hasAttribute('aria-selected')) i.setAttribute('aria-selected', String(i === it)); });
    it.setAttribute('aria-selected', 'true');
    emit(root, 'select', { value: hook(it, 'value') ?? labelOf(it).trim(), item: it, source: root.id || null, activated });
  };

  d.listen(root, 'click', (e) => {
    const it = e.target.closest('[role="treeitem"]');
    if (!it || !root.contains(it)) return;
    const row = e.target.closest('.atlas-tree__row');
    if (!row || row.parentElement !== it) return;
    focusItem(it);
    if (e.target.closest('.atlas-tree__toggle')) { setOpen(it, it.getAttribute('aria-expanded') !== 'true'); return; }
    select(it);
    if (isParent(it) && hasHook(it, 'toggle-on-select')) setOpen(it, it.getAttribute('aria-expanded') !== 'true');
  });

  d.listen(root, 'keydown', (e) => {
    const it = e.target.closest('[role="treeitem"]');
    if (!it || e.target !== it) return;
    const list = visible(); const i = list.indexOf(it);
    const { next, prev } = inlineKeys(root);
    const go = (t) => { e.preventDefault(); focusItem(t); };
    if (e.key === 'ArrowDown') return go(list[Math.min(i + 1, list.length - 1)]);
    if (e.key === 'ArrowUp') return go(list[Math.max(i - 1, 0)]);
    if (e.key === 'Home') return go(list[0]);
    if (e.key === 'End') return go(list[list.length - 1]);
    if (e.key === next) {
      if (!isParent(it)) return;
      e.preventDefault();
      if (it.getAttribute('aria-expanded') !== 'true') setOpen(it, true);
      else go(it.querySelector(':scope > [role="group"] > [role="treeitem"]'));
      return;
    }
    if (e.key === prev) {
      e.preventDefault();
      if (isParent(it) && it.getAttribute('aria-expanded') === 'true') setOpen(it, false);
      else go(parentOf(it));
      return;
    }
    if (e.key === '*') { e.preventDefault(); const sibs = [...(it.parentElement?.children || [])].filter((s) => s.matches?.('[role="treeitem"]')); sibs.forEach((s) => setOpen(s, true)); return; }
    if (e.key === 'Enter') {
      e.preventDefault(); select(it, true);
      it.querySelector(':scope > .atlas-tree__row a[href]')?.click();
      return;
    }
    if (e.key === ' ') { e.preventDefault(); select(it); return; }
    const hit = find(e, list, it);
    if (hit) go(hit);
  });
  // Items that appear later (lazy children) still need indentation and a roving state.
  const mo = new MutationObserver(() => { all().forEach((it) => { if (!it.style.getPropertyValue('--_level')) it.style.setProperty('--_level', String(levelOf(it))); if (!it.hasAttribute('tabindex')) it.setAttribute('tabindex', '-1'); }); });
  mo.observe(root, { childList: true, subtree: true });
  d.add(() => mo.disconnect());
  return d.run;
});

