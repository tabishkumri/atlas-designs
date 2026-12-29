// ==========================================================================
// Component: checkbox (Atlas.forms)
// ==========================================================================
// checkbox: indeterminate from [data-indeterminate]; optional select-all parent via data-atlas-all="<css selector of children>".

function init$12(root = document) {
  return enhance('checkbox', root, 'input.atlas-checkbox__input[type="checkbox"]', (box) => {
    if (hasHook$1(box, 'indeterminate')) box.indeterminate = true;
    const clear = () => { if (box.indeterminate && !box.hasAttribute('data-atlas-all')) { box.indeterminate = false; box.removeAttribute('data-indeterminate'); box.removeAttribute('data-atlas-indeterminate'); } };
    box.addEventListener('change', clear);
    const cleanups = [() => box.removeEventListener('change', clear)];

    const sel = box.getAttribute('data-atlas-all');
    if (sel) {
      const scope = box.closest('form, fieldset, [data-atlas-scope]') || document;
      const kids = () => [...scope.querySelectorAll(sel)].filter((k) => k !== box);
      const sync = () => {
        const list = kids().filter((k) => !k.disabled);
        const n = list.filter((k) => k.checked).length;
        box.checked = list.length > 0 && n === list.length;
        box.indeterminate = n > 0 && n < list.length;
      };
      const onParent = () => {
        for (const k of kids()) if (!k.disabled && k.checked !== box.checked) { k.checked = box.checked; k.dispatchEvent(new Event('change', { bubbles: true })); }
        box.indeterminate = false;
        emit(box, 'change', { value: box.checked, source: 'select-all' });
      };
      const onKid = (e) => { if (e.target !== box && e.target.matches && e.target.matches(sel)) sync(); };
      box.addEventListener('change', onParent);
      scope.addEventListener('change', onKid);
      sync();
      cleanups.push(() => { box.removeEventListener('change', onParent); scope.removeEventListener('change', onKid); });
    }
    return () => cleanups.forEach((f) => f());
  });
}

