# Atlas Design: component review notes (77)

Entry for spinner (77 of 116, index 73 in the contract order), reviewed 26 Dec 2026 at main `f93979a4`
(Atlas 1.115.0) and fixed in the same pass in Atlas Design 1.116.0. The automation state carries cursor 77; next:
stepper (78 of 116).

## 77. spinner (reviewed 26 Dec 2026)

Source read at main `f93979a4`: spec in `_core/atlas.data.js`, contract `_core/contracts/spinner.json`, CSS
section 42 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`spinner`: root border, root
color, root duration), the class registry, the four native contracts and the generated docs entry.

Present and correct: the ring is a CSS-only 2px circle with one primary arc; role="status" with visually hidden
text; three sizes; the animation runs at the ambient duration with linear easing and stops completely under
`prefers-reduced-motion: reduce`; colours and duration sit on three component tokens and no `--atlas-color-*`
role is read in the section.

### F1 (medium, docs accuracy): the description promised a pulse the CSS does not paint

The description read "Becomes a static pulse under reduced motion", but the reduced-motion rule is
`animation: none`: the ring simply stops.

Status: fixed in 1.116.0. Description now reads "Stops to a still ring under reduced motion."

### F2 (low, docs: states and criteria): selector-only state, status role criterion missing

`states` held one entry `none` with a selector-style how and did not describe the spinning ring or the
reduced-motion stop; `a11y.wcag` omitted 4.1.2 for role="status".

Status: fixed in 1.116.0. Three prose states (none, spinning, reduced motion); the list gains 4.1.2.

## Systemic notes from this pass

- Documentation inaccuracy rather than a code defect is the finding: the description is what users and agents
  read first, so it has to match the CSS exactly.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the spinner route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
