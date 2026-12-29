// ==========================================================================
// Component: calendar (Atlas.extended)
// ==========================================================================
// Calendar: inline month grid (APG date grid). Progressive enhancement of <div class="atlas-calendar" data-atlas-calendar>.
// Native first: an <input type="date"> inside the root is the no-JS fallback; enhancing replaces it with the grid and a hidden input that keeps name and value.
// Attributes (all optional): data-atlas-value, -min, -max, -first-day, -locale, -numerals, -name, -disabled-dates, -disabled-weekdays, -show-today, -readonly; aria-disabled="true".

const WATCH$1 = ['data-atlas-value', 'data-atlas-min', 'data-atlas-max', 'data-atlas-first-day', 'data-atlas-locale', 'data-atlas-numerals', 'data-atlas-disabled-dates', 'data-atlas-disabled-weekdays', 'data-atlas-readonly', 'aria-disabled', 'lang'];
const controllers$1 = new WeakMap();

function init$v(root = document) {
  return enhance('calendar', root, '[data-atlas-calendar]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const native = el.querySelector('input[type="date"]');
    let name = a('name') || '';
    let initial = a('value');
    if (native) {
      name ||= native.name;
      if (initial === null) initial = native.value;
      if (!el.hasAttribute('data-atlas-min') && native.min) el.setAttribute('data-atlas-min', native.min);
      if (!el.hasAttribute('data-atlas-max') && native.max) el.setAttribute('data-atlas-max', native.max);
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
        const lab = native.labels && native.labels[0];
        if (lab) el.setAttribute('aria-label', lab.textContent.trim());
      }
      native.remove();
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', label$2(el, 'calendar', 'Calendar'));
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    if (name) hidden.name = name;
    el.appendChild(hidden);

    let value = parseIso(initial || '');
    const state = () => ({
      locale: a('locale') || lang(el) || 'en',
      min: parseIso(a('min')), max: parseIso(a('max')),
      off: disabledMatcher(a('disabled-dates'), a('disabled-weekdays')),
    });
    let s = state();
    const locked = () => el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('data-atlas-readonly');
    const sync = () => { hidden.value = value ? iso(value) : ''; hidden.disabled = el.getAttribute('aria-disabled') === 'true'; };

    const engine = createEngine(el, {
      months: 1,
      initialFocus: value || todayUtc(),
      get locale() { return s.locale; },
      get numerals() { return a('numerals') || 'latn'; },
      get firstDay() { return a('first-day'); },
      get min() { return s.min; },
      get max() { return s.max; },
      isDisabled: (d) => s.off(d) || el.getAttribute('aria-disabled') === 'true',
      cell: (d) => ({ selected: sameDay(d, value) }),
      rtl: () => isRtl$1(el),
      t: (k, d, v) => label$2(el, k, d, v),
      onActivate: (d) => select(d),
      onNavigate: (view) => emit(el, 'navigate', { month: iso(view).slice(0, 7) }),
    });
    // When the value is invalid for the bounds, start at the nearest allowed day.
    if (value) engine.setFocus(value, { move: false, announce: false });

    function select(d) {
      if (locked() || (s.min && d < s.min) || (s.max && d > s.max) || s.off(d)) return;
      value = d;
      el.setAttribute('data-atlas-value', iso(d));
      sync();
      engine.paint();
      emit(el, 'select', { value: iso(d), date: d });
      emit(el, 'change', { value: iso(d) });
      fireNative(hidden);
    }

    let footer = null;
    const syncFooter = () => {
      const want = el.hasAttribute('data-atlas-show-today');
      if (want && !footer) {
        footer = document.createElement('div');
        footer.className = 'atlas-calendar__footer';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-calendar__action';
        b.setAttribute('data-action', 'today');
        b.textContent = label$2(el, 'today', 'Today');
        footer.appendChild(b);
        el.appendChild(footer);
      } else if (!want && footer) { footer.remove(); footer = null; }
    };
    syncFooter();
    const onFooter = (e) => {
      if (!e.target.closest('[data-action="today"]')) return;
      const t = todayUtc();
      engine.setFocus(t, { move: true });
      select(t);
    };
    el.addEventListener('click', onFooter);

    const refresh = () => {
      s = state();
      const v = parseIso(a('value') || '');
      if (a('value') !== null && !sameDay(v, value)) value = v;
      sync();
      engine.rebuild();
    };
    const mo = new MutationObserver((recs) => {
      recs = recs.filter((r) => !(r.attributeName === 'data-atlas-value' && a('value') === (value ? iso(value) : '')));
      if (!recs.length) return;
      if (recs.some((r) => r.attributeName === 'data-atlas-show-today')) syncFooter();
      refresh();
    });
    mo.observe(el, { attributes: true, attributeFilter: [...WATCH$1, 'data-atlas-show-today'] });
    const form = el.closest('form');
    const onReset = () => setTimeout(() => { value = parseIso(initial || ''); sync(); engine.rebuild(); });
    if (form) form.addEventListener('reset', onReset);
    sync();

    const api = {
      get value() { return value ? iso(value) : ''; },
      set value(v) { value = parseIso(v || ''); sync(); if (value) engine.setFocus(value, { move: false }); else engine.paint(); },
      focus() { const b = el.querySelector('.atlas-calendar__day[tabindex="0"]'); if (b) b.focus(); },
      goTo(isoMonth) { const d = parseIso(`${isoMonth}-01`.slice(0, 10)); if (d) engine.setView(d); },
      refresh,
    };
    controllers$1.set(el, api);
    el.atlasCalendar = api;
    return () => {
      mo.disconnect();
      el.removeEventListener('click', onFooter);
      if (form) form.removeEventListener('reset', onReset);
      engine.destroy();
      footer?.remove();
      hidden.remove();
      controllers$1.delete(el);
      delete el.atlasCalendar;
    };
  });
}

