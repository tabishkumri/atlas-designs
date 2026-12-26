# Atlas Design: component review notes (33)

Entry for rating (33 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `51daf6b`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and every code fix needs `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 33; next: search-field (34 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `51daf6b` (review 32, range-slider) is verified: its `ci` job succeeded (run 51694670555, completed 00:38:13Z).

Resolution: applied in Atlas Design 1.73.0 (commit `5678ce90`, tag `v1.73.0`). Findings F1-F13 are fixed; the systemic native group role note stays open below.

## 33. rating (reviewed 25 Dec 2026)

Source read at main `51daf6b` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/rating.json`, CSS section 86 in `_core/atlas.css`, JS enhancer in `_core/src/055-rating.js` (compiled into `_core/atlas.js`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{flutter,swift,react-native,kotlin}/contracts/rating.json`.

Present and correct: the spec, CSS section 86, the progressive JS enhancer (`init$r`), the core and four native contracts, the generated docs and the class registry (`atlas-rating`, `__item`, `__input`, `__label`, `__glyph`, `__fill`, `__solid`) all exist for rating. The spec's token list equals the 17 `--atlas-*` tokens section 86 references (checked programmatically); custom properties are all `--_` internal state plus the documented `--atlas-rating-value` hook. The base rating works without JavaScript (native radios in a fieldset), the radio group keeps native arrow keys, each radio has a text name in a visually hidden label, the static display is role=img with a text alternative, and hover preview is pointer-only. Measured contrast passes 3:1 for the parts that carry the value in both themes: empty star outline `border.strong` 4.65:1 light / 9.67:1 dark on the surface, full star `action.primary.bg` 7.55:1 / 9.35:1, focus outline `border.focus` 7.55:1 / 9.35:1, invalid empty outline `action.danger.bg` 4.85:1 / 7.05:1; disabled is the exempt pair (`border.subtle` on the surface 1.17:1 / 1.77:1). Read-only blocks pointer and keyboard changes in the enhancer, and `atlasRating.value` emits `atlas:change` only when the value changed.

### F1 (high, interaction and CSS): half-star labels stack the wrong way and the star glyph is not centred in its cell

Two defects in section 86 combine to break the half-star form and misplace stars in every cell larger than the star:

- `.atlas-rating__label { position: absolute; inset: 0; }` covers the whole item; `.atlas-rating__label[data-half] { z-index: var(--atlas-layer-base); inset-inline-end: 50%; }` resolves to `z-index: 0`. In the documented half-item markup the half label comes first and the full label second (two radios in one item, the half first), so both are positioned at the same stacking level and paint in tree order: the full label (inset 0, whole item) paints over the half label. A pointer on the start half hits the full label, so the half value is unreachable by pointer and `:has(.atlas-rating__label[data-half]:hover)` never matches; hover preview shows a whole star.
- `.atlas-rating__item` centres its grid children (`display: inline-grid; place-items: center`), but the glyph is not a grid child: it sits inside the absolutely positioned label as a normal block at the label's top-left. So it is only centred by coincidence when cell equals star (md comfortable). It is off-centre for `data-size="sm"` (20px star in a 24px cell), for whole stars on coarse pointers (24px star in a 44px cell, pinned to the corner) and for `data-allow-half` (24px star in a 48px cell, entirely inside the start half, which makes the whole visible star the half target and leaves the whole-star target in the empty right half). The half example also repeats the glyph inside both labels, so two glyphs draw at the same offset.

Fix in section 86:
- One glyph per item, outside the labels. Keep `.atlas-rating__glyph` (with `pointer-events: none`, already set) as a direct child of `.atlas-rating__item`, and let the existing `place-items: center` centre it. The labels hold only the visually hidden text (`1 star`, `0.5 stars`, and so on).
- Stop the labels overlapping: `.atlas-rating__item:has(.atlas-rating__label[data-half]) .atlas-rating__label:not([data-half]) { inset-inline-start: 50%; }` and drop the no-op `z-index: var(--atlas-layer-base)` from the half label (remove `--atlas-layer-base` from the spec token list if nothing else needs it).
- Re-test the half form after the fix: pointer on the start half selects the half value, on the end half the whole value; hover preview shows 0.5 then 1; the focus ring wraps the centred star; a whole-star rating on a coarse pointer keeps the star centred in the 44px cell; `data-size="sm"` centres the 20px star in its 24px cell.

Status: fixed in 1.73.0 (5678ce90). One glyph sits per item in the item grid, centred, outside the labels; the labels hold only the hidden text and the half and whole labels split the item at 50% so the half star is reachable.

### F2 (medium, semantic tokens): target floors use the icon-size role instead of the target role

`--_cell: max(var(--_star), var(--atlas-size-icon-lg))`, the item's `block-size: max(var(--_cell), var(--atlas-size-icon-lg))`, `min-block-size: max(var(--_star), var(--atlas-size-icon-lg))`, the half variant's `block-size: max(var(--_star), var(--atlas-size-icon-lg))` and `calc(var(--atlas-size-icon-lg) * 2)` all use the icon-size role (`--atlas-size-icon-lg`, 24px) as the 24px target floor. The target-size role exists at the same value: `--atlas-size-target-min` (1.5rem, the same fix recorded for show-more F2, footer F2, radio-group F2, range-slider F1). The star size itself (`--_star: var(--atlas-size-icon-lg)` for md, icon-md for sm, icon-xl for lg) is a glyph size and may stay on the icon roles.

Fix: replace the four floors with `var(--atlas-size-target-min)` and the half cell with `calc(var(--atlas-size-target-min) * 2)`; add `--atlas-size-target-min` to the spec's `tokens` list (keep `--atlas-size-icon-lg`, it still sets the md star and the lg floor no longer needs it once the floors change). No visual change at comfortable density.

Status: fixed in 1.73.0 (5678ce90). All target floors read `--atlas-size-target-min` and the half cell is `calc(var(--atlas-size-target-min) * 2)`; the spec token list swaps `--atlas-size-icon-lg` for `--atlas-size-target-min` where it was a floor.

### F3 (medium, accessibility and states): disabled and aria-disabled preview and change the value

- The hover rules exclude `:disabled` on the rating root (`.atlas-rating:not([data-readonly], :disabled, [aria-disabled="true"])`), but `.atlas-rating` is a div and never matches `:disabled`; a disabled fieldset does not make its descendants match either. So inside `fieldset:disabled` the hover reset rule and the fill rule both still apply and hovering previews and fills the stars of a disabled rating.
- The second hover rule only excludes `[data-readonly]`, so it also fills stars on `.atlas-rating[aria-disabled="true"]` even though the first rule skips it.
- `[aria-disabled="true"]` is styled as disabled in CSS (`--_empty`, `--_full`, cursor not-allowed) but the enhancer only blocks changes for `data-readonly`. Radios under `aria-disabled="true"` stay selectable by pointer and keyboard, so the announced disabled state contradicts the behaviour. `aria-disabled` is also undocumented (not in `api.attributes`, `states` or the a11y notes).

Fix: in the hover block, exclude a disabled fieldset and `aria-disabled` in both rules, for example `fieldset:not(:disabled) .atlas-rating:not([data-readonly], [aria-disabled="true"])` plus `:not(fieldset:disabled *)` where the rating is not inside a fieldset, and repeat the exclusion on the two fill rules. In `init$r`, treat `aria-disabled="true"` like read-only for changes (prevent pointer and key changes, keep focusability, as the aria-disabled pattern requires), or remove `aria-disabled` from section 86 and keep `fieldset:disabled` as the only disabled path; either way document the supported disabled attribute in `states` and the a11y notes.

Status: fixed in 1.73.0 (5678ce90). Both hover preview rules exclude `[aria-disabled="true"]` and disabled-fieldset descendants, and the enhancer locks changes (pointer, keyboard, clear) for `data-readonly` and `aria-disabled` while keeping the radios focusable; `aria-disabled` is documented.

### F4 (medium, accessibility): the invalid state is colour-only, invisible at a full value, and sets no aria-invalid

`.atlas-rating[data-invalid] { --_empty: var(--atlas-color-action-danger-bg); }` recolours only the empty-star outline. A rating with every star filled (5 of 5, or 10 of 10) shows no visual difference when invalid. Nothing in the CSS comment's promise ("the outline colour carries the state next to the error text") reaches the docs: no a11y note, no Do/Don't and no example asks for visible error text, and no code sets `aria-invalid` anywhere, so a screen reader is never told the rating is invalid. WCAG 3.3.1/3.3.2 are claimed through 3.3.2.

Fix: on `[data-invalid]` set both `--_empty` and `--_full` to the danger colour (or add a ring) so the invalid state shows at any value; add an a11y note: "data-invalid is colour only: pair it with a visible error message linked by aria-describedby and set aria-invalid on the group and the radios"; set `aria-invalid="true"` on the radios from the enhancer when the root has `data-invalid` (and list `aria-invalid` in `api.attributes`), or document `aria-invalid="true"` on the inputs as required and add a complete example (see F7).

Status: fixed in 1.73.0 (5678ce90). `data-invalid` sets both `--_empty` and `--_full` to the danger colour and the enhancer marks the radios `aria-invalid="true"` (removing only the ones it set) and watches the attribute; the invalid example pairs it with visible error text.

### F5 (medium, accessibility and JS): read-only state only reaches a fieldset, not the documented div role=radiogroup

`init$r` does `const fs = el.closest('fieldset'); if (fs) { fs.setAttribute('role', 'radiogroup'); fs.setAttribute('aria-readonly', 'true'); }`. The anatomy explicitly allows `div role=radiogroup` (and the usage hint recommends it for a start label), and in that form read-only still blocks pointer and keyboard changes but announces nothing: no `aria-readonly` anywhere, no `role=radiogroup` is applied to the root, and nothing says the div group needs a name (a fieldset gets it from the legend, a div gets none). The teardown also leaves the injected `role` and `aria-readonly` on the fieldset.

Fix in `init$r`: resolve the group as `const group = el.closest('fieldset, [role="radiogroup"]') || el;`, set `role="radiogroup"` on it if it is a fieldset and `aria-readonly="true"` on it, and restore the previous attributes in the returned cleanup. Add to `a11y.notes`: "A div role=radiogroup must carry aria-labelledby or aria-label; the aria-label attribute belongs on the group (or the role=img root for the static display), never on the bare interactive root". This also makes the `radiogroup` role in the a11y list reachable in both forms.

Status: fixed in 1.73.0 (5678ce90). The enhancer resolves the group as `fieldset, [role="radiogroup"]` or the root itself, sets `role="radiogroup"` and `aria-readonly` on it, and restores every injected attribute on teardown.

### F6 (medium, accessibility, forced colors): the stars vanish in forced-colors mode

The forced-colors block in section 125 covers checkbox, radio-group and switch inputs, selected table rows and charts, but nothing for rating. The empty star is a mask background (`--_empty`) and the filled star a mask background (`--_full`); forced colors drops background colours and replaces them, so the outline and fill both disappear and only the hidden radio's focus outline is left. Add a rule in section 125 alongside checkbox/radio/switch, for example:

```css
.atlas-rating__glyph::before { forced-color-adjust: none; background: CanvasText; }
.atlas-rating__solid { forced-color-adjust: none; background: Highlight; }
fieldset:disabled .atlas-rating__glyph::before,
.atlas-rating[aria-disabled="true"] .atlas-rating__glyph::before,
fieldset:disabled .atlas-rating__solid,
.atlas-rating[aria-disabled="true"] .atlas-rating__solid { background: GrayText; }
```

Verify in Windows High Contrast (both light and dark) that the outline star, the filled star and the partial half fill stay distinguishable; the fill width is the value, so the shapes must both keep a system colour.

Status: fixed in 1.73.0 (5678ce90). A rating block joins the forced-colors rules: outline star CanvasText, fill Highlight, disabled stars GrayText.

### F7 (medium, docs and examples): the three examples are fragments and none of the variants is shown

- "Canonical" contains one item and the comment `<!-- repeat for values 2 to 5 -->`. Copied as the docs instruct ("Copy the markup, then change only text, values and ids"), it is a one-star control, not a rating.
- "Half star item" is a bare `<span class="atlas-rating__item">` with two radios and their labels, outside any `.atlas-rating` root with `data-allow-half` and outside a fieldset. Nothing shows the root attribute that turns halves on, and the fragment is not usable on its own.
- "Static display" contains one item and `<!-- five items -->`; the count does not match the aria-label ("Rated 4.5 out of 5").
- No example uses `data-size` (sm/md/lg), `data-allow-half` on the root, `data-atlas-clearable`, `data-readonly` on the interactive form, `data-invalid`, a disabled fieldset, or a 10-star rating (the `whenToUse` line promises 1 to 10).
- The pointer clearing gesture is documented nowhere: the keyboard row says Delete/Backspace clear with `data-atlas-clearable`, but only the script comment says clicking the checked star again clears it. The docs Notes do not mention clearing at all.

Fix: replace the examples with complete, copyable markup: Canonical (all five stars, names 1 star … 5 stars), Allow half (fieldset + `div.atlas-rating[data-atlas-rating][data-allow-half]` with ten radios across five items using the corrected one-glyph item from F1), Clearable (`data-atlas-clearable`, a note that clicking the selected star again or Delete/Backspace clears and the form submits no value), Read only form, Invalid with visible error text and aria-describedby (see F4), Static display with five items, and Sizes (sm, md, lg). Add to `ai.usageHints`: "Click the selected star again (or press Delete/Backspace with data-atlas-clearable) to clear; the form then submits no value"; "The static display has one item per star and supports up to 10; the interactive form takes any count"; "The static display root is a span (the fill rules key on span.atlas-rating[data-readonly]) until F10 changes the selector". Rebuild so `components.md` and the four native contracts pick the examples up.

Status: fixed in 1.73.0 (5678ce90). The examples are complete and copyable: Canonical, Allow half, Clearable, Read only form, Invalid with error message, Static display, Sizes.

### F8 (medium, contract and API surface): missing data-half, flags typed string, conditional slots

- `data-half` is used on the input and the label of every half-star item and read by the CSS (`[data-half]:checked`, `[data-half]:hover`, `[data-half]:focus-visible`), yet it is missing from `api.attributes`, so the core contract and all four native contracts lack the prop.
- `data-atlas-clearable` and `data-invalid` are presence flags (`hasAttribute`) but the contracts type both as `string`: neither is listed under `variants` as `(present)` and they are seeded from `api.attributes`. `data-invalid` is listed only under `states` and `data-atlas-clearable` nowhere else. Add both to `variants` (or the builder's boolean-data path) so the core and native contracts type them `boolean`; the same pass can sweep the other components whose `api.attributes` holds a flag never listed under `variants`.
- `aria-readonly` is in `a11y.aria` and set by the enhancer but absent from `api.attributes`; `aria-invalid` should be there too (F4). `api.attributes` also omits `data-size`, so the docs API line lists everything but the size prop (it is under Variants, but the API list is incomplete).
- In the spec anatomy `input` and `label` are `required: true`, while the core contract (and the four native ones) has `"required": false` for both. The static display shares the `.atlas-rating` root and has no inputs, so the builder's relaxation loop drops both to optional for every root. Fix: model the static form's slots separately (for example a `static` marker on the root or slot selectors keyed on `[role="img"] .atlas-rating__item`) so the interactive root keeps its required inputs and labels; align the spec anatomy and the contract, then rebuild.

Status: fixed in 1.73.0 (5678ce90). `api.attributes` and the contracts carry `data-half`, `data-size`, `data-atlas-clearable`, `data-invalid`, `aria-readonly`, `aria-invalid`, `aria-disabled` and `aria-describedby`; both presence flags type boolean, and the builder and validator skip the interactive-only `input` and `label` slots only for display examples so the interactive root keeps them required.

### F9 (low, docs wording): states print bare selectors and read-only is listed twice without explanation

Spec `states` are selector-only (`checked: input:checked`, `disabled: fieldset:disabled`, `read only: [data-readonly]`, `invalid: [data-invalid]`), so the docs and contracts print bare selectors (the show-more F4, count F6, radio-group F5, range-slider F9 pattern). Rewrite them as prose that says what the state looks like: checked (the chosen star and all stars before it are filled), disabled (a disabled fieldset dims the stars and removes the label pointer), read only (`data-readonly` blocks pointer and key changes while the radios stay in the form; the static display shares the attribute), invalid (`data-invalid` recolours the empty stars danger and must pair with error text). `data-readonly` is listed as both a variant and a state; keep it as a state (the static display is the "form" variant) or split the static display into its own documented variant. The minTarget line reads "24px (half stars: 24px half cells; 44px coarse pointer, whole stars)" — say "whole-star items are 44px on coarse pointers; half-star cells stay 24px". Add a Do: "Name every star in words inside its label (1 star, 2 stars …)" and a Don't: "Leave a star without its visually hidden text, so screen readers hear only the group".

Status: fixed in 1.73.0 (5678ce90). The states are written in prose, the minTarget line explains coarse pointers and half cells, and the Do/Don't rows cover naming every star.

### F10 (low, static display CSS): the static form only works on a span and has an unguarded 10-item cap

All the static display rules are `span.atlas-rating[data-readonly] > .atlas-rating__item …`, while the root slot and anatomy allow `div` or `span` and the CSS comment calls it `role=img`. A `div.atlas-rating[role="img"][data-readonly]` (valid per the documented root) gets no gap and no `--_i`, so nothing fills: every star stays empty. The `--_i` rules stop at `:nth-child(10)`; an 11th item falls back to `--_i: 0` and renders full for any value, and the 10-item limit is only hinted by "1 to 5 (or 1 to 10)" in `whenToUse`.

Fix: key the static display rules on `.atlas-rating[role="img"]` (or a dedicated data attribute) instead of `span.atlas-rating[data-readonly]`; add `.atlas-rating[role="img"] > .atlas-rating__item:nth-child(n + 11) { --_i: 10; }` so items past ten stay empty for values up to 10, or generate the index with a different mechanism; state the 10-star cap in the notes. Update the "Static display" usage hint and root documentation to match.

Status: fixed in 1.73.0 (5678ce90). The static display rules key on `.atlas-rating[role="img"]` for a div or span, items past ten cap at `--_i: 10`, and the notes state the 10-star cap.

### F11 (low, component-token docs): "Rating empty." and "Rating full." do not describe the tokens

In `_core/component-tokens.json`, `rating.root.empty.$description` is "Rating empty." and `rating.root.full.$description` is "Rating full." (the item outline one, "Rating item focus outline colour.", is fine). Describe what they colour: "Empty star outline colour." and "Filled star colour." (the same pass can tighten the terse descriptions across the other components).

Status: fixed in 1.73.0 (5678ce90). The token descriptions read "Empty star outline colour." and "Filled star colour."

### F12 (low, JS behaviour and docs): label without for throws, state toggled later is missed, native events skipped

- In `onClick`, `target` can be a label that wraps its input (`htmlFor` is '' then); `el.querySelector('#' + CSS.escape(''))` builds the selector `#` and throws. Use `target.control || (target.htmlFor ? el.querySelector('#' + CSS.escape(target.htmlFor)) : el.querySelector('input[type="radio"]'))`.
- The read-only role/aria-readonly are set once at init; adding or removing `data-readonly` later (a common pattern for a submit-in-progress lock) changes nothing, and the cleanup never restores the fieldset attributes (F5).
- `atlasRating.value = x` and the pointer/keyboard clear paths set `.checked` directly and never fire the native `input`/`change` events that choosing a star does, so listeners on the native radios see a different story from the `atlas:change` listeners. Route the setter and the clear through one change path that dispatches native `input` and `change` on the radio when the value changed (the range-slider F11 pattern).
- The docs event detail is `{value, source}` but the `source` values (`input`, `pointer`, `keyboard`, `api`) are not listed; add them to the notes.

Status: fixed in 1.73.0 (5678ce90). Click resolves the input through `target.control`; one commit path fires native `input` and `change` then `atlas:change` for pointer, keyboard and the API; a MutationObserver re-syncs state when `data-readonly`, `aria-disabled` or `data-invalid` change; the notes list the event sources.

### F13 (low, accessibility details)

- Half-star focus: `.atlas-rating__item:has(.atlas-rating__input[data-half]:focus-visible) .atlas-rating__glyph { outline-offset: 0; }` only changes the outline offset on the one glyph, so arrowing between the half radio and the whole radio jumps the ring by 2px around the same star and never shows which half has focus. After the F1 restructure, draw the focus ring for the half radio on the half (for example outline the half label, or keep one offset and add an inset mark on the half side).
- `.atlas-rating__input` is a hand copy of the `.atlas-visually-hidden` pattern and omits `white-space: nowrap` and `border: var(--atlas-border-none)` that the utility rule carries; add both so the hidden input matches the rest of the system.
- The "Read only" CSS override `--_empty: var(--atlas-color-border-strong)` is identical to the base `--atlas-component-rating-root-empty` (`{color.border.strong}`): it is a no-op. Remove it or give read-only a real cue (the cursor change already exists).

Status: fixed in 1.73.0 (5678ce90). Half focus rings the focused half label, the hidden input carries the visually-hidden border and nowrap, and the no-op read-only colour override is gone.

## Systemic notes from this pass

- Target floors from icon-size tokens continue: rating F2 is the next after range-slider F1; the slider and color-picker thumbs and rails should be swept in the same pass.
- Presence-flag props seeded from `api.attributes` are typed `string` when the flag is only listed under `states` or nowhere (rating F8: data-invalid, data-atlas-clearable); the range-slider tick-labels finding is the same pattern.
- States styled in CSS that need script support: `aria-disabled` looks disabled in rating but the enhancer ignores it (F3); check the other components where CSS dims on `aria-disabled` without a matching JS block.
- Terse component token descriptions (F11) are still present across the older components.
- The native group role mapping (range-slider F14: Flutter `Semantics(label, value)` and Swift native role plus accessibilityValue for `group`) gives rating's group a value although the group carries none; fix it once in `_core/platforms-native.mjs` and regenerate the four native rating contracts after the F1–F10 rebuild.
- The static-display and interactive forms share `.atlas-rating` and `data-readonly`, which is why slots relax and selectors need span (F8, F10); a dedicated marker or role-keyed selectors would remove both problems for every form/display pair.

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `51daf6b` verified this run: `ci` job success (run 51694670555, completed 00:38:13Z).
