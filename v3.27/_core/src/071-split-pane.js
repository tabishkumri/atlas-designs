// ==========================================================================
// Component: split-pane (Atlas.extended)
// ==========================================================================
// Split pane enhancer: WAI-ARIA window splitter. The separator is focusable, moves with arrow keys, Home/End, PageUp/PageDown, collapses with Enter, and drags with the pointer.
// <div class="atlas-split-pane" data-atlas-split-pane data-orientation="horizontal|vertical" [data-atlas-min="15"] [data-atlas-max="85"] [data-atlas-step="5"] [data-atlas-size="40"] [data-atlas-collapsible="false"]>
//   <div class="atlas-split-pane__pane" id="a">..</div> <div class="atlas-split-pane__separator" role="separator" aria-label=".."></div> <div class="atlas-split-pane__pane">..</div></div>
// Sizes are percentages of the space beside the separator, for the primary (first) pane.

const clamp$2 = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const numHook = (el, name, dflt) => { const v = parseFloat(hook$1(el, name)); return Number.isFinite(v) ? v : dflt; };

function init$b(root = document) {
  return enhance('split-pane', root, '.atlas-split-pane[data-atlas-split-pane]', (el) => {
    const sep = el.querySelector(':scope > .atlas-split-pane__separator');
    const panes = [...el.querySelectorAll(':scope > .atlas-split-pane__pane')];
    const primary = panes[0];
    if (!sep || !primary) return undefined;
    const stacked = () => el.getAttribute('data-orientation') === 'vertical';
    const min = clamp$2(numHook(el, 'min', 15), 0, 90);
    const max = clamp$2(numHook(el, 'max', 85), min, 100);
    const step = numHook(el, 'step', 5);
    const collapsible = hook$1(el, 'collapsible') !== 'false';
    const disabled = () => sep.getAttribute('aria-disabled') === 'true';

    if (!el.hasAttribute('data-orientation')) el.setAttribute('data-orientation', 'horizontal');
    sep.setAttribute('role', 'separator');
    if (!sep.hasAttribute('tabindex')) sep.setAttribute('tabindex', '0');
    primary.id ||= uid('atlas-pane');
    sep.setAttribute('aria-controls', primary.id);
    if (!sep.hasAttribute('aria-label') && !sep.hasAttribute('aria-labelledby')) sep.setAttribute('aria-label', label$2(el, 'resize', 'Resize panes'));
    sep.setAttribute('aria-orientation', stacked() ? 'horizontal' : 'vertical'); // a separator between side by side panes is a vertical line
    sep.setAttribute('aria-valuemin', String(collapsible ? 0 : min));
    sep.setAttribute('aria-valuemax', String(max));

    let value = clamp$2(numHook(el, 'size', parseFloat(sep.getAttribute('aria-valuenow')) || 50), min, max);
    let restore = value;
    let collapsed = collapsible && el.hasAttribute('data-collapsed');

    function apply(source, silent) {
      el.style.setProperty('--_size', String(collapsed ? 0 : value));
      sep.setAttribute('aria-valuenow', String(Math.round(collapsed ? 0 : value)));
      if (collapsed) sep.setAttribute('aria-valuetext', label$2(el, 'collapsed', 'Collapsed')); else sep.removeAttribute('aria-valuetext');
      el.toggleAttribute('data-collapsed', collapsed);
      primary.inert = collapsed;
      if (!silent) emit(el, 'resize', { value: collapsed ? 0 : Math.round(value * 10) / 10, collapsed, source });
    }
    function set(v, source) {
      const next = clamp$2(v, min, max);
      if (!collapsed && next === value) return;
      collapsed = false;
      value = next;
      apply(source);
    }
    function collapse(source) { if (!collapsible || collapsed) return; restore = value; collapsed = true; apply(source); }
    function expand(source) { if (!collapsed) return; collapsed = false; value = clamp$2(restore, min, max); apply(source); }
    const toggle = (source) => (collapsed ? expand(source) : collapse(source));

    const current = () => (collapsed ? 0 : value);
    const onKey = (e) => {
      if (disabled() || e.altKey || e.ctrlKey || e.metaKey) return;
      const rtl = isRtl$1(el);
      const grow = stacked() ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
      const shrink = stacked() ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
      let handled = true;
      switch (e.key) {
        case grow: set(current() + step, 'keyboard'); break;
        case shrink: set(current() - step, 'keyboard'); break;
        case 'PageUp': case 'PageDown': set(current() + (e.key === 'PageUp' ? 1 : -1) * step * 4, 'keyboard'); break;
        case 'Home': set(min, 'keyboard'); break;
        case 'End': set(max, 'keyboard'); break;
        case 'Enter': if (collapsible) toggle('keyboard'); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
    };

    // Pointer: the position under the pointer becomes the separator's centre.
    const fromPointer = (e) => {
      const r = el.getBoundingClientRect();
      const sepSize = stacked() ? sep.offsetHeight : sep.offsetWidth;
      let pos; let total;
      if (stacked()) { pos = e.clientY - r.top - el.clientTop; total = el.clientHeight; }
      else if (isRtl$1(el)) { pos = r.right - el.clientLeft - e.clientX; total = el.clientWidth; }
      else { pos = e.clientX - r.left - el.clientLeft; total = el.clientWidth; }
      const space = total - sepSize;
      return space > 0 ? ((pos - sepSize / 2) / space) * 100 : value;
    };
    let dragging = false;
    const onDown = (e) => {
      if (disabled() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true;
      sep.setPointerCapture?.(e.pointerId);
      el.setAttribute('data-dragging', '');
      sep.focus({ preventScroll: true });
      e.preventDefault();
    };
    const onMove = (e) => { if (dragging) set(fromPointer(e), 'pointer'); };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      el.removeAttribute('data-dragging');
      if (sep.hasPointerCapture?.(e.pointerId)) sep.releasePointerCapture(e.pointerId);
    };
    const onDbl = () => { if (!disabled() && collapsible) toggle('pointer'); };

    sep.addEventListener('keydown', onKey);
    sep.addEventListener('pointerdown', onDown);
    sep.addEventListener('pointermove', onMove);
    sep.addEventListener('pointerup', onUp);
    sep.addEventListener('pointercancel', onUp);
    sep.addEventListener('dblclick', onDbl);
    apply('init', true);

    el.atlasSplitPane = {
      get value() { return current(); },
      set value(v) { const next = Number(v); if (Number.isFinite(next)) set(next, 'api'); },
      get collapsed() { return collapsed; },
      collapse: () => collapse('api'),
      expand: () => expand('api'),
      toggle: () => toggle('api'),
    };
    return () => {
      sep.removeEventListener('keydown', onKey);
      sep.removeEventListener('pointerdown', onDown);
      sep.removeEventListener('pointermove', onMove);
      sep.removeEventListener('pointerup', onUp);
      sep.removeEventListener('pointercancel', onUp);
      sep.removeEventListener('dblclick', onDbl);
      el.style.removeProperty('--_size');
      primary.inert = false;
      delete el.atlasSplitPane;
    };
  });
}

