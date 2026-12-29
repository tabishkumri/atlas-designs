// ==========================================================================
// Shared: calendar engine for Atlas.extended
// ==========================================================================
// Shared month-grid engine for calendar and date-range (extended group). Not a public component.
// All date maths is done on UTC midnight Date objects, so DST never shifts a day.
// SECURITY: every string is set with textContent/setAttribute; nothing is parsed as HTML.

const DAY = 86400000;
const utc = (y, m, d) => new Date(Date.UTC(y, m, d));
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const iso = (d) => d.toISOString().slice(0, 10);
const parseIso = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s || '').trim());
  if (!m) return null;
  const d = utc(+m[1], +m[2] - 1, +m[3]);
  return iso(d) === s.trim() ? d : null;
};
const sameDay = (a, b) => !!a && !!b && a.getTime() === b.getTime();
const todayUtc = () => { const n = new Date(); return utc(n.getFullYear(), n.getMonth(), n.getDate()); };
const monthStart = (d) => utc(d.getUTCFullYear(), d.getUTCMonth(), 1);
const addMonths = (d, n) => utc(d.getUTCFullYear(), d.getUTCMonth() + n, 1);
const monthLen = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
const clampDate = (d, min, max) => (min && d < min ? min : max && d > max ? max : d);

function firstDayOf(locale, override) {
  if (override !== null && override !== undefined && override !== '' && !Number.isNaN(Number(override))) return ((Number(override) % 7) + 7) % 7;
  try {
    const l = new Intl.Locale(locale);
    const w = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo;
    if (w && w.firstDay) return w.firstDay % 7;
  } catch (_) { /* fall through */ }
  return /-(US|CA|SA|IL|JP|BR|IN)\b/.test(locale) || /^ar\b/.test(locale) ? 0 : 1;
}

const CHEVRON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PREV = CHEVRON('M15 6l-6 6 6 6');
const NEXT = CHEVRON('M9 6l6 6-6 6');

