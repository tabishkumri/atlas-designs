// ==========================================================================
// Namespace: Atlas.overlays (registers its components)
// ==========================================================================
// Overlay, feedback and navigation enhancers. Import what you use, or call init() for all of them.

const all = [init$X, init$W, init$U, init$V, init$S, init$R, init$T, init$Q, init$P, init$O,
  init$N, initStepper, init$M, init$L, init$K, init$J, initNavbarMegamenu, init$I, init$H, init$G];

/** Enhance everything under root. Returns one teardown function. Safe to call repeatedly. */
function init$F(root = document) {
  const stops = all.map((fn) => fn(root));
  return () => stops.forEach((s) => s());
}

var _index$2 = /*#__PURE__*/Object.freeze({
__proto__: null,
closeDialog: closeDialog$1,
init: init$F,
initAccordion: init$M,
initAlert: init$P,
initAlertDialog: init$W,
initBanner: init$O,
initDialog: init$X,
initDisclosure: init$L,
initDrawer: init$U,
initMenu: init$R,
initNavbar: init$J,
initPagination: init$K,
initPopover: init$V,
initSidenav: init$I,
initTabs: init$N,
initStepper: initStepper,
initToast: init$Q,
initToggletip: init$S,
initToolbar: init$H,
initTooltip: init$T,
initTreeView: init$G,
openDialog: openDialog$1,
requestClose: requestClose,
toast: toast$1
});

