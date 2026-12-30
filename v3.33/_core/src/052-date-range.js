// ==========================================================================
// Component: date-range (Atlas.extended)
// ==========================================================================
// Date range: inline range calendar (one or two months) with optional presets. Progressive enhancement of
// <div class="atlas-date-range" data-atlas-date-range>. Native first: two <input type="date"> inside the root are the no-JS fallback.
// Attributes: data-atlas-value ("start/end"), -months (1|2), -min, -max, -first-day, -locale, -numerals, -name-start, -name-end,
// -disabled-dates, -disabled-weekdays, -presets ("today yesterday last-7 last-30 this-month last-month this-quarter"), -readonly; aria-disabled="true".

const WATCH = ['data-atlas-value', 'data-atlas-min', 'data-atlas-max', 'data-atlas-first-day', 'data-atlas-locale', 'data-atlas-numerals', 'data-atlas-disabled-dates', 'data-atlas-disabled-weekdays', 'data-atlas-readonly', 'aria-disabled', 'lang'];
const PRESETS = {
  today: ['Today', (t) => [t, t]],
  yesterday: ['Yesterday', (t) => [addDays(t, -1), addDays(t, -1)]],
  'last-7': ['Last 7 days', (t) => [addDays(t, -6), t]],
  'last-30': ['Last 30 days', (t) => [addDays(t, -29), t]],
  'this-quarter': ['This quarter', (t) => [addMonths(monthStart(t), -(t.getUTCMonth() % 3)), t]],
  'this-month': ['This month', (t) => [monthStart(t), utc(t.getUTCFullYear(), t.getUTCMonth(), monthLen(t))]],
  'last-month': ['Last month', (t) => { const f = addMonths(t, -1); return [f, utc(f.getUTCFullYear(), f.getUTCMonth(), monthLen(f))]; }],
};
const controllers = new WeakMap();

