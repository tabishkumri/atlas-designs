# Atlas Design: component review notes (13)

Entry for color-picker (13 of 116), reviewed 24 Dec 2026 at Atlas 1.66.0, main `c211e03`. Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md`, `_core/docs/component-review-11.md` and `_core/docs/component-review-12.md`, before its `## Reviewed` list, and set the cursor to 13 of 116, next: combobox (14 of 116). That file's cursor still reads 8 of 116, next button; the 09-10, 11, 12 and 13 entries wait to be merged when a full-file write or the Mac is available.

## 13. color-picker (reviewed 24 Dec 2026)

Source read at main `c211e03` (Atlas 1.66.0): contract `_core/contracts/color-picker.json`, CSS section 102 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/077-color-picker.js` on the shared helpers `_core/src/002-helper-events.js` and `_core/src/007-shared-helpers-for-forms.js`, compiled `_core/atlas.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/color-picker.json`).

Status: all findings open; fixes recorded below, not applied. The Mac is unreachable, and every fix touches `_core/atlas.css`, `_core/atlas.data.js` or `_core/src/077-color-picker.js` and needs `node _core/build.mjs` to regenerate `atlas.js`, contracts, docs, index/llms and the kit (CI only runs `--check` and cannot regenerate them).

Present and correct: two HTML examples (canonical with named and unnamed swatches, and opacity with an 8-digit start value), CSS section 102, JS enhancer `077-color-picker.js` registered in `Atlas.extended`, contract, docs, class registry, and a token list matching section 102 exactly (46 names each way). The three component tokens (`color-picker.root.bg`, `.text`, `.border`) point at semantic roles; only the text description is off (F5). The picker never conveys a colour by the spectrum alone: the hex field is labeled, each thumb is a `role="slider"` with `aria-valuemin`/`aria-valuemax`/`aria-valuenow`/`aria-valuetext`, the area is a two-dimensional slider whose `aria-valuetext` gives both saturation and brightness, swatches are buttons with names and `aria-pressed`, and the group takes `role="group"`; arrows read the direction from `isRtl$1(el)` and the hex field is `dir="ltr"`. Pointer and keyboard both work, the coarse-pointer thumbs get a 44px `::after`, swatches go to 44px and the hex field inherits the text-field 44px minimum. Swatch borders use `border-strong` (4.65:1 light, 9.67:1 dark per the checkbox entry), the invalid ring `border-danger`, the focus ring `border-focus`, the label `text-secondary`, and the disabled group is the only dimmed state (exempt). No raw colours; the only non-token values are percentages and the colour-model data (`--_hue-stops`, `--_hue-color`, `--_opaque`, `--_color`, `--_s`, `--_v`, `--_p`, `--_swatch`) that JS sets inline and the header comment already declares. Without JavaScript the native colour input shows; with it the native input is hidden, its `name` moves to a hidden input, and teardown restores both. The `data-invalid`/`aria-describedby` propagation to the three thumbs and the hex field works. Nothing in the contract is dead weight; the example set and Do/Don't are thin (F7, F11).

### F1 (medium, behaviour/JS): Escape in the hex field does not revert the typed colour

`onHexInput` applies a complete hex immediately: once the trimmed text is 6 digits (8 with `data-atlas-alpha`), it sets `editing = true` and calls `setFromRgb(parseHex(txt, alphaOn), 'hex', false)`, which rewrites `h`, `s`, `v`, `alpha`, the hidden input's value, the swatches and the preview and emits `atlas:input`. `onHexKey` on Escape only runs `editing = false; setError(false); render();` — it never restores the state from before the edit, so the typed colour stays applied (and the hidden input would submit it) although the keyboard contract and docs say "Enter, Escape (hex): Apply the typed value, or revert it". Reproduce: focus Hex on `#1f6f4a`, type `000000`, press Escape — the field, hidden value and swatch state stay `#000000`, and `atlas:input` already fired with `source: "hex"`. Fix in `077-color-picker.js`: snapshot on focus and restore on Escape:

```js
let beforeEdit = null;
hexInput.addEventListener('focus', () => { editing = false; beforeEdit = { h, s, v, alpha }; });
// in onHexKey, Escape:
else if (e.key === 'Escape') {
  if (beforeEdit) { ({ h, s, v, alpha } = beforeEdit); }
  editing = false; setError(false); render();
  hidden.value = hexOf();
  hidden.dispatchEvent(new Event('input', { bubbles: true }));
  emit(el, 'input', detail('hex'));
  beforeEdit = null;
}
```

