// ==========================================================================
// Component: date-picker (Atlas.forms)
// ==========================================================================
// atlas-date-picker: Custom Element, light DOM. APG Date Picker Dialog with a typed-entry text input (always allowed).
// Server markup first: <atlas-date-picker><input type="date" name="..."></atlas-date-picker> works natively before upgrade.
// Upgrade swaps it for a text input + calendar button + dialog, keeping an ISO value in hidden inputs (names preserved).
// Range: put two inputs inside and add the `range` attribute. Calendar systems via the `calendar` attribute (popup only; the typed value
// stays numeric Gregorian in the page locale, see report).

const canPopover$2 = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const DAY$1 = 86400000;
const utc$1 = (y, m, d) => new Date(Date.UTC(y, m, d));
const addDays$1 = (d, n) => new Date(d.getTime() + n * DAY$1);
const iso$1 = (d) => d.toISOString().slice(0, 10);
const parseIso$1 = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = utc$1(+m[1], +m[2] - 1, +m[3]);
  return iso$1(d) === s ? d : null;
};
const sameDay$1 = (a, b) => a && b && iso$1(a) === iso$1(b);
const latn$1 = (s) => s.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0);

class AtlasDatePicker extends HTMLElement {
  static get observedAttributes() { return ['disabled', 'value', 'min', 'max']; }

  connectedCallback() { if (this._ready) return; this._ready = true; this._build(); }
  disconnectedCallback() {
    if (!this._ready) return;
    (this._off || []).forEach((f) => f());
    this._off = [];
    // Remove only the nodes this enhancer built, so a reconnect rebuilds rather than duplicating.
    for (const node of this._made || []) node.remove();
    this._made = [];
    this.control = null; this.toggleBtn = null; this._hiddenWrap = null; this.popup = null;
    this._ready = false;
  }
  attributeChangedCallback(n, o, v) {
    if (!this._ready || o === v) return;
    if (n === 'disabled') this._syncDisabled();
    else if (n === 'value' && v !== this.value) this.value = v;
    else if (n === 'min' || n === 'max') this._validate();
  }

  // Public API ---------------------------------------------------------------
  get range() { return this.hasAttribute('range'); }
  get value() { return this.range ? this._vals.map((d) => (d ? iso$1(d) : '')).join('/') : (this._vals[0] ? iso$1(this._vals[0]) : ''); }
  set value(v) {
    const parts = String(v || '').split('/');
    this._vals = this.range ? [parseIso$1(parts[0]), parseIso$1(parts[1])] : [parseIso$1(parts[0])];
    this._inputs.forEach((inp, i) => { inp.value = this._vals[i] ? this._fmt(this._vals[i]) : ''; });
    this._syncHidden();
    this._validate();
  }
  get valueAsDate() { return this._vals[0] || null; }
  get open() { return !this.popup.hidden; }
  set open(on) { on ? this._show() : this._hide('programmatic'); }

