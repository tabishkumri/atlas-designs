# Atlas Design: component review notes (104)

Entry for quote (104 of 116, index 100 in the contract order), reviewed 27 Dec 2026 at main `fb06c6094`
(Atlas 2.42) and fixed in the same pass in Atlas Design 2.43. The automation state carries cursor 104; next:
sparkline (105 of 116).

## 104. quote (reviewed 27 Dec 2026)

Source read at main `fb06c6094`: spec in `_core/atlas.data.js`, contract `_core/contracts/quote.json`, CSS
section 74 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`quote`: text text and border,
caption text), the class registry, the four native contracts and the generated docs entry.

Present and correct: figure, blockquote and figcaption with cite; a heavy start bar with inset text; the quote
role sets family, size, leading and tracking; the caption is indented past the bar; a pull variant centres the
quote and drops the bar; a card variant adds padding, a fill, an outline and a radius; inline quotes use the
native q element.

### F1 (medium, component token layer): three role reads on the cite and the card variant

`color.text.secondary` was read straight for the cite (the same value as the caption ink token), and
`color.bg.surface` and `color.border.default` for the card fill and outline.

Status: fixed in 2.43. Two tokens added under `quote`: `card-bg`, `card-border`; the cite reads `caption-text`
(one token per value); no `--atlas-color-*` role is left in the section and the spec token list is recomputed
from the section.

### F2 (medium, typography): the pull variant set a 12px size on the 36px stat leading

The pull variant took `body-small` size (12px) with `stat-leading` (36px) and the code tracking, so a centred
quote was smaller than the blockquote text and sat in a line box three times its size.

Status: fixed in 2.43. The pull variant takes the `heading-h2` size, leading and tracking (28/36), the role
whose size the stat leading was written for.

### F3 (low, docs: states and criteria): single static state, one criterion missing

`states` was the single entry none and left out pull and card. `a11y.wcag` listed only 1.3.1 and omitted 1.4.3
(text contrast).

Status: fixed in 2.43. Three prose states: none, pull, card; 1.4.3 added.

## Systemic notes from this pass

- Three components now read a display leading on a small size (range-slider thumb, data-grid resize button, quote
  pull); the leading values in the type scale only make sense with their own size.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the quote route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
