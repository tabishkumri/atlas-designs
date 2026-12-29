// ==========================================================================
// Component: stepper (Atlas.overlays)
// ==========================================================================
// Stepper wizard enhancer: steps are buttons (aria-controls -> panel) that switch panels on click or
// keyboard. The active step li carries aria-current="step"; data-state follows order (complete /
// current / upcoming); inactive panels carry hidden. This is a stepper, not tabs: never role="tablist".

const initStepper = enhancer('.atlas-stepper[data-variant="wizard"]', (root) => {
  const d = disposer();
  const steps = () => [...root.querySelectorAll('.atlas-stepper__step')].filter((li) => li.closest('.atlas-stepper') === root);
  const buttons = () => steps().map((li) => li.querySelector('button.atlas-stepper__link')).filter(Boolean);
  if (!buttons().length) return undefined;
  if (!buttons().every((b) => b.getAttribute('aria-controls'))) return undefined;
  const panelOf = (b) => { const id = b.getAttribute('aria-controls'); return id ? document.getElementById(id) : null; };
  const labelOf = (b) => (b.querySelector('.atlas-stepper__label')?.textContent.trim() || b.textContent.trim());
  const valueOf = (b) => hook(b, 'value') ?? b.id;
  const disabled = (b) => b.disabled || b.getAttribute('aria-disabled') === 'true';

  function activate(btn, { focus = false, silent = false, reason = 'action' } = {}) {
    if (!btn || disabled(btn)) return;
    const list = buttons();
    const i = list.indexOf(btn);
    if (i < 0) return;
    const prev = list.find((b) => b.closest('.atlas-stepper__step')?.getAttribute('aria-current') === 'step');
    list.forEach((b, j) => {
      const li = b.closest('.atlas-stepper__step');
      const on = j === i;
      if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.setAttribute('data-state', j < i ? 'complete' : on ? 'current' : 'upcoming');
      const p = panelOf(b);
      if (p) {
        p.hidden = !on;
        if (on && !p.querySelector('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]')) p.setAttribute('tabindex', '0');
      }
    });
    if (focus) btn.focus();
    if (!silent && prev !== btn) {
      announce(label$2(root, 'step-changed', 'Step {n} of {total}: {label}', { n: i + 1, total: list.length, label: labelOf(btn) }));
      emit(root, 'change', { value: valueOf(btn), index: i, label: labelOf(btn), panel: panelOf(btn), step: steps()[i], source: btn.id || null, reason });
    }
  }

  const list = buttons();
  const initial = list.find((b) => b.closest('.atlas-stepper__step')?.getAttribute('aria-current') === 'step') || list.find((b) => !disabled(b)) || list[0];
  if (initial) activate(initial, { silent: true, reason: 'init' });

  d.listen(root, 'click', (e) => {
    const b = e.target.closest('button.atlas-stepper__link');
    if (b && buttons().includes(b)) activate(b);
  });
  const vertical = () => root.getAttribute('data-orientation') === 'vertical';
  d.listen(root, 'keydown', (e) => {
    const b = e.target.closest('button.atlas-stepper__link');
    if (!b || !buttons().includes(b)) return;
    const items = buttons();
    const i = items.indexOf(b);
    const { next, prev } = inlineKeys(root);
    const nextKey = vertical() ? 'ArrowDown' : next;
    const prevKey = vertical() ? 'ArrowUp' : prev;
    let target = null;
    if (e.key === nextKey) target = items[(i + 1) % items.length];
    else if (e.key === prevKey) target = items[(i - 1 + items.length) % items.length];
    else if (e.key === 'Home') target = items[0];
    else if (e.key === 'End') target = items[items.length - 1];
    if (!target) return;
    e.preventDefault();
    target.focus();
    activate(target, { reason: 'keyboard' });
  });

  root.atlasStepper = {
    goTo(i) {
      const items = buttons();
      const b = items[typeof i === 'number' ? i : items.findIndex((x) => valueOf(x) === String(i))];
      if (b) activate(b, { reason: 'api' });
      return b || null;
    },
    get step() {
      const items = buttons();
      const b = items.find((x) => x.closest('.atlas-stepper__step')?.getAttribute('aria-current') === 'step');
      const i = b ? items.indexOf(b) : -1;
      return i < 0 ? null : { index: i, value: valueOf(b), label: labelOf(b) };
    },
  };
  d.add(() => delete root.atlasStepper);
  return d.run;
});
