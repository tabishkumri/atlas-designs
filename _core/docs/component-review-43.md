# Atlas Design: component review notes (43)

Entry for time-picker (43 of 116), reviewed 25 Dec 2026 at main `f5be50c` (Atlas 1.67.8) and fixed in place
in Atlas Design 1.67.9, commit `8e600eeb`, tag `v1.67.9`. CI verified for 8e600eeb: workflow run 51790326498
job `check` success at 2026-12-25T13:13:56Z, workflow run 51790332943 job `check` success at
2026-12-25T13:14:03Z and workflow run 51790326550 job `ci` success at 2026-12-25T13:17:14Z (the build check,
DTCG schema, lifecycle proof, syntax check, validator fixtures, smoke harness, smoke in Chromium, Firefox and
WebKit, seven-width smoke, axe-core across every route, canvas proof and headless proof all passed); the
`visual` job is informational (continue-on-error) and failed on its known Linux-vs-macOS fonts only. The tag
v1.67.9 is pushed. The GitHub Release object could not be created from here: the connected GitHub account
(kingtabish) is not the owner of tabishkumri/atlas-designs and the app turned the request down, so the
release notes live in CHANGELOG.md and the release needs creating from the tabishkumri account. The
automation state carries cursor 43; next: toggle-button (44 of 116).

Resolution: the remaining open findings (F3 hover role, F4 disabled/read-only/popup boundaries, F12 the error message ownership, F15 the observed attributes) plus the forced-colors rule are applied in Atlas Design 1.83.0 (commit `6f6f3931`); the findings fixed in 1.67.9 stay as recorded.

## 43. time-picker (reviewed 25 Dec 2026)

Source read at main `f5be50c` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/time-picker.json`, CSS section 78 in `_core/atlas.css` (lines 9490-9576), JS enhancer
`_core/src/053-time-picker.js`, `_core/component-tokens.json`, the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/time-picker.json`, the generated docs
entry in `_core/docs/components.md` (line 1169), `_core/docs/accessibility.md` (line 242) and `_core/build.mjs`.

Present and correct: spec, CSS section 78, JS enhancer, core contract, four native contracts, class registry,
docs entry, keyboard table and the 3 own examples all exist. The spec's 45-token list equalled the 45
`--atlas-*` names section 78 referenced, checked programmatically (none missing, none unused; the 3
component tokens were inside it). No raw colours, no `!important`, logical properties throughout, and the
focus ring is drawn on the wrapper from the input's `:focus-visible` (2px outline, 2px offset,
`border.focus`). Contrast at rest: text `text.primary` 16.93:1 light / 16.93:1 dark on the surface;
placeholder 6.85:1 / 9.67:1; resting outline `border.input` 4.65:1 / 9.67:1; invalid border 4.85:1 / 7.05:1;
focus 7.55:1 / 9.35:1; active option border 3.96:1 / 7.49:1; ghost toggle text 10.23:1 / 9.35:1; popup text
16.93:1 / 13.11:1. The coarse-pointer rule already gave the root, toggle and options the 44px target. The
typed-entry parser understood 930, 9:30 pm and 21:30 and mapped Arabic-Indic digits; the enhancer exits
without an input, keeps DOM focus in the input with `aria-activedescendant`, and tears down its listeners and
observers. `data-resize` was not part of this component; nothing invented or stale in the examples.

### F1 (high, CSS state cascade): disabled and read-only pickers keep the invalid ring

`.atlas-time-picker:has(.atlas-time-picker__input[aria-invalid="true"])` set `border-color` and an inset
`box-shadow`. The disabled and read-only wrapper rules come later at the same specificity and override
`border-color` and `background`, never `box-shadow`, so a disabled or read-only picker that also carries
`aria-invalid="true"` paints the danger inner ring over its disabled or read-only fill. Same as textarea F1,
text-field F2 and tag-input F1.

Status: fixed in 1.67.9 (8e600ee). The invalid rule is scoped to editable inputs:
`.atlas-time-picker:has(.atlas-time-picker__input:is([aria-invalid="true"], :user-invalid):not(:disabled, [readonly]))`.

### F2 (medium, CSS and native state): native validation never showed the invalid frame

The wrapper styled invalid only from `[aria-invalid="true"]`. A native `<input type="time" required>` that
the browser rejects on submit only matches `:user-invalid`, so the native variant (which has no JS) showed
no danger border or ring until the author set `aria-invalid` by hand. The same gap is recorded for text-area
and tag-input.

Status: fixed in 1.67.9 (8e600ee). The wrapper rule now matches `:is([aria-invalid="true"], :user-invalid)`
on editable inputs, and the invalid state in the spec describes both cues.

### F3 (medium, visual affordance and contrast): hover changes nothing

