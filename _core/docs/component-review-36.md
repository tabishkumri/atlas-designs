# Atlas Design: component review notes (36)

Entry for select (36 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `26db867` (docs only; the code
reviewed is 1.67.8 at `d8ca820`). Its findings are all open: this pass ran while the MacBook is off for the
macOS reinstall (the Mac is not connected), and every fix below needs `node _core/build.mjs` to regenerate
`_core/atlas.js`, the contracts, the native contracts and the docs, which the GitHub API route cannot do.
The automation state carries cursor 36; next: slider (37 of 116). `_core/docs/component-review.md` still
prints cursor 25 until the build pass edits it. The previous pass's commit `26db867` (review 35,
segmented-control) is verified: workflow run 51700648293 concluded success at 2026-12-25T01:24:52Z
(job `ci` success; job `visual` is `continue-on-error: true` and failed on the known Linux-vs-macOS font
difference).

Resolution: applied in Atlas Design 1.76.0 (commit `87a929d8`). All findings F1-F15 are fixed; the select visual baseline is refreshed, the validator accepts an ancestor wrapper for a required slot, and the four native contracts carry the platform picker rows.

## 36. select (reviewed 25 Dec 2026)

Source read at main `26db867` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/select.json`, CSS section 18 in `_core/atlas.css` (plus the focus rule in section 5, the
field section 12 spinner, the overrides block in section 125), the JS enhancer (none: `jsEnhancer: null`,
`js: "none"`, no section in `_core/atlas.js`; only the shared field, theme and click guards touch a
select), `_core/component-tokens.json` (`select`, 7 tokens), generated `_core/docs/components.md`,
`_core/build.mjs`, `_core/validate.mjs`, `_core/platforms-native.mjs`, and the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/select.json`.

Present and correct: the spec, CSS section 18, the core contract, the four native contracts, the generated
docs and the class registry (`.atlas-select`, `.atlas-select-wrap`) all exist and agree. The spec's
52-token list equals the 52 `--atlas-*` names section 18 references, checked programmatically (none
missing, none unused); the only literals are `100%`, `50%`, the rotation angle and the viewport cap in F12.
No raw colours. Contrast passes in both themes: text (text.primary on bg.surface) 16.93:1 light and
16.78:1 dark; disabled text (text.disabled on bg.disabled) 8.13:1 light and 3.24:1 dark; chevron
(text.secondary on surface) 13.11:1 light and 14.42:1 dark; disabled chevron 8.13:1 / 3.24:1; control
outline (border.input on surface) 4.65:1 / 9.67:1; invalid outline (border.danger on surface) 4.85:1 /
7.05:1; selected option (text.primary on bg.selected) 14.55:1 / 13.47:1; hover option 14.42:1 / 13.11:1;
disabled option 9.55:1 / 4.45:1; optgroup label (text.tertiary on surface-raised) 9.55:1 / 9.70:1. The
chevron is an empty-content `::after` with `pointer-events: none`, so it is not announced and does not eat
clicks; it hides for `multiple` and `size>1` through `:has()`. Focus uses the base `:where(:focus-visible)`
ring (brand.700 on white, 7.55:1; brand.300 on neutral.900, 9.35:1) and the open select turns its border
to border.focus. The target claim holds for the control itself: `min-block-size: var(--_h)` bottoms out at
24px (sm at compact density) and `@media (pointer: coarse)` raises it to `max(--_h, --atlas-size-tap-target)`
(44px). High-contrast mode flows through the semantic tokens the component tokens alias. Every example id
resolves, no bracket placeholder is left, every single-select example is wrapped, and the contract's single
example is the Canonical one by design (`examples.slice(0, 1)`).

### F1 (medium, accessibility and behaviour): an unwrapped select has no arrow in Chrome and Edge

