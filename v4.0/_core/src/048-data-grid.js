// ==========================================================================
// Component: data-grid (Atlas.data)
// ==========================================================================
// Atlas data-grid: light-DOM Custom Element <atlas-data-grid> wrapping a server-rendered <table>.
// Without JS (or before define) it is a normal scrollable table. With JS the table becomes an APG Data Grid:
//   - one tab stop (roving tabindex on cells), arrows / Home / End / Ctrl+Home / Ctrl+End / PageUp / PageDown
//   - Enter / F2 edit a [data-atlas-editable] cell, Esc cancels; Enter on cells with links/buttons moves focus into them, Esc returns
//   - Space toggles row selection (selectable="single|multiple"), Ctrl+A selects all
//   - Enter / Space on a [data-atlas-sortable] header sorts (aria-sort); sort="manual" only emits the event
//   - column resize: pointer drag, plus the WCAG 2.5.7 alternatives Ctrl+Shift+Arrow (keyboard) and click on the handle (single pointer)
//   - RTL aware: Left/Right follow visual direction; "widen" always means towards the inline end
// No side effects on import: call define() (or Atlas.init in atlas.js) to register the element.

const INTERACTIVE = 'a[href], button, input:not(.atlas-data-grid__editor), select, textarea, [tabindex]:not(td):not(th)';
const REM = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const MIN_COL = 5;   // rem, mirrors --atlas-data-grid-min-col default
const MAX_COL = 40;  // rem

class AtlasDataGrid extends HTMLElement {
  static get observedAttributes() { return ['selectable', 'page-size']; }

  get selectable() { return this.getAttribute('selectable') || 'none'; }
  set selectable(v) { this.setAttribute('selectable', v); }
  get pageSize() { return Number(this.getAttribute('page-size')) || 10; }
  set pageSize(v) { this.setAttribute('page-size', String(v)); }
  get table() { return this.querySelector('table'); }
  get selectedRows() { return [...this.querySelectorAll('tbody tr[aria-selected="true"]')]; }

  connectedCallback() {
    if (this._abort || !this.table) return;
    this._abort = new AbortController();
    this.setAttribute('data-atlas-ready', '');
    this._pos = { r: 0, c: 0 };
    this._setup();
    const { signal } = this._abort;
    this.addEventListener('keydown', (e) => this._onKeydown(e), { signal });
    this.addEventListener('focusin', (e) => this._onFocusin(e), { signal });
    this.addEventListener('click', (e) => this._onClick(e), { signal });
    this.addEventListener('change', (e) => this._onChange(e), { signal });
    this.addEventListener('pointerdown', (e) => this._onPointerdown(e), { signal });
    this.addEventListener('dblclick', (e) => this._onDblclick(e), { signal });
    // Consumers that window or replace rows just mutate tbody; we re-sync roving tabindex and indices.
    this._observer = new MutationObserver(() => { cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => this.refresh()); });
    this._observer.observe(this.table, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    this._abort?.abort();
    this._abort = null;
    this._observer?.disconnect();
    this.removeAttribute('data-atlas-ready');
  }

  attributeChangedCallback() { if (this._abort) this.refresh(); }

  // ---- model -------------------------------------------------------------
  get _rows() { return [...this.table.rows]; }
  get _bodyRows() { return [...(this.table.tBodies[0]?.rows ?? [])]; }
  _cell(r, c) {
    const row = this._rows[r];
    if (!row) return null;
    return row.cells[Math.max(0, Math.min(c, row.cells.length - 1))] ?? null;
  }
  _locate(cell) {
    const row = cell.parentElement;
    return { r: this._rows.indexOf(row), c: [...row.cells].indexOf(cell) };
  }

  _setup() {
    const table = this.table;
    table.setAttribute('role', 'grid');
    if (!table.hasAttribute('aria-label') && !table.hasAttribute('aria-labelledby')) {
      const cap = table.caption;
      if (cap) { if (!cap.id) cap.id = uid('atlas-data-grid-caption'); table.setAttribute('aria-labelledby', cap.id); }
    }
    this._ensureCols();
    this._buildResizers();
    this.refresh();
  }