The hover rule sets `border-strong`, which equals `border-input` in both themes (#70757b light, #c1c4c8 dark:
4.65:1 light / 9.67:1 dark before and after hover). Resting and hovered outlines are the same colour.
Same finding as textarea F3 and text-field F4; it is a field-family decision, not a component fix.


Status: fixed in 1.83.0 (6f6f3931). Hover reads the new `control.border-hover` alias of `color.border.input-hover`, so the hovered outline differs from rest in both themes, and the hover rule no longer covers an invalid or disabled field.

### F4 (medium, contrast): disabled, read-only and popup boundaries are under 3:1

Measured against their own fills (WCAG 1.4.11 asks 3:1 for UI boundaries):
- disabled: `border.subtle` on `bg.disabled` is neutral.100 on neutral.100 in light and neutral.700 on
  neutral.700 in dark: **1.00:1** in both themes, so the disabled field has no visible edge. Disabled text
  is 8.13:1 light but **3.24:1** dark on the disabled fill.
- read-only: `border.default` on `bg.surface-sunken` is #dbdee1 on #ebedef **1.15:1** light and #565b61 on
  #0a0b0c **2.87:1** dark.
- listbox popup: `border.default` on `bg.surface-raised` is #dbdee1 on #ffffff **1.35:1** light and #565b61 on
  #2d3135 **1.91:1** dark; the elevation shadow is the only edge in light.


Status: fixed in 1.83.0 (6f6f3931). The disabled outline takes `control.border-disabled` (`color.border.strong`, 3.96:1 light and 5.45:1 dark on the disabled fill); the read-only field and the listbox popup read the field outline token (`color.border.input`, 3.96:1 light / 7.49:1 dark on the sunken fill and 4.65:1 / 9.67:1 on the raised popup fill); the read-only edge token is removed because it repeated the field outline. Disabled text stays `color.text.disabled`, which is exempt from 1.4.3.

### F5 (medium, component token layer): only three tokens existed, so every state bypassed the layer

`_core/component-tokens.json` held only `root.bg`, `root.text` and `root.border`. The placeholder, hover
border, focus ring, invalid border and ring, disabled fill, border and text, read-only fill and border,
toggle ink and hover, popup fill, and option active and selected fills were drawn straight from semantic
roles, so the core contract's 3-token list and the four native contracts exposed none of them and overriding
component tokens could not restyle any state. Same as textarea F5, text-field F5, tag-input F5, switch F4.

Status: fixed in 1.67.9 (8e600ee). Added 14 tokens under `time-picker` (17 in all), each an alias to a
distinct semantic role and each wired into section 78: `control.placeholder-text`, `control.border-hover`,
`control.border-focus`, `control.border-invalid`, `control.bg-disabled`, `control.border-disabled`,
`control.text-disabled`, `control.bg-readonly`, `control.border-readonly`, `toggle.text`, `toggle.bg-hover`,
`popup.bg`, `option.bg-active`, `option.bg-selected`. The list's own outline stays on semantic
`color.border.default` because `control.border-readonly` already aliases that role and the build allows one
token per value in a component; the option active outline reuses `control.border-hover` and the popup text
reuses `root.text`.

### F6 (medium, token role): the invalid outline borrowed the destructive-action fill role

The invalid rule used `--atlas-color-action-danger-bg` (a destructive-button fill) for a border and ring;
the outline role is `--atlas-color-border-danger`. The values coincide today (danger.500 light, danger.300
dark; 4.85:1 / 7.05:1), but a brand or high-contrast override that retunes action fills would move the
field outline with it. Same as textarea F6.

Status: fixed in 1.67.9 (8e600ee). Both the border and the inset ring use
`--atlas-component-time-picker-control-border-invalid` -> `{color.border.danger}`;
`--atlas-color-action-danger-bg` left the spec token list.

### F7 (medium, typography): input text borrowed heading roles

`.atlas-time-picker__input` used `heading-h6-family/size/leading` (14px/22px heading role, weight 600 and
tracking 0.02em when inherited), `data-size="lg"` overrode only `heading-h5-size` (16px) so the leading
stayed 22px instead of 24px, and `sm` overrode only `body-small-size` without its leading. The listbox
popup also used `heading-h6-size`. Same misuse as textarea F7, text-field F6 and tag-input F4.

Status: fixed in 1.67.9 (8e600ee). The input uses `body-base` (14/22) with `body-small` (12/18) for sm and
`body-large` (16/24) for lg, and the list uses `body-base`; the heading tokens left the spec list and the
body tokens joined it.

### F8 (low, semantic tokens): the 24px floors used the icon size token

The toggle's minimum size and the option's `min-block-size` floor used `--atlas-size-icon-lg` (24px) where
the pointer-target role `--atlas-size-target-min` (same 24px) exists. Same as show-more F2 and listbox.

