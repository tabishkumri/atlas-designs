# Atlas Design: component review notes (44)

Entry for toggle-button (44 of 116), reviewed 25 Dec 2026 at main `7e1a223e` (Atlas 1.67.9) and fixed in place
in Atlas Design 1.67.10, commit `443d9de7`, tag `v1.67.10`. CI verified for 443d9de7: workflow run 51795895008
job `ci` success at 2026-12-25T14:03:09Z (build check, DTCG schema, lifecycle proof, syntax check, validator
fixtures, smoke harness, smoke in Chromium, Firefox and WebKit, seven-width smoke, axe-core across every route,
canvas proof and headless proof), workflow runs 51795895004 and 51795900127 (`atlas`) success at
2026-12-25T14:00:28Z and 14:00:03Z; the `visual` job is informational (continue-on-error) and failed on its
known Linux-vs-macOS fonts only. The tag v1.67.10 is pushed. The GitHub Release object is held for the owner's
yes (queued under the tabishkumri account; the v1.67.9 release action still waits too). The automation state
carries cursor 44; next: transfer-list (45 of 116).

Resolution: the one open finding (F10, the disabled boundary and dark disabled ink) and the large-size heading role are applied in Atlas Design 1.84.0 (commit `4746b0ce`); the findings fixed in 1.67.10 stay as recorded.

## 44. toggle-button (reviewed 25 Dec 2026)

