// ==========================================================================
// Headless primitives: behaviour separated from styling (Atlas.headless)
// ==========================================================================
// Behaviour-only controllers for plain semantic HTML: state, ARIA and keyboard, with no class, no
// inline style and no motion logic (reduced motion stays with CSS). mount(el, options) returns a
// controller with a live state snapshot and destroy(); mounting the same kind twice on one element
// returns the same controller. Every controller emits Atlas events (atlas:<name>, CustomEvent,
// bubbling and composed) from the element it controls.

const HL_FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])',
  'textarea:not([disabled])', 'summary', '[tabindex]:not([tabindex="-1"])', '[contenteditable="true"]',
].join(',');

const hlMounts = new WeakMap();

function hlClaim(el, kind, create) {
  let m = hlMounts.get(el);
  if (m && m[kind]) return m[kind];
  const ctrl = create();
  if (!m) { m = {}; hlMounts.set(el, m); }
  m[kind] = ctrl;
  return ctrl;
}

function hlRelease(el, kind) {
  const m = hlMounts.get(el);
  if (m) delete m[kind];
}

function hlWires() {
  const fns = [];
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    const off = () => target.removeEventListener(type, fn, opts);
    fns.push(off);
    return off;
  };
  const run = () => { while (fns.length) { const fn = fns.pop(); try { fn(); } catch (e) { /* already gone */ } } };
  return { listen, run };
}

function hlVisible(el) {
  if (!el || !el.getClientRects || !el.getClientRects().length) return false;
  if (el.closest('[hidden],[inert]')) return false;
  const view = el.ownerDocument && el.ownerDocument.defaultView;
  if (view && view.getComputedStyle(el).visibility === 'hidden') return false;
  return true;
}

/** Focusable descendants of root in DOM order, skipping disabled, hidden and inert elements. */
function headlessFocusables(root) {
  if (!root || !root.querySelectorAll) return [];
  return [...root.querySelectorAll(HL_FOCUSABLE)].filter((el) => !el.hasAttribute('disabled') && !el.closest('[hidden],[inert]') && hlVisible(el));
}

function hlFocus(el) {
  if (!el || typeof el.focus !== 'function') return false;
  try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { return false; } }
  return document.activeElement === el;
}

