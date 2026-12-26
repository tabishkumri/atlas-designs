# Atlas Design: component review notes (78)

Entry for stepper (78 of 116, index 74 in the contract order), reviewed 26 Dec 2026 at main `28265dba`
(Atlas 1.116.0) and fixed in the same pass in Atlas Design 1.117.0. The automation state carries cursor 78; next:
tabs (79 of 116).

## 78. stepper (reviewed 26 Dec 2026)

Source read at main `28265dba`: spec in `_core/atlas.data.js`, contract `_core/contracts/stepper.json`, CSS
section 53 in `_core/atlas.css`, the wizard enhancer (switches panels, aria-current="step", hidden on the
inactive panels), `_core/component-tokens.json` (`stepper`: link bg, link text, link text-link), the class
registry, the four native contracts and the generated docs entry.

Present and correct: an ordered list with aria-current="step"; state shows in the marker shape (number, check,
filled disc) and in text, not colour alone; the wizard variant uses buttons with aria-controls and never
role="tablist"; connectors follow the inline direction; vertical orientation moves the connector to the side;
a narrow viewport stacks the horizontal stepper and hides the connectors; focus rings on step buttons and panels;
target sizes reach 24px through the marker.

### F1 (medium, typography): the marker leading sat on the display-large role

The marker set a body-small size with the display-large leading.

Status: fixed in 1.117.0. The marker takes `body-small-leading`.

### F2 (medium, component token layer): role colours across connectors, markers and steps

`_core/component-tokens.json` held the link fill, ink and link-link ink. Read straight from roles: the connector
and marker outline (`color.border.input`), the brand accent for the complete connector, complete marker and the
current marker outline and fill (`color.action.primary.bg`), the current marker digit
(`color.action.primary.text`), the focus ring (`color.border.focus`), disabled step ink (`color.text.disabled`)
and the current label ink (`color.text.primary`). Muted ink (`color.text.secondary`) and the surface fill
(`color.bg.canvas`) already sit on the link ink and link fill tokens.

Status: fixed in 1.117.0. Six tokens added under `stepper`: `border`, `accent`, `accent-text`, `focus-ring`,
`text-disabled`, `text-current`; muted ink and the surface read `link-text` and `link-bg` (one token per value);
no `--atlas-color-*` role is left in the section and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): selector-only state names, two criteria missing

`states` were the selector strings `[aria-current=step]`, `[data-state=complete]` and the wizard variant; it
left out upcoming, disabled, focus and the vertical and narrow layouts. `a11y.wcag` omitted 1.4.3 and 2.4.7.

Status: fixed in 1.117.0. Seven prose states: current, complete, upcoming, wizard, disabled, focus, vertical and
narrow; the list gains 1.4.3 and 2.4.7.

## Systemic notes from this pass

- The label's line-height is set to the icon-size length on purpose so a one-line label centres on the marker;
  left as is and noted here.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the stepper route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
