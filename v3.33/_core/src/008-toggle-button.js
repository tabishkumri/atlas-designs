// ==========================================================================
// Component: toggle-button (Atlas.forms)
// ==========================================================================
// toggle-button: flips aria-pressed on click. Label never changes.

function init$18(root = document) {
  return enhance('toggle-button', root, '.atlas-toggle-button', (el) => {
    const added = !el.hasAttribute('aria-pressed');
    if (added) el.setAttribute('aria-pressed', 'false');
    const onClick = () => {
      if (isDisabled(el)) return;
      const value = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', String(value));
      emit(el, 'change', { value, source: 'toggle-button' });
    };
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('click', onClick);
      if (added) el.removeAttribute('aria-pressed');
    };
  });
}