function hlLabel(el) {
  return String(el.getAttribute('data-atlas-label') || el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
}

function hlValueOf(el) {
  return el.getAttribute('data-atlas-value') ?? el.getAttribute('data-value') ?? hlLabel(el);
}

function hlResolveEl(ref) {
  if (!ref) return null;
  if (typeof ref !== 'string') return ref;
  return ref[0] === '#' ? document.getElementById(ref.slice(1)) : document.querySelector(ref);
}

function hlMatches(list, from, buffer) {
  const n = list.length;
  for (let k = 0; k < n; k += 1) {
    const i = ((from + k) % n + n) % n;
    if (hlLabel(list[i]).toLowerCase().startsWith(buffer)) return i;
  }
  return -1;
}

/** Trap keyboard focus inside container: Tab and Shift+Tab wrap, Escape goes to onEscape, focus is restored on deactivate. */
function headlessFocusTrap(container, options = {}) {
  if (!container) return null;
  return hlClaim(container, 'focusTrap', () => {
    const o = options || {};
    const wires = hlWires();
    const state = { active: false, returnTo: null };
    let addedTabIndex = false;
    let offKey = null;

    const keydown = (e) => {
      if (!state.active) return;
      if (e.key === 'Escape') {
        if (typeof o.onEscape === 'function' && o.onEscape(e) !== false) e.preventDefault();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = headlessFocusables(container);
      if (!list.length) {
        e.preventDefault();
        if (!container.hasAttribute('tabindex')) { container.setAttribute('tabindex', '-1'); addedTabIndex = true; }
        hlFocus(container);
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const cur = document.activeElement;
      if (e.shiftKey) {
        if (cur === first || !container.contains(cur)) { e.preventDefault(); hlFocus(last); }
      } else if (cur === last || !container.contains(cur)) {
        e.preventDefault();
        hlFocus(first);
      }
    };

    const activate = (opts = {}) => {
      if (state.active) return api;
      state.active = true;
      const back = opts.returnTo || document.activeElement;
      state.returnTo = back && back !== document.body ? back : null;
      offKey = wires.listen(document, 'keydown', keydown, true);
      const target = opts.initialFocus || hlResolveEl(o.initialFocus) || container.querySelector('[autofocus]') || headlessFocusables(container)[0] || container;
      if (target === container && !container.hasAttribute('tabindex')) { container.setAttribute('tabindex', '-1'); addedTabIndex = true; }
      hlFocus(target);
      return api;
    };

    const deactivate = ({ restoreFocus = true } = {}) => {
      if (!state.active) return api;
      state.active = false;
      if (offKey) { offKey(); offKey = null; }
      const back = state.returnTo;
      state.returnTo = null;
      if (restoreFocus && back && back.isConnected) hlFocus(back);
      return api;
    };

    const destroy = () => {
      if (state.active) deactivate({ restoreFocus: true });
      wires.run();
      if (addedTabIndex) container.removeAttribute('tabindex');
      addedTabIndex = false;
      hlRelease(container, 'focusTrap');
    };

    const api = {
      activate,
      deactivate,
      destroy,
      get state() { return { active: state.active, returnTo: state.returnTo }; },
    };
    return api;
  });
}

/** Dialog controller: role=dialog, aria-modal, focus trap, Escape to close and focus returned to the trigger. */
function headlessDialog(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'dialog', () => {
    const o = { modal: true, closeOnEscape: true, ...(options || {}) };
    const wires = hlWires();
    const state = { open: !el.hidden, reason: '' };
    let addedTabIndex = false;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    if (o.modal && !el.hasAttribute('aria-modal')) el.setAttribute('aria-modal', 'true');
    if (o.labelledBy && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-labelledby', o.labelledBy);
    if (o.label && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', o.label);
    if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); addedTabIndex = true; }
    if (!el.id) el.id = uid('hl-dialog');
    if (o.open === true) el.hidden = false;
    if (o.open === false) el.hidden = true;
    state.open = !el.hidden;
    const trigger = hlResolveEl(o.trigger);
    if (trigger) {
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', el.id);
      trigger.setAttribute('aria-expanded', String(state.open));
    }
    const trap = headlessFocusTrap(el);

    const open = () => {
      if (state.open) return api;
      state.open = true;
      state.reason = '';
      el.hidden = false;
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      trap.activate({ returnTo: trigger || null });
      emit(el, 'open', { source: trigger ? trigger.id || null : null });
      return api;
    };

    const close = (reason = 'programmatic') => {
      if (!state.open) return api;
      state.open = false;
      state.reason = reason;
      el.hidden = true;
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      trap.deactivate({ restoreFocus: true });
      emit(el, 'close', { reason, source: trigger ? trigger.id || null : null });
      return api;
    };

    const toggle = () => (state.open ? close('toggle') : open());

    if (o.closeOnEscape) {
      wires.listen(el, 'keydown', (e) => {
        if (e.key === 'Escape' && state.open) { e.preventDefault(); e.stopPropagation(); close('escape'); }
      });
    }
    if (o.backdrop) {
      const backdrop = hlResolveEl(o.backdrop);
      if (backdrop) wires.listen(backdrop, 'click', () => { if (state.open) close('outside'); });
    }
    if (trigger) wires.listen(trigger, 'click', () => { toggle(); });

    const destroy = () => {
      trap.destroy();
      wires.run();
      if (addedTabIndex) el.removeAttribute('tabindex');
      addedTabIndex = false;
      hlRelease(el, 'dialog');
    };

    const api = {
      open,
      close,
      toggle,
      destroy,
      get state() { return { open: state.open, reason: state.reason }; },
    };
    if (state.open) trap.activate({ returnTo: trigger || null });
    return api;
  });
}

/** Menu controller: roving tabindex, arrow keys, Home/End, typeahead, Enter/Space to pick, Escape to close. */
function headlessMenu(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'menu', () => {
    const o = { closeOnSelect: true, typeahead: true, ...(options || {}) };
    const wires = hlWires();
    const state = { open: !el.hidden, active: 0 };
    let buffer = '';
    let bufferAt = 0;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'menu');
    if (!el.id) el.id = uid('hl-menu');
    if (o.open === true) el.hidden = false;
    if (o.open === false) el.hidden = true;
    state.open = !el.hidden;
    const trigger = hlResolveEl(o.trigger);

    const items = () => {
      let list = [...el.querySelectorAll('[role^="menuitem"]')];
      if (!list.length) {
        list = [...el.children].filter((c) => c.nodeType === 1);
        list.forEach((c) => c.setAttribute('role', 'menuitem'));
      }
      return list.filter((it) => !it.hidden && it.getAttribute('aria-disabled') !== 'true' && !it.hasAttribute('disabled'));
    };

    const setTab = (list, at) => list.forEach((it, i) => it.setAttribute('tabindex', i === at ? '0' : '-1'));

    const focusAt = (idx, opts = {}) => {
      const list = items();
      if (!list.length) { state.active = 0; return null; }
      const i = ((idx % list.length) + list.length) % list.length;
      state.active = i;
      setTab(list, i);
      if (opts.focus !== false) hlFocus(list[i]);
      return list[i];
    };

    {
      const list = items();
      const initial = list.findIndex((it) => it.getAttribute('tabindex') === '0');
      state.active = initial >= 0 ? initial : 0;
      if (list.length) setTab(list, state.active);
    }

    const open = (opts = {}) => {
      if (state.open) return api;
      state.open = true;
      el.hidden = false;
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      const list = items();
      if (list.length) {
        const at = typeof opts.focus === 'number' ? opts.focus : opts.focus === 'last' ? list.length - 1 : Math.min(state.active, list.length - 1);
        focusAt(at);
      }
      emit(el, 'open', { source: trigger ? trigger.id || null : null });
      return api;
    };

    const close = (reason = 'programmatic', opts = {}) => {
      if (!state.open) return api;
      state.open = false;
      buffer = '';
      bufferAt = 0;
      el.hidden = true;
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (opts.restoreFocus !== false && trigger) hlFocus(trigger);
      emit(el, 'close', { reason, source: trigger ? trigger.id || null : null });
      return api;
    };

    const toggle = () => (state.open ? close('toggle') : open());

    if (trigger) {
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-controls', el.id);
      trigger.setAttribute('aria-expanded', String(state.open));
      wires.listen(trigger, 'click', () => { toggle(); });
    }

    wires.listen(el, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      const list = items();
      const count = list.length;
      const key = e.key;
      if (key === 'Escape') { if (state.open) { e.preventDefault(); e.stopPropagation(); close('escape'); } return; }
      if (key === 'Tab') { if (state.open) close('tab', { restoreFocus: false }); return; }
      if (!count) return;
      const cur = list.indexOf(document.activeElement);
      if (key === 'ArrowDown') { e.preventDefault(); buffer = ''; focusAt(cur < 0 ? 0 : cur + 1); return; }
      if (key === 'ArrowUp') { e.preventDefault(); buffer = ''; focusAt(cur < 0 ? count - 1 : cur - 1); return; }
      if (key === 'Home') { e.preventDefault(); buffer = ''; focusAt(0); return; }
      if (key === 'End') { e.preventDefault(); buffer = ''; focusAt(count - 1); return; }
      if (key === 'Enter' || key === ' ') {
        if (cur >= 0) { e.preventDefault(); list[cur].click(); }
        return;
      }
      if (o.typeahead && !e.altKey && key.length === 1 && key !== ' ') {
        const now = Date.now();
        if (!bufferAt || now - bufferAt > 700) buffer = '';
        buffer += key.toLowerCase();
        bufferAt = now;
        const from = buffer.length > 1 ? Math.max(cur, 0) : (cur < 0 ? 0 : (cur + 1) % count);
        const hit = hlMatches(list, from, buffer);
        if (hit >= 0) { e.preventDefault(); focusAt(hit); }
      }
    });

    wires.listen(el, 'click', (e) => {
      const item = e.target && e.target.closest ? e.target.closest('[role^="menuitem"]') : null;
      if (!item || !el.contains(item)) return;
      if (item.getAttribute('aria-disabled') === 'true' || item.hasAttribute('disabled')) return;
      const list = items();
      emit(el, 'select', { value: hlValueOf(item), index: list.indexOf(item), text: hlLabel(item), item });
      if (o.closeOnSelect) close('select', { restoreFocus: true });
    });

    const destroy = () => {
      wires.run();
      hlRelease(el, 'menu');
    };

    const api = {
      open,
      close,
      toggle,
      focusItem: (index) => { focusAt(index); return api; },
      destroy,
      get state() { return { open: state.open, active: state.active, count: items().length }; },
    };
    return api;
  });
}

