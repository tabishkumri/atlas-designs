# Atlas Design: component review notes (60)

Entry for link (60 of 116), reviewed 26 Dec 2026 at main `23200a34` (Atlas 1.98.0) and fixed in the same
pass in Atlas Design 1.99.0. The automation state carries cursor 60; next: menu (61 of 116).

## 60. link (reviewed 26 Dec 2026)

Source read at main `23200a34`: spec in `_core/atlas.data.js`, contract `_core/contracts/link.json`, CSS
section 51 in `_core/atlas.css`, the global `a` styling, `_core/component-tokens.json` (`link`, 3 tokens), the
class registry, the four native contracts and the generated docs entry. link has no JS enhancer by design.

Present and correct: the underline is never removed and only thickens on hover (1.4.1); the visited option is
opt-in through data-visited; the inverse variant stays inverse on hover; aria-disabled keeps the disabled ink,
a dotted underline and a not-allowed cursor; the external-link icon carries hidden text; the focus ring is the
2px emphasis ring with the standard offset; the target-size exemption for inline links is documented.

### F1 (medium, component token layer): five inks read roles directly

`_core/component-tokens.json` held only the default and subtle inks and the hover ink. The focus ring
(`color.border.focus`), the subtle hover ink (`color.text.primary`), the inverse ink (`color.text.inverse`,
read for the resting and hover states), the visited ink (`color.text.accent`) and the disabled ink
(`color.text.disabled`) were read straight from semantic roles.

Status: fixed in 1.99.0. Five tokens added under `link`: `root.focus`, `subtle.text-hover`, `inverse-text`,
`visited-text`, `disabled-text`; the CSS reads them and the spec token list is recomputed from the section.

### F2 (low, docs: states): raw selectors and the focus state missing

`states` printed `:hover`, `:visited`, `[aria-disabled=true]` and left out the focus ring the section paints.

Status: fixed in 1.99.0. Four states in prose: hover, visited, disabled, focus.

### F3 (low, accessibility metadata and guidance): criteria and notes thin

`a11y.wcag` omitted 1.4.11 (non-text contrast for the focus ring) and 2.4.11 (focus not obscured); the notes
did not say why a disabled link stays in the tab order; Do's and Don'ts were two and three lines.

Status: fixed in 1.99.0. The list gains 1.4.11 and 2.4.11; the notes add the disabled tab-order line; Do's add
data-visited for long lists.

## Systemic notes from this pass

- link is the lightest component in the series: no typography fix and no JS.
- Component token layer: with link F1 every component reviewed so far draws its inks through its own tokens.
- The spec's own guidance says to apply the class only where the global `a` styling is not enough; both paths
  read the same tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the link route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