  refresh() {
    const table = this.table;
    if (!table) return;
    const multi = this.selectable === 'multiple';
    if (this.selectable !== 'none') {
      if (multi) table.setAttribute('aria-multiselectable', 'true'); else table.removeAttribute('aria-multiselectable');
      this._bodyRows.forEach((row) => { if (!row.hasAttribute('aria-selected')) row.setAttribute('aria-selected', 'false'); });
    } else {
      table.removeAttribute('aria-multiselectable');
    }
    // Windowed data: when aria-rowcount is larger than the DOM, keep author indices; fill any that are missing.
    if (table.hasAttribute('aria-rowcount')) {
      this._rows.forEach((row, i) => {
        if (!row.hasAttribute('aria-rowindex')) row.setAttribute('aria-rowindex', String(i + 1));
      });
    }
    // aria-readonly: on the grid when nothing is editable, otherwise on each non-editable data cell.
    const anyEditable = !!table.querySelector('td[data-atlas-editable]');
    if (anyEditable) table.removeAttribute('aria-readonly'); else table.setAttribute('aria-readonly', 'true');
    this._rows.forEach((row) => [...row.cells].forEach((cell, i) => {
      if (cell.tagName === 'TD' && !cell.hasAttribute('role')) cell.setAttribute('role', 'gridcell');
      if (cell.tagName === 'TD' && anyEditable && !cell.hasAttribute('data-atlas-editable')) cell.setAttribute('aria-readonly', 'true');
      if (table.hasAttribute('aria-colcount') && !cell.hasAttribute('aria-colindex')) cell.setAttribute('aria-colindex', String(i + 1));
      if (!cell.hasAttribute('tabindex')) cell.setAttribute('tabindex', '-1');
      cell.querySelectorAll(INTERACTIVE).forEach((el) => el.setAttribute('tabindex', '-1'));
    }));
    this._ensureCols(); // columns can arrive after init; keep one <col> per column before any resize reads them
    this._buildResizers();
    // Keep roving position inside bounds (rows may have been removed), then give it the single tab stop.
    const rows = this._rows;
    this._pos.r = Math.min(this._pos.r, Math.max(0, rows.length - 1));
    this._applyRoving();
    this._syncSelectionUi();
  }

  _applyRoving() {
    const active = this._cell(this._pos.r, this._pos.c);
    this.table.querySelectorAll('[role="gridcell"][tabindex="0"], th[tabindex="0"]').forEach((c) => { if (c !== active) c.setAttribute('tabindex', '-1'); });
    active?.setAttribute('tabindex', '0');
  }

  focusCell(r, c, { focus = true } = {}) {
    const rows = this._rows;
    const row = Math.max(0, Math.min(r, rows.length - 1));
    const cell = this._cell(row, c);
    if (!cell) return;
    this._pos = { r: row, c: [...cell.parentElement.cells].indexOf(cell) };
    this._applyRoving();
    if (focus) cell.focus();
  }

  // ---- events ------------------------------------------------------------
  _onFocusin(e) {
    const cell = e.target.closest?.('th, td');
    if (!cell || !this.table.contains(cell)) return;
    this._pos = this._locate(cell);
    this._applyRoving();
  }

