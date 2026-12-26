# Atlas Design: component review notes (67)

Entry for popover (67 of 116), reviewed 26 Dec 2026 at main `c179df2f` (Atlas 1.105.0) and fixed in the same
pass in Atlas Design 1.106.0. The automation state carries cursor 67; next: progress (68 of 116).

## 67. popover (reviewed 26 Dec 2026)

Source read at main `c179df2f`: spec in `_core/atlas.data.js`, contract `_core/contracts/popover.json`, CSS
section 34 in `_core/atlas.css`, the JS positioner (writes `--_x`, `--_y`, `--_max-block`, sets data-placed),
`_core/component-tokens.json` (`popover`: root bg, root text, root border), the class registry, the four native
contracts and the generated docs entry.

Present and correct: native popover="auto" gives Escape, light dismiss and the top layer; the panel stays
invisible until the positioner places it; CSS anchor positioning is an opt-in enhancement with flip fallbacks;
the panel scrolls inside itself with contained overscroll; reduced motion keeps only opacity; the fallback hides
an unplaced panel without popover support; interactive content is what the spec recommends in it.

### F1 (low, typography): heading-h6 on the panel text

The root set `heading-h6` size and leading for the panel's text. Same family as menu F1, hover-card F1, drawer
F1, dialog F1, alert F1 and banner F1. The title keeps its heading role, which fits a popover title.

Status: fixed in 1.106.0. The root takes `body-base`; the title keeps `heading-h6`.

### F2 (low, component token layer): the elevation and the body ink read roles

`_core/component-tokens.json` held the fill, text and border. The elevation (`elevation.3`) and the body ink
(`color.text.secondary`) were read straight from roles; the title ink read `color.text.primary`, which the root
text token already holds.

Status: fixed in 1.106.0. Two tokens added under `popover`: `root.shadow`, `body.text`; the title reads
`root-text`; no `--atlas-color-*` role and no raw elevation token is left in the section and the spec token list
is recomputed from the section.

### F3 (low, docs: states and criteria): the states were bare names, three criteria missing

`states` was the list `["open", "placed"]`, not the spec's prose shape, and left out the anchor enhancement and
the motion. `a11y.wcag` omitted 1.4.3, 1.4.11 and 2.4.7.

Status: fixed in 1.106.0. Four states in prose (open, placed, anchor, motion); the list gains 1.4.3, 1.4.11 and
2.4.7.

## Systemic notes from this pass

- The bare-name states shape is the same slip as lightbox's a11y array: the build accepts it because the
  states validator only checks that names exist. A guard is still owed (see component-review-59).
- popover, menu and hover-card share the popover position helper; after this pass all read their elevation from
  component tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the popover route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