/** Tabs controller: role=tablist/tab/tabpanel, aria-selected, roving tabindex and arrow keys with wrap. */
function headlessTabs(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'tabs', () => {
    const o = { orientation: 'horizontal', ...(options || {}) };
    const wires = hlWires();
    if (!el.hasAttribute('role')) el.setAttribute('role', 'tablist');
    if (o.orientation === 'vertical' && !el.hasAttribute('aria-orientation')) el.setAttribute('aria-orientation', 'vertical');
    if (!el.querySelector('[role="tab"]')) [...el.children].filter((c) => c.nodeType === 1).forEach((c) => c.setAttribute('role', 'tab'));
    const tabs = () => [...el.querySelectorAll('[role="tab"]')].filter((t) => !t.hidden);
    const panelFor = (tab, i) => {
      const id = tab.getAttribute('aria-controls');
      if (id) { const p = document.getElementById(id); if (p) return p; }
      const list = o.panels ? (typeof o.panels === 'string' ? [...document.querySelectorAll(o.panels)] : [...o.panels]) : [];
      const p = list[i] || null;
      if (p) {
        if (!p.id) p.id = uid('hl-panel');
        if (!tab.hasAttribute('aria-controls')) tab.setAttribute('aria-controls', p.id);
      }
      return p;
    };
    const state = { selected: -1 };

    const applySelection = (i, { focus = false, emit: shouldEmit = true } = {}) => {
      const list = tabs();
      if (!list.length) return -1;
      let idx = typeof i === 'string' ? list.findIndex((t) => t.id === i) : Number(i);
      if (!Number.isFinite(idx) || idx < 0) idx = 0;
      idx = ((Math.trunc(idx) % list.length) + list.length) % list.length;
      const next = list[idx];
      list.forEach((tab, k) => {
        const on = k === idx;
        tab.setAttribute('aria-selected', String(on));
        tab.setAttribute('tabindex', on ? '0' : '-1');
        const panel = panelFor(tab, k);
        if (panel) panel.hidden = !on;
      });
      const changed = state.selected !== idx;
      state.selected = idx;
      if (focus) hlFocus(next);
      if (shouldEmit && changed) emit(el, 'change', { index: idx, id: next.id || null, value: hlValueOf(next) });
      return idx;
    };

    {
      const list = tabs();
      list.forEach((t, i) => {
        if (!t.id) t.id = uid('hl-tab');
        const panel = panelFor(t, i);
        if (panel) {
          panel.setAttribute('role', 'tabpanel');
          if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', t.id);
        }
      });
      let initial = list.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      if (o.selected !== undefined) initial = o.selected;
      applySelection(initial, { emit: false });
    }

    wires.listen(el, 'keydown', (e) => {
      const list = tabs();
      const count = list.length;
      if (!count) return;
      const cur = list.indexOf(document.activeElement);
      const horiz = o.orientation !== 'vertical';
      const nextKey = horiz ? 'ArrowRight' : 'ArrowDown';
      const prevKey = horiz ? 'ArrowLeft' : 'ArrowUp';
      let target = -1;
      if (e.key === nextKey) target = cur < 0 ? 0 : (cur + 1) % count;
      else if (e.key === prevKey) target = cur < 0 ? count - 1 : (cur - 1 + count) % count;
      else if (e.key === 'Home') target = 0;
      else if (e.key === 'End') target = count - 1;
      else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); applySelection(cur, { focus: true }); return; }
      if (target < 0) return;
      e.preventDefault();
      applySelection(target, { focus: true });
    });

    wires.listen(el, 'click', (e) => {
      const tab = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!tab || !el.contains(tab)) return;
      const idx = tabs().indexOf(tab);
      if (idx >= 0) applySelection(idx, { focus: true });
    });

    const destroy = () => {
      wires.run();
      hlRelease(el, 'tabs');
    };

    const api = {
      select: (i, opts) => { applySelection(i, opts); return api; },
      destroy,
      get state() { return { selected: state.selected, count: tabs().length }; },
    };
    return api;
  });
}

