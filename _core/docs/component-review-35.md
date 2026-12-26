# Atlas Design: component review notes (35)

Entry for segmented-control (35 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `e88c4bd` (docs only; the code reviewed is 1.67.8 at `d8ca820`). Its findings are all open: the review ran while the MacBook is off for the macOS reinstall (the Mac is not connected), and every fix below needs `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts, the native contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 35; next: select (36 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `e88c4bd` (review 34, search-field) is verified: workflow run 51698248742 concluded success at 2026-12-25T01:06:15Z (job `ci` success; job `visual` is `continue-on-error: true` and reported the known Linux-vs-macOS font difference, 14 of 22 routes over the 2% threshold).

Resolution: applied in Atlas Design 1.75.0 (commit `e88a5ef6`, tag `v1.75.0`). All findings F1-F15 are fixed; the visual baseline route for segmented-control was added.

## 35. segmented-control (reviewed 25 Dec 2026)

Source read at main `e88c4bd` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/segmented-control.json`, CSS section 25 in `_core/atlas.css` (plus the focus rule in section 7 and the overrides block in section 125), the JS enhancer (none: `jsEnhancer: null`, `js: "none"`, no section in `_core/atlas.js` and no module in `_core/src/`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, `_core/build.mjs`, `_core/platforms-native.mjs`, and the four native contracts `_external/platforms/{flutter,swift,react-native,kotlin}/contracts/segmented-control.json`.

Present and correct: the spec, CSS section 25, the core contract, the four native contracts, the generated docs, and the class registry (`.atlas-segmented`, `.atlas-segmented__legend`, `__item`, `__input`, `__label`) all exist, and the component is CSS-only by design (native `fieldset` + `input[type=radio]`, keyboard and roving by the browser). The spec's 30-token list equals the 30 `--atlas-*` tokens section 25 references (checked programmatically; none missing, none unused); custom properties are the three component tokens plus local `--_h`. No raw colours or spacing: the only literal in the section is `0px` inside the `min(0px, …)` clamp on the input's block inset. The three sizes ride `--atlas-size-control-sm|md|lg` (density-aware), `data-block` makes the group a full-width flex row, and the label text uses `label.text` (`text.primary` on the track `bg.surface`: 16.93:1 light and dark). Checked text is `action.primary.text` on `action.primary.bg` (7.55:1 light, 10.88:1 dark); hover on the unchecked track is `text.primary` on `bg.hover` (14.42:1 light, 13.11:1 dark); disabled text is `text.disabled` on `bg.disabled` (8.13:1 light, 3.24:1 dark, against the 3:1 the build asks of disabled pairs); the track outline is `border.input` on `bg.surface` (4.65:1 light, 9.67:1 dark). The input is `opacity: 0` (not `display: none`) and absolutely covers the item, so the hit area is the whole segment; a pointer-coarse block exists and raises the label to the 44px tap target; RTL works through logical properties and `inset: 0`; reduced motion removes the transition; `:has()` is inside the documented browser floor (Chrome 125, Firefox 125, Safari 17). Every example's ids resolve (`sg-i-err` is referenced by the fieldset's `aria-describedby`), the examples carry no bracketed placeholders, and the contract's single example is the Canonical one by design (`examples.slice(0, 1)`).


Status: fixed in 1.75.0 (e88a5ef6). The forced-colors block in section 125 paints the checked and disabled-checked segment with system colours, drops the inset bar and keeps the focus outline visible.

### F1 (medium, accessibility): the selected segment disappears in forced-colors (Windows High Contrast)

Section 125 opts checkbox, radio-group and switch checked states into forced-colors with `forced-color-adjust: none; background: Highlight; border-color: Highlight; color: HighlightText;`. Segmented-control is not in that list. In forced-colors mode the checked label's `background: var(--atlas-color-action-primary-bg)` and `color: var(--atlas-color-action-primary-text)` are both forced to system colours, so a checked segment renders like every unchecked one: the whole visual selection is lost for High Contrast users (the hidden radio still tells assistive tech). Fix: add `.atlas-segmented__input:checked + .atlas-segmented__label` to the forced-colors block in section 125 with the same four declarations (and check the disabled checked pair there too).


Status: fixed in 1.75.0 (e88a5ef6). The coarse-pointer rule sets min-inline-size to --atlas-size-tap-target alongside min-block-size.

### F2 (medium, accessibility): "44px on coarse pointers" is not met in the inline direction

`a11y.minTarget` and the contract say "24px (44px on coarse pointers)". The coarse rule is:

```css
@media (pointer: coarse) { .atlas-segmented__label { min-block-size: var(--atlas-size-tap-target); } .atlas-segmented__input { inset-block: 0; } }
```

It raises only the block size. The label's `min-inline-size` stays `var(--atlas-size-icon-lg)` (24px), so a one- or two-character segment ("Day", "Grid") with `padding-inline: var(--atlas-density-control-padding-x)` can stay narrower than 44px on a touch screen. Fix: add `min-inline-size: var(--atlas-size-tap-target);` to the label in the coarse rule (or lower the claim in `minTarget` to what the CSS enforces).


Status: fixed in 1.75.0 (e88a5ef6). The 24px floors use --atlas-size-target-min and the spec token list swaps icon-lg for target-min.

### F3 (low, semantic tokens): the minimum pointer target is expressed with an icon size role

Two rules hold the 24px minimum with `--atlas-size-icon-lg`:

- `.atlas-segmented__label { min-inline-size: var(--atlas-size-icon-lg); }`
- the input's hit-area growth `inset-block: calc(min(0px, (var(--_h) - var(--atlas-density-space-px4) - var(--atlas-border-default) * 2 - var(--atlas-size-icon-lg)) / 2));` (it matters at compact density: sm compact control is 24px, the label's `min-block-size` comes to 18px, and the input grows 3px top and bottom to 24px).

