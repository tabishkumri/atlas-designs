# Atlas Design: component review notes (37)

Entry for slider (37 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `3e97b82` (docs only; the code
reviewed is 1.67.8 at `d8ca820`). Its findings are all open: this pass ran while the MacBook is off for the
macOS reinstall (the Mac is not connected), and every fix below needs `node _core/build.mjs` to regenerate
`_core/atlas.js`, the contracts, the native contracts and the docs, which the GitHub API route cannot do.
The automation state carries cursor 37; next: split-button (38 of 116). `_core/docs/component-review.md` still
prints cursor 25 until the build pass edits it. The previous pass's commit `3e97b82` (review 36, select) is
verified: workflow run 51704171309 concluded success at 2026-12-25T01:52:09Z (job `ci` success; job `visual`
is `continue-on-error: true` and failed at 01:46:53Z on the known Linux-vs-macOS font difference).

## 37. slider (reviewed 25 Dec 2026)

Source read at main `3e97b82` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/slider.json`, CSS section 24 in `_core/atlas.css` (plus the base focus rule in section 5 and
the focus transition in section 7), the JS enhancer in `_core/atlas.js` (section 15; source
`_core/src/015-slider.js`), `_core/component-tokens.json` (`slider`, 3 tokens), generated
`_core/docs/components.md`, `_core/atlas.md`, `_core/build.mjs`, and the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/slider.json`.

Present and correct: the spec, CSS section 24, the core contract, the four native contracts, the generated
docs and the class registry (`.atlas-slider`, `__header`, `__label`, `__output`, `__control`, `__input`,
`__rail`, `__numbers`, `__number`) all exist. The spec's 27-token list equals the 27 `--atlas-*` names
section 24 references, checked programmatically (none missing, none unused). No raw colours or lengths; the
only literals are percentages (`0%`, `100%`), unitless zeros and the physical gradient keyword `to right`
(see F5). Contrast passes in both themes: label (text.primary on bg.surface) 16.93:1 light and 16.93:1 dark;
output (text.secondary on surface) 13.11:1 / 14.42:1; track (border.input on surface) 4.65:1 / 9.67:1; fill
and thumb (action.primary.bg on surface) 7.55:1 / 9.35:1; invalid thumb (action.danger.bg on surface)
4.85:1 / 7.05:1; disabled thumb (text.disabled on bg.disabled) 8.13:1 / 3.24:1; thumb border against the
track 4.65:1 light (white on neutral.500) and 9.67:1 dark (neutral.900 on neutral.300). Focus comes from the
base `:where(:focus-visible)` ring (`--atlas-border-emphasis` solid `color.border.focus`, offset
`--atlas-focus-ring-offset`); the hover and active thumb fills are styled; the invalid rule also matches
`:user-invalid`. The input's block-size floors at 24px (`max(--_thumb, --atlas-size-icon-lg)`) and rises to
44px (`--atlas-size-tap-target`) under `@media (pointer: coarse)`, so 2.5.8 holds for the control. Native
keyboard (arrows, PageUp/PageDown, Home/End) is the browser's; the numeric alternative clamps and accepts
only finite values; the dual clamp never lets the thumbs cross; every example id is unique and resolves; the
core contract's single example is the Canonical one by design (`examples.slice(0, 1)`). Requires JS to
draw the fill, output and dual rail; without JS the native inputs still work (progressive).

### F1 (medium, anatomy and contract slots): header, control and numbers are undocumented, and the label's span form is missing from the spec

Every example, the CSS and the class registry use `.atlas-slider__header`, `.atlas-slider__control` and
`.atlas-slider__numbers`, yet `anatomy` lists only `root`, `label`, `output`, `input`, `rail`, `number`. The
generated docs and the core contract therefore know nothing of the three wrappers (`control` is required by
every example, including Canonical; `numbers` holds the dual numeric alternative; `header` holds the
label/output row), and the contract's `slots` omit them. Also the label's `el` is `["label"]`, while the
dual example's group label is `<span class="atlas-slider__label" id="pr">`; the contract silently relaxed to
`["label", "span"]` from the examples, but the spec still says label only. Fix in the spec's `anatomy`,
after `root`:

```json
{ "part": "header", "selector": ".atlas-slider__header", "required": false, "el": ["div"] },
{ "part": "label", "selector": ".atlas-slider__label", "required": true, "el": ["label", "span"] },
{ "part": "output", "selector": ".atlas-slider__output", "required": false, "el": ["output"] },
{ "part": "control", "selector": ".atlas-slider__control", "required": true, "el": ["div"] },
{ "part": "numbers", "selector": ".atlas-slider__numbers", "required": false, "el": ["div"] }
```

then rebuild so the core contract and four native contracts carry the slots and the docs print them.

### F2 (medium, accessibility accuracy): the minTarget text describes a thumb the CSS does not draw

`a11y.minTarget` reads "24px (thumb 24px, 32px on coarse pointers)". Section 24 sets
`--_thumb: var(--atlas-size-icon-md)` (20px; `--atlas-size-icon-lg` is the 24px step) and under
`@media (pointer: coarse)` sets `--_thumb: var(--atlas-size-icon-lg)` (24px) and `block-size:
var(--atlas-size-tap-target)` (44px input height). So the thumb is 20px, not 24px, and 24px on coarse, not
32px; the 24px minimum is the input's height (44px on coarse). Fix the text to the real thing: "24px (input
24px tall, 44px on coarse pointers; thumb 20px, 24px on coarse)". If a 24px/32px thumb was the intent,
change `--_thumb` to `--atlas-size-icon-lg` and the coarse rule to `--atlas-size-icon-xl` instead, and swap
`--atlas-size-icon-md` for `--atlas-size-icon-xl` in the spec's `tokens` list; either way the text and CSS
must agree. The docs, contract and native contracts carry the string after a rebuild.

