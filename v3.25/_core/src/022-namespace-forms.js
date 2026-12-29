// ==========================================================================
// Namespace: Atlas.forms (registers its components)
// ==========================================================================
// Forms group entry. Each init(root) is idempotent and returns a teardown. Custom Elements are defined only when define() runs.

const inits$1 = {
  datetime: init$dt,
  'toggle-button': init$18,
  field: init$17,
  'password-field': init$16,
  textarea: init$15,
  'search-field': init$14,
  'number-field': init$13,
  checkbox: init$12,
  slider: init$11,
  listbox: init$10,
  'file-upload': init$$,
  'pin-input': init$_,
  'error-summary': init$Z,
};

/** Register every Custom Element in the Forms group: atlas-combobox, atlas-date-picker and atlas-passkey-button (safe to call twice). */
function define$2() {
  define$4();
  define$3();
  define$6();
}

/** Run every Forms enhancer under root; returns one teardown. */
function init$Y(root = document) {
  define$2();
  const teardowns = Object.values(inits$1).map((fn) => fn(root));
  return () => teardowns.forEach((t) => t && t());
}

var _index$3 = /*#__PURE__*/Object.freeze({
__proto__: null,
AtlasCombobox: AtlasCombobox,
AtlasDatePicker: AtlasDatePicker,
define: define$2,
init: init$Y,
inits: inits$1
});

