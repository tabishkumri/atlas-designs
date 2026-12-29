// ==========================================================================
// Component: inline-edit (Atlas.extended)
// ==========================================================================
// Inline edit: text that turns into an input in place. Progressive enhancement of
// <div class="atlas-inline-edit" data-atlas-inline-edit> holding a <label> (optional) and an <input> or <textarea class="atlas-inline-edit__input">.
// Without JavaScript the input is a normal always-editable field. With it, a button shows the value; click, Enter, Space or F2 starts editing.
// Enter saves (Ctrl/Cmd+Enter in a textarea), Escape cancels, focus returns to the display button.
// Attributes: data-atlas-blur (save|cancel|none, default save), data-atlas-buttons="false" (hide the save/cancel buttons),
// data-atlas-placeholder (text shown when empty), data-atlas-trim="false". Native input attributes drive validation, disabled, readonly and invalid.

const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-width="2" stroke-linecap="round"/></svg>';

function init$9(root = document) {
  return enhance('inline-edit', root, '.atlas-inline-edit[data-atlas-inline-edit]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const input = el.querySelector('.atlas-inline-edit__input, input:not([type="hidden"]), textarea');
    if (!input) return undefined;
    input.classList.add('atlas-inline-edit__input');
    const multiline = input.tagName === 'TEXTAREA';
    if (multiline) el.setAttribute('data-multiline', '');
    const lab = el.querySelector('label.atlas-inline-edit__label, label');
    if (!input.id) input.id = uid('atlas-ie');
    const autoPlaceholder = !!a('placeholder') && !input.hasAttribute('placeholder');
    if (autoPlaceholder) input.setAttribute('placeholder', a('placeholder'));

    const fieldName = () => (lab ? lab.textContent.trim() : (input.getAttribute('aria-label') || '')) || label$2(el, 'field', 'value');
    const placeholderText = () => a('placeholder') || input.getAttribute('placeholder') || label$2(el, 'empty', 'Add a value');
    const trimOn = () => a('trim') !== 'false' && !multiline;

    // Display (view) part.
    const view = document.createElement('div');
    view.className = 'atlas-inline-edit__view';
    const value = document.createElement('span');
    value.className = 'atlas-inline-edit__value';
    let display = null;
    let icon = null;
    const buildDisplay = () => {
      if (display) display.remove();
      const interactive = !input.readOnly;
      display = document.createElement(interactive ? 'button' : 'span');
      display.className = 'atlas-inline-edit__display';
      if (interactive) {
        display.type = 'button';
        display.disabled = input.disabled;
        icon = document.createElement('span');
        icon.className = 'atlas-inline-edit__icon';
        icon.innerHTML = PENCIL; // static constant
        display.append(value, icon);
      } else { display.append(value); icon = null; }
      view.appendChild(display);
    };
    // Editor part: the author's input plus save and cancel.
    const editor = document.createElement('span');
    editor.className = 'atlas-inline-edit__editor';
    editor.hidden = true;
    const hint = document.createElement('span');
    hint.className = 'atlas-sr-only';
    hint.id = uid('atlas-ie-hint');
    const mkBtn = (cls, icn, key, fb) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `atlas-icon-button atlas-inline-edit__${cls}`;
      b.setAttribute('data-variant', cls === 'save' ? 'primary' : 'secondary');
      if (el.hasAttribute('data-size')) b.setAttribute('data-size', el.getAttribute('data-size'));
      b.setAttribute('aria-label', label$2(el, key, fb, { label: fieldName() }));
      b.innerHTML = icn; // static constants
      return b;
    };
    const showButtons = a('buttons') !== 'false';
    const saveBtn = showButtons ? mkBtn('save', CHECK, 'save', 'Save {label}') : null;
    const cancelBtn = showButtons ? mkBtn('cancel', X, 'cancel', 'Cancel editing {label}') : null;
    input.before(view);
    view.after(editor);
    editor.append(input, hint);
    if (saveBtn) editor.append(saveBtn, cancelBtn);

    // Error text
    let err = el.querySelector('.atlas-field__error');
    let ownErr = false;
    if (!err) { err = document.createElement('p'); err.className = 'atlas-field__error'; err.hidden = true; el.appendChild(err); ownErr = true; }
    if (!err.id) err.id = uid('atlas-ie-error');
    const wasInvalidAtStart = input.getAttribute('aria-invalid') === 'true';
    err.hidden = !(wasInvalidAtStart && err.textContent.trim());
    const setError = (msg) => {
      err.textContent = msg || '';
      err.hidden = !msg;
      if (msg) { input.setAttribute('aria-invalid', 'true'); announce(msg); } else input.removeAttribute('aria-invalid');
      describe(input, err.id, !!msg);
      el.toggleAttribute('data-invalid', !!msg || input.getAttribute('aria-invalid') === 'true');
    };
    describe(input, hint.id, true);
    hint.textContent = label$2(el, 'hint', multiline ? 'Press Control or Command Enter to save, Escape to cancel.' : 'Press Enter to save, Escape to cancel.');

    let committed = input.value;
    let editing = false;
    const lockedNow = () => input.disabled || input.readOnly;
    const renderValue = () => {
      const empty = committed === '';
      value.textContent = empty ? placeholderText() : committed;
      el.toggleAttribute('data-empty', empty);
      if (display && display.tagName === 'BUTTON') display.setAttribute('aria-label', label$2(el, 'edit', 'Edit {label}: {value}', { label: fieldName(), value: empty ? placeholderText() : committed }));
      if (display && display.tagName !== 'BUTTON' && empty) display.removeAttribute('aria-label');
      el.toggleAttribute('data-disabled', input.disabled);
      el.toggleAttribute('data-readonly', input.readOnly);
      el.toggleAttribute('data-invalid', input.getAttribute('aria-invalid') === 'true');
    };
    const rebuild = () => { buildDisplay(); renderValue(); view.hidden = editing; };

    function exit(returnFocus) {
      editing = false;
      editor.hidden = true; view.hidden = false;
      el.removeAttribute('data-editing');
      if (returnFocus && display && display.tagName === 'BUTTON') display.focus();
    }
    function start(source = 'keyboard') {
      if (editing || lockedNow()) return;
      if (emit(el, 'beforeedit', { value: committed, source }, { cancelable: true }).defaultPrevented) return;
      editing = true;
      view.hidden = true; editor.hidden = false;
      el.setAttribute('data-editing', '');
      input.focus();
      if (multiline) input.setSelectionRange(input.value.length, input.value.length); else input.select();
      emit(el, 'edit', { value: committed, source });
    }
    function save(source = 'keyboard', returnFocus = true) {
      if (!editing) return true;
      if (trimOn()) input.value = input.value.trim();
      const v = input.value;
      if (!input.checkValidity()) {
        setError(input.validationMessage || label$2(el, 'invalid', 'Enter a valid value'));
        emit(el, 'invalid', { value: v, source });
        if (source !== 'blur') input.focus();
        return false;
      }
      if (v === committed) { setError(''); exit(returnFocus); return true; }
      if (emit(el, 'beforesave', { value: v, previous: committed, source }, { cancelable: true }).defaultPrevented) {
        if (source !== 'blur') input.focus();
        return false; // the listener explains why through atlasInlineEdit.setError()
      }
      const previous = committed;
      committed = v;
      setError('');
      renderValue();
      exit(returnFocus);
      emit(el, 'save', { value: v, previous, source });
      announce(label$2(el, 'saved', '{label} saved', { label: fieldName() }));
      return true;
    }
    function cancel(source = 'keyboard', returnFocus = true) {
      if (!editing) return;
      input.value = committed;
      setError('');
      renderValue();
      exit(returnFocus);
      emit(el, 'cancel', { value: committed, source });
      announce(label$2(el, 'cancelled', 'Edit cancelled'));
    }

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    on(view, 'click', (e) => { if (e.target.closest('button.atlas-inline-edit__display')) start(e.detail > 0 ? 'pointer' : 'keyboard'); });
    on(view, 'keydown', (e) => { if (e.key === 'F2' && e.target.closest('button.atlas-inline-edit__display')) { e.preventDefault(); start('keyboard'); } });
    if (lab) on(lab, 'click', (e) => { if (!editing && !lockedNow()) { e.preventDefault(); start('pointer'); } });
    on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel('keyboard'); return; }
      if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey) && !e.shiftKey) { e.preventDefault(); save('keyboard'); }
    });
    on(input, 'input', () => { if (input.getAttribute('aria-invalid') === 'true' && editing) setError(''); });
    on(editor, 'pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // keep focus in the input so the buttons do not trigger blur handling
    on(editor, 'click', (e) => {
      const b = e.target.closest('button');
      if (b === saveBtn) save(e.detail > 0 ? 'pointer' : 'keyboard');
      else if (b === cancelBtn) cancel(e.detail > 0 ? 'pointer' : 'keyboard');
    });
    on(editor, 'focusout', (e) => {
      if (!editing || (e.relatedTarget && editor.contains(e.relatedTarget)) || !document.hasFocus()) return;
      const blurAttr = a('blur');
      const mode = blurAttr === 'cancel' || blurAttr === 'none' ? blurAttr : 'save';
      if (mode === 'save') save('blur', false); else if (mode === 'cancel') cancel('blur', false);
    });
    const form = el.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { if (editing) exit(false); committed = input.value; setError(''); renderValue(); }));
    // A committed value that fails validation would otherwise block submit on an input hidden inside the closed editor.
    on(input, 'invalid', (e) => {
      if (editing) return;
      e.preventDefault();
      start('submit');
      if (editing) save('submit');
    });
    let lockKey = `${input.disabled}${input.readOnly}`;
    const mo = new MutationObserver(() => {
      const k = `${input.disabled}${input.readOnly}`;
      if (k === lockKey) { renderValue(); return; } // only aria-invalid changed: keep the focused button
      lockKey = k;
      if (editing && lockedNow()) exit(false);
      rebuild();
    });
    mo.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly', 'aria-invalid'] });

    rebuild();
    if (wasInvalidAtStart) el.setAttribute('data-invalid', '');
    el.atlasInlineEdit = {
      get value() { return committed; },
      set value(v) { committed = String(v); input.value = committed; renderValue(); },
      get editing() { return editing; },
      edit: () => start('api'),
      save: () => save('api'),
      cancel: () => cancel('api'),
      setError,
    };
    return () => {
      off.forEach((f) => f());
      mo.disconnect();
      if (editing) { input.value = committed; }
      view.remove();
      editor.before(input);
      editor.remove();
      if (ownErr) err.remove();
      describe(input, hint.id, false);
      if (autoPlaceholder) input.removeAttribute('placeholder');
      el.removeAttribute('data-editing'); el.removeAttribute('data-empty'); el.removeAttribute('data-multiline');
      delete el.atlasInlineEdit;
    };
  });
}

