// ==========================================================================
// Component: search-field (Atlas.forms)
// ==========================================================================
// search-field: clear button visibility, Escape to clear, atlas:change on clear.

function init$14(root = document) {
  return enhance('search-field', root, '.atlas-search-field', (host) => {
    const input = host.querySelector('input[type="search"], .atlas-search-field__input');
    if (!input) return;
    let clear = host.querySelector('.atlas-search-field__clear');
    let created = false;
    let named = false;
    if (!clear) {
      clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'atlas-search-field__clear';
      clear.innerHTML = SVG.x;
      host.appendChild(clear);
      created = true;
    }
    if (!clear.hasAttribute('aria-label') && !clear.textContent.trim()) {
      clear.setAttribute('aria-label', label$2(host, 'clear', 'Clear search'));
      named = true;
    }
    clear.type = 'button';

    const locked = () => input.disabled || input.readOnly;
    const sync = () => {
      clear.hidden = input.value === '';
      clear.disabled = input.disabled;
    };
    const doClear = (source) => {
      if (locked() || input.value === '') return;
      input.value = '';
      fireNative(input);
      sync();
      input.focus();
      emit(host, 'change', { value: '', source });
    };
    const onKey = (e) => { if (e.key === 'Escape' && !locked() && input.value !== '') { e.preventDefault(); doClear('escape'); } };
    const onClear = () => doClear('button');
    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
    input.addEventListener('search', sync);
    input.addEventListener('keydown', onKey);
    clear.addEventListener('click', onClear);
    sync();
    return () => {
      input.removeEventListener('input', sync);
      input.removeEventListener('change', sync);
      input.removeEventListener('search', sync);
      input.removeEventListener('keydown', onKey);
      clear.removeEventListener('click', onClear);
      if (named) clear.removeAttribute('aria-label');
      if (created) clear.remove();
    };
  });
}
