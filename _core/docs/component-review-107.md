# Atlas Design: component review notes (107)

Entry for stat (107 of 116, index 103 in the contract order), reviewed 27 Dec 2026 at main `44469fe51`
(Atlas 2.45) and fixed in the same pass in Atlas Design 2.46. The automation state carries cursor 107; next:
table (108 of 116).

## 107. stat (reviewed 27 Dec 2026)

Source read at main `44469fe51`: spec in `_core/atlas.data.js`, contract `_core/contracts/stat.json`, CSS
section 64 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`stat`: root bg, root border,
label text), the class registry, the four native contracts and the generated docs entry.

Present and correct: a dl with one term (label), one value and an optional delta always written in words; the
value uses the heading-h2 role with tabular numerals and breaks long numbers; the delta icon carries the tone
and the text carries the meaning; trend turns the icon (down flips, flat rotates); plain variant drops the card;
WCAG list already covered 1.4.1, 1.4.3 and 1.4.11.

### F1 (medium, component token layer): five role reads on the value, the unit, the delta and its three tones

`color.text.primary` was read for the value; `color.text.secondary` for the unit, the delta and the delta icon;
`color.status.success.icon`, `.danger.icon` and `.warning.icon` for the three tones.

Status: fixed in 2.46. Four tokens added under `stat`: `value-text`, `icon-success`, `icon-danger`,
`icon-warning`; the unit, delta and delta icon read `label-text` (one token per value); no `--atlas-color-*` role
is left in the section and the spec token list is recomputed from the section.

### F2 (low, typography and docs: unit size, states): heading size and no leading on the unit, single static state

The unit set the heading-h6 size with no leading beside a 28px value, and `states` was the single entry none.

Status: fixed in 2.46. The unit takes the body-base size and leading; four prose states: none, variant, tone,
trend.

## Systemic notes from this pass

- The status icon roles are now on component tokens in stat as they were in progress-circle (1.108).

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the stat route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
