# Atlas Design: component review notes (23)

Entry for icon-button (23 of 116), reviewed 24 Dec 2026 at Atlas 1.67.5, main `c53ad3e`. Its fixes shipped in Atlas Design 1.67.6 (commit `2505d17`, tag v1.67.6, release 496343402). Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md` through `_core/docs/component-review-22.md`, before its `## Reviewed` list, and set the cursor to 23 of 116, next: inline-edit (24 of 116).

## 23. icon-button (reviewed 24 Dec 2026)

Source read at main `c53ad3e` (Atlas 1.67.5): contract `_core/contracts/icon-button.json`, CSS section 9 in `_core/atlas.css`, spec in `_core/atlas.data.js`, the base click guard for `aria-disabled`/`aria-busy` in `_core/src/007-shared-helpers-for-forms.js`, the copy-button and tooltip enhancers that share the class, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, the `build.mjs` contract builder, and the four native contracts.

Present and correct: six HTML examples plus a seventh after F8 (canonical, variants, sizes, states, hover/active/focus, loading, appearance and tone), CSS section 9, no JS enhancer (matches `jsEnhancer: null` and `js: "none"`; the only script is the base click guard, which ignores Enter and Space on `aria-disabled="true"` and `aria-busy="true"` — verified 0 clicks in chromium), contract, docs, class registry. The spec's 82 tokens match section 9 exactly and the 12 component tokens point at real semantic roles, all used. Sizes sm 32px, md 40px, lg 48px, with a transparent `::before` lift to a 44px hit area on coarse pointers (measured 44x44 in a hasTouch 390px context, visual size unchanged); focus ring 2px solid with 2px offset; axe zero serious or critical on the route; 134 routes clean in chromium smoke; no sideways scroll at 320px; no console errors.

### F1 (high, docs): the Do line shipped truncated

`_core/atlas.data.js` carried `{"do": [..., "Flip directional icons with "]}` — the string lost its object (the original 14 Dec wording named an `atlas-flip-rtl` class that no longer exists anywhere in the stylesheet), so `_core/docs/components.md`, the pack `_core/atlas.md` and `llms-full.txt` printed "Flip directional icons with " with nothing after it. Fix: rewrite the Do to a complete instruction that matches what the system provides: "Mirror directional icons (arrows, chevrons) in right-to-left pages with transform: scaleX(-1) on the svg". Re-test: no truncated string remains in `_core/`; the docs line reads complete. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F2 (medium, accessibility and contract): the name came from text for an icon-only button

The contract had `a11y.name.from: ["text", "aria-label"]`, copied from button, but the icon button holds no text (the svg is `aria-hidden`), so its name can only come from `aria-label` or `aria-labelledby`; `aria-labelledby` was in no prop list. Fix, in the spec and the builder: the spec sets `a11y.nameFrom: ['aria-label', 'aria-labelledby']` and lists `aria-labelledby` in `a11y.aria`; `_core/build.mjs` computes `nameFrom` once and adds `aria-labelledby` as a string prop whenever a component's name can come from it. Re-test: core and four native contracts read `from: ["aria-label", "aria-labelledby"]` and carry the prop. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F3 (medium, contract): no `type` prop although every example sets type="button"

Every icon-button example writes `type="button"` and the loading example relies on it not submitting a form, but the contract had no `type` prop and the docs never said to set it, unlike button's "Always set type." The builder special-cased only the button component. Fix, systemic in `_core/build.mjs`: the `type` prop (`button|submit|reset`, default button, required when the root is a button) is added to every contract whose root element includes `button` — button, copy-button, fab, icon-button, tag, toggle-button — and the icon-button spec gains the note, a Do and an AI hint to set `type="button"` unless the button submits a form. Re-test: all six core contracts and their four native mirrors list `type`; docs read "Always set type=\"button\" unless the button submits a form." Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F4 (medium, visual): disabled icon buttons lost their fill, and ghost/default gained a border

