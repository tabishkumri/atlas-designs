# Atlas Design: component review notes (22)

Entry for filter-bar (22 of 116), reviewed 24 Dec 2026 at Atlas 1.67.4, main `933f5c1`. Its fixes shipped in Atlas Design 1.67.5 (commit `77d382e`, tag v1.67.5, release 496301590). Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md` through `_core/docs/component-review-21.md`, before its `## Reviewed` list, and set the cursor to 22 of 116, next: icon-button (23 of 116).

## 22. filter-bar (reviewed 24 Dec 2026)

Source read at main `933f5c1` (Atlas 1.67.4): contract `_core/contracts/filter-bar.json`, CSS section 95 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/070-filter-bar.js`, helpers in `_core/src/007-shared-helpers-for-forms.js` (enhance, hook, label, SVG), `_core/src/002-helper-events.js` (emit), `_core/src/004-helper-live-region.js` (announce), the menu enhancer `_core/src/030-menu.js` and popover `_core/src/026-popover.js`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts.

Present and correct: HTML examples (now four: canonical, empty, small boxed, translated labels), CSS section 95, progressive enhancer 070 registered in Atlas.extended, contract, docs, and the four native contracts. The chips reuse the tag component's label and remove button, the menu is the Atlas menu with APG roving focus and popup positioning, and the bar lets the tag style supply the remove button's 44px coarse hit area while the buttons use the button component. Section 95 reads 21 tokens before the pass (19 in the spec, which missed the three component tokens), the component tokens point at real semantic roles and all three are used. Verified in chromium: adding from the menu updates chips, data-count, hidden states, the announcement ("Filter added: Status: Closed. 2 active.") and focus (Add hidden when every option is applied, focus lands on Clear all); removing a chip with Enter announces "Filter removed: Status: Open. 1 active." and moves focus to the next remove button; Clear all hides the list and Clear all, shows the empty text, announces and returns focus to Add; ArrowDown opens the menu on the first item and Escape closes it back to Add; a duplicate add returns false; the data-atlas-label-* hooks change the announcement and remove aria-label; axe zero serious or critical on the route; no console errors; no sideways scroll at 320px.

### F1 (medium, accessibility): the bar's buttons stayed 40px on coarse pointers while the docs promised 44px

`.atlas-filter-bar > .atlas-button { --_h: inherit; min-block-size: max(var(--_h), var(--atlas-size-icon-lg)); }` (specificity 0,2,0, later in the stylesheet) overrode the shared `@media (pointer: coarse) { .atlas-button { min-block-size: max(var(--_h), var(--atlas-size-tap-target)); } }`, so Add filter and Clear all measured 40px in a coarse-pointer (390px, hasTouch) context even though `a11y.minTarget` reads "44px coarse pointer". The chip remove button was fine (the tag's `::before` hit area is 44px). Fix: add the coarse rule in section 95:

```css
@media (pointer: coarse) { .atlas-filter-bar > .atlas-button { min-block-size: max(var(--_h), var(--atlas-size-tap-target)); } }
```

Verified in chromium with hasTouch: Add filter is 44px tall (was 40px), remove hit area 44px. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F2 (medium, accessibility and contract): a role=group root named from text and missing aria-labelledby

`_core/contracts/filter-bar.json` had `a11y.name.from: ["text", "aria-label"]` for a `div role=group` root. A group takes no name from its contents, only from `aria-label` or `aria-labelledby`; `aria-labelledby` was in no prop list. Same systemic gap recorded for button-group G1, calendar F5, color-picker F8 and date-range F3. Fix, systemic in `_core/build.mjs`: when the root element declares `role=group`, the contract sets `name.from: ['aria-label', 'aria-labelledby']` (a spec `a11y.nameFrom` can still override) and adds both `aria-label` and `aria-labelledby` as string props, followed by the four native contracts. Six group-rooted components gained it: color-picker, filter-bar, filter-pills, range-slider, split-button and transfer-list. The filter-bar spec also lists `aria-labelledby` in `a11y.aria` and adds the Do "Name the group with aria-label or aria-labelledby" and the matching Don't. Verified: core contract `name.from` is `["aria-label", "aria-labelledby"]`, props include `aria-labelledby`, and the Swift, Kotlin, Flutter and React Native contracts carry the same. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F3 (medium, i18n and docs): five data-atlas-label-* keys were read but undocumented

The enhancer reads five user-visible strings through `label$2()`: `remove` (default "Remove filter: {name}"), `added` ("Filter added: {name}. {count} active."), `removed` ("Filter removed: {name}. {count} active."), `removed-last` ("Filter removed: {name}. No filters active.") and `cleared` ("All filters cleared. No filters active."). None appeared in `api.attributes`, the contract, the docs API line, any hint or example, unlike file-upload, copy-button and toast which name theirs. Fix: list all five in `api.attributes` and a usage hint with their defaults and the `{name}` / `{count}` placeholders, and add a "Translated labels" example on a `lang="es"` wrapper. Verified in chromium: setting the five keys on the wrapper changes the add announcement to "Filtro anadido: Status: Open. 1 activos" and the remove button's aria-label to "Quitar filtro: Status: Open", and removing the last chip announces "Filtro quitado: Estado: Abierto. Sin filtros activos.". Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F4 (low, API and docs): data-tone was read by the enhancer but undocumented

`070-filter-bar.js` copies `data-tone` from the bar onto chips it creates (`if (el.hasAttribute('data-tone')) li.setAttribute('data-tone', ...)`), but `data-tone` was not in `api.attributes`, the contract props or the docs. Fix: add `data-tone=brand|info|success|warning|danger` to `api.attributes` (so the contract props carry the enum) and a hint that it tones chips the enhancer adds, while a server-rendered chip takes its own `data-tone`. Verified in chromium: with `data-tone="info"` on the bar, a chip added through `atlasFilterBar.add` carries `data-tone="info"`; the contract props list the enum. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F5 (low, contract and anatomy): chip and remove were marked required while the empty bar is a documented state

The spec anatomy marked `.atlas-filter-bar__chip` and `.atlas-tag__remove` required, so the docs printed them without "(optional)", while the contract had relaxed both to optional because the Empty example has neither. Fix: set `required: false` on both in the anatomy. Verified: docs print `__chip` (optional) and `__remove` (optional) and the core and native contracts agree. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F6 (low, docs wording): state lines read like selectors, and the disabled remove button was not styled

`states[].how` was `data-count=0 (no chips; list and Clear all hidden)`, `button:disabled` and `.atlas-filter-bar__add[aria-expanded="true"]`, and `button:disabled` implied a disabled chip remove button was styled when the tag's remove button had no disabled rule. Fix: write all three states in words, and add `.atlas-filter-bar__chip .atlas-tag__remove:disabled { color: var(--atlas-color-text-disabled); cursor: not-allowed; }` so the disabled state holds for the remove button too (adds `--atlas-color-text-disabled` to the spec's tokens). Verified: build checks the token list, docs read the new sentences, axe clean. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F7 (low, tokens): the 24px floors used the icon size role instead of the target-min role

`.atlas-filter-bar__chip` and `.atlas-filter-bar > .atlas-button` both wrote `max(var(--_h), var(--atlas-size-icon-lg))`. The 24px minimum target has its own semantic role, `--atlas-size-target-min` (the same 24px value), as error-summary F2 fixed for its link. Fix: use `--atlas-size-target-min` in both rules and update the spec's token list. Verified: computed sizes unchanged at md (chip 40px, buttons 40px fine pointer, 44px coarse) and the build's token-list check passes. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F8 (low, CSS cleanup): a redundant rule

`.atlas-filter-bar__chip .atlas-tag__remove { align-self: center; }` repeated the alignment `.atlas-tag` already gives every child through `display: inline-flex; align-items: center;`. Removed with no computed-style change. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F9 (low, examples): data-size and data-boxed were documented variants with no example

The spec listed `data-boxed` and `data-size` (sm, md) and the CSS implements both, but the two examples showed neither; the empty state already had its example. Fix: add a "Small, boxed" example (`data-size="sm" data-boxed`) with two applied chips and one remaining menu option. Verified in chromium: all four examples enhance (`data-atlas-ready`), the small boxed bar measures sm height with its surface, adding Priority: High makes three chips and hides Add when every option is applied; axe zero on the route. Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).

### F10 (low, docs accuracy): whenNotToUse and related did not name filter-pills

filter-pills lists filter-bar as related and its own docs distinguish the two, but filter-bar's `whenNotToUse` only named tag-input, switch and toggle-button and its `related` list omitted filter-pills. Fix: name filter-pills in both (a fixed row of toggle pills stays filter-pills). Status: fixed in 1.67.5 (commit `77d382e`, release 496301590).