/** Listbox controller: role=listbox/option, aria-activedescendant, aria-selected, arrow keys, typeahead, Enter/Space to select. */
function headlessListbox(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'listbox', () => {
    const o = { multiple: false, ...(options || {}) };
    const wires = hlWires();
    const state = { active: 0, selected: [] };
    let buffer = '';
    let bufferAt = 0;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'listbox');
    if (o.multiple && !el.hasAttribute('aria-multiselectable')) el.setAttribute('aria-multiselectable', 'true');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');

    const optionsList = () => {
      let list = [...el.querySelectorAll('[role="option"]')];
      if (!list.length) {
        list = [...el.children].filter((c) => c.nodeType === 1);
        list.forEach((c) => c.setAttribute('role', 'option'));
      }
      list.forEach((op) => {
        if (!op.id) op.id = uid('hl-option');
        if (!op.hasAttribute('tabindex')) op.setAttribute('tabindex', '-1');
      });
      return list;
    };

    let list = optionsList();
    state.selected = list.map((op, i) => (op.getAttribute('aria-selected') === 'true' ? i : -1)).filter((i) => i >= 0);
    if (!o.multiple && !state.selected.length && typeof o.selected === 'number') state.selected = [o.selected];
    state.active = state.selected.length ? state.selected[0] : 0;

    const paint = () => {
      list = optionsList();
      list.forEach((op, i) => op.setAttribute('aria-selected', state.selected.indexOf(i) >= 0 ? 'true' : 'false'));
      const act = list[state.active];
      if (act) el.setAttribute('aria-activedescendant', act.id);
      else el.removeAttribute('aria-activedescendant');
    };

    const move = (delta) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      state.active = ((Math.max(state.active, 0) + delta) % n + n) % n;
      paint();
    };

    const setActive = (idx) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      state.active = ((idx % n) + n) % n;
      paint();
    };

    const selectIndex = (idx, { emit: shouldEmit = true } = {}) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      buffer = '';
      bufferAt = 0;
      const i = ((idx % n) + n) % n;
      state.active = i;
      if (o.multiple) {
        const at = state.selected.indexOf(i);
        if (at >= 0) state.selected.splice(at, 1);
        else state.selected.push(i);
      } else {
        state.selected = [i];
      }
      paint();
      if (shouldEmit) emit(el, 'select', { index: i, value: hlValueOf(list[i]), selected: state.selected.slice() });
    };

    wires.listen(el, 'keydown', (e) => {
      list = optionsList();
      const n = list.length;
      if (!n) return;
      const key = e.key;
      if (key === 'ArrowDown') { e.preventDefault(); buffer = ''; move(1); return; }
      if (key === 'ArrowUp') { e.preventDefault(); buffer = ''; move(-1); return; }
      if (key === 'Home') { e.preventDefault(); buffer = ''; setActive(0); return; }
      if (key === 'End') { e.preventDefault(); buffer = ''; setActive(n - 1); return; }
      if (key === 'Enter' || key === ' ') { e.preventDefault(); selectIndex(state.active); return; }
      if (!e.altKey && !e.ctrlKey && !e.metaKey && key.length === 1 && key !== ' ') {
        const now = Date.now();
        if (!bufferAt || now - bufferAt > 700) buffer = '';
        buffer += key.toLowerCase();
        bufferAt = now;
        const from = buffer.length > 1 ? Math.max(state.active, 0) : (state.active + 1) % n;
        const hit = hlMatches(list, from, buffer);
        if (hit >= 0) { e.preventDefault(); setActive(hit); }
      }
    });

    wires.listen(el, 'click', (e) => {
      const op = e.target && e.target.closest ? e.target.closest('[role="option"]') : null;
      if (!op || !el.contains(op)) return;
      const idx = optionsList().indexOf(op);
      if (idx >= 0) selectIndex(idx);
    });

    const destroy = () => {
      wires.run();
      hlRelease(el, 'listbox');
    };

    const api = {
      move: (delta) => { move(delta); return api; },
      setActive: (index) => { setActive(index); return api; },
      select: (index, opts) => { selectIndex(index, opts); return api; },
      destroy,
      get state() {
        list = optionsList();
        const act = list[state.active];
        return { active: state.active, selected: state.selected.slice(), value: act ? hlValueOf(act) : null };
      },
    };
    paint();
    return api;
  });
}

