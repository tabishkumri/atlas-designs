// ==========================================================================
// Component: error-summary (Atlas.forms)
// ==========================================================================
// error-summary: focuses the heading when shown, moves focus to the field from each link, and (data-form="<form id>")
// validates on submit (data-atlas-form; data-form deprecated), filling the list from each field's error text or native validation message.

function focusTarget(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  // A fieldset or wrapper is not focusable: go to its first control.
  const target = el.matches('input, select, textarea, button, [tabindex], [role="combobox"]') ? el : el.querySelector('input:not([type="hidden"]), select, textarea, [role="combobox"]');
  const field = target || el;
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: 'center' });
  return true;
}

function init$Z(root = document) {
  return enhance('error-summary', root, '.atlas-error-summary', (box) => {
    const title = box.querySelector('.atlas-error-summary__title');
    if (title && !title.hasAttribute('tabindex')) title.tabIndex = -1;
    const list = box.querySelector('.atlas-error-summary__list');

    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || !box.contains(a)) return;
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      if (focusTarget(id)) e.preventDefault();
    };
    box.addEventListener('click', onClick);
    const cleanups = [() => box.removeEventListener('click', onClick)];

    const formId = hook$1(box, 'form');
    const form = formId ? document.getElementById(formId) : null;
    if (form) {
      form.noValidate = true; // we show our own messages; server validation still applies
      const onSubmit = (e) => {
        const items = [];
        const seenRadios = new Set();
        for (const c of form.elements) {
          if (!c.willValidate || c.checkValidity()) {
            const f = c.closest && c.closest('.atlas-field');
            if (f && c.checkValidity && c.checkValidity()) { const er = f.querySelector('.atlas-field__error'); if (er && hasHook$1(f, 'validate')) { er.hidden = true; er.textContent = ''; } }
            continue;
          }
          c.setAttribute('aria-invalid', 'true');
          // A radio group is one choice: one error row for the group, linking to its first radio.
          if (c.type === 'radio' && c.name) {
            if (seenRadios.has(c.name)) continue;
            seenRadios.add(c.name);
          }
          const f = c.closest('.atlas-field');
          const er = f && f.querySelector('.atlas-field__error');
          const msg = (f && hook$1(f, 'error-message')) || c.validationMessage;
          if (er) { er.textContent = msg; er.hidden = false; }
          if (!c.id) c.id = uid('atlas-control');
          let lab = (f && f.querySelector('.atlas-field__label')) || (c.labels && c.labels[0]);
          if (c.type === 'radio') { const fs = c.closest('fieldset'); const lg = fs && fs.querySelector('legend'); if (lg) lab = lg; }
          items.push({ id: c.id, label: lab ? lab.textContent.replace(/\*|\(.*?\)/g, '').trim() : c.name, message: msg });
        }
        if (!items.length) { box.hidden = true; return; }
        e.preventDefault();
        if (title) {
          const plural = new Intl.PluralRules(lang(box)).select(items.length) === 'one' ? 'one' : 'other';
          title.textContent = plural === 'one'
            ? label$2(box, 'title-one', 'There is 1 problem', { n: items.length })
            : label$2(box, 'title-other', 'There are {n} problems', { n: items.length });
        }
        if (list) {
          list.replaceChildren(...items.map((it) => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.className = 'atlas-error-summary__link';
            a.href = `#${it.id}`;
            a.textContent = `${it.label}: ${it.message}`;
            li.appendChild(a);
            return li;
          }));
        }
        box.hidden = false;
        (title || box).focus();
        emit(box, 'invalid', { count: items.length, items });
      };
      form.addEventListener('submit', onSubmit);
      cleanups.push(() => form.removeEventListener('submit', onSubmit));
    } else if (!box.hidden && title) {
      // Server-rendered summary shown on page load after a failed submit: focus the heading.
      queueMicrotask(() => title.focus());
    }
    return () => cleanups.forEach((f) => f());
  });
}

