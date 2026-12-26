// ==========================================================================
// Component: rating (Atlas.extended)
// ==========================================================================
// Rating enhancer. The radio group works without JavaScript; this adds read-only, aria-disabled and invalid sync, clearing and events.
// <div class="atlas-rating" data-atlas-rating [data-atlas-clearable] [data-readonly] [data-invalid]> inside a <fieldset> or div role=radiogroup. Value is the checked radio's value.

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' ', 'PageUp', 'PageDown']);

function init$r(root = document) {
  return enhance('rating', root, '.atlas-rating[data-atlas-rating]', (el) => {
    const inputs = () => [...el.querySelectorAll('input[type="radio"]')];
    const readonly = () => el.hasAttribute('data-readonly');
    const clearable = () => el.hasAttribute('data-atlas-clearable');
    const locked = () => readonly() || el.getAttribute('aria-disabled') === 'true';
    const checked = () => inputs().find((i) => i.checked) || null;
    let was = null; // radio that was checked when the pointer went down
    let lastValue = checked()?.value ?? '';

    // The group is the fieldset or role=radiogroup that holds the rating; a bare root becomes its own radio group.
    const touched = []; // [node, attribute, previous value], restored in reverse on teardown
    const setAttr = (node, name, value) => {
      const prev = node.getAttribute(name);
      if (prev === value) return;
      touched.push([node, name, prev]);
      if (value === null) node.removeAttribute(name); else node.setAttribute(name, value);
    };
    const invalidMarked = new Set(); // radios this enhancer gave aria-invalid, taken back when data-invalid goes
    const syncState = () => {
      const group = el.closest('fieldset, [role="radiogroup"]') || el;
      if (group.tagName === 'FIELDSET' || group === el) setAttr(group, 'role', 'radiogroup');
      setAttr(group, 'aria-readonly', readonly() ? 'true' : null);
      const invalid = el.hasAttribute('data-invalid');
      for (const i of inputs()) {
        if (invalid) {
          if (!i.hasAttribute('aria-invalid')) { i.setAttribute('aria-invalid', 'true'); invalidMarked.add(i); }
        } else if (invalidMarked.has(i)) {
          i.removeAttribute('aria-invalid'); invalidMarked.delete(i);
        }
      }
    };
    syncState();
    const stateObserver = new MutationObserver(syncState);
    stateObserver.observe(el, { attributes: true, attributeFilter: ['data-readonly', 'aria-disabled', 'data-invalid'] });

    // One change path for pointer, keyboard and the API: set the radios, fire the native events, then atlas:change.
    function commit(input, source) {
      const prevRadio = checked();
      const prev = prevRadio?.value ?? '';
      for (const i of inputs()) i.checked = i === input;
      const v = input ? input.value : '';
      if (v === prev) return;
      lastValue = v;
      const target = input || prevRadio;
      if (target) {
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
      emit(el, 'change', { value: v, source });
    }
    function sync(source) {
      const v = checked()?.value ?? '';
      if (v === lastValue) return;
      lastValue = v;
      emit(el, 'change', { value: v, source });
    }
    const onPointerDown = (e) => { was = e.target.closest('label, input') ? checked() : null; };
    const onClick = (e) => {
      const target = e.target.closest('input[type="radio"], label');
      if (!target) return;
      if (locked()) { e.preventDefault(); return; }
      const input = target.matches('input') ? target : (target.control || null);
      if (!input) return;
      // Clicking the checked star again clears the rating. Act on the radio's own click (a label click re-dispatches one),
      // so the value is cleared synchronously and nothing re-checks it afterwards.
      if (clearable() && was && input === was && target.matches('input') && input.checked) {
        was = null; commit(null, 'pointer');
      }
    };
    const onChange = (e) => { if (e.target.matches('input[type="radio"]')) sync('input'); };
    const onKeyDown = (e) => {
      if (!e.target.matches('input[type="radio"]')) return;
      if (locked() && ARROWS.has(e.key)) { e.preventDefault(); return; }
      if (clearable() && !locked() && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); const c = checked(); if (c) commit(null, 'keyboard'); }
    };
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('keydown', onKeyDown);
    el.atlasRating = {
      get value() { return checked()?.value ?? ''; },
      set value(v) { commit(inputs().find((i) => i.value === String(v)) || null, 'api'); },
    };
    return () => {
      stateObserver.disconnect();
      for (const i of invalidMarked) i.removeAttribute('aria-invalid');
      invalidMarked.clear();
      for (let n = touched.length - 1; n >= 0; n -= 1) {
        const [node, name, prev] = touched[n];
        if (prev === null) node.removeAttribute(name); else node.setAttribute(name, prev);
      }
      touched.length = 0;
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('click', onClick);
      el.removeEventListener('change', onChange);
      el.removeEventListener('keydown', onKeyDown);
      delete el.atlasRating;
    };
  });
}