Source read at main `7e1a223e` (Atlas 1.67.9): spec in `_core/atlas.data.js`, contract
`_core/contracts/toggle-button.json`, CSS section 11 in `_core/atlas.css` (lines 4315-4390), JS enhancer
`_core/src/008-toggle-button.js`, `_core/component-tokens.json`, the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/toggle-button.json`, the generated docs
entry in `_core/docs/components.md` (line 1199), `_core/docs/accessibility.md` and `_core/build.mjs`.

Present and correct: spec, CSS section 11, JS enhancer, core contract, four native contracts, class registry,
docs entry, keyboard table (Enter, Space to activate the native button) and all five own examples existed.
The 28-token list matched the tokens section 11 read, checked programmatically (none missing, none unused),
and after the fixes it still matches at 28 tokens. No raw colours, no `!important`, logical properties
throughout, the focus ring from the base `:focus-visible` rule, and the coarse-pointer rule already raised the
button to the 44px tap target via `--atlas-size-tap-target`. Contrast at rest and in pressed states (WCAG
1.4.3 text and 1.4.11 boundary): light rest text 8.79:1 on `color.action.secondary.bg`, hover 7.45:1, active
5.65:1, rest outline 5.01:1 on the canvas and 5.37:1 on the surface; pressed text 7.55:1 on
`color.action.primary.bg`, pressed hover 10.23:1, pressed active 13.47:1; dark rest text 12.55:1, hover
9.54:1, active 7.04:1, rest outline 7.58:1; pressed text 10.88:1, pressed hover 14.34:1, pressed active
16.93:1; disabled text 8.13:1 light. Native disabled blocks clicks, the enhancer ignores both disabled and
aria-disabled, and the enhancer's idempotent registration matches every other form component.

### F1 (high, CSS state cascade): a pressed disabled toggle turned pressed-hover on hover

`.atlas-toggle-button[aria-pressed="true"]:hover` (specificity 0,3,0) and `:active` sat before the disabled
rule (0,2,0) and beat it, so hovering a pressed toggle that was `disabled` or `aria-disabled="true"` painted
the pressed hover fill #00446e under the disabled ink #41464a (dark-on-dark) while its border went to
`border.subtle`; the same happened on pointer-down. Disabled buttons still match `:hover` in the browsers.

Status: fixed in 1.67.10 (443d9de7). The hover and active rules are scoped:
`.atlas-toggle-button:not([aria-pressed="true"], :disabled, [aria-disabled="true"]):hover` and `:active` for
the resting fill, and `.atlas-toggle-button[aria-pressed="true"]:not(:disabled, [aria-disabled="true"]):hover`
and `:active` for the pressed fills. Proven in Firefox: a pressed disabled toggle on hover stays #ebedef
(`color.bg.disabled`) and a pressed aria-disabled toggle on hover also stays #ebedef, while an enabled resting
toggle on hover reaches #bee0fe and a pressed one #00446e.

### F2 (medium, component token layer): only three tokens existed, so every state bypassed the layer

`_core/component-tokens.json` held only `root.bg`, `root.text` and `root.border`. The hover and active fills,
the pressed fill, outline and ink, the pressed hover and active fills, and the disabled fill, outline and ink
were drawn straight from semantic roles, so the core contract's 3-token list and the four native contracts
exposed none of them and overriding component tokens could not restyle any state. Same as time-picker F5,
textarea F5, text-field F5, tag-input F5 and switch F4.

Status: fixed in 1.67.10 (443d9de7). Added 9 tokens under `toggle-button` (12 in all), each an alias to a
distinct semantic role and each wired into section 11: `root.bg-hover`, `root.bg-active`, `pressed.bg`,
`pressed.text`, `pressed.bg-hover`, `pressed.bg-active`, `disabled.bg`, `disabled.text`, `disabled.border`. The
pressed outline reuses `pressed.bg` (one token per value); the spec token list was updated to the section's 28
tokens and the contract now carries 12 component tokens.

### F3 (medium, accessibility and CSS): the check glyph mirrored in RTL, borrowed the select chevron property and had no forced-colors state

The pressed check mark was drawn with `border-inline-end` + `border-block-end` on a rotated box using
`--atlas-chevron-rotate`, a local custom property that only the select wrapper sets. In right-to-left pages
the inline-end border is the left edge, so the tick mirrored into a backwards check, and the glyph depended on
another component's internal property (it was even listed in this spec's token list). In forced colors the
pressed fill is dropped and the block covered only checkbox, radio-group and switch, so the pressed state was
conveyed by the border glyph alone.

Status: fixed in 1.67.10 (443d9de7). The tick is now a clipped shape with the same polygon the checkbox uses
(`background: currentColor; clip-path: polygon(...)` on a 0.7em square), direction-neutral with no transform
and no borrowed property; `--atlas-border-heavy` and `--atlas-chevron-rotate` left the token list. The
`.atlas-toggle-button[aria-pressed="true"]` state joined the forced-colors block (Highlight fill and border,
HighlightText ink, forced-color-adjust: none), and the icon slot gets `order: -1` so a leading icon stays
first with the check before the label. Proven in Firefox: the pressed pseudo-element is 8.4px square with the
polygon clip-path and the pressed ink #41464a when disabled; the with-icon example puts the svg first at the
padding edge.

### F4 (medium, typography): the lg size dropped its leading and the sm rule repeated the base size

`.atlas-toggle-button[data-size="lg"]` set `heading-h5-size` (16px) without `heading-h5-leading`, leaving the
line box at 18px; `[data-size="sm"]` repeated the `body-small-size` the base rule already set.

Status: fixed in 1.67.10 (443d9de7). The lg rule adds `line-height: var(--atlas-typography-heading-h5-leading)`
and the sm rule keeps only `--_h`; `heading-h5-leading` joined the token list. Proven in Firefox: the lg toggle
computes 16px font on a 24px line-height.

### F5 (medium, accessibility metadata and contract): the name source was text only and the ARIA the component honours was undocumented

The contract set `a11y.name.from` to `["text"]` although a toggle can be named by `aria-label` or
`aria-labelledby`, and it did not add `aria-labelledby` as a prop. The spec's `a11y.aria` listed only
`aria-pressed` while the stylesheet and enhancer also honour `aria-disabled`, and `aria-label`,
`aria-labelledby` and `aria-describedby` were missing. The WCAG list lacked 1.4.3 (text contrast), 2.4.7 (focus
visible) and 2.5.8 (target size minimum).

Status: fixed in 1.67.10 (443d9de7). The spec sets `a11y.nameFrom` to `["text", "aria-label",
"aria-labelledby"]` (which adds `aria-labelledby` to the props), lists `aria-pressed`, `aria-disabled`,
`aria-label`, `aria-labelledby` and `aria-describedby` in `a11y.aria`, adds 1.4.3, 2.4.7 and 2.5.8 to the
WCAG list, and its five a11y notes cover the check glyph, aria-pressed true/false, the constant label,
type="button" and aria-disabled versus disabled. An `api.attributes` list (type=button|submit|reset, disabled,
aria-pressed, aria-disabled, aria-label, aria-labelledby, aria-describedby) added the native and ARIA props to
the core contract (8 props, up from 3) and the four native contracts; the docs entry gained its API line.

### F6 (medium, JS and docs): an aria-disabled submit toggle still submitted its form

With `aria-disabled="true"` the toggle's own click handler skipped the state flip, but the default native
activation still ran; on a `type="submit"` toggle that submitted the form. The shared capture guard that stops
activation for `aria-disabled` and `aria-busy` covers button, icon-button and fab only.

Status: fixed in 1.67.10 (443d9de7). `_core/src/007-shared-helpers-for-forms.js` adds
`.atlas-toggle-button[aria-disabled="true"]` to the guard selector. Proven in Firefox: a click on an
aria-disabled `type="submit"` toggle neither changed aria-pressed nor fired the form's submit event, and a
click on an aria-disabled toggle left aria-pressed unchanged.

### F7 (low, JS teardown): teardown left the aria-pressed the enhancer had added

Setup set `aria-pressed="false"` when the attribute was missing, and teardown only removed the click
listener; a torn-down or re-initialised toggle kept the generated attribute.

Status: fixed in 1.67.10 (443d9de7). Setup records whether it added the attribute and teardown removes it.
Proven in Firefox: `Atlas.init(holder)` set false on a fresh toggle and its teardown removed the attribute.

### F8 (low, contract and docs): the event detail was wrong, the states were selectors, and the API was silent

The event detail read `{value: boolean}` while the enhancer emits `{value, source}`; the three states were bare
selectors and omitted hover and active although the stylesheet styles both; there was no API block.

Status: fixed in 1.67.10 (443d9de7). The event detail is `{value, source}`; all five states (pressed, hover,
active, disabled, focus) are written in words and the disabled line names both `:disabled` and
`aria-disabled="true"`; the API block documents the attributes (see F5).

### F9 (low, docs, examples and related): thin guidance and two untested slots

Do/Don't had one line each; whenToUse and whenNotToUse were terse; the notes never said that aria-pressed is
not submitted with a form, that `type="button"` is required, or how several toggles group; no example used the
declared `.atlas-toggle-button__icon` slot or `aria-disabled`; the related list omitted button-group,
segmented-control and filter-pills, which all list toggle-button as related; data-size did not mark md as the
default.

Status: fixed in 1.67.10 (443d9de7). Do's and Don'ts now cover the constant label, type="button",
aria-pressed in markup, grouping in a button-group with role="group" and aria-label, not using colour alone,
not using a toggle for one-of-many, and not leaving an icon-only toggle unnamed. whenToUse, whenNotToUse,
usageHints (including that aria-pressed is not submitted and the atlas:change listener keeps a hidden input in
step) and commonMistakes were rewritten; related is switch, button, button-group, segmented-control,
filter-pills; variants mark md (default). Two examples were added: "Focusable disabled (aria-disabled)" and
"With icon" (two Pin toggles, off and on). The build validated every example against the contracts.

### F10 (low, contrast, open): disabled outline is invisible and dark disabled ink is under 4.5:1

Measured against the disabled fill: the disabled outline `color.border.subtle` on `color.bg.disabled` is
neutral.100 on neutral.100 in light and neutral.700 on neutral.700 in dark, **1.00:1** in both themes, and the
disabled fill against the canvas is 1.09:1 light / 2.06:1 dark; disabled text is 8.13:1 light but **3.24:1**
dark (`color.text.disabled` neutral.400 on neutral.700). Same field-family finding as time-picker F4,
textarea F4, text-field F3, tag-input F3 and switch F4.

Status: fixed in 1.84.0 (4746b0ce). The disabled outline token now aliases `color.border.strong` (3.96:1 light, 5.45:1 dark on the disabled fill, up from 1.00:1 in both themes) and the disabled ink aliases `color.text.placeholder`, which clears 4.5:1 in both themes (5.84:1 light, 5.45:1 dark) instead of 3.24:1 in dark. `color.text.disabled` stays the recorded disabled role for the components whose reviews kept it; the states prose now names the visible outline and the readable ink.

### F11 (low, native contracts): they mirrored the 3-token list, old props, selector states and text-only name source

All four native contracts carried the 3 tokens, 3 props, selector states and the `text` name source.

Status: fixed in 1.67.10 (443d9de7) by the rebuild after F2, F5 and F8: each native contract now carries 12
tokens, 8 props, the prose states and `name.from` text / aria-label / aria-labelledby.

## Systemic notes from this pass

- Disabled boundary 1.00:1 both themes and dark disabled ink 3.24:1: toggle-button F10 joins time-picker F4,
  textarea F4, text-field F3, tag-input F3 and switch F4.
- Forced-colors fill sweep (review 35): toggle-button is now in the block; segmented-control and the other
  fill-state components remain open.
- Button (component 9, review entry F4 and the lg line) still has the sm rule repeating `body-small-size` and
  the lg rule without `heading-h5-leading`; both are open in component-review-09-10.md and should be fixed
  when entries 9-25 are applied.
- The check glyph now uses the same clip-path polygon as checkbox; change both together if the tick changes.
- Positive: the activator is a real native button (no custom keyboard code needed), the specs-vs-stylesheet
  token list matched section 11 exactly before and after the fix, and the coarse-pointer 44px rule was
  already complete.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check` (all checks pass: 464
component tokens, 116 contracts, 118 specifications, 452 contrast checks), validator good fixture passes and
bad fixture exits 1, `node --check` on every `_core/*.mjs` and `_core/atlas.js`, DTCG schema good fixture and
export pass, `node _core/lifecycle-proof.mjs` 9 cases pass, and `node _core/smoke.mjs --harness` (134 routes
ok) on the Mac; `node _core/kit.mjs` rebuilt the kit zip for 1.67.10. Browser proof ran in Firefox on the Mac
(Chromium will not start on this Mac: GPU / icudtl.dat environment failure, same as review 43): toggle click
flips aria-pressed and fires atlas:change with {value: true, source: 'toggle-button'}, a toggle with no
aria-pressed is initialised to false and then flips, teardown removes the added aria-pressed, an aria-disabled
toggle does not flip, an aria-disabled submit toggle does not submit, a pressed disabled toggle on hover stays
#ebedef, hover reaches #bee0fe (resting) and #00446e (pressed), and the lg toggle computes 16px on a 24px
line-height. CI for 443d9de7 is green on all three engines and axe: ci run 51795895008 job `ci` success at
2026-12-25T14:03:09Z (visual informational only). Findings marked fixed above were applied, rebuilt, rechecked
and their CI is green.
