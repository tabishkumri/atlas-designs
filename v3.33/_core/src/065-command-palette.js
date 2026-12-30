// ==========================================================================
// Component: command-palette (Atlas.extended)
// ==========================================================================
// Command palette: native <dialog> (showModal) with a search input (role=combobox) and a listbox of commands.
// Focus never leaves the input; the active option is exposed with aria-activedescendant. Opt-in global hotkey: data-atlas-hotkey="mod+k".
// Filtering is client side by default (label plus data-atlas-keywords); data-atlas-filter="none" leaves filtering to you (listen to atlas:input).

const openCommandPalette = (dialog, opener = document.activeElement) => openDialog$1(dialog, opener);
const closeCommandPalette = (dialog) => closeDialog$1(dialog, 'programmatic');

const norm = (s) => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** 0 = no match. Every word must occur; earlier and word-start matches rank higher. */
function score(query, haystack) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const hay = norm(haystack);
  let total = 0;
  for (const w of words) {
    const i = hay.indexOf(w);
    if (i < 0) return 0;
    total += i === 0 ? 3 : /[\s\-_/.]/.test(hay[i - 1]) ? 2 : 1;
  }
  return total;
}

function parseHotkey(spec) {
  const parts = spec.toLowerCase().split('+').map((p) => p.trim()).filter(Boolean);
  const key = parts.pop();
  const mods = new Set(parts);
  return (e) => {
    const mod = mods.has('mod') ? (e.ctrlKey || e.metaKey) : (mods.has('ctrl') === e.ctrlKey && mods.has('meta') === e.metaKey);
    return mod && mods.has('shift') === e.shiftKey && mods.has('alt') === e.altKey && e.key.toLowerCase() === key;
  };
}
const editable = (t) => !!t?.closest?.('input, textarea, select, [contenteditable="true"]');