  _onKeydown(e) {
    const target = e.target;
    const cell = target.closest?.('th, td');
    if (!cell || !this.table.contains(cell)) return;
    // Inside an editor
    if (target.classList.contains('atlas-data-grid__editor')) {
      if (e.key === 'Enter') { e.preventDefault(); this._endEdit(cell, true); }
      else if (e.key === 'Escape') { e.preventDefault(); this._endEdit(cell, false); }
      else if (e.key === 'Tab') this._endEdit(cell, true); // focus returns to the cell, then Tab continues from there
      return;
    }
    // Inside a widget (link/button/input) within a cell: Esc returns to the cell, everything else is native.
    if (target !== cell) {
      if (e.key === 'Escape') { e.preventDefault(); cell.focus(); }
      return;
    }
    const rtl = isRtl(this);
    const { r, c } = this._locate(cell);
    const last = this._rows.length - 1;
    const lastCol = cell.parentElement.cells.length - 1;
    const ctrl = e.ctrlKey || e.metaKey;
    let handled = true;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowLeft': {
        const visual = e.key === 'ArrowRight' ? 1 : -1; // direction on screen
        if (ctrl && e.shiftKey) { this._resizeStep(cell, rtl ? -visual : visual); break; } // widen = towards inline end
        this.focusCell(r, c + (rtl ? -visual : visual)); // logical column step flips in RTL
        break;
      }
      case 'ArrowDown': this.focusCell(r + 1, c); break;
      case 'ArrowUp': this.focusCell(r - 1, c); break;
      case 'Home': ctrl ? this.focusCell(0, 0) : this.focusCell(r, 0); break;
      case 'End': ctrl ? this.focusCell(last, lastCol) : this.focusCell(r, lastCol); break;
      case 'PageDown': this.focusCell(r + this.pageSize, c); break;
      case 'PageUp': this.focusCell(r - this.pageSize, c); break;
      case 'Enter': case 'F2': {
        if (cell.tagName === 'TH' && cell.hasAttribute('data-atlas-sortable') && e.key === 'Enter') this._sortBy(cell);
        else if (cell.matches('td[data-atlas-editable]')) this._startEdit(cell);
        else { const widget = cell.querySelector(INTERACTIVE); if (widget) widget.focus(); else handled = false; }
        break;
      }
      case ' ': {
        if (cell.tagName === 'TH' && cell.hasAttribute('data-atlas-sortable')) this._sortBy(cell);
        else if (cell.tagName === 'TH' && cell.querySelector('.atlas-data-grid__select-cell input, input[type="checkbox"]') && this.selectable === 'multiple') this._toggleAll();
        else if (this.selectable !== 'none' && cell.parentElement.parentElement === this.table.tBodies[0]) this._toggleRow(cell.parentElement);
        else handled = false;
        break;
      }
      case '+': case '=': case '-': case '_': case '0': {
        // Second keyboard route for column width (Ctrl+Arrow is Spaces/Mission Control on macOS): + widens, - narrows, 0 resets.
        if (cell.tagName !== 'TH' || !cell.hasAttribute('data-atlas-resizable') || ctrl || e.altKey) { handled = false; break; }
        if (e.key === '0') this._resetWidth(cell); else this._resizeStep(cell, e.key === '-' || e.key === '_' ? -1 : 1);
        break;
      }
      case 'a': case 'A':
        if (ctrl && this.selectable === 'multiple') this._setAll(true); else handled = false;
        break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }

  _onClick(e) {
    const btn = e.target.closest('.atlas-data-grid__resize-btn');
    if (btn && this.table.contains(btn)) {
      const th = btn.closest('th');
      this._resizeStep(th, btn.getAttribute('data-atlas-resize') === 'wider' ? 1 : -1);
      e.stopPropagation();
      return;
    }
    if (e.target.closest('.atlas-data-grid__resizer')) return;
    const th = e.target.closest('th[data-atlas-sortable]');
    if (th && this.table.contains(th)) this._sortBy(th);
  }

  _onChange(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox' || this.selectable === 'none') return;
    const cell = input.closest('th, td');
    if (!cell || !this.table.contains(cell)) return;
    if (cell.tagName === 'TH') this._setAll(input.checked);
    else this._setRow(cell.parentElement, input.checked);
  }

  // ---- sorting -----------------------------------------------------------
  _sortBy(th, direction) {
    const dir = direction || (th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending');
    this.table.querySelectorAll('thead th[aria-sort]').forEach((o) => { if (o !== th) o.removeAttribute('aria-sort'); });
    th.setAttribute('aria-sort', dir);
    const index = [...th.parentElement.cells].indexOf(th);
    const key = th.getAttribute('data-atlas-key') || String(index);
    if (this.getAttribute('sort') !== 'manual') {
      const body = this.table.tBodies[0];
      const compare = makeComparer(this.closest('[lang]')?.lang);
      const sign = dir === 'ascending' ? 1 : -1;
      const rows = [...body.rows].sort((a, b) => sign * compare(cellValue(a.cells[index]), cellValue(b.cells[index])));
      body.append(...rows);
    }
    emit(this, 'sort', { key, direction: dir, source: 'data-grid' });
    announce(`${label(this, 'sorted', 'Sorted by')} ${this._thText(th)}, ${dir}`);
  }

  sort(key, direction = 'ascending') {
    const th = [...this.table.querySelectorAll('thead th[data-atlas-sortable]')].find((h, i) => (h.getAttribute('data-atlas-key') || String(i)) === String(key));
    if (th) this._sortBy(th, direction);
  }

  // ---- selection ---------------------------------------------------------
  _rowId(row) { return row.getAttribute('data-atlas-id') ?? String(this._bodyRows.indexOf(row)); }

  _setRow(row, on, { silent = false } = {}) {
    if (this.selectable === 'single' && on) this._bodyRows.forEach((o) => { if (o !== row) o.setAttribute('aria-selected', 'false'); });
    row.setAttribute('aria-selected', String(on));
    this._syncSelectionUi();
    if (!silent) this._announceSelection(row);
  }
  _toggleRow(row) { this._setRow(row, row.getAttribute('aria-selected') !== 'true'); }
  _toggleAll() { this._setAll(this.selectedRows.length !== this._bodyRows.length); }
  _setAll(on) {
    this._bodyRows.forEach((row) => row.setAttribute('aria-selected', String(on)));
    this._syncSelectionUi();
    this._announceSelection(null);
  }
  _announceSelection(item) {
    const value = this.selectedRows.map((r) => this._rowId(r));
    emit(this, 'select', { value, item, source: 'data-grid' });
    announce(`${value.length} ${label(this, 'selected', 'selected')}`);
  }
  _syncSelectionUi() {
    const rows = this._bodyRows;
    rows.forEach((row) => {
      const cb = row.querySelector('input[type="checkbox"]');
      if (cb) cb.checked = row.getAttribute('aria-selected') === 'true';
    });
    const head = this.table.tHead?.querySelector('input[type="checkbox"]');
    if (head) {
      const n = this.selectedRows.length;
      head.checked = rows.length > 0 && n === rows.length;
      head.indeterminate = n > 0 && n < rows.length;
    }
  }

  // ---- editing -----------------------------------------------------------
  _startEdit(cell) {
    if (cell.hasAttribute('data-atlas-editing')) return;
    const previous = cell.getAttribute('data-atlas-value') ?? cell.textContent.trim();
    cell._atlasNodes = [...cell.childNodes];
    const input = document.createElement('input');
    input.className = 'atlas-data-grid__editor';
    input.type = cell.getAttribute('data-atlas-type') === 'number' ? 'number' : 'text';
    input.value = previous;
    const th = this.table.tHead?.rows[0]?.cells[this._locate(cell).c];
    input.setAttribute('aria-label', th ? this._thText(th) : label(this, 'cell', 'Cell'));
    cell.setAttribute('data-atlas-editing', '');
    cell.textContent = '';
    cell.append(input);
    cell._atlasPrevious = previous;
    input.focus();
    input.select();
    input.addEventListener('blur', () => { if (cell.hasAttribute('data-atlas-editing')) this._endEdit(cell, true, { refocus: false }); }, { once: true });
  }

  _endEdit(cell, commit, { refocus = true } = {}) {
    const input = cell.querySelector('.atlas-data-grid__editor');
    if (!input) return;
    const previous = cell._atlasPrevious;
    const value = input.value;
    const { r, c } = this._locate(cell);
    const th = this.table.tHead?.rows[0]?.cells[c];
    const detail = { value, previous, key: th?.getAttribute('data-atlas-key') || String(c), item: cell.parentElement, source: 'data-grid' };
    if (commit && value !== previous) {
      if (emit(this, 'beforechange', detail, { cancelable: true }).defaultPrevented) { input.focus(); return; }
      cell.textContent = value;
      if (cell.hasAttribute('data-atlas-value')) cell.setAttribute('data-atlas-value', value);
      cell.removeAttribute('data-atlas-editing');
      emit(this, 'change', detail);
    } else {
      cell.replaceChildren(...cell._atlasNodes);
      cell.removeAttribute('data-atlas-editing');
    }
    cell._atlasNodes = null;
    if (refocus) this.focusCell(r, c);
  }

  // ---- column resize -----------------------------------------------------
  _ensureCols() {
    const table = this.table;
    const head = table.tHead?.rows[0];
    if (!head) return;
    let group = table.querySelector('colgroup');
    if (!group) {
      group = document.createElement('colgroup');
      table.prepend(group);
    }
    // Markup may ship its own colgroup. Expand a spanning col into one col per column it covers, then top up
    // anything still missing, so every column position maps to its own <col> and nothing indexes undefined.
    group.querySelectorAll('col[span]').forEach((col) => {
      const span = Math.max(1, Number(col.getAttribute('span')) || 1);
      col.removeAttribute('span');
      const width = col.style.getPropertyValue('--_w');
      for (let i = 1; i < span; i += 1) {
        const copy = document.createElement('col');
        if (width) copy.style.setProperty('--_w', width);
        col.after(copy);
      }
    });
    const have = group.querySelectorAll('col').length;
    if (have >= head.cells.length) return;
    [...head.cells].slice(have).forEach((th) => {
      const col = document.createElement('col');
      const w = parseFloat(th.getAttribute('data-atlas-width'));
      if (w) col.style.setProperty('--_w', `${w}rem`);
      group.append(col);
    });
  }

  _buildResizers() {
    const head = this.table.tHead?.rows[0];
    if (!head) return;
    const all = this.hasAttribute('resizable');
    [...head.cells].forEach((th) => {
      if (!(all || th.hasAttribute('data-atlas-resizable'))) return;
      if (th.classList.contains('atlas-data-grid__select-cell')) { th.removeAttribute('data-atlas-resizable'); return; }
      th.setAttribute('data-atlas-resizable', '');
      if (th.querySelector('.atlas-data-grid__resizer')) return;
      const handle = document.createElement('span');
      handle.className = 'atlas-data-grid__resizer';
      handle.setAttribute('aria-hidden', 'true');
      th.append(handle);
      const name = this._thText(th);
      const group = document.createElement('span');
      group.className = 'atlas-data-grid__resize-buttons';
      group.setAttribute('aria-hidden', 'true'); // pointer/touch route only; keyboard and screen reader users have + / - / 0 and Ctrl+Shift+Arrow
      [['narrower', '\u2212', label(this, 'narrower', 'Narrower')], ['wider', '+', label(this, 'wider', 'Wider')]].forEach(([dir, glyph, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-data-grid__resize-btn';
        b.setAttribute('data-atlas-resize', dir);
        b.setAttribute('tabindex', '-1');
        b.setAttribute('aria-label', `${text}: ${name}`);
        b.textContent = glyph;
        group.append(b);
      });
      th.append(group);
    });
  }

  _colFor(th) { return this.table.querySelectorAll('col')[[...th.parentElement.cells].indexOf(th)]; }

  // Freeze every column at its rendered width so a single column can change without the others shifting.
  _materialize() {
    if (this._materialized) return;
    this._materialized = true;
    const head = this.table.tHead.rows[0];
    const rem = REM();
    // Two passes: measure everything first, then write, otherwise each write re-flows the columns still to be measured.
    const widths = [...head.cells].map((th) => th.getBoundingClientRect().width / rem);
    [...head.cells].forEach((th, i) => {
      const col = this._colFor(th);
      if (col) col.style.setProperty('--_w', `${widths[i]}rem`);
      th.setAttribute('data-atlas-initial-width', String(widths[i]));
    });
    this.setAttribute('data-sized', '');
  }

  _setWidth(th, rems) {
    const width = Math.max(MIN_COL, Math.min(MAX_COL, rems));
    this._materialize();
    this._colFor(th).style.setProperty('--_w', `${width}rem`);
    const total = [...this.table.querySelectorAll('col')].reduce((sum, col) => sum + parseFloat(col.style.getPropertyValue('--_w') || '0'), 0);
    this.table.style.setProperty('--_total-w', `${total}rem`);
    return width;
  }

  _currentWidth(th) { return th.getBoundingClientRect().width / REM(); }

  // direction: +1 widens, -1 narrows (always relative to the inline end, so it is RTL-correct).
  _resizeStep(th, direction) {
    if (!th.hasAttribute('data-atlas-resizable')) return;
    const step = Number(this.getAttribute('resize-step')) || 2;
    const width = this._setWidth(th, this._currentWidth(th) + direction * step);
    emit(this, 'resize', { key: this._thKey(th), value: width, source: 'data-grid' });
    announce(`${this._thText(th)} ${label(this, 'width', 'width')} ${Math.round(width * REM())}px`);
  }

  _resetWidth(th) {
    this._materialize();
    const width = this._setWidth(th, parseFloat(th.getAttribute('data-atlas-initial-width')) || MIN_COL);
    emit(this, 'resize', { key: this._thKey(th), value: width, source: 'data-grid' });
  }

  // Header text without the resize grips and buttons we injected.
  _thText(th) {
    return [...th.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('.atlas-data-grid__resizer, .atlas-data-grid__resize-buttons'))).map((n) => n.textContent).join('').trim();
  }

  _thKey(th) { return th.getAttribute('data-atlas-key') || String([...th.parentElement.cells].indexOf(th)); }

  _onPointerdown(e) {
    const handle = e.target.closest('.atlas-data-grid__resizer');
    if (!handle || e.button !== 0) return;
    const th = handle.closest('th');
    e.preventDefault();
    const rtl = isRtl(this);
    const startX = e.clientX;
    const startWidth = this._currentWidth(th);
    let moved = false;
    handle.setPointerCapture(e.pointerId);
    handle.setAttribute('data-active', '');
    this.setAttribute('data-resizing', '');
    const move = (ev) => {
      const delta = (ev.clientX - startX) * (rtl ? -1 : 1);
      if (Math.abs(delta) > 3) moved = true;
      if (moved) this._setWidth(th, startWidth + delta / REM());
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      handle.removeAttribute('data-active');
      this.removeAttribute('data-resizing');
      // A press and release without movement does nothing: a slip must never change a column width.
      if (moved) emit(this, 'resize', { key: this._thKey(th), value: this._currentWidth(th), source: 'data-grid' });
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }

  _onDblclick(e) {
    const handle = e.target.closest('.atlas-data-grid__resizer');
    if (handle) {
      this._resetWidth(handle.closest('th'));
      return;
    }
    const cell = e.target.closest('td[data-atlas-editable]');
    if (cell && this.table.contains(cell)) this._startEdit(cell);
  }
}

function define$1(name = 'atlas-data-grid') {
  if (typeof customElements !== 'undefined' && !customElements.get(name)) customElements.define(name, AtlasDataGrid);
}

// Atlas.init() contract: registers the element (idempotent) and returns a no-op teardown (elements clean up themselves).
function init$A(root = document) {
  define$1();
  return () => {};
}