Status: fixed in 1.67.9 (8e600ee). Both floors use `--atlas-size-target-min`; `--atlas-size-icon-lg` left
the spec token list.

### F9 (medium, accessibility and contract): the accessible name source was `text`

The contract's `a11y.name.from` was `["text"]` for a labelled form control, and `aria-label`,
`aria-labelledby` and `aria-describedby` were missing from the documented `a11y.aria` list although the
third example used `aria-label` and the field error links through `aria-describedby`. Same as textarea F13,
text-field F1 and tag-input F12.

Status: fixed in 1.67.9 (8e600ee). The spec sets `a11y.nameFrom` to `["label", "aria-label",
"aria-labelledby"]` (matching text-field); `aria-label`, `aria-labelledby`, `aria-describedby` and
`aria-invalid` join `a11y.aria` and the contract props.

### F10 (medium, contract and API): native input attributes and message hooks were undocumented

The contract listed 11 props, all `data-*`; the input's `type`, `name`, `value`, `placeholder`, `min`, `max`,
`step`, `disabled`, `readonly`, `required`, `autocomplete` and `inputmode` were undocumented, and the four
`data-atlas-label-*` hooks the enhancer reads (choose-time, times, invalid, out-of-range) were nowhere in the
API. The contract builder only observes `data-*`/`aria-*` on the root, so a slot's native attributes never
reach props (systemic note below).

Status: fixed in 1.67.9 (8e600ee). `api.attributes` lists the four label hooks, the twelve native input
attributes and `aria-label`/`aria-labelledby`/`aria-describedby`/`aria-invalid`; the contract now carries 29
props and the four native contracts 30 each after regeneration; the a11y notes and AI hints explain the
hooks and the submitted-format rule.

### F11 (medium, JS teardown): teardown lost the input's name and never restored the input

The enhancer moved `name` to its generated hidden input, changed `type` to text and set placeholder,
autocomplete, inputmode, dir and the combobox ARIA. Its teardown removed the hidden input (with the name)
and only removed the ARIA attributes; a torn-down or re-initialised form lost the field's submitted name
and kept the text type and attributes. Same family as masked-input's authored-state cleanup.

Status: fixed in 1.67.9 (8e600ee). Setup captures the 14 original attributes and the class presence;
teardown clears custom validity, restores every attribute (removing the ones that were absent) and removes
the class it added.

### F12 (medium, JS error UX): the enhancer overwrote the field's error line and showed none without a field

`setError()` wrote into the first `.atlas-field__error` of the closest `.atlas-field`, replacing any authored
message and hiding and emptying it when the message cleared; without a `.atlas-field` wrapper (the
"24 hour, office hours" example) an invalid typed entry set `aria-invalid` and custom validity but showed no
message. Blocking form submission through the visible input works (constraint validation still applies to
unnamed inputs), but the error text belongs to the field component.


Status: fixed in 1.83.0 (6f6f3931). The enhancer creates its own message paragraph (`.atlas-time-picker__error` with the `.atlas-field__error` styling) directly after the component, links it with aria-describedby and hides it when empty; an authored `.atlas-field__error` is never overwritten, a picker outside `.atlas-field` still shows the message, and teardown removes the paragraph and restores aria-describedby. The a11y notes and a usage hint document the element and the field-less picker.

### F13 (low, JS robustness): an invalid locale threw RangeError and aborted enhancement

`new Intl.DateTimeFormat(locale(), ...)` was called without a guard for `data-atlas-locale` or an enclosing
`lang`; an invalid tag threw inside `enhance()` and stopped initialisation for that element (and any later
pickers in the same call).

Status: fixed in 1.67.9 (8e600ee). A local `intl(options)` wrapper tries the resolved locale and falls back
to `en` for both the hour cycle and `fmt`.

### F14 (low, JS API): the value setter cleared silently on a malformed value and left the display stale

`atlasTimePicker.value = 'bad'` set the value to null and cleared the hidden input with no message, while an
out-of-range value set an error; and the out-of-range branch cleared `hidden.value` without calling `write()`,
leaving the old text visible beside an empty submitted value.

Status: fixed in 1.67.9 (8e600ee). The setter now accepts an empty string to clear, shows the invalid error
for a malformed value and the out-of-range error for an out-of-range one, and writes the display in every
branch.

### F15 (low, JS observation and docs): the observer ignores data-atlas-value, data-atlas-name and an ancestor lang

The MutationObserver watched hour-cycle, step, min, max, locale and the root's own `lang`, so changing
`data-atlas-value` or `data-atlas-name` after init (or switching the language on an ancestor) does nothing;
changing min/max can also leave a committed value outside the new range. `data-atlas-value` is read at
init only, which the API does not say.


