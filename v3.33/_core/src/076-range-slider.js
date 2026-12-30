// ==========================================================================
// Component: range-slider (Atlas.extended)
// ==========================================================================
// Range slider: one or two thumbs on a custom track (APG slider and multi-thumb slider). Progressive enhancement.
// Without JavaScript the native <input type="range"> elements inside the control stay visible and working.
// <div class="atlas-range-slider" data-atlas-range-slider role="group" aria-labelledby=".."> .. <div class="atlas-range-slider__control"> <input type="range"> [<input type="range">] </div></div>
// Attributes: data-atlas-large-step (PageUp/PageDown, default a tenth of the range), data-atlas-min-gap (smallest distance between two thumbs),
// data-atlas-prefix / -suffix (value text), data-atlas-ticks (tick step, with data-atlas-tick-labels), data-orientation="vertical",
// data-disabled, data-readonly, data-invalid. min, max, step, value and name come from the native inputs, which keep the form value.

const clamp$1 = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const decimals = (n) => { const s = String(n); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };

function init$6(root = document) {
  return enhance('range-slider', root, '.atlas-range-slider[data-atlas-range-slider]', (el) => {
    const inputs = [...el.querySelectorAll('input[type="range"]')].slice(0, 2);
    if (!inputs.length) return undefined;
    const dual = inputs.length === 2;
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const min = num(inputs[0].getAttribute('min'), 0);
    const max = num(inputs[0].getAttribute('max'), 100);
    const step = num(inputs[0].getAttribute('step'), 1) > 0 ? num(inputs[0].getAttribute('step'), 1) : 1;
    const digits = Math.max(decimals(step), decimals(min));
    const large = num(a('large-step'), Math.max(step, Math.round((max - min) / 10 / step) * step));
    const gap = Math.min(Math.max(0, num(a('min-gap'), 0)), max - min);
    const prefix = a('prefix') || '';
    const suffix = a('suffix') || '';
    const snap = (v) => Number((min + Math.round((v - min) / step) * step).toFixed(digits));
    const vertical = () => el.getAttribute('data-orientation') === 'vertical';
    const nf = new Intl.NumberFormat(lang(el), { maximumFractionDigits: digits, minimumFractionDigits: digits });
    const fmt = (v) => `${prefix}${nf.format(v)}${suffix}`;

    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
      const lab = el.querySelector('.atlas-range-slider__label');
      if (lab) { if (!lab.id) lab.id = uid('atlas-range-label'); el.setAttribute('aria-labelledby', lab.id); }
    }
    const control = el.querySelector('.atlas-range-slider__control') || inputs[0].parentElement;
    const output = el.querySelector('.atlas-range-slider__output');
    const groupLabel = (() => {
      const id = el.getAttribute('aria-labelledby');
      const n = id ? document.getElementById(id.split(/\s+/)[0]) : el.querySelector('.atlas-range-slider__label');
      return n ? n.textContent.trim() : el.getAttribute('aria-label') || '';
    })();
    // Order the thumbs and enforce data-atlas-min-gap inside [min, max] so every ARIA range stays valid.
    const orderVals = (arr) => {
      if (!dual) return [arr[0]];
      let lo = arr[0] <= arr[1] ? arr[0] : arr[1];
      let hi = arr[0] <= arr[1] ? arr[1] : arr[0];
      if (hi - lo < gap) {
        lo = clamp$1(lo, min, max - gap);
        hi = clamp$1(hi < lo + gap ? lo + gap : hi, lo + gap, max);
        if (hi - lo < gap) lo = Math.max(min, hi - gap);
      }
      return [lo, hi];
    };
    let vals = orderVals(inputs.map((i) => clamp$1(snap(num(i.value, min)), min, max)));
    vals.forEach((v, i) => { inputs[i].value = String(v); });
    const defaults = vals.slice();

    // Track, fill, ticks, thumbs. The native inputs stay in the DOM (hidden) so the form value and events keep working.
    const track = document.createElement('span');
    track.className = 'atlas-range-slider__track';
    track.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.className = 'atlas-range-slider__fill';
    track.appendChild(fill);
    control.insertBefore(track, control.firstChild);
    let ticks = null;
    const tickStep = num(a('ticks'), 0);
    if (tickStep > 0 && max > min) {
      ticks = document.createElement('div');
      ticks.className = 'atlas-range-slider__ticks';
      ticks.setAttribute('aria-hidden', 'true');
      const showLabels = el.hasAttribute('data-atlas-tick-labels');
      for (let v = min; v <= max + 1e-9; v += tickStep) {
        const t = document.createElement('span');
        t.className = 'atlas-range-slider__tick';
        t.style.setProperty('--_p', String((v - min) / (max - min)));
        if (showLabels) t.textContent = fmt(Number(v.toFixed(digits)));
        ticks.appendChild(t);
      }
      control.insertAdjacentElement('afterend', ticks);
    }
    const names = inputs.map((inp, i) => inp.getAttribute('aria-label') || (inp.labels && inp.labels[0] && inp.labels[0].textContent.trim())
      || (dual ? `${groupLabel}, ${i ? label$2(el, 'max', 'maximum') : label$2(el, 'min', 'minimum')}` : groupLabel));
    const thumbs = inputs.map((inp, i) => {
      const t = document.createElement('span');
      t.className = 'atlas-range-slider__thumb';
      t.id = uid('atlas-range-thumb');
      t.setAttribute('role', 'slider');
      t.setAttribute('tabindex', '0');
      t.setAttribute('aria-label', names[i]);
      t.dataset.index = String(i);
      control.appendChild(t);
      inp.hidden = true;
      inp.setAttribute('tabindex', '-1');
      return t;
    });

    let disabled = false;
    let readonly = false;
    const limits = (i) => [i === 1 ? vals[0] + gap : min, i === 0 && dual ? vals[1] - gap : max];
    function render() {
      const span = max - min || 1;
      const p = vals.map((v) => (v - min) / span);
      control.style.setProperty('--_pa', dual ? String(p[0]) : '0');
      control.style.setProperty('--_pb', String(dual ? p[1] : p[0]));
      thumbs.forEach((t, i) => {
        const [lo, hi] = limits(i);
        t.style.setProperty('--_p', String(p[i]));
        t.setAttribute('aria-valuemin', String(lo));
        t.setAttribute('aria-valuemax', String(hi));
        t.setAttribute('aria-valuenow', String(vals[i]));
        t.setAttribute('aria-valuetext', fmt(vals[i]));
      });
      if (output) output.textContent = dual ? label$2(el, 'range', '{min} – {max}', { min: fmt(vals[0]), max: fmt(vals[1]) }) : fmt(vals[0]);
    }
    function refresh() {
      // data-disabled hides the real controls behind the thumbs; the native inputs carry the form value,
      // so they have to be disabled as well or a disabled slider still submits.
      const offByAttr = el.hasAttribute('data-disabled');
      inputs.forEach((inp) => {
        if (offByAttr && !inp.disabled) { inp.disabled = true; inp._atlasAttrDisabled = true; }
        else if (!offByAttr && inp._atlasAttrDisabled) { inp.disabled = false; inp._atlasAttrDisabled = false; }
      });
      disabled = offByAttr || inputs.some((i) => i.matches(':disabled'));
      readonly = el.hasAttribute('data-readonly');
      const describedby = el.getAttribute('aria-describedby');
      thumbs.forEach((t) => {
        t.setAttribute('aria-orientation', vertical() ? 'vertical' : 'horizontal');
        t.setAttribute('tabindex', disabled ? '-1' : '0');
        if (disabled) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        if (readonly) t.setAttribute('aria-readonly', 'true'); else t.removeAttribute('aria-readonly');
        if (el.hasAttribute('data-invalid')) t.setAttribute('aria-invalid', 'true'); else t.removeAttribute('aria-invalid');
        if (describedby) t.setAttribute('aria-describedby', describedby); else t.removeAttribute('aria-describedby');
      });
    }
    function setVal(i, v, source, commit) {
      if (disabled || readonly) return false;
      const [lo, hi] = limits(i);
      const next = clamp$1(snap(v), lo, hi);
      const changed = next !== vals[i];
      if (changed) {
        vals[i] = next;
        inputs[i].value = String(next);
        render();
        inputs[i].dispatchEvent(new Event('input', { bubbles: true }));
        emit(el, 'input', detail(source));
      }
      if (commit && changed) finish(i, source);
      return changed;
    }
    const detail = (source) => ({ value: dual ? vals.slice() : vals[0], values: vals.slice(), source });
    let dirty = -1;
    const finish = (i, source) => {
      inputs[i].dispatchEvent(new Event('change', { bubbles: true }));
      emit(el, 'change', detail(source));
      dirty = -1;
    };

    // Keyboard (APG slider). Arrows follow the reading direction on a horizontal slider.
    const onKeyDown = (e) => {
      const t = e.target.closest('.atlas-range-slider__thumb');
      if (!t || e.altKey || e.ctrlKey || e.metaKey) return;
      const i = Number(t.dataset.index);
      const rtl = !vertical() && isRtl$1(el);
      const [lo, hi] = limits(i);
      let v;
      switch (e.key) {
        case 'ArrowRight': v = vals[i] + (rtl ? -step : step); break;
        case 'ArrowUp': v = vals[i] + step; break;
        case 'ArrowLeft': v = vals[i] + (rtl ? step : -step); break;
        case 'ArrowDown': v = vals[i] - step; break;
        case 'PageUp': v = vals[i] + large; break;
        case 'PageDown': v = vals[i] - large; break;
        case 'Home': v = lo; break;
        case 'End': v = hi; break;
        default: return;
      }
      e.preventDefault();
      setVal(i, v, 'keyboard', true);
    };

    // Pointer: press on a thumb drags it; press on the track moves the nearest thumb there (a single pointer alternative to dragging).
    let drag = -1;
    let grab = 0;
    const fraction = (e) => {
      const r = control.getBoundingClientRect();
      const thumb = thumbs[0].getBoundingClientRect();
      const size = vertical() ? thumb.height : thumb.width;
      let f;
      if (vertical()) f = 1 - (e.clientY - r.top - size / 2) / ((r.height - size) || 1);
      else { f = (e.clientX - r.left - size / 2) / ((r.width - size) || 1); if (isRtl$1(el)) f = 1 - f; }
      return clamp$1(f, 0, 1);
    };
    const toValue = (f) => min + f * (max - min);
    const onPointerDown = (e) => {
      if (e.button > 0 || disabled || readonly) return;
      const onThumb = e.target.closest('.atlas-range-slider__thumb');
      const f = fraction(e);
      const v = toValue(f);
      let i = 0;
      if (onThumb) { i = Number(onThumb.dataset.index); grab = (vals[i] - min) / (max - min || 1) - f; }
      else {
        grab = 0;
        if (dual) i = Math.abs(v - vals[0]) < Math.abs(v - vals[1]) || (vals[0] === vals[1] && v < vals[0]) ? 0 : 1;
      }
      e.preventDefault();
      thumbs[i].focus({ preventScroll: true });
      drag = i;
      dirty = -1;
      try { control.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      el.setAttribute('data-dragging', '');
      if (setVal(i, toValue(clamp$1(f + grab, 0, 1)), 'pointer', false)) dirty = i;
    };
    const onPointerMove = (e) => {
      if (drag < 0) return;
      const v = toValue(clamp$1(fraction(e) + grab, 0, 1));
      if (dual && vals[0] === vals[1] && v !== vals[0]) {
        const j = v > vals[0] ? 1 : 0;
        if (j !== drag) { drag = j; dirty = -1; thumbs[j].focus({ preventScroll: true }); }
      }
      if (setVal(drag, v, 'pointer', false)) dirty = drag;
    };
    const onPointerUp = (e) => {
      if (drag < 0) return;
      const i = drag;
      drag = -1;
      el.removeAttribute('data-dragging');
      try { control.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (dirty >= 0) finish(i, 'pointer');
    };
    const onFocusIn = (e) => {
      const t = e.target.closest && e.target.closest('.atlas-range-slider__thumb');
      if (t) thumbs.forEach((x) => { if (x === t) x.setAttribute('data-active', ''); else x.removeAttribute('data-active'); });
    };

    const form = el.closest('form');
    const onReset = () => setTimeout(() => {
      vals = orderVals(inputs.map((inp, i) => clamp$1(snap(num(inp.value, defaults[i])), min, max)));
      vals.forEach((v, i) => { inputs[i].value = String(v); });
      render();
    }, 0);
    const mo = new MutationObserver(() => { refresh(); });
    mo.observe(el, { attributes: true, attributeFilter: ['data-disabled', 'data-readonly', 'data-invalid', 'data-orientation', 'aria-describedby'] });

    control.addEventListener('keydown', onKeyDown);
    control.addEventListener('pointerdown', onPointerDown);
    control.addEventListener('pointermove', onPointerMove);
    control.addEventListener('pointerup', onPointerUp);
    control.addEventListener('pointercancel', onPointerUp);
    control.addEventListener('focusin', onFocusIn);
    if (form) form.addEventListener('reset', onReset);
    refresh();
    render();

    el.atlasRangeSlider = {
      get value() { return dual ? vals.slice() : vals[0]; },
      set value(v) {
        const before = vals.slice();
        const next = [].concat(v).slice(0, thumbs.length).map((x, i) => clamp$1(snap(num(x, vals[i])), min, max));
        while (next.length < thumbs.length) next.push(vals[next.length]);
        vals = orderVals(next);
        if (!vals.some((n, i) => n !== before[i])) return;
        vals.forEach((n, i) => { inputs[i].value = String(n); });
        render();
        inputs.forEach((inp, i) => {
          if (vals[i] !== before[i]) { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
        });
        emit(el, 'input', detail('api'));
        emit(el, 'change', detail('api'));
      },
      get values() { return vals.slice(); },
      get disabled() { return disabled; },
      set disabled(on) { el.toggleAttribute('data-disabled', !!on); refresh(); },
      refresh,
    };
    return () => {
      mo.disconnect();
      control.removeEventListener('keydown', onKeyDown);
      control.removeEventListener('pointerdown', onPointerDown);
      control.removeEventListener('pointermove', onPointerMove);
      control.removeEventListener('pointerup', onPointerUp);
      control.removeEventListener('pointercancel', onPointerUp);
      control.removeEventListener('focusin', onFocusIn);
      if (form) form.removeEventListener('reset', onReset);
      thumbs.forEach((t) => t.remove());
      track.remove();
      if (ticks) ticks.remove();
      inputs.forEach((i) => { i.hidden = false; i.removeAttribute('tabindex'); });
      delete el.atlasRangeSlider;
    };
  });
}

