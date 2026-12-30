// ==========================================================================
// Shared helper: focus ring for embedded frames (no specification of its own)
// ==========================================================================
// Chromium matches no focus selector (:focus, :focus-visible, :focus-within) on an iframe while its
// document holds focus, so a keyboard reader gets no indicator on an embedded page inside atlas-media.
// When focus moves into an iframe the window blurs with the iframe as activeElement; mark its media
// frame until focus comes back. CSS: .atlas-media__frame[data-atlas-embed-focus] draws the ring.

let embedFocusBound = false;
function initEmbedFocus() {
  if (embedFocusBound || typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  embedFocusBound = true;
  const clear = () => {
    document.querySelectorAll('.atlas-media__frame[data-atlas-embed-focus]').forEach((frame) => frame.removeAttribute('data-atlas-embed-focus'));
  };
  window.addEventListener('blur', () => {
    // Firefox reports the blur before activeElement moves to the iframe, so read it on the next tick.
    setTimeout(() => {
      const el = document.activeElement;
      if (el && el.tagName === 'IFRAME' && el.closest) {
        const frame = el.closest('.atlas-media__frame');
        if (frame) frame.setAttribute('data-atlas-embed-focus', '');
      }
    }, 0);
  });
  window.addEventListener('focus', clear);
  document.addEventListener('focusin', clear);
  return undefined;
}
