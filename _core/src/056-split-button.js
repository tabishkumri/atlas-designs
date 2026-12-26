// ==========================================================================
// Component: split-button (Atlas.extended)
// ==========================================================================
// Split button: primary action + menu button. The menu is the Atlas menu (overlays group, popover + roving focus + positioner); this file only
// wires the pair: copies data-variant / data-size to both buttons, sets the menu button's ARIA, opens the menu with Alt+ArrowDown from the action,
// and (data-atlas-remember) turns the last chosen menu item into the primary action.

function init$q(root = document) {
  return enhance('split-button', root, '.atlas-split-button[data-atlas-split-button]', (el) => {
    const action = el.querySelector('.atlas-split-button__action');
    const toggle = el.querySelector('.atlas-split-button__toggle');
    if (!action || !toggle) return undefined;
    for (const b of [action, toggle]) {
      b.classList.add('atlas-button');
      for (const k of ['data-variant', 'data-size']) if (el.hasAttribute(k) && !b.hasAttribute(k)) b.setAttribute(k, el.getAttribute(k));
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    toggle.setAttribute('aria-haspopup', 'menu');
    if (!toggle.hasAttribute('aria-expanded')) toggle.setAttribute('aria-expanded', 'false');
    const menu = (toggle.getAttribute('aria-controls') && document.getElementById(toggle.getAttribute('aria-controls'))) || el.querySelector('[role="menu"]');
    if (menu) {
      if (!menu.id) menu.id = uid('atlas-split-menu');
      if (!toggle.hasAttribute('aria-controls')) toggle.setAttribute('aria-controls', menu.id);
      if (!toggle.hasAttribute('popovertarget') && menu.hasAttribute('popover')) toggle.setAttribute('popovertarget', menu.id);
      if (!menu.hasAttribute('data-atlas-align')) menu.setAttribute('data-atlas-align', 'end');
    }

    const onKey = (e) => {
      if (e.key === 'ArrowDown' && e.altKey && !toggle.disabled && toggle.getAttribute('aria-expanded') !== 'true') { e.preventDefault(); toggle.click(); }
    };
    action.addEventListener('keydown', onKey);
    const onSelect = (e) => {
      const d = e.detail || {};
      if (!el.hasAttribute('data-atlas-remember') || !d.item || d.checked !== undefined) return;
      const text = d.item.querySelector('.atlas-menu__label')?.textContent.trim() || d.item.textContent.trim();
      const labelEl = action.querySelector('.atlas-button__label');
      if (labelEl) labelEl.textContent = text;
      else if (action.querySelector('svg')) {
        for (const n of [...action.childNodes]) if (n.nodeType === 3) n.remove();
        action.appendChild(document.createTextNode(text));
      } else action.textContent = text;
      const v = hook$1(d.item, 'value');
      if (v !== null) action.setAttribute('data-atlas-value', v); else action.removeAttribute('data-atlas-value');
      emit(el, 'change', { value: v ?? text, label: text });
    };
    menu?.addEventListener('atlas:select', onSelect);
    const onAction = () => emit(el, 'action', { value: hook$1(action, 'value') ?? action.textContent.trim() });
    action.addEventListener('click', onAction);
    return () => {
      action.removeEventListener('keydown', onKey);
      action.removeEventListener('click', onAction);
      menu?.removeEventListener('atlas:select', onSelect);
    };
  });
}