  // Locale helpers -----------------------------------------------------------
  get _locale() { return this.getAttribute('locale') || lang(this) || (typeof navigator !== 'undefined' ? navigator.language : 'en'); }
  get _calendar() { return this.getAttribute('calendar') || 'gregory'; }
  get _min() { return parseIso$1(this.getAttribute('min')); }
  get _max() { return parseIso$1(this.getAttribute('max')); }
  _t(k, d, v) { return label$2(this, k, d, v); }
  _nf() { const n = this.getAttribute('data-numerals'); return n ? { numberingSystem: n } : { numberingSystem: 'latn' }; }
  // Direction marks (U+200E, U+200F, U+061C) that some locales add are dropped: the typed value is always numeric and left to right, and the marks scramble it in WebKit.
  _fmt(d) { return new Intl.DateTimeFormat(this._locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC', ...this._nf() }).format(d).replace(/[\u200e\u200f\u061c]/g, ''); }
  _order() {
    const parts = new Intl.DateTimeFormat(this._locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' }).formatToParts(utc$1(2026, 11, 31));
    const order = parts.filter((p) => ['day', 'month', 'year'].includes(p.type)).map((p) => p.type);
    const sep = (parts.find((p) => p.type === 'literal') || { value: '/' }).value.trim() || '/';
    return { order, sep };
  }
  _hint() {
    if (this.hasAttribute('format-hint')) return this.getAttribute('format-hint');
    const { order, sep } = this._order();
    return order.map((t) => ({ day: 'DD', month: 'MM', year: 'YYYY' })[t]).join(sep);
  }
  _parse(text) {
    const t = latn$1(text.trim());
    if (!t) return null;
    const nums = t.split(/\D+/).filter(Boolean);
    if (nums.length !== 3) return null;
    let y, m, d;
    if (nums[0].length === 4) [y, m, d] = nums.map(Number);
    else {
      const { order } = this._order();
      const by = {}; order.forEach((k, i) => { by[k] = Number(nums[i]); });
      ({ year: y, month: m, day: d } = by);
      if (y < 100) y += 2000;
    }
    const date = utc$1(y, m - 1, d);
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
  }
  _cal(d) { // calendar-aware y/m/d of a UTC date
    this._calFmt = this._calFmt || new Intl.DateTimeFormat(`${this._locale}-u-ca-${this._calendar}`, { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' });
    const o = {};
    for (const p of this._calFmt.formatToParts(d)) if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
    return { y: o.year, m: o.month, d: o.day };
  }
  _monthStart(d) { return addDays$1(d, -(this._cal(d).d - 1)); }
  _monthLength(start) { let n = 1; while (n < 32 && this._cal(addDays$1(start, n)).d !== 1) n++; return n; }
  _firstDay() {
    if (this.hasAttribute('first-day')) return Number(this.getAttribute('first-day')) % 7;
    try {
      const l = new Intl.Locale(this._locale);
      const w = (l.getWeekInfo ? l.getWeekInfo() : l.weekInfo);
      if (w && w.firstDay) return w.firstDay % 7;
    } catch (_) { /* fall through */ }
    return /-(US|CA|SA|IL|JP|BR|IN)\b/.test(this._locale) || /^ar\b/.test(this._locale) ? 0 : 1;
  }

  // Build ----------------------------------------------------------------------
  _build() {
    this._made = []; // nodes created here, removed in disconnectedCallback
    const found = [...this.querySelectorAll('input:not([type="hidden"])')];
    this._inputs = found.length ? found.slice(0, this.range ? 2 : 1) : [document.createElement('input')];
    if (!found.length) { this.prepend(this._inputs[0]); this._made.push(this._inputs[0]); }
    this._names = this._inputs.map((i, k) => i.name || (k === 0 ? this.getAttribute('name') : '') || '');
    this._initial = this.hasAttribute('value') ? this.getAttribute('value') : this._inputs.map((i) => i.value).join(this.range ? '/' : '');
    const hint = this._hint();
    this._inputs.forEach((inp, i) => {
      inp.type = 'text';
      inp.removeAttribute('name');
      inp.classList.add('atlas-date-picker__input');
      inp.setAttribute('inputmode', 'numeric');
      if (!inp.hasAttribute('autocomplete')) inp.setAttribute('autocomplete', 'off');
      if (!inp.placeholder) inp.placeholder = hint;
      inp.dir = 'ltr';
      if (this.range) {
        // aria-labelledby would override aria-label and give both inputs the same name: fold the group label into a distinct aria-label.
        const own = this._t(i === 0 ? 'start' : 'end', i === 0 ? 'Start date' : 'End date');
        const ids = (inp.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
        const group = ids.map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim();
        if (ids.length) inp.removeAttribute('aria-labelledby');
        if (!inp.hasAttribute('aria-label') || ids.length) inp.setAttribute('aria-label', group ? `${group}, ${own}` : own);
      }
      if (!inp.min && this.getAttribute('min') == null && inp.getAttribute('min')) this.setAttribute('min', inp.getAttribute('min'));
      if (!inp.max && this.getAttribute('max') == null && inp.getAttribute('max')) this.setAttribute('max', inp.getAttribute('max'));
      inp.removeAttribute('min'); inp.removeAttribute('max');
    });

    this.control = this._inputs[0].closest('.atlas-date-picker__control');
    if (!this.control) {
      this.control = document.createElement('div');
      this.control.className = 'atlas-date-picker__control';
      this._inputs[0].before(this.control);
      this._inputs.forEach((i, k) => { if (k) { const sep = document.createElement('span'); sep.className = 'atlas-date-picker__sep'; sep.setAttribute('aria-hidden', 'true'); sep.textContent = '–'; this.control.appendChild(sep); } this.control.appendChild(i); });
      this._made.push(this.control);
    }
    this.toggleBtn = this.querySelector('.atlas-date-picker__toggle');
    if (!this.toggleBtn) {
      this.toggleBtn = document.createElement('button');
      this.toggleBtn.type = 'button';
      this.toggleBtn.className = 'atlas-date-picker__toggle';
      this.toggleBtn.innerHTML = SVG.calendar;
      this.control.appendChild(this.toggleBtn);
      this._made.push(this.toggleBtn);
    }
    this.toggleBtn.setAttribute('aria-haspopup', 'dialog');
    this.toggleBtn.setAttribute('aria-expanded', 'false');
    if (!this.toggleBtn.hasAttribute('aria-label')) this.toggleBtn.setAttribute('aria-label', this._t('choose-date', 'Choose date'));

    this._hiddenWrap = document.createElement('span');
    this._hiddenWrap.hidden = true;
    this.appendChild(this._hiddenWrap);
    this._made.push(this._hiddenWrap);

    this.popup = document.createElement('div');
    this.popup.className = 'atlas-date-picker__popup';
    this.popup.id = uid('atlas-date-picker');
    this.popup.setAttribute('role', 'dialog');
    this.popup.setAttribute('aria-modal', 'true');
    this.popup.setAttribute('aria-label', this._t('dialog', 'Choose date'));
    this.popup.hidden = true;
    if (canPopover$2) this.popup.setAttribute('popover', 'manual');
    this.toggleBtn.setAttribute('aria-controls', this.popup.id);
    // SECURITY: every string (including data-atlas-label-* values) is set with textContent/setAttribute, never parsed as HTML.
    const mk = (tag, cls, attrs = {}, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const navBtn = (dir, key, def, arrow) => {
      const bt = mk('button', 'atlas-date-picker__nav', { type: 'button', 'data-nav': String(dir), 'aria-label': this._t(key, def) });
      bt.innerHTML = arrow; // static constant, no interpolation
      return bt;
    };
    const header = mk('div', 'atlas-date-picker__header');
    header.append(
      navBtn(-1, 'prev-month', 'Previous month', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
      mk('div', 'atlas-date-picker__title', { 'aria-live': 'polite', 'aria-atomic': 'true' }),
      navBtn(1, 'next-month', 'Next month', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'));
    const table = mk('table', 'atlas-date-picker__grid', { role: 'grid' });
    table.append(document.createElement('thead'), document.createElement('tbody'));
    table.firstChild.appendChild(document.createElement('tr'));
    const footer = mk('div', 'atlas-date-picker__footer');
    footer.append(
      mk('button', 'atlas-date-picker__action', { type: 'button', 'data-action': 'today' }, this._t('today', 'Today')),
      mk('button', 'atlas-date-picker__action', { type: 'button', 'data-action': 'clear' }, this._t('clear', 'Clear')));
    this.popup.append(header, table, footer);
    this.appendChild(this.popup);
    this._made.push(this.popup);
    this.titleEl = this.popup.querySelector('.atlas-date-picker__title');
    this.titleEl.id = uid('atlas-date-title');
    this.grid = this.popup.querySelector('table');
    this.grid.setAttribute('aria-labelledby', this.titleEl.id);

    this._vals = this.range ? [null, null] : [null];
    this.value = this._initial || '';
    this._pick = 0;
    this._syncDisabled();
    this._bind();
  }

  _bind() {
    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    this._inputs.forEach((inp, i) => {
      on(inp, 'change', () => this._typed(inp, i));
      on(inp, 'keydown', (e) => { if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); this._pick = i; this._show(); } });
    });
    on(this.toggleBtn, 'click', () => {
      if (this.open) { this._hide('action'); return; }
      this._pick = this.range && this._vals[0] && !this._vals[1] ? 1 : 0;
      this._show();
    });
    on(this.popup, 'click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { if (nav.getAttribute('aria-disabled') !== 'true') this._moveMonth(Number(nav.dataset.nav)); return; }
      const act = e.target.closest('[data-action]');
      if (act) { act.dataset.action === 'today' ? this._select(this._today()) : this._clear(); return; }
      const day = e.target.closest('[data-date]');
      if (day && day.getAttribute('aria-disabled') !== 'true') this._select(parseIso$1(day.dataset.date));
    });
    on(this.popup, 'keydown', (e) => this._onKey(e));
    on(document, 'pointerdown', (e) => { if (this.open && !this.contains(e.target)) this._hide('outside'); });
    on(window, 'resize', () => this.open && this._position());
    on(window, 'scroll', () => this.open && this._position(), true);
    const form = this.closest('form');
    if (form) on(form, 'reset', () => setTimeout(() => { this.value = this._initial || ''; }));
    this._off = off;
  }

  // Value plumbing -------------------------------------------------------------
  _syncHidden() {
    this._hiddenWrap.replaceChildren();
    this._names.forEach((n, i) => {
      if (!n) return;
      const h = document.createElement('input');
      h.type = 'hidden'; h.name = n; h.value = this._vals[i] ? iso$1(this._vals[i]) : '';
      h.disabled = this.hasAttribute('disabled');
      this._hiddenWrap.appendChild(h);
    });
  }
  _syncDisabled() {
    const d = this.hasAttribute('disabled');
    this._inputs.forEach((i) => { i.disabled = d; });
    this.toggleBtn.disabled = d || this._inputs.every((i) => i.readOnly);
    this._syncHidden();
  }
  _inRange(d) { return !(this._min && d < this._min) && !(this._max && d > this._max); }
  _validate() {
    this._inputs.forEach((inp, i) => {
      const d = this._vals[i];
      let msg = '';
      if (inp.value.trim() && !d) msg = this._t('invalid', 'Enter a date as {format}', { format: this._hint() });
      else if (d && !this._inRange(d)) msg = this._t('out-of-range', 'Choose a date between {min} and {max}', { min: this._min ? this._fmt(this._min) : '…', max: this._max ? this._fmt(this._max) : '…' });
      inp.setCustomValidity(msg);
      if (msg) inp.setAttribute('aria-invalid', 'true'); else if (inp.getAttribute('aria-invalid') === 'true') inp.removeAttribute('aria-invalid');
    });
  }
  _typed(inp, i) {
    const text = inp.value;
    const d = this._parse(text);
    this._vals[i] = d;
    if (d) inp.value = this._fmt(d);
    this._syncHidden();
    this._validate();
    this._changed(d);
  }
  _changed(d) {
    emit(this, 'change', { value: this.value });
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
  _today() { const n = new Date(); return utc$1(n.getFullYear(), n.getMonth(), n.getDate()); }
  _clear() {
    this._vals = this.range ? [null, null] : [null];
    this._inputs.forEach((i) => { i.value = ''; });
    this._syncHidden(); this._validate(); this._changed(null);
    this._pick = 0; this._render();
  }

  _select(d) {
    if (!d || !this._inRange(d)) return;
    if (this.range) {
      if (this._pick === 0 || !this._vals[0]) { this._vals = [d, null]; this._pick = 1; this._inputs[1].value = ''; }
      else { const [a] = this._vals; this._vals = d < a ? [d, a] : [a, d]; this._pick = 0; }
      this._inputs.forEach((inp, i) => { inp.value = this._vals[i] ? this._fmt(this._vals[i]) : ''; });
      this._focus = d;
      this._syncHidden(); this._validate(); this._render(true);
      emit(this, 'select', { value: iso$1(d), date: d });
      if (this._vals[1]) { this._changed(d); this._hide('action'); } 
      return;
    }
    this._vals = [d];
    this._inputs[0].value = this._fmt(d);
    this._syncHidden(); this._validate();
    emit(this, 'select', { value: iso$1(d), date: d });
    this._changed(d);
    this._hide('action');
  }

  // Popup ----------------------------------------------------------------------
  _position() { placeFixed(this.popup, this.control); }

  _show() {
    if (this.toggleBtn.disabled || this.open) return;
    const base = this._vals[this._pick] || this._vals[0] || this._today();
    this._focus = this._inRange(base) ? base : (this._min || this._max || base);
    this._view = this._monthStart(this._focus);
    this.popup.hidden = false;
    if (canPopover$2) { try { this.popup.showPopover(); } catch (_) { /* already open */ } }
    this.toggleBtn.setAttribute('aria-expanded', 'true');
    this._render(true);
    this._position();
    emit(this, 'open', { source: 'date-picker' });
  }

  _hide(reason = 'action') {
    if (!this.open) return;
    if (canPopover$2) { try { this.popup.hidePopover(); } catch (_) { /* not open */ } }
    this.popup.hidden = true;
    this.toggleBtn.setAttribute('aria-expanded', 'false');
    emit(this, 'close', { reason, source: 'date-picker' });
    if (reason !== 'outside') this.toggleBtn.focus();
  }

  _moveMonth(n, keepDay = false) {
    let start = this._view;
    for (let k = 0; k < Math.abs(n); k++) start = n > 0 ? addDays$1(start, this._monthLength(start)) : this._monthStart(addDays$1(start, -1));
    const day = this._cal(this._focus).d;
    const len = this._monthLength(start);
    // Never move to a month entirely outside min/max (also for PageUp/PageDown and Shift+Page keys).
    if ((this._max && start > this._max) || (this._min && addDays$1(start, len - 1) < this._min)) return;
    this._view = start;
    let f = addDays$1(start, Math.min(day, len) - 1);
    if (this._min && f < this._min) f = this._min;
    if (this._max && f > this._max) f = this._max;
    this._focus = f;
    this._render(keepDay);
  }

  _render(focusDay = false) {
    const loc = `${this._locale}-u-ca-${this._calendar}`;
    const fd = this._firstDay();
    const nf = this._nf();
    this.titleEl.textContent = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC', ...nf }).format(this._view);
    const head = this.grid.querySelector('thead tr');
    head.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const wd = utc$1(2023, 0, 1 + ((fd + i) % 7)); // 2023-01-01 is a Sunday
      const th = document.createElement('th');
      th.scope = 'col';
      th.abbr = new Intl.DateTimeFormat(this._locale, { weekday: 'long', timeZone: 'UTC' }).format(wd);
      th.textContent = new Intl.DateTimeFormat(this._locale, { weekday: 'short', timeZone: 'UTC' }).format(wd);
      head.appendChild(th);
    }
    const body = this.grid.querySelector('tbody');
    body.replaceChildren();
    const len = this._monthLength(this._view);
    const lead = (this._view.getUTCDay() - fd + 7) % 7;
    const dayFmt = new Intl.DateTimeFormat(loc, { day: 'numeric', timeZone: 'UTC', ...nf });
    const fullFmt = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', ...nf });
    const today = this._today();
    const [a, b] = this._vals;
    let tr = document.createElement('tr');
    for (let i = 0; i < lead; i++) tr.appendChild(document.createElement('td'));
    for (let n = 0; n < len; n++) {
      const d = addDays$1(this._view, n);
      if (tr.children.length === 7) { body.appendChild(tr); tr = document.createElement('tr'); }
      const td = document.createElement('td');
      td.setAttribute('role', 'gridcell');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-date-picker__day';
      btn.dataset.date = iso$1(d);
      btn.textContent = dayFmt.format(d);
      btn.setAttribute('aria-label', fullFmt.format(d));
      btn.tabIndex = sameDay$1(d, this._focus) ? 0 : -1;
      const selected = sameDay$1(d, a) || sameDay$1(d, b);
      td.setAttribute('aria-selected', String(!!selected));
      if (this.range && a && b && d > a && d < b) btn.dataset.inRange = '';
      if (sameDay$1(d, today)) btn.setAttribute('aria-current', 'date');
      if (!this._inRange(d)) btn.setAttribute('aria-disabled', 'true');
      td.appendChild(btn);
      tr.appendChild(td);
    }
    while (tr.children.length < 7) tr.appendChild(document.createElement('td'));
    body.appendChild(tr);
    if (focusDay) { const f = body.querySelector('[tabindex="0"]'); if (f) f.focus(); }
    const prev = this.popup.querySelector('[data-nav="-1"]'), next = this.popup.querySelector('[data-nav="1"]');
    prev.setAttribute('aria-disabled', String(!!this._min && addDays$1(this._view, -1) < this._min));
    next.setAttribute('aria-disabled', String(!!this._max && addDays$1(this._view, len) > this._max));
  }

  _onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._hide('escape'); return; }
    if (e.key === 'Tab') { // modal: keep focus inside
      const f = [...this.popup.querySelectorAll('button:not([disabled]), [tabindex="0"]')].filter((x) => x.tabIndex >= 0);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (!e.target.closest('.atlas-date-picker__grid')) return;
    const rtl = isRtl$1(this.popup);
    const fd = this._firstDay();
    let d = this._focus;
    switch (e.key) {
      case 'ArrowLeft': d = addDays$1(d, rtl ? 1 : -1); break;
      case 'ArrowRight': d = addDays$1(d, rtl ? -1 : 1); break;
      case 'ArrowUp': d = addDays$1(d, -7); break;
      case 'ArrowDown': d = addDays$1(d, 7); break;
      case 'Home': d = addDays$1(d, -((d.getUTCDay() - fd + 7) % 7)); break;
      case 'End': d = addDays$1(d, 6 - ((d.getUTCDay() - fd + 7) % 7)); break;
      case 'PageUp': e.preventDefault(); this._moveMonth(e.shiftKey ? -12 : -1, true); return;
      case 'PageDown': e.preventDefault(); this._moveMonth(e.shiftKey ? 12 : 1, true); return;
      default: return;
    }
    e.preventDefault();
    this._focus = d;
    const same = iso$1(this._monthStart(d)) === iso$1(this._view);
    if (!same) this._view = this._monthStart(d);
    this._render(true);
  }
}

function define$3(tag = 'atlas-date-picker') {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, AtlasDatePicker);
}

