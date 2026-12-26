# Atlas Design: component review notes (114)

Entry for utility-bar (114 of 116, index 110 in the contract order), reviewed 27 Dec 2026 at main `4c079c5e7`
(Atlas 2.52) and fixed in the same pass in Atlas Design 2.53. The automation state carries cursor 114; next:
cta-band (115 of 116).

## 114. utility-bar (reviewed 27 Dec 2026)

Source read at main `4c079c5e7`: spec in `_core/atlas.data.js`, contract `_core/contracts/utility-bar.json`, CSS
section 117 in `_core/atlas.css` (1,761 characters), no JS enhancer, `_core/component-tokens.json`
(`utility-bar`: root bg, root text, note text), the class registry, the four native contracts and the generated
docs entry.

Present and correct: a slim inverse strip above the navbar with a short note and a phone or email; the inner row
wraps and spans the xl container with density padding; links keep their underline so hover is not the only cue;
the links take 32px and grow to the 44px tap target on coarse pointers; text takes the body-small role with its
leading; WCAG covered 1.3.1, 1.4.3, 1.4.11, 2.4.7 and 2.5.8.

### F1 (low, component token layer): three role reads on the focus ring, the link ink and the link hover

`color.border.focus-on-inverse` for the focus ring, `color.text.inverse` for the links and
`color.text.inverse-secondary` for their hover were read straight from roles.

Status: fixed in 2.53. One token added under `utility-bar`: `focus-ring`; the link reads `root-text` and its hover
reads `note-text` (one token per value); no `--atlas-color-*` role is left in the section and the spec token list
is recomputed from the section (11).

### F2 (low, docs: states and criteria): selector-style states, one criterion missing

`states` described link hover and focus with selector fragments. `a11y.wcag` omitted 2.1.1 (the links are
keyboard operable).

Status: fixed in 2.53. Two prose states: link hover, focus; 2.1.1 added.

## Systemic notes from this pass

- The inverse focus ring role appears only here; the component token keeps the inverse edge local.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the utility-bar route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
