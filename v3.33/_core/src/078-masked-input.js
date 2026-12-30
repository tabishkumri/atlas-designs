// ==========================================================================
// Component: masked-input (Atlas.extended)
// ==========================================================================
// Masked input: a text field that formats what you type against a pattern and keeps the caret where you expect it. Progressive enhancement.
// <input class="atlas-text-field atlas-masked-input" data-atlas-mask="(###) ###-####" aria-describedby="hint">
// Pattern: # digit, A letter, * letter or digit, \ escapes the next character, everything else is a literal that is inserted for you.
// Literals appear lazily (after the character that precedes them is typed) so Backspace never has to fight them.
// Attributes: data-atlas-transform="upper|lower", data-atlas-submit="raw" (submit the unmasked value under the field's name).
// The typed value, caret and selection are handled on beforeinput; an input-event pass catches autofill, drops and undo.
// Events: atlas:change {value, raw, complete, source} on every edit, atlas:complete when the last slot is filled.

const KINDS = { '#': /\d/u, A: /\p{L}/u, '*': /[\p{L}\d]/u };
const KIND_NAMES = { '#': 'digits', A: 'letters', '*': 'letters or digits' };

function compile(mask) {
  const slots = [];
  const lits = [''];
  for (let i = 0; i < mask.length; i++) {
    const c = mask[i];
    if (c === '\\' && i + 1 < mask.length) { lits[slots.length] += mask[++i]; continue; }
    if (KINDS[c]) { slots.push(c); lits.push(''); } else lits[slots.length] += c;
  }
  return { slots, lits };
}

