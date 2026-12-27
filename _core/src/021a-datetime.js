// ==========================================================================
// Component: datetime (Atlas.forms)
// ==========================================================================
// atlas-datetime: progressive enhancement of .atlas-datetime (a date field and a time field as one group).
// Server markup keeps native input[type=date] and input[type=time]. With the script, the date input is
// wrapped in <atlas-date-picker>, so the picker opens the Atlas calendar dialog (typed entry and the APG
// grid in the Atlas calendar UI) instead of the browser's native date popup. The time input stays native.

function init$dt(root = document) {
  return enhance('datetime', root, '.atlas-datetime', (el) => {
    if (typeof customElements === 'undefined' || !customElements.get('atlas-date-picker')) return undefined;
    const date = el.querySelector('.atlas-datetime__fields input[type="date"]');
    if (!date) return undefined;

    const parent = date.parentNode;
    const next = date.nextSibling;
    const orig = {
      className: date.className,
      type: date.getAttribute('type'),
      name: date.getAttribute('name'),
      placeholder: date.getAttribute('placeholder'),
      autocomplete: date.getAttribute('autocomplete'),
      inputmode: date.getAttribute('inputmode'),
      dir: date.getAttribute('dir'),
      min: date.getAttribute('min'),
      max: date.getAttribute('max'),
      value: date.value,
    };

    const wrap = document.createElement('atlas-date-picker');
    wrap.className = 'atlas-datetime__field';
    if (date.hasAttribute('disabled')) wrap.setAttribute('disabled', '');
    if (orig.min !== null) wrap.setAttribute('min', orig.min);
    if (orig.max !== null) wrap.setAttribute('max', orig.max);
    date.classList.remove('atlas-text-field', 'atlas-datetime__field');
    wrap.appendChild(date);
    parent.insertBefore(wrap, next);

    return () => {
      const current = wrap.value || orig.value;
      if (wrap.parentNode) wrap.parentNode.insertBefore(date, wrap);
      wrap.remove();
      date.type = orig.type || 'date';
      date.className = orig.className;
      for (const k of ['name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'min', 'max']) {
        if (orig[k] === null) date.removeAttribute(k); else date.setAttribute(k, orig[k]);
      }
      date.value = current;
    };
  });
}