The pointer-target role exists at the same value: `--atlas-size-target-min` (1.5rem). Fix: use `var(--atlas-size-target-min)` in both places, and in the spec's `tokens` list swap `--atlas-size-icon-lg` for `--atlas-size-target-min` (no visual change).


Status: fixed in 1.75.0 (e88a5ef6). The checked label gains an inset bottom bar in the primary text colour (border-heavy), cleared on disabled-checked; the comment, states and a11y notes describe the cue.

### F4 (medium, accessibility and docs accuracy): the selected state is colour alone, and the comment claims an underline bar that does not exist

The rule comment reads `/* Selected: primary fill and underline bar, so selection is not colour alone. */`, and `wcag` lists 1.4.1. Section 25 has no `::after`, no `::before` and no `:active` rule: the checked label differs from an unchecked one only by `background`, `color` and `border-color`. radio-group adds a thick ring plus inner dot ("Shape change, not just colour"), choice-card adds a check mark and a thicker border; segmented-control has neither the cue the comment promises nor any other. Fix: either draw the promised bar (for example `box-shadow: inset 0 calc(var(--atlas-border-heavy) * -1) 0 0 var(--atlas-color-action-primary-text);` inside the checked label, token-built) or add a check glyph, or correct the comment and the `wcag` claim; the `:checked` example hint should say what the cue is.


Status: fixed in 1.75.0 (e88a5ef6). WCAG adds 1.3.1, 2.4.7 and 3.3.2; notes cover naming with the legend, no role=radiogroup, the single Tab stop and arrow keys, the selection cue and legend placement.

### F5 (medium, accessibility metadata): the a11y block is one line and misses criteria and naming guidance

`a11y` is `pattern: "Native radio group"`, `roles: ["radio", "group"]`, `wcag: ["1.4.1", "1.4.11", "2.1.1", "2.5.8", "4.1.2"]`, one note ("Inputs stay focusable (opacity 0, not display none)."). Compared with the two neighbours:

- radio-group lists `1.3.1, 1.4.11, 2.1.1, 2.5.8, 3.3.2, 4.1.2` and notes "Do not add role=radiogroup on the fieldset."
- choice-card lists `1.3.1, 1.4.1, 1.4.11, 2.1.1, 2.4.7, 2.5.8, 3.3.2, 4.1.2` and notes the native radio set (one Tab stop, arrows move and select) and that selection is not colour alone.

