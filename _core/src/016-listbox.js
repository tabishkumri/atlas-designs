// ==========================================================================
// Component: listbox (Atlas.forms)
// ==========================================================================
// listbox (APG): one tab stop on the container, aria-activedescendant moves, options are not individually focusable.
// Single or multiple (aria-multiselectable). Typeahead, Home/End, Shift+Arrow ranges, Ctrl+A, Space toggles.

function init$10(root = document) {
  return enhance('listbox', root, '.atlas-listbox', (box) => {
    if (box.getAttribute('role') !== 'listbox') box.setAttribute('role', 'listbox');
    for (const o of box.querySelectorAll('.atlas-listbox__option')) { if (!o.hasAttribute('role')) o.setAttribute('role', 'option'); }
    if (!box.hasAttribute('tabindex')) box.tabIndex = 0;
    const multi = () => box.getAttribute('aria-multiselectable') === 'true';
    const horizontal = () => box.getAttribute('aria-orientation') === 'horizontal';
    const options = () => [...box.querySelectorAll('[role="option"]')];
    const enabled = () => options().filter((o) => o.getAttribute('aria-disabled') !== 'true');
    const val = (o) => (o.dataset.value !== undefined ? o.dataset.value : o.textContent.trim());
    const locked = () => box.getAttribute('aria-disabled') === 'true' || box.getAttribute('aria-readonly') === 'true' || box.hasAttribute('disabled');
    for (const o of options()) { if (!o.id) o.id = uid('atlas-option'); if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false'); }

    const hiddenName = hook$1(box, 'name');
    const syncHidden = () => {
      if (!hiddenName) return;
      box.querySelectorAll('input[data-atlas-hidden]').forEach((h) => h.remove());
      for (const o of options().filter((x) => x.getAttribute('aria-selected') === 'true')) {
        const h = document.createElement('input');
        h.type = 'hidden'; h.name = hiddenName; h.value = val(o); h.setAttribute('data-atlas-hidden', '');
        box.appendChild(h);
      }
    };
    const selectedValues = () => options().filter((o) => o.getAttribute('aria-selected') === 'true').map(val);

    let active = null, anchor = null, buffer = '', bufTimer;
    const setActive = (o) => {
      if (active) active.removeAttribute('data-active');
      active = o;
      if (!o) { box.removeAttribute('aria-activedescendant'); return; }
      o.setAttribute('data-active', '');
      box.setAttribute('aria-activedescendant', o.id);
      o.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const announceChange = (item, selected) => {
      if (!item) return; // an empty list has nothing to announce, and reading a value off nothing throws
      syncHidden();
      emit(box, 'select', { value: val(item), item, selected });
      emit(box, 'change', { value: multi() ? selectedValues() : (selectedValues()[0] ?? '') });
    };
    const choose = (o, on) => {
      if (!o || o.getAttribute('aria-disabled') === 'true' || box.getAttribute('aria-disabled') === 'true' || box.getAttribute('aria-readonly') === 'true') return;
      if (multi()) {
        const next = on === undefined ? o.getAttribute('aria-selected') !== 'true' : on;
        o.setAttribute('aria-selected', String(next));
        announceChange(o, next);
      } else {
        for (const x of options()) x.setAttribute('aria-selected', String(x === o));
        announceChange(o, true);
      }
    };
    const move = (list, from, delta) => {
      const i = list.indexOf(from);
      return list[Math.min(list.length - 1, Math.max(0, (i < 0 ? 0 : i + delta)))];
    };
    const rangeSelect = (to) => {
      if (!to) return;
      const list = enabled();
      const [lo, hi] = [list.indexOf(anchor), list.indexOf(to)].sort((x, y) => x - y);
      list.forEach((o, i) => o.setAttribute('aria-selected', String(i >= lo && i <= hi)));
      announceChange(to, true);
    };

    const onFocus = () => {
      if (!active || !box.contains(active)) setActive(options().find((o) => o.getAttribute('aria-selected') === 'true') || enabled()[0]);
      anchor = anchor || active;
    };
    const onKey = (e) => {
      if (e.altKey || e.metaKey) return;
      const list = enabled();
      let next = null;
      const prevKey = horizontal() ? (isRtl$1(box) ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
      const nextKey = horizontal() ? (isRtl$1(box) ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
      switch (e.key) {
        case nextKey: next = move(list, active, 1); break;
        case prevKey: next = move(list, active, -1); break;
        case 'Home': next = list[0]; break;
        case 'End': next = list[list.length - 1]; break;
        case ' ': e.preventDefault(); choose(active); return;
        case 'Enter': if (!multi()) { e.preventDefault(); choose(active, true); } return;
        case 'a': case 'A':
          if (e.ctrlKey && multi()) {
            e.preventDefault();
            if (locked() || !list.length) return; // nothing enabled to select, or the list takes no input
            list.forEach((o) => o.setAttribute('aria-selected', 'true'));
            anchor = active && list.includes(active) ? active : list[0];
            announceChange(anchor, true);
            return;
          }
          break;
      }
      if (!next && e.key.length === 1 && !e.ctrlKey) {
        buffer += e.key.toLowerCase();
        clearTimeout(bufTimer); bufTimer = setTimeout(() => { buffer = ''; }, 600);
        const start = Math.max(0, list.indexOf(active) + (buffer.length === 1 ? 1 : 0));
        const ordered = list.slice(start).concat(list.slice(0, start));
        next = ordered.find((o) => o.textContent.trim().toLowerCase().startsWith(buffer));
        if (!next) return;
      }
      if (!next) return;
      e.preventDefault();
      if (multi() && e.shiftKey && (e.key === nextKey || e.key === prevKey || e.key === 'Home' || e.key === 'End')) {
        setActive(next); rangeSelect(next);
      } else {
        setActive(next); anchor = next;
      }
    };
    const onClick = (e) => {
      const o = e.target.closest('[role="option"]');
      if (!o || !box.contains(o) || o.getAttribute('aria-disabled') === 'true') return;
      setActive(o);
      if (multi() && e.shiftKey && anchor) rangeSelect(o);
      else { anchor = o; choose(o); }
    };
    box.addEventListener('focus', onFocus);
    box.addEventListener('keydown', onKey);
    box.addEventListener('click', onClick);
    syncHidden();
    return () => {
      clearTimeout(bufTimer);
      box.removeEventListener('focus', onFocus);
      box.removeEventListener('keydown', onKey);
      box.removeEventListener('click', onClick);
      box.querySelectorAll('input[data-atlas-hidden]').forEach((h) => h.remove());
      if (active) active.removeAttribute('data-active');
      box.removeAttribute('aria-activedescendant');
    };
  });
}