Under `@supports (appearance: base-select)` the rule
`.atlas-select:not([multiple], [size]:not([size="1"]))::picker-icon { display: none; } /* the wrapper draws the chevron */`
runs whatever the markup is. The chevron exists only as `.atlas-select-wrap::after`, and the anatomy marks
the `wrap` slot optional. So a single select used without the wrapper renders with **no dropdown indicator
at all** in Chrome and Edge 135+, while in other browsers the native arrow shows. The docs only say
"Do: Wrap in .atlas-select-wrap for the chevron". Fix: make the wrap the required shape and hide the
picker icon only inside it:

```css
/* inside @supports (appearance: base-select); replace the unconditional ::picker-icon rule */
.atlas-select-wrap .atlas-select:not([multiple], [size]:not([size="1"]))::picker-icon { display: none; }
```

and in the spec set the `wrap` anatomy entry `"required": true` (the build's slot-relaxation loop may relax
it again for the "Multiple" example, which has no wrap: wrap that example too, or give the multiple select
its own contract note), and change the Do to "Always wrap a single select in .atlas-select-wrap: it draws
the chevron and the open-state flip".

Status: fixed in 1.76.0 (87a929d8). The picker icon hides only inside `.atlas-select-wrap`; `wrap` is required in the spec and the contract, every select example (including Multiple) is wrapped, and `_core/validate.mjs` accepts an ancestor carrying the class for a required wrapper slot (which also restores notification-row's list and items slots to required). The Do says the wrapper draws the chevron and the open-state flip.
### F2 (medium, CSS states): the filled and flush open lists lose their hover and chosen fills

In the `@supports (appearance: base-select)` block, `.atlas-select option:hover` and
`.atlas-select option:checked` are specificity (0,2,1). Later in section 18 (after the `@supports` block)
two appearance rules carry the same specificity (0,2,1):

```css
.atlas-select[data-appearance="filled"] option { background: var(--atlas-component-select-filled-bg); }
.atlas-select[data-appearance="flush"] option { background: var(--atlas-component-select-control-bg); }
```

Equal specificity and later order wins, so in a `filled` or `flush` select the styled list's hover and
selected option fills (and `option:disabled { background: transparent }`) never show: every row keeps the
flat appearance fill. Fix: those two `option` rules only serve the classic native list, so keep them out of
the base-select path:

```css
@supports not (appearance: base-select) {
  .atlas-select[data-appearance="filled"] option { background: var(--atlas-component-select-filled-bg); }
  .atlas-select[data-appearance="flush"] option { background: var(--atlas-component-select-control-bg); }
}
```

(delete the two bare rules from the appearance block). Add the filled and flush appearances to the select
route in `_core/visual.mjs` so the check covers the open list too.

Status: fixed in 1.76.0 (87a929d8). Both option fill rules moved into `@supports not (appearance: base-select)` at the end of section 18 so the styled list keeps its hover and chosen fills; visual-baselines/select.png is refreshed with the new examples.
### F3 (medium, states and semantic tokens): the hover outline does not change colour in either theme

Every hover rule moves the outline from `--atlas-color-border-input` (the component token) to
`--atlas-color-border-strong`:

- `.atlas-select:hover:not(:disabled)`
- `.atlas-select[data-appearance="filled"]:hover:not(:disabled)`
- `.atlas-select[data-appearance="flush"]:hover:not(:disabled)`

In `_core/semantics.json` those two roles hold the same primitive in both standard themes: light
`neutral.500` for both (lines 772-773 of the built CSS), dark `neutral.300` for both (929-930). The rule is
a no-op, so the documented `hover` state shows nothing (only high-contrast dark differs: white vs
neutral.100). The role descriptions disagree with that: border.strong is "control hover outlines", border.input
is "Form control outline". Fix (a semantic decision for the build pass): add
`color.border.input-hover` (light `neutral.600`, dark `neutral.100`, contrast 6.4:1 on white and 13.1:1 on
neutral.900 - both above the 3:1 of 1.4.11) and a component token
`select.control.border-hover` -> `{color.border.input-hover}` ("Select field outline on hover."), use it in
the three hover rules and add it to the spec's `tokens` list; or raise `color.border.strong` itself (light
`neutral.600`, dark `neutral.100`), which also changes every other border.strong user (table header rules,
secondary buttons) and needs its own audit. Either way update the hover state text (F6).