Fix: add `1.3.1` (the fieldset/legend grouping), `2.4.7` (the focus ring on the label) and `3.3.2` (the legend and the option labels); add notes: "Name the group with its <legend> (visible or atlas-sr-only); the legend slot is optional in the anatomy, so a group without one has no accessible name — do not add role=radiogroup on the fieldset" and "The group is one Tab stop on the checked radio; arrow keys move and select, Space selects the focused radio" and state how selection is conveyed once F4 is settled. These print in the docs Accessibility line and flow to the contract and the four native contracts on rebuild.


Status: fixed in 1.75.0 (e88a5ef6). States are rewritten as selector plus prose (checked, disabled, invalid, hover, focus) and the example is renamed Hover, selected and focus.

### F6 (medium, spec states and docs): the states list omits invalid and hover, and the example title promises "active"

`states` lists only `checked` (`:checked`), `disabled` (`:disabled`) and `focus` (`:focus-visible`). Section 25 also styles:

- hover — `.atlas-segmented__item:hover .atlas-segmented__input:not(:checked, :disabled) + .atlas-segmented__label { background: var(--atlas-color-bg-hover); }`
- invalid — `.atlas-segmented:has(:is([aria-invalid="true"], :user-invalid)) { border-color: … }`, which the "Invalid with a message" example relies on (aria-invalid on the radios, `aria-describedby` on the fieldset).

There is no `:active` rule anywhere in the section, yet the sixth example is titled "Hover, active and focus". Fix: add two states in the selector-first, prose-after convention used by search-field F6 and select:

- `invalid`: `[aria-invalid="true"] on an input, :user-invalid` — the whole control's outline turns danger colour; pair it with the message through `aria-describedby` on the fieldset
- `hover`: `:hover on an unchecked item` — the segment is tinted `bg.hover`; the checked segment keeps its fill

and rename the example to "Hover, selected and focus" (or add an active style if the title is wanted).


Status: fixed in 1.75.0 (e88a5ef6). The focus ring is drawn inside the label edge with outline-offset -border-emphasis; the comment and hint match.

### F7 (low, docs and code comment accuracy): the focus ring is described as inside, but it is drawn at the outer offset

The comment says `/* Own focus ring on the label: the container is tight, so draw it inside. */` and the sixth example's hint says "focus draws an inner ring", but the rule is

```css
.atlas-segmented__input:focus-visible + .atlas-segmented__label { outline: var(--atlas-border-emphasis) solid var(--atlas-color-border-focus); outline-offset: var(--atlas-focus-ring-offset); }
```

`--atlas-focus-ring-offset` is 2px, so a 2px ring sits 2px outside the label edge (4px out): it paints over the track's 2px padding and 1px border, and past the 2px gap into the neighbouring segment, where a later sibling label can paint over it. The contrast of the ring against the track is fine (`border-focus` on `bg.surface`: 7.55:1 light, 9.35:1 dark). Fix: either draw it inside as listbox, menu, tabs and accordion do where the box is tight (`outline-offset: calc(var(--atlas-border-emphasis) * -1);`, inside the label's own border) or correct the comment and the hint text. The redundant `.atlas-segmented__input:focus-visible { outline-color: transparent; }` can stay (the input is `opacity: 0` anyway).


Status: fixed in 1.75.0 (e88a5ef6). New segmented-control.segmented.border-invalid token maps to {color.border.danger} and paints the invalid track outline.

### F8 (low, semantic tokens): the invalid outline uses the destructive-button fill role

`.atlas-segmented:has(:is([aria-invalid="true"], :user-invalid)) { border-color: var(--atlas-color-action-danger-bg); }` paints a border with `color.action.danger.bg` (the solid destructive button fill). The border role is `--atlas-color-border-danger` (4.85:1 light and 7.05:1 dark on `bg.surface`; same value today, danger.500 / danger.300), and text-field keeps a component token mapped to it (`text-field.control.border-invalid`). Fix: use `--atlas-color-border-danger` or add `segmented-control.root.border-invalid` -> `{color.border.danger}` ("Segmented control outline when invalid.") to `_core/component-tokens.json`, use it in the rule and swap it into the spec's `tokens` list. Same systemic sweep as search-field F10 and number-field.


