# Atlas Design: component review notes (37)

Entry for slider (37 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `3e97b82` (docs only; the code
reviewed is 1.67.8 at `26db867`). Its findings are all open: this pass ran while the MacBook is off for the
macOS reinstall (the Mac is not connected), and every fix below needs `node _core/build.mjs` to regenerate
`_core/atlas.js`, the contracts, the native contracts and the docs, which the GitHub API route cannot do.
The automation state carries cursor 37; next: split-button (38 of 116). `_core/docs/component-review.md`
still prints cursor 25 until the build pass edits it. The previous pass's commit `3e97b82` (review 36,
select) is verified: workflow run 51704171309 concluded success at 2026-12-25T01:52:09Z (job `ci` success;
job `visual` is `continue-on-error: true` and reported its known Linux-vs-macOS font failure at 01:46:53Z).

Resolution: applied in Atlas Design 1.77.0 (commit `4374d640`). All findings F1-F17 and addenda A1-A4 are fixed; the four native contracts map slider to the platform slider and RangeSlider.

Note (25 Dec 2026, pass 38): a duplicate parallel pass had committed a shorter review 37 at `2d57785`
that overwrote the version at `4d76ede`; this file restores the `4d76ede` text and appends the four
findings that existed only in the shorter copy as the Addenda below.

## 37. slider (reviewed 25 Dec 2026)

Source read at main `3e97b82` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/slider.json`, CSS section 24 in `_core/atlas.css` (plus the field rules in section 12 and
the overrides block in section 125), the JS enhancer (`jsEnhancer: "slider"`, `js: "progressive"`,
`init$11` in `_core/atlas.js`, registered in Atlas.forms), `_core/component-tokens.json` (`slider`, 3
tokens), generated `_core/docs/components.md` and `_core/docs/accessibility.md`, `_core/build.mjs`,
`_core/visual.mjs`, `_core/platforms-native.mjs`, and the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/slider.json`.

Present and correct: the spec, CSS section 24, the core contract, the four native contracts, the generated
docs and the class registry (`.atlas-slider`, `__header`, `__label`, `__output`, `__control`, `__input`,
`__rail`, `__numbers`, `__number`) all exist. The spec's 27-token list equals the 27 `--atlas-*` names
section 24 references, checked programmatically (none missing, none unused); the only literals are `0%`,
`100%` and `50%`. No raw colours. Contrast passes in both themes: label (text.primary on bg.surface)
16.93:1 light and 16.93:1 dark; output (text.secondary on surface) 13.11:1 / 14.42:1; thumb fill
(action.primary.bg on surface) 7.55:1 / 9.35:1; thumb hover 10.23:1 / 12.32:1; thumb active 13.47:1 /
14.55:1; track (border.input on surface) 4.65:1 / 9.67:1; invalid thumb (action.danger.bg on surface)
4.85:1 / 7.05:1; disabled thumb on disabled track 8.13:1 / 3.24:1. High-contrast mode flows through the
semantic tokens the component tokens alias. The JS is a progressive enhancer over the native input: the
native `input type=range` keeps its keyboard, form value and role, the enhancer only paints the fill
(`--_fill`), writes the output and `aria-valuetext`, keeps the dual thumbs from crossing and wires the
numeric inputs. The dual rails and thumbs are logical (`inset-inline`, `inset-block`), the rail is
`aria-hidden="true"` and `pointer-events: none`, each dual input has its own `aria-label` and the group
`aria-labelledby`. Every example id resolves and no bracket placeholder is left. The contract's single
example is the Canonical one by design (`examples.slice(0, 1)`).

### F1 (medium, accessibility and docs accuracy): the thumb is 20px, not the 24px / 32px the metadata claims

`.atlas-slider__input` sets `--_thumb: var(--atlas-size-icon-md)` (1.25rem = **20px**) and
`block-size: max(var(--_thumb), var(--atlas-size-icon-lg))` (24px), and `@media (pointer: coarse)` sets
`--_thumb: var(--atlas-size-icon-lg)` (24px) with `block-size: var(--atlas-size-tap-target)` (44px). No
rule uses a 32px value. `a11y.minTarget` (spec and all four native contracts) says "24px (thumb 24px, 32px
on coarse pointers)": on a fine pointer the drawn thumb is 20px, below the 24px the component claims
(2.5.8) and below range-slider's 28px default; on a coarse pointer the thumb is 24px and only the input
box is 44px, not 32px. Fix in section 24: make the thumb hold the minimum target role in both pointer
modes so the claim and the CSS agree, and match range-slider's coarse hit area:

