# Atlas Design: component review notes (40)

Entry for tag-input (40 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `a5b9e18` (code at 1.67.8; the
four commits since the release touched `_core/docs` only). Its findings are all open: this pass ran while
the MacBook is off for the macOS reinstall (the Mac is not connected), and every fix below needs
`node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts, the native contracts and the docs,
which the GitHub API route cannot do. The automation state carries cursor 40; next: text-field (41 of
116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it.

Resolution: applied in Atlas Design 1.80.0 (commit `9b203bca`). All findings F1-F18 are fixed; the component layer adds 16 tokens and parts that share one colour reuse the token that carries it (the chip outline and highlighted option outline read the field outline, the disabled chip fill reads the field fill, the suggestion outline and the disabled chip outline share one token, and the highlighted option fill reads the hover token), because the build keeps one token per value in a component.

CI for `a5b9e18` verified this run: workflow run 51716615355, job `ci` concluded success at
2026-12-25T03:29:52Z; the `visual` job is `continue-on-error: true` and failed on its known
Linux-vs-macOS fonts only (it does not fail the workflow).

## 40. tag-input (reviewed 25 Dec 2026)

Source read at main `a5b9e18` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/tag-input.json` (blob `f24f6b9`), CSS section 85 in `_core/atlas.css` (lines
10241-10324; component tokens at 1506-1508), JS enhancer `_core/src/054-tag-input.js` with the shared
helpers `004-helper-live-region.js`, `006-helper-position.js` and `007-shared-helpers-for-forms.js`
(`jsEnhancer: "tag-input"`, `js: "progressive"`), `_core/component-tokens.json` (`tag-input`, 3 tokens),
the class registry in `_core/atlas.data.js` (all seven classes plus `__text` and `__empty`), and the four
native contracts `_external/platforms/{flutter,kotlin,react-native,swift}/contracts/tag-input.json`.

Present and correct: spec, CSS section 85, core contract, four native contracts, class registry and three
examples all exist. The spec's 44-token list equals the 44 `--atlas-*` names section 85 references,
checked programmatically (none missing, none unused). No raw colours (only the `transparent` keyword,
the clear-outline trick) and no `!important`. RTL is handled properly in this component: logic properties
throughout, the JS arrow-key direction test (`isRtl`) and `place()` are direction-aware, so no `--_dir`
multiplier is needed here. The JS enhancer is substantial and mostly accurate: per-chip `Remove {value}`
buttons (not tab stops, reached with the inline-start arrow), polite `aria-live` announcements for add,
remove and rejection, `aria-activedescendant` combobox popup with listbox/option roles, `aria-invalid`
linked to a `.atlas-field__error` message via `aria-describedby`, one hidden input per chip under
`data-atlas-name`, form reset handling, paste splitting, `atlas:beforeadd` cancelable, validation for
email/pattern/max/max-length/allow-custom, and 44px coarse-pointer remove targets implemented (not just
documented) through the `@media (pointer: coarse)` rule. Contrast passes in both themes at rest: label
and chip text `text.primary` 16.93:1 light / 16.93:1 dark on the surface, 14.42:1 / 19.70:1 on the sunken
chip, placeholder 6.85:1 / 9.67:1, chip and option outline `border.strong` 3.96:1 / 11.25:1 on the sunken
chip (4.65:1 / 7.49:1 on surface-raised), option selected on `bg.hover` 14.42:1 / 13.11:1, focus ring
`border.focus` 7.55:1 light / 9.35:1 dark on the surface and 6.43:1 / 10.88:1 on the sunken surface,
invalid outline `action.danger.bg` 4.85:1 / 7.05:1 on the surface. Reduced motion is handled by the global
duration-token switch.

### F1 (medium, CSS state cascade): disabled and read-only controls keep the invalid inset ring

`.atlas-tag-input:has(.atlas-tag-input__input[aria-invalid="true"])` sets both `border-color` and
`box-shadow: inset 0 0 0 ... action-danger-bg`. The disabled and read-only rules come later with the same
specificity (0,3,0) and override `border-color` and `background`, but never touch `box-shadow`. A disabled
or read-only field that is also `aria-invalid` therefore paints a 1px red inner ring over the disabled or
sunken fill while its border shows the disabled/sunken colour. Fix: scope the invalid rule to enabled,
editable inputs or clear the shadow in both later rules:

```css
.atlas-tag-input:has(.atlas-tag-input__input[aria-invalid="true"]:not(:disabled, [readonly])) { ... }
```
(and keep the invalid cue off disabled/readonly controls, matching switch F1's rule for tone/disabled).

Status: fixed in 1.80.0 (9b203bca). The invalid rule scopes to `.atlas-tag-input__input[aria-invalid="true"]:not(:disabled, [readonly])`, so a disabled or read-only control keeps its own border and fill.
### F2 (medium, semantic roles and forced colors): invalid uses the danger button fill and an inset border-width shadow, and vanishes in high contrast

`.atlas-tag-input:has(...[aria-invalid="true"])` uses `--atlas-color-action-danger-bg` (the danger
**button fill**) and `--atlas-border-default` (a border width) as a `box-shadow` spread; checkbox,
radio-group, select, text-field and switch all use `--atlas-color-border-danger` for an invalid outline,
and there is no component token for the invalid state. Section 125 has no tag-input rule in
`@media (forced-colors: active)`, so in Windows High Contrast the invalid border and its shadow flatten to
the system border colour and the only invalid cue left is the error text (which only exists when the JS or
the author adds one). Fix: add component tokens (see F5) `invalid` → `{color.border.danger}` (same colour
today) and `invalid-bg` if needed, use `border-color: var(--atlas-component-tag-input-root-invalid)`, draw
the 2px cue with a real outline/box-shadow token rather than `--atlas-border-default`, and add a
forced-colors rule (for example a `Highlight` outline on the root when the input is invalid, coexisting
with the focus ring and the selected-option border).

Status: fixed in 1.80.0 (9b203bca). The invalid cue is a real 2px outline in the new `root.invalid` token (`color.border.danger`), and a forced-colors block paints the invalid outline CanvasText and the chips CanvasText/GrayText so High Contrast keeps a cue.
### F3 (medium, accessibility contrast and disabled/read-only states): disabled chips lose their outline and fill, and read-only boundary contrast falls under 3:1

- `.atlas-tag-input:has(.atlas-tag-input__input:disabled) .atlas-tag-input__chip` sets
  `border-color: var(--atlas-color-border-subtle); background: transparent; color: text.secondary`.
  `border.subtle` equals `bg.disabled` in both themes (neutral.100 light, neutral.700 dark), measured
  **1.00:1** each: the disabled chip has no visible boundary at all, and because its fill is transparent
  it also loses the chip shape. Its text stays at `text.secondary` (11.17:1 light, 8.13:1 dark) rather
  than the disabled text colour the input uses.
- The root's disabled border is `border.subtle` on `bg.disabled`, also 1.00:1: the disabled control's
  boundary is invisible in both themes.
- The read-only root uses `bg.surface-sunken` with `border.default`: the border reads 1.15:1 light /
  2.87:1 dark against its own fill (under the 3:1 of 1.4.11), and background difference from the
  canvas is about 1.05 light.

Fix: give the chip its own disabled tokens in `_core/component-tokens.json` (a visible edge such as
`border.default` or a dedicated disabled outline, `text-disabled` text, a discernible fill), map them
through component tokens (F5), and raise the read-only boundary to a visible role (for example
`border.default` on the surface in light and `border.strong` or a sunken-plus-border pair that clears
3:1) — re-check both themes programmatically.

Status: fixed in 1.80.0 (9b203bca). Disabled chips keep a visible edge (`chip.border-disabled`, border.default), the field fill as their background and disabled ink; the read-only outline reads `root.border-readonly` (border.strong) at 3.96:1 light and 11.25:1 dark against the read-only fill.
### F4 (medium, typography and sizes): heading roles on a form label, size line-heights left behind, and the sm control grows past its height

- `.atlas-tag-input` uses `--atlas-typography-heading-h6-size` / `-leading` (14/22) for the field text and
  the suggestion list — the same heading-role misuse recorded for switch F5, radio-group F2 and checkbox
  F5.
- `[data-size="sm"]` changes `font-size` to `body-small` (12px) but leaves the root line-height at 22px,
  and `[data-size="lg"]` sets `heading-h5-size` (16px) while heading-h5's leading is 24px (the root
  stays at 22px).
- `.atlas-tag-input__input` sets `line-height: var(--atlas-typography-quote-leading)` (28px — the
  display quote role). At `sm` the input's `min-block-size` is `calc(32px - 4px - 2px) = 26px`, so the
  28px line box wins and the sm control renders **34px tall instead of 32px** (28 + 4 padding + 2
  border); md is unaffected (34px min-block).

Fix: use body roles for all three sizes (body-base 14/22 for md, body-small 12/18 for sm, body-large
16/24 or an approved 16px body role for lg), set the input to `body-base` size/leading (or the size's
leading), drop `--atlas-typography-heading-h6-size`, `-leading`, `--atlas-typography-heading-h5-size` and
`--atlas-typography-quote-leading` from the spec `tokens` list, add the body roles used, and re-prove the
three control heights (32 / 40 / 48).

Status: fixed in 1.80.0 (9b203bca). The field and suggestion text use body-base, sm body-small with its leading, lg body-large with its leading, and the input takes the root leading, so the sm control renders at 32px; the spec token list swaps the heading and quote roles for the body roles.
### F5 (medium, component token layer): only three tokens exist, so the chips, remove button, suggestions and every state bypass the component layer

`_core/component-tokens.json` holds only `tag-input.root.{bg,text,border}`. Section 85 draws the hover
border, invalid border, disabled and read-only fills/borders, chip fill/outline/text, remove hover/active/
disabled, suggestion fill/outline/shadow and selected option straight from semantic roles. So the core
contract's token list and all four native contracts expose none of them, overriding the three component
tokens cannot restyle any inner part or state, and the invalid/hover roles follow unrelated semantic
tokens (F2). This is the same systemic gap recorded for switch F4 and radio-group F3. Add, under
`tag-input` in `_core/component-tokens.json` and mirrored into the generated CSS block:

- `root.border-hover` → `{color.border.strong}`, `root.invalid` → `{color.border.danger}`,
  `root.bg-disabled` → `{color.bg.disabled}`, `root.border-disabled` → `{color.border.subtle}` (or the F3
  replacement), `root.bg-readonly` → `{color.bg.input-readonly}`, `root.border-readonly` →
  `{color.border.default}`
- `chip.bg` → `{color.bg.surface.sunken}`, `chip.border` → `{color.border.strong}`,
  `chip.text` → `{color.text.primary}`, plus the disabled chip trio from F3
- `remove.text` → `{color.text.primary}` (or inherit), `remove.bg-hover` → `{color.bg.hover}`,
  `remove.bg-active` → `{color.bg.active}`, `remove.text-disabled` → `{color.text.disabled}`
- `suggestions.bg` → `{color.bg.surface.raised}`, `suggestions.border` → `{color.border.default}`,
  `suggestions.text` → `{color.text.primary}`, `option.selected-bg` → `{color.bg.hover}`,
  `option.selected-border` → `{color.border.strong}`, `empty.text` → `{color.text.secondary}`

Use them in section 85, update the spec `tokens` list, and rebuild so the core contract, docs and the four
native contracts carry them. One sweep across section 3's `--atlas-component-*` block and
`_core/platforms-native.mjs` can carry this with the other form-family fixes.

Status: fixed in 1.80.0 (9b203bca). New component tokens root.border-hover, root.invalid, root.bg-disabled, root.border-disabled, root.bg-readonly, root.border-readonly, chip.bg, chip.border-disabled, chip.text-disabled, remove.bg-hover, remove.bg-active, suggestions.bg and empty.text, with shared colours reading the one token that carries them; the CSS uses them and the spec list follows.
### F6 (medium, progressive enhancement claim vs examples): without JavaScript the canonical example neither shows nor submits the list

The contract note and the JS header both say the input is a progressive enhancement whose no-JS fallback
is a comma-separated list. But the canonical example puts the chips only in `data-atlas-value` and
`data-atlas-name` on the wrapper, and leaves the `<input id="ti1" type="text">` with **no `name` and no
`value`**. With JS off nothing renders the two addresses and no field submits them; with JS on the script
removes the input's `name` and clears its `value` at init, so putting them in the markup costs nothing.
Fix the canonical example to a true fallback:

```html
<input class="atlas-tag-input__input" id="ti1" name="to" type="text" value="ana@example.com, bo@example.com">
```

(keeping `data-atlas-name` and `data-atlas-value` on the wrapper is then optional), update the a11y note
to say the fallback needs `name` and a comma list in `value`, and add a usage hint saying so.

Status: fixed in 1.80.0 (9b203bca). The canonical example gives the input name="to" and value="ana@example.com, bo@example.com" so the no-JS copy shows and submits the list; the a11y notes and a usage hint say the fallback needs name and a comma list, and the other examples carry name and value too.
### F7 (low, anatomy and contracts): two styled, documented-by-registry classes are missing from the anatomy

Section 85 styles `.atlas-tag-input__text` (the chip's label span) and `.atlas-tag-input__empty` (the
"No suggestions" row, `role="presentation"`), and both are in the class registry, but neither is an
anatomy part: the spec, contract and four native contracts list only chips, chip, remove, input,
suggestions and option. Add `text` (`.atlas-tag-input__text`, span, built by JS) and `empty`
(`.atlas-tag-input__empty`, li, built by JS) to `anatomy`; rebuild so docs and contracts print them.

Status: fixed in 1.80.0 (9b203bca). Anatomy adds `text` and `empty`, so the contract, docs and the four native contracts list them.
### F8 (low, docs wording): the states list prints bare selectors and omits focus and the option states

Spec `states[].how` is `input[aria-invalid="true"]`, `input:disabled`, `input[readonly]`, `[data-empty]`,
`[aria-selected="true"]`, so the docs and contract print them as raw selectors (show-more F4, count F6,
switch F8). Rewrite as prose, and add the states the CSS really has:

- invalid: `aria-invalid="true" on the input: the control border turns to the danger colour and thickens; pair it with a .atlas-field__error message`
- disabled: `:disabled on the input: the fill flattens to the disabled colour, chips and remove buttons dim and nothing can be added or removed`
- read only: `readonly on the input: the fill turns to the input-readonly surface, the cursor is default and chips cannot be changed`
- empty: `[data-empty] on the wrapper (set by JS when no chips remain): the placeholder shows again`
- highlighted suggestion: `aria-selected="true" on the active option: the option takes the hover fill and a strong outline`
- hover: `.atlas-tag-input:hover:not(:has(:disabled, [readonly])): a stronger outline on an enabled, editable control`
- focus: `:focus-visible on the input: the shared focus ring on the wrapper; on a remove button: the ring moves to the button`

Status: fixed in 1.80.0 (9b203bca). States read as prose: invalid, disabled, read only, empty, highlighted suggestion, hover and focus.
### F9 (low, examples): no size example and no state examples

Only three examples exist (Canonical, Suggestions, List only, maximum three). `data-size` sm/md/lg in
`variants` has no example at all, and none of invalid (with a `.atlas-field__error` and
`aria-describedby`), disabled, read only, empty, or a highlighted suggestion appears in any example, so
the states, sizes and error wiring are never exercised on the page. Add a size row example (sm and lg side
by side) and one state example block (an invalid field with error text, a disabled field with pre-filled
chips, a read-only field) plus a suggestions example shown open or described; rebuild so the docs preview
and contract carry them.

Status: fixed in 1.80.0 (9b203bca). New Sizes (sm and lg) and Invalid, disabled and read only examples exercise the variants, the states and the error wiring.
### F10 (low, keyboard and usage accuracy): the keyboard table is thinner and partly wrong about the code

Checked against `054-tag-input.js`:

- "ArrowDown, ArrowUp: Open suggestions, move the highlight" — only **ArrowDown** opens the popup;
  ArrowUp moves the highlight only while it is already open.
- "Enter, comma: Add the typed value as a chip" — Enter with a highlighted suggestion picks the
  suggestion instead; a configured `data-atlas-delimiters` replaces the comma; Enter with an empty
  input does nothing.
- Chips implement **Home** (first chip) and **End** (back to the input), and **Tab** closes the
  suggestions, none of them listed.
- "reachable with ArrowLeft from the input" in `a11y.notes` should say the inline-start arrow: the JS
  flips it to ArrowRight in RTL.
- Paste containing a delimiter, newline or semicolon splits into chips, undocumented.

Rewrite those rows in the spec `keyboard` and notes.

Status: fixed in 1.80.0 (9b203bca). The keyboard table matches the code: Enter or the delimiter adds (Enter picks a highlighted suggestion first, the delimiter follows data-atlas-delimiters), Backspace removes the last chip, the inline-start arrow reaches the chips, arrows move between chips, Home and End, Delete and Backspace, ArrowDown opens and ArrowUp moves, Tab closes, Escape closes; paste splitting is a usage hint.
### F11 (low, API documentation): several real hooks and all user-facing strings are undocumented

The contract API lists 12 `data-atlas-*` attributes, but the JS also reads:

- `data-atlas-label-<key>` on the control or an ancestor for every visible string: `selected`,
  `suggestions`, `remove`, `added`, `removed`, `duplicate`, `max`, `too-long`, `invalid-email`,
  `invalid`, `not-listed`, `no-suggestions` — the only localisation path, used by `label$2()`, and
  nothing in the spec, docs or contracts mentions it;
- a `<datalist>` referenced by the input's `list` attribute, merged into the suggestions;
- `data-size` on the wrapper (in `variants` but not in `api.attributes`);
- `data-atlas-add-on-blur` is a presence flag: any value, including `"false"`, turns it on;
- `atlas:invalid` reason is only ever `'duplicate'` or `'rule'` (not the specific rule).

The JS header comment also promises `-min` ("required count message uses native required"); the code
never reads `data-atlas-min`. Add these to `api.attributes` / `ai.usageHints` / `events` and delete the
`-min` line.

Status: fixed in 1.80.0 (9b203bca). api.attributes documents the data-atlas-label-<key> hooks, the datalist merge, data-size, add-on-blur as a presence flag, the delimiter default and the enum and numeric types; the header comment drops the `-min` promise; a usage hint names the API methods.
### F12 (low, contract prop types): flag and enum attributes are typed as plain strings

`_core/contracts/tag-input.json` `props`: `data-atlas-add-on-blur` is `"type": "string"` though it is a
boolean flag; `data-atlas-type` should be an enum (`text`, `email`); `data-atlas-duplicates` an enum
(`reject`, `ignore`, `allow`, default reject); `data-atlas-max` and `data-atlas-max-length` are numeric
strings; `data-atlas-delimiters` should note the default `,`. Fix the spec API typing and rebuild.

Status: fixed in 1.80.0 (9b203bca). The api entries carry their types (type=text|email, duplicates=reject|ignore|allow, max and max-length numeric), so the contract props follow.
### F13 (low, docs: Do's, Don'ts and usage hints): thin, and the Don't contradicts the example

`doDont` is two items each, and the other docs are stale. The Don't says "Use it for a fixed set of
options (checkbox group or combobox)", yet the component's own third example, "List only, maximum
three", is a fixed set of four suggestions with `data-atlas-allow-custom="false"` — exactly that use.
(Combobox also picks one value, not a set.) Expand in the house style:

- do: "Say in a hint which key adds a value (Enter or the delimiter)"; "Keep the per-chip remove
  button and name it (the component does this for you)"; "Show a message when a value is refused and link
  it with aria-describedby"; "Use data-atlas-allow-custom=\"false\" with data-atlas-suggestions for a
  closed list of several values"
- dont: "Use it for a single choice (select, combobox) or a handful of binary options (checkbox group)";
  "Hide the error: it is how the user knows a value was refused"; "Silently accept values the system
  cannot store"
- `ai.usageHints` add: "data-size (sm, md, lg) goes on the .atlas-tag-input wrapper"; "Every visible
  string can be overridden with data-atlas-label-<key> on the control or an ancestor"; "data-atlas-max,
  -max-length, -pattern and -type validate before a chip is added; a refusal fires atlas:invalid and
  sets the error text"; "Values submit as one hidden input per chip under data-atlas-name (or the input's
  own name)"; "Read or change values with el.atlasTagInput.values, .add(v), .remove(v), .clear()".

Status: fixed in 1.80.0 (9b203bca). Do's cover the hint, the remove button, the message and the closed list with allow-custom=false; Don'ts cover single choice and binary sets, hiding the error and silently accepting values; the usage hints cover data-size, labels, validation, paste, the API and the fallback.
### F14 (low, accessibility metadata and notes): missing notes for localisation, the JS-created error, the list and RTL

`a11y.notes` has four good lines. Add: "All user-facing strings can be localised with
`data-atlas-label-<key>` on the control or an ancestor"; "When the control is not inside a `.atlas-field`,
the script creates its own `.atlas-field__error` paragraph after the wrapper and links it with
aria-describedby"; "The chips list is a `<ul>` with `display: contents` in CSS: check in WebKit/VoiceOver that
list semantics survive (or add an explicit role) before relying on it"; "In RTL the inline-start arrow
(ArrowRight) moves focus from the input to the last chip and the chip arrows mirror". Also state in
`a11y.aria` that `aria-current` is not used and nothing else is missing — the 8-name list matches the
script exactly.

Status: fixed in 1.80.0 (9b203bca). The notes add localisation, the script-made error paragraph, the display-contents list caveat, RTL arrows and that aria-current is unused with the aria list matching the script.
### F15 (low, JS behaviour): small API and teardown inconsistencies

- Duplicate detection is case-insensitive (`has()` lowercases) but `remove(value)` matches exactly
  (`x === v`), so `atlasTagInput.remove('Ana@example.com')` cannot remove `ana@example.com`.
- Initial values with the default `duplicates="reject"` are silently dropped from `data-atlas-value`
  or the input, with no error or `atlas:invalid` event.
- `input.setAttribute('autocomplete', 'off')` is unconditional; an author's `autocomplete="email"` is
  lost.
- Teardown restores `input.value` and placeholder but not the removed `name` attribute and leaves
  `aria-describedby` pointing at a removed error paragraph.
- `setError('')` removes `aria-invalid="true"` even when the author set it, not only when the script
  did.
- Clicking a chip's text (not the wrapper background and not the remove button) does not move focus to
  the input: the pointerdown handler only checks `e.target === el || e.target === list`.

These are small; fix in the same build pass as the CSS fixes.

Status: fixed in 1.80.0 (9b203bca). remove() matches case-insensitively like duplicate detection; initial duplicates that are dropped raise the error text and atlas:invalid; an author autocomplete is preserved; teardown restores name and autocomplete and drops the script's own aria-describedby; setError removes aria-invalid only when the script set it; a chip body or text click focuses the input.
### F16 (low, semantic tokens / raw values): raw rem lengths in section 85

Section 85 uses `flex: 1 1 6rem`, `min-inline-size: 4rem`, the suggestions fallback
`min-inline-size: var(--_w, 8rem)`, `max-block-size: min(var(--_max-block, 100dvh), 14rem)` and the
`--_h` fallback `2.5rem` in the input's `min-block-size` calc. The fallbacks are never used because the
root always sets `--_h` and the JS sets `--_w`, `--_max-block`; remove the dead defaults and add semantic
tokens (or record an explicit exemption) for the input's basis, minimum and the suggestion list's max
height, the same gap recorded for date-range and datetime `9rem`.

Status: fixed in 1.80.0 (9b203bca). The raw lengths read density tokens (px96 basis, px64 minimum, px128 fallback width, px128 + px96 height cap) and the dead `--_h`, `--_w` and `--_max-block` fallbacks are gone.
### F17 (low, native contracts): the combobox mapping cannot take free text, and the chips are unmapped

The four generated native contracts mirror the core contract (same 5 states as raw selectors, the 8-name
`a11y.aria` collapsed to `"aria": {}`, only the 3 current component tokens) and their `role` rows are
wrong for this component:

- combobox → Flutter `DropdownButtonFormField`, Kotlin `Role.DropdownList`, React Native
  `accessibilityRole="combobox" where supported or button plus label`, Swift `Picker or Menu with
  .isButton`: a picker or dropdown cannot accept free-form typing, which is the whole component.
- listbox/option/list/listitem have generic placeholder rows; nothing maps the chips, the per-chip
  remove buttons, the hidden inputs, validation or the live announcements.

Add a per-component native override in `_core/platforms-native.mjs` describing the real shape (an editable
text field with a label, a wrapped row of removable chips as buttons, and the suggestion list popup),
then rebuild the four contracts.

Status: fixed in 1.80.0 (9b203bca). A tag-input entry in `COMPONENT_ROLE_MAP` describes the editable field with removable chips and the suggestion list on all four platforms; the four native contracts are rebuilt.
### F18 (low, token role): the 24px floor uses an icon size token

`.atlas-tag-input__chip { min-block-size: var(--atlas-size-icon-lg); }` and
`.atlas-tag-input__remove { inline-size/block-size: var(--atlas-size-icon-lg); }` hold the 24px pointers
floor with an icon role. `--atlas-size-target-min` is the same 1.5rem: use it for the chip/remove floor
(show-more F2, footer F2, switch F5, split-button F12) and swap it into the spec `tokens` list.

Status: fixed in 1.80.0 (9b203bca). The chip and remove floors read `--atlas-size-target-min`, and the spec token list swaps icon-lg out.

## Systemic notes from this pass

- `color.border.strong` equals `color.border.input` in both standard themes (neutral.500 light,
  neutral.300 dark): the tag-input root hover rule (F5 `root.border-hover`), the focused-remove border and
  the chip/option outline share this equality; the hover change is invisible until the hover token
  differs.
- Form-family component token layer: tag-input F5 joins switch F4 and radio-group F3 — one sweep across
  section 3's `--atlas-component-*` block, `_core/component-tokens.json` and `_core/platforms-native.mjs`.
- Heading-h6 as a body label role: tag-input F4 joins switch F5, radio-group F2 and checkbox F5.
- Raw rem lengths in field controls (6rem, 4rem, 8rem, 14rem): tag-input F16 joins date-range and
  datetime.
- Disabled/low-contrast boundary pairs (`border.subtle` equal to `bg.disabled`) recur in this family
  (switch F4 too); one decision on a disabled boundary role serves all of them.
- Positive: RTL arrow-key handling and popup placement are done here with `isRtl()` and `place()`; this is
  the reference pattern for the direction-multiplier note from switch F2.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). `a5b9e18` verified this run: workflow run 51716615355, job `ci` success
completed 2026-12-25T03:29:52Z; job `visual` informational failure on Linux fonts only. Findings stay open
until applied, built, proved and their CI is green.
