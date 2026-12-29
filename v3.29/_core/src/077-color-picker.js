// ==========================================================================
// Component: color-picker (Atlas.extended)
// ==========================================================================
// Color picker: saturation/brightness area, hue slider, optional alpha slider, hex input and preset swatches. Progressive enhancement.
// <div class="atlas-color-picker" data-atlas-color-picker role="group" aria-label=".."><input class="atlas-color-picker__input" type="color" name="c" value="#1f6f4a"></div>
// Without JavaScript the native colour input is shown. Once enhanced it is hidden and a hidden field with the same name carries the value (#rrggbb, or #rrggbbaa when alpha is below 1).
// Attributes: data-atlas-alpha (adds the opacity slider and 8 digit hex), data-atlas-value (start colour), data-atlas-swatches ("#hex, Name=#hex"),
// data-disabled, data-readonly, data-invalid. Events: atlas:input while changing, atlas:change when committed, detail {value, rgb, hsv, source}.

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`).join(', ');
const hex2 = (n) => n.toString(16).padStart(2, '0');

function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
  return [r + m, g + m, b + m].map((n) => Math.round(n * 255));
}
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}
function parseHex(str, alpha = true) {
  const m = /^#?([0-9a-f]{3,8})$/i.exec(String(str).trim());
  if (!m) return null;
  let t = m[1];
  if (t.length === 3 || t.length === 4) t = [...t].map((c) => c + c).join('');
  if (t.length !== 6 && t.length !== 8) return null;
  if (t.length === 8 && !alpha) return null;
  return { r: parseInt(t.slice(0, 2), 16), g: parseInt(t.slice(2, 4), 16), b: parseInt(t.slice(4, 6), 16), a: t.length === 8 ? parseInt(t.slice(6), 16) / 255 : 1 };
}
const mk = (tag, cls, attrs = {}) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };

function init$5(root = document) {
  return enhance('color-picker', root, '.atlas-color-picker[data-atlas-color-picker]', (el) => {
    const a = (n) => el.getAttribute(`data-atlas-${n}`);
    const alphaOn = el.hasAttribute('data-atlas-alpha');
    const native = el.querySelector('input[type="color"], input.atlas-color-picker__input');
    const name = (native && native.name) || a('name') || '';
    const start = parseHex(a('value') || (native && native.value) || '#000000', alphaOn) || { r: 0, g: 0, b: 0, a: 1 };
    let { h, s, v } = rgbToHsv(start.r, start.g, start.b);
    let alpha = start.a;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
    el.style.setProperty('--_hue-stops', HUE_STOPS);

    const rgb = () => hsvToRgb(h, s, v);
    function hexOf() {
      const [r, g, b] = rgb();
      return `#${hex2(r)}${hex2(g)}${hex2(b)}${alphaOn && alpha < 1 ? hex2(Math.round(alpha * 255)) : ''}`;
    }

    // Parts
    const area = mk('div', 'atlas-color-picker__area');
    const areaThumb = mk('span', 'atlas-color-picker__thumb', { role: 'slider', tabindex: '0', 'aria-label': label$2(el, 'area', 'Saturation and brightness'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'data-part': 'area' });
    area.appendChild(areaThumb);
    const row = mk('div', 'atlas-color-picker__row');
    const preview = mk('span', 'atlas-color-picker__preview', { 'aria-hidden': 'true' });
    const channels = mk('div', 'atlas-color-picker__channels');
    const hue = mk('div', 'atlas-color-picker__hue');
    const hueThumb = mk('span', 'atlas-color-picker__thumb', { role: 'slider', tabindex: '0', 'aria-label': label$2(el, 'hue', 'Hue'), 'aria-valuemin': '0', 'aria-valuemax': '360', 'data-part': 'hue' });
    hue.appendChild(hueThumb);
    channels.appendChild(hue);
    let alphaEl = null;
    let alphaThumb = null;
    if (alphaOn) {
      alphaEl = mk('div', 'atlas-color-picker__alpha');
      alphaThumb = mk('span', 'atlas-color-picker__thumb', { role: 'slider', tabindex: '0', 'aria-label': label$2(el, 'alpha', 'Opacity'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'data-part': 'alpha' });
      alphaEl.appendChild(alphaThumb);
      channels.appendChild(alphaEl);
    }
    row.append(preview, channels);

    const fields = mk('div', 'atlas-color-picker__fields');
    const hexId = uid('atlas-color-hex');
    const hexLabel = mk('label', 'atlas-color-picker__label', { for: hexId });
    hexLabel.textContent = label$2(el, 'hex', 'Hex');
    const hexInput = mk('input', 'atlas-text-field atlas-color-picker__hex', { id: hexId, type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', dir: 'ltr', maxlength: alphaOn ? '9' : '7' });
    fields.append(hexLabel, hexInput);
    let eyedropper = null;
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      eyedropper = mk('button', 'atlas-color-picker__eyedropper', { type: 'button', 'aria-label': label$2(el, 'eyedropper', 'Pick a colour from the screen') });
      eyedropper.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l4 4M4 20l1-4 9.5-9.5a2 2 0 012.8 0l.2.2a2 2 0 010 2.8L8 19l-4 1z"/><path d="M15 5l4 4"/></svg>';
      fields.appendChild(eyedropper);
    }
    const err = mk('p', 'atlas-field__error', { id: uid('atlas-color-err'), hidden: '' });
    const errText = label$2(el, 'invalid', alphaOn ? 'Enter a hex colour such as #1f6f4a or #1f6f4a80.' : 'Enter a hex colour such as #1f6f4a.');
    err.textContent = errText;

    const swatchSpecs = (a('swatches') || '').split(',').map((t) => t.trim()).filter(Boolean).map((t) => {
      const eq = t.indexOf('=');
      const nm = eq > 0 ? t.slice(0, eq).trim() : '';
      const c = parseHex(eq > 0 ? t.slice(eq + 1) : t, alphaOn);
      return c ? { name: nm, c, hex: `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${c.a < 1 ? hex2(Math.round(c.a * 255)) : ''}` } : null;
    }).filter(Boolean);
    let presets = null;
    const swatchBtns = [];
    if (swatchSpecs.length) {
      presets = mk('div', 'atlas-color-picker__swatches', { role: 'group', 'aria-label': label$2(el, 'presets', 'Preset colours') });
      for (const sp of swatchSpecs) {
        const b = mk('button', 'atlas-color-picker__swatch', { type: 'button', 'aria-label': sp.name ? `${sp.name} ${sp.hex}` : sp.hex, 'aria-pressed': 'false' });
        b.style.setProperty('--_swatch', `rgb(${sp.c.r} ${sp.c.g} ${sp.c.b} / ${sp.c.a})`);
        b.dataset.hex = sp.hex;
        presets.appendChild(b);
        swatchBtns.push(b);
      }
    }
    const hidden = mk('input', '', { type: 'hidden' });
    if (name) hidden.name = name;
    if (native) { native.removeAttribute('name'); native.hidden = true; native.setAttribute('tabindex', '-1'); }
    el.append(area, row, fields, err);
    if (presets) el.appendChild(presets);
    el.appendChild(hidden);

    // State to DOM
    let editing = false;
    let disabled = false;
    let readonly = false;
    const pct = (n) => Math.round(n * 100);
    function render() {
      const [r, g, b] = rgb();
      el.style.setProperty('--_hue-color', `hsl(${h} 100% 50%)`);
      el.style.setProperty('--_opaque', `rgb(${r} ${g} ${b})`);
      el.style.setProperty('--_color', `rgb(${r} ${g} ${b} / ${alpha})`);
      area.style.setProperty('--_s', String(s));
      area.style.setProperty('--_v', String(v));
      hue.style.setProperty('--_p', String(h / 360));
      areaThumb.setAttribute('aria-valuenow', String(pct(s)));
      areaThumb.setAttribute('aria-valuetext', label$2(el, 'area-text', 'Saturation {s}%, brightness {v}%', { s: pct(s), v: pct(v) }));
      hueThumb.setAttribute('aria-valuenow', String(Math.round(h)));
      hueThumb.setAttribute('aria-valuetext', label$2(el, 'hue-text', '{h} degrees', { h: Math.round(h) }));
      if (alphaThumb) {
        alphaEl.style.setProperty('--_p', String(alpha));
        alphaThumb.setAttribute('aria-valuenow', String(pct(alpha)));
        alphaThumb.setAttribute('aria-valuetext', label$2(el, 'alpha-text', '{a}% opacity', { a: pct(alpha) }));
      }
      const hx = hexOf();
      if (!editing) hexInput.value = hx;
      const six = hx.slice(0, 7);
      hidden.value = hx;
      if (native) native.value = six;
      for (const bt of swatchBtns) bt.setAttribute('aria-pressed', String(bt.dataset.hex === hx));
    }
    const detail = (source) => ({ value: hexOf(), rgb: { r: rgb()[0], g: rgb()[1], b: rgb()[2], a: Math.round(alpha * 100) / 100 }, hsv: { h: Math.round(h), s: Math.round(s * 100) / 100, v: Math.round(v * 100) / 100 }, source });
    function changed(source, commit) {
      render();
      hidden.dispatchEvent(new Event('input', { bubbles: true }));
      emit(el, 'input', detail(source));
      if (commit) { hidden.dispatchEvent(new Event('change', { bubbles: true })); emit(el, 'change', detail(source)); }
    }
    function setFromRgb(c, source, commit) {
      const t = rgbToHsv(c.r, c.g, c.b);
      if (t.s > 0 && t.v > 0) h = t.h; // hue is undefined for grey and black: keep the last one
      if (t.v > 0) s = t.s; // saturation is undefined for black
      v = t.v;
      alpha = alphaOn ? c.a : 1;
      changed(source, commit);
    }
    const setError = (on) => {
      err.hidden = !on;
      if (on) { hexInput.setAttribute('aria-invalid', 'true'); describe(hexInput, err.id, true); }
      else { if (!el.hasAttribute('data-invalid')) hexInput.removeAttribute('aria-invalid'); describe(hexInput, err.id, false); }
    };
    function refresh() {
      disabled = el.hasAttribute('data-disabled') || (!!native && native.matches(':disabled'));
      readonly = el.hasAttribute('data-readonly');
      for (const t of [areaThumb, hueThumb, alphaThumb]) {
        if (!t) continue;
        t.setAttribute('tabindex', disabled ? '-1' : '0');
        if (disabled) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        if (readonly) t.setAttribute('aria-readonly', 'true'); else t.removeAttribute('aria-readonly');
      }
      hexInput.disabled = disabled;
      hexInput.readOnly = readonly;
      hidden.disabled = disabled;
      if (eyedropper) eyedropper.disabled = disabled || readonly;
      for (const b of swatchBtns) { b.disabled = disabled; if (readonly) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }
      if (el.hasAttribute('data-invalid')) hexInput.setAttribute('aria-invalid', 'true'); else if (err.hidden) hexInput.removeAttribute('aria-invalid');
      const db = el.getAttribute('aria-describedby');
      if (db) { for (const t of [areaThumb, hueThumb, alphaThumb]) if (t) t.setAttribute('aria-describedby', db); db.split(/\s+/).forEach((id) => describe(hexInput, id, true)); }
    }
    const locked = () => disabled || readonly;

    // Pointer: the area and the rails are the pointer surface, the thumbs are the focusable sliders.
    function bindDrag(surface, thumb, apply) {
      let on = false;
      const frac = (e) => {
        const r = surface.getBoundingClientRect();
        let fx = (e.clientX - r.left) / (r.width || 1);
        if (isRtl$1(el)) fx = 1 - fx;
        return [clamp(fx, 0, 1), clamp((e.clientY - r.top) / (r.height || 1), 0, 1)];
      };
      surface.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || locked()) return;
        e.preventDefault();
        thumb.focus({ preventScroll: true });
        on = true;
        try { surface.setPointerCapture(e.pointerId); } catch (err2) { /* synthetic */ }
        el.setAttribute('data-dragging', '');
        apply(...frac(e), 'pointer');
        changed('pointer', false);
      });
      surface.addEventListener('pointermove', (e) => { if (!on) return; apply(...frac(e), 'pointer'); changed('pointer', false); });
      const up = (e) => {
        if (!on) return;
        on = false;
        el.removeAttribute('data-dragging');
        try { surface.releasePointerCapture(e.pointerId); } catch (err2) { /* ignore */ }
        changed('pointer', true);
      };
      surface.addEventListener('pointerup', up);
      surface.addEventListener('pointercancel', up);
    }
    bindDrag(area, areaThumb, (fx, fy) => { s = fx; v = 1 - fy; });
    bindDrag(hue, hueThumb, (fx) => { h = fx * 360; });
    if (alphaEl) bindDrag(alphaEl, alphaThumb, (fx) => { alpha = Math.round(fx * 100) / 100; });

    // Keyboard (APG slider; the area is a two dimensional slider). Arrows follow the reading direction.
    const horiz = (e) => (e.key === 'ArrowRight' ? (isRtl$1(el) ? -1 : 1) : e.key === 'ArrowLeft' ? (isRtl$1(el) ? 1 : -1) : 0);
    function onKey(e) {
      const t = e.target.closest('.atlas-color-picker__thumb');
      if (!t || e.altKey || e.ctrlKey || e.metaKey || locked()) return;
      const part = t.dataset.part;
      const big = e.shiftKey ? 10 : 1;
      const dx = horiz(e);
      const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      let used = true;
      if (part === 'area') {
        if (dx) s = clamp(s + (dx * big) / 100, 0, 1);
        else if (dy) v = clamp(v + (dy * big) / 100, 0, 1);
        else if (e.key === 'PageUp') v = clamp(v + 0.1, 0, 1);
        else if (e.key === 'PageDown') v = clamp(v - 0.1, 0, 1);
        else if (e.key === 'Home') s = 0;
        else if (e.key === 'End') s = 1;
        else used = false;
      } else {
        const max = part === 'hue' ? 360 : 100;
        const cur = part === 'hue' ? h : Math.round(alpha * 100);
        const d = dx || dy;
        let nx = null;
        if (d) nx = cur + d * big;
        else if (e.key === 'PageUp') nx = cur + 10;
        else if (e.key === 'PageDown') nx = cur - 10;
        else if (e.key === 'Home') nx = 0;
        else if (e.key === 'End') nx = max;
        if (nx === null) used = false;
        else if (part === 'hue') h = clamp(nx, 0, 360); else alpha = clamp(nx, 0, 100) / 100;
      }
      if (!used) return;
      e.preventDefault();
      changed('keyboard', true);
    }
    el.addEventListener('keydown', onKey);

    // Hex field
    function commitHex(source) {
      const txt = hexInput.value.trim();
      if (!txt) { editing = false; render(); setError(false); return; }
      const c = parseHex(txt, alphaOn);
      editing = false;
      if (!c) { setError(true); return; }
      setError(false);
      setFromRgb(c, source, true);
    }
    const onHexInput = () => {
      if (locked()) return;
      const txt = hexInput.value.trim();
      const digits = txt.replace(/^#/, '');
      if (err.hidden === false) setError(false);
      if (/^[0-9a-f]+$/i.test(digits) && (digits.length === 6 || (alphaOn && digits.length === 8))) {
        editing = true;
        setFromRgb(parseHex(txt, alphaOn), 'hex', false);
      }
    };
    const onHexKey = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); commitHex('hex'); }
      else if (e.key === 'Escape') { editing = false; setError(false); render(); }
    };
    const onHexBlur = () => { if (hexInput.value.trim() || editing) commitHex('hex'); };
    hexInput.addEventListener('input', onHexInput);
    hexInput.addEventListener('keydown', onHexKey);
    hexInput.addEventListener('blur', onHexBlur);
    hexInput.addEventListener('focus', () => { editing = false; });

    const onPresets = (e) => {
      const b = e.target.closest('.atlas-color-picker__swatch');
      if (!b || locked()) return;
      setError(false);
      setFromRgb(parseHex(b.dataset.hex, alphaOn), 'swatch', true);
      announce(label$2(el, 'picked', 'Colour {hex}', { hex: b.dataset.hex }));
    };
    if (presets) presets.addEventListener('click', onPresets);
    const onDrop = () => {
      new window.EyeDropper().open().then((r) => { const c = parseHex(r.sRGBHex, false); if (c) setFromRgb(c, 'eyedropper', true); }).catch(() => {});
    };
    if (eyedropper) eyedropper.addEventListener('click', onDrop);

    const form = el.closest('form');
    const onReset = () => setTimeout(() => { const c = parseHex(startHex0, alphaOn); if (c) { editing = false; setError(false); setFromRgb(c, 'reset', false); } }, 0);
    const startHex0 = hexOf();
    if (form) form.addEventListener('reset', onReset);
    const mo = new MutationObserver(refresh);
    mo.observe(el, { attributes: true, attributeFilter: ['data-disabled', 'data-readonly', 'data-invalid', 'aria-describedby'] });
    refresh();
    render();

    el.atlasColorPicker = {
      get value() { return hexOf(); },
      set value(x) { const c = parseHex(x, alphaOn); if (c) { editing = false; setFromRgb(c, 'api', true); } },
      get rgb() { const [r, g, b] = rgb(); return { r, g, b, a: alpha }; },
      refresh,
    };
    return () => {
      mo.disconnect();
      el.removeEventListener('keydown', onKey);
      if (form) form.removeEventListener('reset', onReset);
      [area, row, fields, err, presets, hidden].forEach((n) => n && n.remove());
      if (native) { native.hidden = false; native.removeAttribute('tabindex'); if (name) native.name = name; }
      delete el.atlasColorPicker;
    };
  });
}

