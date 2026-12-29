// ==========================================================================
// Component: filter-bar (Atlas.extended)
// ==========================================================================
// Filter bar enhancer: chips with remove, an add-filter menu (the Atlas menu), clear all, and live announcements.
// <div class="atlas-filter-bar" data-atlas-filter-bar role="group" aria-label="Filters">
//   <ul class="atlas-filter-bar__list"><li class="atlas-tag atlas-filter-bar__chip" data-atlas-field="status" data-atlas-value="open">..</li></ul>
//   <button class="atlas-filter-bar__add" aria-haspopup="menu" aria-controls="menu-id">..</button> <div class="atlas-menu" id="menu-id" role="menu">
//     <button class="atlas-menu__item" role="menuitem" data-atlas-field="status" data-atlas-value="open">Status: Open</button> ..</div>
//   <button class="atlas-filter-bar__clear">Clear all</button> <p class="atlas-filter-bar__empty">No filters applied</p></div>

function init$c(root = document) {
  return enhance('filter-bar', root, '.atlas-filter-bar[data-atlas-filter-bar]', (el) => {
    const list = el.querySelector('.atlas-filter-bar__list');
    const add = el.querySelector('.atlas-filter-bar__add');
    const clear = el.querySelector('.atlas-filter-bar__clear');
    const empty = el.querySelector('.atlas-filter-bar__empty');
    if (!list) return undefined;
    const menu = add?.getAttribute('aria-controls') ? document.getElementById(add.getAttribute('aria-controls')) : null;
    const options = menu ? [...menu.querySelectorAll('[role="menuitem"]')] : [];
    const field = (n) => hook$1(n, 'field') ?? '';
    const value = (n) => hook$1(n, 'value') ?? '';
    const chips = () => [...list.querySelectorAll('.atlas-filter-bar__chip')];
    const textOf = (chip) => chip.querySelector('.atlas-tag__label')?.textContent.trim() || '';
    const same = (a, b) => field(a) === field(b) && value(a) === value(b);

    function removeButton(chip) {
      let b = chip.querySelector('.atlas-tag__remove');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-tag__remove';
        b.innerHTML = SVG.x;
        chip.append(b);
      }
      b.setAttribute('aria-label', label$2(el, 'remove', 'Remove filter: {name}', { name: textOf(chip) }));
      return b;
    }
    chips().forEach(removeButton);
    // A chip rendered without a matching menu option gets one, so removing the chip offers the option again.
    if (menu) {
      const proto = options[0];
      const made = chips().filter((c) => !options.some((o) => same(c, o))).map((c) => {
        const o = document.createElement('button');
        o.type = 'button';
        o.className = proto ? proto.className : 'atlas-menu__item';
        o.setAttribute('role', 'menuitem');
        o.setAttribute('data-atlas-field', field(c));
        o.setAttribute('data-atlas-value', value(c));
        o.textContent = textOf(c);
        return o;
      });
      options.unshift(...made);
    }

    const state = () => chips().map((c) => ({ field: field(c), value: value(c), label: textOf(c) }));

    function sync() {
      const n = chips().length;
      const active = chips();
      // Menu options that are already applied leave the menu; the rest keep their original order.
      if (menu) menu.append(...options.filter((o) => !active.some((c) => same(c, o))));
      options.forEach((o) => { if (active.some((c) => same(c, o))) o.remove(); });
      list.hidden = n === 0;
      if (empty) empty.hidden = n > 0;
      if (clear) clear.hidden = n === 0;
      if (add && menu) add.hidden = !options.some((o) => o.isConnected);
      el.setAttribute('data-count', String(n));
    }

    function focusAfter(preferred) {
      const target = preferred && preferred.isConnected && !preferred.hidden ? preferred : (add && !add.hidden ? add : clear && !clear.hidden ? clear : el);
      if (target === el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      target.focus();
    }

    function addChip(f, v, text) {
      if (chips().some((c) => field(c) === f && value(c) === v)) return null;
      const li = document.createElement('li');
      li.className = 'atlas-tag atlas-filter-bar__chip';
      li.setAttribute('data-atlas-field', f);
      li.setAttribute('data-atlas-value', v);
      const span = document.createElement('span');
      span.className = 'atlas-tag__label';
      span.textContent = text;
      li.append(span);
      removeButton(li);
      if (el.hasAttribute('data-tone')) li.setAttribute('data-tone', el.getAttribute('data-tone'));
      list.append(li);
      return li;
    }

    const count = () => chips().length;
    function change(action, detail) {
      sync();
      emit(el, 'change', { action, filters: state(), ...detail });
    }

    function add_(f, v, text, source = 'api') {
      const chip = addChip(f, v, text);
      if (!chip) return false;
      change('add', { field: f, value: v, source });
      announce(label$2(el, 'added', 'Filter added: {name}. {count} active.', { name: text, count: count() }));
      // The chosen item left the menu while it was focused: put focus back on Add filter (or Clear all when Add leaves).
      if (source === 'menu') setTimeout(() => { const a = document.activeElement; if (!a || a === document.body || menu?.contains(a)) focusAfter(add); }, 0);
      return true;
    }
    function remove_(chip, source = 'api', refocus = false) {
      const all = chips();
      const i = all.indexOf(chip);
      if (i < 0) return;
      const neighbour = all[i + 1] || all[i - 1];
      const name = textOf(chip);
      const f = field(chip), v = value(chip);
      chip.remove();
      change('remove', { field: f, value: v, source });
      announce(count() ? label$2(el, 'removed', 'Filter removed: {name}. {count} active.', { name, count: count() }) : label$2(el, 'removed-last', 'Filter removed: {name}. No filters active.', { name }));
      if (refocus) focusAfter(neighbour ? neighbour.querySelector('.atlas-tag__remove') : null);
    }
    function clear_(source = 'api', refocus = false) {
      const n = count();
      if (!n) return;
      chips().forEach((c) => c.remove());
      change('clear', { source });
      announce(label$2(el, 'cleared', 'All filters cleared. No filters active.'));
      if (refocus) focusAfter(add);
    }

    const onClick = (e) => {
      const rm = e.target.closest('.atlas-tag__remove');
      if (rm && list.contains(rm)) { if (!rm.disabled) remove_(rm.closest('.atlas-filter-bar__chip'), e.detail === 0 ? 'keyboard' : 'pointer', true); return; }
      if (clear && e.target.closest('.atlas-filter-bar__clear') === clear && !clear.disabled) clear_(e.detail === 0 ? 'keyboard' : 'pointer', true);
    };
    el.addEventListener('click', onClick);
    const onSelect = (e) => {
      const item = e.detail?.item;
      if (!item) return;
      add_(field(item), value(item), item.textContent.trim(), 'menu');
    };
    menu?.addEventListener('atlas:select', onSelect);
    sync();

    el.atlasFilterBar = {
      get filters() { return state(); },
      add: (f, v, text) => add_(String(f), String(v), text ?? `${f}: ${v}`),
      remove(f, v) { const c = chips().find((x) => field(x) === String(f) && value(x) === String(v)); if (c) remove_(c); },
      clear: () => clear_(),
    };
    return () => {
      el.removeEventListener('click', onClick);
      menu?.removeEventListener('atlas:select', onSelect);
      delete el.atlasFilterBar;
    };
  });
}