const mk$1 = (tag, cls, attrs = {}, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

/**
 * Month grid(s) inside `host`.
 * o: { months, locale, numerals, firstDay, min, max, isDisabled(d), cell(d) -> {selected, range, preview},
 *      onActivate(d), onFocus(d), onNavigate(view), t(key, fallback, vars), rtl() }
 * Returns a controller: { view, focusDate, setFocus, paint, rebuild, destroy, focusButton }.
 */
function createEngine(host, o) {
  const months = Math.max(1, o.months || 1);
  const id = uid('atlas-cal');
  const t = o.t || ((k, d) => d);
  let focus = o.initialFocus || todayUtc();
  let view = monthStart(focus);
  let live;
  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };

  const wrap = mk$1('div', 'atlas-calendar__months');
  live = mk$1('div', 'atlas-calendar__live', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  host.append(wrap, live);

  const nf = () => ({ numberingSystem: o.numerals || 'latn' });
  const fmt = (opts) => new Intl.DateTimeFormat(o.locale, { timeZone: 'UTC', ...opts, ...nf() });
  const inBounds = (d) => !(o.min && d < o.min) && !(o.max && d > o.max);
  const disabled = (d) => !inBounds(d) || !!(o.isDisabled && o.isDisabled(d));
  const lastVisible = () => addDays(addMonths(view, months), -1);
  const monthTitle = (m) => fmt({ month: 'long', year: 'numeric' }).format(m);
  const rangeTitle = () => (months === 1 ? monthTitle(view) : t('range-title', '{start} to {end}', { start: monthTitle(view), end: monthTitle(addMonths(view, months - 1)) }));

  function rebuild(announce = false) {
    const ae = document.activeElement;
    const hadFocus = wrap.contains(ae) ? (ae.dataset.nav ? `[data-nav="${ae.dataset.nav}"]` : '.atlas-calendar__day[tabindex="0"]') : null;
    wrap.replaceChildren();
    const fd = firstDayOf(o.locale, o.firstDay);
    for (let i = 0; i < months; i++) {
      const first = addMonths(view, i);
      const len = monthLen(first);
      const block = mk$1('div', 'atlas-calendar__month');
      const header = mk$1('div', 'atlas-calendar__header');
      const title = mk$1('div', 'atlas-calendar__title', { id: `${id}-t${i}` }, monthTitle(first));
      const nav = (dir, label, svg) => {
        const b = mk$1('button', 'atlas-calendar__nav', { type: 'button', 'data-nav': String(dir), 'aria-label': label });
        b.innerHTML = svg; // static constant
        return b;
      };
      header.append(
        i === 0 ? nav(-1, t('prev-month', 'Previous month'), PREV) : mk$1('span', 'atlas-calendar__nav-gap', { 'aria-hidden': 'true' }),
        title,
        i === months - 1 ? nav(1, t('next-month', 'Next month'), NEXT) : mk$1('span', 'atlas-calendar__nav-gap', { 'aria-hidden': 'true' }));
      const table = mk$1('table', 'atlas-calendar__grid', { role: 'grid', 'aria-labelledby': title.id });
      const thead = mk$1('thead');
      const hr = mk$1('tr');
      for (let k = 0; k < 7; k++) {
        const wd = utc(2023, 0, 1 + ((fd + k) % 7)); // 2023-01-01 is a Sunday
        const th = mk$1('th', '', { scope: 'col', abbr: fmt({ weekday: 'long' }).format(wd) }, fmt({ weekday: 'short' }).format(wd));
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      const tbody = mk$1('tbody');
      const lead = (first.getUTCDay() - fd + 7) % 7;
      let tr = mk$1('tr');
      for (let k = 0; k < lead; k++) tr.appendChild(mk$1('td', 'atlas-calendar__blank', { role: 'presentation' }));
      const dayFmt = fmt({ day: 'numeric' });
      const fullFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      for (let n = 0; n < len; n++) {
        const d = addDays(first, n);
        if (tr.children.length === 7) { tbody.appendChild(tr); tr = mk$1('tr'); }
        const td = mk$1('td', 'atlas-calendar__cell', { role: 'gridcell' });
        const btn = mk$1('button', 'atlas-calendar__day', { type: 'button', 'data-date': iso(d), 'aria-label': fullFmt.format(d), tabindex: '-1' }, dayFmt.format(d));
        td.appendChild(btn);
        tr.appendChild(td);
      }
      while (tr.children.length < 7) tr.appendChild(mk$1('td', 'atlas-calendar__blank', { role: 'presentation' }));
      tbody.appendChild(tr);
      table.append(thead, tbody);
      block.append(header, table);
      wrap.appendChild(block);
    }
    paint();
    if (announce) live.textContent = rangeTitle();
    if (hadFocus) { const again = wrap.querySelector(hadFocus); if (again) again.focus({ preventScroll: true }); }
  }

  function paint() {
    const today = todayUtc();
    for (const btn of wrap.querySelectorAll('.atlas-calendar__day')) {
      const d = parseIso(btn.dataset.date);
      const td = btn.parentElement;
      const st = (o.cell && o.cell(d)) || {};
      td.setAttribute('aria-selected', String(!!st.selected));
      if (st.range) td.setAttribute('data-range', st.range); else td.removeAttribute('data-range');
      if (st.preview) td.setAttribute('data-preview', st.preview); else td.removeAttribute('data-preview');
      if (sameDay(d, today)) btn.setAttribute('aria-current', 'date'); else btn.removeAttribute('aria-current');
      if (disabled(d)) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
      btn.tabIndex = sameDay(d, focus) ? 0 : -1;
    }
    const prev = wrap.querySelector('[data-nav="-1"]');
    const next = wrap.querySelector('[data-nav="1"]');
    if (prev) prev.setAttribute('aria-disabled', String(!!o.min && addDays(view, -1) < o.min));
    if (next) next.setAttribute('aria-disabled', String(!!o.max && addDays(lastVisible(), 1) > o.max));
    if (!wrap.querySelector('.atlas-calendar__day[tabindex="0"]')) {
      // Focus date is outside the visible months (programmatic change): fall back to the first enabled day.
      const first = wrap.querySelector('.atlas-calendar__day');
      if (first) first.tabIndex = 0;
    }
  }

  const buttonFor = (d) => wrap.querySelector(`.atlas-calendar__day[data-date="${iso(d)}"]`);
  const visible = (d) => d >= view && d <= lastVisible();

  /** Move the roving focus date (clamped to min/max), scroll the view to show it, optionally focus the button. */
  function setFocus(d, { move = true, announce = true } = {}) {
    d = clampDate(d, o.min, o.max);
    const changed = !visible(d);
    focus = d;
    if (changed) {
      view = d < view ? monthStart(d) : addMonths(monthStart(d), -(months - 1));
      rebuild(announce);
      if (o.onNavigate) o.onNavigate(view);
    } else paint();
    if (move) { const b = buttonFor(d); if (b) b.focus(); }
    if (o.onFocus) o.onFocus(d);
  }

  function moveMonths(n, { keepFocus = true } = {}) {
    let nv = addMonths(view, n);
    // Never leave a month window that is entirely outside min/max.
    if ((o.max && nv > o.max) || (o.min && addDays(addMonths(nv, months), -1) < o.min)) return false;
    const day = focus.getUTCDate();
    view = nv;
    const base = addMonths(focus, n);
    focus = clampDate(utc(base.getUTCFullYear(), base.getUTCMonth(), Math.min(day, monthLen(base))), o.min, o.max);
    if (!visible(focus)) focus = clampDate(focus < view ? view : lastVisible(), o.min, o.max);
    rebuild(true);
    if (o.onNavigate) o.onNavigate(view);
    if (keepFocus) { const b = buttonFor(focus); if (b) b.focus(); }
    if (o.onFocus) o.onFocus(focus);
    return true;
  }

  on(wrap, 'click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      if (nav.getAttribute('aria-disabled') !== 'true') {
        moveMonths(Number(nav.dataset.nav), { keepFocus: false }); // rebuild() puts focus back on the same nav button
      }
      return;
    }
    const day = e.target.closest('.atlas-calendar__day');
    if (!day) return;
    const d = parseIso(day.dataset.date);
    focus = d;
    paint();
    if (day.getAttribute('aria-disabled') === 'true') return;
    if (o.onActivate) o.onActivate(d);
  });
  on(wrap, 'focusin', (e) => {
    const day = e.target.closest('.atlas-calendar__day');
    if (!day) return;
    const d = parseIso(day.dataset.date);
    if (!sameDay(d, focus)) { focus = d; wrap.querySelectorAll('.atlas-calendar__day[tabindex="0"]').forEach((b) => { b.tabIndex = -1; }); day.tabIndex = 0; }
    if (o.onFocus) o.onFocus(d);
  });
  on(wrap, 'pointerover', (e) => {
    const day = e.target.closest?.('.atlas-calendar__day');
    if (day && o.onHover) o.onHover(parseIso(day.dataset.date));
  });
  on(wrap, 'pointerleave', () => { if (o.onHover) o.onHover(null); });
  on(wrap, 'keydown', (e) => {
    const day = e.target.closest('.atlas-calendar__day');
    if (!day || e.ctrlKey || e.metaKey || e.altKey) return;
    const rtl = o.rtl ? o.rtl() : false;
    const fd = firstDayOf(o.locale, o.firstDay);
    const dow = (focus.getUTCDay() - fd + 7) % 7;
    let d = focus;
    switch (e.key) {
      case 'ArrowLeft': d = addDays(focus, rtl ? 1 : -1); break;
      case 'ArrowRight': d = addDays(focus, rtl ? -1 : 1); break;
      case 'ArrowUp': d = addDays(focus, -7); break;
      case 'ArrowDown': d = addDays(focus, 7); break;
      case 'Home': d = addDays(focus, -dow); break;
      case 'End': d = addDays(focus, 6 - dow); break;
      case 'PageUp': e.preventDefault(); moveMonths(e.shiftKey ? -12 : -1); return;
      case 'PageDown': e.preventDefault(); moveMonths(e.shiftKey ? 12 : 1); return;
      default: return;
    }
    e.preventDefault();
    if (!inBounds(d)) return; // stay put at the min/max edge
    setFocus(d);
  });

  rebuild();
  return {
    get view() { return view; },
    get focus() { return focus; },
    paint,
    rebuild,
    setFocus,
    setView(d) { view = monthStart(d); focus = clampDate(visible(focus) ? focus : d, o.min, o.max); rebuild(); },
    options: o,
    destroy() { off.forEach((f) => f()); wrap.remove(); live.remove(); },
  };
}

/** Build an isDisabled(d) function from data-atlas-disabled-dates ("2026-12-25, 2026-12-28..2026-12-31") and data-atlas-disabled-weekdays ("0,6"). */
function disabledMatcher(datesAttr, weekdaysAttr) {
  const singles = new Set();
  const spans = [];
  for (const part of String(datesAttr || '').split(/[\s,]+/).filter(Boolean)) {
    const [a, b] = part.split('..');
    if (b) { const x = parseIso(a); const y = parseIso(b); if (x && y) spans.push([x, y]); } else if (parseIso(a)) singles.add(a);
  }
  const days = new Set(String(weekdaysAttr || '').split(/[\s,]+/).filter((x) => x !== '').map(Number));
  return (d) => singles.has(iso(d)) || days.has(d.getUTCDay()) || spans.some(([x, y]) => d >= x && d <= y);
}

