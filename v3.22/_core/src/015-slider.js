// ==========================================================================
// Component: slider (Atlas.forms)
// ==========================================================================
// slider: fill percentage for single sliders; dual thumb (data-range) with two overlaid ranges, never crossing,
// plus optional numeric inputs [data-atlas-slider-number="min|max"] as the non-drag alternative (WCAG 2.5.7).
// Events: atlas:input while moving, atlas:change on commit; detail { value, source }, value a number or [min, max] with data-range.

const pct = (input, v = input.value) => {
  const min = Number(input.min || 0), max = Number(input.max || 100);
  return max === min ? 0 : ((Number(v) - min) / (max - min)) * 100;
};

function init$11(root = document) {
  return enhance('slider', root, '.atlas-slider', (host) => {
    const inputs = [...host.querySelectorAll('input[type="range"]')];
    if (!inputs.length) return;
    const out = host.querySelector('.atlas-slider__output');
    const unit = hook$1(host, 'unit') || '';
    const range = host.hasAttribute('data-range') && inputs.length === 2;
    const [a, b] = inputs;
    const numMin = host.querySelector(hookSel('slider-number','min'));
    const numMax = host.querySelector(hookSel('slider-number','max'));
    const control = host.querySelector('.atlas-slider__control') || host;

    const text = (v) => `${v}${unit}`;
    // aria-valuetext only carries the unit; without a unit the native value is announced as usual.
    const setValueText = (el, v) => { if (unit) el.setAttribute('aria-valuetext', text(v)); else el.removeAttribute('aria-valuetext'); };
    const render = () => {
      if (range) {
        const lo = Number(a.value), hi = Number(b.value);
        control.style.setProperty('--_start', `${pct(a)}%`);
        control.style.setProperty('--_end', `${pct(b)}%`);
        setValueText(a, lo);
        setValueText(b, hi);
        if (out) out.textContent = `${text(lo)} – ${text(hi)}`;
        if (numMin) numMin.value = a.value;
        if (numMax) numMax.value = b.value;
      } else {
        a.style.setProperty('--_fill', `${pct(a)}%`);
        setValueText(a, a.value);
        if (out) out.textContent = text(a.value);
      }
    };
    const clamp = (src) => {
      if (!range) return;
      if (Number(a.value) > Number(b.value)) { if (src === a) a.value = b.value; else b.value = a.value; }
    };
    const value = () => (range ? [Number(a.value), Number(b.value)] : Number(a.value));
    const onInput = (e) => { clamp(e.target); render(); emit(host, 'input', { value: value(), source: 'slider' }); };
    const onChange = (e) => { clamp(e.target); render(); emit(host, 'change', { value: value(), source: 'slider' }); };
    inputs.forEach((i) => { i.addEventListener('input', onInput); i.addEventListener('change', onChange); });

    const fromNumber = (target, num) => () => {
      const raw = String(num.value).trim();
      if (raw === '') { render(); return; }            /* empty: keep the slider where it is */
      const v = Number(raw);
      if (!Number.isFinite(v)) { render(); return; }
      const next = Math.min(Number(target.max), Math.max(Number(target.min), v));
      if (String(next) === target.value) { render(); return; }
      target.value = String(next);
      clamp(target);
      render();
      fireNative(target);
    };
    const onNumberBlur = () => { render(); };          /* restore the box to the slider value if left empty */
    const nm = numMin && fromNumber(a, numMin), nx = numMax && fromNumber(b, numMax);
    if (nm) { numMin.addEventListener('input', nm); numMin.addEventListener('change', nm); numMin.addEventListener('blur', onNumberBlur); }
    if (nx) { numMax.addEventListener('input', nx); numMax.addEventListener('change', nx); numMax.addEventListener('blur', onNumberBlur); }
    render();
    return () => {
      inputs.forEach((i) => { i.removeEventListener('input', onInput); i.removeEventListener('change', onChange); });
      if (nm) { numMin.removeEventListener('input', nm); numMin.removeEventListener('change', nm); numMin.removeEventListener('blur', onNumberBlur); }
      if (nx) { numMax.removeEventListener('input', nx); numMax.removeEventListener('change', nx); numMax.removeEventListener('blur', onNumberBlur); }
    };
  });
}