```css
.atlas-slider__input { --_thumb: var(--atlas-size-target-min); /* 24px, same as icon-lg */ }
@media (pointer: coarse) { .atlas-slider__input { --_thumb: var(--atlas-size-target-min); block-size: var(--atlas-size-tap-target); } }
.atlas-slider__control { min-block-size: var(--atlas-size-target-min); }
```

and change `minTarget` to "24px (thumb 24px; 44px track box on coarse pointers)". In the spec's `tokens`
list drop `--atlas-size-icon-md` (also used by the rail inset `calc(var(--atlas-size-icon-md) / 2)` -
move that to `--atlas-size-target-min`) and add `--atlas-size-target-min`; keep
`--atlas-size-tap-target`; drop `--atlas-size-icon-lg` if the control and coarse rules move to the target
role. If a 32px touch thumb is wanted instead, it needs a token (range-slider `data-size="lg"` uses
`--atlas-density-space-px32`) and then the claim becomes true; either way the CSS and the metadata must
match.

Status: fixed in 1.77.0 (4374d640). The thumb and control box floor on `--atlas-size-target-min`, the coarse rule sets the thumb to the target role and the input block size to `--atlas-size-tap-target` (44px track box), `minTarget` reads 24px (thumb 24px; 44px track box on coarse pointers), and the spec token list swaps icon-md and icon-lg for target-min.
### F2 (medium, CSS states): the dual-thumb rail ignores disabled and invalid

In `data-range` mode the native tracks are `background: transparent`, so the disabled rules
(`.atlas-slider__input:disabled::-webkit-slider-runnable-track` etc.) and the invalid rules reach only the
thumbs. The rail is a plain span whose gradient always paints
`var(--atlas-color-border-input)` and `var(--atlas-color-action-primary-bg)`:

```css
.atlas-slider[data-range] .atlas-slider__rail {
  background: linear-gradient(to right, var(--atlas-color-border-input) var(--_start, 0%),
    var(--atlas-color-action-primary-bg) var(--_start, 0%), var(--atlas-color-action-primary-bg) var(--_end, 100%),
    var(--atlas-color-border-input) var(--_end, 100%));
}
```

A disabled dual slider therefore still shows the full brand-coloured range, and an invalid one keeps the
brand fill (only the two thumbs go danger). The single slider's disabled rules switch track to
`bg.disabled` and progress to `border.subtle`; range-slider switches `--_fill` and `--_knob` for
disabled/invalid/readonly, and its `data-invalid` turns the fill danger too. Fix: drive the rail from
custom properties and state rules:

```css
.atlas-slider[data-range] .atlas-slider__rail { --_rail: var(--atlas-color-border-input); --_fill: var(--atlas-component-slider-input-bg); }
/* gradient uses var(--_rail) and var(--_fill) */
.atlas-slider[data-range]:has(.atlas-slider__input:disabled) .atlas-slider__rail { --_rail: var(--atlas-color-bg-disabled); --_fill: var(--atlas-color-border-subtle); }
.atlas-slider[data-range]:has(.atlas-slider__input[aria-invalid="true"], .atlas-slider__input:user-invalid) .atlas-slider__rail { --_fill: var(--atlas-color-action-danger-bg); }
```