Status: fixed in 1.76.0 (87a929d8). New semantic role `color.border.input-hover` (light neutral.600, dark neutral.100, high contrast neutral.950 and white, in the contrast matrix) and component token `select.control.border-hover`; the three hover rules (including the flush underline) read it and the spec token list swaps border-strong out for it.
### F4 (medium, accessibility): the open list's option rows ignore the coarse-pointer target and use an icon role

`.atlas-select option { min-block-size: var(--atlas-size-icon-lg); ... padding: var(--atlas-density-space-px6) var(--atlas-density-space-px8); }`
holds the 24px minimum with an icon-size token, and no `@media (pointer: coarse)` rule raises it. On a
touch screen the styled list's rows stay 36px tall at comfortable density (24px + 2 x 6px) and about 34px
at compact, while `a11y.minTarget` promises "24px (44px on coarse pointers)". The same sweep note as
segmented-control F3 applies: the minimum target role is `--atlas-size-target-min` (24px). Fix in section 18:
`min-block-size: var(--atlas-size-target-min);` and add, next to the existing coarse rule,

```css
@media (pointer: coarse) { .atlas-select option { min-block-size: var(--atlas-size-tap-target); } }
```

In the spec's `tokens` list drop `--atlas-size-icon-lg` and add `--atlas-size-target-min` and
`--atlas-size-tap-target`.

Status: fixed in 1.76.0 (87a929d8). Option rows floor on `--atlas-size-target-min`, a coarse-pointer block inside the base-select block raises them to `--atlas-size-tap-target`, and the spec token list swaps icon-lg for target-min (tap-target stays).
### F5 (medium, typography): the control text is set in heading-h6 (600) while its siblings use body-base (400)

