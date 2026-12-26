# Atlas Design: component review notes (54)

Entry for context-menu (54 of 116), reviewed 26 Dec 2026 at main `a3be49fb` (Atlas 1.92.0) and fixed in the
same pass in Atlas Design 1.93.0. The automation state carries cursor 54; next: dialog (55 of 116).

## 54. context-menu (reviewed 26 Dec 2026)

Source read at main `a3be49fb`: spec in `_core/atlas.data.js`, contract `_core/contracts/context-menu.json`, CSS
section 93 in `_core/atlas.css`, JS enhancer `_core/src/*context-menu*.js` (right-click, Shift+F10 and Menu key,
long press with a cancel distance, item focus, submenus, close on scroll and resize, the 350ms touch guard),
`_core/component-tokens.json` (`context-menu`, 3 tokens), the class registry, the four native contracts and
the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; the menu itself is the menu surface and its tokens, opened as a
popover in the top layer; the region suppresses the touch callout and selection only on itself (text fields
keep selection); the hidden gestures are documented as an addition to a visible control; the notes cover the
keyboard-focusable region, the long-press timing, close on scroll and resize and `data-atlas-inputs`.

### F1 (low, component token layer): the region outline and its open colour bypassed the layer

`_core/component-tokens.json` held the region fill, the region ink and the hint ink. The dashed region outline
(`color.border.strong`) and its open colour (`color.action.primary.bg`) were read straight from semantic roles.

Status: fixed in 1.93.0. Two tokens added under `context-menu`: `context-region.border` and
`context-region.border-open`; the CSS reads them and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): raw selectors and two contrast criteria missing

`states` printed raw selectors and did not say what the open state paints on the region; `a11y.wcag` omitted
1.4.3 (text contrast) and 1.4.11 (the region outline and focus ring).

Status: fixed in 1.93.0. Four states in prose: open (solid primary outline on the region, menu in the top
layer), checked, disabled, focus; the list gains 1.4.3 and 1.4.11.

## Systemic notes from this pass

- context-menu is the lightest pass so far because it reuses the menu surface: its own CSS is the region and
  the hint, and the item states come from the menu component, which keeps them in one place.
- Component token layer: context-menu F1 completes the set; every component reviewed in this stretch now draws
  its own surfaces and states through component tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the context-menu route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
