# Atlas Design: component review notes (99)

Entry for kbd (99 of 116, index 95 in the contract order), reviewed 27 Dec 2026 at main `93f0961b`
(Atlas 2.37) and fixed in the same pass in Atlas Design 2.38. The automation state carries cursor 99; next:
list (100 of 116).

## 99. kbd (reviewed 27 Dec 2026)

Source read at main `93f0961b`: spec in `_core/atlas.data.js`, contract `_core/contracts/kbd.json`, CSS section
79 in `_core/atlas.css`, the enhancer (platform symbol mode with visually hidden full names, data-atlas-resolved),
`_core/component-tokens.json` (`kbd`: root bg, text, border), the class registry, the four native contracts and the
generated docs entry.

Present and correct: native kbd with a cap look (thinner bottom edge); three sizes; subtle and inverse variants;
pressed changes shape as well as colour; combos are a group in typing order with direction and isolate so they
read left to right in every script; symbols always carry a spoken name; WCAG list already had 1.4.3, 1.4.11 and
1.3.1.

### F1 (medium, component token layer): four role reads on subtle, inverse and pressed, and the separator

Read straight from roles: `color.border.default` (subtle outline), `color.text.inverse` (inverse ink and
outline), `color.bg.selected` (pressed fill) and `color.text.secondary` (group separator ink).

Status: fixed in 2.38. Four tokens added under `kbd`: `subtle-border`, `inverse-text`, `pressed-bg`, `sep-text`;
no `--atlas-color-*` role is left in the section and the spec token list is recomputed from the section.

### F2 (medium, typography): display-large leading on the symbol key and the separator, heading size on lg

The symbol key and the group separator kept the display-large leading, the sm and lg sizes set a size without a
leading, and lg set the heading-h6 size where the body-base role carries the same 14px for inline text.

Status: fixed in 2.38. sm and lg take the body-small and body-base leadings; the symbol key and the separator
take the body-small leading; lg uses the body-base size. The `.atlas-kbd__sym` rule stays (the enhancer creates
it and the anatomy lists it), only its leading changed.

## Systemic notes from this pass

- display-large leading has now been cleared from every inline text role seen so far; it belongs on display
  numerals only.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the kbd route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
