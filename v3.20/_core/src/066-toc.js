// ==========================================================================
// Component: toc (Atlas.extended)
// ==========================================================================
// toc (on this page): scrollspy with IntersectionObserver marks the link of the section being read with aria-current="location".
// Links are native in-page anchors, so hash navigation works without JS. This adds the spy, optional generation from headings
// (data-atlas-toc-for="#article", data-atlas-levels="2,3"), and the collapse behind <details> below 64rem.

const LINK = '.atlas-toc__link';

function generate(nav, scope, levels) {
  const heads = [...scope.querySelectorAll(levels.map((l) => `h${l}`).join(','))].filter((h) => !h.closest('.atlas-toc'));
  const root = document.createElement('ol'); root.className = 'atlas-toc__list';
  const stack = [{ level: 0, list: root }];
  for (const h of heads) {
    h.id ||= uid('atlas-toc-h');
    const level = Number(h.tagName[1]);
    while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
    const li = document.createElement('li');
    const a = document.createElement('a'); a.className = 'atlas-toc__link'; a.href = `#${h.id}`; a.textContent = h.textContent.trim();
    li.append(a);
    stack[stack.length - 1].list.append(li);
    stack.push({ level, li, get list() { let l = li.querySelector(':scope > .atlas-toc__list'); if (!l) { l = document.createElement('ol'); l.className = 'atlas-toc__list'; li.append(l); } return l; } });
  }
  (nav.querySelector('.atlas-toc__details') || nav).append(root);
}

const init$g = enhancer('.atlas-toc', (nav) => {
  const d = disposer();
  if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) {
    const t = nav.querySelector('.atlas-toc__title, .atlas-toc__summary');
    if (t) { t.id ||= uid('atlas-toc-title'); nav.setAttribute('aria-labelledby', t.id); } else console.warn('[atlas] toc needs aria-label or a title', nav);
  }
  const forSel = hook(nav, 'toc-for');
  if (forSel && !nav.querySelector(LINK)) {
    const scope = document.querySelector(forSel);
    if (scope) generate(nav, scope, (hook(nav, 'levels') || '2,3').split(',').map((n) => Number(n.trim())).filter(Boolean));
  }
  const links = () => [...nav.querySelectorAll(LINK)];
  const targetOf = (a) => { const h = a.getAttribute('href'); if (!h || h[0] !== '#' || h.length < 2) return null; try { return document.getElementById(decodeURIComponent(h.slice(1))); } catch { return null; } };
  const pairs = () => links().map((a) => ({ a, t: targetOf(a) })).filter((p) => p.t);

  let current = null;
  const setCurrent = (a, reason) => {
    if (a === current) return;
    current = a;
    for (const l of links()) { if (l === a) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); }
    if (a) {
      // Keep the active link visible inside a scrolling sticky list.
      if (nav.scrollHeight > nav.clientHeight) { const r = a.getBoundingClientRect(); const n = nav.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) a.scrollIntoView({ block: 'nearest' }); }
      emit(nav, 'change', { id: targetOf(a)?.id || null, link: a, reason });
    }
  };

  // Scrollspy: the current section is the last heading that has crossed the line near the top of the viewport.
  let lock = 0;
  const rootSel = hook(nav, 'root');
  const scroller = rootSel ? document.querySelector(rootSel) : null; // a scrolling container instead of the page
  const offset = () => { const v = parseFloat(getComputedStyle(nav).getPropertyValue('--atlas-toc-spy-offset')); return Number.isFinite(v) ? v : 0.25; };
  const spy = () => {
    if (lock) return;
    const ps = pairs(); if (!ps.length) return;
    const box = scroller ? scroller.getBoundingClientRect() : { top: 0, height: innerHeight };
    const line = box.top + box.height * offset();
    let hit = null;
    for (const p of ps) { if (p.t.getBoundingClientRect().top <= line) hit = p; else break; }
    if (!hit) hit = null;
    const atEnd = scroller ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2 : innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (atEnd && ps.length) hit = ps[ps.length - 1];
    setCurrent(hit ? hit.a : (current && (scroller ? scroller.scrollTop : scrollY) > 0 ? current : null), 'scroll');
  };
  let frame = 0;
  const queue = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; spy(); }); };
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    // Observing each target is enough to learn when a section enters or leaves the band; the position test above picks the winner.
    io = new IntersectionObserver(queue, { root: scroller, rootMargin: '0px 0px -60% 0px', threshold: [0, 1] });
    for (const p of pairs()) io.observe(p.t);
    d.add(() => io.disconnect());
  }
  d.listen(scroller || window, 'scroll', queue, { passive: true });
  d.listen(window, 'resize', queue, { passive: true });

  // Hash links: mark immediately and hold the spy until the jump settles, so the mark does not flicker through every section passed.
  d.listen(nav, 'click', (e) => {
    const a = e.target.closest?.(LINK); if (!a || !nav.contains(a)) return;
    setCurrent(a, 'click');
    // Move focus to the section so keyboard users continue reading from there (the browser would otherwise drop it on <body>).
    const t = targetOf(a);
    if (t && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      if (!t.hasAttribute('tabindex')) { t.setAttribute('tabindex', '-1'); t.addEventListener('blur', () => t.removeAttribute('tabindex'), { once: true }); }
      requestAnimationFrame(() => t.focus({ preventScroll: true }));
    }
    clearTimeout(lock); lock = setTimeout(() => { lock = 0; queue(); }, 700);
  });
  d.listen(window, 'hashchange', () => { const a = links().find((l) => l.hash === location.hash); if (a) { setCurrent(a, 'hash'); clearTimeout(lock); lock = setTimeout(() => { lock = 0; queue(); }, 700); } });
  d.add(() => clearTimeout(lock));
  const start = links().find((l) => l.hash && l.hash === location.hash);
  if (start) setCurrent(start, 'hash');
  queue();

  // Collapse behind <details> on small screens: closed by default there, always open at 64rem and up.
  const details = nav.querySelector('.atlas-toc__details');
  if (details && window.matchMedia) {
    const mq = matchMedia('(min-width: 64rem)');
    const apply = () => { details.open = mq.matches; };
    apply();
    d.listen(mq, 'change', apply);
    // Choosing a link on a small screen folds the list away again.
    d.listen(details, 'click', (e) => { if (!mq.matches && e.target.closest?.(LINK)) details.open = false; });
  }
  return d.run;
});

