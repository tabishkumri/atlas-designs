# Atlas Design: component review notes (109)

Entry for tag (109 of 116, index 105 in the contract order), reviewed 27 Dec 2026 at main `c2cac6c7a`
(Atlas 2.47) and fixed in the same pass in Atlas Design 2.48. The automation state carries cursor 109; next:
timeline (110 of 116).

## 109. tag (reviewed 27 Dec 2026)

Source read at main `c2cac6c7a`: spec in `_core/atlas.data.js`, contract `_core/contracts/tag.json`, CSS
section 57 in `_core/atlas.css` (7,574 characters), the enhancer for removable tags (label plus a labelled
remove button, coarse pointer hit-area expansion), `_core/component-tokens.json` (`tag`: root bg, text, border,
solid bg and text, brand solid bg and text), the class registry, the four native contracts and the generated
docs entry.

Present and correct: a chip for a keyword or filter with tones and four appearances (soft, solid, outline,
ghost); three sizes; removable form with a labelled remove button whose 32px visual target expands to 44px on
coarse pointers; toggle (aria-pressed) and selectable (aria-selected) states that thicken the edge as well as
fill; links inside inherit the ink; WCAG list already covered 1.4.11, 2.1.1, 2.5.3, 2.5.8 and 4.1.2.

### F1 (medium, component token layer): twenty-eight role reads across tones, appearances and the remove button

Read straight from roles: `color.bg.brand-subtle`; the four status `bg` and `text` pairs; the four status
`solid-bg` and `solid-text` pairs; the status `icon` edges for info, success and warning; `color.border.danger`
for the danger outline; `color.text.brand` and `color.border.brand`; `color.bg.surface` for outline;
`color.border.strong`, `color.border.focus`, `color.text.primary`, `color.bg.selected`, `color.bg.hover` and
`color.bg.active`.

Status: fixed in 2.48. Twenty-eight tokens added under `tag`: `brand-bg`, `info-bg`, `success-bg`, `warning-bg`,
`danger-bg`, `info-text`, `success-text`, `warning-text`, `danger-text`, the four `X-solid-bg` and `X-solid-text`
pairs, `info-icon`, `success-icon`, `warning-icon`, `danger-border`, `brand-text`, `brand-border`, `outline-bg`,
`selected-bg`, `selected-border`, `remove-bg-hover`, `remove-bg-active`; the root border and text read the
existing tokens (one token per value); no `--atlas-color-*` role is left in the section and the spec token list
is recomputed from the section.

### F2 (low, typography and docs: lg size, states, criteria): heading size on lg, selector-only states, one criterion missing

The lg size took the heading-h6 size (14/20), and `states` described pressed, selected and hover with selector
fragments. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 2.48. lg takes the body-base size and leading; states rewritten as prose; 1.4.3 added.

## Systemic notes from this pass

- tag repeats the badge tone pattern (28 tokens here, 13 in badge in 2.28); both keep one token per value by
  reading the root border and text tokens where the values match.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the tag route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
