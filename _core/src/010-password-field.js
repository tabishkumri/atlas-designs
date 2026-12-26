// ==========================================================================
// Component: password-field (Atlas.forms)
// ==========================================================================
// password-field: show/hide toggle. Label stays "Show password"; aria-pressed carries the state. Paste is never blocked.

function init$16(root = document) {
  return enhance('password-field', root, '.atlas-password-field', (host) => {
    const input = host.querySelector('.atlas-password-field__input, input[type="password"], input[type="text"]');
    if (!input) return;
    let toggle = host.querySelector('.atlas-password-field__toggle');
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'atlas-password-field__toggle';
      toggle.innerHTML = SVG.eye + SVG.eyeOff;
      host.appendChild(toggle);
    }
    if (!toggle.hasAttribute('aria-label') && !toggle.textContent.trim()) toggle.setAttribute('aria-label', label$2(host, 'show-password', 'Show password'));
    toggle.setAttribute('aria-pressed', String(input.type === 'text'));
    toggle.type = 'button';
    // A toggle the script created (or an authored one) follows a disabled input.
    if (input.disabled) toggle.disabled = true;

    const set = (visible) => {
      const start = input.selectionStart, end = input.selectionEnd;
      input.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(visible));
      try { input.setSelectionRange(start, end); } catch (_) { /* some types have no selection */ }
      emit(host, 'toggle', { open: visible, source: 'password-field' });
    };
    const onClick = () => set(input.type === 'password');
    // Hide again on submit so the value never lingers visible after a navigation or back button.
    const form = input.form;
    const onSubmit = () => { if (input.type === 'text') set(false); };
    toggle.addEventListener('click', onClick);
    if (form) form.addEventListener('submit', onSubmit);
    return () => {
      toggle.removeEventListener('click', onClick);
      if (form) form.removeEventListener('submit', onSubmit);
    };
  });
}

