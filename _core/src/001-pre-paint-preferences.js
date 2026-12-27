// ==========================================================================
// Pre-paint preferences (runs immediately; ES5 on purpose)
// ==========================================================================
(function () {
  var d = document.documentElement, p = {};
  var attr = { theme: 'data-theme', brand: 'data-brand', density: 'data-density', font: 'data-font' };
  var opt = { theme: ['light', 'dark', 'auto'], density: ['compact', 'comfortable', 'spacious'], font: ['abeezee', 'inter'] };
  var def = { theme: 'light', brand: 'default', density: 'comfortable', font: 'inter' };
  // Theme and brand are stored preferences. Density and font belong to the page: a stored value from
  // an older version never overrides the page's own attributes.
  var stored = { theme: 1, brand: 1 };
  function ok(k, v) {
    if (k === 'brand') return typeof v === 'string' && /^[a-z0-9-]+$/i.test(v);
    return opt[k].indexOf(v) > -1;
  }
  try { p = JSON.parse(localStorage.getItem('atlas:prefs')) || {}; } catch (e) { p = {}; }
  if (typeof p !== 'object') p = {};
  if (p.theme === 'high-contrast') p.theme = 'auto'; // removed theme name
  try {
    for (var k in def) {
      var v = stored[k] ? p[k] : undefined;
      if (!ok(k, v)) { v = d.getAttribute(attr[k]); if (!ok(k, v)) v = def[k]; }
      d.setAttribute(attr[k], v);
    }
  } catch (e) {}
})();

var Atlas = (function (exports) {
'use strict';