### F3 (medium, docs and API): the numeric alternative's attributes are not documented

`_core/src/015-slider.js` wires the paired number inputs through `data-atlas-slider-number="min|max"` (with
the deprecated `data-slider-number` fallback via `hookSel`), and the dual example relies on those
attributes, but `api.attributes` lists only `data-range`, `data-atlas-unit`, `data-unit (deprecated, use
data-atlas-unit)`. `a11y.dragAlternative` names `[data-atlas-slider-number]`, but the docs generator and the
contract drop `dragAlternative` (see the systemic notes), so nothing the reader sees explains the attribute,
its values, or that it sits on the child `.atlas-slider__number` inputs. Fix: add
`"data-atlas-slider-number=\"min|max\" (on the .atlas-slider__number inputs; deprecated: data-slider-number)"`
to `api.attributes`, and add usage hints: "The paired number inputs are the 2.5.7 non-drag alternative;
mark them data-atlas-slider-number=\"min\" and \"max\" (with matching min/max) so the enhancer and the slider
stay in sync." and "data-atlas-unit is appended to the value verbatim, so include a leading space for a unit
word (\" EGP\")."

### F4 (medium, events and behaviour): atlas:change fires on every drag step, and never on commit

The enhancer listens only to `input` and emits `atlas:change` on each one; the native `change` event is not
listened to at all. range-slider (and color-picker) use the event contract's pair: `atlas:input` while
changing, `atlas:change` when committed. A consumer who saves on `atlas:change` writes on every pixel of a
drag. Fix in `_core/src/015-slider.js`: on `input` (after clamp/render) emit `atlas:input` with `{ value,
source: 'slider' }`; add a `change` listener that emits `atlas:change` with the same detail; keep the
numeric-input path calling `fireNative(target)` so it flows through both. Update the spec `events` to
`atlas:input` `"{value}"` while changing and `atlas:change` `"{value}"` on commit, and state in the hint
that `value` is a number, or `[min, max]` with `data-range`.

### F5 (medium, CSS direction): both fill gradients hard-code `to right`, so RTL fills from the wrong end

The WebKit track fill is `linear-gradient(to right, var(--atlas-component-slider-input-bg) var(--_fill),
var(--atlas-color-border-input) var(--_fill))` and the dual rail uses another `linear-gradient(to right, …)`.
A native range input follows the direction, so in `dir="rtl"` the thumb starts at the right and moves left,
while the fill and the active rail segment draw from the left. Approximate the colour-picker's fix
(`--_to`). Fix in section 24: give `.atlas-slider` `--_to: to right;` and `.atlas-slider:dir(rtl) { --_to:
to left; }`, then use `linear-gradient(var(--_to), …)` in both the `::-webkit-slider-runnable-track` rule and
the `[data-range] .atlas-slider__rail` rule. (Firefox's `::-moz-range-progress` follows direction on its own;
no change.) No new token; mention the direction in `a11y.notes` if wanted.

### F6 (medium, CSS states): a disabled dual slider keeps its full-colour rail

Single disabled sliders repaint the track (`bg.disabled`) and the progress (`border.subtle`), and the thumbs
go `text.disabled`; but the dual rail reads the normal track and primary colours in its gradient, and the
dual-track transparent rule outranks the disabled track rule, so a disabled dual slider still shows a bright
primary active range between two disabled thumbs. No rule covers it. Fix: give the rail its own custom
properties so the disabled (and invalid) states can repaint it, for example on `.atlas-slider__rail` use
`--_rail-track: var(--atlas-color-border-input)` and `--_rail-fill: var(--atlas-component-slider-input-bg)`
in the gradient, and add
`.atlas-slider:has(.atlas-slider__input:disabled) .atlas-slider__rail { --_rail-track:
var(--atlas-color-bg-disabled); --_rail-fill: var(--atlas-color-border-subtle); }` and a matching
`[aria-invalid="true"]` / `:user-invalid` rule (`--_rail-fill: var(--atlas-color-action-danger-bg)`) so the
rail reflects the state the thumbs already show.

### F7 (low, CSS states and docs accuracy): hover and active are styled but unlisted, and an example hint describes a ring that never grows

Section 24 styles hover (`background: action.primary.bg-hover`) and active (`bg-active`) on both thumb
pseudo-elements, and an example is titled "Hover, active and focus", yet the spec's `states` list only
disabled, invalid and focus. And that example's hint says "Hover enlarges the thumb ring; dragging presses
it." Nothing enlarges the thumb or ring on hover; only the fill colour changes. Fix: add states
`hover` (`:hover on the range input: the thumb fill takes the hover colour`) and `active` (`:active on the
range input: the thumb fill takes the pressed colour`), and rewrite the hint: "Hover changes the thumb fill
to the hover colour; dragging presses it to the active colour. Tab to the sample to see the keyboard focus
ring." The invalid state can also name the full selector it styles: `[aria-invalid="true"], :user-invalid`
(with the thumb reading the invalid colour).

### F8 (low, examples): the "Single" example is the Canonical example again

`examples[1]` ("Single") repeats the Canonical markup with the same label and value, a different id (`l1`),
a stray space (`value="40" >`) and a one-child `.atlas-stack` wrapper. It shows nothing Canonical does not.
Fix: delete the "Single" example from the spec; the Canonical example stays `examples[0]`.

### F9 (low, example accuracy): the dual example leaks WCAG jargon into the markup, leaves the output unbound and blank before JS

In "Dual thumb with numeric alternative": (a) the first line is
`<p class="atlas-field__hint">2.5.7: the number inputs are the non-drag alternative.</p>` — spec jargon in
copy-paste product markup (a reader pasting it ships "2.5.7:" to users). (b) The `<output>` has no `for`, the
two range inputs have no ids, and the output is empty until JS runs, while the Canonical example pre-fills
its output. Fix: remove the hint paragraph (record the 2.5.7 sentence in `a11y.notes` instead), give the
inputs `id="pr-min"` and `id="pr-max"`, add `for="pr-min pr-max"` to the output, and pre-fill it with
`200 EGP – 700 EGP` so the no-JS copy still shows the value.

### F10 (low, component token reach): the fill token reaches WebKit only

`--atlas-component-slider-input-bg` is used only inside `::-webkit-slider-runnable-track`. The Firefox
progress (`::-moz-range-progress`), the dual rail's active range, and the thumb fill and its ring all use
`--atlas-color-action-primary-bg` directly, so overriding the component token restyles the fill in Chrome
but not in Firefox and not the dual rail. Fix: use `var(--atlas-component-slider-input-bg)` in
`::-moz-range-progress`, in the rail's active-range stops, and for the thumb's `background` and ring; leave
the hover/active states on the action hover/active tokens.

### F11 (low, component-token docs): "and icon ink" on a component with no icons

`_core/component-tokens.json`: `slider.label.text.$description` and `slider.output.text.$description` read
"Slider label text and icon ink." / "Slider output text and icon ink." The slider has no icons (the same
boilerplate recorded for datetime F6, count F8 and footer F6). `slider.input.bg.$description` ("Slider input
fill.") also undersells what the token paints once F10 lands. Fix: "Slider label text.", "Slider current
value text.", and "Slider filled track, active rail range and thumb fill."

### F12 (low, a11y metadata): wcag list misses name and focus criteria, and notes are empty

`a11y.wcag` is `["1.4.11", "2.1.1", "2.5.7", "2.5.8", "4.1.2"]`, missing 1.3.1 (each range has a label or
accessible name; the dual example names its group) and 2.4.7 (focus is visible through the base ring) —
range-slider lists both. `a11y.notes` is empty, so the docs' Accessibility line is one bare clause. Fix: set
wcag to `["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.7", "2.5.8", "4.1.2"]` and add notes: "Every range
input needs its own accessible name; a dual slider wraps both in a role=\"group\" named by the label (the
dual example does this).", "JavaScript writes the unit into aria-valuetext; without JavaScript the browser
announces the native value.", "The paired number inputs (data-atlas-slider-number) are the 2.5.7 drag
alternative; set min and max on them to match the ranges.", "Without JavaScript the native range still
works; the fill, output and rail do not update." Then rebuild so the contract and docs print them.

### F13 (low, keyboard docs): a dual slider has two tab stops, unlisted

The keyboard table lists only the keys every native range has (Arrows, PageUp/PageDown, Home/End). In a
dual slider each input is its own tab stop, so Tab and Shift+Tab move between the minimum and maximum
thumbs; range-slider lists "Tab: Each thumb is one tab stop". Fix: add `{ "keys": "Tab", "action": "Moves
between the two thumbs in a dual slider" }` to `keyboard` (spec), and keep the three native rows.

### F14 (low, JS accessibility): aria-valuetext is written even when there is no unit

`render()` always sets `aria-valuetext` to `${v}${unit}`. With no `data-atlas-unit`, that writes the bare
number, which overrides the browser's own value announcement for nothing; with a unit it is the point. Fix
in `_core/src/015-slider.js`: set `aria-valuetext` only when `unit !== ''`, otherwise `removeAttribute`
it, so the native value is announced as usual.

### F15 (low, docs Do/Don't and related): one line each, and no link to range-slider

`doDont` is one Do ("Provide a numeric input for precise values") and one Don't ("Hide the current value").
Fix: add Do "Name every range input (label or aria-label); a dual slider also names its group" and "Set
data-atlas-unit so the output and aria-valuetext carry the unit"; add Don't "Use a slider for an exact
number: number-field is for exact values". Add `range-slider` to `related` (range-slider's whenNotToUse
already points back to slider).

