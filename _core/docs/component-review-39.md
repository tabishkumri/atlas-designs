# Atlas Design: component review notes (39)

Entry for switch (39 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `3aca5bd` (code at 1.67.8; the
three commits since the release and the three review commits before this one touched `_core/docs` only).
Its findings are all open: this pass ran while the MacBook is off for the macOS reinstall (the Mac is not
connected), and every fix below needs `node _core/build.mjs` to regenerate `_core/atlas.js`, the
contracts, the native contracts and the docs, which the GitHub API route cannot do. The automation state
carries cursor 39; next: tag-input (40 of 116). `_core/docs/component-review.md` still prints cursor 25
until the build pass edits it. CI for `3aca5bd` verified this run: workflow run 51711608172, job `ci`
concluded success at 2026-12-25T02:50:37Z (the `visual` job is `continue-on-error: true` and fails on its
known Linux-vs-macOS fonts only); the two review commits before it, `cf3ed2d` (run 51711508266) and
`6b41a05` (run 51711447127), also passed `ci`.

Resolution: applied in Atlas Design 1.79.0 (commit `90845b6c`). All findings F1-F14 are fixed; the tone hover tokens stay color-mix expressions over the tone component tokens (the token validator accepts only calc, clamp and em expressions), so the hover colour is still overridable through the tone bg and thumb tokens.

## 39. switch (reviewed 25 Dec 2026)

Source read at main `3aca5bd` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/switch.json`, CSS section 23 in `_core/atlas.css` (lines 5363-5446; component tokens at
1383-1393; forced-colors block at 13022-13028), no JS enhancer (`jsEnhancer: null`, `js: "none"`;
`_core/atlas.js` holds no `atlas-switch` string at all — its only click blocker covers
`.atlas-button`, `.atlas-icon-button` and `.atlas-fab` with `aria-disabled`/`aria-busy`), native
`input[type=checkbox][role=switch]`, `_core/component-tokens.json` (`switch`, 11 tokens), generated
`_core/docs/components.md` (blob `f52d0da`), and the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/switch.json`.

Present and correct: spec, CSS section 23, core contract, four native contracts, docs, class registry and
seven examples all exist. The spec's 36-token list equals the 36 `--atlas-*` names section 23 references,
checked programmatically (none missing, none unused); the only literals are `0`, `100%` and the
transparent-free `color-mix` percentages. No raw colours or lengths. Contrast passes in both themes for
every resting state: label `text.primary` 16.93:1 light and 16.93:1 dark on the surface, state word
`text.secondary` 13.11:1 / 14.42:1, off track outline `border.input` 4.65:1 / 9.67:1, off thumb (current
colour of the outline) the same, checked thumb on the checked fill 7.55:1 light / 10.88:1 dark, neutral
tone 16.93:1 / 16.78:1, success tone 5.88:1 / 6.69:1, danger tone 4.85:1 / 5.83:1. The shared
`:where(:focus-visible)` ring draws on the native input (7.55:1 light / 9.35:1 dark). The forced-colors
block repaints a checked switch `Highlight`/`HighlightText` and the `currentColor` thumb survives; reduced
motion stops both the track and thumb transitions; the root `<label>` is the hit area and reaches 44px
on coarse pointers through the root's `@media (pointer: coarse)` rule (`--atlas-size-tap-target`), with
the 24px floor on the root at fine pointers. Native keyboard is right (Space toggles a checkbox; Enter
does not, which is correct for the role). The checked state is a position plus colour change, never colour
alone. `name`, `role=switch` and the wrapping label give the input its accessible name and state.

### F1 (medium, CSS cascade and states): the tone rules override disabled and invalid, and hover overrides the invalid outline on a checked switch

- `.atlas-switch[data-tone="neutral|success|danger"] .atlas-switch__input:checked` is (0,4,0) and comes
  after `.atlas-switch__input:disabled` (0,2,0) and `.atlas-switch__input:is([aria-invalid="true"],
  :user-invalid)` (0,2,0), so a **disabled** checked tone switch keeps its tone fill and thumb (only the
  label dims through the root `:has(:disabled)` rule) and an **invalid** checked tone switch loses its
  danger outline: the only difference from an enabled, valid one is the label.
- `.atlas-switch:hover .atlas-switch__input:checked:not(:disabled)` (0,5,0) overrides the invalid outline
  on the default brand tone too: hovering an invalid checked switch repaints the border to the checked
  hover fill.
- `.atlas-switch:hover .atlas-switch__input:not(:checked, :disabled, [aria-invalid="true"])` (0,5,0)
  omits `:user-invalid`, so a natively invalid unchecked switch loses the danger outline on hover.

Fix in section 23: add the missing exclusions to both hover rules and to the three tone rules:

```css
.atlas-switch:hover .atlas-switch__input:not(:checked, :disabled, [aria-invalid="true"], :user-invalid) { border-color: var(--atlas-color-border-strong); color: var(--atlas-color-border-strong); }
.atlas-switch:hover .atlas-switch__input:checked:not(:disabled, [aria-invalid="true"], :user-invalid) { background: var(--atlas-component-switch-control-checked-bg-hover); border-color: var(--atlas-component-switch-control-checked-bg-hover); }
.atlas-switch[data-tone="neutral"] .atlas-switch__input:checked:not(:disabled, [aria-invalid="true"], :user-invalid) { ... }
.atlas-switch[data-tone="neutral"]:hover .atlas-switch__input:checked:not(:disabled, [aria-invalid="true"], :user-invalid) { ... }
```

(same two changes for `success` and `danger`). Note that the unchecked hover change is invisible in the
standard themes anyway, because `color.border.strong` equals `color.border.input` (both neutral.500 in
light, both neutral.300 in dark) — the same systemic token equality already recorded under checkbox F3
and radio-group F1.

Status: fixed in 1.79.0 (90845b6c). Both hover rules exclude `:disabled`, `[aria-invalid="true"]`, `:user-invalid` (and the off hover `[aria-busy="true"]`), and the three tone checked and tone hover rules exclude disabled, invalid and user-invalid, so disabled, invalid and hover no longer override each other.
### F2 (medium, RTL): the checked thumb slides the wrong way in right-to-left layouts

`inset-inline-start: 0` places the thumb at the inline start, which is the **right** edge in RTL, and
`.atlas-switch__input:checked::before { translate: calc(var(--_w) - var(--_h)) 0; }` is a physical
positive x — in RTL it pushes the thumb further right, out of the 40px track instead of across it, so
every checked switch renders its thumb hanging outside the track. No rule in `atlas.css` or `atlas.js`
flips direction (see the systemic note below). Fix: give the input a direction multiplier and use it in
the translate:

```css
.atlas-switch__input { --_dir: 1; ... }
:dir(rtl) .atlas-switch__input, [dir="rtl"] .atlas-switch__input { --_dir: -1; }
.atlas-switch__input:checked::before { translate: calc((var(--_w) - var(--_h)) * var(--_dir)) 0; }
```

(the reduced-motion guard already covers this transition; re-prove checked and unchecked in an RTL page).

Status: fixed in 1.79.0 (90845b6c). The input carries `--_dir: 1`, `:dir(rtl)` and `[dir="rtl"]` set it to -1, and the checked translate multiplies by `--_dir`, so the thumb crosses the track in right-to-left layouts.
### F3 (medium, hide-and-name bug): the state word joins the accessible name, and the state slot has no example

`.atlas-switch__state` is in the anatomy, the CSS and the a11y notes ("Optional .atlas-switch__state shows
On/Off text") and `.atlas-switch__input:not(:checked) ~ .atlas-switch__state [data-on]` /
`:checked ~ ... [data-off]` style it, but:

- **the state text sits inside the root `<label>`**, so its visible word is part of the input's accessible
  name: toggling changes the name from "Notifications Off" to "Notifications On" while `role=switch` has
  already announced off/on — a changing name and a duplicated state. Fix in the spec: mark the state span
  `aria-hidden="true"` in the anatomy and every example, and add a note "The state word is visual only:
  mark `.atlas-switch__state` aria-hidden=\"true\" (or name the input with `aria-labelledby` pointing only
  at `.atlas-switch__label`) so the name does not change when the switch toggles."
- **`[data-on]` and `[data-off]` are undocumented** — nothing in the anatomy, notes, API or a usage hint
  says the span holds two child spans, one with `data-on` and one with `data-off`, and that CSS reveals
  the right one from `:checked`. Add an example and a usage hint:

```html
<label class="atlas-switch">
  <input class="atlas-switch__input" type="checkbox" role="switch" name="notify" checked>
  <span class="atlas-switch__label">Notifications</span>
  <span class="atlas-switch__state" aria-hidden="true"><span data-on>On</span><span data-off>Off</span></span>
</label>
```

and the hint: "The state word is two spans inside .atlas-switch__state, [data-on] and [data-off]; CSS
shows the word that matches :checked, so it never drifts from the control." No example in the spec uses
the state slot today.

Status: fixed in 1.79.0 (90845b6c). The state anatomy entry and the new On/Off state word example mark the span aria-hidden, a note and usage hints explain the two [data-on] / [data-off] spans and the aria-hidden rule, and the state word is exercised by an example.
### F4 (medium, component tokens and semantic roles): hover, invalid and disabled colours bypass the component token layer, and invalid uses the button-fill role

Section 23 draws the off-hover outline and thumb with `--atlas-color-border-strong`, the invalid outline
with `--atlas-color-action-danger-bg` (the danger **button fill**; checkbox `control.invalid`,
radio-group `input.border-invalid`, select and text-field all use `color.border.danger`), the disabled
fill, outline and thumb with `--atlas-color-bg-disabled`, `--atlas-color-border-subtle` and
`--atlas-color-text-disabled`, the label with `--atlas-color-text-primary` and the state word with
`--atlas-color-text-secondary`, while `_core/component-tokens.json` holds only the 11 `switch.*` tokens.
So the core contract's token list and all four native contracts expose none of those, overriding the
component tokens cannot restyle a hover, invalid or disabled switch, and the invalid role would follow a
future change to the danger button fill. The three tone hovers are `color-mix()` expressions with the
**thumb ink** mixed into the track at `state.hover`, and have no component tokens at all — note they
lighten the track in light theme and darken it in dark theme (danger tone thumb contrast 4.85:1 → about
4.17:1 light, 8.20:1 → about 6.90:1 dark, both still above the 3:1 non-text threshold), the opposite
direction to the brand hover, whose token darkens the light-theme track and lightens the dark-theme track
(thumb contrast rises in both: 7.55:1 → 10.23:1 light, 10.88:1 → 14.34:1 dark).

Fix in `_core/component-tokens.json`, under `switch.control`:

- `border-hover` → `{color.border.strong}`, "Switch track outline and thumb ink on hover when off."
- `invalid` → `{color.border.danger}`, "Switch track outline when invalid."
- `bg-disabled` → `{color.bg.disabled}`, "Switch track fill when disabled."
- `border-disabled` → `{color.border.subtle}`, "Switch track outline when disabled."
- `thumb-disabled` → `{color.text.disabled}`, "Switch thumb ink when disabled."

and at `switch` root and state: `root.text` → `{color.text.primary}` "Switch label text.",
`state.text` → `{color.text.secondary}` "Switch state word text."; and one hover token per tone
(`neutral-bg-hover`, `success-bg-hover`, `danger-bg-hover`) carrying the same expression the CSS uses
today (a `$extensions.atlas.expression` color-mix of the tone's thumb over its bg at `state.hover`, or a
plain semantic hover role if one is added). Use them in section 23 (swap the invalid role to the new
`invalid` token, which resolves to the same colour today), update the spec's `tokens` list, and rebuild so
the core contract, docs and four native contracts carry them. Pick one hover direction for the tones in
the same pass: mixing a fixed light thumb ink into a dark track lightens it; the brand hover darkened the
light-theme fill.

Status: fixed in 1.79.0 (90845b6c). New component tokens: control.border-hover, control.invalid (color.border.danger), control.bg-disabled, control.border-disabled, control.thumb-disabled, root.text and state.text; the CSS reads them, the invalid role moves from the danger action fill to the danger border. The three tone hovers stay color-mix over the tone bg and thumb component tokens (the token validator accepts only calc, clamp and em expressions), so overriding those tokens restyles the hover too.
### F5 (low, semantic token roles): label text uses the heading role and the 24px floor uses an icon role

- `.atlas-switch` sets `font-size: var(--atlas-typography-heading-h6-size)` and `line-height:
  var(--atlas-typography-heading-h6-leading)` (14/22) for unstyled body-weight label text; heading-h6
  also declares weight 600 and tracking the rule never sets. `body-base` is the same 14/22: switch both
  to `--atlas-typography-body-base-size` / `-leading` (no visual change). This is the last member of the
  checkbox / radio-group / switch trio still on heading-h6 (radio-group F2, checkbox F5).
- `.atlas-switch { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px pointer floor with an icon
  role. `--atlas-size-target-min` is the same 1.5rem: use it (show-more F2, footer F2, split-button F12,
  radio-group F2).
- Update the spec's `tokens` list: drop `--atlas-typography-heading-h6-size`,
  `--atlas-typography-heading-h6-leading` and `--atlas-size-icon-lg`; add
  `--atlas-typography-body-base-size`, `--atlas-typography-body-base-leading` and
  `--atlas-size-target-min`. (`--atlas-size-icon-lg` is not referenced anywhere else in section 23.)

Status: fixed in 1.79.0 (90845b6c). The root uses body-base size and leading and the target-minimum floor; the spec token list swaps heading-h6 size and leading and icon-lg for body-base size and leading and target-min.
### F6 (medium, docs accuracy and behaviour): the loading state does not stop the switch from changing

`aria-busy="true"` only dims the thumb (`opacity: var(--atlas-state-disabled)`) and sets `cursor:
progress` on the 40px input; the label still shows a pointer cursor, the input stays enabled and
toggleable, and `_core/atlas.js` has no switch code and its click blocker covers only buttons, icon
buttons and the fab. The "Syncing" example and the states list present loading as a state with no caveat,
so a reader assumes the switch locks while busy. Fix one way in the spec and CSS:

```css
.atlas-switch__input[aria-busy="true"] { cursor: progress; pointer-events: none; }
.atlas-switch:has(.atlas-switch__input[aria-busy="true"]) { cursor: progress; }
.atlas-switch:hover .atlas-switch__input:not(:checked, :disabled, [aria-invalid="true"], :user-invalid, [aria-busy="true"]) { ... }
```

and a usage hint "While aria-busy is set the thumb dims; pointer and Space changes are ignored — listen
for change and ignore it, or set disabled, until the save settles." (If pointer-events is not wanted,
document the app-side duty in a11y.notes instead.)

Status: fixed in 1.79.0 (90845b6c). The busy input sets pointer-events none, the root with a busy input gets cursor progress and pointer-events none, the off hover skips busy, and a usage hint says Space still toggles so the app should ignore change or set disabled until the save settles.
### F7 (low, accessibility metadata and notes): the aria list is one entry and the WCAG list misses focus and labelling

- `a11y.aria` is `["aria-busy"]`; the invalid example itself uses `aria-invalid="true"` and
  `aria-describedby="sw-i-err"`, and the docs never list them. Use
  `["aria-busy", "aria-describedby", "aria-invalid"]`.
- `a11y.wcag` is `["1.4.1", "1.4.11", "2.1.1", "2.5.3", "2.5.8", "4.1.2"]`. Add `1.3.1` (the wrapping
  label names the input), `2.4.7` (focus is visible through the shared ring) and `3.3.1` (the invalid
  state pairs with a message): `["1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "2.5.3", "2.5.8", "3.3.1",
  "4.1.2"]`.
- `a11y.notes` holds only two lines. Add: "Mark the state word aria-hidden=\"true\" so the accessible name
  does not change on toggle (F3)"; "Pair aria-invalid with a .atlas-field__error message linked by
  aria-describedby: the danger outline alone is not a message"; "Space toggles a native checkbox; Enter
  does nothing (unlike a button)". Rebuild so the docs, accessibility.md and the four native contracts
  print them.

Status: fixed in 1.79.0 (90845b6c). aria is aria-busy, aria-describedby and aria-invalid; wcag adds 1.3.1, 2.4.7 and 3.3.1; notes add the state-word aria-hidden rule, the aria-invalid message pairing and the Space vs Enter behaviour.
### F8 (low, docs wording): the states list prints bare and bracketed selectors with no description

Spec `states[].how` is `:checked`, `:disabled`, `[aria-busy="true"]`, `[aria-invalid="true"]`,
`[.atlas-switch:hover .atlas-switch__input]`, `[.atlas-switch__input:focus-visible]`, so the docs and
contract print `checked (:checked)`, `hover ([.atlas-switch:hover .atlas-switch__input])` and so on
(show-more F4, count F6, radio-group F5). The invalid selector is also narrower than the CSS
(`:is([aria-invalid="true"], :user-invalid)`). Rewrite as prose:

- checked: `default: no checked state shows a thumb at the inline start on the surface fill; :checked slides the thumb to the inline end and fills the track`
- disabled: `:disabled: the track and thumb flatten to the disabled fill and outline and the label dims; the switch cannot be changed`
- loading: `[aria-busy="true"]: the thumb dims to half opacity and the cursor turns to progress`
- invalid: `aria-invalid="true" on the input, or :user-invalid: the track outline turns to the danger colour; pair it with an error message`
- hover: `.atlas-switch:hover .atlas-switch__input:not(:checked, :disabled, [aria-invalid="true"]): a stronger outline and thumb on an unchecked, enabled switch (after F1)`
- focus: `:focus-visible on the input: the shared focus ring`

Rebuild so the contract, docs, accessibility.md and native contracts print the new states.

Status: fixed in 1.79.0 (90845b6c). States are selector plus prose: checked, disabled, loading, invalid, hover and focus.
### F9 (low, examples): an active state that does not exist, a documentation paragraph in the copied markup, stray markup, and a missing state-word example

- The sixth example is titled "Hover, active and focus", but section 23 defines only `:hover` and the
  shared focus ring — no `:active` rule exists in the section or the base (checkbox and radio-group
  carry the same title; radio-group F7). Retitle "Hover and focus".
- The same example's markup starts with `<p class="atlas-field__hint">Hover darkens the track. Tab to the
  sample to see the keyboard focus ring.</p>` — documentation copy anyone copying the page carries into
  their own, and its claim is wrong for the three tones (F4: the tone hover lightens the track in light
  theme). Drop the paragraph; F8's hover and focus state lines carry the explanation.
- The States and Sizes examples print `class="atlas-switch" >` (stray space before `>`); clean them, and
  drop the needless `<div class="atlas-stack">` wrapper on the single-switch "Label at the start" example
  (radio-group F7).
- Add the "On/Off state word" example from F3, and use it in the docs preview so the state slot is
  exercised by the examples.

Status: fixed in 1.79.0 (90845b6c). Hover and focus is retitled and its documentation hint is dropped; stray spaces are removed; Label at the start is no longer wrapped in atlas-stack; the On/Off state word example is added.
### F10 (low, docs: Do's, Don'ts and usage hints)

`doDont` is one fragment each: do "Use for instant settings", don't "Use when a Save button is needed
(checkbox)". Expand in the house style (radio-group F8):

- do: "Label the setting, not the state: the role announces on and off"; "Put the input and its label
  text inside one <label> so the text and the track are a single click target"; "Use for a setting that
  applies the moment it changes"
- dont: "Use when nothing applies until a Save button is pressed (checkbox)"; "Write \"On\" or \"Off\" in
  the label"
- `ai.usageHints` add: "Wrap the input in the .atlas-switch label with role=\"switch\": Space toggles it,
  Enter does nothing"; "data-size, data-tone and data-label-position go on the label root; data-tone sets
  the checked colour (brand by default)"; "With the state word, mark .atlas-switch__state aria-hidden=\"true\"
  and give it two spans, [data-on] and [data-off]"; "aria-invalid turns the outline to the danger colour:
  add a .atlas-field__error message and link it with aria-describedby".

Status: fixed in 1.79.0 (90845b6c). Do's cover labelling the setting, one label click target and instant settings; Don'ts cover the Save-button case and writing On/Off in the label; usage hints cover wrapping, root attributes, the state spans, aria-hidden and aria-invalid.
### F11 (low, component token docs): the six tone tokens all say "Switch checked track and thumb."

`_core/component-tokens.json`: `switch.neutral-bg`, `neutral-thumb`, `success-bg`, `success-thumb`,
`danger-bg`, `danger-thumb` each read "Switch checked track and thumb." — one token is one colour. Fix
descriptions: "Switch checked track fill (neutral tone).", "Switch thumb ink (neutral tone).", "Switch
checked track fill (success tone).", "Switch thumb ink (success tone).", "Switch checked track fill
(danger tone).", "Switch thumb ink (danger tone)." (`control.thumb` "Switch thumb ink in the on state." is
already accurate; describe the F4 additions in the same plain words.)

Status: fixed in 1.79.0 (90845b6c). The six tone token descriptions now name their tone and whether they are the track fill or the thumb ink.
### F12 (low, native contracts): Open (systemic)

The four generated native contracts mirror the core contract and their role rows are sound — Flutter
"native Switch with Semantics(label: ...)", Kotlin "Modifier.semantics { role = Role.Switch } plus native
Switch", React Native "accessibilityRole=\"switch\" plus accessibilityState checked", Swift ".isToggle
plus native Toggle" — but they carry the same thin aria list and WCAG list (F7), the selector-only
states (F8), only the 11 current component tokens (21 after F4) and no mapping for the loading,
invalid or disabled visual states to native props (e.g. Flutter Switch's onChanged null while busy, RN
disabled, Compose enabled = false). Open (systemic) until the build pass rebuilds them from the
corrected spec.

Status: fixed in 1.79.0 (90845b6c). The four native contracts are rebuilt from the corrected spec and carry the new aria and WCAG lists, the prose states and the 18 component tokens.
### F13 (medium, accessibility contrast): the invalid outline is invisible on a checked switch

Once F1 restores the invalid outline on a checked default-tone switch, the outline is still the danger
action fill against the checked track fill: 2px `#d5322f` on `brand.700` `#05588c` is 1.56:1 in light,
and `#f8877b` on `#84c7ff` is 1.33:1 in dark — both under the 3:1 that 1.4.11 asks of a state indicator.
The three tone switches lose the outline entirely (F1). On an unchecked switch the danger outline meets
4.85:1 light and 7.05:1 dark against the surface, so only the checked case fails. Fix: draw the invalid
cue outside the filled track, where it sits on the surface, rather than as a border merging into the
fill; for example give the input an outer ring that leaves a surface gap and coexists with the focus
ring:

```css
.atlas-switch__input:is([aria-invalid="true"], :user-invalid) {
  outline: var(--atlas-border-emphasis) solid var(--atlas-color-border-danger);
  outline-offset: var(--atlas-focus-ring-offset);
}
```

The offset leaves a gap of the real surface, so the ring meets 4.85:1 light / 7.05:1 dark; apply it after
the tone rules. `:focus-visible` draws the shared focus ring on the same `outline`, so while focused the
focus ring replaces the invalid ring (combine both with a `box-shadow` second ring if both must show);
the `aria-describedby` error message (F7) still names the problem. No current danger semantic role
reaches 3:1 against both checked fills (the light and dark fills point opposite ways), so a border
colour swap cannot fix this alone.

Status: fixed in 1.79.0 (90845b6c). The invalid state draws an outer ring (--atlas-border-emphasis solid, component invalid colour) with outline-offset from the focus offset token after the tone rules, so the cue sits on the surface at 4.85:1 light and 7.05:1 dark on a checked fill as well.
### F14 (low, CSS state consistency): the disabled state word stays at full strength

`.atlas-switch:has(.atlas-switch__input:disabled) { color: var(--atlas-color-text-disabled); }` dims
the label, but `.atlas-switch__state { color: var(--atlas-color-text-secondary); }` declares its own
colour and wins over the inherited disabled colour, so an On/Off word stays full-strength beside a
disabled switch. Fix in section 23:

```css
.atlas-switch:has(.atlas-switch__input:disabled) .atlas-switch__state { color: var(--atlas-color-text-disabled); }
```

and map it through the component `state.text-disabled` token from F4. The state span also sets only
`--atlas-typography-body-small-size` and inherits the root 22px line height; set
`--atlas-typography-body-small-leading` so it uses the full body-small role (add that token to the
spec's `tokens` list).

Status: fixed in 1.79.0 (90845b6c). The disabled state word inherits the disabled colour through `color: inherit` from the dimmed root, and the state span sets the body-small leading so it uses the full body-small role.

## Systemic notes from this pass

- Direction multiplier never flipped: `atlas.css` declares `--_dir: 1` on drawer, menu, toast, accordion,
  navbar, sidenav, menubar, toc, navigation-rail, bottom-sheet, lightbox and tree-view, and uses it in
  `translate`/`rotate`, but nothing in `atlas.css` or `atlas.js` ever sets it to -1 for RTL (`grep rtl`
  finds no rule). Switch F2 adds one more physical translate. One fix serves all of them: set
  `:root:dir(rtl) { --_atlas-dir: -1; }` and change each component root to `--_dir: var(--_atlas-dir, 1)`.
- `color.border.strong` equals `color.border.input` in both standard themes (neutral.500 light,
  neutral.300 dark): the unchecked hover rule on switch (F1), radio-group and checkbox changes nothing
  visible; already recorded under checkbox F3 / radio-group F1.
- Heading-h6 used as a body label role: switch F5 completes the trio; grep
  `--atlas-typography-heading-h6-size` in component sections after the fix for any remaining text-only use.
- The hover, invalid and disabled states of the form-family components still reach straight for semantic
  roles instead of component tokens (switch F4; radio-group F3). The component token layer needs one
  sweep across section 3's `--atlas-component-*` block, `_core/component-tokens.json` and
  `_core/platforms-native.mjs` together.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). `3aca5bd` verified this run: workflow run 51711608172, job `ci` success
completed 2026-12-25T02:50:37Z; job `visual` informational failure on Linux fonts only. Findings stay
open until applied, built, proved and their CI is green.
