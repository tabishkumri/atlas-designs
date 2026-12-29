// ==========================================================================
// Component: copy-button (Atlas.extended)
// ==========================================================================
// Copy button: copies text to the clipboard and confirms it. Progressive enhancement of a button that also has .atlas-button or .atlas-icon-button:
// <button type="button" class="atlas-button atlas-copy-button" data-atlas-copy-button data-atlas-copy-text="npm i atlas">Copy</button>
// Source: data-atlas-copy-text (literal) or data-atlas-copy-target (selector of an element or field whose text/value is copied).
// Uses navigator.clipboard where available (secure context), else a selection and execCommand('copy') fallback.
// Confirmation: icon and label swap for data-atlas-reset ms (default 2000) and the polite live region announces it. Icon-only buttons keep their aria-label.
// Labels: data-atlas-label-copied, -copy-failed, -announce-copied. State is exposed as data-state="idle|copied|error".

const svg = (kind, d) => `<svg viewBox="0 0 24 24" aria-hidden="true" data-icon="${kind}">${d}</svg>`;
const ICONS = svg('copy', '<rect x="9" y="9" width="11" height="11" rx="2" stroke-width="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9" stroke-width="2" stroke-linecap="round"/>')
  + svg('check', '<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
  + svg('error', '<circle cx="12" cy="12" r="9" stroke-width="2"/><path d="M12 7.5v5.5M12 16.5v.01" stroke-width="2" stroke-linecap="round"/>');

/** Selection-based fallback for insecure contexts and older browsers. Returns true when the browser accepted the copy. */
function legacyCopy(text, host) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.setAttribute('aria-hidden', 'true');
  ta.tabIndex = -1;
  ta.className = 'atlas-copy-buffer';
  (host.closest('dialog[open], [popover]') || document.body).appendChild(ta);
  const prev = document.activeElement;
  const sel = document.getSelection();
  const saved = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
  ta.remove();
  if (saved && sel) { sel.removeAllRanges(); sel.addRange(saved); }
  if (prev && prev.focus) prev.focus({ preventScroll: true });
  return ok;
}

function init$8(root = document) {
  return enhance('copy-button', root, '.atlas-copy-button[data-atlas-copy-button]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const original = el.innerHTML;
    const text = el.textContent.trim();
    const iconOnly = !text;
    const icon = document.createElement('span');
    icon.className = 'atlas-copy-button__icon';
    icon.innerHTML = ICONS; // static constants
    let lab = null; let idle = null; let done = null;
    el.textContent = '';
    el.appendChild(icon);
    if (!iconOnly) {
      lab = document.createElement('span');
      lab.className = 'atlas-copy-button__label';
      idle = document.createElement('span'); idle.textContent = text; idle.setAttribute('data-for', 'idle');
      done = document.createElement('span'); done.setAttribute('data-for', 'done'); done.setAttribute('aria-hidden', 'true');
      lab.append(idle, done);
      el.appendChild(lab);
    }
    el.setAttribute('data-state', 'idle');
    let timer = 0;

    const source = () => {
      if (a('copy-text') !== null) return a('copy-text');
      const t = a('copy-target') && document.querySelector(a('copy-target'));
      if (!t) return '';
      return 'value' in t && typeof t.value === 'string' ? t.value : t.textContent.trim();
    };
    const setState = (s) => {
      el.setAttribute('data-state', s);
      if (!lab) return;
      // The visible text swaps; the hidden twin keeps the width stable so the layout does not jump.
      const showDone = s !== 'idle';
      idle.toggleAttribute('data-hidden', showDone); idle.setAttribute('aria-hidden', String(showDone));
      done.toggleAttribute('data-hidden', !showDone); done.setAttribute('aria-hidden', String(!showDone));
      done.textContent = s === 'error' ? label$2(el, 'copy-failed', 'Copy failed') : label$2(el, 'copied', 'Copied');
    };
    if (lab) setState('idle');

    async function copy(src = 'keyboard') {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
      const value = source();
      if (emit(el, 'beforecopy', { text: value, source: src }, { cancelable: true }).defaultPrevented) return false;
      let method = null;
      if (value !== '' && navigator.clipboard && window.isSecureContext) {
        try { await navigator.clipboard.writeText(value); method = 'clipboard'; } catch (_) { method = null; }
      }
      if (!method && value !== '') method = legacyCopy(value, el) ? 'fallback' : null;
      clearTimeout(timer);
      if (method) {
        setState('copied');
        announce(label$2(el, 'announce-copied', 'Copied to clipboard'));
        emit(el, 'copy', { text: value, method, source: src });
      } else {
        setState('error');
        announce(label$2(el, 'announce-failed', 'Copy failed. Select the text and copy it manually.'), { politeness: 'assertive' });
        emit(el, 'copyerror', { reason: value === '' ? 'empty' : 'blocked', source: src });
      }
      const ms = Number(a('reset'));
      timer = setTimeout(() => setState('idle'), Number.isFinite(ms) && a('reset') !== null ? ms : 2000);
      return !!method;
    }
    const onClick = (e) => copy(e.detail > 0 ? 'pointer' : 'keyboard');
    el.addEventListener('click', onClick);
    el.atlasCopyButton = { copy: () => copy('api'), get state() { return el.getAttribute('data-state'); } };
    return () => {
      el.removeEventListener('click', onClick);
      clearTimeout(timer);
      el.innerHTML = original;
      el.removeAttribute('data-state');
      delete el.atlasCopyButton;
    };
  });
}

