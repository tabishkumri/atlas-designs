// ==========================================================================
// Component: tour (Atlas.extended)
// ==========================================================================
// tour: step-by-step coachmarks. Authored steps: <ol class="atlas-tour"> of <li class="atlas-tour__step" data-atlas-target="#selector">.
// Start from [data-atlas-tour-start="<id>"] or startTour(root). One step at a time is shown in a manual popover (role="dialog") anchored to its target
// with the position helper in atlas.js, above a spotlight scrim. Focus moves into the card; Tab is kept inside it; Escape, Skip and Done end the tour and focus
// returns to the starter. Elements are placed inside the open modal dialog when there is one, so the tour is never inert and always on top.

const DEFAULT_LABELS = { next: 'Next', back: 'Back', skip: 'Skip tour', done: 'Done', step: 'Step {n} of {total}', region: 'Product tour' };
const lbl = (root, key, vars = {}) => { let t = root.getAttribute(`data-atlas-label-${key}`) ?? DEFAULT_LABELS[key]; for (const [k, v] of Object.entries(vars)) t = t.replace(`{${k}}`, v); return t; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let active = null;

function startTour(root, { from = 0, opener = document.activeElement } = {}) {
  if (active) active.end('programmatic');
  const steps = [...root.querySelectorAll(':scope > .atlas-tour__step')];
  if (!steps.length) return null;
  const host = document.querySelector('dialog:modal') || document.body;
  const d = disposer();
  const el = (tag, cls, attrs = {}) => { const n = document.createElement(tag); n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const scrim = el('div', 'atlas-tour__scrim', { popover: 'manual', 'aria-hidden': 'true' });
  const spot = el('div', 'atlas-tour__spotlight', { popover: 'manual', 'aria-hidden': 'true' });
  const card = el('div', 'atlas-tour__card', { popover: 'manual', role: 'dialog', tabindex: '-1', 'aria-label': root.getAttribute('aria-label') || lbl(root, 'region') });
  const titleSlot = el('div', 'atlas-tour__content');
  const count = el('span', 'atlas-tour__count');
  const dots = el('ol', 'atlas-tour__dots', { 'aria-hidden': 'true' });
  steps.forEach(() => dots.append(el('li', 'atlas-tour__dot')));
  const btn = (text, variant, extra = {}) => { const b = el('button', 'atlas-button', { type: 'button', 'data-variant': variant, 'data-size': 'sm', ...extra }); b.textContent = text; return b; };
  const skip = btn(lbl(root, 'skip'), 'ghost', { 'data-atlas-tour-skip': '' });
  const back = btn(lbl(root, 'back'), 'secondary', { 'data-atlas-tour-back': '' });
  const next = btn(lbl(root, 'next'), 'primary', { 'data-atlas-tour-next': '' });
  const progress = el('div', 'atlas-tour__progress'); progress.append(count, dots);
  const footer = el('div', 'atlas-tour__footer'); footer.append(skip, back, next);
  card.append(titleSlot, progress, footer);
  for (const n of [scrim, spot, card]) { n.setAttribute('data-atlas-ready', ''); host.append(n); }
  scrim.showPopover(); spot.showPopover(); card.showPopover(); // card last: it is on top of the scrim and spotlight

  let i = Math.min(Math.max(from, 0), steps.length - 1);
  let stop = 0; let ended = false; let target = null; let frame = 0;

  const targetOf = (step) => { const s = step.getAttribute('data-atlas-target'); if (!s) return null; try { const t = document.querySelector(s); return t && (t.offsetWidth || t.offsetHeight || t.getClientRects().length) ? t : null; } catch { return null; } };
  const layout = () => {
    frame = 0;
    if (ended) return;
    const step = steps[i];
    if (!target || !target.isConnected) { card.setAttribute('data-centered', ''); scrim.setAttribute('data-dim', ''); spot.setAttribute('data-hidden', ''); return; }
    const pad = Number(hook(step, 'padding')) || 4;
    const r = target.getBoundingClientRect();
    const vw = document.documentElement.clientWidth; const rtl = getComputedStyle(card).direction === 'rtl';
    const w = r.width + pad * 2; const h = r.height + pad * 2; const left = r.left - pad;
    spot.style.setProperty('--_w', `${w}px`); spot.style.setProperty('--_h', `${h}px`);
    spot.style.setProperty('--_x', `${rtl ? vw - (left + w) : left}px`); spot.style.setProperty('--_y', `${r.top - pad}px`);
    spot.removeAttribute('data-hidden'); scrim.removeAttribute('data-dim'); card.removeAttribute('data-centered');
    place(spot, card, { side: hook(step, 'placement') || 'block-end', align: hook(step, 'align') || 'start', offset: 12 });
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(layout); };
  d.listen(window, 'scroll', queue, { capture: true, passive: true });
  d.listen(window, 'resize', queue, { passive: true });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(queue) : null;
  ro?.observe(card); d.add(() => ro?.disconnect());

  const show = (n, how = 'step') => {
    i = Math.min(Math.max(n, 0), steps.length - 1);
    const step = steps[i];
    titleSlot.replaceChildren();
    const title = step.querySelector('.atlas-tour__title'); const body = step.querySelector('.atlas-tour__body');
    const t = el('h2', 'atlas-tour__title'); t.id = uid('atlas-tour-title'); t.textContent = title ? title.textContent : '';
    const b = el('div', 'atlas-tour__body'); b.id = uid('atlas-tour-body'); if (body) b.innerHTML = body.innerHTML;
    titleSlot.append(t, b);
    card.setAttribute('aria-labelledby', t.id); card.setAttribute('aria-describedby', b.id); card.removeAttribute('aria-label');
    count.textContent = lbl(root, 'step', { n: i + 1, total: steps.length });
    [...dots.children].forEach((dot, k) => { if (k === i) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current'); if (k < i) dot.setAttribute('data-state', 'done'); else dot.removeAttribute('data-state'); });
    back.hidden = i === 0;
    const last = i === steps.length - 1; next.textContent = last ? lbl(root, 'done') : lbl(root, 'next');
    target = targetOf(step);
    card.removeAttribute('data-placed');
    if (target) {
      const r = target.getBoundingClientRect();
      const inView = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
      if (!inView) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    }
    layout();
    // The target may still be scrolling: keep following until the position settles.
    let last0 = null; let still = 0; clearInterval(stop);
    stop = setInterval(() => { const r = target?.getBoundingClientRect(); const key = r ? `${Math.round(r.top)}:${Math.round(r.left)}` : ''; layout(); if (key === last0) { if (++still > 2) clearInterval(stop); } else { still = 0; last0 = key; } }, 80);
    (next).focus({ preventScroll: true });
    emit(root, 'step', { index: i, total: steps.length, id: step.id || null, target, how });
  };

  const end = (reason) => {
    if (ended) return; ended = true;
    clearInterval(stop); cancelAnimationFrame(frame); d.run();
    for (const n of [card, spot, scrim]) { try { n.hidePopover(); } catch { /* already hidden */ } n.remove(); }
    if (active && active.root === root) active = null;
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    emit(root, 'close', { reason, index: i, total: steps.length });
  };

  d.listen(next, 'click', () => { if (i >= steps.length - 1) end('finish'); else show(i + 1, 'next'); });
  d.listen(back, 'click', () => show(i - 1, 'back'));
  d.listen(skip, 'click', () => end('skip'));
  d.listen(document, 'keydown', (e) => {
    if (ended) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end('escape'); return; }
    if (e.key === 'Tab') {
      const f = [...card.querySelectorAll('button:not([hidden]):not([disabled])')];
      if (!f.length) return;
      const a = document.activeElement;
      if (!card.contains(a)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); return; }
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (!card.contains(document.activeElement) || e.altKey || e.ctrlKey || e.metaKey) return;
    const { next: nk, prev: pk } = inlineKeys(card);
    if (e.key === nk) { e.preventDefault(); if (i < steps.length - 1) show(i + 1, 'key'); } else if (e.key === pk) { e.preventDefault(); if (i > 0) show(i - 1, 'key'); }
  }, true);
  // If focus is pulled out of the card (script, screen reader), bring it back: the page behind is not part of the tour.
  d.listen(document, 'focusin', (e) => { if (!ended && !card.contains(e.target) && !e.target.closest?.('[popover]')) next.focus({ preventScroll: true }); });

  active = { root, end };
  emit(root, 'open', { source: opener?.id || null, total: steps.length });
  show(i, 'start');
  return { end, next: () => show(i + 1), back: () => show(i - 1), goTo: show, get index() { return i; } };
}

const init$2 = enhancer('.atlas-tour', (root) => {
  const d = disposer();
  root.id ||= uid('atlas-tour');
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) root.setAttribute('aria-label', DEFAULT_LABELS.region);
  root.hidden = true;
  for (const s of root.querySelectorAll(':scope > .atlas-tour__step')) s.hidden = false;
  for (const t of document.querySelectorAll(`[data-atlas-tour-start="${cssEscape(root.id)}"]`)) {
    d.listen(t, 'click', () => startTour(root, { opener: t }));
  }
  d.add(() => { if (active?.root === root) active.end('programmatic'); });
  return d.run;
});