Status: fixed in 1.75.0 (e88a5ef6). The sm label keeps the body-small leading; lg takes the heading-h5 size and leading; token list updated.

### F9 (low, typography and semantic tokens): a spacing token used as a line height, and no `lg` type step

- `.atlas-segmented[data-size="sm"] .atlas-segmented__label { font-size: var(--atlas-typography-body-small-size); line-height: var(--atlas-density-space-px16); }` — a density spacing token (16px) as a line height, and not the body-small leading (18px) the base rule uses. Use a typography leading role, or keep the body-small leading, and keep the spec list in step.
- `data-size="lg"` changes only `--_h` (48px): the label stays body-small 12px/18px in the largest control, while button and toggle-button set `font-size: var(--atlas-typography-heading-h5-size)` at `lg`. Add the same `lg` type step (size and leading) so the three sizes read like the other two button-family components.


Status: fixed in 1.75.0 (e88a5ef6). The legend gets label-medium typography and label.text ink; a visible legend is positioned above the track with a matching root margin; a Visible legend example is added.

### F10 (low, typography and the visible legend): the legend has no label role and is never shown

`.atlas-segmented__legend { padding: 0; margin-block-end: var(--atlas-density-space-px4); }` sets no colour and no typography, so a visible legend inherits body text, where `.atlas-radio-group__legend` sets `color: <component legend text>` plus label-medium size, leading and tracking. All six examples use `<legend class="atlas-sr-only">`, so the visible legend is undocumented and unproven; and the legend sits inside the bordered fieldset that is itself the track (the fieldset carries the border, background and 2px padding), so a visible legend would land inside the control's top edge rather than above it. Fix: give the legend the label-medium role and a legend text token (a new `segmented-control.legend.text` or the existing `label.text`), add a visible-legend example and check how it renders inside the track on the build pass (a note in the usage hints if the legend is meant to be sr-only with an external field label instead).


Status: fixed in 1.75.0 (e88a5ef6). Descriptions read track fill, track outline and segment and legend label text; the part rename to track stays deferred to the next major.

### F11 (low, component-token docs and naming): "segmented control segmented fill", icon wording, and a doubled name

`_core/component-tokens.json` `segmented-control`:

- `segmented.bg.$description` "Segmented control segmented fill." and `segmented.border.$description` "Segmented control segmented outline colour." — the doubled word says nothing.
- `label.text.$description` "Segmented control label text and icon ink." — the boilerplate "and icon ink", though no example, note or anatomy part shows an icon in a segment (the label's `gap: var(--atlas-density-gap-control)` leaves room for one; either document icons or drop the words).
- The part key `segmented` under component `segmented-control` produces `--atlas-component-segmented-control-segmented-bg` (and `-border`): "segmented" twice, and the anatomy has no part named `segmented` (root, legend, item, input, label).

Fix: descriptions "Segmented control track fill.", "Segmented control track outline.", "Segmented control segment label text."; consider renaming the part to `track` when a token rename is allowed (next major), keeping the old names as deprecated aliases in the meantime.


Status: fixed in 1.75.0 (e88a5ef6). Keyboard adds Space, arrow wrap and the single Tab stop on the checked segment.

### F12 (low, keyboard docs): the keyboard table is thinner than its radio-group neighbours

`keyboard` is only `Arrow keys: Move and select` and `Tab: Enter, leave group`. radio-group has `Arrow keys: Move and select (native)` and `Space: Select focused`; choice-card has `Tab: Enter the group on the checked card and leave the group` and `Space: Select the focused card`. Fix: add `Space: Select the focused segment`, say the group is one tab stop that lands on the checked segment (the first when none is checked) and that `Tab` leaves the group, and note the arrows wrap. This flows to accessibility.md and the contract on rebuild.


Status: fixed in 1.75.0 (e88a5ef6). Examples drop the stray space, rename the size legends, disable the checked segment and rename the hover example; Do Do not and usage hints distinguish tabs.

### F13 (low, examples and Do/Don't)

- The "Sizes" example's legends read "Range small" and "Range large" while the options are Day/Week; the wording is left over from range-slider. Rename (for example "Day or week, small" and "Day or week, large").
- No example disables the checked segment: "Full width and disabled" disables the unselected third option, so the `:disabled:checked` rule (`bg-disabled` fill and `border-subtle`) and its 3.24:1 dark pair are never shown. Disable the checked option in that example, or add a second one.
- The "Basic" example has a stray space in `<fieldset class="atlas-segmented" >`.
- `do` is one line ("Use for 2 to 5 short options") and `dont` one line ("Use for multiple selection (button-group + toggle-button)"). Add: Do — "Name the group with a legend that says what is being chosen"; Don't — "Use for more than 5 options or long labels (select, radio-group)" and "Use for switching panels or pages (tabs; tabs' `data-appearance="segmented"` is tab navigation, segmented-control is a form radio group that submits its value)".
- `ai.usageHints` is accurate; add the one-line distinction from tabs["data-appearance=segmented"] there too.


