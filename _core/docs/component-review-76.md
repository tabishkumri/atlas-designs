# Atlas Design: component review notes (76)

Entry for skip-link (76 of 116, index 72 in the contract order), reviewed 26 Dec 2026 at main `deaa5cfa`
(Atlas 1.114.0) and fixed in the same pass in Atlas Design 1.115.0. The automation state carries cursor 76; next:
spinner (77 of 116).

## 76. skip-link (reviewed 26 Dec 2026)

Source read at main `deaa5cfa`: spec in `_core/atlas.data.js`, contract `_core/contracts/skip-link.json`, CSS
section 52 in `_core/atlas.css`, no JS enhancer (pure CSS, native anchor), `_core/component-tokens.json`
(`skip-link`: root bg, root text, root border), the class registry, the four native contracts and the generated
docs entry.

Present and correct: position fixed, first in `<body>`, moved off screen with translate and returned on
`:focus-visible`; 44px minimum height; floats above a sticky header (2.4.11); the skip target carries a
scroll margin so it never lands under the header; underlined so the link is not colour alone.

### F1 (low, token layer): the lift read the bare elevation token

`box-shadow` read `var(--atlas-elevation-3)` directly. Every other floating surface carries its own shadow
component token.

Status: fixed in 1.115.0. `root.shadow` added (`{elevation.3}`, type shadow) and the box-shadow reads
`var(--atlas-component-skip-link-root-shadow)`; the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-only state, one criterion missing

`states` was the single entry `{name:"focus", how:":focus"}` and did not say how the link sits when it is not
focused. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 1.115.0. Two prose states: rest (off screen, still focusable) and focus (brought to the top start
corner above a sticky header); the list gains 1.4.3.

## Systemic notes from this pass

- The shared `[tabindex="-1"]:target` scroll-margin rule lives inside the skip-link section; it serves any skip
  target, which is the right place for it.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the skip-link route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
