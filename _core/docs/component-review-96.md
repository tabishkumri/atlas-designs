# Atlas Design: component review notes (96)

Entry for divider (96 of 116, index 92 in the contract order), reviewed 27 Dec 2026 at main `2c91aa31`
(Atlas 2.34) and fixed in the same pass in Atlas Design 2.35. The automation state carries cursor 96; next:
empty-state (97 of 116).

## 96. divider (reviewed 27 Dec 2026)

Source read at main `2c91aa31`: spec in `_core/atlas.data.js`, contract `_core/contracts/divider.json`, CSS
section 66 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`divider`: root text, color,
color-subtle), the class registry, the four native contracts and the generated docs entry.

Present and correct: hr when decorative, role separator when labelled or vertical; subtle, default and strong
strengths; inset; labelled form centres the text between two rules; vertical form stretches to the line height of
its row and takes inline margins; label uses the body-small role.

### F1 (medium, component token layer): the strong rule read a role

`color.border.strong` was read straight for data-strength strong, while the default and subtle rules used
component tokens.

Status: fixed in 2.35. One token added under `divider.root`: `color-strong`; no `--atlas-color-*` role is left in
the section and the spec token list is recomputed from the section.

### F2 (low, docs: states): single static state

`states` was one entry, none, and left out strength, inset, labelled and vertical.

Status: fixed in 2.35. Five prose states: none, strength, inset, labelled, vertical.

### F3 (low, docs: criteria): two criteria missing

`a11y.wcag` listed only 1.3.1 and omitted 1.4.3 (text contrast for the label) and 1.4.11 (non-text contrast for
the rule).

Status: fixed in 2.35. Both added.

## Systemic notes from this pass

- The build writes each component token into the sheet, so the CSS line count moves by the tokens a review adds;
  the audit now counts the sheet as built (13,531 lines at 2.35).

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the divider route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
