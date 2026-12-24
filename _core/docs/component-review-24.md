# Atlas Design: component review notes (24)

Entry for inline-edit (24 of 116), reviewed 24 Dec 2026 at Atlas 1.67.6, main `e2b688a`. Its findings shipped in Atlas Design 1.67.7 (commit `fcfe958`, tag v1.67.7, release 496367513). Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md` through `_core/docs/component-review-23.md`, before its `## Reviewed` list, and set the cursor to 24 of 116, next: listbox (25 of 116).

## 24. inline-edit (reviewed 24 Dec 2026)

Source read at main `e2b688a` (Atlas 1.67.6): contract `_core/contracts/inline-edit.json`, CSS section 98 in `_core/atlas.css`, the enhancer in `_core/src/073-inline-edit.js`, spec in `_core/atlas.data.js`, `_core/component-tokens.json`, the four native contracts and generated `_core/docs/components.md` and `_core/docs/accessibility.md`.

Present and correct: four HTML examples (canonical, outlined multiline, validation, keyboard only), CSS section 98, the enhancer, contract, docs, class registry, three component tokens wired into the section, keyboard (Enter/Space/F2 start, Enter saves, Control+Enter in a textarea, Escape cancels, Tab through input, Save and Cancel), focus return to the display button, native validation, reduced motion, RTL and no raw values in the section. axe zero serious or critical on the route, no console errors, 320px no sideways scroll. Findings F1-F12 fixed in 1.67.7; F13 open (systemic).

### F1 (high, accessibility): the coarse-pointer 44px target was documented but not implemented

The spec and contract promised "24px display button, save and cancel (44px coarse pointer)", and Save and Cancel inherit the 44px hit area from `.atlas-icon-button::before`, but section 98 had no `@media (pointer: coarse)` rule: on a 390px touch context the display button stayed 32px at sm, 40px at md and the input 40px. Fix: `@media (pointer: coarse) { .atlas-inline-edit__input, .atlas-inline-edit__display { min-block-size: max(var(--_h), var(--atlas-size-tap-target)); } }`. Re-test in chromium (390px, hasTouch): every example's display button 44px high (48px at lg), the open input 44px. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F2 (medium, semantic tokens): the invalid border used the action fill token

`.atlas-inline-edit__input[aria-invalid="true"]` and `.atlas-inline-edit[data-invalid] button.atlas-inline-edit__display` painted the border and ring with `--atlas-color-action-danger-bg` (the solid fill role) instead of the border role `--atlas-color-border-danger` that text-field, color-picker, transfer-list and captcha use. Fix: both use `--atlas-color-border-danger`; the spec token list drops `--atlas-color-action-danger-bg` and adds `--atlas-color-border-danger`. Re-test: computed border on the input and on the display is rgb(213, 50, 47) while invalid. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F3 (low, semantic tokens): the 24px floors used the icon size role

`.atlas-inline-edit__input` and `.atlas-inline-edit__display` took `min-block-size: max(var(--_h), var(--atlas-size-icon-lg))`. The target role exists (`--atlas-size-target-min`, same 1.5rem, no visual change). Fix: both use `--atlas-size-target-min`; spec token list swaps `--atlas-size-icon-lg` for `--atlas-size-target-min`. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F4 (medium, docs and contract): the API attributes were names only, and two flags were mistyped

`data-atlas-buttons`, `data-atlas-placeholder` and `data-atlas-trim` appeared in the API list with no description or default; `data-atlas-blur` named its values only inside a usage hint and reached the contract as a free string. Fix: the spec API lists `data-atlas-blur=save|cancel|none` (enum in the core and four native contracts), `data-atlas-buttons` and `data-atlas-trim` are typed boolean (`_core/build.mjs` BOOL_DATA), and the notes and AI hints explain all five with defaults (blur save; placeholder fills the display text and the input placeholder; trim "false" keeps spaces and a textarea is never trimmed; buttons "false" hides Save and Cancel). The blur handler also falls back to save for an unknown value. Re-test: contract props read enum save/cancel/none plus boolean flags; docs carry the explanations. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F5 (medium, accessibility and i18n): the nine data-atlas-label-* hooks were undocumented, and the hint dropped Command

