# Atlas Design: component review notes (97)

Entry for empty-state (97 of 116, index 93 in the contract order), reviewed 27 Dec 2026 at main `ff14aa88`
(Atlas 2.35) and fixed in the same pass in Atlas Design 2.36. The automation state carries cursor 97; next:
figure (98 of 116).

## 97. empty-state (reviewed 27 Dec 2026)

Source read at main `ff14aa88`: spec in `_core/atlas.data.js`, contract `_core/contracts/empty-state.json`, CSS
section 65 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`empty-state`: root text, icon
text, title text), the class registry, the four native contracts and the generated docs entry.

Present and correct: heading, short reason and one primary action centred in a column; decorative icon and
illustration; bordered variant with a dashed outline; three padding sizes; the description is capped at the prose
measure and balances; the action row wraps and the link action keeps a 32px minimum height.

### F1 (medium, component token layer): the bordered variant read two roles

`color.border.strong` and `color.bg.surface` were read straight for the bordered variant.

Status: fixed in 2.36. Two tokens added under `empty-state`: `border`, `bg`; no `--atlas-color-*` role is left in
the section and the spec token list is recomputed from the section.

### F2 (medium, typography): the title used the quote role

The title set `quote` size, leading and tracking (18px lead copy) rather than a heading role.

Status: fixed in 2.36. It takes the `heading-h5` size, leading and tracking.

### F3 (low, docs: states and criteria): single static state, one criterion missing

`states` was one entry, none, and left out the bordered variant and the three sizes. `a11y.wcag` omitted 1.4.3
(text contrast).

Status: fixed in 2.36. Three prose states: none, variant, size; the list gains 1.4.3.

## Systemic notes from this pass

- quote-size showed up a second time as a stand-in for a body-sized element (progress-circle was the first); the
  quotes themselves should keep it.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the empty-state route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
