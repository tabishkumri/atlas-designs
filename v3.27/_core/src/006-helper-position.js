// ==========================================================================
// Helper: position
// ==========================================================================
// Atlas positioner: place a top-layer floating element next to an anchor. Logical, RTL-aware, flips, clamps.
//
// API
//   place(anchor, floating, { side, align, offset, matchWidth, flip })
//     side:   'block-end' (default) | 'block-start' | 'inline-end' | 'inline-start'   (logical, mirrored in RTL)
//     align:  'start' (default) | 'center' | 'end'                                      (cross axis, logical)
//     offset: gap in px (default 4);  matchWidth: min inline size = anchor width;  flip: use opposite side if no room
//   autoPlace(anchor, floating, options) -> stop()   place now and re-place on scroll / resize / floating resize
//   isRtl(el)
// Writes ONLY custom properties on `floating`: --_x (inline-start offset), --_y (block-start offset),
// --_max-block, --_min-inline; and attributes data-side (final side), data-placed.
// CSS maps them: `inset-block: var(--_y) auto; inset-inline: var(--_x) auto; position: fixed; margin: 0;`
// Opt in to CSS anchor positioning with data-atlas-positioning="anchor" (JS path stays the default;
// html.atlas-no-anchor disables the enhancement). Floating element must be in the top layer (popover/dialog).
const isRtl$2 = (el) => getComputedStyle(el).direction === 'rtl';


const SIDE$1 = { 'block-end': 'bottom', 'block-start': 'top', 'inline-end': 'inline-end', 'inline-start': 'inline-start' };
const OPPOSITE = { 'block-end': 'block-start', 'block-start': 'block-end', 'inline-end': 'inline-start', 'inline-start': 'inline-end' };
const MARGIN = 8;
const supportsAnchor = () => typeof CSS !== 'undefined' && CSS.supports && CSS.supports('anchor-name', '--a') && !document.documentElement.classList.contains('atlas-no-anchor');
let anchorCount = 0;

/**
 * Place a top-layer floating element next to an anchor.
 * Writes only custom properties: --_x (inline-start offset), --_y (block-start offset),
 * --_max-block, --_min-inline. CSS turns them into logical insets.
 * Opt in to CSS anchor positioning with data-atlas-positioning="anchor" on the floating element.
 */
function place(anchor, floating, { side = 'block-end', align = 'start', offset = 4, matchWidth = false, flip = true } = {}) {
  if (floating.getAttribute('data-atlas-positioning') === 'anchor' && supportsAnchor()) {
    if (!anchor.style.getPropertyValue('--_anchor')) {
      const name = `--atlas-anchor-${++anchorCount}`;
      anchor.style.setProperty('--_anchor', name);
      floating.style.setProperty('--_anchor', name);
    }
    const span = align === 'end' ? 'span-inline-start' : align === 'center' ? '' : 'span-inline-end';
    const areaSide = side.startsWith('block') ? side : side;
    floating.style.setProperty('--_area', `${areaSide} ${span}`.trim());
    floating.setAttribute('data-placed', '');
    floating.setAttribute('data-side', side);
    return;
  }
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const rtl = isRtl$2(floating);
  floating.style.setProperty('--_x', '0px');
  floating.style.setProperty('--_y', '0px');
  floating.style.setProperty('--_min-inline', matchWidth ? `${anchor.getBoundingClientRect().width}px` : '0px');
  floating.style.setProperty('--_max-block', `${vh - MARGIN * 2}px`);
  const a = anchor.getBoundingClientRect();
  let w = floating.offsetWidth;
  let h = floating.offsetHeight;

  const physical = (s) => (s === 'inline-end' ? (rtl ? 'left' : 'right') : s === 'inline-start' ? (rtl ? 'right' : 'left') : SIDE$1[s]);
  const room = (s) => {
    const p = physical(s);
    return p === 'bottom' ? vh - a.bottom - offset - MARGIN : p === 'top' ? a.top - offset - MARGIN
      : p === 'right' ? vw - a.right - offset - MARGIN : a.left - offset - MARGIN;
  };
  const need = (s) => (physical(s) === 'top' || physical(s) === 'bottom' ? h : w);
  let chosen = side;
  if (flip && room(side) < need(side) && room(OPPOSITE[side]) > room(side)) chosen = OPPOSITE[side];

  const p = physical(chosen);
  let left; let top;
  if (p === 'bottom' || p === 'top') {
    top = p === 'bottom' ? a.bottom + offset : a.top - h - offset;
    if (align === 'center') left = a.left + (a.width - w) / 2;
    else if ((align === 'start') !== rtl) left = a.left; // start in LTR, end in RTL: left edges align
    else left = a.right - w;
  } else {
    left = p === 'right' ? a.right + offset : a.left - w - offset;
    if (align === 'center') top = a.top + (a.height - h) / 2;
    else top = align === 'end' ? a.bottom - h : a.top;
  }
  // Keep inside the viewport, then constrain height so long menus scroll instead of overflowing.
  if (p === 'bottom' || p === 'top') {
    const avail = Math.max(room(chosen), 96);
    if (h > avail) { floating.style.setProperty('--_max-block', `${avail}px`); h = Math.min(h, avail); if (p === 'top') top = a.top - h - offset; }
  }
  left = Math.min(Math.max(left, MARGIN), Math.max(MARGIN, vw - w - MARGIN));
  top = Math.min(Math.max(top, MARGIN), Math.max(MARGIN, vh - h - MARGIN));
  floating.style.setProperty('--_x', `${rtl ? vw - (left + w) : left}px`);
  floating.style.setProperty('--_y', `${top}px`);
  floating.setAttribute('data-side', chosen);
  floating.setAttribute('data-placed', '');
}

/** Place now and keep placed on scroll/resize until stop() is called. */
function autoPlace$1(anchor, floating, options) {
  let frame = 0;
  const run = () => { frame = 0; if (anchor.isConnected && floating.isConnected) place(anchor, floating, options); };
  const queue = () => { if (!frame) frame = requestAnimationFrame(run); };
  place(anchor, floating, options);
  window.addEventListener('scroll', queue, { capture: true, passive: true });
  window.addEventListener('resize', queue, { passive: true });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(queue) : null;
  ro?.observe(floating);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', queue, { capture: true });
    window.removeEventListener('resize', queue);
    ro?.disconnect();
    floating.removeAttribute('data-placed');
  };
}

