// ==========================================================================
// Component: field (Atlas.forms)
// ==========================================================================
// field: wires label, hint and error ids into aria-describedby, syncs aria-invalid with the error text,
// and (with data-atlas-validate; data-validate is deprecated) shows native validation messages on blur/change.

const CONTROL = 'input:not([type="hidden"]):not([type="button"]):not([type="submit"]), select, textarea, [role="combobox"], [role="listbox"], [role="slider"]';

function init$17(root = document) {
  return enhance('field', root, '.atlas-field', (field) => {
    const isFieldset = field.localName === 'fieldset';
    const controls = [...field.querySelectorAll(CONTROL)].filter((c) => !c.closest('.atlas-field__error, .atlas-field__hint'));
    const target = isFieldset ? field : controls[0];
    if (!target) return;

    const labelEl = field.querySelector('.atlas-field__label');
    if (labelEl && !isFieldset && labelEl.localName === 'label' && !labelEl.hasAttribute('for') && !target.closest('label')) {
      if (!target.id) target.id = uid('atlas-field-control');
      labelEl.setAttribute('for', target.id);
    }

    const hint = field.querySelector('.atlas-field__hint');
    let error = field.querySelector('.atlas-field__error');
    // data-atlas-validate needs an error paragraph to show the message in; add one when the markup has none.
    if (!error && !isFieldset && hasHook$1(field, 'validate')) {
      error = document.createElement('p');
      error.className = 'atlas-field__error';
      error.hidden = true;
      field.appendChild(error);
    }
    const counter = field.querySelector('.atlas-field__counter');
    for (const part of [hint, error]) if (part && !part.id) part.id = uid('atlas-field-part');
    if (hint) describe(target, hint.id);

    const syncError = () => {
      if (!error) return;
      const shown = !error.hidden && error.textContent.trim() !== '';
      describe(target, error.id, shown);
      if (isFieldset) return;
      if (shown) target.setAttribute('aria-invalid', 'true');
      else if (target.getAttribute('aria-invalid') === 'true') target.removeAttribute('aria-invalid');
    };
    syncError();
    let mo;
    if (error && typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(syncError);
      mo.observe(error, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
    }
    if (counter) {
      if (!counter.id) counter.id = uid('atlas-field-part');
      // Counter text is read on demand (aria-describedby on focus), not announced per keystroke. A counter the
      // textarea enhancer marks aria-hidden is dropped from the description, so only join it while it is exposed.
      describe(target, counter.id, !counter.hasAttribute('aria-hidden'));
    }

    const cleanups = [() => mo && mo.disconnect()];
    if (hasHook$1(field, 'validate') && error && !isFieldset) {
      let said = '';
      const validate = () => {
        const ok = target.validity ? target.validity.valid : true; // not checkValidity(): it would re-fire 'invalid'
        const message = ok ? '' : (hook$1(field, 'error-message') || target.validationMessage);
        error.textContent = message;
        error.hidden = ok;
        syncError();
        // Announce a message that appears on blur, once per message, so it is heard without moving focus back.
        if (message && message !== said) announce(message);
        said = message;
      };
      const onInvalid = (e) => { e.preventDefault(); validate(); };
      target.addEventListener('blur', validate);
      target.addEventListener('change', validate);
      target.addEventListener('invalid', onInvalid);
      cleanups.push(() => {
        target.removeEventListener('blur', validate);
        target.removeEventListener('change', validate);
        target.removeEventListener('invalid', onInvalid);
      });
    }
    return all$1(...cleanups);
  });
}

