// ==========================================================================
// Component: carousel (Atlas.data)
// ==========================================================================
// Atlas carousel: Prev/Next buttons over a scroll-snap viewport. No autoplay. Off-screen slides are made inert so focus cannot land in hidden slides.

const ready$4 = new WeakSet();

function init$C(root = document) {
  const cleanups = [];
  const targets = new Set(root.querySelectorAll('.atlas-carousel'));
  if (root.nodeType === 1 && root.matches?.('.atlas-carousel')) targets.add(root);
  targets.forEach((carousel) => {
    if (ready$4.has(carousel)) return;
    const viewport = carousel.querySelector('.atlas-carousel__viewport');
    const slides = [...carousel.querySelectorAll('.atlas-carousel__slide')];
    const prev = carousel.querySelector('[data-atlas-carousel="prev"]');
    const next = carousel.querySelector('[data-atlas-carousel="next"]');
    if (!viewport || !slides.length) return;
    ready$4.add(carousel);
    carousel.setAttribute('data-atlas-ready', '');
    const status = carousel.querySelector('.atlas-carousel__status');
    let current = 0;

    // Only a slide with no visible pixels leaves the tab order. An earlier rule made any slide under 60%
    // visible inert, which with two or three slides per view took a partly shown slide out of reach entirely.
    const ratios = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.intersectionRatio > 0) ratios.set(e.target, e.intersectionRatio); else ratios.delete(e.target); });
      slides.forEach((s) => { if (ratios.has(s)) s.removeAttribute('inert'); else s.setAttribute('inert', ''); });
      // The current slide is the one showing most of itself, so a partially visible neighbour never steals it.
      let best = -1; let bestRatio = 0;
      slides.forEach((s, i) => { const r = ratios.get(s) || 0; if (r > bestRatio) { bestRatio = r; best = i; } });
      if (best !== -1 && best !== current) { current = best; emit(carousel, 'change', { value: current, index: current, source: 'carousel' }); }
      sync();
    }, { root: viewport, threshold: [0, 0.01, 0.25, 0.5, 0.75, 1] });
    slides.forEach((s) => io.observe(s));

    function sync() {
      const last = slides.reduce((acc, s, i) => (ratios.has(s) ? i : acc), 0);
      if (prev) prev.setAttribute('aria-disabled', String(current <= 0));
      if (next) next.setAttribute('aria-disabled', String(last >= slides.length - 1));
      if (status) status.textContent = `${current + 1} / ${slides.length}`;
    }
    const step = (dir) => {
      const index = Math.min(slides.length - 1, Math.max(0, current + dir));
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // scrollIntoView honours direction (RTL) and gaps; block: nearest avoids vertical page jumps.
      slides[index].scrollIntoView({ inline: 'start', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      announce(`${label(carousel, 'slide', 'Slide')} ${Math.min(slides.length, Math.max(1, current + dir + 1))} / ${slides.length}`);
    };
    const onClick = (e) => {
      const b = e.target.closest('[data-atlas-carousel]');
      if (!b || !carousel.contains(b) || b.getAttribute('aria-disabled') === 'true') return;
      step(b.getAttribute('data-atlas-carousel') === 'next' ? 1 : -1);
    };
    carousel.addEventListener('click', onClick);
    sync();
    cleanups.push(() => { io.disconnect(); carousel.removeEventListener('click', onClick); ready$4.delete(carousel); carousel.removeAttribute('data-atlas-ready'); slides.forEach((s) => s.removeAttribute('inert')); });
  });
  return () => cleanups.forEach((fn) => fn());
}

