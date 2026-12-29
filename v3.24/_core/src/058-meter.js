// ==========================================================================
// Component: meter (Atlas.extended)
// ==========================================================================
// Meter enhancer. The native <meter> works without JavaScript; this keeps the text value and status word in step with it,
// sets data-status on the root (optimum | suboptimum | poor, from the HTML low/high/optimum rules) and announces status changes.
// <div class="atlas-meter" data-atlas-meter> ... <meter class="atlas-meter__bar" ...> ... <span class="atlas-meter__value"> <span class="atlas-meter__status"> </div>
// Optional: data-atlas-format="percent" (default shows the raw value), data-atlas-announce (polite announcement when the status changes).

const num$3 = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };

/** HTML meter algorithm: which region the value sits in. */
function statusOf({ min, max, low, high, optimum, value }) {
  const region = (x) => (x < low ? 0 : x > high ? 2 : 1);
  const o = region(optimum); const v = region(value);
  if (o === v) return 'optimum';
  return Math.abs(o - v) === 1 ? 'suboptimum' : 'poor';
}

function init$o(root = document) {
  return enhance('meter', root, '.atlas-meter[data-atlas-meter]', (el) => {
    const bar = el.querySelector('.atlas-meter__bar');
    if (!bar) return undefined;
    const native = bar.tagName === 'METER';
    const valueEl = el.querySelector('.atlas-meter__value');
    const statusEl = el.querySelector('.atlas-meter__status');
    const fixed = el.hasAttribute('data-tone') || el.hasAttribute('data-series');
    let lastStatus = null;
    const read = () => {
      const g = (a, n, d) => num$3(native ? bar[n] : bar.getAttribute(a), d);
      const min = g('aria-valuemin', 'min', 0); const max = g('aria-valuemax', 'max', 100);
      const value = Math.min(max, Math.max(min, g('aria-valuenow', 'value', 0)));
      const low = num$3(bar.getAttribute(native ? 'low' : 'data-low'), min);
      const high = num$3(bar.getAttribute(native ? 'high' : 'data-high'), max);
      const optimum = num$3(bar.getAttribute(native ? 'optimum' : 'data-optimum'), (min + max) / 2);
      return { min, max, value, low: Math.max(min, low), high: Math.min(max, Math.max(low, high)), optimum };
    };
    const words = () => ({
      optimum: label$2(el, 'optimum', 'Good'), suboptimum: label$2(el, 'suboptimum', 'Fair'), poor: label$2(el, 'poor', 'Critical'),
    });
    function sync(source = 'init') {
      const m = read();
      const status = statusOf(m);
      if (!fixed) el.setAttribute('data-status', status);
      if (!native) {
        bar.style.setProperty('--atlas-meter-ratio', String(m.max > m.min ? (m.value - m.min) / (m.max - m.min) : 0));
      }
      const fmt = el.getAttribute('data-atlas-format');
      const shown = fmt === 'percent' ? `${Math.round(m.max > m.min ? ((m.value - m.min) / (m.max - m.min)) * 100 : 0)}%` : String(m.value);
      if (valueEl && source !== 'init') valueEl.textContent = shown;
      if (valueEl && source === 'init' && !valueEl.textContent.trim()) valueEl.textContent = shown;
      const word = fixed ? null : words()[status];
      if (statusEl && word && (source !== 'init' || !statusEl.textContent.trim())) statusEl.textContent = word;
      if (!native && !bar.hasAttribute('aria-valuetext')) bar.setAttribute('aria-valuetext', word ? `${shown}, ${word}` : shown);
      if (!native && source !== 'init') bar.setAttribute('aria-valuetext', word ? `${shown}, ${word}` : shown);
      if (lastStatus !== null && status !== lastStatus && el.hasAttribute('data-atlas-announce') && !fixed) {
        const name = (bar.labels && bar.labels[0]?.textContent) || bar.getAttribute('aria-label') || '';
        announce(`${name} ${shown}, ${word}`.trim());
      }
      if (status !== lastStatus && lastStatus !== null) emit(el, 'change', { value: m.value, status, source });
      lastStatus = status;
    }
    sync('init');
    // Native meter has no change event: observe attribute changes (and value set through the API).
    const mo = new MutationObserver(() => sync('attribute'));
    mo.observe(bar, { attributes: true, attributeFilter: ['value', 'min', 'max', 'low', 'high', 'optimum', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'data-low', 'data-high', 'data-optimum'] });
    el.atlasMeter = {
      get value() { return read().value; },
      set value(v) { const next = Number(v); if (Number.isFinite(next)) bar.setAttribute(native ? 'value' : 'aria-valuenow', String(next)); },
      get status() { return statusOf(read()); },
    };
    return () => { mo.disconnect(); delete el.atlasMeter; };
  });
}