Status: fixed in 1.75.0 (e88a5ef6). platforms-native.mjs maps segmented-control roles per component to the platform segmented control on all four platforms.

### F14 (low, native contracts): the four platform contracts describe a radio group, not the platform's segmented control

The contracts map `roles: ["radio", "group"]` through the role table in `_core/platforms-native.mjs`:

- `radio` -> Flutter "Radio with Semantics(label: …)", Kotlin "Modifier.semantics { role = Role.RadioButton } plus selectable", React Native `accessibilityRole="radio"` plus `accessibilityState` checked, Swift ".isSelected plus native Picker".
- `group` is not a key in the table (it has `radiogroup`, not `group`) and falls to `ROLE_FALLBACK`: Swift "native control role plus .accessibilityLabel and .accessibilityValue", Kotlin "native semantics role plus contentDescription and stateDescription", Flutter "Semantics(label: …, value: …) on the native widget", React Native "accessibilityLabel plus accessibilityRole where a matching role exists".

None names the platform's own segmented control: SwiftUI `Picker` with `.pickerStyle(.segmented)` (UIKit `UISegmentedControl`, `.selectedSegmentIndex`), Compose `SingleChoiceSegmentedButtonRow` with `SegmentedButton`, Flutter `SegmentedButton`, a segmented-control component in React Native. A native builder following the contract builds loose radios. Fix: per-component role mapping (the builder keys roles only by role name today) for `segmented-control` on all four platforms, then rebuild.


Status: fixed in 1.75.0 (e88a5ef6). api.attributes lists the radio and group attributes; the core contract and the four native contracts carry them.

### F15 (low, contract props, shared blocker)

The core contract's `props` holds only `data-size`, `data-block` and `aria-describedby`. Everything the radios carry in the documented examples (`type`, `name`, `value`, `checked`, `disabled`, `aria-invalid`) is dropped by the contract builder's `data-*`/`aria-*`-only filter — the shared blocker already recorded on date-picker F2, combobox F8, calendar F5, copy-button F2 and search-field F8. No new blocker; the segmented-control props flow once that builder pass lands, together with the states and notes from F5, F6 and F12.

## Systemic notes from this pass

- The forced-colors block in section 125 covers only checkbox, radio-group and switch. Sweep every component whose selected/pressed state is a fill colour (segmented-control, toggle-button pressed, tabs pills/segmented, filter-pills, choice-card).
- Pointer-target roles: minimum targets are still held with icon-size tokens in places (`--atlas-size-icon-lg` here); `--atlas-size-target-min` exists at 24px and should be the sweep token.
- The visual baseline route list (`_core/visual.mjs`, 22 routes: overview, canvas, text-field, checkbox, switch, table, data-grid, date-picker, button, select, card, alert, banner, tabs, badge, calendar, dialog, toast, menu, command-palette, navbar, chart-frame) has no segmented-control route, so the selected, invalid and focus looks have no screenshot coverage; add one with the fixes.
- A visible `<legend>` inside a fieldset that is itself the bordered track (F10) is a pattern to check wherever a component root is a drawn fieldset.

Proof: not run this pass in a browser or a build (the MacBook is not connected since the reinstall, and this sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the native contracts and the docs). The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `e88c4bd` verified this run: run 51698248742 success, job `ci` success (completed 01:06:15Z), job `visual` informational failure on Linux fonts only.