Status: fixed in 1.83.0 (6f6f3931). The observer now also watches `data-atlas-value` (resets the value), `data-atlas-name` (updates the submitted name) and the document's `lang` (rebuilds the labels and placeholder); when `data-atlas-min` or `data-atlas-max` changes it rebuilds the options and clears a value that is now out of range with the out-of-range message and a change event. A usage hint states the observed attribute contract.

### F16 (low, docs accuracy): the locale note, the placeholder Do and the keyboard table were wrong or thin

- The a11y note said "The native variant follows the page language for 12 or 24 hour display"; a native
  `input type=time` follows the browser/OS locale, not the page's `lang`.
- The Do "Show an example of the expected format as the placeholder" does not work for the native variant:
  browsers ignore `placeholder` on `input type=time`; only the listbox input has a placeholder (the enhancer
  fills one when none is set).
- The keyboard table omitted the editing shortcuts (Ctrl/Cmd+A, Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z).

Status: fixed in 1.67.9 (8e600ee). The note now says the browser locale and the listbox precedence
(data-atlas-locale, then lang, then en); the Do is listbox-specific and a Don't names the native placeholder
gap; the keyboard table adds both editing lines.

### F17 (low, docs, examples and states): states were selectors; examples missed sizes, disabled, read-only, invalid and locale

States were written as bare selectors (`input[aria-expanded="true"]`), and the three examples covered only
native canonical, listbox 12-hour and listbox 24-hour: no size, disabled, read-only, invalid/error or
localized example existed, so data-size, the error link and the message hooks were untested in markup.

Status: fixed in 1.67.9 (8e600ee). All six states are written in words; the description names native as the
default variant and md as the default size; four examples were added: Sizes (sm/md/lg), Disabled and
read-only (native disabled, listbox read-only), Invalid with error message (hint and error linked by
`aria-describedby`, min/max set) and Locale and translated labels (fr-FR, all four data-atlas-label-*
hooks). The build validated every example against the contracts; CI smoke and axe passed.

### F18 (low, native contracts): they mirrored the thin token list, prose-less states and old a11y

All four native contracts carried the 3 tokens, 11 props, selector states and the old `text` name source.

Status: fixed in 1.67.9 (8e600ee) by the rebuild after F5, F9 and F10: each native contract now carries 17
tokens, 30 props, the prose states and `name.from` label/aria-label/aria-labelledby. The combobox/listbox/
option role mapping was checked and matches the pattern.

## Systemic notes from this pass

- Contract props are flat: attributes documented for the input slot (name, value, min, max, step, disabled,
  readonly, required, placeholder, autocomplete, inputmode) now reach `props`, but the contract has no
  per-slot prop map, so a consumer cannot tell which props belong on the root and which on `.atlas-time-picker__input`
  (F10). The same is true for every input-wrapped component.
- Hover role equals rest in both themes (`border.strong` == `border.input`): time-picker F3 joins text-field
  F4, textarea F3 and tag-input's systemic note.
- Disabled boundary 1.00:1 and read-only 1.15:1 light / 2.87:1 dark: time-picker F4 joins textarea F4,
  text-field F3, tag-input F3 and switch F4.
- Invalid ring surviving disabled and read-only: time-picker F1 joins textarea F1, text-field F2 and tag-input F1.
- Invalid cue in forced colors: fixed in 1.83.0 with the other field components (section 125 now paints the time-picker invalid border Highlight). Original note: section 125 has no time-picker rule, so the inset ring is dropped and the
  outline is forced to the system colour; invalid and valid look alike. Same gap as text-field F7, tag-input
  F2, switch F1 and textarea (systemic note).
- Heading roles on body text: time-picker F7 joins textarea F7, text-field F6, tag-input F4, switch F5,
  radio-group F2 and checkbox F5.
- The component token layer: time-picker F5 joins textarea F5, text-field F5, switch F4 and tag-input F5.
- Positive: the 47-token list matched section 78 exactly after the fix, the enhancer's parser and escape/sync
  behaviour were sound, and the coarse-pointer sizing was already complete.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check` (all checks pass:
455 component tokens, 116 contracts, 118 specifications, 452 contrast checks), validator good fixture passes
and bad fixture exits 1, `node --check` on `_core/atlas.js`, and `node _core/smoke.mjs --harness` (134 routes
ok) on the Mac. A local Chromium run of `_core/a11y.mjs --route time-picker` could not start on the Mac
(GPU process / icudtl.dat environment failure), so the route was proven in CI instead: workflow run
51790326550 job `ci` success at 2026-12-25T13:17:14Z runs the three-engine smoke, seven-width smoke, axe
across every route, canvas proof and headless proof on 8e600eeb. Findings marked fixed above were applied,
rebuilt, rechecked and their CI is green.
