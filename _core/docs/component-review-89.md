# Atlas Design: component review notes (89)

Entry for badge (89 of 116, index 85 in the contract order), reviewed 27 Dec 2026 at main `54f72caf`
(Atlas 2.27) and fixed in the same pass in Atlas Design 2.28. The automation state carries cursor 89; next:
card (90 of 116).

## 89. badge (reviewed 27 Dec 2026)

Source read at main `54f72caf`: spec in `_core/atlas.data.js`, contract `_core/contracts/badge.json`, CSS
section 56 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`badge`: neutral bg, text and
border, info, success, warning and danger bg and text), the class registry, the four native contracts and the
generated docs entry.

Present and correct: the meaning is in the text and tone is reinforced by border and optional icon; subtle, solid,
outline and ghost variants; tones neutral, brand, info, success, warning and danger; three sizes; tabular
numerals; a badge in a table cell or list end stays on one line while a long label wraps elsewhere; links inside
a toned badge inherit its ink; the label size uses the label-medium role.

### F1 (medium, component token layer): thirteen role reads in the solid, outline and ghost rules

`_core/component-tokens.json` held the subtle tone pairs. Read straight from roles: the brand wash
(`color.bg.brand-subtle`), the four solid tone fills and inks (`color.status.X.solid-bg`, `.solid-text`), the
solid neutral and brand pair (`color.action.primary.bg`, `.text`), the outline fill (`color.bg.surface`) and the
ghost brand ink (`color.text.brand`).

Status: fixed in 2.28. Thirteen tokens added under `badge`: `brand-bg`, `info-solid-bg`, `info-solid-text`,
`success-solid-bg`, `success-solid-text`, `warning-solid-bg`, `warning-solid-text`, `danger-solid-bg`,
`danger-solid-text`, `primary-bg`, `primary-text`, `outline-bg`, `brand-ghost-text`; no `--atlas-color-*` role is
left in the section and the spec token list is recomputed from the section.

### F2 (low, docs: states): selector-only state

`states` was the single entry `solid` with `[data-variant=solid]`, and left out tones, sizes, wrapping and the
other variants.

Status: fixed in 2.28. Four prose states: variant, tone, size, wrapping.

## Systemic notes from this pass

- badge had the largest set of role reads after toast, all from the solid and ghost variants added later; the
  subtle variants were already on tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the badge route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