`.atlas-select` sets `font-family`, `font-size`, `font-weight` and `line-height` from
`--atlas-typography-heading-h6-*`; heading-h6 carries weight 600 and 0.02em tracking (which the rule never
applies). So a select's value renders semibold 14/22, while `.atlas-text-field`, `.atlas-textarea` and
`.atlas-number-field__input` render body-base 14/22 at weight 400, and the docs rules say "One font weight,
400. Build hierarchy with size, colour and spacing." `.atlas-select optgroup option` and the option text in
the picker inherit the 600 weight too. Fix in section 18: `.atlas-select` to body-base
(`--atlas-typography-body-base-family`, `-size`, `-weight`, `-leading`, `-tracking`; same 14/22, weight 400)
and `.atlas-select optgroup option { font-size: var(--atlas-typography-body-base-size); }` (keep the
`data-size="lg"` step as it is: heading-h5 size/leading is what text-field's lg step uses). Update the
spec's `tokens` list: drop `--atlas-typography-heading-h6-family`, `-size`, `-weight`, `-leading`; add
`--atlas-typography-body-base-family`, `-size`, `-weight`, `-leading`, `-tracking`. If the heavier weight
is deliberate for dropdowns, say so in the rules and apply h6 tracking; the same choice sits in
password-field, search-field and combobox (see the systemic notes).

Status: fixed in 1.76.0 (87a929d8). The control and grouped option text use body-base family, size, weight, leading and tracking; the spec token list swaps the four heading-h6 tokens for the five body-base tokens; the lg step keeps heading-h5.
### F6 (low, states and docs accuracy): the state lines are bare selectors, the loading state is split across two elements, and the open state is missing

`states[].how` is `[aria-invalid="true"], :user-invalid`, `:disabled`, `[aria-busy="true"]`, `:hover`, so
the docs print "invalid (`[aria-invalid="true"], :user-invalid`)" with no plain words (the show-more F4 and
count F6 convention). Two facts the text misses: the visible loading indicator is the spinner that
`.atlas-field__control[aria-busy="true"]` draws (field section 12) and only the "Loading" example's hint
says it - `aria-busy` on the select alone changes the cursor to progress; and the styled open state
(`.atlas-select:open` takes border.focus and the wrapper chevron flips to 225deg) is not listed at all.
Fix rewrite the `how` strings in the selector-first form (the contract copies `how` into `selector`, so
keep the selector recognisable):

- invalid: `[aria-invalid="true"] or :user-invalid: outline turns the invalid colour and doubles; pair it with the message through aria-describedby`
- disabled: `:disabled: disabled fill and ink, not-allowed cursor`
- loading: `.atlas-field__control[aria-busy="true"]: the field spinner takes the chevron's place; aria-busy on the select itself shows a progress cursor`
- hover: `:hover on a select that is not disabled: outline moves to the strong border` (after F3)
- open (new): `.atlas-select:open: outline takes the focus colour and the chevron flips; styled list in Chrome and Edge`

and add the loading note to `a11y.notes`. The "States" and "Loading" examples can then drop the duplicate
`aria-busy` from the select if the design keeps only the wrapper, or keep both and say why.

Status: fixed in 1.76.0 (87a929d8). States are selector plus prose (invalid, disabled, loading, hover, new open); the loading note is in a11y.notes; the Loading example keeps aria-busy on both the wrapper and the select and its hint explains each (spinner, cursor).
### F7 (low, example accuracy): the open-list example's options are nonsense and its title overclaims

`examples[6]` ("Open list: matches the field, scrolls, marks the choice") has a "Gulf" optgroup holding
"Ireland dollars (USD)", "Italy dollars (USD)", "Portugali dollars (QAR)", "Greecei dinar (KWD)",
"Austriai dinar (BHD)", "Denmarki rial (OMR)", and an "Other" group with a second "US dollar (USD)" and
"Irish dollars (USD)". None of those currencies or pairings exist, and the chosen option sits in the wrong
group. Also the list is `min-inline-size: anchor-size(inline)`: it is at least as wide as the field, not
"matches the field". Fix the option text to real currencies in real groups, for example:

```
<optgroup label="Gulf">
  <option selected>UAE dirham (AED)</option><option>Qatari riyal (QAR)</option>
  <option>Kuwaiti dinar (KWD)</option><option>Bahraini dinar (BHD)</option>
  <option>Omani rial (OMR)</option><option>Saudi riyal (SAR)</option>
</optgroup>
<optgroup label="Other">
  <option>US dollar (USD)</option><option>Euro (EUR)</option>
  <option>Pound sterling (GBP)</option><option>Indian rupee (INR)</option>
  <option>Singapore dollar (SGD)</option><option disabled>Japanese yen (JPY)</option>
</optgroup>
```

rename the example "Open list: at least as wide as the field, scrolls, marks the choice", and change the
hint's "in Chrome and Edge" to "in Chrome and Edge 135+".

Status: fixed in 1.76.0 (87a929d8). The example is renamed "Open list: at least as wide as the field, scrolls, marks the choice", the hint says Chrome and Edge 135+, and the options are real currencies in the Gulf and Other groups with AED chosen and JPY disabled.
### F8 (low, example markup)

- `class="atlas-field" >` (stray space before `>`) in Basic (1), States (3), Multiple (1).
- Basic wraps its one field in an `.atlas-stack`; drop the stack (the other single-field examples do not
  use it).
- "Sizes": the three selects are named only "Small", "Medium", "Large" by `aria-label`, which names the
  demo, not the choice; wrap each in `.atlas-field` with a visible label ("Country, small") or name them
  "Country (small size)".

Status: fixed in 1.76.0 (87a929d8). Stray spaces are gone from Basic, States and Multiple; Basic no longer wraps its field in an atlas-stack; Sizes wraps each select in .atlas-field with the visible labels Country, small / medium / large.
### F9 (low, accessibility docs and the Multiple example)

The "Multiple" example (`<select multiple size="4">`) is a list box the way a browser draws one: no hint
says how to pick more than one, and the label "Languages" does not ask for more than one. Add
`<p class="atlas-field__hint">Hold Ctrl (Windows) or Command (macOS) to select more than one.</p>` (wired
to the select by the field enhancer) and label it "Languages (select all that apply)". In `keyboard` add
the missing native keys: `Escape: Close the list without changing the value`, `Space: Toggle the list open
or closed` (it is currently only listed as opening) and, for multiple or `size>1`, `Ctrl/Shift+Arrow: Extend
the selection in the list box` and `Ctrl+A: Select every option in the list box`. Rebuild so the contract
and the four native contracts carry the rows.

Status: fixed in 1.76.0 (87a929d8). Multiple is wrapped, labelled "Languages (select all that apply)" and has the Ctrl/Command hint wired through aria-describedby s8-hint; keyboard adds Space toggle, Alt+ArrowDown, Escape, Ctrl/Shift+Arrow and Ctrl+A.
### F10 (low, accessibility metadata): the wcag list is thin

`a11y.wcag` is `["1.4.11", "3.2.2", "3.3.2", "4.1.2"]`. The same block cites `minTarget` (2.5.8) and a
keyboard table (2.1.1), the label lives in `.atlas-field__label` (1.3.1) and the focus ring is the base
one (2.4.7). radio-group and choice-card list `1.3.1, 1.4.11, 2.1.1, 2.5.8, 3.3.2, 4.1.2`. Fix:
`["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.2.2", "3.3.2", "4.1.2"]`.

Status: fixed in 1.76.0 (87a929d8). WCAG is 1.3.1, 1.4.11, 2.1.1, 2.4.7, 2.5.8, 3.2.2, 3.3.2, 4.1.2 in the spec and contracts.
### F11 (low, docs: Do/Don't and the floating-label hint)

`doDont` is one line each (`do: ["Wrap in .atlas-select-wrap for the chevron"]`, `dont: ["Change page on
change"]`). Add: Do "Give the select a visible label in .atlas-field__label (or aria-label where no label
shows)" and Don't "Use select for more than about 15 options or a searchable list (combobox)". Also the
"Floating label" example's hint says the label "moves onto the border on focus or when there is a value":
in a select it is always floated, because field section 12 floats the label for `:has(select)`. Reword:
"On a select the label always sits on the border, because the control always shows a value; inputs and
textareas need placeholder=\" \" so the CSS can tell empty from filled."