const init$h = enhancer('dialog.atlas-command-palette', (dlg) => {
  const d = disposer();
  dlg.id ||= uid('atlas-command-palette');
  const input = dlg.querySelector('.atlas-command-palette__input');
  const list = dlg.querySelector('.atlas-command-palette__list');
  if (!input || !list) { console.warn('[atlas] command-palette needs .atlas-command-palette__input and __list', dlg); return undefined; }
  if (!dlg.hasAttribute('aria-label') && !dlg.hasAttribute('aria-labelledby')) dlg.setAttribute('aria-label', 'Command palette');
  d.add(setupDialog(dlg, { initialFocus: () => input }));

  list.id ||= uid('atlas-command-palette-list');
  list.setAttribute('role', 'listbox');
  if (!list.hasAttribute('aria-label') && !list.hasAttribute('aria-labelledby')) list.setAttribute('aria-label', 'Results');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-haspopup', 'listbox');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('spellcheck', 'false');
  const empty = dlg.querySelector('.atlas-command-palette__empty');
  const queryEl = dlg.querySelector('[data-atlas-query]');
  let status = dlg.querySelector('.atlas-command-palette__status');
  if (!status) {
    status = document.createElement('div');
    status.className = 'atlas-command-palette__status atlas-visually-hidden';
    status.setAttribute('role', 'status');
    dlg.append(status);
  }

  const text = (key, fallback, vars = {}) => {
    let s = dlg.getAttribute(`data-atlas-label-${key}`) ?? fallback;
    for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
  const options = () => [...list.querySelectorAll('[role="option"]')];
  const usable = () => options().filter((o) => !o.hidden && o.getAttribute('aria-disabled') !== 'true');
  const filtering = () => hook(dlg, 'filter') !== 'none';
  let active = null;

  const prepare = () => {
    for (const o of options()) {
      o.id ||= uid('atlas-command');
      if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
    }
    list.querySelectorAll('[role="group"]').forEach((g) => {
      const label = g.querySelector('.atlas-command-palette__group-label');
      if (label && !g.hasAttribute('aria-labelledby') && !g.hasAttribute('aria-label')) { label.id ||= uid('atlas-command-group'); g.setAttribute('aria-labelledby', label.id); }
    });
  };
  const setActive = (o) => {
    if (active && active !== o) active.setAttribute('aria-selected', 'false');
    active = o || null;
    if (!active) { input.removeAttribute('aria-activedescendant'); return; }
    active.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', active.id);
    active.scrollIntoView({ block: 'nearest' });
  };

  let timer = 0;
  const announceCount = (n) => {
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = n ? text(n === 1 ? 'result' : 'results', n === 1 ? '1 result' : '{n} results', { n }) : text('none', 'No results'); }, 150);
  };
  const apply = (q, { say = true } = {}) => {
    prepare();
    let n = 0;
    for (const o of options()) {
      const hay = `${o.querySelector('.atlas-command-palette__label')?.textContent ?? o.textContent} ${o.getAttribute('data-atlas-keywords') ?? ''}`;
      const ok = !filtering() || score(q, hay) > 0;
      o.hidden = !ok;
      if (ok) n++;
    }
    list.querySelectorAll('[role="group"]').forEach((g) => { g.hidden = ![...g.querySelectorAll('[role="option"]')].some((o) => !o.hidden); });
    list.hidden = n === 0;
    if (empty) empty.hidden = n !== 0;
    if (queryEl) queryEl.textContent = q.trim();
    input.setAttribute('aria-expanded', String(n > 0));
    setActive(usable()[0] || null);
    if (say) announceCount(n);
  };

  const move = (delta) => {
    const u = usable(); if (!u.length) return;
    const i = u.indexOf(active);
    setActive(u[(i + delta + u.length) % u.length]);
  };
  const run = (o) => {
    if (!o || o.getAttribute('aria-disabled') === 'true') return;
    const detail = { value: hook(o, 'value') ?? o.querySelector('.atlas-command-palette__label')?.textContent.trim() ?? o.textContent.trim(), item: o, query: input.value, source: dlg.id };
    if (!hasHook(o, 'keep-open')) closeDialog$1(dlg, 'action');
    emit(dlg, 'select', detail);
    const href = hook(o, 'href');
    if (href) location.href = href;
  };

  d.listen(input, 'input', () => { emit(dlg, 'input', { query: input.value, source: dlg.id }); apply(input.value); });
  d.listen(input, 'keydown', (e) => {
    if (e.isComposing) return;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); move(1); break;
      case 'ArrowUp': e.preventDefault(); move(-1); break;
      case 'PageDown': e.preventDefault(); move(5); break;
      case 'PageUp': e.preventDefault(); move(-5); break;
      case 'Enter': e.preventDefault(); run(active); break;
    }
  });
  d.listen(list, 'mousedown', (e) => { if (e.target.closest('[role="option"]')) e.preventDefault(); }); // keep focus in the input
  d.listen(list, 'pointermove', (e) => {
    const o = e.target.closest?.('[role="option"]');
    if (o && e.pointerType === 'mouse' && o !== active && !o.hidden && o.getAttribute('aria-disabled') !== 'true') setActive(o);
  });
  d.listen(list, 'click', (e) => { const o = e.target.closest('[role="option"]'); if (o) run(o); });

  // Fresh state on every open (data-atlas-keep-query keeps the previous search).
  d.listen(dlg, 'atlas:open', () => {
    if (!hasHook(dlg, 'keep-query')) input.value = '';
    apply(input.value, { say: false });
    status.textContent = '';
    input.focus();
  });
  // Items added later (async results) are picked up.
  const mo = new MutationObserver(() => { prepare(); if (!active || !active.isConnected || active.hidden) setActive(usable()[0] || null); });
  mo.observe(list, { childList: true, subtree: true });
  d.add(() => mo.disconnect());

  // Opt-in global hotkey, e.g. data-atlas-hotkey="mod+k".
  const hot = hook(dlg, 'hotkey');
  if (hot) {
    const match = parseHotkey(hot);
    const bare = !/\+/.test(hot);
    d.listen(document, 'keydown', (e) => {
      if (e.defaultPrevented || e.isComposing || !match(e)) return;
      if (bare && editable(e.target)) return;
      const other = document.querySelector('dialog:modal');
      if (other && other !== dlg) return;
      e.preventDefault();
      if (dlg.open) closeDialog$1(dlg, 'action'); else openDialog$1(dlg, document.activeElement);
    });
  }
  prepare();
  apply(input.value, { say: false });
  d.add(() => clearTimeout(timer));
  return d.run;
});

var commandPalette = /*#__PURE__*/Object.freeze({
__proto__: null,
closeCommandPalette: closeCommandPalette,
init: init$h,
openCommandPalette: openCommandPalette,
score: score
});

