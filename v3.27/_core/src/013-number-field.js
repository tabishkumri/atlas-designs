// ==========================================================================
// Component: number-field (Atlas.forms)
// ==========================================================================
// number-field: stepper buttons (pointer only, tabindex=-1, aria-hidden), PageUp/PageDown big step, hold-to-repeat.
// Native <input type=number> keeps ArrowUp/ArrowDown. For type=text inputmode=decimal the same steps are applied by hand.

const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-width="2" stroke-linecap="round"/></svg>';
const MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke-width="2" stroke-linecap="round"/></svg>';

function step(input, dir, mult = 1) {
  if (input.disabled || input.readOnly) return false;
  const s = Number(input.step) > 0 ? Number(input.step) : 1;
  const min = input.min !== '' ? Number(input.min) : -Infinity;
  const max = input.max !== '' ? Number(input.max) : Infinity;
  const cur = Number(input.value === '' ? (dir > 0 ? (isFinite(min) ? min - s : 0) : (isFinite(max) ? max + s : 0)) : input.value);
  const decimals = (String(s).split('.')[1] || '').length;
  let next = cur + dir * s * mult;
  next = Math.min(max, Math.max(min, next));
  input.value = String(Number(next.toFixed(Math.max(decimals, 6))));
  fireNative(input);
}

function init$13(root = document) {
  return enhance('number-field', root, '.atlas-number-field', (host) => {
    const input = host.querySelector('.atlas-number-field__input, input');
    if (!input) return;
    let down = host.querySelector(hookSel('step','down'));
    let up = host.querySelector(hookSel('step','up'));
    const make = (kind, svg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'atlas-number-field__step';
      b.setAttribute('data-atlas-step', kind);
      b.innerHTML = svg;
      return b;
    };
    if (!down && hasHook$1(host, 'steppers')) { down = make('down', MINUS); input.before(down); }
    if (!up && hasHook$1(host, 'steppers')) { up = make('up', PLUS); input.after(up); }
    for (const b of [down, up]) if (b) { b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }

    const big = () => Number(hook$1(host, 'big-step')) || 10;
    const locked = () => input.disabled || input.readOnly;
    const bounds = () => {
      const v = Number(input.value), min = input.min !== '' ? Number(input.min) : -Infinity, max = input.max !== '' ? Number(input.max) : Infinity;
      if (down) down.disabled = locked() || (input.value !== '' && v <= min);
      if (up) up.disabled = locked() || (input.value !== '' && v >= max);
    };

    let timer, interval;
    const stop = () => { clearTimeout(timer); clearInterval(interval); };
    const press = (dir) => (e) => {
      if (locked()) { bounds(); return; }
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault(); // keep focus where it was
      input.focus();
      step(input, dir);
      timer = setTimeout(() => { interval = setInterval(() => step(input, dir), 80); }, 400);
    };
    const handlers = [];
    const bind = (el, type, fn) => { el.addEventListener(type, fn); handlers.push(() => el.removeEventListener(type, fn)); };
    if (down) { bind(down, 'pointerdown', press(-1)); bind(down, 'click', (e) => { if (e.detail === 0) step(input, -1); }); }
    if (up) { bind(up, 'pointerdown', press(1)); bind(up, 'click', (e) => { if (e.detail === 0) step(input, 1); }); }
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) { if (down) bind(down, t, stop); if (up) bind(up, t, stop); }

    bind(input, 'keydown', (e) => {
      if (locked()) return;
      if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); step(input, e.key === 'PageUp' ? 1 : -1, big()); }
      // text + inputmode=decimal has no native stepping
      if (input.type !== 'number' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); step(input, e.key === 'ArrowUp' ? 1 : -1); }
    });
    bind(input, 'input', bounds);
    bind(input, 'change', bounds);
    bounds();
    const attrObserver = new MutationObserver(bounds);
    attrObserver.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly', 'min', 'max', 'step', 'value'] });
    return () => { stop(); attrObserver.disconnect(); handlers.forEach((f) => f()); };
  });
}

