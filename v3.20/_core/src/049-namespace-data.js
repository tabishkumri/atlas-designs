// ==========================================================================
// Namespace: Atlas.data (registers its components)
// ==========================================================================
// Atlas data display and layout group. Each init(root) is idempotent and returns a teardown function.
// Importing this file has no side effects; nothing is registered until you call an init function or define().

/** Enhance every data display and layout component under root. Idempotent; returns one teardown. */
function init$w(root = document) {
  const teardowns = [init$E, init$D, init$C, init$B, init$A].map((fn) => fn(root));
  return () => teardowns.forEach((fn) => fn());
}
/** @deprecated use init(). Kept so existing callers keep working. */
const initAll = init$w;

var _index$1 = /*#__PURE__*/Object.freeze({
__proto__: null,
AtlasDataGrid: AtlasDataGrid,
defineDataGrid: define$1,
init: init$w,
initAll: initAll,
initCarousel: init$C,
initCodeBlock: init$B,
initDataGrid: init$A,
initTable: init$E,
initTag: init$D
});

