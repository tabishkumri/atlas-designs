# Atlas Design: component review notes (41)

Entry for text-field (41 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `12c014d` (code at 1.67.8; the
commits since the release touched `_core/docs` only). Its findings are all open: this pass ran while the
MacBook is off for the macOS reinstall (the Mac is not connected), and every fix below needs
`node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts, the native contracts and the docs,
which the GitHub API route cannot do. The automation state carries cursor 41; next: textarea (42 of 116).
`_core/docs/component-review.md` still prints cursor 25 until the build pass edits it.

Resolution: applied in Atlas Design 1.81.0 (commit `408c01d1`). F1-F7 and F9-F17 are fixed. F8 (the attribute-observation leak) stays open: it needs the builder to stop recording a nested root's attributes into another root's contract, and that change makes the contract validator reject a nested root's own props at the outer element, so it is a shared builder-and-validator change with field F10. The four leaked props therefore remain in the text-field contract and the four native contracts; they leave the moment the builder pass lands.

CI for `12c014d` verified this run: workflow run 51722478264, job `ci` concluded success at
2026-12-25T04:19:05Z; the `visual` job is `continue-on-error: true` and failed on its known Linux-vs-macOS
fonts only (it does not fail the workflow).

## 41. text-field (reviewed 25 Dec 2026)

Source read at main `12c014d` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/text-field.json`, CSS section 13 in `_core/atlas.css` (lines 4529-4580), no JS enhancer
(`jsEnhancer: null`, `js: "none"`; label, hint, error and the loading spinner belong to the field enhancer
in section 12), `_core/component-tokens.json` (`text-field`, 6 tokens), the class registry
(`.atlas-text-field`), the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/text-field.json`, the generated docs
entry in `_core/docs/components.md` (line 1122), and `_core/build.mjs` for the contract generation.

Present and correct: spec, CSS section 13, core contract, four native contracts, class registry, docs entry
and the single anatomy part all exist; all 10 examples render complete markup. The spec's 36-token list
equals the 36 `--atlas-*` names section 13 references, checked programmatically (none missing, none
unused; the six component tokens are inside it). The coarse-pointer rule is implemented, not just
documented (`@media (pointer: coarse) { min-block-size: max(var(--_h), var(--atlas-size-tap-target)) }`),
so sm and md reach 44px on touch and lg stays 48px. The focus ring is the shared base
`:where(:focus-visible)` rule (2px, offset 2px, `border.focus`), 7.55:1 light / 9.35:1 dark on the surface
and 6.43:1 / 10.88:1 on the filled surface. No raw colours (only the `transparent` keyword on flush) and no
`!important`. Logical properties throughout; `email`, `url` and `tel` stay `direction: ltr` while other
text follows the page direction; month and week keep their native controls. Contrast passes at rest in both
themes: text `text.primary` 16.93:1 light / 16.93:1 dark on the surface, 14.42:1 / 13.11:1 on the read-only
fill; placeholder 6.85:1 / 9.67:1 on the surface and 5.84:1 / 11.25:1 on the filled surface; resting
outline `border.input` 4.65:1 / 9.67:1 on the surface (3.96:1 / 11.25:1 on filled); invalid outline
`border.danger` 4.85:1 / 7.05:1 (4.14:1 / 8.20:1 on filled); disabled text 8.13:1 light / 3.24:1 dark on
the disabled fill. Control heights are 32 / 40 / 48 by data-size.

### F1 (high, CSS cascade): an explicit data-appearance="outline" overrides disabled, read-only and invalid

`.atlas-text-field[data-appearance="outline"]` (line 4559) repeats the base border and background but sits
after `[readonly]` (4544), `:disabled` (4545) and the invalid rule (4540) at the same specificity (0,2,0),
so later wins. A field that writes `data-appearance="outline"` explicitly — which the Appearance example
itself does — therefore:
- keeps the enabled fill and the input outline when read-only or disabled (only the text colour and cursor
  still change);
- loses its danger border when invalid, leaving the 1px inset shadow red inside the normal border colour.

Fix: delete the redundant rule (the base `.atlas-text-field` rule is the outline look through the same
component tokens), or move it before the state rules and re-add state rules for all three appearances.
Deleting is cleanest; then re-prove invalid, disabled and read-only in outline, filled and flush.

Status: fixed in 1.81.0 (408c01d1). The redundant `[data-appearance="outline"]` rule is deleted: the base `.atlas-text-field` rule is the outline look through the component tokens, so disabled, read-only and invalid now win in every appearance.
### F2 (medium, CSS state cascade): disabled and read-only fields keep the invalid inset ring

`.atlas-text-field:is([aria-invalid="true"], :user-invalid)` (4540) sets `border-color` and
`box-shadow: inset 0 0 0 ...`. The read-only and disabled rules (4544, 4545) come later with the same
specificity and override `border-color` and `background`, never `box-shadow`, so a disabled or read-only
field that also carries `aria-invalid="true"` paints the red inner ring over the disabled or read-only
fill. Filled repeats it (4562 vs 4563); flush clears the shadow (4575) but keeps the 2px emphasis bottom
border when disabled (4573 vs 4577). Fix: scope the invalid rule to editable controls (matching tag-input
F1):

```css
.atlas-text-field:is([aria-invalid="true"], :user-invalid):not(:disabled, [readonly]) { ... }
```

and keep the invalid cue off disabled and read-only fields in the filled and flush rules too.

Status: fixed in 1.81.0 (408c01d1). The invalid rules (base, filled and flush) carry `:not(:disabled, [readonly])`, so a disabled or read-only field keeps its own border, fill and emphasis width.
### F3 (medium, accessibility contrast): disabled and read-only boundaries are invisible or under 3:1

Measured against their own fills (1.4.11 asks 3:1 for UI boundaries):
- disabled: `border.subtle` on `bg.disabled` is neutral.100 on neutral.100 in light and neutral.700 on
  neutral.700 in dark: **1.00:1** in both themes, so the disabled field has no visible edge. Disabled text
  is 8.13:1 light but **3.24:1** dark on the disabled fill (disabled controls are exempt from 1.4.3, but a
  filled/read-only-looking value at 3.24:1 is weak).
- read-only: `border.default` on `bg.input-readonly` is #dbdee1 on #ebedef **1.15:1** light and #565b61 on
  #2d3135 **1.91:1** dark; the read-only fill against the page canvas is 1.09:1 light / 1.50:1 dark.
- flush: the disabled underline against the canvas is 1.09:1 light / 2.06:1 dark; the read-only underline
  1.26:1 light / 2.87:1 dark.
- filled disabled repeats the 1.00:1 edge (4563).

Fix: add component tokens for the disabled and read-only edge and text (F5) with roles that clear 3:1.
Measured candidates: `border.strong` on `bg.disabled` is 3.96:1 light / 5.45:1 dark and on
`bg.input-readonly` 3.96:1 light / 7.49:1 dark; a dedicated `color.border.disabled` semantic role would
also serve switch and tag-input. Re-check all three appearances in both themes programmatically.

Status: fixed in 1.81.0 (408c01d1). Disabled and read-only fields take `control.border-disabled` (`color.border.strong`, 3.96:1 light and 5.45:1 dark on the disabled fill) and the read-only outline reads `control.border` (border.input, 3.96:1 light and 7.49:1 dark on the read-only fill); disabled text and placeholder read `control.text-disabled`. Re-measured in both themes across outline, filled and flush.
### F4 (medium, visual affordance): hover changes nothing

Base hover (4539), filled hover (4561) and flush hover (4572) set `border-strong`, which equals
`border-input` in both themes (#70757b light, #c1c4c8 dark). Resting and hovered borders are the same
colour (4.65:1 light, 9.67:1 dark identically before and after), and the example hint "Hover darkens the
border" is not true. Fix: give hover a role that differs from rest — a semantic hover role or a deliberate
change to `border.strong`, the equality recorded in tag-input's systemic notes — or remove the hover rule
and the hint. Wire the chosen role through a component token (`control.border-hover`, F5).

Status: fixed in 1.81.0 (408c01d1). Hover reads the new `control.border-hover` token (`color.border.input-hover`), so the hovered outline differs from rest; the hint in the renamed Hover and focus example states the real behaviour.
### F5 (medium, component token layer): only six tokens exist, so states and appearances bypass the component layer

`_core/component-tokens.json` holds `control.{bg, bg-disabled, border, border-invalid}`, `placeholder.text`
and `filled-bg`. The hover border, read-only fill and border, disabled border and text, base text colour,
and the border colours of filled and flush (4560, 4565) are drawn straight from semantic roles
(`color.border.strong`, `color.bg.input-readonly`, `color.border.default`, `color.border.subtle`,
`color.text.disabled`, `color.text.primary`, `color.border.input`). The core contract's 6-token list and
all four native contracts therefore expose none of them, and overriding the component tokens cannot
restyle an inner state or the appearances. Same gap as tag-input F5, switch F4 and radio-group F3. Add
under `text-field` in `_core/component-tokens.json` and mirror into generated CSS:

- `control.text` → `{color.text.primary}`, `control.text-disabled` → `{color.text.disabled}`
- `control.bg-readonly` → `{color.bg.input-readonly}`, `control.border-readonly` → `{color.border.default}`
  (or the F3 replacement)
- `control.border-disabled` → `{color.border.subtle}` (or the F3 replacement)
- `control.border-hover` → `{color.border.strong}` (only once F4 makes it differ)
- `invalid-ring` if the invalid cue stays a shadow (F16); use `control.border` in the filled and flush
  rules instead of `color.border.input`.

Use them in section 13, update the spec `tokens` list, rebuild, and confirm the four native contracts
carry the new list.

Status: fixed in 1.81.0 (408c01d1). text-field now carries `control.text`, `control.text-disabled`, `control.border-disabled` and `control.border-hover` beside the existing six, and the CSS draws the text, hover, disabled and read-only colours from them; the filled and flush rules read `control.border` instead of the raw role. The spec token list, core contract and four native contracts follow.
### F6 (medium, typography): lg uses the heading-h5 role on field text

`[data-size="lg"]` (4537) copies `--atlas-typography-heading-h5-size` and `-leading` (16px/24px) while the
weight stays `body-base` 400; heading-h5 is 600, so the rule takes half a heading role for a form control
(the heading-role misuse recorded for tag-input F4, switch F5, radio-group F2, checkbox F5). Fix: use the
body-large role for lg (`--atlas-typography-body-large-size` / `-leading`, the same 16/24), keep body-base
14/22 for md and body-small 12/18 for sm; drop `--atlas-typography-heading-h5-size` and `-leading` from the
spec `tokens` and add the body-large tokens. Re-prove heights: 32 / 40 / 48 at rest, 44 / 44 / 48 on
coarse pointers.

Status: fixed in 1.81.0 (408c01d1). lg reads `body-large` size and leading, md stays `body-base` and sm `body-small`; the heading-h5 tokens leave the spec token list. Heights stay 32/40/48 at rest and 44/44/48 on coarse pointers.
### F7 (medium, forced colors): the invalid cue disappears in Windows High Contrast

Section 125 has no text-field rule. Under `forced-colors: active` the invalid border colour is forced to
the system colour and the inset `box-shadow` is dropped, so invalid and valid fields look identical unless
the author adds error text. Fix: add a text-field invalid rule in the forced-colors block (125) using
system colours, for example an inset `Highlight` outline on the `:is([aria-invalid="true"], :user-invalid)`
state that coexists with the shared focus ring and with flush's bottom border. Same gap as tag-input F2
and switch F1.

Status: fixed in 1.81.0 (408c01d1). The forced-colors block gains a text-field rule that paints the invalid outline Highlight so High Contrast keeps the cue.
### F8 (medium, contract props / systemic): four attributes leak in from other components' examples

`_core/contracts/text-field.json` and all four native contracts list `data-atlas-mask`,
`data-atlas-transform`, `data-atlas-slider-number` and `data-variant` as text-field props. They belong to
masked-input and slider, whose examples put those attributes on an
`<input class="atlas-text-field atlas-masked-input …">` or `… atlas-slider__number` element:
`_core/build.mjs` records every `data-*`/`aria-*` attribute on any element carrying any component's root
class across all specs' examples (lines 1063-1076), so a nested root's own attributes land in every root
class it also carries. This is the attribute-observation leak recorded for field F10. Fix in the build:
record attributes for a root class only from the examples of the spec that owns that root (or skip
attributes another root class on the same element declares), and seed text-field's own API through
`api.attributes` (F12). Rebuild; the four stray props drop out of the core and four native contracts.

Status: open. The build fix was written and reverted the same pass: recording example attributes only for the root a spec owns removes the four leaked props, but the contract validator then rejects the nested root's own data attributes on the outer element (copy-button inside a button), so the build fails. The builder and the validator need to change together; this stays with field F10 as one shared fix.
### F9 (low, contract typing): data-size and data-appearance carry no defaults

`variants` lists `sm, md, lg` and `outline, filled, flush` without the `(default)` marker the build turns
into `default`, although the description says outline is the default and md is the md control size. The
generated core contract and the native contracts carry no defaults. Fix: write `md (default)` and
`outline (default)` in `variants` and rebuild.

Status: fixed in 1.81.0 (408c01d1). Variants read `md (default)` and `outline (default)`, and the core and native contracts carry `default: md` and `default: outline`.
### F10 (low, docs: states): raw selectors and no description of what each state does

`states[].how` is `[aria-invalid="true"], :user-invalid`, `:disabled`, `[readonly]`, `[aria-busy="true"]`,
`:focus-visible`, `:hover`, printed verbatim in the docs and contracts (show-more F4, count F6, tag-input
F8). Rewrite as prose and say what the CSS does:

- invalid: `aria-invalid="true"` on the input (or native `:user-invalid` after interaction) turns the
  outline to the danger colour and thickens it; pair it with a .atlas-field__error linked through
  aria-describedby; not shown on disabled or read-only fields (F2)
- disabled: `disabled` fills the field with the disabled surface, greys text and placeholder, blocks edits
  and sets a not-allowed cursor
- read only: `readonly` fills the field with the read-only surface, keeps the value focusable and
  selectable, and blocks edits
- loading: `aria-busy="true"` on the input sets the progress cursor; on the surrounding
  .atlas-field__control it shows the field's spinner (see the Loading example)
- focus: `:focus-visible` draws the shared 2px focus ring outside the border
- hover: `.atlas-text-field:hover:not(:disabled, [readonly])` strengthens the outline on an enabled,
  editable field (once F4 makes the change visible)

Status: fixed in 1.81.0 (408c01d1). The six states are prose that says what each one does (invalid limited to editable fields, disabled, read only, loading with the spinner, focus ring, hover outline).
### F11 (low, examples): the hover example claims a state that does not exist, and appearances are never tested in states

"Hover, active and focus" has no active state anywhere in section 13, and its hint "Hover darkens the
border" is untrue until F4 is fixed. Rename it "Hover and focus" and match the hint to the final hover
behaviour. The Appearance example shows the three looks at rest only; add examples that combine filled and
flush with invalid, disabled and read-only so F1-F3 are exercised on the page (the States example covers
the default outline look only).

Status: fixed in 1.81.0 (408c01d1). The example is now Hover and focus with a hint matching the visible change, and a new example puts filled and flush through invalid, disabled and read-only.
### F12 (low, API documentation): the API is native input attributes and the docs never say so

There is no `api` block, so the contract props hold only observed `data-*`/`aria-*` attributes; the native
input attributes are undocumented: `type`, `name`, `value`, `placeholder`, `autocomplete`, `inputmode`,
`dir`, `required`, `readonly`, `disabled`, `maxlength`, `minlength`, `pattern`, `min`, `max`, `step`,
`list`, `form`, alongside `data-size` and `data-appearance`. The shared skin is also used beyond the six
types in the description: datetime uses `input[type=date|time]` with `.atlas-text-field`, date-picker's
"Other native date and time inputs" example uses `type=time` and `type=datetime-local`, and field, slider
and output use `type=number`. Fix: add
`api.attributes` (for example `type=text|email|tel|url|month|week` as an enum, the rest as strings, the
boolean natives detected by the build), add a docs API line, and note the shared use in the description or
a hint. Rebuild so the core and native contracts carry the typed props.

Status: fixed in 1.81.0 (408c01d1). `api.attributes` lists the two data attributes with their defaults and the native input attributes with the type enum (text, email, tel, url, month, week, date, time, datetime-local, number, password, search, which are all the types the skin is used with), the form and aria attributes beside them; the contract props are typed, the usage hints note the shared date, time and number use, and the a11y notes say a label is required.
### F13 (low, docs: Do's, Don'ts, usage hints and accessibility metadata)

`doDont` is two items each, `ai.usageHints` four lines, `a11y.notes` one line ("Always set autocomplete."),
and `a11y.aria` lists only `aria-describedby` and `aria-invalid` although the loading state and the
contract props use `aria-busy`. Expand in the house style:

- do: "Give every field a visible label (a <label for> in .atlas-field); use the placeholder for an
  example, never the label"; "Set autocomplete and inputmode so phones show the right keyboard and
  password managers can fill"; "Use `dir="auto"` for text the user writes in any language"; "Link the error
  with aria-describedby and set `aria-invalid="true"`"; "Pick type=email, tel, url, month or week so native
  validation and pickers work"
- dont: "Use placeholder as the only label"; "Block paste or rewrite the value while the user types";
  "Rely on colour for invalid: pair the red outline with an error message"; "Use a text field for long
  answers (textarea) or secrets (password-field)"
- `ai.usageHints` add: "data-size sm|md|lg (default md) sets the 32/40/48px control height; data-appearance
  outline|filled|flush (default outline) picks the look"; "For loading put `aria-busy="true"` on
  .atlas-field__control (spinner) and on the input (progress cursor)"; "`aria-invalid="true"` on the input
  turns the outline to danger; link the .atlas-field__error with aria-describedby"; "Email, url and tel stay
  left-to-right on RTL pages; other types follow the page direction"; "date, time, datetime-local and
  number inputs keep .atlas-text-field inside datetime, field and output"
- `a11y.notes` add: "Always set autocomplete so browsers and password managers can fill the field"; "Set
  `aria-invalid="true"` on the input and link the .atlas-field__error with aria-describedby; never rely on
  the outline colour alone"; "Loading is `aria-busy="true"` on the input and on the surrounding
  .atlas-field__control for the field spinner"; "Use `dir="auto"` for free text; email, url and tel stay
  direction: ltr in RTL"; "On coarse pointers the control is at least 44px tall (sm and md grow from 32
  and 40px)"
- add `aria-busy` to `a11y.aria`.

Status: fixed in 1.81.0 (408c01d1). Do's cover the visible label, autocomplete and inputmode, dir auto, the linked error and the native types; Don'ts cover placeholder-only labels, blocked paste, colour-only invalid and the wrong controls; the usage hints add data-size, data-appearance, loading and direction; a11y gains aria-busy and seven notes.
### F14 (low, keyboard docs): the shortcut is not Mac-aware and month/week is not covered

"Ctrl+A, then type" ignores macOS, where select-all is Cmd+A (the repo writes Ctrl/Cmd elsewhere, for
example the builder). The table also describes plain text editing only, although the component documents
month and week inputs: in a native month/week control the arrow keys move between segments and change the
value, and on phones the OS picker takes over. Fix the row to Ctrl/Cmd+A and add a month/week row (or
note native segment editing in `a11y.notes`, as datetime did).

Status: fixed in 1.81.0 (408c01d1). The row reads Ctrl/Cmd+A, and a note covers native month and week segment editing and the OS picker on phones.
### F15 (low, CSS comment accuracy): the email/url/tel comment misdescribes the alignment

`.atlas-text-field:is([type="email"], [type="url"], [type="tel"], [dir="ltr"]) { direction: ltr; }`
correctly keeps those values left-to-right in RTL pages, but the comment above it says they "sit at the
inline end". With `direction: ltr` and `text-align: start` the text starts at the left edge in both
directions (inline-start in LTR, inline-end in RTL), so the phrase is wrong for LTR pages. Reword to
"Email, URL and tel values stay left-to-right (start at the left) on RTL pages; other types follow the page
direction", and note that `[dir="ltr"]` makes the rule a no-op on any explicit-ltr field.

Status: fixed in 1.81.0 (408c01d1). The comment now says the values stay left to right and start at the left edge on RTL pages, and that `[dir="ltr"]` makes the rule a no-op on an explicit-ltr field.
### F16 (low, invalid cue): a 1px inset shadow built from a border-width role

The invalid thickening is `box-shadow: inset 0 0 0 var(--atlas-border-default)
var(--atlas-component-text-field-control-border-invalid)`; `--atlas-border-default` is the 1px border width
used as a shadow spread to fake a 2px border (tag-input F2), while flush uses
`border-block-end: var(--atlas-border-emphasis)` and clears the shadow. Fix: pick one mechanism for all
three appearances — a real `border-width: var(--atlas-border-emphasis)` (border-box sizing keeps the
control heights) or an inset outline/shadow with its own component token (`invalid-ring`) — and use the
component token for its colour.

Status: fixed in 1.81.0 (408c01d1). One mechanism for all three appearances: the invalid cue is `border-width: var(--atlas-border-emphasis)` with the component token for its colour, border-box sizing keeps the heights and the inset shadow is gone.
### F17 (low, native contracts): they inherit the leaks, raw states and thin token list, and drop labelRequired

All four native contracts mirror the 11 props (4 leaked), the 6 raw-selector states and the 6 tokens; after
F5, F8, F10 and F12 land and the contracts are regenerated they follow the core. Two platform-mapping
points:
- `aria-busy` maps to `Semantics(liveRegion: true, value: "Loading")` (flutter), `stateDescription =
  "Loading"` (kotlin) and `.accessibilityValue("Loading")` (swift); React Native's `accessibilityState={{
  busy: true }}` is correct. A busy text field can be validating, not necessarily "Loading", so map busy
  state rather than a Loading label (or add a per-component override in `_core/platforms-native.mjs`, as
  tag-input F17 asks for its component).
- the core contract sets `a11y.labelRequired: true`, but the native `a11y` block (and its schema) carries
  only role, name, requiredAttrs, keyboard, wcag, minTarget and notes, so the native consumer never sees
  that a label is required; carry it in notes or add the field to the native a11y block and schema.

Status: fixed in 1.81.0 (408c01d1) for the parts the contracts can carry. A text-field entry in `COMPONENT_ROLE_MAP` maps the native field, exposes busy as a state rather than a fixed Loading label and states that a label is required; the a11y note carries labelRequired for the native consumer. The four native contracts are rebuilt.

## Systemic notes from this pass

- `color.border.strong` equals `color.border.input` in both standard themes: text-field's hover rule (F4)
  joins tag-input's systemic note; one decision on a visible hover border role serves the field family.
- Form-family component token layer: text-field F5 joins switch F4, radio-group F3 and tag-input F5.
- Heading roles on body text: text-field F6 joins tag-input F4, switch F5, radio-group F2 and checkbox F5.
- Disabled boundary pair (`border.subtle` equal to `bg.disabled`, 1.00:1 in both themes): text-field F3
  joins switch F4 and tag-input F3; read-only boundaries fail 3:1 in light (1.15:1) and dark (1.91:1).
- Attribute-observation leak into other contracts: text-field F8 is the same build-pass issue as field F10
  (masked-input and slider examples put their data attributes on an element that also carries
  `.atlas-text-field`); one fix in the observation pass clears both.
- Per-component native overrides: text-field F17 joins tag-input F17 (`_core/platforms-native.mjs` has no
  override hook yet).
- Positive: the coarse-pointer target rule implemented in CSS, the shared focus ring, and component tokens
  on the resting fill, placeholder and invalid border are the reference pattern for the field family.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). `12c014d` verified this run: workflow run 51722478264, job `ci` success
completed 2026-12-25T04:19:05Z; job `visual` informational failure on Linux fonts only. Findings stay open
until applied, built, proved and their CI is green.
