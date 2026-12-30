// ==========================================================================
// Component: combobox (Atlas.forms)
// ==========================================================================
// atlas-combobox: Custom Element, light DOM. APG Combobox (editable, list autocomplete) and select-only variant.
// Server markup first: <atlas-combobox name=".."><input class="atlas-combobox__input" list="dl"><datalist id="dl">...</datalist></atlas-combobox>
// works as a native datalist input before upgrade. Upgrade builds control, listbox, status and a hidden input that carries the value
// (hidden input rather than ElementInternals: portable and works inside any <form>).

const strip = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
const canPopover$3 = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

class AtlasCombobox extends HTMLElement {
  static get observedAttributes() { return ['disabled', 'value']; }

  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this._build();
  }

  disconnectedCallback() {
    if (!this._ready) return;
    this._teardown();
    this._ready = false;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._ready || oldV === newV) return;
    if (name === 'disabled') this._syncDisabled();
    if (name === 'value' && this._internalValue !== newV) this.value = this.multiple ? (newV || '').split(',').filter(Boolean) : (newV || '');
  }

  // Public API ---------------------------------------------------------------
  get multiple() { return this.hasAttribute('multiple'); }
  get selectOnly() { return this.hasAttribute('select-only'); }
  get name() { return this.getAttribute('name') || ''; }
  get value() { return this.multiple ? this._values.map((v) => v.value) : (this._values[0] ? this._values[0].value : (this._allowCustom() ? this.input.value : '')); }
  set value(v) {
    const list = Array.isArray(v) ? v : (v === '' || v == null ? [] : [v]);
    this._values = list.map((val) => this._options.find((o) => o.value === String(val)) || { value: String(val), label: String(val) });
    if (!this.multiple) this.input.value = this._values[0] ? this._values[0].label : '';
    this._renderChips();
    this._syncHidden();
  }
  get options() { return this._options.map(({ value, label: l, disabled }) => ({ value, label: l, disabled })); }
  setOptions(list) {
    this._options = list.map((o) => (typeof o === 'string' ? { value: o, label: o } : { value: String(o.value), label: o.label ?? String(o.value), disabled: !!o.disabled }));
    this._filter(this.selectOnly ? '' : this.input.value, { keepActive: false });
    this._renderAnnounce();
  }
  get loading() { return this.hasAttribute('aria-busy'); }
  set loading(on) {
    this.control.toggleAttribute('aria-busy', !!on);
    if (on) { this.control.setAttribute('aria-busy', 'true'); this.listbox.setAttribute('aria-busy', 'true'); this.setAttribute('aria-busy', 'true'); }
    else { this.control.removeAttribute('aria-busy'); this.listbox.removeAttribute('aria-busy'); this.removeAttribute('aria-busy'); }
  }
  get open() { return this.input.getAttribute('aria-expanded') === 'true'; }
  set open(on) { on ? this._show() : this._hide('programmatic'); }
  clear() { this._values = []; this.input.value = ''; this._renderChips(); this._syncHidden(); this._changed(); }

  // Build ----------------------------------------------------------------------
  _allowCustom() { return this.hasAttribute('allow-custom'); }
  _t(key, def, vars) { return label$2(this, key, def, vars); }

  _build() {
    this._made = []; // nodes created here, removed again in _teardown so a reconnect rebuilds instead of duplicating
    this.input = this.querySelector('input.atlas-combobox__input') || this.querySelector('input:not([type="hidden"])');
    if (!this.input) { this.input = document.createElement('input'); this.input.type = 'text'; this.input.className = 'atlas-combobox__input'; this.appendChild(this.input); this._made.push(this.input); }
    const input = this.input;
    input.classList.add('atlas-combobox__input');

    // Options: existing listbox first, then datalist.
    this.listbox = this.querySelector('.atlas-combobox__listbox, [role="listbox"]');
    let source = [];
    let selectedAttr = [];
    if (this.listbox) {
      source = [...this.listbox.querySelectorAll('[role="option"]')].map((el) => ({ value: el.dataset.value ?? el.textContent.trim(), label: el.textContent.trim(), disabled: el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled'), sel: el.getAttribute('aria-selected') === 'true' }));
    } else {
      const dl = input.list || this.querySelector('datalist');
      if (dl) {
        source = [...dl.options].map((o) => ({ value: o.value, label: o.label || o.textContent.trim() || o.value, disabled: o.disabled, sel: o.hasAttribute('selected') }));
        input.removeAttribute('list');
        this._datalist = dl; // kept, not destroyed: a reconnect needs it to rebuild the options
        dl.remove();
      }
    }
    this._options = source.map(({ value, label: l, disabled }) => ({ value, label: l, disabled }));
    selectedAttr = source.filter((o) => o.sel).map((o) => o.value);

    if (!this.hasAttribute('name') && input.name) this.setAttribute('name', input.name);
    input.removeAttribute('name');

    // control wrapper
    this.control = input.closest('.atlas-combobox__control');
    if (!this.control) {
      this.control = document.createElement('div');
      this.control.className = 'atlas-combobox__control';
      input.before(this.control);
      this.control.appendChild(input);
      this._made.push(this.control);
    }
    this.chipsEl = this.control.querySelector('.atlas-combobox__chips');
    if (this.multiple && !this.chipsEl) {
      this.chipsEl = document.createElement('span');
      this.chipsEl.className = 'atlas-combobox__chips';
      input.before(this.chipsEl);
      this._made.push(this.chipsEl);
    }

    // toggle button (pointer convenience; not a tab stop)
    this.toggleBtn = this.control.querySelector('.atlas-combobox__toggle');
    if (!this.toggleBtn) {
      this.toggleBtn = document.createElement('button');
      this.toggleBtn.type = 'button';
      this.toggleBtn.className = 'atlas-combobox__toggle';
      this.toggleBtn.innerHTML = SVG.chevron;
      this.control.appendChild(this.toggleBtn);
      this._made.push(this.toggleBtn);
    }
    this.toggleBtn.tabIndex = -1;
    this.toggleBtn.setAttribute('aria-label', this.toggleBtn.getAttribute('aria-label') || this._t('show-options', 'Show options'));

    // listbox
    if (!this.listbox) { this.listbox = document.createElement('ul'); this.listbox.className = 'atlas-combobox__listbox'; this.appendChild(this.listbox); this._made.push(this.listbox); }
    this.listbox.classList.add('atlas-combobox__listbox');
    this.listbox.id = this.listbox.id || uid('atlas-combobox-list');
    this.listbox.setAttribute('role', 'listbox');
    if (this.multiple) this.listbox.setAttribute('aria-multiselectable', 'true');
    if (input.id) this.listbox.setAttribute('aria-labelledby', (input.labels && input.labels[0] && input.labels[0].id) || '');
    if (!this.listbox.getAttribute('aria-labelledby')) this.listbox.removeAttribute('aria-labelledby');
    if (!this.listbox.hasAttribute('aria-label') && !this.listbox.hasAttribute('aria-labelledby')) this.listbox.setAttribute('aria-label', input.getAttribute('aria-label') || (input.labels && input.labels[0] ? input.labels[0].textContent.trim() : this._t('options', 'Options')));
    this.listbox.hidden = true;
    if (canPopover$3) this.listbox.setAttribute('popover', 'manual');

    // ARIA on the input
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-haspopup', 'listbox');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', this.listbox.id);
    input.setAttribute('aria-autocomplete', this.selectOnly ? 'none' : (this.getAttribute('autocomplete') || 'list'));
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('spellcheck', 'false');
    if (this.selectOnly) input.readOnly = true;

    this._hiddenWrap = document.createElement('span');
    this._hiddenWrap.hidden = true;
    this.appendChild(this._hiddenWrap);
    this._made.push(this._hiddenWrap);

    // initial value
    this._initial = this.hasAttribute('value') ? this.getAttribute('value') : null;
    const initVals = selectedAttr.length ? selectedAttr : (this._initial ? (this.multiple ? this._initial.split(',') : [this._initial]) : (!this.multiple && input.value ? [input.value] : []));
    this._values = [];
    this.value = this.multiple ? initVals : (initVals[0] ?? '');
    if (!this.multiple && initVals[0] && !this._options.find((o) => o.value === initVals[0])) this.input.value = initVals[0];
    this._required = input.required;
    this._syncRequired();
    this._syncDisabled();

    this._active = -1;
    this._shown = [];
    this._buffer = '';
    this._bind();
    this._filter('', { keepActive: false, silent: true });
  }

  _bind() {
    const off = [];
    const on = (t, type, fn, opt) => { t.addEventListener(type, fn, opt); off.push(() => t.removeEventListener(type, fn, opt)); };
    const { input } = this;
    on(input, 'input', (e) => this._onInput(e));
    on(input, 'keydown', (e) => this._onKey(e));
    on(input, 'click', () => { if (this.selectOnly) (this.open ? this._hide('action') : this._show()); });
    on(input, 'focusout', (e) => {
      if (this.contains(e.relatedTarget)) return;
      this._onBlur();
    });
    on(this.toggleBtn, 'mousedown', (e) => e.preventDefault());
    on(this.toggleBtn, 'click', () => { if (input.disabled) return; input.focus(); this.open ? this._hide('action') : this._show(); });
    on(this.listbox, 'mousedown', (e) => e.preventDefault()); // keep focus in the input
    on(this.listbox, 'click', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li && this.listbox.contains(li) && li.getAttribute('aria-disabled') !== 'true') this._commit(this._shown[Number(li.dataset.index)]);
    });
    if (this.chipsEl) on(this.chipsEl, 'click', (e) => {
      const b = e.target.closest('.atlas-combobox__chip-remove');
      if (!b) return;
      this._removeValue(b.dataset.value);
      input.focus();
    });
    const form = this.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { this.value = this.multiple ? (this._initial ? this._initial.split(',') : []) : (this._initial || ''); }));
    on(window, 'resize', () => this.open && this._position());
    on(window, 'scroll', () => this.open && this._position(), true);
    this._off = off;
  }

  _teardown() {
    (this._off || []).forEach((f) => f());
    this._off = [];
    clearTimeout(this._annTimer);
    for (const node of this._made || []) node.remove();
    this._made = [];
    if (this._datalist) {
      if (!this._datalist.isConnected) this.appendChild(this._datalist);
      if (this._datalist.id) this.input.setAttribute('list', this._datalist.id);
      this._datalist = null;
    }
    this.listbox = null; this.control = null; this.chipsEl = null; this.toggleBtn = null; this._hiddenWrap = null;
  }

  // Rendering ------------------------------------------------------------------
  // Two hooks a subclass overrides, and nothing else changes. The default is what this component has
  // always done: an option matches on its label, and its row is that label as text. other consumers
  // carries codes and a dialling code beside the label, so it overrides both.
  _matches(o, q) { return strip(o.label).includes(q); }
  _renderOption(li, o) { li.textContent = o.label; }

  _filter(query, { keepActive = true, silent = false } = {}) {
    const q = strip(query);
    const noFilter = this.getAttribute('filter') === 'none' || this.selectOnly || q === '';
    this._shown = this._options.filter((o) => noFilter || this._matches(o, q));
    this.listbox.replaceChildren();
    this._shown.forEach((o, i) => {
      const li = document.createElement('li');
      li.className = 'atlas-combobox__option';
      li.setAttribute('role', 'option');
      li.id = `${this.listbox.id}-o${i}`;
      li.dataset.index = String(i);
      li.dataset.value = o.value;
      li.setAttribute('aria-selected', String(this._values.some((v) => v.value === o.value)));
      if (o.disabled) li.setAttribute('aria-disabled', 'true');
      this._renderOption(li, o);
      this.listbox.appendChild(li);
    });
    if (!this._shown.length) {
      const li = document.createElement('li');
      li.className = 'atlas-combobox__empty';
      li.setAttribute('role', 'presentation');
      li.textContent = this._t('no-results', 'No results');
      this.listbox.appendChild(li);
    }
    if (!keepActive) this._setActive(-1);
    else this._setActive(Math.min(this._active, this._shown.length - 1));
    if (!silent && this.open) this._renderAnnounce();
  }

  _renderAnnounce() {
    clearTimeout(this._annTimer);
    this._annTimer = setTimeout(() => {
      const n = this._shown.length;
      if (!n) { announce(this._t('no-results', 'No results')); return; }
      // Plural-aware: data-atlas-label-results-one / -other (legacy data-atlas-label-results still honoured for "other").
      const form = new Intl.PluralRules(lang(this)).select(n) === 'one' ? 'one' : 'other';
      announce(form === 'one'
        ? this._t('results-one', '{n} result available', { n })
        : this._t('results-other', this.closest('[data-atlas-label-results]') ? this._t('results', '{n} results available', { n }) : '{n} results available', { n }));
    }, 300);
  }

  _renderChips() {
    if (!this.chipsEl) return;
    this.chipsEl.replaceChildren(...this._values.map((v) => {
      const chip = document.createElement('span');
      chip.className = 'atlas-combobox__chip';
      chip.append(document.createTextNode(v.label));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atlas-combobox__chip-remove';
      b.dataset.value = v.value;
      b.setAttribute('aria-label', this._t('remove', 'Remove {label}', { label: v.label }));
      b.innerHTML = SVG.x;
      b.disabled = this.hasAttribute('disabled');
      chip.appendChild(b);
      return chip;
    }));
  }

  _syncHidden() {
    this._syncRequired && this._syncRequired();
    this._internalValue = this.multiple ? this._values.map((v) => v.value).join(',') : (this.value || '');
    this._hiddenWrap.replaceChildren();
    if (!this.name) return;
    const vals = this.multiple ? this._values.map((v) => v.value) : [this.value];
    for (const v of vals) {
      if (v === '' && !this.multiple) continue;
      const h = document.createElement('input');
      h.type = 'hidden'; h.name = this.name; h.value = v;
      this._hiddenWrap.appendChild(h);
    }
  }

  // With chips, required on the visible (empty) input would block submit although values exist: only require while nothing is selected.
  _syncRequired() { if (this._required && this.multiple) this.input.required = this._values.length === 0; }

  _syncDisabled() {
    const d = this.hasAttribute('disabled');
    this.input.disabled = d;
    this.toggleBtn.disabled = d;
    this._hiddenWrap.querySelectorAll('input').forEach((h) => { h.disabled = d; });
    this._renderChips();
  }

  // Open / close -------------------------------------------------------------
  _position() { placeFixed(this.listbox, this.control); }

  _show() {
    if (this.input.disabled || this.input.readOnly && !this.selectOnly || this.open) return;
    if (!this._shown.length && !this._options.length && this.getAttribute('filter') !== 'none') ;
    this.listbox.hidden = false;
    if (canPopover$3) { try { this.listbox.showPopover(); } catch (_) { /* already open */ } }
    this.input.setAttribute('aria-expanded', 'true');
    this.control.dataset.state = 'open';
    this._position();
    this._renderAnnounce();
    emit(this, 'open', { source: 'combobox' });
  }

  _hide(reason = 'action') {
    if (!this.open) return;
    if (canPopover$3) { try { this.listbox.hidePopover(); } catch (_) { /* not open */ } }
    this.listbox.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
    this._setActive(-1);
    delete this.control.dataset.state;
    emit(this, 'close', { reason, source: 'combobox' });
  }

  _setActive(i) {
    const items = [...this.listbox.querySelectorAll('[role="option"]')];
    items.forEach((li) => li.removeAttribute('data-active'));
    this._active = i;
    if (i < 0 || !items[i]) { this.input.removeAttribute('aria-activedescendant'); return; }
    items[i].setAttribute('data-active', '');
    this.input.setAttribute('aria-activedescendant', items[i].id);
    items[i].scrollIntoView({ block: 'nearest' });
  }

  _step(delta) {
    const n = this._shown.length;
    if (!n) return;
    let i = this._active;
    for (let k = 0; k < n; k++) {
      i = i + delta;
      if (i >= n) i = this.hasAttribute('wrap') ? 0 : n - 1;
      if (i < 0) { if (this.hasAttribute('wrap')) i = n - 1; else { this._setActive(-1); return; } }
      if (!this._shown[i].disabled) { this._setActive(i); return; }
    }
  }

  // Values -----------------------------------------------------------------------
  _commit(opt) {
    if (!opt || opt.disabled) return;
    if (this.multiple) {
      const has = this._values.some((v) => v.value === opt.value);
      this._values = has ? this._values.filter((v) => v.value !== opt.value) : [...this._values, opt];
      this.input.value = '';
      this._renderChips();
      this._syncHidden();
      this._filter('', { keepActive: true, silent: true });
    } else {
      this._values = [opt];
      this.input.value = opt.label;
      this._syncHidden();
      this._filter('', { keepActive: false, silent: true });
      this._hide('action');
    }
    emit(this, 'select', { value: opt.value, item: opt });
    this._changed();
  }

  _removeValue(value) {
    this._values = this._values.filter((v) => v.value !== value);
    this._renderChips(); this._syncHidden(); this._filter(this.input.value, { keepActive: false, silent: true });
    this._changed();
  }

  _changed() {
    emit(this, 'change', { value: this.value });
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  _onBlur() {
    this._hide('outside');
    if (this.selectOnly) return;
    if (this.multiple) { this.input.value = ''; return; }
    const typed = this.input.value;
    const current = this._values[0];
    if (this._allowCustom()) {
      if (!current || current.label !== typed) { this._values = typed ? [{ value: typed, label: typed }] : []; this._syncHidden(); this._changed(); }
    } else if (current) this.input.value = current.label;
    else if (typed) {
      const exact = this._options.find((o) => strip(o.label) === strip(typed) && !o.disabled);
      if (exact) this._commit(exact); else this.input.value = '';
    }
  }

  _onInput(e) {
    if (this.selectOnly) return;
    const v = this.input.value;
    if (!this.multiple && this._values.length && this._values[0].label !== v) { this._values = []; this._syncHidden(); }
    this._filter(v, { keepActive: false });
    if (!this.open) this._show();
    else this._position();
    // aria-autocomplete="both": complete inline with the first match
    if (this.input.getAttribute('aria-autocomplete') === 'both' && v && e.inputType && e.inputType.startsWith('insert') && this._shown[0] && strip(this._shown[0].label).startsWith(strip(v))) {
      this.input.value = v + this._shown[0].label.slice(v.length);
      this.input.setSelectionRange(v.length, this.input.value.length);
      this._setActive(0);
    }
  }

  _onKey(e) {
    const k = e.key;
    if (e.isComposing) return;
    if (k === 'ArrowDown') {
      e.preventDefault();
      if (!this.open) { this._show(); if (!e.altKey) { const sel = this._shown.findIndex((o) => this._values.some((v) => v.value === o.value)); this._setActive(sel >= 0 ? sel : this._shown.findIndex((o) => !o.disabled)); } return; }
      if (e.altKey) return;
      this._step(1);
    } else if (k === 'ArrowUp') {
      e.preventDefault();
      if (e.altKey) { this._hide('action'); return; }
      if (!this.open) { this._show(); let i = this._shown.length - 1; while (i > 0 && this._shown[i].disabled) i--; this._setActive(i); return; }
      this._step(-1);
    } else if (k === 'Enter') {
      if (this.open && this._active >= 0) { e.preventDefault(); this._commit(this._shown[this._active]); }
      else if (this.selectOnly) { e.preventDefault(); this.open ? this._hide('action') : this._show(); }
    } else if (k === 'Escape') {
      if (this.open) { e.preventDefault(); e.stopPropagation(); this._hide('escape'); }
      else if (!this.selectOnly && (this.input.value || this._values.length)) { e.preventDefault(); if (this.multiple) this.input.value = ''; else this.clear(); }
    } else if (k === 'Tab') {
      if (this.open && this._active >= 0 && !this.multiple) this._commit(this._shown[this._active]);
      else this._hide('outside');
    } else if (k === 'Backspace' && this.multiple && this.input.value === '' && this._values.length) {
      this._removeValue(this._values[this._values.length - 1].value);
    } else if (this.selectOnly) {
      if (k === 'Home' || k === 'End') { e.preventDefault(); if (!this.open) this._show(); this._setActive(k === 'Home' ? 0 : this._shown.length - 1); }
      else if (k === ' ' && !this._buffer) { e.preventDefault(); this.open ? (this._active >= 0 ? this._commit(this._shown[this._active]) : this._hide('action')) : this._show(); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) {
        this._buffer += k;
        clearTimeout(this._bufTimer); this._bufTimer = setTimeout(() => { this._buffer = ''; }, 600);
        const q = strip(this._buffer);
        const start = this._buffer.length === 1 ? this._active + 1 : this._active;
        const order = this._shown.map((_, i) => i).slice(Math.max(start, 0)).concat(this._shown.map((_, i) => i).slice(0, Math.max(start, 0)));
        const hit = order.find((i) => !this._shown[i].disabled && strip(this._shown[i].label).startsWith(q));
        if (hit !== undefined) { if (!this.open) this._show(); this._setActive(hit); }
      }
    } else if (k === 'PageDown' && this.open) { e.preventDefault(); for (let n = 0; n < 10; n++) this._step(1); }
    else if (k === 'PageUp' && this.open) { e.preventDefault(); for (let n = 0; n < 10; n++) this._step(-1); }
  }
}

function define$4(tag = 'atlas-combobox') {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, AtlasCombobox);
}