and have `onHexBlur` skip `commitHex` when `hexInput.value.trim().toLowerCase() === hexOf()` (or after a successful commit/escape) so leaving the field after Escape does not emit a spurious `atlas:change`. Re-test: type a valid hex and Escape returns the field, hidden value, swatch `aria-pressed` and the spectrum thumbs to the pre-edit colour; no `atlas:change` fires; Enter or blur still commits.

### F2 (medium, RTL): the spectrum gradients never mirror, so in RTL the colours run opposite to the thumbs and the pointer

Section 102 declares `--_to: to right` on `.atlas-color-picker` and uses it in the hue, alpha and area gradients, but no rule changes it for RTL (there is no `:dir(rtl)` or `[dir="rtl"]` rule in the section). Meanwhile the enhancer flips the pointer fraction (`if (isRtl$1(el)) fx = 1 - fx`) and the arrow keys with `isRtl$1(el)`, and the thumbs are placed with `inset-inline-start`. In an RTL page `h = 0` sits at the right but the hue rail paints red at the left, and `s = 0` sits at the right but the area paints white at the left, so every pointer or keyboard move describes a colour on the opposite side of the rail. Fix with a direction rule (it already exists as the hook):

```css
:dir(rtl) .atlas-color-picker,
.atlas-color-picker[dir="rtl"] { --_to: to left; }
```

(or set `--_to` from JS with `isRtl$1(el)` on init and on a `dir`/`lang` change). Re-test in an RTL page with `dir="rtl"` on `html`: the hue, alpha and area gradients run in the same direction as the thumbs and the pointer.

### F3 (medium, validation): the invalid error is not cleared when the value is corrected from the spectrum, keyboard, eyedropper or API

After a failed `commitHex` (type `zz`, blur), `setError(true)` shows the error paragraph and sets `aria-invalid`. Only `onHexInput`, `onPresets`, `onReset` and `commitHex` call `setError(false)`. A pointer drag, arrow keys on a thumb, the eyedropper or `atlasColorPicker.value =` go through `changed()` → `render()`, which replaces the field with a valid hex and updates the value, but the error paragraph stays visible and the hex input keeps `aria-invalid="true"` (the group is now valid). Fix: call `setError(false)` at the start of `changed()`; the failing path returns from `commitHex` before calling it, so a real error stays. Re-test: type an invalid value and blur; then drag a slider or press an arrow key — the error text disappears and `aria-invalid` is removed.

### F4 (medium, accessibility): the eyedropper button falls below the 44px coarse-pointer target

`.atlas-color-picker__eyedropper` is `inline-size`/`block-size: var(--atlas-size-control-md)` (2.5rem, 40px; 2rem, 32px at compact density) with a 1.5rem minimum, and section 102 has no `@media (pointer: coarse)` rule for it. The thumbs get a 44px `::after`, the swatches go to 44px and the hex field inherits the text-field coarse minimum, so only this button stays at 40px on touch, against the contract's `minTarget` "44px on coarse pointers". Fix: add

```css
@media (pointer: coarse) { .atlas-color-picker__eyedropper { inline-size: var(--atlas-size-tap-target); block-size: var(--atlas-size-tap-target); } }
```

and cover the state in the size/state example (F7).

### F5 (low-medium, semantic token roles): `--atlas-component-color-picker-root-text` is described as text and icon ink but no visible ink reads it; the invalid ring uses an action token

The root sets `color: var(--atlas-component-color-picker-root-text)`, then `.atlas-color-picker__label` overrides with `--atlas-color-text-secondary`, `.atlas-color-picker__eyedropper` with `--atlas-color-text-primary`, the hex field is a `.atlas-text-field` with its own ink and the error uses `--atlas-component-field-error-text`. The component token's description ("Color picker text and icon ink.") and the component-token contract promise the icon and text follow it, yet overriding it changes nothing a user sees. Either route the label and eyedropper colour through the component token (if a consumer should be able to theme both) or correct the description to say it is the inherited base ink. Separately, `.atlas-color-picker[data-invalid]` draws its inset ring in `--atlas-color-action-danger-bg`; today that equals `--atlas-color-border-danger` in every theme, but `action-danger-bg` is the solid fill role (range-slider uses it as a fill), not a border/ring role. Use `--atlas-color-border-danger` for the ring and keep the token list unchanged.

### F6 (low-medium, docs accuracy): the `atlas:input` / `atlas:change` timing hint is wrong and the `source` values are undocumented

`ai.usageHints` says "Listen for atlas:change (committed) or atlas:input (while dragging)", and the docs repeat it. In `changed(source, commit)`, `atlas:input` fires on every change: pointer drag and release, every keyboard press (which commits, so both events fire on each press), typing a complete hex (input only), swatch click (input and change), eyedropper and the `value` setter (input and change) and form reset (input only). `atlas:change` is the commit, not only a release. The `source` string is always in the detail (`pointer`, `keyboard`, `hex`, `swatch`, `eyedropper`, `api`, `reset`) but neither spec, contract nor docs list them. Fix the hint and add a note or an events note with the timing and the source list; the contract `events[].detail` already names `{value, rgb, hsv, source}`.