### F16 (low, contrast decision): the filled track is nearly the same lightness as the unfilled track in dark

Fill (`action.primary.bg` -> brand.300 #84c7ff in dark) against track (`border.input` -> neutral.300
#c1c4c8 in dark) is 1.03:1 (1.63:1 in light). The value is still carried by the thumb and the output text,
so nothing is lost, but the filled part does not read as filled in dark; the same pair is used by
range-slider's fill and rail. Fix (systemic): decide one fill/rail pair for both slider components — either
darken the unfilled track or pick a fill that clears 3:1 against it — rather than a per-component patch.

### F17 (low, contract props, shared blocker)

The core contract's `props` holds only `data-range`, `data-atlas-unit`, `data-unit`. Native attributes the
examples and docs rely on (`type="range"`, `min`, `max`, `step`, `value`, `id`, `name`, `for`) are dropped
by the contract builder's `/^(data-|aria-)/` filter in `_core/build.mjs` (the observation step in the
contracts pass) — the same shared blocker already recorded on date-picker F2, combobox F8, calendar F5,
copy-button F2, search-field F8, segmented-control F15 and select F15. No new blocker; the slider props
flow once that builder pass lands, together with F1's slots, F2's minTarget and F3/F4/F12's metadata.

## Systemic notes from this pass

- `a11y.dragAlternative` is never printed: the docs generator (`_core/build.mjs`, the Accessibility line
  built from `pattern`, `roles`, `minTarget` and `notes`) drops it, and the contract builder drops it too.
  Every component that relies on it (slider, range-slider, color-picker) loses its 2.5.7 line from
  `components.md`. Print it in the Accessibility line (after minTarget) and carry it into the contract.
- Fill/rail contrast: the pair `action.primary.bg` against `border.input` renders 1.63:1 light and 1.03:1
  dark; slider and range-slider both use it (F16). Settle one pair for the family.
- Component tokens that reach one engine only: slider's `input.bg` is wired to the WebKit pseudo-element
  alone (F10); when touching the other form components' pseudo-element fills (search, number, password),
  check the same.
- Tap-target text in `minTarget` drifts from the CSS: slider's CSS thumb is 20px/24px while the text says
  24px/32px (F2); worth a sweep of every `minTarget` string against its component's rules in the build pass.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). The docs commit that adds this file is the only new check rule; the
findings stay open until they are applied, built, proved and their CI is green. Previous commit `3e97b82`
verified this run: run 51704171309 success, job `ci` success (completed 01:52:09Z), job `visual`
informational failure on Linux fonts only.
