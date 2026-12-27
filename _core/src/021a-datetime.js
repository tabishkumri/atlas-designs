// ==========================================================================
// Component: datetime (Atlas.forms)
// ==========================================================================
// atlas-datetime: progressive enhancement of .atlas-datetime (a date field and a time field as one group).
// Server markup keeps native input[type=date] and input[type=time]. With the script, the date input is
// wrapped in <atlas-date-picker>, so the picker opens the Atlas calendar dialog (typed entry and the APG
// grid in the Atlas calendar UI) instead of the browser's native date popup, and the time input is wrapped
// in the Atlas time picker (listbox variant), so it opens the Atlas scrollable time list instead of the
// browser's native time dropdown. Both keep typed entry.

function init$dt(root = document) {
  return enhance('datetime', root, '.atlas-datetime', (el) => {
    if (typeof customElements === 'undefined' || !customElements.get('atlas-date-picker')) return undefined;
    const date = el.querySelector('.atlas-datetime__fields input[type="date"]');
    const time = el.querySelector('.atlas-datetime__fields input[type="time"]');
    if (!date && !time) return undefined;
    const undo = [];

    if (date) {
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
      undo.push(() => {
        const current = wrap.value || orig.value;
        if (wrap.parentNode) wrap.parentNode.insertBefore(date, wrap);
        wrap.remove();
        date.type = orig.type || 'date';
        date.className = orig.className;
        for (const k of ['name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'min', 'max']) {
          if (orig[k] === null) date.removeAttribute(k); else date.setAttribute(k, orig[k]);
        }
        date.value = current;
      });
    }

    if (time) {
      const parent = time.parentNode;
      const next = time.nextSibling;
      const orig = {
        className: time.className,
        type: time.getAttribute('type'),
        name: time.getAttribute('name'),
        placeholder: time.getAttribute('placeholder'),
        autocomplete: time.getAttribute('autocomplete'),
        inputmode: time.getAttribute('inputmode'),
        dir: time.getAttribute('dir'),
        min: time.getAttribute('min'),
        max: time.getAttribute('max'),
        value: time.value,
      };
      const wrap = document.createElement('div');
      wrap.className = 'atlas-time-picker atlas-datetime__field';
      wrap.setAttribute('data-variant', 'listbox');
      wrap.setAttribute('data-atlas-time-picker', '');
      if (orig.min) wrap.setAttribute('data-atlas-min', orig.min);
      if (orig.max) wrap.setAttribute('data-atlas-max', orig.max);
      if (orig.value) wrap.setAttribute('data-atlas-value', orig.value);
      time.classList.remove('atlas-text-field', 'atlas-datetime__field');
      wrap.appendChild(time);
      parent.insertBefore(wrap, next);
      undo.push(() => {
        if (wrap.parentNode) wrap.parentNode.insertBefore(time, wrap);
        wrap.remove();
        time.type = orig.type || 'time';
        time.className = orig.className;
        for (const k of ['name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'min', 'max']) {
          if (orig[k] === null) time.removeAttribute(k); else time.setAttribute(k, orig[k]);
        }
        time.value = orig.value;
      });
    }

    return () => undo.forEach((fn) => fn());
  });
}