Status: fixed in 1.76.0 (87a929d8). Do's add the wrapper and visible-label rules; Don'ts add the >15 options / searchable-list rule; the Floating label hint says a select's label always sits on the border.
### F12 (low, semantic tokens): the open list's height cap is a raw length

`max-block-size: min(20rem, 60dvh)` in `::picker(select)`: 20rem is a literal (combobox builds the same
20rem cap as `calc(var(--atlas-density-space-px128) * 2.5)`). Fix:
`max-block-size: min(calc(var(--atlas-density-space-px128) * 2.5), 60dvh);` and add
`--atlas-density-space-px128` to the spec's `tokens` list.

Status: fixed in 1.76.0 (87a929d8). The cap is `min(calc(var(--atlas-density-space-px128) * 2.5), 60dvh)` and the px128 density token is in the spec tokens list.
### F13 (low, component-token docs)

`select.option.bg-hover` "Option fill on hover." and `select.option.bg-selected` "Selected option fill."
read as if they styled every select's list; they only reach the styled open list (Chrome and Edge); the
native list is drawn by the OS. Fix the descriptions to "Chosen option fill in the styled open list
(Chrome and Edge)." and "Option fill on hover in the styled open list (Chrome and Edge).", and add the
same caveat to the `ai.usageHints`.