(`:has()` is Baseline per the support policy; the tokens are already in the spec's list.) Add a disabled
and an invalid `data-range` example or extend the "States" example so the states are covered.

Status: fixed in 1.77.0 (4374d640). The dual rail reads `--_rail` and `--_rail-fill`; `:has()` rules switch them to bg.disabled / border.subtle when disabled and action.danger.bg when invalid; a new "Dual thumb: disabled and invalid" example covers both states.
### F3 (medium, semantic token inheritance): the thumb and the dual rail bypass the component token

`--atlas-component-slider-input-bg` (`slider.input.bg` -> `{color.action.primary.bg}`) is the component's
documented override point, but section 24 references it only once, in the single-slider track gradient.
The thumb (`::-webkit-slider-thumb` / `::-moz-range-thumb`, `background: var(--atlas-color-action-primary-bg)`)
and the dual rail fill (`linear-gradient(... var(--atlas-color-action-primary-bg) ...)`) read the
semantic token directly. Overriding `--atlas-component-slider-input-bg` on a slider therefore repaints
the thin fill bar but leaves the thumb and the dual rail in the default brand colour. Fix: use
`var(--atlas-component-slider-input-bg)` for the resting thumb fill (both engines) and for the rail fill
(F2's `--_fill`), keeping the semantic hover/active tokens where a distinct state is intended. The same
token then also carries the dual rail, so its description in `_core/component-tokens.json` should say so
(F14).

Status: fixed in 1.77.0 (4374d640). The resting thumb fill and ring, the Firefox progress and the dual rail fill read `--atlas-component-slider-input-bg`; the token description says what it paints.
### F4 (medium, JS behaviour): clearing a numeric input snaps the slider to its minimum

In `init$11`, `fromNumber` reads `Number(num.value)`. `Number("")` is `0`, not `NaN`, so when the box is
emptied (or holds text a number input reports as `""`) the test `Number.isNaN(v)` does not catch it: the
target range input is set to its `min`, then `clamp(target)`, `render()` and `fireNative(target)` run, so
the thumb jumps to 0 (or the lower thumb), the output rewrites as "0 EGP - 700 EGP" and `atlas:change`
fires. The same class as number-field's NaN finding. Fix:

```js
const fromNumber = (target, num) => () => {
  const raw = num.value.trim();
  if (raw === '') return;                       /* empty: keep the slider where it is */
  const v = Number(raw);
  if (!Number.isFinite(v)) return;
  target.value = String(Math.min(Number(target.max), Math.max(Number(target.min), v)));
  clamp(target);
  render();
  fireNative(target);
};
```

and listen on `input` as well as `change` so the slider follows the typed value while the user types
(guarded by the empty check above), or state in the docs that the number inputs commit on change. Restore
the number box to the slider value on blur when it was left empty, so the two controls never disagree.

Status: fixed in 1.77.0 (4374d640). `fromNumber` keeps the slider where it is on an empty or non-finite value, clamps and skips an unchanged value, follows input and change, and the blur handler restores the box to the slider value.
### F5 (medium, accessibility docs accuracy): the drag alternative promises a track click the dual variant has no

`a11y.dragAlternative` reads "Keyboard arrows, click on track, and optional numeric inputs
[data-atlas-slider-number]". In `data-range` the two inputs are
`.atlas-slider[data-range] .atlas-slider__input { position: absolute; inset: 0; pointer-events: none; }`
with `pointer-events: auto` restored only on the thumb pseudo-elements, and the rail is
`pointer-events: none`; a click on the track or rail does nothing. The numeric inputs exist only on the
dual variant (the single example has none), so the one variant that needs the pointer alternative does
not have the click it advertises. Fix the text: "Keyboard arrows, and numeric inputs
[data-atlas-slider-number] on a dual slider (2.5.7); the thumb pointer drag and, on a single slider, a
click on the track". It prints in the contract and the docs Accessibility line.

Status: fixed in 1.77.0 (4374d640). `dragAlternative` now reads "Keyboard arrows, and numeric inputs [data-atlas-slider-number] on a dual slider (2.5.7); the thumb pointer drag and, on a single slider, a click on the track".
### F6 (low, events and docs accuracy): `atlas:change` detail differs by variant, fires on every input, and `atlas:input` is missing

`events` is `[{ name: "atlas:change", detail: "{value}" }]`. The enhancer emits on every native `input`
event (each drag move, each arrow key):
`emit(host, 'change', { value: range ? [Number(a.value), Number(b.value)] : Number(a.value), source: 'slider' })`.
So for `data-range` `value` is a two-item array, the detail also carries `source`, and neither is
documented; and a consumer cannot tell an in-progress drag from a settled value. Sibling range-slider
separates `atlas:input` (while moving) from `atlas:change` (commit). Fix: follow range-slider - emit
`atlas:input` from the `input` listener and `atlas:change` from the native `change` listener (plus
`fireNative` when a number field commits), both with `{ value, source }` where `value` is a number or, with
`data-range`, `[min, max]`; update `events[]` and rebuild the contract and the four native contracts.

Status: fixed in 1.77.0 (4374d640). The enhancer emits `atlas:input` on input and `atlas:change` on change and from the numeric inputs, both with `{ value, source }` and value a number or `[min, max]` with data-range; the spec events carry both.
### F7 (low, RTL): the fill gradients are physical `to right`

The single-slider track (`background: linear-gradient(to right, var(--atlas-component-slider-input-bg)
var(--_fill), var(--atlas-color-border-input) var(--_fill))`) and the dual rail gradient both hard-code
`to right`. A range input mirrors in RTL (the thumb sits at 40% from the right, the browser lays the
track right-to-left), and the docs rules say "Logical CSS properties only ... so a layout works in any
writing direction". range-slider avoids this by positioning its fill with `inset-inline-start` /
`inset-inline-end`; color-picker drives its gradient direction from a `--_to` custom property. Fix:
either build the fill without a gradient (like range-slider) or add `[dir="rtl"]` / `:dir(rtl)` overrides
switching the direction to `to left`, and add the range-slider note to `a11y.notes`: "Arrow Left and
Right follow the reading direction on a horizontal slider; Up always increases".

Status: fixed in 1.77.0 (4374d640). The single track and the dual rail take their gradient direction from `--_to` with a `:dir(rtl)` override, and the a11y notes say arrow keys follow the reading direction.
### F8 (low, anatomy and contracts): the header, control and numbers wrappers are undocumented

Section 24 styles `.atlas-slider__header`, `.atlas-slider__control` and `.atlas-slider__numbers`; every
example uses the first two and the dual example uses the third; all three are in the class registry. The
anatomy lists only root, label, output, input, rail and number, so the contract and the four native
contracts carry no slot for them (the dual example's `role="group"` sits on an undocumented `__control`,
and the number inputs' wrapper is missing) and `validate.mjs` cannot check them. Fix: add to `anatomy` in
the spec, after `label` and before `input`:

```json
{ "part": "header", "selector": ".atlas-slider__header", "required": true, "el": "div" },
{ "part": "control", "selector": ".atlas-slider__control", "required": true, "el": "div" },
```

and after `number`:

```json
{ "part": "numbers", "selector": ".atlas-slider__numbers", "required": false, "el": "div" }
```

Then rebuild so the slots reach the core contract, the native contracts and the docs Anatomy line.

Status: fixed in 1.77.0 (4374d640). Anatomy adds the header (required), control (required) and numbers (optional) slots so the contract, native contracts and docs carry them.
### F9 (low, accessibility metadata): the wcag list and aria list are thin and the notes are empty

`a11y.wcag` is `["1.4.11", "2.1.1", "2.5.7", "2.5.8", "4.1.2"]`; the same block cites a label (1.3.1) and
the base focus ring (2.4.7), and range-slider lists `1.3.1, 1.4.11, 2.1.1, 2.4.7, 2.5.7, 2.5.8, 4.1.2`.
`a11y.aria` is only `["aria-valuetext"]`, though the examples and enhancer rely on `aria-label` per input,
`aria-labelledby` on the dual group, `aria-describedby` and `aria-invalid` on the invalid example, and
the native `aria-valuenow` / `aria-valuemin` / `aria-valuemax` from the range input. `a11y.notes` is `[]`
while the dual variant needs three things said. Fix: `wcag` to `["1.3.1", "1.4.11", "2.1.1", "2.4.7",
"2.5.7", "2.5.8", "4.1.2"]`; `aria` to `["aria-label", "aria-labelledby", "aria-valuetext",
"aria-describedby", "aria-invalid"]`; notes: "Dual thumb: name the group with role=group and
aria-labelledby, and give each range input its own aria-label or label; each thumb is one tab stop",
"aria-valuetext and the output take their unit from data-atlas-unit", "The number inputs
[data-atlas-slider-number] are the non-drag alternative for 2.5.7", "Invalid shows on the thumb: pair it
with a message through aria-describedby". Rebuild so the contract and the four native contracts carry
them.

Status: fixed in 1.77.0 (4374d640). WCAG adds 1.3.1 and 2.4.7, aria lists aria-label, aria-labelledby, aria-valuetext, aria-describedby and aria-invalid, and the notes cover the dual group, the unit, the numeric alternative, the invalid message and arrow-key direction.
### F10 (low, states and docs wording): bare selectors, hover and active missing, `:user-invalid` omitted

`states[].how` is `:disabled`, `[aria-invalid="true"]`, `:focus-visible`, so the docs print "disabled
(`:disabled`), invalid (`[aria-invalid="true"]`), focus (`:focus-visible`)". The same bare-selector
wording already recorded on show-more F4, count F6 and select F6. Section 24 also styles
`.atlas-slider__input:is([aria-invalid="true"], :user-invalid)` and the thumb `:hover` and `:active` fills,
which are not listed. Fix the `how` strings in selector-first form:

- invalid: `[aria-invalid="true"] or :user-invalid: the thumb takes the danger fill; pair it with the message through aria-describedby`
- disabled: `:disabled: disabled fill and thumb, not-allowed cursor`
- focus: `:focus-visible: the base focus ring around the input`
- hover: `:hover on the input: the thumb steps to the hover fill`
- active: `:active on the input: the thumb steps to the pressed fill`

The contract copies `how` into `selector`, so keep the selector recognisable.

Status: fixed in 1.77.0 (4374d640). States are selector plus prose: invalid, disabled, focus, hover and active.
### F11 (low, example accuracy): the hint describes a ring that grows on hover

The "Hover, active and focus" example's hint says "Hover enlarges the thumb ring; dragging presses it."
No rule changes the thumb size or its ring on hover: `.atlas-slider__input:hover::-webkit-slider-thumb`
changes only `background`, and `box-shadow: 0 0 0 var(--atlas-border-default) ...` and the
`inline-size`/`block-size` are constant in every state. Reword: "Hover darkens the thumb fill; dragging
presses it. Tab to the sample to see the focus ring."

Status: fixed in 1.77.0 (4374d640). The hint reads "Hover darkens the thumb fill; dragging presses it. Tab to the sample to see the focus ring."
### F12 (low, examples and markup)

- "Single" is the Canonical slider again ("Volume 40%", same markup) wrapped in an `.atlas-stack`, and it
  adds a stray space: `value="40" >`. Drop the example (the other single-control examples do not wrap in a
  stack) or make it show something Canonical does not; if kept, remove the space.
- The dual example's hint opens with "2.5.7:" - a success-criterion number in user-facing helper text.
  Reword: "Or type the two prices in the boxes to set the range exactly."
- `data-atlas-unit=" EGP"` hides a leading space in the attribute because the enhancer writes
  `` `${v}${unit}` ``. Document it instead of smuggling it: add to `ai.usageHints` "For a word unit include
  the leading space: data-atlas-unit=\" EGP\"", or format the unit with a separator in the enhancer.
- The dual example's four inputs have no `name`, so the example submits nothing in a form: add
  `name="price-min"` / `name="price-max"` to the two ranges (the numbers are the alternative UI), or say
  in the notes that the range inputs carry the names.

Status: fixed in 1.77.0 (4374d640). The duplicate Single example is dropped; the dual hint reads "Or type the two prices in the boxes to set the range exactly."; the leading-space unit is documented in the usage hints; the dual range inputs carry name price-min / price-max.
### F13 (low, accessibility, colour alone): the invalid state is shown by colour only in the States example

The "States" example has an "Invalid" slider with `aria-invalid="true"` and no message; the only cue is
the thumb turning danger red, against the accessibility rule "Status is never colour alone". The next
example already pairs it with `.atlas-field__error` ("Discounts above 50% need approval."). Fix: drop the
message-less invalid slider from "States" (or give it a visible message) and add a Don't: "Rely on the
thumb colour alone to say invalid: show the message and wire it with aria-describedby".

Status: fixed in 1.77.0 (4374d640). The message-less invalid slider is dropped from States (Invalid with a message covers it) and a Don't says not to rely on the thumb colour alone.
### F14 (low, component-token docs)

`slider.label.text` and `slider.output.text` read "Slider label text and icon ink." and "Slider output
text and icon ink."; the component has no icons (the same boilerplate recorded for datetime F6, count F8
and footer F6). `slider.input.bg` "Slider input fill." does not say what it paints. Fix in
`_core/component-tokens.json`: "Slider label text.", "Slider output text." and "Slider filled track, dual
rail segment and thumb fill." (after F3 makes the last one true).

Status: fixed in 1.77.0 (4374d640). Token descriptions: "Slider label text.", "Slider output text." and "Slider filled track, dual rail segment and thumb fill."
### F15 (low, contract props, shared blocker): `data-atlas-slider-number` is not in the API list

`api.attributes` is `["data-range", "data-atlas-unit", "data-unit (deprecated, use data-atlas-unit)"]`.
The enhancer reads the numeric hooks through `hookSel('slider-number', 'min'|'max')`, which matches
`data-atlas-slider-number` and the deprecated `data-slider-number`, and `dragAlternative` names
`[data-atlas-slider-number]`, yet neither appears in the API line, the contract props or the native
contracts. Fix: extend `api.attributes` with "data-atlas-slider-number" and "data-slider-number
(deprecated, use data-atlas-slider-number)". The native attributes the examples use (`min`, `max`,
`value`, `step`, `disabled`, `name`, `type`) are dropped by the contract builder's `/^(data-|aria-)/`
observation filter in `_core/build.mjs` - the shared blocker already recorded on date-picker F2, combobox
F8, calendar F5, copy-button F2, search-field F8, segmented-control F15 and select F15; no new blocker,
they flow once that builder pass lands.

Status: fixed in 1.77.0 (4374d640). `api.attributes` adds data-atlas-slider-number, the deprecated data-slider-number and the native range attributes (type, name, value, min, max, step, disabled); the core contract props carry all of them.
### F16 (low, native contracts): the role row is the generic slider phrase and never names the dual-thumb control

`_core/platforms-native.mjs` maps the role word only, so all four generated contracts read "Slider with
Semantics(label: ...)" (Flutter), "native Slider with semantics value" (Kotlin), "native Slider" (Swift)
- and the same for React Native - while `props.data-range` is a documented boolean that the platform
build has to honour. None of the four says what a dual-thumb slider maps to (Flutter `RangeSlider`,
Compose `RangeSlider`, SwiftUI two `Slider`s or a custom control with two labelled thumbs, React Native a
community slider package or two pressable tracks), and none carries the per-thumb accessible name and
value. Same blocker as segmented-control F14 and select F14 (roles keyed by role word only). Fix: a
per-component role override keyed by component name in `_core/platforms-native.mjs` giving slider its
single control (`Slider(value:in:step:)` / `Slider(value: valueRange:)` / Compose `Slider` with
`state`), the dual variant (`RangeSlider` in Flutter and Compose; two sliders or a custom control in
SwiftUI; a slider package in React Native) with one labelled, readable value per thumb; then rebuild the
four contracts.

Status: fixed in 1.77.0 (4374d640). `COMPONENT_ROLE_MAP` carries slider rows for Swift, Kotlin, Flutter and React Native naming the single Slider and the dual RangeSlider or two-thumb control with a label and value per thumb; the four native contracts are rebuilt.
### F17 (low, docs: Do/Don't, related and usage hints)

`doDont` is one line each ("Provide a numeric input for precise values" / "Hide the current value"),
`related` is only `["number-field"]`, and `ai.usageHints` has two terse lines. range-slider already says
"a single native range without extras (slider)" and links nothing back; slider never points at
range-slider for the richer track, ticks or vertical. Also nothing says the numeric alternative must
carry `atlas-text-field` beside `atlas-slider__number` (section 24 only sizes `__number`), or that the
label pairs with the input through `for`/`id`. Fix: add to Do "Give the input a visible label and show
the current value in an output" and to Don't "Use it for exact numbers without a number input
(data-atlas-slider-number)"; `related` to `["number-field", "range-slider"]`; usage hints: "A dual slider
is two input type=range plus .atlas-slider__rail and data-range", "Give each dual input its own
aria-label and name the group with aria-labelledby", "The number inputs need class=\"atlas-text-field
atlas-slider__number\" and data-atlas-slider-number=\"min\" or \"max\"", "data-atlas-unit feeds the
output and aria-valuetext".

Status: fixed in 1.77.0 (4374d640). Do adds the visible label and output, Don't adds the exact-number and colour-alone rules, related links range-slider, and the usage hints cover the dual markup, per-thumb names, the numeric input classes and data-atlas-unit.

## Addenda from the parallel pass (merged 25 Dec 2026)

Four findings existed only in the shorter review 37 copy committed at `2d57785`; they are merged here
under the finding they extend.

### A1 (with F8, anatomy): the label's span form is missing from the spec

The dual example's group label is `<span class="atlas-slider__label" id="pr">`, while the spec's
`label` anatomy entry lists `el: ["label"]` only; the contract silently relaxed to `["label", "span"]`
from the examples. Fix: set the `label` slot's `el` to `["label", "span"]` in the spec's anatomy and
rebuild so the contract and docs agree with the markup.

Status: fixed in 1.77.0 (4374d640). The label slot's el is ["label", "span"] in the spec and the contract.
### A2 (with F9, keyboard docs): a dual slider has two tab stops, unlisted

The keyboard table lists only the keys every native range has (Arrows, PageUp/PageDown, Home/End). In a
dual slider each input is its own tab stop, so Tab and Shift+Tab move between the minimum and maximum
thumbs; range-slider lists "Tab: Each thumb is one tab stop". Fix: add
`{ "keys": "Tab", "action": "Moves between the two thumbs in a dual slider" }` to `keyboard` (spec),
keeping the three native rows; rebuild so the contract and the native contracts carry it.

Status: fixed in 1.77.0 (4374d640). Keyboard gains the Tab row (moves between the two thumbs in a dual slider) ahead of the three native rows.
### A3 (with F9, JS accessibility): aria-valuetext is written even when there is no unit

`render()` always sets `aria-valuetext` to `${v}${unit}`. With no `data-atlas-unit`, that writes the bare
number, which overrides the browser's own value announcement for nothing; with a unit it is the point.
Fix in `_core/src/015-slider.js`: set `aria-valuetext` only when `unit !== ''`, otherwise
`removeAttribute('aria-valuetext')`, so the native value is announced as usual.

Status: fixed in 1.77.0 (4374d640). `render()` sets aria-valuetext only when a unit is set and removes it otherwise.
### A4 (with F12, example accuracy): the dual example leaves the output unbound and blank before JS

In "Dual thumb with numeric alternative": the `<output>` has no `for`, the two range inputs have no ids,
and the output is empty until JS runs, while the Canonical example pre-fills its output. Fix: give the
inputs `id="pr-min"` and `id="pr-max"`, add `for="pr-min pr-max"` to the output, and pre-fill it with
`200 EGP - 700 EGP` so the no-JS copy still shows the value.

Status: fixed in 1.77.0 (4374d640). The dual example gives the ranges ids pr-min / pr-max, the output for="pr-min pr-max" and the prefilled value 200 EGP – 700 EGP.

## Systemic notes from this pass

- "and icon ink" token boilerplate is still on text-only components (datetime F6, count F8, footer F6,
  slider F14). Sweep `_core/component-tokens.json` once: a component token description should name what
  the token paints, and "icon" only where an icon reads it.
- Target minimums are still held by icon-size tokens (show-more F2, footer F2, select F4, slider F1);
  `--atlas-size-target-min` is the sweep token for the 24px floor and `--atlas-size-tap-target` for 44px.
- Bare-selector state lines recur (show-more F4, count F6, select F6, slider F10). Fix the remaining
  `states[].how` strings in the same build pass so the docs read the same everywhere.
- Native role rows keyed by role word only (segmented-control F14, select F14, slider F16): one
  per-component override table in `_core/platforms-native.mjs` settles all three.
- The contract builder's plain-HTML-attribute filter (slider F15) still drops `name`, `min`, `max`,
  `value`, `step`, `disabled` from every contract; the select F15 list is the reference.
- Gradient direction: slider hard-codes `to right` (F7) while color-picker parameterises it (`--_to`) and
  range-slider draws its fill with logical insets. Check the remaining `linear-gradient(` uses in later
  passes.
- Component token bypass: slider's thumb and rail read the semantic token instead of
  `--atlas-component-slider-input-bg` (F3). Worth a quick sweep of component `tokens` lists against where
  each `--atlas-component-*` is actually referenced.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). The docs commit that adds this file is the only new check rule; the
findings stay open until they are applied, built, proved and their CI is green. Previous commit `3e97b82`
verified this run: run 51704171309 success, job `ci` success (completed 01:52:09Z), job `visual`
informational failure on Linux fonts only.
