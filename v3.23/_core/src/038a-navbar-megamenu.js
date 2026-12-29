// ==========================================================================
// Navbar megamenu enhancement (Atlas.overlays)
// ==========================================================================
// Hover-intent for megamenu disclosures on fine pointers only. Click, keyboard, Escape, focus leave
// and outside click are handled by the navbar enhancer; this opens on pointerenter and closes after
// the pointer leaves, unless focus is still inside the item.

const initNavbarMegamenu = enhancer('.atlas-navbar', (root) => {
  const d = disposer();
  const fine = typeof matchMedia === 'function' ? matchMedia('(hover: hover) and (pointer: fine)') : null;
  if (!fine) return undefined;
  const timers = new Set();
  root.querySelectorAll('.atlas-navbar__megamenu').forEach((panel) => {
    if (!panel.id) return;
    const trigger = root.querySelector('[aria-controls="' + cssEscape(panel.id) + '"]');
    if (!trigger) return;
    const item = trigger.parentElement || trigger;
    let timer = 0;
    const clear = () => { if (timer) { clearTimeout(timer); timers.delete(timer); timer = 0; } };
    const open = () => {
      clear();
      if (!fine.matches) return;
      if (trigger.getAttribute('aria-expanded') !== 'true') trigger.click();
    };
    const close = () => {
      clear();
      if (!fine.matches) return;
      timer = setTimeout(() => {
        timers.delete(timer);
        timer = 0;
        if (trigger.getAttribute('aria-expanded') === 'true' && !item.contains(document.activeElement)) trigger.click();
      }, 150);
      timers.add(timer);
    };
    d.listen(item, 'pointerenter', open);
    d.listen(item, 'pointerleave', close);
    d.listen(item, 'focusin', clear);
  });
  d.add(() => { timers.forEach((id) => clearTimeout(id)); timers.clear(); });
  return d.run;
});
