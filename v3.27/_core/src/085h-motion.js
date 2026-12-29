// ==========================================================================
// Motion helpers (Atlas): count-up
// ==========================================================================
// atlas-animate-count: a number counts from zero to its data-count-to value when it scrolls into view.
// The final text is already in the markup, so the number reads correctly without JavaScript and with
// reduced motion. The duration is the --atlas-motion-duration-slow token, read from the computed style.
// <bdi class="atlas-animate-count" data-count-to="48200">48,200</bdi>
// Every enhanced element exposes el.atlasCount.replay() to run the count again.

function initMotion(root = document) {
  return enhance('motion', root, '.atlas-animate-count[data-count-to]', (el) => {
    const raw = el.getAttribute('data-count-to');
    const to = Number(raw);
    if (!Number.isFinite(to)) return undefined;
    const original = el.textContent;
    const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const decimals = (String(raw).match(/\.(\d+)/) || [null, ''])[1].length;
    const lang = (el.closest('[lang]') || document.documentElement).getAttribute('lang') || 'en';
    const format = new Intl.NumberFormat(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    let raf = 0, io = null;
    const duration = () => {
      const v = getComputedStyle(el).getPropertyValue('--atlas-motion-duration-slow').trim();
      const n = parseFloat(v);
      if (!Number.isFinite(n)) return 0;
      return /ms$/.test(v) ? n : n * 1000;
    };
    const stop = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (io) { io.disconnect(); io = null; }
    };
    const run = () => {
      if (!el.isConnected) return;
      stop();
      if (reduced()) { el.textContent = original; return; }
      const ms = duration();
      if (!(ms > 1)) { el.textContent = original; return; }
      const start = performance.now();
      el.textContent = format.format(0);
      const step = (now) => {
        if (!el.isConnected) return;
        const t = Math.min(1, (now - start) / ms);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = t >= 1 ? original : format.format(to * eased);
        if (t < 1) raf = requestAnimationFrame(step);
        else raf = 0;
      };
      raf = requestAnimationFrame(step);
    };
    if (reduced()) el.textContent = original;
    else if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((entries) => {
        if (!el.isConnected) { stop(); return; }
        if (entries.some((e) => e.isIntersecting)) { stop(); run(); }
      }, { threshold: 0.4 });
      io.observe(el);
    } else run();
    el.atlasCount = { replay: run };
    return () => { stop(); delete el.atlasCount; if (el.isConnected) el.textContent = original; };
  });
}