/** Combobox controller on an input and its listbox: filtering, aria-activedescendant, keyboard and value selection. */
function headlessCombobox(input, options = {}) {
  if (!input) return null;
  const pre = options || {};
  const listEl = hlResolveEl(pre.listbox) || (() => {
    const c = input.getAttribute('aria-controls');
    return c ? document.getElementById(c) : null;
  })();
  if (!listEl) return null;
  return hlClaim(input, 'combobox', () => {
    const o = { ...pre };
    const wires = hlWires();
    const state = { open: false, active: -1, value: input.value || '' };
    if (!input.hasAttribute('role')) input.setAttribute('role', 'combobox');
    if (!input.hasAttribute('aria-autocomplete')) input.setAttribute('aria-autocomplete', 'list');
    if (!listEl.hasAttribute('role')) listEl.setAttribute('role', 'listbox');
    if (!listEl.id) listEl.id = uid('hl-listbox');
    input.setAttribute('aria-controls', listEl.id);

    const optionsList = () => {
      let list = [...listEl.querySelectorAll('[role="option"]')];
      if (!list.length) {
        list = [...listEl.children].filter((c) => c.nodeType === 1);
        list.forEach((c) => c.setAttribute('role', 'option'));
      }
      list.forEach((op) => {
        if (!op.id) op.id = uid('hl-option');
        if (!op.hasAttribute('aria-selected')) op.setAttribute('aria-selected', 'false');
      });
      return list;
    };

    let all = optionsList();
    const visible = () => all.filter((op) => !op.hidden);

    const paintActive = () => {
      const act = state.active >= 0 ? all[state.active] : null;
      if (act && !act.hidden) input.setAttribute('aria-activedescendant', act.id);
      else input.removeAttribute('aria-activedescendant');
    };

    if (o.open === true) listEl.hidden = false;
    else listEl.hidden = true;
    state.open = !listEl.hidden;
    input.setAttribute('aria-expanded', String(state.open));

    const open = () => {
      if (state.open) return api;
      state.open = true;
      listEl.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (!String(input.value || '').trim()) {
        all = optionsList();
        all.forEach((op) => { op.hidden = false; });
      }
      emit(input, 'open', { source: input.id || null });
      return api;
    };

    const close = (reason = 'programmatic') => {
      if (!state.open) return api;
      state.open = false;
      listEl.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      state.active = -1;
      input.removeAttribute('aria-activedescendant');
      emit(input, 'close', { reason, source: input.id || null });
      return api;
    };

    const filter = () => {
      all = optionsList();
      const q = String(input.value || '').trim().toLowerCase();
      all.forEach((op) => {
        const label = hlLabel(op).toLowerCase();
        const val = String(op.getAttribute('data-atlas-value') ?? op.getAttribute('data-value') ?? '').toLowerCase();
        op.hidden = !!q && !label.includes(q) && !val.includes(q);
      });
    };

    const move = (delta) => {
      all = optionsList();
      const vis = visible();
      if (!vis.length) { state.active = -1; paintActive(); return; }
      const cur = state.active >= 0 ? all[state.active] : null;
      let i = cur ? vis.indexOf(cur) : -1;
      i = i < 0 ? (delta > 0 ? 0 : vis.length - 1) : (i + delta + vis.length) % vis.length;
      state.active = all.indexOf(vis[i]);
      paintActive();
    };

    const choose = (idx) => {
      all = optionsList();
      const op = all[idx];
      if (!op) return api;
      const value = hlValueOf(op);
      const label = hlLabel(op);
      state.active = idx;
      state.value = value;
      input.value = label;
      all.forEach((x, i) => x.setAttribute('aria-selected', i === idx ? 'true' : 'false'));
      close('select');
      emit(input, 'select', { index: idx, value, text: label, item: op });
      emit(input, 'change', { value });
      hlFocus(input);
      return api;
    };

    wires.listen(input, 'input', () => {
      state.value = input.value;
      filter();
      if (!state.open) open();
      const vis = visible();
      state.active = vis.length ? all.indexOf(vis[0]) : -1;
      paintActive();
    });

    wires.listen(input, 'keydown', (e) => {
      if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); open(); move(1); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!state.open) open(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (!state.open) open(); move(-1); }
      else if (e.key === 'Enter') {
        if (state.open) {
          const act = state.active >= 0 ? all[state.active] : null;
          if (act && !act.hidden) { e.preventDefault(); choose(state.active); }
        }
      } else if (e.key === 'Escape') {
        if (state.open) { e.preventDefault(); e.stopPropagation(); close('escape'); }
      } else if (e.key === 'Home' && state.open) {
        e.preventDefault();
        const vis = visible();
        if (vis.length) { state.active = all.indexOf(vis[0]); paintActive(); }
      } else if (e.key === 'End' && state.open) {
        e.preventDefault();
        const vis = visible();
        if (vis.length) { state.active = all.indexOf(vis[vis.length - 1]); paintActive(); }
      } else if (e.key === 'Tab') {
        if (state.open) close('tab');
      }
    });

    wires.listen(listEl, 'click', (e) => {
      const op = e.target && e.target.closest ? e.target.closest('[role="option"]') : null;
      if (!op || !listEl.contains(op)) return;
      const idx = all.indexOf(op);
      if (idx >= 0) choose(idx);
    });

    const destroy = () => {
      wires.run();
      hlRelease(input, 'combobox');
    };

    const api = {
      open,
      close,
      select: (index) => choose(index),
      destroy,
      get state() { return { open: state.open, active: state.active, visible: visible().length, value: state.value }; },
    };
    return api;
  });
}

