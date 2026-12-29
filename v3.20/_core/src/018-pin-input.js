// ==========================================================================
// Component: pin-input (Atlas.forms)
// ==========================================================================
// pin-input (OTP): single input or split inputs (data-split). Paste always allowed (3.3.8), digits only by default.

function init$_(root = document) {
  return enhance('pin-input', root, '.atlas-pin-input', (host) => {
    const split = hasHook$1(host, 'split');
    const wanted = Number(hook$1(host, 'length') || 6);
    const length = [4, 5, 6, 8].includes(wanted) ? wanted : 6;
    // A malformed pattern falls back to digits instead of throwing and stopping every later form component.
    let pattern;
    try { pattern = new RegExp(hook$1(host, 'pattern') || '[0-9]', 'g'); }
    catch (_) { pattern = new RegExp('[0-9]', 'g'); }
    const digitsOnly = pattern.source === '[0-9]';
    const clean = (s) => (s.match(pattern) || []).join('');
    const hiddenName = hook$1(host, 'name');
    let hidden = null;
    if (hiddenName) {
      hidden = document.createElement('input');
      hidden.type = 'hidden'; hidden.name = hiddenName;
      host.appendChild(hidden);
    }
    const done = (value) => {
      if (hidden) hidden.value = value;
      const complete = length > 0 && value.length === length;
      if (complete) host.setAttribute('data-atlas-complete', ''); else host.removeAttribute('data-atlas-complete');
      emit(host, 'change', { value, complete });
    };

    if (!split) {
      const input = host.querySelector('.atlas-pin-input__input, input');
      if (!input) return;
      input.maxLength = length;
      if (!input.hasAttribute('autocomplete')) input.setAttribute('autocomplete', 'one-time-code');
      if (!input.hasAttribute('inputmode') && digitsOnly) input.setAttribute('inputmode', 'numeric');
      const onInput = () => {
        const v = clean(input.value).slice(0, length);
        if (v !== input.value) input.value = v;
        done(v);
      };
      input.addEventListener('input', onInput);
      return () => input.removeEventListener('input', onInput);
    }

    // Split mode
    const digits = [...host.querySelectorAll('.atlas-pin-input__digit')];
    digits.forEach((d, i) => {
      d.maxLength = 1;
      if (!d.hasAttribute('inputmode') && digitsOnly) d.setAttribute('inputmode', 'numeric');
      d.setAttribute('autocomplete', i === 0 ? 'one-time-code' : 'off');
      if (!d.hasAttribute('aria-label')) d.setAttribute('aria-label', label$2(host, 'digit', 'Digit {n} of {total}', { n: i + 1, total: length }));
    });
    const value = () => digits.map((d) => d.value).join('');
    const fill = (start, text) => {
      const chars = clean(text);
      for (let k = start; k < digits.length; k += 1) digits[k].value = '';
      chars.split('').slice(0, digits.length - start).forEach((c, k) => { digits[start + k].value = c; });
      const last = Math.min(start + chars.length, digits.length - 1);
      if (chars.length) digits[last].focus();
      done(value());
    };
    const onInput = (e) => {
      const d = e.target, i = digits.indexOf(d);
      if (i < 0) return;
      const raw = d.value;
      d.value = '';
      if (raw.length > 1) { fill(i, raw); return; } // autofill delivered the whole code into one box
      const c = clean(raw);
      d.value = c;
      if (c && digits[i + 1]) digits[i + 1].focus();
      done(value());
    };
    const onKey = (e) => {
      const d = e.target, i = digits.indexOf(d);
      if (i < 0) return;
      if (e.key === 'ArrowLeft' && digits[i - 1]) { e.preventDefault(); digits[i - 1].focus(); } // container is direction:ltr
      else if (e.key === 'ArrowRight' && digits[i + 1]) { e.preventDefault(); digits[i + 1].focus(); }
      else if (e.key === 'Backspace' && d.value === '' && digits[i - 1]) { e.preventDefault(); digits[i - 1].value = ''; digits[i - 1].focus(); done(value()); }
    };
    const onPaste = (e) => {
      const i = digits.indexOf(e.target);
      if (i < 0) return;
      e.preventDefault();
      fill(i, (e.clipboardData || window.clipboardData).getData('text'));
    };
    const onFocus = (e) => { if (digits.includes(e.target)) e.target.select(); };
    host.addEventListener('input', onInput);
    host.addEventListener('keydown', onKey);
    host.addEventListener('paste', onPaste);
    host.addEventListener('focusin', onFocus);
    return () => {
      host.removeEventListener('input', onInput); host.removeEventListener('keydown', onKey);
      host.removeEventListener('paste', onPaste); host.removeEventListener('focusin', onFocus);
    };
  });
}

