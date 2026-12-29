// ==========================================================================
// Component: transfer-list (Atlas.extended)
// ==========================================================================
// Transfer list (dual listbox): two multi-select listboxes and buttons that move items between them.
// Progressive enhancement of <div class="atlas-transfer-list" data-atlas-transfer-list role="group"> holding two
// <ul role="listbox" data-atlas-list> elements (first = available, second = chosen) with <li role="option"> items.
// Attributes: data-atlas-name (chosen values are submitted as one hidden field each), data-disabled, data-readonly,
// data-layout="stacked" (forces the stacked layout; otherwise it follows the container width).
// Keys (listbox, APG multi-select): Arrow, Home, End, PageUp/Down move focus; Space toggles; Shift+Arrow/Shift+Space select a range;
// Ctrl+A selects all; Enter or Alt+Arrow moves the selected (or focused) items to the other list; Escape clears the selection.

const ICON_ONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_ALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l6 6-6 6M13 6l6 6-6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STACK_AT_REM = 28;

function init$a(root = document) {
  return enhance('transfer-list', root, '.atlas-transfer-list[data-atlas-transfer-list]', (el) => {
    const lists = [...el.querySelectorAll('[data-atlas-list]')];
    if (lists.length !== 2) return undefined;
    const [A, B] = lists;
    const other = (L) => (L === A ? B : A);
    const name = el.getAttribute('data-atlas-name') || '';
    const isDisabled = () => el.hasAttribute('data-disabled');
    const isReadonly = () => el.hasAttribute('data-readonly');
    const locked = () => isDisabled() || isReadonly();
    const rtl = () => getComputedStyle(el).direction === 'rtl';
    const ownStacked = !el.hasAttribute('data-stacked');

    const opts = (L) => [...L.querySelectorAll('[role="option"]')];
    const isOptOff = (o) => o.getAttribute('aria-disabled') === 'true';
    const movable = (L) => opts(L).filter((o) => !isOptOff(o));
    const sel = (L) => movable(L).filter((o) => o.getAttribute('aria-selected') === 'true');
    const val = (o) => o.getAttribute('data-atlas-value') ?? o.textContent.trim();
    const title = (L) => { const t = L.getAttribute('aria-labelledby') && document.getElementById(L.getAttribute('aria-labelledby').split(/\s+/)[0]); return t ? t.textContent.trim() : (L.getAttribute('aria-label') || ''); };

    // Original order, so an item returns to where it started.
    const order = new Map();
    const preAttr = new Map();
    [...opts(A), ...opts(B)].forEach((o, i) => {
      order.set(o, i);
      preAttr.set(o, { id: o.getAttribute('id'), selected: o.getAttribute('aria-selected') });
      if (!o.id) o.id = uid('atlas-tl-opt');
      if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
    });
    const initialChosen = opts(B).map((o) => o.id);

    const state = new Map(); // list -> { active, anchor, buffer, timer }
    for (const L of lists) state.set(L, { active: null, anchor: null, buffer: '', timer: 0 });

    // Panel chrome: count, hint, move buttons, hidden fields.
    const counts = new Map();
    const ownCounts = new Set(); // count elements this enhancer created, never ones authored in the markup
    const hints = new Map();
    for (const L of lists) {
      L.setAttribute('aria-multiselectable', 'true');
      L.setAttribute('tabindex', '0');
      if (!L.getAttribute('aria-labelledby') && !L.getAttribute('aria-label')) L.setAttribute('aria-label', label$2(el, L === A ? 'available' : 'chosen', L === A ? 'Available' : 'Chosen'));
      const panel = L.closest('.atlas-transfer-list__panel');
      const header = panel && panel.querySelector('.atlas-transfer-list__header');
      let c = header && header.querySelector('.atlas-transfer-list__count');
      if (header && !c) { c = document.createElement('span'); c.className = 'atlas-transfer-list__count'; header.appendChild(c); ownCounts.add(c); }
      counts.set(L, c);
      const h = document.createElement('span');
      h.className = 'atlas-sr-only'; h.id = uid('atlas-tl-hint');
      L.after(h); hints.set(L, h);
      const d = (L.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean); d.push(h.id);
      L.setAttribute('aria-describedby', d.join(' '));
      L.setAttribute('data-empty-text', label$2(el, 'empty', 'No items'));
    }

    let actions = el.querySelector('.atlas-transfer-list__actions');
    const ownActions = !actions;
    if (!actions) { actions = document.createElement('div'); actions.className = 'atlas-transfer-list__actions'; A.closest('.atlas-transfer-list__panel').after(actions); }
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', label$2(el, 'move', 'Move items'));
    const mk = (kind, from) => {
      const to = other(from);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atlas-icon-button';
      b.setAttribute('data-variant', 'secondary');
      b.setAttribute('data-atlas-move', kind);
      b.setAttribute('data-atlas-dir', from === A ? 'forward' : 'back');
      b.innerHTML = kind === 'all' ? ICON_ALL : ICON_ONE; // static constants
      b._from = from;
      b.setAttribute('aria-label', label$2(el, kind === 'all' ? 'move-all' : 'move-selected', kind === 'all' ? 'Move all to {list}' : 'Move selected to {list}', { list: title(to) }));
      return b;
    };
    const buttons = [mk('all', A), mk('selected', A), mk('selected', B), mk('all', B)];
    buttons.forEach((b) => actions.appendChild(b));

    const hiddenWrap = document.createElement('span');
    hiddenWrap.hidden = true;
    el.appendChild(hiddenWrap);

    const syncChrome = () => {
      for (const L of lists) {
        const all = opts(L).length;
        const n = sel(L).length;
        const c = counts.get(L);
        if (c) c.textContent = label$2(el, 'count', '{selected} of {total} selected', { selected: n, total: all });
        hints.get(L).textContent = label$2(el, 'hint', 'Space selects. Enter moves the selected items to {list}.', { list: title(other(L)) });
        if (isDisabled()) L.setAttribute('aria-disabled', 'true'); else L.removeAttribute('aria-disabled');
        if (isReadonly()) L.setAttribute('aria-readonly', 'true'); else L.removeAttribute('aria-readonly');
        L.setAttribute('tabindex', isDisabled() ? '-1' : '0');
      }
      for (const b of buttons) {
        const pool = b.getAttribute('data-atlas-move') === 'all' ? movable(b._from) : sel(b._from);
        b.setAttribute('aria-disabled', String(locked() || pool.length === 0));
      }
      hiddenWrap.replaceChildren();
      if (name) for (const o of opts(B)) {
        const h = document.createElement('input');
        h.type = 'hidden'; h.name = name; h.value = val(o); h.disabled = isDisabled();
        hiddenWrap.appendChild(h);
      }
      el.setAttribute('data-atlas-value', opts(B).map(val).join(', '));
    };

    const reveal = (L, o) => {
      const top = o.offsetTop; const bottom = top + o.offsetHeight;
      if (top < L.scrollTop) L.scrollTop = top; else if (bottom > L.scrollTop + L.clientHeight) L.scrollTop = bottom - L.clientHeight;
    };
    const setActive = (L, o, scroll = true) => {
      const s = state.get(L);
      if (s.active) s.active.removeAttribute('data-active');
      s.active = o || null;
      if (!o) { L.removeAttribute('aria-activedescendant'); return; }
      o.setAttribute('data-active', '');
      L.setAttribute('aria-activedescendant', o.id);
      if (scroll) reveal(L, o);
    };
    const ensureActive = (L) => { const s = state.get(L); if (!s.active || !s.active.isConnected || s.active.parentElement !== L) setActive(L, opts(L)[0] || null, false); };
    const choose = (o) => {
      if (isOptOff(o) || locked()) return;
      o.setAttribute('aria-selected', String(o.getAttribute('aria-selected') !== 'true'));
    };
    const range = (L, to) => {
      if (!to) return; // an empty list leaves nothing to range over
      const s = state.get(L); const list = opts(L);
      const a = list.indexOf(s.anchor || s.active); const b = list.indexOf(to);
      const [lo, hi] = a < 0 ? [b, b] : [Math.min(a, b), Math.max(a, b)];
      list.forEach((o, i) => { if (!isOptOff(o)) o.setAttribute('aria-selected', String(i >= lo && i <= hi)); });
    };

    const insertSorted = (L, o) => {
      const mine = order.get(o);
      const next = opts(L).find((x) => order.get(x) > mine);
      if (next) L.insertBefore(o, next); else L.appendChild(o);
    };

    /** Move option elements from one list to the other. Returns the number moved. */
    function transfer(from, items, source) {
      const to = other(from);
      items = items.filter((o) => o.parentElement === from && !isOptOff(o));
      if (!items.length || locked()) return 0;
      const values = items.map(val);
      if (emit(el, 'beforemove', { values, from: from === A ? 'available' : 'chosen', to: to === A ? 'available' : 'chosen', source }, { cancelable: true }).defaultPrevented) return 0;
      const list = opts(from);
      const firstIdx = Math.min(...items.map((o) => list.indexOf(o)));
      for (const o of items) { o.removeAttribute('data-active'); o.setAttribute('aria-selected', 'false'); insertSorted(to, o); }
      const remaining = opts(from);
      setActive(from, remaining[Math.min(firstIdx, remaining.length - 1)] || null, document.activeElement === from);
      state.get(from).anchor = state.get(from).active;
      setActive(to, items[0], false);
      state.get(to).anchor = items[0];
      syncChrome();
      emit(el, 'move', { values, to: to === A ? 'available' : 'chosen', source });
      emit(el, 'change', { values: opts(B).map(val), available: opts(A).map(val), moved: values, source });
      el.dispatchEvent(new Event('change', { bubbles: true }));
      announce(items.length === 1
        ? label$2(el, 'moved-one', '{item} moved to {list}', { item: items[0].textContent.trim(), list: title(to) })
        : label$2(el, 'moved-many', '{count} items moved to {list}', { count: items.length, list: title(to) }));
      return items.length;
    }
    const moveSelected = (L, source) => {
      const chosen = sel(L);
      const s = state.get(L);
      return transfer(L, chosen.length ? chosen : (s.active && !isOptOff(s.active) ? [s.active] : []), source);
    };

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };

    for (const L of lists) {
      on(L, 'focus', () => { ensureActive(L); const a = state.get(L).active; if (a) reveal(L, a); });
      on(L, 'keydown', (e) => {
        if (e.isComposing || isDisabled()) return;
        const s = state.get(L);
        const list = opts(L);
        ensureActive(L);
        const cur = Math.max(0, list.indexOf(s.active));
        const go = (i) => {
          const o = list[Math.min(list.length - 1, Math.max(0, i))];
          if (!o) return;
          if (e.shiftKey && !e.ctrlKey && !e.metaKey) range(L, o);
          else if (!e.ctrlKey && !e.metaKey) s.anchor = o;
          setActive(L, o);
          syncChrome();
        };
        const page = Math.max(1, Math.floor(L.clientHeight / (list[0] ? list[0].offsetHeight || 1 : 1)) - 1);
        const k = e.key;
        if (e.altKey && !e.ctrlKey && !e.metaKey) {
          const fwd = L === A;
          const towardOther = k === (fwd ? 'ArrowDown' : 'ArrowUp') || k === (fwd === !rtl() ? 'ArrowRight' : 'ArrowLeft');
          if (towardOther) { e.preventDefault(); moveSelected(L, 'keyboard'); }
          return;
        }
        if (k === 'ArrowDown') { e.preventDefault(); go(cur + 1); }
        else if (k === 'ArrowUp') { e.preventDefault(); go(cur - 1); }
        else if (k === 'Home') { e.preventDefault(); go(0); if (e.shiftKey && (e.ctrlKey || e.metaKey)) range(L, list[0]); }
        else if (k === 'End') { e.preventDefault(); go(list.length - 1); if (e.shiftKey && (e.ctrlKey || e.metaKey)) range(L, list[list.length - 1]); }
        else if (k === 'PageDown') { e.preventDefault(); go(cur + page); }
        else if (k === 'PageUp') { e.preventDefault(); go(cur - page); }
        else if (k === ' ') {
          e.preventDefault();
          if (!s.active || locked()) return;
          if (e.shiftKey) range(L, s.active); else { choose(s.active); s.anchor = s.active; }
          syncChrome();
        } else if ((k === 'a' || k === 'A') && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          if (locked()) return;
          const all = movable(L);
          if (!all.length) return; // nothing to select, and nothing to announce
          const every = all.every((o) => o.getAttribute('aria-selected') === 'true');
          all.forEach((o) => o.setAttribute('aria-selected', String(!every)));
          syncChrome();
        } else if (k === 'Enter') {
          e.preventDefault();
          moveSelected(L, 'keyboard');
        } else if (k === 'Escape') {
          if (!locked() && sel(L).length) { e.preventDefault(); e.stopPropagation(); list.forEach((o) => o.setAttribute('aria-selected', 'false')); syncChrome(); }
        } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          clearTimeout(s.timer); s.buffer += k.toLowerCase(); s.timer = setTimeout(() => { s.buffer = ''; }, 600);
          const from = s.buffer.length > 1 ? cur : cur + 1;
          const ordered = [...list.slice(from), ...list.slice(0, from)];
          const hit = ordered.find((o) => o.textContent.trim().toLowerCase().startsWith(s.buffer));
          if (hit) { s.anchor = hit; setActive(L, hit); }
        }
      });
      on(L, 'click', (e) => {
        const o = e.target.closest('[role="option"]');
        if (!o || o.parentElement !== L || isDisabled()) return;
        const s = state.get(L);
        L.focus({ preventScroll: true });
        if (!locked()) { if (e.shiftKey) range(L, o); else { choose(o); s.anchor = o; } }
        setActive(L, o);
        syncChrome();
      });
      on(L, 'dblclick', (e) => {
        const o = e.target.closest('[role="option"]');
        if (o && o.parentElement === L) transfer(L, [o], 'pointer');
      });
    }
    on(actions, 'click', (e) => {
      const b = e.target.closest('button[data-atlas-move]');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      const kind = b.getAttribute('data-atlas-move');
      if (kind === 'all') transfer(b._from, movable(b._from), 'pointer'); else transfer(b._from, sel(b._from), 'pointer');
    });

    const form = el.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { api.value = initialChosen.map((id) => val(document.getElementById(id))); }));
    const mo = new MutationObserver(syncChrome);
    mo.observe(el, { attributes: true, attributeFilter: ['data-disabled', 'data-readonly'] });

    let ro;
    if (!el.hasAttribute('data-layout') && ownStacked && typeof ResizeObserver !== 'undefined') {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      let roRaf = 0;
      ro = new ResizeObserver(() => {
        if (roRaf) return;
        roRaf = requestAnimationFrame(() => { roRaf = 0; const w = el.getBoundingClientRect().width; if (!w) return; const want = w < STACK_AT_REM * rem; if (el.hasAttribute('data-stacked') !== want) el.toggleAttribute('data-stacked', want); });
      });
      ro.observe(el);
    }

    const api = {
      get values() { return opts(B).map(val); },
      get available() { return opts(A).map(val); },
      get selected() { return [...sel(A), ...sel(B)].map(val); },
      set value(vs) {
        const want = new Set(vs.map(String));
        for (const o of [...opts(A), ...opts(B)].sort((x, y) => order.get(x) - order.get(y))) { o.setAttribute('aria-selected', 'false'); insertSorted(want.has(val(o)) ? B : A, o); }
        for (const L of lists) { state.get(L).active = null; ensureActive(L); }
        syncChrome();
      },
      get value() { return opts(B).map(val); },
      move(vs, to = 'chosen') {
        const from = to === 'chosen' ? A : B; const want = new Set(vs.map(String));
        return transfer(from, opts(from).filter((o) => want.has(val(o))), 'api');
      },
      moveAll(to = 'chosen') { const from = to === 'chosen' ? A : B; return transfer(from, movable(from), 'api'); },
    };
    el.atlasTransferList = api;
    for (const L of lists) ensureActive(L);
    syncChrome();
    return () => {
      off.forEach((f) => f());
      for (const L of lists) clearTimeout(state.get(L).timer);
      mo.disconnect();
      if (ro) { ro.disconnect(); if (roRaf) cancelAnimationFrame(roRaf); }
      hiddenWrap.remove();
      if (ownActions) actions.remove(); else buttons.forEach((b) => b.remove());
      for (const L of lists) {
        hints.get(L).remove();
        const countEl = counts.get(L);
        if (countEl && ownCounts.has(countEl)) countEl.remove();
        ['aria-activedescendant', 'aria-multiselectable', 'tabindex', 'aria-disabled', 'aria-readonly', 'data-empty-text'].forEach((a) => L.removeAttribute(a));
        const d = (L.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && !x.startsWith('atlas-tl-hint'));
        if (d.length) L.setAttribute('aria-describedby', d.join(' ')); else L.removeAttribute('aria-describedby');
      }
      if (ownStacked) el.removeAttribute('data-stacked');
      for (const [o, a] of preAttr) {
        o.removeAttribute('data-active');
        if (a.id === null) o.removeAttribute('id'); else o.setAttribute('id', a.id);
        if (a.selected === null) o.removeAttribute('aria-selected'); else o.setAttribute('aria-selected', a.selected);
      }
      el.removeAttribute('data-atlas-value');
      delete el.atlasTransferList;
    };
  });
}

