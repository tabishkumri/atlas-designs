// ==========================================================================
// Component: sparkline (Atlas.extended)
// ==========================================================================
// Sparkline enhancer: draws the SVG for one series and gives it a text alternative.
// <figure class="atlas-sparkline" data-atlas-sparkline data-variant="line|bar|area" data-atlas-label="Name" data-atlas-values="1,2,3"
//   [data-atlas-labels="Mon,Tue,Wed"] [data-atlas-unit=" ms"] [data-atlas-summary="custom text"] [data-atlas-min / data-atlas-max]>
// Values come from data-atlas-values, else from the rows of a .atlas-sparkline__table inside (th = label, last td = value).

const NS = 'http://www.w3.org/2000/svg';
const num$1 = (s) => { const n = parseFloat(String(s).replace(/[^\d.eE+-]/g, '')); return Number.isFinite(n) ? n : NaN; };

function readData(el) {
  const raw = el.getAttribute('data-atlas-values');
  if (raw !== null) {
    const labels = (el.getAttribute('data-atlas-labels') || '').split(',').map((s) => s.trim());
    return raw.split(',').map((s, i) => ({ v: parseFloat(s), l: labels[i] || '' })).filter((p) => Number.isFinite(p.v));
  }
  const rows = [...el.querySelectorAll('.atlas-sparkline__table tbody tr')];
  return rows.map((r) => {
    const cells = [...r.children];
    const th = cells.find((c) => c.tagName === 'TH');
    const td = cells.filter((c) => c.tagName === 'TD').pop();
    return { v: td ? num$1(td.getAttribute('data-value') ?? td.textContent) : NaN, l: th ? th.textContent.trim() : '' };
  }).filter((p) => Number.isFinite(p.v));
}

const svg$1 = (name, attrs = {}) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const r2 = (n) => Math.round(n * 100) / 100;

function init$d(root = document) {
  return enhance('sparkline', root, '.atlas-sparkline[data-atlas-sparkline]', (el) => {
    let chart = null;

    function summary(data, name) {
      const custom = el.getAttribute('data-atlas-summary');
      if (custom) return custom;
      const fmt = new Intl.NumberFormat(lang(el));
      const unit = el.getAttribute('data-atlas-unit') || '';
      const f = (n) => fmt.format(n) + unit;
      if (!data.length) return label$2(el, 'empty', '{name}: no data', { name });
      const vs = data.map((p) => p.v);
      const first = vs[0], last = vs[vs.length - 1];
      const trend = last > first ? label$2(el, 'up', 'up') : last < first ? label$2(el, 'down', 'down') : label$2(el, 'flat', 'flat');
      const hi = data[vs.indexOf(Math.max(...vs))], lo = data[vs.indexOf(Math.min(...vs))];
      const at = (p) => (p.l ? ` (${p.l})` : '');
      return label$2(el, 'summary', '{name}: {trend}, from {first} to {last} over {count} points. Highest {high}{highAt}, lowest {low}{lowAt}.', {
        name, trend, first: f(first), last: f(last), count: fmt.format(vs.length), high: f(hi.v), highAt: at(hi), low: f(lo.v), lowAt: at(lo),
      });
    }

    function render() {
      const data = readData(el);
      const type = el.getAttribute('data-variant') || 'line';
      const name = el.getAttribute('data-atlas-label') || el.querySelector('.atlas-sparkline__caption')?.textContent.trim() || el.querySelector('.atlas-sparkline__table caption')?.textContent.trim() || label$2(el, 'name', 'Trend');
      chart?.remove();
      chart = svg$1('svg', { class: 'atlas-sparkline__svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none', role: 'img', focusable: 'false', 'aria-label': summary(data, name) });
      el.prepend(chart);
      if (!data.length) return;
      const vs = data.map((p) => p.v);
      const n = vs.length;
      const hasMin = el.hasAttribute('data-atlas-min'), hasMax = el.hasAttribute('data-atlas-max');
      let lo = hasMin ? parseFloat(el.getAttribute('data-atlas-min')) : Math.min(...vs);
      let hi = hasMax ? parseFloat(el.getAttribute('data-atlas-max')) : Math.max(...vs);
      if (type === 'bar') { lo = hasMin ? lo : Math.min(0, lo); hi = hasMax ? hi : Math.max(0, hi); }
      const span = hi - lo;
      const Y = (v) => (span === 0 ? 50 : r2(100 - ((Math.min(hi, Math.max(lo, v)) - lo) / span) * 100));
      if (type === 'bar') {
        const slot = 100 / n, w = r2(slot * 0.7), y0 = span === 0 ? 100 : Y(0);
        data.forEach((p, i) => {
          const y = Y(p.v);
          const top = Math.min(y, y0), h = Math.abs(y - y0);
          chart.append(svg$1('rect', { class: 'atlas-sparkline__bar', x: r2(i * slot + (slot - w) / 2), y: top, width: w, height: span === 0 ? 100 : h }));
        });
        chart.append(svg$1('path', { class: 'atlas-sparkline__baseline', d: `M0 ${y0}H100` }));
        return;
      }
      const pts = vs.map((v, i) => [n === 1 ? 50 : r2((i * 100) / (n - 1)), Y(v)]);
      const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
      if (type === 'area') chart.append(svg$1('path', { class: 'atlas-sparkline__area', d: `${line}L${pts[n - 1][0]} 100L${pts[0][0]} 100Z` }));
      chart.append(svg$1('path', { class: 'atlas-sparkline__line', d: n === 1 ? `M0 ${pts[0][1]}H100` : line }));
      const [lx, ly] = pts[n - 1];
      chart.append(svg$1('path', { class: 'atlas-sparkline__end', d: `M${lx} ${ly}h0.01` }));
    }

    render();
    const mo = new MutationObserver((ms) => { if (ms.some((m) => m.type === 'attributes')) render(); });
    mo.observe(el, { attributes: true, attributeFilter: ['data-atlas-values', 'data-atlas-labels', 'data-variant', 'data-atlas-label', 'data-atlas-unit', 'data-atlas-summary', 'data-atlas-min', 'data-atlas-max'] });
    el.atlasSparkline = {
      get values() { return readData(el).map((p) => p.v); },
      set values(v) { el.setAttribute('data-atlas-values', [...v].join(',')); },
      render,
    };
    return () => { mo.disconnect(); chart?.remove(); delete el.atlasSparkline; };
  });
}