The enhancer reads nine `data-atlas-label-*` strings (edit, save, cancel, hint, invalid, saved, cancelled, empty, field) from the root or an ancestor, and none was in the API or the docs. The multiline hint said "Press Control Enter to save" although the handler accepts `metaKey` too. Fix: the nine hooks are listed in the spec API (string props in the core and four native contracts) and a usage hint gives every default and placeholder; the default hint reads "Press Control or Command Enter to save, Escape to cancel."; a Translated labels example sets all nine. Re-test: contract carries the nine props; the example's display button reads "Editar Nombre del proyecto: Rediseño de Atlas". Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F6 (medium, examples): sizes, read-only, disabled, empty and placeholder had no example

Only four examples existed; `data-size` sm/md/lg, the read-only and disabled states and `data-atlas-placeholder` were documented but never shown. Fix: a Sizes example (sm/md/lg), a Read-only, disabled and empty example (outlined read-only, disabled, empty with `data-atlas-placeholder="Add a note"`) and the Translated labels example; seven examples in all. Re-test: 11 enhanced fields render on the route, 32/40/48px display buttons, axe zero, no console errors. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F7 (low, example accuracy): misspelt example text

The outlined multiline example read "Design system for the serviceing suite." Fix: "servicing". Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F8 (low, visual and states): the outlined variant lost its box when read-only, and disabled rules only matched a button

The enhancer renders a plain span instead of a button when the input is read-only, but every `[data-variant="outlined"]` and `[data-disabled]` rule targeted `button.atlas-inline-edit__display`, so an outlined read-only field lost its border, fill and full width, and a disabled read-only field lost its disabled look. Fix: the outlined, hover, disabled cursor and disabled outlined rules target `.atlas-inline-edit__display`; a new `.atlas-inline-edit[data-variant="outlined"][data-readonly] .atlas-inline-edit__display` rule keeps the box in `bg-surface-sunken` with `border-default`. Re-test: the read-only outlined example computes border rgb(219, 222, 225) and fill rgb(235, 237, 239), full width. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F9 (low, component tokens): the icon took the semantic role while the token descriptions claimed icon ink

`root.text` read "Inline edit text and icon ink." and `label.text` "Inline edit label text and icon ink.", but `.atlas-inline-edit__icon` used `--atlas-color-text-secondary` directly. Fix: the icon uses `--atlas-component-inline-edit-label-text` (the same secondary ink through the tier-3 token) and the `root.text` description reads "Inline edit value text.". Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F10 (low, docs): the AI hint repeated the stale extended-group line

"Needs the extended group initialised" misleads: `Atlas.init()` runs the extended group itself on load (086-entry.js calls init$1). Fix: the hint reads "Atlas.init() initialises inline-edit with the extended group on load; call Atlas.extended.init(root) for markup added later." copy-button and transfer-list still carry the same stale line (copy-button F19, transfer-list not yet reviewed). Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F11 (medium, behaviour): an invalid committed value blocked form submit on a hidden input

While the editor is closed the input sits inside a hidden editor. Submitting the form with an empty required value ran native validation on that hidden input, so the browser blocked the submit with "An invalid form control with name='owner' is not focusable." and showed the user nothing. Fix: an `invalid` listener on the input (capture suppressed with `preventDefault` when not editing) starts the editor and runs `save('submit')`, so the editor opens, the error line shows and the input takes focus; source is `submit` in the events detail. Re-test: clicking submit on an empty required field opens the editor with "Please fill out this field." and focus on the input, no console error; after a valid value and Enter the submit goes through. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F12 (low, docs and contract): states were written as bare selectors

The six state lines read like selectors (`editing [data-editing]`, `invalid input[aria-invalid="true"]`) and hid what each state does. Fix: all six states are written in words, matching filter-bar and file-upload, and the `invalid` note adds that a form submit with an invalid committed value opens the editor and focuses the input. Status: fixed in 1.67.7 (commit `fcfe958`, release 496367513).

### F13 (low, native contracts): web-only notes copied into the four native contracts — OPEN

The four native contracts carry the web-only notes (polite live region, aria-describedby, "the committed value submits without JavaScript logic"). Same systemic item as fab F8, date-picker F and date-range F: the native-contract note cleanup is still open. Status: open (systemic).

Proof: `node _core/build.mjs` and `--check` clean at 1.67.7 (304 primitive, 379 semantic, 441 component tokens, 116 contracts, 118 specs), validator fixtures clean, chromium smoke 134 routes clean, axe zero on inline-edit, computed checks in chromium (44px coarse targets, 44px coarse input, invalid border, outlined read-only box, translated name, placeholder in the input, form submit guard, 320px no scroll), tagged v1.67.7 and release 496367513 published.
