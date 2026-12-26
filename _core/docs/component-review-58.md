# Atlas Design: component review notes (58)

Entry for hover-card (58 of 116), reviewed 26 Dec 2026 at main `7b4efaa2` (Atlas 1.96.0) and fixed in the same
pass in Atlas Design 1.97.0. The automation state carries cursor 58; next: lightbox (59 of 116).

## 58. hover-card (reviewed 26 Dec 2026)

Source read at main `7b4efaa2`: spec in `_core/atlas.data.js`, contract `_core/contracts/hover-card.json`, CSS
section 83 in `_core/atlas.css`, JS enhancer `_core/src/*hover-card*.js` (hover and focus-visible open with
delays, the position helper, Escape dismiss that keeps focus, no trap), `_core/component-tokens.json`
(`hover-card`, 3 tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry
and examples exist; it is a manual popover in the top layer and never traps focus; 1.4.13 dismissible,
hoverable and persistent behaviour is documented; it never opens on touch and the trigger is a real link to the
same content; reduced motion keeps only opacity; the fallback hides an unplaced popover until the helper
computes its position.

### F1 (low, typography): heading-h6 on the card text

The root set `heading-h6` size and leading for the card's body text. Same family as dialog F1, drawer F1,
alert-dialog F1, bottom-sheet F2, alert F1 and banner F1. The title keeps its heading role, which fits a
preview title.

Status: fixed in 1.97.0. The root takes `body-base`; the title keeps `heading-h6`.

### F2 (low, component token layer): the elevation and inks bypassed the layer

`_core/component-tokens.json` held the fill, text and border. The elevation (`elevation.4`), the subtitle,
body and meta ink (`color.text.secondary`) and the footer divider (`color.border.subtle`) were read straight
from semantic roles; the title read `color.text.primary`, which the root text token already holds.

Status: fixed in 1.97.0. Three tokens added under `hover-card`: `root.shadow`, `muted-text`, `divider`; the
title reads `root-text`; the CSS reads them and the spec token list is recomputed from the section.

### F3 (low, docs: states, criteria and keyboard): raw selectors, two criteria and Escape missing

`states` printed raw selectors; `a11y.wcag` omitted 1.4.3 (text contrast) and 2.4.7 (focus visible); the
keyboard table was missing (the spec had no `keyboard` list, only the a11y notes).

Status: fixed in 1.97.0. Three states in prose (open, trigger-expanded, placed); the list gains 1.4.3 and
2.4.7; a keyboard table names Escape and the non-trapping Tab order.

## Systemic notes from this pass

- Typography: hover-card F1 joins dialog, drawer, alert-dialog, bottom-sheet, alert, banner, text-field,
  textarea, toggle-button and tag-input.
- Component token layer: hover-card F2 is small but the same shape: a component that had three tokens still
  read elevation and muted ink from roles.
- hover-card shares the popover position helper with tooltip and popover.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the hover-card route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
