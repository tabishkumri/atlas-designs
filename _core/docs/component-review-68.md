# Atlas Design: component review notes (68)

Entry for progress (68 of 116), reviewed 26 Dec 2026 at main `8f5d08bf` (Atlas 1.106.0) and fixed in the same
pass in Atlas Design 1.107.0. The automation state carries cursor 68; next: progress-circle (69 of 116).

## 68. progress (reviewed 26 Dec 2026)

Source read at main `8f5d08bf`: spec in `_core/atlas.data.js`, contract `_core/contracts/progress.json`, CSS
section 41 in `_core/atlas.css`, the announce helper, `_core/component-tokens.json` (`progress`: root fill,
root track, header text), the class registry, the four native contracts and the generated docs entry.

Present and correct: the native `<progress>` element for the determinate case and a role="progressbar" div
form where a native element is not possible; indeterminate omits aria-valuenow; the percentage is text beside
the bar; updates are not announced per tick; the native indeterminate bar is static stripes, so reduced motion
loses nothing, and the div form's slide animation respects reduced motion; the label and header already use the
body-small role; three sizes; the division of jobs with meter is stated both ways.

### F1 (low, component token layer): the outline and the tones read roles; the label duplicated the header ink

`_core/component-tokens.json` held the fill, track and header text. The bar outline (`color.border.input`) and
the success and danger tone fills (`color.status.success.icon`, `color.status.danger.icon`) were read straight
from roles. The label ink read `color.text.secondary`, which the header text token already holds.

Status: fixed in 1.107.0. Three tokens added under `progress`: `root.fill-success`, `root.fill-danger`,
`bar.border`; the label reads `header-text`; no `--atlas-color-*` role is left in the section and the spec token
list is recomputed from the section.

### F2 (low, docs: states and criteria): one state with a raw selector, two criteria missing

`states` held a single entry, `indeterminate` with the raw selector `:indeterminate | no aria-valuenow`, and left
out the determinate form and the two tones the section paints. `a11y.wcag` omitted 1.3.1 (info and
relationships) and 1.4.3 (text contrast).

Status: fixed in 1.107.0. Three states in prose: determinate, indeterminate, success and danger tones; the list
gains 1.3.1 and 1.4.3.

## Systemic notes from this pass

- progress is not interactive, so no target-size or keyboard findings; the announce helper is documented in the
  notes and is not a keyboard concern.
- progress and progress-circle share the fill/track shape; progress-circle is next and should get the same
  treatment.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the progress route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