### F7 (low-medium, examples and coverage): five documented variants and states have no example, so the live page, axe gate and visual baselines never render them

The spec has two examples (Canonical, With opacity). `data-size` sm/md/lg, `data-variant="flat"`, `data-readonly`, `data-disabled` and `data-invalid` are all in `variants`/`states`/docs but none appears in any example. Add examples for: Sizes (sm, md, lg), flat, Disabled and read-only, Invalid with a message (`data-invalid` plus `aria-describedby` pointing at an error, which also exercises the describedby propagation to the thumbs and the hex field), and a swatch-name example. The canonical example already shows named swatches; the states example is the one that would catch F3 and F12.

### F8 (low, contract/a11y): the group's accessible name is not required, `a11y.name.from` says text, and `aria-labelledby` is missing from the props

The contract has `aria-label` in `props` but `requiredAttrs: []`, `a11y.name.from: ["text"]` and no `aria-labelledby`; the enhancer sets `role="group"` when the author omits a role, so a root without `aria-label` (or `aria-labelledby`) becomes an unnamed group, while the docs' Do says "Give the group an accessible name". This is the same contract-builder gap recorded for calendar F5: derive `requiredAttrs` and `name.from` from the role (group means an author-supplied name, not text content) and carry `aria-labelledby` into the props for the core and four native contracts. Optionally seed the three thumb labels from the group's name.

### F9 (low, API docs): undocumented attributes read by the enhancer, including all 11 localisation keys

`const name = (native && native.name) || a('name') || ''` reads `data-atlas-name`, which appears in no `api.attributes` entry, contract prop or doc; and the 11 `data-atlas-label-*` keys the enhancer reads via `label$2` — `area`, `area-text`, `hue`, `hue-text`, `alpha`, `alpha-text`, `hex`, `eyedropper`, `invalid`, `presets`, `picked` — are listed nowhere, while copy-button, toast, tour and others name theirs in `api.attributes`. Fix: add the label keys (and `data-atlas-name`, or drop that fallback) to the spec `api.attributes`, the contract props and the generated docs, and note the `{s}`, `{v}`, `{h}`, `{a}` and `{hex}` placeholders in `a11y.notes`.

### F10 (low, anatomy): the JS-built structural parts and the error/hidden nodes are missing from the anatomy

The anatomy lists root, input, area, thumb, hue, alpha, preview, hex and swatch, but the enhancer and CSS also create and style `.atlas-color-picker__row`, `__channels`, `__fields`, `__label`, `__eyedropper`, `__swatches`, the hidden input and `.atlas-field__error`. All are in the class registry. Same gap recorded for checkbox F7; add them with `required: false` and their `el` (`div`, `label`, `button`, `input`, `p`), and note the hidden input carries the `name` after enhancement.

### F11 (low, docs and Do/Don't): the default size is unstated and the Don't recommends a "swatches" component that does not exist

`data-size` lists sm / md / lg, but section 102 only defines `[data-size="sm"]` and `[data-size="lg"]`; the base rule is md (area 160px, rail 12px, thumb 24px, preview 40px) and nothing says so. Add "Without data-size the picker is md" to `ai.usageHints`. The Don't "Use it for choosing from a short fixed list of colours (use radio-group or swatches)" points at "swatches", which exists only inside this picker; say radio-group (or a list of buttons). The Do/Don't also do not name the API that satisfies the Do ("Offer preset swatches" is `data-atlas-swatches`); rewrite the pair around the real attributes, as checkbox F8 asked for its own.

### F12 (low, accessibility/forced colors and read-only): the spectrum disappears under forced colors, and read-only swatches still highlight on hover

The forced-colors block in section 125 covers checkbox, radio, switch and table rows but not the picker. In forced-colors the hue, alpha and area backgrounds and the swatch fills are dropped, leaving the area and rails as empty boxes with only the thumbs outlined; the hex field still works but the spectrums are unusable and give no frame to aim at. Add a forced-colors rule that gives `.atlas-color-picker__area`, `__hue`, `__alpha` and `__swatch` a visible `CanvasText` border (or hide the spectrum and keep the hex field plus swatches) and say in `a11y.notes` that the hex field is the operable path when the spectrum is dropped. Also, in read-only the swatches get `aria-disabled="true"` but not `disabled`, so `.atlas-color-picker__swatch:hover:not(:disabled)` still changes the border on hover while the click does nothing; add `[aria-disabled="true"]` to the hover exclusion.
