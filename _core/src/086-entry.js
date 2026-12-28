// ==========================================================================
// Entry
// ==========================================================================
// Atlas core entry. Plain progressive enhancement: CSS works without this file.

const version = '3.12';
const toast = toast$1;
const openDialog = openDialog$1;
const closeDialog = closeDialog$1;

/** Enhance every Atlas component under root. Idempotent. Returns one teardown function. */
function init(root = document) {
  initYear(root);
  initEmbedFocus();
  const stops = [init$Y(root), init$F(root), initAll(root), init$1(root)];
  return () => stops.forEach((s) => s && s());
}
const theme = theme$1;
const brand = brand$1;
const density = density$1;

if (typeof document !== 'undefined') {
  const start = () => { init$19(); init(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

exports.announce = announce;
exports.brand = brand;
exports.closeDialog = closeDialog;
exports.data = _index$1;
exports.density = density;
exports.emit = emit;
exports.extended = _index;
exports.format = format;
exports.forms = _index$3;
exports.headless = headless;
exports.init = init;
exports.on = on;
exports.openDialog = openDialog;
exports.overlays = _index$2;
exports.prefs = theme$2;
exports.theme = theme;
exports.telemetry = telemetry;
exports.toast = toast;
exports.uid = uid;
exports.version = version;

return exports;

})({});