Status: fixed in 1.76.0 (87a929d8). Both option token descriptions and a new usage hint say the fills style only the styled open list in Chrome and Edge; the native list is drawn by the OS.
### F14 (low, native contracts): the role rows are the generic role-word map, not the platform's control

`_core/platforms-native.mjs` maps by role word only, so all four contracts inherit the same rows every
combobox or listbox gets: Flutter `listbox` -> "ListView with Semantics(label: ...)" (no selected state);
Kotlin `combobox` and `listbox` -> `Role.DropdownList` on a LazyColumn, with no Compose control named;
React Native `combobox` -> "button plus label" with no picker; none names the platform's own control for
the open listbox half or the selected option's state (Flutter `Semantics(selected: true)`, Compose
`Modifier.selectable`/`selected`, Swift `.isSelected`). Fix: a per-component role override keyed by
component name in `_core/platforms-native.mjs` (the builder keys roles only by role name today, the same
blocker as segmented-control F14) giving select its platform pickers: SwiftUI `Picker` (.menu) and a List
with `.isSelected` rows; Compose `ExposedDropdownMenuBox` plus `DropdownMenuItem` and a selectable
LazyColumn; Flutter `DropdownMenu`/`DropdownButtonFormField` and a ListView of `Semantics(selected: true)`
rows; React Native a picker package or pressable button plus modal list with
`accessibilityState={{ selected }}`. Then rebuild the four contracts.

Status: fixed in 1.76.0 (87a929d8). `COMPONENT_ROLE_MAP` in `_core/platforms-native.mjs` carries select rows for Swift, Kotlin, Flutter and React Native with the platform picker and selected state; the four native contracts are rebuilt.
### F15 (low, contract props, shared blocker)

The core contract's `props` holds only `data-size`, `data-appearance`, `aria-busy`, `aria-describedby`,
`aria-invalid`, `aria-label`. Native attributes the examples and docs rely on (`disabled`, `multiple`,
`size`, `selected`, `required`, `autocomplete`, `name`) are dropped by the contract builder's
`/^(data-|aria-)/` filter in `_core/build.mjs` (the observation step in the contracts pass) - the shared
blocker already recorded on date-picker F2, combobox F8, calendar F5, copy-button F2, search-field F8 and
segmented-control F15. No new blocker; the select props flow once that builder pass lands, together with
the states and notes from F6 and F9.

Status: fixed in 1.76.0 (87a929d8). `api.attributes` lists name, value, disabled, required, multiple, size, selected, autocomplete, aria-label, aria-labelledby, aria-describedby, aria-invalid and aria-busy; the builder seeds them into the core contract and the four native contracts.

## Systemic notes from this pass

- Hover outlines: `color.border.strong` and `color.border.input` alias the same primitive in both standard
  themes (neutral.500 light, neutral.300 dark), so every `hover -> border.strong` rule in the form family
  (text-field, textarea, number-field, search-field, password-field, combobox, select) is a no-op in
  colour (F3). Settle one hover role for the family rather than a component token per component.
- Control text weight: password-field, search-field, combobox and select use heading-h6 family/size/weight
  (600); text-field, textarea and number-field use body-base (400). One weight per rules; pick one (F5).
- Pointer-target roles: minimums are still held with icon-size tokens in places (select option here);
  `--atlas-size-target-min` is the sweep token (F4).
- Raw length caps on floating lists: select uses `20rem`; combobox builds the same cap from
  `--atlas-density-space-px128` (F12). Check menu/time-picker/tag-input suggestions in their passes.
- Native role map is keyed by role word only (F14, same as segmented-control F14): every component using
  combobox/listbox/menu roles inherits the same rows.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). The docs commit that adds this file is the only new check rule; the
findings stay open until they are applied, built, proved and their CI is green. Previous commit `26db867`
verified this run: run 51700648293 success, job `ci` success (completed 01:24:52Z), job `visual`
informational failure on Linux fonts only.
