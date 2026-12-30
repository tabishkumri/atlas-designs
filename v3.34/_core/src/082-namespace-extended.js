// ==========================================================================
// Namespace: Atlas.extended (registers its components)
// ==========================================================================
// Atlas extended group entry. Each component module exports init(root) (idempotent, returns a teardown)
// and, when it is a Custom Element, define(). Importing this file has no side effects.
// Add new components by importing their module and listing it in `inits` (and `defines` for Custom Elements).


const inits = {
  'transfer-list': init$a,
  'inline-edit': init$9,
  'copy-button': init$8,
  sparkline: init$d,
  'filter-bar': init$c,
  'split-pane': init$b,
  kbd: init$m,
  fab: init$l,
  'bottom-navigation': init$k,
  menubar: init$j,
  'hover-card': init$i,
  'command-palette': init$h,
  calendar: init$v,
  'date-range': init$u,
  'time-picker': init$t,
  'tag-input': init$s,
  rating: init$r,
  'split-button': init$q,
  'avatar-group': init$p,
  'load-more': initLoadMore,
  'icon-tooltip': initIconTooltips,
  meter: init$o,
  'progress-circle': init$n,
  toc: init$g,
  tour: init$2,
  lightbox: init$3,
  'bottom-sheet': init$7,
  'context-menu': init$e,
  'navigation-rail': init$f,
  'range-slider': init$6,
  'color-picker': init$5,
  'masked-input': init$4,
  'notification-row': initNotificationList,
  'filter-pills': initFilterPills,
  motion: initMotion,
};
const defines = [];

/** Register the extended group's Custom Elements (safe to call twice). */
function define() {
  defines.forEach((fn) => fn());
}

/** Run every extended enhancer under root; returns one teardown. */
function init$1(root = document) {
  define();
  const teardowns = Object.values(inits).map((fn) => fn(root));
  return () => teardowns.forEach((t) => t && t());
}

var _index = /*#__PURE__*/Object.freeze({
__proto__: null,
commandPalette: commandPalette,
define: define,
defines: defines,
init: init$1,
inits: inits,
kbd: kbd
});

