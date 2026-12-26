// ==========================================================================
// Component: tag-input (Atlas.extended)
// ==========================================================================
// Tag input: free-text entry that turns into removable chips. Progressive enhancement of <div class="atlas-tag-input" data-atlas-tag-input>.
// Native first: the <input> inside works as a plain text field holding a comma separated list until JavaScript runs.
// Attributes: data-atlas-name, -value (comma list), -type (text|email), -pattern (regex), -max (chip count), -max-length (per chip),
// -duplicates (reject|ignore|allow), -suggestions (comma list; or a <datalist> on the input), -allow-custom (false = suggestions only),
// -add-on-blur, -delimiters (default ","). Every visible string can be overridden with data-atlas-label-<key> on the control or an ancestor
// (selected, suggestions, remove, added, removed, duplicate, max, too-long, invalid-email, invalid, not-listed, no-suggestions).

const canPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const norm$1 = (s) => s.trim().replace(/\s+/g, ' ');

function init$s(root = document) {
  return enhance('tag-input', root, '.atlas-tag-input[data-atlas-tag-input]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const input = el.querySelector('input:not([type="hidden"])');
    if (!input) return undefined;
    const name = a('name') || input.name || '';
    const wasRequired = input.required;
    input.removeAttribute('name');
    input.classList.add('atlas-tag-input__input');
    const hadAutocomplete = input.getAttribute('autocomplete');
    if (!hadAutocomplete) input.setAttribute('autocomplete', 'off');
    if (!input.hasAttribute('placeholder')) input.setAttribute('placeholder', ' ');
    const placeholder = input.getAttribute('placeholder');

    const list = document.createElement('ul');
    list.className = 'atlas-tag-input__chips';
    list.setAttribute('aria-label', label$2(el, 'selected', 'Selected values'));
    el.insertBefore(list, input);
    const hiddenWrap = document.createElement('span');
    hiddenWrap.hidden = true;
    el.appendChild(hiddenWrap);

    // Suggestions (optional combobox popup)
    let suggestions = (a('suggestions') || '').split(',').map(norm$1).filter(Boolean);
    const dl = input.getAttribute('list') ? document.getElementById(input.getAttribute('list')) : null;
    if (dl) { suggestions = suggestions.concat([...dl.options].map((o) => norm$1(o.value))); input.removeAttribute('list'); }
    const customAllowed = () => a('allow-custom') !== 'false';
    let pop = null;
    let opts = [];
    let active = -1;
    if (suggestions.length) {
      pop = document.createElement('ul');
      pop.className = 'atlas-tag-input__suggestions';
      pop.id = uid('atlas-tag-suggest');
      pop.setAttribute('role', 'listbox');
      pop.setAttribute('aria-label', label$2(el, 'suggestions', 'Suggestions'));
      pop.hidden = true;
      if (canPopover) pop.setAttribute('popover', 'manual');
      el.appendChild(pop);
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', pop.id);
    }

    // Error message: reuse the field's, else create one with the same classes.
    const field = el.closest('.atlas-field');
    let err = field ? field.querySelector('.atlas-field__error') : null;
    let ownErr = false;
    if (!err) {
      err = document.createElement('p');
      err.className = 'atlas-field__error';
      err.id = uid('atlas-tag-error');
      err.hidden = true;
      el.after(err);
      ownErr = true;
    }
    if (!err.id) err.id = uid('atlas-tag-error');
    let scriptInvalid = false;
    const setError = (msg) => {
      err.textContent = msg;
      err.hidden = !msg;
      if (msg) { input.setAttribute('aria-invalid', 'true'); scriptInvalid = true; announce(msg); }
      else if (scriptInvalid) { input.removeAttribute('aria-invalid'); scriptInvalid = false; }
      describe(input, err.id, !!msg);
    };

    let values = [];
    const lockedNow = () => input.disabled || input.readOnly;
    const has = (v) => values.some((x) => x.toLowerCase() === v.toLowerCase());

    const syncHidden = () => {
      hiddenWrap.replaceChildren();
      if (name) values.forEach((v) => {
        const h = document.createElement('input');
        h.type = 'text'; h.hidden = true; h.tabIndex = -1; h.placeholder = ' '; // see time-picker: keeps floating labels honest
        h.name = name; h.value = v; h.disabled = input.disabled;
        hiddenWrap.appendChild(h);
      });
      input.required = wasRequired && values.length === 0;
    };
    const chipButtons = () => [...list.querySelectorAll('.atlas-tag-input__remove')];
    const renderChips = () => {
      list.replaceChildren();
      for (const v of values) {
        const li = document.createElement('li');
        li.className = 'atlas-tag-input__chip';
        li.setAttribute('data-atlas-value', v);
        const t = document.createElement('span');
        t.className = 'atlas-tag-input__text';
        t.textContent = v;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-tag-input__remove';
        b.tabIndex = -1;
        b.disabled = lockedNow();
        b.setAttribute('aria-label', label$2(el, 'remove', 'Remove {value}', { value: v }));
        b.innerHTML = SVG.x; // static constant
        li.append(t, b);
        list.appendChild(li);
      }
      el.toggleAttribute('data-empty', values.length === 0);
    };
    const changed = (source) => {
      renderChips(); syncHidden();
      el.setAttribute('data-atlas-value', values.join(', '));
      emit(el, 'change', { values: [...values], value: values.join(','), source });
      if (name && hiddenWrap.firstChild) fireNative(hiddenWrap.firstChild); else input.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const parseList = (s) => {
      const d = a('delimiters') || ',';
      return s.split(new RegExp(`[${d.replace(/[\]\\^-]/g, '\\$&')}\\n;]`)).map(norm$1).filter(Boolean);
    };
    const reason = (v) => {
      if (a('max') && values.length >= +a('max')) return label$2(el, 'max', 'You can add up to {max} values', { max: a('max') });
      if (a('max-length') && v.length > +a('max-length')) return label$2(el, 'too-long', '{value} is longer than {max} characters', { value: v, max: a('max-length') });
      if (a('type') === 'email' && !EMAIL.test(v)) return label$2(el, 'invalid-email', '{value} is not a valid email address', { value: v });
      if (a('pattern') && !new RegExp(a('pattern')).test(v)) return label$2(el, 'invalid', '{value} is not an accepted value', { value: v });
      if (!customAllowed() && !suggestions.some((s) => s.toLowerCase() === v.toLowerCase())) return label$2(el, 'not-listed', 'Choose {value} from the suggestions', { value: v });
      return '';
    };

    /** Try to add one value. Returns true when the chip list changed or the value was harmlessly ignored. */
    function add(raw, source = 'keyboard', batch = false) {
      const v = norm$1(raw);
      if (!v || lockedNow()) return false;
      if (has(v)) {
        const mode = a('duplicates') || 'reject';
        if (mode === 'allow') ; else if (mode === 'ignore') { announce(label$2(el, 'duplicate', '{value} is already added', { value: v })); return true; } else { setError(label$2(el, 'duplicate', '{value} is already added', { value: v })); emit(el, 'invalid', { value: v, reason: 'duplicate' }); return false; }
      }
      const why = reason(v);
      if (why) { setError(why); emit(el, 'invalid', { value: v, reason: 'rule' }); return false; }
      if (emit(el, 'beforeadd', { value: v }, { cancelable: true }).defaultPrevented) return false;
      values.push(v);
      setError('');
      if (!batch) changed(source);
      emit(el, 'add', { value: v });
      announce(label$2(el, 'added', '{value} added', { value: v }));
      return true;
    }
    function remove(v, source = 'keyboard') {
      const i = values.findIndex((x) => x.toLowerCase() === String(v).toLowerCase());
      if (i < 0 || lockedNow()) return;
      values.splice(i, 1);
      setError('');
      changed(source);
      emit(el, 'remove', { value: v });
      announce(label$2(el, 'removed', '{value} removed', { value: v }));
    }
    const commitText = (source) => {
      const parts = parseList(input.value);
      if (!parts.length) return true;
      let okAll = true;
      const rest = [];
      let added = false;
      for (const p of parts) { if (add(p, source, true)) added = true; else { okAll = false; rest.push(p); } }
      if (added) changed(source);
      input.value = rest.join(', ');
      return okAll;
    };

    // Suggestions popup
    const isOpen = () => pop && !pop.hidden;
    const renderOptions = () => {
      const q = input.value.trim().toLowerCase();
      pop.replaceChildren();
      opts = suggestions.filter((s) => (!q || s.toLowerCase().includes(q)) && (a('duplicates') === 'allow' || !has(s)));
      opts.forEach((s, i) => {
        const li = document.createElement('li');
        li.className = 'atlas-tag-input__option';
        li.id = `${pop.id}-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        li.textContent = s;
        pop.appendChild(li);
      });
      if (!opts.length) { const e = document.createElement('li'); e.className = 'atlas-tag-input__empty'; e.setAttribute('role', 'presentation'); e.textContent = label$2(el, 'no-suggestions', 'No suggestions'); pop.appendChild(e); }
    };
    const setActive = (i) => {
      active = i;
      pop.querySelectorAll('[role="option"]').forEach((o, k) => { o.setAttribute('aria-selected', String(k === i)); });
      const o = pop.querySelectorAll('[role="option"]')[i];
      if (o) { input.setAttribute('aria-activedescendant', o.id); const top = o.offsetTop; if (top < pop.scrollTop) pop.scrollTop = top; else if (top + o.offsetHeight > pop.scrollTop + pop.clientHeight) pop.scrollTop = top + o.offsetHeight - pop.clientHeight; } else input.removeAttribute('aria-activedescendant');
    };
    const show = () => {
      if (!pop || lockedNow()) return;
      renderOptions();
      if (!opts.length && !input.value) return;
      if (pop.hidden) {
        pop.hidden = false;
        if (canPopover) { try { pop.showPopover(); } catch (_) { /* already open */ } }
        input.setAttribute('aria-expanded', 'true');
        emit(el, 'open', { source: 'tag-input' });
      }
      placeFixed(pop, el);
      setActive(-1);
    };
    const hide = (why = 'action') => {
      if (!pop || pop.hidden) return;
      if (canPopover) { try { pop.hidePopover(); } catch (_) { /* not open */ } }
      pop.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
      emit(el, 'close', { reason: why, source: 'tag-input' });
    };

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    const isRtl = () => getComputedStyle(el).direction === 'rtl';

    on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      const delim = (a('delimiters') || ',').includes(e.key) && e.key.length === 1;
      if (e.key === 'Enter') {
        if (isOpen() && active >= 0) { e.preventDefault(); const v = opts[active]; hide(); input.value = ''; add(v, 'suggestion'); return; }
        if (input.value.trim()) { e.preventDefault(); if (commitText('keyboard')) hide(); }
        return;
      }
      if (delim && input.value.trim()) { e.preventDefault(); commitText('keyboard'); hide(); return; }
      if (delim) { e.preventDefault(); return; }
      if (e.key === 'Backspace' && !input.value && values.length && input.selectionStart === 0) {
        e.preventDefault();
        remove(values[values.length - 1], 'keyboard');
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const toStart = (e.key === 'ArrowLeft') !== isRtl();
        if (toStart && input.selectionStart === 0 && input.selectionEnd === 0) { const b = chipButtons(); if (b.length) { e.preventDefault(); b[b.length - 1].focus(); } }
        return;
      }
      if (!pop) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!isOpen()) show(); const n = pop.querySelectorAll('[role="option"]').length; if (n) setActive(Math.min(n - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { if (isOpen()) { e.preventDefault(); setActive(Math.max(0, active - 1)); } }
      else if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); hide('escape'); }
      else if (e.key === 'Tab') hide('blur');
    });
    on(input, 'input', () => { if (pop) { show(); } if (err && !err.hidden) setError(''); });
    on(input, 'blur', () => { if (a('add-on-blur') !== null && input.value.trim()) commitText('blur'); });
    on(input, 'paste', (e) => {
      const text = e.clipboardData && e.clipboardData.getData('text');
      if (!text || !/[,;\n]/.test(text)) return;
      e.preventDefault();
      const before = input.value;
      input.value = before.slice(0, input.selectionStart) + text + before.slice(input.selectionEnd);
      commitText('paste');
    });
    on(list, 'click', (e) => {
      const b = e.target.closest('.atlas-tag-input__remove');
      if (!b) return;
      const all = chipButtons();
      const idx = all.indexOf(b);
      remove(b.closest('li').getAttribute('data-atlas-value'), 'pointer');
      // Pointer goes back to the field; a keyboard activation keeps the caret in the list, on the next chip.
      if (e.detail > 0) input.focus();
      else { const rest = chipButtons(); (rest[idx] || rest[idx - 1] || input).focus(); }
    });
    on(list, 'keydown', (e) => {
      const b = e.target.closest('.atlas-tag-input__remove');
      if (!b) return;
      const all = chipButtons();
      const i = all.indexOf(b);
      const next = (e.key === 'ArrowRight') !== isRtl();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (next) { if (i === all.length - 1) input.focus(); else all[i + 1].focus(); } else if (i > 0) all[i - 1].focus();
      } else if (e.key === 'Home') { e.preventDefault(); all[0].focus(); } else if (e.key === 'End') { e.preventDefault(); input.focus(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const v = b.closest('li').getAttribute('data-atlas-value');
        remove(v, 'keyboard');
        const rest = chipButtons();
        (rest[i] || rest[i - 1] || input).focus();
      }
    });
    on(el, 'pointerdown', (e) => { if (e.target === el || e.target === list || e.target.classList.contains('atlas-tag-input__text') || e.target.classList.contains('atlas-tag-input__chip')) { e.preventDefault(); input.focus(); } });
    if (pop) {
      on(pop, 'pointerdown', (e) => e.preventDefault());
      on(pop, 'click', (e) => { const o = e.target.closest('[role="option"]'); if (o) { hide(); input.value = ''; add(o.textContent, 'suggestion'); input.focus(); } });
      on(pop, 'pointermove', (e) => { const o = e.target.closest('[role="option"]'); if (o) { const i = [...pop.querySelectorAll('[role="option"]')].indexOf(o); if (i !== active) setActive(i); } });
      on(document, 'pointerdown', (e) => { if (isOpen() && !el.contains(e.target)) hide('outside'); });
      on(window, 'resize', () => isOpen() && placeFixed(pop, el));
      on(window, 'scroll', () => isOpen() && placeFixed(pop, el), true);
    }
    const form = el.closest('form');
    const initialValues = () => parseList(a('value') ?? input.value);
    const initial = initialValues();
    if (form) on(form, 'reset', () => setTimeout(() => { values = [...initial]; input.value = ''; setError(''); renderChips(); syncHidden(); }));
    const mo = new MutationObserver(() => { renderChips(); syncHidden(); });
    mo.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });

    values = [];
    const dropped = [];
    for (const v of initial) { if (a('duplicates') === 'allow' || !has(v)) values.push(v); else dropped.push(v); }
    if (dropped.length && a('duplicates') !== 'allow') { setError(label$2(el, 'duplicate', '{value} is already added', { value: dropped[0] })); dropped.forEach((v) => emit(el, 'invalid', { value: v, reason: 'duplicate' })); }
    input.value = '';
    renderChips(); syncHidden();
    el.setAttribute('data-atlas-value', values.join(', '));
    el.atlasTagInput = {
      get values() { return [...values]; },
      add: (v) => add(v, 'api'),
      remove: (v) => remove(v, 'api'),
      clear() { values = []; changed('api'); },
    };
    return () => {
      off.forEach((f) => f());
      mo.disconnect();
      hide('programmatic');
      list.remove(); hiddenWrap.remove(); pop?.remove();
      if (ownErr) err.remove();
      input.value = values.join(', ');
      input.placeholder = placeholder;
      if (name) input.name = name;
      if (hadAutocomplete === null) input.removeAttribute('autocomplete'); else input.setAttribute('autocomplete', hadAutocomplete);
      if (ownErr && input.getAttribute('aria-describedby') === err.id) input.removeAttribute('aria-describedby');
      ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant'].forEach((k) => input.removeAttribute(k));
      delete el.atlasTagInput;
    };
  });
}