function init$4(root = document) {
  return enhance('masked-input', root, 'input[data-atlas-mask]', (input) => {
    const mask = input.getAttribute('data-atlas-mask') || '';
    const { slots, lits } = compile(mask);
    if (!slots.length) return undefined;
    const n = slots.length;
    const tf = input.getAttribute('data-atlas-transform');
    const tx = (ch) => (tf === 'upper' ? ch.toUpperCase() : tf === 'lower' ? ch.toLowerCase() : ch);
    const fits = (j, ch) => KINDS[slots[j]].test(ch);
    const isLiteral = (ch) => lits.some((r) => r.includes(ch));
    const kinds = [...new Set(slots)];
    const kindText = kinds.length === 1 ? label$2(input, `kind-${kinds[0] === '#' ? 'digits' : kinds[0] === 'A' ? 'letters' : 'any'}`, KIND_NAMES[kinds[0]]) : label$2(input, 'kind-any', KIND_NAMES['*']);

    /** Feed typed or pasted text into raw. Literals that line up with the pattern are swallowed. Returns the new raw, how many characters were accepted and whether something was refused. */
    function feed(base, text) {
      let out = base;
      let lp = 0;
      let acc = 0;
      let rej = false;
      for (const ch0 of text) {
        if (out.length >= n) break;
        const run = lits[out.length];
        if (lp < run.length && ch0 === run[lp]) { lp++; continue; }
        const ch = tx(ch0);
        if (fits(out.length, ch)) { out += ch; acc++; lp = 0; } else if (!isLiteral(ch0)) rej = true;
      }
      return { raw: out, acc, rej };
    }
    function pushRaw(base, chars) {
      let out = base;
      for (const ch0 of chars) { if (out.length >= n) break; const ch = tx(ch0); if (fits(out.length, ch)) out += ch; }
      return out;
    }
    function format(raw) {
      let text = '';
      const pos = [];
      for (let j = 0; j < raw.length; j++) { text += lits[j]; pos.push(text.length); text += raw[j]; }
      if (raw.length === n) text += lits[n];
      return { text, pos };
    }

    let raw = '';
    let pos = [];
    let internal = false;
    const rawIndexAt = (p) => pos.filter((x) => x < p).length;
    const caretFor = (i, text) => (i >= raw.length ? text.length : i === 0 ? pos[0] : pos[i - 1] + 1);

    // Hint, input hints, placeholder, error
    if (!input.hasAttribute('placeholder')) input.setAttribute('placeholder', mask.replace(/\\(.)/g, '$1').replace(/[#A*]/g, '_'));
    if (!input.hasAttribute('inputmode') && kinds.length === 1 && kinds[0] === '#') input.setAttribute('inputmode', 'numeric');
    input.setAttribute('autocomplete', input.getAttribute('autocomplete') || 'off');
    input.setAttribute('spellcheck', 'false');
    if (!input.hasAttribute('autocapitalize')) input.setAttribute('autocapitalize', 'off');
    const hasHint = (input.getAttribute('aria-describedby') || '').split(/\s+/).some((id) => id && document.getElementById(id));
    let ownHint = null;
    if (!hasHint) {
      ownHint = document.createElement('span');
      ownHint.className = 'atlas-visually-hidden';
      ownHint.id = uid('atlas-mask-hint');
      ownHint.textContent = label$2(input, 'hint', 'Enter {count} {kinds}. Punctuation is added for you.', { count: n, kinds: kindText });
      input.after(ownHint);
      describe(input, ownHint.id, true);
    }
    const field = input.closest('.atlas-field');
    let err = field ? field.querySelector('.atlas-field__error[data-atlas-mask-error]') : null;
    let ownErr = false;
    if (!err) {
      err = document.createElement('p');
      err.className = 'atlas-field__error';
      err.id = uid('atlas-mask-error');
      err.hidden = true;
      (field && field.contains(input) ? field : input.parentElement).appendChild(err);
      ownErr = true;
    }
    if (!err.id) err.id = uid('atlas-mask-error');
    const incompleteMsg = () => label$2(input, 'incomplete', 'Enter all {count} {kinds}.', { count: n, kinds: kindText });
    function setError(on) {
      err.hidden = !on;
      err.textContent = on ? incompleteMsg() : '';
      if (on) { input.setAttribute('aria-invalid', 'true'); describe(input, err.id, true); announce(incompleteMsg()); }
      else { if (ownErr || input.getAttribute('aria-invalid') === 'true') input.removeAttribute('aria-invalid'); describe(input, err.id, false); }
    }

    // Raw (unmasked) submission
    const submitRaw = input.getAttribute('data-atlas-submit') === 'raw';
    let hidden = null;
    if (submitRaw && input.name) {
      hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = input.name;
      input.removeAttribute('name');
      input.after(hidden);
    }

    function sync(source, { silent = false } = {}) {
      const f = format(raw);
      pos = f.pos;
      if (input.value !== f.text) input.value = f.text;
      if (hidden) { hidden.value = raw; hidden.disabled = input.disabled; }
      const complete = raw.length === n;
      input.setCustomValidity(raw && !complete ? incompleteMsg() : '');
      if (!err.hidden && (complete || !raw)) setError(false);
      if (!silent) emit(input, 'change', { value: input.value, raw, complete, source });
      if (!silent && complete) emit(input, 'complete', { value: input.value, raw });
      return f;
    }
    function apply(nextRaw, caretRaw, inputType, data, source) {
      raw = nextRaw;
      const f = sync(source);
      const c = caretFor(caretRaw, f.text);
      internal = true;
      try { input.setSelectionRange(c, c); } catch (e) { /* type without a selection API */ }
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
      internal = false;
    }

    const onBeforeInput = (e) => {
      if (input.readOnly || input.disabled || e.isComposing) return;
      const t = e.inputType;
      const a = input.selectionStart ?? input.value.length;
      const b = input.selectionEnd ?? a;
      const rs = rawIndexAt(a);
      const re = rawIndexAt(b);
      if (/^insert(Text|ReplacementText|FromPaste|FromDrop|FromYank)$/.test(t)) {
        const text = e.data ?? (e.dataTransfer && e.dataTransfer.getData('text/plain')) ?? '';
        if (!text) return;
        e.preventDefault();
        const r = feed(raw.slice(0, rs), text);
        if (!r.acc) { if (r.rej) announce(label$2(input, 'rejected', 'Only {kinds} are accepted here.', { kinds: kindText })); return; }
        apply(pushRaw(r.raw, raw.slice(re)), r.raw.length, t, e.data, t === 'insertFromPaste' ? 'paste' : 'keyboard');
        return;
      }
      let nraw;
      let caret;
      if (t === 'deleteContentBackward' && rs === re) { if (!rs) { e.preventDefault(); return; } nraw = raw.slice(0, rs - 1) + raw.slice(rs); caret = rs - 1; }
      else if (t === 'deleteContentForward' && rs === re) { if (rs >= raw.length) { e.preventDefault(); return; } nraw = raw.slice(0, rs) + raw.slice(rs + 1); caret = rs; }
      else if (/^delete(Word|SoftLine|HardLine)Backward$/.test(t) && rs === re) { nraw = raw.slice(rs); caret = 0; }
      else if (/^delete(Word|SoftLine|HardLine)Forward$/.test(t) && rs === re) { nraw = raw.slice(0, rs); caret = rs; }
      else if (/^delete/.test(t)) { nraw = raw.slice(0, rs) + raw.slice(re); caret = rs; }
      else return;
      e.preventDefault();
      apply(nraw, caret, t, null, 'keyboard');
    };
    // Autofill, undo, IME and anything the beforeinput pass left to the browser: re-parse the whole value.
    const onInput = () => {
      if (internal) return;
      const caretAt = input.selectionStart ?? input.value.length;
      raw = feed('', input.value).raw;
      const c = feed('', input.value.slice(0, caretAt)).raw.length;
      const f = sync('input');
      const p = caretFor(c, f.text);
      try { input.setSelectionRange(p, p); } catch (e) { /* ignore */ }
    };
    const onBlur = () => { if (raw && raw.length < n) setError(true); };
    const onReset = () => setTimeout(() => { raw = feed('', input.value).raw; sync('reset', { silent: true }); }, 0);
    const form = input.form;
    input.addEventListener('beforeinput', onBeforeInput);
    input.addEventListener('input', onInput);
    input.addEventListener('blur', onBlur);
    if (form) form.addEventListener('reset', onReset);

    raw = feed('', input.value).raw;
    sync('init', { silent: true });

    input.atlasMaskedInput = {
      get raw() { return raw; },
      get value() { return input.value; },
      set value(v) { raw = feed('', String(v)).raw; sync('api'); },
      get complete() { return raw.length === n; },
      mask,
    };
    return () => {
      input.removeEventListener('beforeinput', onBeforeInput);
      input.removeEventListener('input', onInput);
      input.removeEventListener('blur', onBlur);
      if (form) form.removeEventListener('reset', onReset);
      if (hidden) { if (hidden.name) input.name = hidden.name; hidden.remove(); }
      if (ownHint) { describe(input, ownHint.id, false); ownHint.remove(); }
      if (ownErr) { describe(input, err.id, false); err.remove(); }
      input.setCustomValidity('');
      delete input.atlasMaskedInput;
    };
  });
}