`.atlas-icon-button:disabled, [aria-disabled="true"]` set `background: transparent` for every variant, so a disabled primary or danger button dropped its solid fill and became a faint outline, unlike `.atlas-button:disabled` which keeps `--atlas-color-bg-disabled`; at the same time the `border-color: border-subtle` gave the default and ghost looks a border they never have when enabled. Fix in section 9: the disabled rule sets `background: var(--atlas-color-bg-disabled)` and a following rule keeps `background` and `border-color` transparent for `[data-variant="ghost"]` and for the default (no variant, no appearance). The `[data-appearance]` disabled rules already matched. Re-test in chromium: disabled primary background rgb(235,237,239) with border rgb(235,237,239); disabled default and ghost transparent with transparent border. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F5 (low-medium, states and contract): the focusable disabled state was missing, and loading lacked its requirement

`aria-disabled="true"` is styled, and the base click guard blocks activation, but `states` listed only `:disabled`; and the contract's `loading` state had no `when`/`requires` pair, unlike button's. Fix: the spec lists `disabled-focusable ( [aria-disabled="true"] )` after `disabled`, and the builder's loading special case now covers icon-button as well as button, so the contract carries `requires: { aria-disabled: "true" }` and the note about keeping focus. Re-test: contract and docs list disabled-focusable; loading example's aria-busy + aria-disabled pair show the required shape. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F6 (low, accessibility metadata): the ARIA and WCAG lists were incomplete

`a11y.aria` named only `aria-label` while the contract and row-actions usage carry `aria-expanded`, `aria-haspopup`, `aria-controls`, `aria-busy` and `aria-disabled`; `wcag` omitted 1.4.3 (contrast) and 2.4.7 (focus visible) which button lists for the same states. Fix: `a11y.aria` is `["aria-label", "aria-labelledby", "aria-busy", "aria-disabled", "aria-expanded", "aria-haspopup", "aria-controls"]` and `wcag` is `["1.1.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.3", "2.5.8", "4.1.2"]`. Re-test: contract carries both lists. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F7 (low, example accuracy): the hover hint described the floor, not the button

"Hover and press step the background; the hit area stays at least 24px." told authors nothing true about the 40px md button and its 44px touch hit area. Fix: "Hover and press step the background; the button is 40px at the default size and its hit area grows to 44px on touch. Tab to the sample to see the keyboard focus ring." Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F8 (low, examples): the info and warning tones were documented but never shown

The appearance example showed brand, neutral, danger and success across solid, soft, outline and ghost; `data-tone` also allows info and warning and CSS implements both for every appearance. Fix: the example adds Info and Warning rows in the same shape. Re-test: all 24 appearance x tone combinations render in chromium with their expected fills and borders, axe zero, no console errors. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F9 (low, docs): related omitted copy-button

copy-button is built on `.atlas-icon-button` and lists icon-button as related, but icon-button's own related list was button, toggle-button only. Fix: add copy-button. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

### F10 (low, guidance): notes and Do/Don't did not cover type, aria-disabled or tooltip-as-name

a11y.notes said only that a tooltip is extra help; it now also says to always set `type="button"` unless the button submits a form, that `aria-label` or `aria-labelledby` names the button (the tooltip is never the name), and that `aria-busy` keeps focus and must pair with `aria-disabled`; the Don't list now reads "Rely on title or a tooltip as the name", "Shrink below 24px", "Use it for an action that needs a visible text label (use button)"; and the AI hint names `type="button"`. Status: fixed in 1.67.6 (commit `2505d17`, release 496343402).

Proof: `node _core/build.mjs` and `--check` clean at 1.67.6 (304 primitive, 379 semantic, 441 component tokens, 116 contracts, 118 specs), validator fixtures clean, chromium smoke 134 routes clean, axe zero serious or critical on icon-button, computed checks in chromium (disabled fill, 44px coarse hit area, 24 tone combos, 320px no scroll), tagged v1.67.6 and release 496343402 published.
