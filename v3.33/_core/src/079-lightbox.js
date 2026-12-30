// ==========================================================================
// Component: lightbox (Atlas.extended)
// ==========================================================================
// lightbox: image viewer in a native <dialog> (showModal). Thumbnails are links to the full image: [data-atlas-lightbox="<dialog id>"] (href = full image,
// data-atlas-caption or the thumbnail alt = caption). Adds: opening from a thumbnail, previous/next (buttons, arrows, Home/End, swipe),
// zoom (+ / - / 0, buttons, double click), caption and "n of total" status, preloading of the neighbours, and focus return to the current thumbnail.

const STEPS = [1, 1.5, 2, 3, 4];

const init$3 = enhancer('dialog.atlas-lightbox', (dlg) => {
  const d = disposer();
  dlg.id ||= uid('atlas-lightbox');
  if (!dlg.hasAttribute('aria-label') && !dlg.hasAttribute('aria-labelledby')) dlg.setAttribute('aria-label', 'Image viewer');
  const q = (s) => dlg.querySelector(s);
  const img = q('.atlas-lightbox__image'); const stage = q('.atlas-lightbox__stage'); const caption = q('.atlas-lightbox__caption');
  const counter = q('.atlas-lightbox__counter'); const level = q('.atlas-lightbox__zoom-level');
  const act = (a) => dlg.querySelector(`[data-atlas-lightbox-action="${a}"]`);
  if (!img || !stage) { console.warn('[atlas] lightbox needs .atlas-lightbox__image inside .atlas-lightbox__stage', dlg); return undefined; }
  const triggers = () => [...document.querySelectorAll(`[data-atlas-lightbox="${cssEscape(dlg.id)}"]`)];
  d.add(setupDialog(dlg, { initialFocus: () => dlg.querySelector('[data-atlas-close]') || dlg.querySelector('button') }));

  let status = q('.atlas-lightbox__status');
  if (!status) { status = document.createElement('div'); status.className = 'atlas-lightbox__status atlas-visually-hidden'; status.setAttribute('role', 'status'); dlg.append(status); }
  counter?.setAttribute('aria-hidden', 'true');
  if (!stage.hasAttribute('tabindex')) stage.setAttribute('tabindex', '0');
  if (!stage.hasAttribute('role')) stage.setAttribute('role', 'group');
  if (!stage.hasAttribute('aria-label')) stage.setAttribute('aria-label', 'Image. Scroll to pan when zoomed');

  let idx = 0; let zoom = 1;
  const loop = hasHook(dlg, 'loop');
  const list = () => triggers();
  const srcOf = (t) => t.getAttribute('href');
  const textOf = (t) => hook(t, 'caption') ?? '';
  const altOf = (t) => hook(t, 'alt') ?? t.querySelector('img')?.getAttribute('alt') ?? textOf(t);
  for (const t of triggers()) if (!t.getAttribute('aria-label') && !(t.textContent || '').trim()) { const name = altOf(t) || textOf(t); if (name) t.setAttribute('aria-label', name); }

  const setZoom = (z, reason = 'action') => {
    zoom = Math.min(Math.max(z, STEPS[0]), STEPS[STEPS.length - 1]);
    dlg.style.setProperty('--_zoom', String(zoom));
    dlg.toggleAttribute('data-zoomed', zoom > 1);
    if (level) level.textContent = `${Math.round(zoom * 100)}%`;
    const zi = act('zoom-in'); const zo = act('zoom-out'); const zr = act('zoom-reset');
    zi?.setAttribute('aria-disabled', String(zoom >= STEPS[STEPS.length - 1])); zo?.setAttribute('aria-disabled', String(zoom <= 1)); zr?.setAttribute('aria-disabled', String(zoom === 1));
    requestAnimationFrame(() => { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2; });
    emit(dlg, 'zoom', { level: zoom, reason });
  };
  const step = (dir) => { const i = STEPS.findIndex((s) => s >= zoom - 0.001); setZoom(STEPS[Math.min(Math.max(i + dir, 0), STEPS.length - 1)]); };

  const preload = (i) => { const t = list()[i]; if (t) { const im = new Image(); im.src = srcOf(t); } };
  let token = 0;
  const show = (i, { announce = true } = {}) => {
    const items = list(); if (!items.length) return;
    idx = loop ? (i + items.length) % items.length : Math.min(Math.max(i, 0), items.length - 1);
    const t = items[idx]; const my = ++token;
    setZoom(1, 'navigate');
    img.dataset.state = 'loading'; q('.atlas-lightbox__message')?.remove();
    img.alt = altOf(t);
    img.onload = () => { if (my === token) delete img.dataset.state; };
    img.onerror = () => {
      if (my !== token) return;
      img.dataset.state = 'error'; img.hidden = true;
      const m = document.createElement('p'); m.className = 'atlas-lightbox__message'; m.setAttribute('role', 'status'); m.textContent = 'This image could not be loaded.'; stage.append(m);
    };
    img.hidden = false; img.src = srcOf(t);
    if (caption) { caption.id ||= uid('atlas-lightbox-caption'); caption.textContent = textOf(t); }
    const text = `Image ${idx + 1} of ${items.length}`;
    if (counter) counter.textContent = `${idx + 1} / ${items.length}`;
    if (announce) status.textContent = textOf(t) ? `${text}. ${textOf(t)}` : text;
    dlg.toggleAttribute('data-single', items.length < 2);
    const prev = act('prev'); const next = act('next');
    prev?.setAttribute('aria-disabled', String(!loop && idx === 0)); next?.setAttribute('aria-disabled', String(!loop && idx === items.length - 1));
    preload(idx + 1); preload(idx - 1);
    emit(dlg, 'change', { index: idx, total: items.length, src: srcOf(t), trigger: t });
  };
  const move = (n) => { const to = idx + n; if (!loop && (to < 0 || to >= list().length)) return; show(to); };

  for (const t of triggers()) d.listen(t, 'click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    idx = Math.max(0, list().indexOf(t));
    openDialog$1(dlg, t);
    show(idx, { announce: false });
    status.textContent = `Image ${idx + 1} of ${list().length}${textOf(t) ? `. ${textOf(t)}` : ''}`;
  });
  d.listen(dlg, 'close', () => { const t = list()[idx]; if (t?.isConnected) t.focus({ preventScroll: false }); img.removeAttribute('src'); setZoom(1, 'close'); });
  d.listen(dlg, 'click', (e) => {
    const b = e.target.closest('[data-atlas-lightbox-action]'); if (b && dlg.contains(b)) {
      if (b.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      const a = b.getAttribute('data-atlas-lightbox-action');
      if (a === 'prev') move(-1); else if (a === 'next') move(1); else if (a === 'zoom-in') step(1); else if (a === 'zoom-out') step(-1); else if (a === 'zoom-reset') setZoom(1);
      else if (a === 'close') closeDialog$1(dlg, 'action');
      return;
    }
    if (e.target === img && e.detail < 2) ;
  });
  d.listen(img, 'dblclick', () => setZoom(zoom > 1 ? 1 : 2));

  d.listen(dlg, 'keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const { next, prev } = inlineKeys(dlg);
    const onStage = e.target === stage;
    if ((e.key === next || e.key === prev) && !(onStage && zoom > 1)) { e.preventDefault(); move(e.key === next ? 1 : -1); return; }
    if (e.key === 'Home') { if (zoom === 1 || !onStage) { e.preventDefault(); show(0); } return; }
    if (e.key === 'End') { if (zoom === 1 || !onStage) { e.preventDefault(); show(list().length - 1); } return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); step(1); } else if (e.key === '-' || e.key === '_') { e.preventDefault(); step(-1); } else if (e.key === '0') { e.preventDefault(); setZoom(1); }
  });

  // Swipe (optional, touch only, only when not zoomed): toward inline-start goes next.
  let sx = 0; let sy = 0; let sid = null;
  d.listen(stage, 'pointerdown', (e) => { if (e.pointerType === 'touch' && e.isPrimary && zoom === 1) { sx = e.clientX; sy = e.clientY; sid = e.pointerId; } });
  d.listen(stage, 'pointerup', (e) => {
    if (e.pointerId !== sid) return; sid = null;
    const dx = e.clientX - sx; const dy = e.clientY - sy;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const rtl = getComputedStyle(dlg).direction === 'rtl';
    move((dx < 0) !== rtl ? 1 : -1);
  });
  d.add(() => { if (dlg.open) dlg.close(); });
  return d.run;
});

