// ==========================================================================
// Component: progress-circle (Atlas.extended)
// ==========================================================================
// Progress circle enhancer. The ring is drawn from CSS and aria-valuenow, so it works without JavaScript; this adds a value API that keeps
// aria-valuenow, --atlas-progress-value and the centre label together, and announces milestones and completion (polite).
// <div class="atlas-progress-circle" role="progressbar" data-atlas-progress-circle [data-atlas-announce] ...>

function init$n(root = document) {
  return enhance('progress-circle', root, '.atlas-progress-circle[data-atlas-progress-circle]', (el) => {
    const labelEl = el.querySelector('.atlas-progress-circle__label');
    const min = () => parseFloat(el.getAttribute('aria-valuemin') ?? '0') || 0;
    const max = () => parseFloat(el.getAttribute('aria-valuemax') ?? '100') || 100;
    const pct = (v) => { const span = max() - min(); return span > 0 ? Math.round(((v - min()) / span) * 100) : 0; };
    let lastBand = null;
    const read = () => {
      if (!el.hasAttribute('aria-valuenow')) return null;
      const n = parseFloat(el.getAttribute('aria-valuenow'));
      return Number.isFinite(n) ? n : null; // a hand-written NaN in the markup reads as no value, not as NaN
    };
    function set(v, source = 'api') {
      if (v === null || v === undefined || v === '') {
        el.removeAttribute('aria-valuenow'); el.style.removeProperty('--atlas-progress-value'); el.removeAttribute('aria-valuetext');
        if (labelEl) labelEl.textContent = label$2(el, 'loading', 'Loading');
        emit(el, 'change', { value: null, source });
        return;
      }
      const raw = Number(v);
      if (!Number.isFinite(raw)) return; // refuse anything that is not a number rather than write NaN into aria and the ring
      const n = Math.min(max(), Math.max(min(), raw));
      const p = pct(n);
      el.setAttribute('aria-valuenow', String(n));
      el.style.setProperty('--atlas-progress-value', String(p));
      if (labelEl) labelEl.textContent = `${p}%`;
      if (p >= 100) el.setAttribute('data-complete', ''); else el.removeAttribute('data-complete');
      emit(el, 'change', { value: n, percent: p, source });
      if (el.hasAttribute('data-atlas-announce')) {
        const band = p >= 100 ? 'done' : Math.floor(p / 25);
        if (lastBand !== null && band !== lastBand) {
          const name = el.getAttribute('aria-label') || '';
          announce(p >= 100 ? label$2(el, 'complete', '{name} complete', { name }) : label$2(el, 'percent', '{name} {p}%', { name, p }));
        }
        lastBand = band;
      }
    }
    const p0 = read();
    if (p0 !== null) { const p = pct(p0); lastBand = p >= 100 ? 'done' : Math.floor(p / 25); if (!el.style.getPropertyValue('--atlas-progress-value')) el.style.setProperty('--atlas-progress-value', String(p)); }
    el.atlasProgressCircle = { get value() { return read(); }, set value(v) { set(v); } };
    return () => { delete el.atlasProgressCircle; };
  });
}

