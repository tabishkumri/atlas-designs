// ==========================================================================
// Component: time-picker (Atlas.extended)
// ==========================================================================
// Time picker, listbox variant. Progressive enhancement of <div class="atlas-time-picker" data-variant="listbox" data-atlas-time-picker>.
// The native variant (<input type="time"> inside .atlas-time-picker) needs no JavaScript.
// Pattern: APG editable combobox with listbox popup (aria-activedescendant, DOM focus stays in the input). Typed entry always works.
// Attributes: data-atlas-hour-cycle (12|24), -step (minutes, default 30), -min, -max (HH:MM), -value (HH:MM), -name, -locale.
// data-atlas-value and data-atlas-name are observed: changing the attribute resets the value or the submitted name.
// The error message is the component's own paragraph (.atlas-time-picker__error.atlas-field__error) placed after the
// component; an authored .atlas-field__error is never overwritten, and a picker outside .atlas-field still shows it.

const canPopover$1 = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 7v5l3 2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const latn = (s) => s.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0);
const pad = (n) => String(n).padStart(2, '0');
const toMin = (v) => { const m = /^(\d{2}):(\d{2})$/.exec(v || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
const toVal = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

function init$t(root = document) {
  return enhance('time-picker', root, '.atlas-time-picker[data-atlas-time-picker]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const input = el.querySelector('input:not([type="hidden"])');
    if (!input) return undefined;
    const locale = () => a('locale') || lang(el) || 'en';
    const intl = (options) => { try { return new Intl.DateTimeFormat(locale(), options); } catch (_) { return new Intl.DateTimeFormat('en', options); } };
    const cycle12 = () => (a('hour-cycle') ? a('hour-cycle') === '12' : (intl({ hour: 'numeric' }).resolvedOptions().hour12 ?? false));
    const step = () => Math.max(1, parseInt(a('step') || '30', 10) || 30);
    const lo = () => toMin(a('min')) ?? 0;
    const hi = () => toMin(a('max')) ?? 24 * 60 - 1;
    const fmt = (min) => intl({ hour: 'numeric', minute: '2-digit', hourCycle: cycle12() ? 'h12' : 'h23', timeZone: 'UTC', numberingSystem: 'latn' }).format(new Date(Date.UTC(1970, 0, 1, 0, min)));
    const example = () => fmt(cycle12() ? 9 * 60 + 30 : 14 * 60 + 30);

    const origAttrs = {};
    for (const k of ['type', 'name', 'placeholder', 'autocomplete', 'inputmode', 'dir', 'role', 'aria-autocomplete', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant', 'aria-invalid', 'aria-describedby']) origAttrs[k] = input.getAttribute(k);
    const origClass = input.classList.contains('atlas-time-picker__input');
    const name = a('name') || input.name || '';
    let initial = a('value') ?? input.getAttribute('value') ?? '';
    input.type = 'text';
    input.removeAttribute('name');
    input.classList.add('atlas-time-picker__input');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('inputmode', 'numeric');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-haspopup', 'listbox');
    input.setAttribute('aria-expanded', 'false');
    input.dir = 'ltr';
    if (!input.placeholder) input.placeholder = example();

    const msgEl = document.createElement('p');
    msgEl.className = 'atlas-time-picker__error atlas-field__error';
    msgEl.id = uid('atlas-time-msg');
    msgEl.hidden = true;
    el.insertAdjacentElement('afterend', msgEl);

    const hidden = document.createElement('input');
    // type=text + hidden (not type=hidden) so the field styles in atlas.css floating labels, which match any input that is not :placeholder-shown, are not fooled.
    hidden.type = 'text';
    hidden.hidden = true;
    hidden.tabIndex = -1;
    hidden.placeholder = ' ';
    if (name) hidden.name = name;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'atlas-time-picker__toggle';
    toggle.tabIndex = -1;
    toggle.innerHTML = CLOCK;
    toggle.setAttribute('aria-label', label$2(el, 'choose-time', 'Choose time'));
    const list = document.createElement('ul');
    list.className = 'atlas-time-picker__list';
    list.id = uid('atlas-time-list');
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', label$2(el, 'times', 'Times'));
    list.hidden = true;
    if (canPopover$1) list.setAttribute('popover', 'manual');
    input.setAttribute('aria-controls', list.id);
    el.append(toggle, hidden, list);

    let value = toMin(initial);
    let activeIdx = -1;
    let options = [];
    const isOpen = () => !list.hidden;
    const inRange = (m) => m >= lo() && m <= hi();

    const buildOptions = () => {
      list.replaceChildren();
      options = [];
      for (let m = lo(); m <= hi(); m += step()) {
        const li = document.createElement('li');
        li.className = 'atlas-time-picker__option';
        li.setAttribute('role', 'option');
        li.id = `${list.id}-${m}`;
        li.dataset.value = toVal(m);
        li.setAttribute('aria-selected', 'false');
        li.textContent = fmt(m);
        list.appendChild(li);
        options.push({ m, li });
      }
    };
    const markSelected = () => options.forEach(({ m, li }) => li.setAttribute('aria-selected', String(m === value)));
    const setActive = (i, scroll = true) => {
      if (activeIdx >= 0 && options[activeIdx]) options[activeIdx].li.removeAttribute('data-active');
      activeIdx = i;
      if (i < 0 || !options[i]) { input.removeAttribute('aria-activedescendant'); return; }
      const { li } = options[i];
      li.setAttribute('data-active', '');
      input.setAttribute('aria-activedescendant', li.id);
      if (scroll) { // scroll the list only (scrollIntoView could also scroll the page)
        const top = li.offsetTop; const pad = 4;
        if (top - pad < list.scrollTop) list.scrollTop = top - pad;
        else if (top + li.offsetHeight + pad > list.scrollTop + list.clientHeight) list.scrollTop = top + li.offsetHeight + pad - list.clientHeight;
      }
    };
    const nearest = (m) => { let best = -1; let d = Infinity; options.forEach((o, i) => { const x = Math.abs(o.m - m); if (x < d) { d = x; best = i; } }); return best; };

    let scriptInvalid = false;
    const setError = (msg) => {
      input.setCustomValidity?.(msg);
      if (msg) { scriptInvalid = true; input.setAttribute('aria-invalid', 'true'); }
      else if (scriptInvalid && input.getAttribute('aria-invalid') === 'true') { input.removeAttribute('aria-invalid'); scriptInvalid = false; }
      msgEl.textContent = msg;
      msgEl.hidden = !msg;
      describe(input, msgEl.id, !!msg);
    };
    const write = () => { input.value = value === null ? '' : fmt(value); hidden.value = value === null ? '' : toVal(value); };

    function parse(text) {
      const t = latn(text.trim().toLowerCase().replace(/[.\s]/g, ''));
      if (!t) return { empty: true };
      const m = /^(\d{1,2}):?(\d{2})?(a|p|am|pm|ص|م)?$/.exec(t);
      if (!m) return null;
      let h = +m[1]; const mi = m[2] ? +m[2] : 0; const ap = m[3];
      if (mi > 59) return null;
      if (ap) { if (h < 1 || h > 12) return null; const pm = ap[0] === 'p' || ap === 'م'; h = (h % 12) + (pm ? 12 : 0); }
      if (h > 23) return null;
      return { min: h * 60 + mi };
    }

    function commit(source) {
      const r = parse(input.value);
      if (r && r.empty) { value = null; write(); setError(''); change(source); return; }
      if (!r) { value = null; hidden.value = ''; setError(label$2(el, 'invalid', 'Enter a time such as {example}', { example: example() })); change(source); return; }
      if (!inRange(r.min)) { value = null; hidden.value = ''; setError(label$2(el, 'out-of-range', 'Choose a time between {min} and {max}', { min: fmt(lo()), max: fmt(hi()) })); change(source); return; }
      value = r.min; write(); markSelected(); setError(''); change(source);
    }
    let last = hidden.value;
    function change(source) {
      if (hidden.value === last) return;
      last = hidden.value;
      emit(el, 'change', { value: hidden.value, source });
      fireNative(hidden);
    }

    const position = () => placeFixed(list, el);
    function show() {
      if (isOpen() || input.disabled || input.readOnly) return;
      list.hidden = false;
      if (canPopover$1) { try { list.showPopover(); } catch (_) { /* already open */ } }
      input.setAttribute('aria-expanded', 'true');
      position();
      markSelected();
      const r = parse(input.value);
      const m = value ?? (r && !r.empty ? r.min : null);
      setActive(m === null ? 0 : nearest(m));
      emit(el, 'open', { source: 'time-picker' });
    }
    function hide(reason = 'action') {
      if (!isOpen()) return;
      if (canPopover$1) { try { list.hidePopover(); } catch (_) { /* not open */ } }
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
      emit(el, 'close', { reason, source: 'time-picker' });
    }
    function pick(i) {
      if (!options[i]) return;
      value = options[i].m;
      write(); markSelected(); setError('');
      change('list');
      hide('action');
      input.focus();
      input.select();
    }

    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    on(input, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey) return;
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen()) show(); else setActive(Math.min(options.length - 1, activeIdx + 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!isOpen()) show(); else setActive(Math.max(0, activeIdx - 1));
          break;
        case 'PageDown': if (isOpen()) { e.preventDefault(); setActive(Math.min(options.length - 1, activeIdx + 6)); } break;
        case 'PageUp': if (isOpen()) { e.preventDefault(); setActive(Math.max(0, activeIdx - 6)); } break;
        case 'Enter':
          if (isOpen() && activeIdx >= 0) { e.preventDefault(); pick(activeIdx); } else commit('keyboard');
          break;
        case 'Escape':
          if (isOpen()) { e.preventDefault(); e.stopPropagation(); hide('escape'); } else { write(); setError(''); }
          break;
        case 'Tab': if (isOpen()) hide('blur'); break;
      }
    });
    on(input, 'input', () => {
      if (!isOpen()) return;
      const r = parse(input.value);
      if (r && !r.empty) setActive(nearest(r.min));
    });
    on(input, 'blur', () => commit('blur'));
    on(toggle, 'pointerdown', (e) => e.preventDefault()); // keep focus in the input
    on(toggle, 'click', () => { if (isOpen()) hide('action'); else { input.focus(); show(); } });
    on(list, 'pointerdown', (e) => e.preventDefault());
    on(list, 'click', (e) => { const li = e.target.closest('[role="option"]'); if (li) pick(options.findIndex((o) => o.li === li)); });
    on(list, 'pointermove', (e) => { const li = e.target.closest('[role="option"]'); if (li) { const i = options.findIndex((o) => o.li === li); if (i !== activeIdx) setActive(i, false); } });
    on(document, 'pointerdown', (e) => { if (isOpen() && !el.contains(e.target)) hide('outside'); });
    on(window, 'resize', () => isOpen() && position());
    on(window, 'scroll', () => isOpen() && position(), true);
    const form = el.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { value = toMin(initial); write(); setError(''); markSelected(); last = hidden.value; }));
    const refresh = () => { buildOptions(); markSelected(); if (value !== null) write(); input.placeholder = input.getAttribute('placeholder') || example(); };
    const mo = new MutationObserver((records) => {
      const changed = new Set(records.map((r) => r.attributeName));
      if (changed.has('data-atlas-name')) hidden.name = a('name') || name;
      const rebuild = ['data-atlas-hour-cycle', 'data-atlas-step', 'data-atlas-min', 'data-atlas-max', 'data-atlas-locale', 'lang'].some((k) => changed.has(k));
      if (rebuild) refresh();
      if (changed.has('data-atlas-min') || changed.has('data-atlas-max')) {
        if (value !== null && !inRange(value)) {
          value = null; write();
          setError(label$2(el, 'out-of-range', 'Choose a time between {min} and {max}', { min: fmt(lo()), max: fmt(hi()) }));
          change('range');
        } else setError('');
      }
      if (changed.has('data-atlas-value')) {
        value = toMin(a('value'));
        write(); markSelected(); setError(''); change('attribute');
      }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['data-atlas-hour-cycle', 'data-atlas-step', 'data-atlas-min', 'data-atlas-max', 'data-atlas-locale', 'lang', 'data-atlas-value', 'data-atlas-name'] });
    const moLang = new MutationObserver(refresh);
    moLang.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    const syncDisabled = () => { toggle.disabled = input.disabled || input.readOnly; hidden.disabled = input.disabled; };
    const mo2 = new MutationObserver(syncDisabled);
    mo2.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });

    buildOptions();
    write();
    markSelected();
    last = hidden.value;
    syncDisabled();
    el.atlasTimePicker = {
      get value() { return hidden.value; },
      set value(v) {
        const raw = String(v ?? '').trim();
        if (!raw) { value = null; write(); setError(''); change('api'); return; }
        const m = toMin(raw);
        if (m === null) {
          // same rule as a typed value: refuse it rather than clear silently
          value = null; write();
          setError(label$2(el, 'invalid', 'Enter a time such as {example}', { example: example() }));
          change('api');
          return;
        }
        if (!inRange(m)) {
          // same rule as a typed value: refuse it rather than put an out-of-range time in the form
          value = null; write();
          setError(label$2(el, 'out-of-range', 'Choose a time between {min} and {max}', { min: fmt(lo()), max: fmt(hi()) }));
          change('api');
          return;
        }
        value = m; write(); markSelected(); setError(''); change('api');
      },
    };
    return () => {
      off.forEach((f) => f());
      mo.disconnect(); mo2.disconnect(); moLang.disconnect();
      hide('programmatic');
      toggle.remove(); hidden.remove(); list.remove(); msgEl.remove();
      input.setCustomValidity?.('');
      for (const [k, v] of Object.entries(origAttrs)) { if (v === null) input.removeAttribute(k); else input.setAttribute(k, v); }
      if (!origClass) input.classList.remove('atlas-time-picker__input');
      delete el.atlasTimePicker;
    };
  });
}

