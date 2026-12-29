// ==========================================================================
// Component: kbd (Atlas.extended)
// ==========================================================================
// kbd: platform-aware key display. Static <kbd class="atlas-kbd">Esc</kbd> needs no JS.
// With JS: <kbd class="atlas-kbd" data-atlas-key="mod"> or <span class="atlas-kbd-group" data-atlas-combo="mod+shift+p"> is
// rendered with the symbols of the reader's platform (data-atlas-platform="mac|windows|auto" on the element or any ancestor).
// A glyph (command, option, arrows) always gets a visually hidden full name so screen readers say a word, not a symbol.

const APPLE = /mac|iphone|ipad|ipod/i;
function detectPlatform() {
  if (typeof navigator === 'undefined') return 'other';
  const p = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return APPLE.test(p) ? 'mac' : 'other';
}

// name: [mac glyph or text, other text, mac spoken name, other spoken name]
const KEYS = {
  mod: ['⌘', 'Ctrl', 'Command', 'Control'],
  ctrl: ['⌃', 'Ctrl', 'Control', 'Control'],
  alt: ['⌥', 'Alt', 'Option', 'Alt'],
  option: ['⌥', 'Alt', 'Option', 'Alt'],
  shift: ['⇧', 'Shift', 'Shift', 'Shift'],
  meta: ['⌘', 'Win', 'Command', 'Windows'],
  enter: ['↵', '↵', 'Enter', 'Enter'],
  backspace: ['⌫', 'Backspace', 'Delete', 'Backspace'],
  delete: ['⌦', 'Del', 'Forward delete', 'Delete'],
  esc: ['Esc', 'Esc', 'Escape', 'Escape'],
  tab: ['⇥', 'Tab', 'Tab', 'Tab'],
  space: ['␣', 'Space', 'Space', 'Space'],
  up: ['↑', '↑', 'Up arrow', 'Up arrow'],
  down: ['↓', '↓', 'Down arrow', 'Down arrow'],
  left: ['←', '←', 'Left arrow', 'Left arrow'],
  right: ['→', '→', 'Right arrow', 'Right arrow'],
  pageup: ['⇞', 'PgUp', 'Page up', 'Page up'],
  pagedown: ['⇟', 'PgDn', 'Page down', 'Page down'],
  home: ['↖', 'Home', 'Home', 'Home'],
  end: ['↘', 'End', 'End', 'End'],
};
const GLYPH = /^[^A-Za-z0-9]/;

function platformOf(el) {
  const v = el.closest('[data-atlas-platform]')?.getAttribute('data-atlas-platform');
  return v === 'mac' ? 'mac' : v === 'windows' || v === 'other' ? 'other' : detectPlatform();
}

/** Visible and spoken text for one key name on a platform. */
function keyText(name, platform = detectPlatform()) {
  const def = KEYS[String(name).toLowerCase()];
  if (def) return platform === 'mac' ? { visible: def[0], spoken: def[2] } : { visible: def[1], spoken: def[3] };
  const text = name.length === 1 ? name.toUpperCase() : name;
  return { visible: text, spoken: text };
}

function fill(el, name, platform) {
  const { visible, spoken } = keyText(name, platform);
  el.textContent = '';
  if (visible !== spoken && GLYPH.test(visible)) {
    const sym = document.createElement('span');
    sym.className = 'atlas-kbd__sym'; sym.setAttribute('aria-hidden', 'true'); sym.textContent = visible;
    const sr = document.createElement('span');
    sr.className = 'atlas-visually-hidden'; sr.textContent = spoken;
    el.append(sym, sr);
  } else el.textContent = visible;
  el.setAttribute('data-atlas-resolved', platform);
}

/** Build a group element for "mod+shift+p" (used by the enhancer; also handy in scripts). */
function buildCombo(combo, { platform = detectPlatform(), size, variant } = {}) {
  const group = document.createElement('span');
  group.className = 'atlas-kbd-group';
  group.setAttribute('data-atlas-combo', combo);
  renderCombo(group, combo, platform, size, variant);
  return group;
}

function renderCombo(group, combo, platform, size, variant) {
  group.textContent = '';
  const keys = combo.split('+').map((k) => k.trim()).filter(Boolean);
  keys.forEach((k, i) => {
    if (i) {
      const sep = document.createElement('span');
      sep.className = 'atlas-kbd-group__sep'; sep.textContent = '+';
      group.append(sep);
    }
    const kbd = document.createElement('kbd');
    kbd.className = 'atlas-kbd';
    if (size) kbd.setAttribute('data-size', size);
    if (variant) kbd.setAttribute('data-variant', variant);
    fill(kbd, k, platform);
    group.append(kbd);
  });
  if (!group.hasAttribute('data-sep') && platform === 'mac') group.setAttribute('data-sep', 'none');
  group.setAttribute('data-atlas-resolved', platform);
}

const init$m = enhancer('.atlas-kbd[data-atlas-key], .atlas-kbd-group[data-atlas-combo]', (el) => {
  const original = el.innerHTML;
  const hadSep = el.hasAttribute('data-sep');
  const platform = platformOf(el);
  if (el.hasAttribute('data-atlas-combo')) {
    renderCombo(el, el.getAttribute('data-atlas-combo'), platform, el.getAttribute('data-size'), el.getAttribute('data-variant'));
  } else fill(el, el.getAttribute('data-atlas-key'), platform);
  return () => {
    el.innerHTML = original;
    el.removeAttribute('data-atlas-resolved');
    if (!hadSep) el.removeAttribute('data-sep');
  };
});

var kbd = /*#__PURE__*/Object.freeze({
__proto__: null,
buildCombo: buildCombo,
detectPlatform: detectPlatform,
init: init$m,
keyText: keyText,
platformOf: platformOf
});