function init$u(root = document) {
  return enhance('date-range', root, '[data-atlas-date-range]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const natives = [...el.querySelectorAll('input[type="date"]')].slice(0, 2);
    let names = [a('name-start') || '', a('name-end') || ''];
    let initial = a('value');
    if (natives.length) {
      names = names.map((n, i) => n || (natives[i] ? natives[i].name : ''));
      if (initial === null) initial = natives.map((n) => n.value).join('/');
      natives.forEach((n) => n.remove());
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', label$2(el, 'date-range', 'Date range'));
    const hiddens = names.map((n) => { const h = document.createElement('input'); h.type = 'hidden'; if (n) h.name = n; return h; });

    const parts = String(initial || '').split('/');
    let start = parseIso(parts[0] || '');
    let end = parseIso(parts[1] || '');
    if (start && end && end < start) [start, end] = [end, start];
    let committed = [start, end];
    let draft = [start, end];
    let pending = false; // start chosen, waiting for the end
    let hover = null;

    const s0 = () => ({ locale: a('locale') || lang(el) || 'en', min: parseIso(a('min')), max: parseIso(a('max')), off: disabledMatcher(a('disabled-dates'), a('disabled-weekdays')) });
    let s = s0();
    const disabledAll = () => el.getAttribute('aria-disabled') === 'true';
    const locked = () => disabledAll() || el.hasAttribute('data-atlas-readonly');
    const ok = (d) => !((s.min && d < s.min) || (s.max && d > s.max) || s.off(d));
    const months = () => (a('months') === '1' ? 1 : 2);
    const fmtDate = (d) => `\u2068${fmtRaw(d)}\u2069`;
    const fmtRaw = (d) => new Intl.DateTimeFormat(s.locale, { dateStyle: 'medium', timeZone: 'UTC', numberingSystem: a('numerals') || 'latn' }).format(d);

    // Layout: presets column + calendars + summary.
    const body = document.createElement('div');
    body.className = 'atlas-date-range__body';
    const cals = document.createElement('div');
    cals.className = 'atlas-date-range__calendars atlas-calendar';
    cals.setAttribute('data-variant', 'embedded');
    const summary = document.createElement('div');
    summary.className = 'atlas-date-range__summary';
    const output = document.createElement('p');
    output.className = 'atlas-date-range__output';
    output.setAttribute('role', 'status');
    output.setAttribute('aria-live', 'polite');
    const actions = document.createElement('div');
    actions.className = 'atlas-date-range__actions';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'atlas-date-range__clear';
    clear.textContent = label$2(el, 'clear', 'Clear');
    const apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'atlas-button atlas-date-range__apply';
    apply.dataset.variant = 'primary';
    apply.dataset.size = 'sm';
    apply.textContent = label$2(el, 'apply', 'Apply');
    actions.append(clear, apply);
    summary.append(output, actions);
    const existingPresets = el.querySelector('.atlas-date-range__presets');
    let presets = existingPresets;
    const want = (a('presets') || '').split(/\s+/).filter((k) => PRESETS[k]);
    if (!presets && want.length) {
      presets = document.createElement('div');
      presets.className = 'atlas-date-range__presets';
      presets.setAttribute('role', 'group');
      presets.setAttribute('aria-label', label$2(el, 'presets', 'Quick ranges'));
      for (const k of want) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'atlas-date-range__preset';
        b.setAttribute('data-atlas-preset', k);
        b.textContent = label$2(el, `preset-${k}`, PRESETS[k][0]);
        presets.appendChild(b);
      }
    }
    if (presets) body.appendChild(presets);
    body.append(cals);
    el.append(body, summary, ...hiddens);

    const dirty = () => !!(draft[0] && draft[1] && !(committed[0] && committed[1] && iso(draft[0]) === iso(committed[0]) && iso(draft[1]) === iso(committed[1])));
    const sync = () => {
      hiddens[0].value = committed[0] ? iso(committed[0]) : '';
      hiddens[1].value = committed[1] ? iso(committed[1]) : '';
      hiddens.forEach((h) => { h.disabled = disabledAll(); });
      const both = draft[0] && draft[1];
      if (pending) output.textContent = label$2(el, 'pick-end', '{start}, choose the end date', { start: fmtDate(start) });
      else if (both) output.textContent = sameDay(draft[0], draft[1]) ? fmtDate(draft[0]) : label$2(el, 'summary', '{start} to {end}', { start: fmtDate(draft[0]), end: fmtDate(draft[1]) });
      else output.textContent = label$2(el, 'none', 'No dates selected');
      clear.hidden = !(committed[0] || pending || draft[0]);
      clear.disabled = locked();
      apply.disabled = locked() || pending || !both;
      el.toggleAttribute('data-atlas-picking', pending);
      el.toggleAttribute('data-atlas-draft', dirty());
    };

    const cell = (d) => {
      if (pending) {
        const sel = sameDay(d, start);
        if (!hover || sameDay(hover, start)) return { selected: sel, range: sel ? 'single' : null };
        const fwd = hover > start;
        const [lo, hi] = fwd ? [start, hover] : [hover, start];
        if (sel) return { selected: true, range: fwd ? 'start' : 'end' };
        if (d > lo && d < hi) return { preview: 'in' };
        if (sameDay(d, hover)) return { preview: fwd ? 'end' : 'start' };
        return {};
      }
      const [x, y] = draft;
      if (!x || !y) return { selected: !!x && sameDay(d, x), range: x && sameDay(d, x) ? 'single' : null };
      if (sameDay(x, y)) return { selected: sameDay(d, x), range: sameDay(d, x) ? 'single' : null };
      if (sameDay(d, x)) return { selected: true, range: 'start' };
      if (sameDay(d, y)) return { selected: true, range: 'end' };
      return { selected: false, range: d > x && d < y ? 'in' : null };
    };

    const engine = createEngine(cals, {
      get months() { return months(); },
      initialFocus: committed[0] || todayUtc(),
      get locale() { return s.locale; },
      get numerals() { return a('numerals') || 'latn'; },
      get firstDay() { return a('first-day'); },
      get min() { return s.min; },
      get max() { return s.max; },
      isDisabled: (d) => s.off(d) || disabledAll(),
      cell,
      rtl: () => isRtl$1(el),
      t: (k, d, v) => label$2(el, k, d, v),
      onActivate: (d) => activate(d),
      onFocus: (d) => { if (pending) { hover = d; engine.paint(); } },
      onHover: (d) => { if (pending) { hover = d || hover; engine.paint(); } },
      onNavigate: (view) => emit(el, 'navigate', { month: iso(view).slice(0, 7) }),
    });
    cals.classList.add('atlas-date-range__grids');

    const commit = (x, y, source) => {
      committed = [x, y];
      draft = [x, y];
      start = x; end = y; pending = false; hover = null;
      if (x) el.setAttribute('data-atlas-value', `${iso(x)}/${y ? iso(y) : ''}`); else el.removeAttribute('data-atlas-value');
      sync();
      engine.paint();
      emit(el, 'change', { start: x ? iso(x) : '', end: y ? iso(y) : '', value: x && y ? `${iso(x)}/${iso(y)}` : '', source });
      fireNative(hiddens[0]);
    };

    function activate(d) {
      if (locked() || !ok(d)) return;
      if (!pending) {
        start = d; end = null; pending = true; hover = d; draft = [null, null];
        sync();
        engine.paint();
        emit(el, 'select', { date: iso(d), value: iso(d), phase: 'start' });
        return;
      }
      const [x, y] = d < start ? [d, start] : [start, d];
      start = x; end = y; draft = [x, y]; pending = false; hover = null;
      sync();
      engine.paint();
      emit(el, 'select', { date: iso(d), value: iso(d), phase: 'end' });
      announce(output.textContent);
    }

    const cancel = () => { start = committed[0]; end = committed[1]; draft = [committed[0], committed[1]]; pending = false; hover = null; sync(); engine.paint(); };
    const onKey = (e) => { if (e.key === 'Escape' && (pending || dirty())) { e.preventDefault(); e.stopPropagation(); cancel(); } };
    el.addEventListener('keydown', onKey);

    const onClick = (e) => {
      const p = e.target.closest('[data-atlas-preset]');
      if (p && el.contains(p)) {
        if (locked()) return;
        const def = PRESETS[p.getAttribute('data-atlas-preset')];
        if (!def) return;
        let [x, y] = def[1](todayUtc());
        if (s.min && x < s.min) x = s.min;
        if (s.max && y > s.max) y = s.max;
        if (x > y) return;
        commit(x, y, 'preset');
        engine.setFocus(x, { move: false });
        announce(output.textContent);
        return;
      }
      if (e.target.closest('.atlas-date-range__apply')) {
        if (apply.disabled || pending || !(draft[0] && draft[1])) return;
        commit(draft[0], draft[1], 'apply');
        announce(output.textContent);
        return;
      }
      if (e.target.closest('.atlas-date-range__clear')) { commit(null, null, 'clear'); const f = el.querySelector('.atlas-calendar__day[tabindex="0"]'); if (f) f.focus(); }
    };
    el.addEventListener('click', onClick);

    const refresh = () => {
      s = s0();
      const raw = a('value');
      if (raw !== null) {
        const p = raw.split('/');
        let x = parseIso(p[0] || ''); let y = parseIso(p[1] || '');
        if (x && y && y < x) [x, y] = [y, x];
        committed = [x, y]; draft = [x, y]; start = x; end = y; pending = false; hover = null;
      }
      sync();
      engine.rebuild();
    };
    const mo = new MutationObserver((recs) => {
      const cur = committed[0] ? `${iso(committed[0])}/${committed[1] ? iso(committed[1]) : ''}` : '';
      recs = recs.filter((r) => !(r.attributeName === 'data-atlas-value' && (a('value') || '') === cur));
      if (recs.length) refresh();
    });
    mo.observe(el, { attributes: true, attributeFilter: WATCH });
    const form = el.closest('form');
    const onReset = () => setTimeout(() => { const p = String(initial || '').split('/'); committed = [parseIso(p[0] || ''), parseIso(p[1] || '')]; draft = [committed[0], committed[1]]; start = committed[0]; end = committed[1]; pending = false; sync(); engine.rebuild(); });
    if (form) form.addEventListener('reset', onReset);
    sync();
    if (committed[0]) engine.setFocus(committed[0], { move: false, announce: false });

    const api = {
      get value() { return committed[0] && committed[1] ? `${iso(committed[0])}/${iso(committed[1])}` : ''; },
      set value(v) { const p = String(v || '').split('/'); const x = parseIso(p[0] || ''); const y = parseIso(p[1] || ''); commit(x && y ? (y < x ? y : x) : null, x && y ? (y < x ? x : y) : null, 'api'); },
      get start() { return committed[0] ? iso(committed[0]) : ''; },
      get end() { return committed[1] ? iso(committed[1]) : ''; },
      clear() { commit(null, null, 'api'); },
      focus() { const b = el.querySelector('.atlas-calendar__day[tabindex="0"]'); if (b) b.focus(); },
      refresh,
    };
    controllers.set(el, api);
    el.atlasDateRange = api;
    return () => {
      mo.disconnect();
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('click', onClick);
      if (form) form.removeEventListener('reset', onReset);
      engine.destroy();
      body.remove(); summary.remove(); hiddens.forEach((h) => h.remove());
      controllers.delete(el);
      delete el.atlasDateRange;
    };
  });
}