/** Switch and checkbox state controller: role=switch/checkbox with aria-checked, or a native checkbox. */
function headlessToggle(el, options = {}) {
  if (!el) return null;
  return hlClaim(el, 'toggle', () => {
    const o = { ...(options || {}) };
    const wires = hlWires();
    const native = String(el.tagName).toUpperCase() === 'INPUT' && String(el.getAttribute('type') || el.type || '').toLowerCase() === 'checkbox';
    const state = { checked: native ? !!el.checked : el.getAttribute('aria-checked') === 'true' };
    if (!native) {
      if (!el.hasAttribute('role')) el.setAttribute('role', o.role || 'switch');
      el.setAttribute('aria-checked', String(state.checked));
      const tag = String(el.tagName).toUpperCase();
      if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY' && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    }
    const disabled = () => (native ? !!el.disabled : el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled'));
    const paint = () => { if (!native) el.setAttribute('aria-checked', String(state.checked)); };

    const set = (next, opts = {}) => {
      const v = !!next;
      const changed = state.checked !== v;
      state.checked = v;
      if (native) el.checked = v;
      paint();
      if (changed && opts.silent !== true) emit(el, 'change', { checked: v, value: v });
      return api;
    };

    const toggle = () => set(!state.checked);

    if (native) {
      wires.listen(el, 'change', () => {
        if (state.checked !== el.checked) {
          state.checked = !!el.checked;
          paint();
          emit(el, 'change', { checked: state.checked, value: state.checked });
        }
      });
    } else {
      wires.listen(el, 'click', (e) => {
        if (disabled()) { e.preventDefault(); return; }
        toggle();
      });
      const tag = String(el.tagName).toUpperCase();
      if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') {
        wires.listen(el, 'keydown', (e) => {
          if (e.key !== ' ' && e.key !== 'Spacebar' && e.key !== 'Enter') return;
          if (disabled()) return;
          e.preventDefault();
          toggle();
        });
      }
    }

    const destroy = () => {
      wires.run();
      hlRelease(el, 'toggle');
    };

    const api = {
      set,
      toggle,
      destroy,
      get state() { return { checked: state.checked }; },
    };
    return api;
  });
}

/** Tooltip trigger controller: role=tooltip, hidden toggling, aria-describedby while shown, Escape to hide. */
function headlessTooltip(trigger, options = {}) {
  if (!trigger) return null;
  return hlClaim(trigger, 'tooltip', () => {
    const o = { ...(options || {}) };
    const wires = hlWires();
    let tip = hlResolveEl(o.tooltip);
    if (!tip) {
      const d = trigger.getAttribute('aria-describedby');
      if (d) tip = document.getElementById(d.split(/\s+/)[0]);
    }
    if (!tip) {
      const stub = {
        show() { return stub; },
        hide() { return stub; },
        destroy() { hlRelease(trigger, 'tooltip'); },
        get state() { return { open: false, reason: '', id: null }; },
      };
      return stub;
    }
    if (!tip.hasAttribute('role')) tip.setAttribute('role', 'tooltip');
    if (!tip.id) tip.id = uid('hl-tooltip');
    const baseDescribed = trigger.getAttribute('aria-describedby');
    const state = { open: false, reason: '' };
    tip.hidden = true;

    const show = () => {
      if (state.open) return api;
      state.open = true;
      state.reason = '';
      tip.hidden = false;
      const ids = (baseDescribed || '').split(/\s+/).filter(Boolean);
      if (!ids.includes(tip.id)) {
        ids.push(tip.id);
        trigger.setAttribute('aria-describedby', ids.join(' '));
      }
      emit(tip, 'open', { source: trigger.id || null });
      return api;
    };

    const hide = (reason = 'blur') => {
      if (!state.open) return api;
      state.open = false;
      state.reason = reason;
      tip.hidden = true;
      if (baseDescribed === null || baseDescribed === '') trigger.removeAttribute('aria-describedby');
      else trigger.setAttribute('aria-describedby', baseDescribed);
      emit(tip, 'close', { reason, source: trigger.id || null });
      return api;
    };

    wires.listen(trigger, 'mouseenter', show);
    wires.listen(trigger, 'mouseleave', () => hide('pointer'));
    wires.listen(trigger, 'focusin', show);
    wires.listen(trigger, 'focusout', () => hide('blur'));
    wires.listen(document, 'keydown', (e) => { if (e.key === 'Escape' && state.open) { e.preventDefault(); hide('escape'); } });

    const destroy = () => {
      if (state.open) hide('destroy');
      wires.run();
      hlRelease(trigger, 'tooltip');
    };

    const api = {
      show,
      hide,
      destroy,
      get state() { return { open: state.open, reason: state.reason, id: tip.id }; },
    };
    return api;
  });
}

// The public shape. Each name is mount(el, options) -> controller { ...methods, state, destroy() }.
const headless = {
  focusables: headlessFocusables,
  focusTrap: headlessFocusTrap,
  dialog: headlessDialog,
  menu: headlessMenu,
  tabs: headlessTabs,
  listbox: headlessListbox,
  combobox: headlessCombobox,
  toggle: headlessToggle,
  tooltip: headlessTooltip,
};
