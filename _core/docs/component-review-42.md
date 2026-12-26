# Atlas Design: component review notes (42)

Entry for textarea (42 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `92cdd61` (code at 1.67.8; the
commits since the release touched `_core/docs` only). Its findings are all open: this pass ran while the
MacBook is off for the macOS reinstall (the Mac is not connected), and every fix below needs
`node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts, the native contracts and the docs,
which the GitHub API route cannot do. The automation state carries cursor 42; next: time-picker (43 of 116).
`_core/docs/component-review.md` still prints cursor 25 until the build pass edits it.

Resolution: applied in Atlas Design 1.82.0 (commit `57cfa08d`). All findings F1-F18 are fixed. The pass also collapsed the section into one base block, so the dead coarse rule and the duplicated declarations are gone.

CI verified this run: `92cdd61` (text-field review 41 docs commit) green — workflow run 51725177662, job `ci`
concluded success at 2026-12-25T04:38:37Z; the `visual` job is `continue-on-error: true` and failed on its
known Linux-vs-macOS fonts only (it does not fail the workflow). `12c014d` was verified green in the
previous run (run 51722478264).

## 42. textarea (reviewed 25 Dec 2026)

Source read at main `92cdd61` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/textarea.json`, CSS section 15 in `_core/atlas.css` (lines 4659-4694), JS enhancer
`_core/src/011-textarea.js` (section 11, `Atlas.forms`, `enhance('textarea', …)`), `_core/component-tokens.json`
(`textarea`, 3 tokens), the class registry (`.atlas-textarea`), the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/textarea.json`, the generated docs entry
in `_core/docs/components.md` (line 1145), `_core/docs/accessibility.md` (line 241) and `_core/build.mjs`
for the contract generation. The shared field styles (label, hint, error, counter, loading spinner) are
section 12; four more examples that carry a textarea live in the field spec ("Counter", "Label at the start",
"Floating label", "Max length with counter (0 / 2000)").

Present and correct: spec, CSS section 15, JS enhancer, core contract, four native contracts, class
registry, docs entry, keyboard table and the 9 own examples all exist. The spec's 32-token list equals the
32 `--atlas-*` names section 15 references, checked programmatically (none missing, none unused; the 3
component tokens are inside it). No raw colours, no `!important`, logical properties throughout, the shared
base `:where(:focus-visible)` rule draws the 2px focus ring (2px offset, `border.focus`). Contrast at rest:
text `text.primary` 16.93:1 light / 16.93:1 dark on the surface and 14.42:1 / 13.11:1 on the read-only fill;
placeholder 6.85:1 / 9.67:1; resting outline `border.input` 4.65:1 / 9.67:1; invalid outline
`action.danger.bg` 4.85:1 / 7.05:1. No leaked props in the contract (the 8 props all come from the
textarea's own examples and API). The enhancer exits early when there is no counter or no max, so a plain
textarea carries no side effects, and teardown removes the input listener. `data-resize="auto"` degrades
gracefully (`resize: none` + rows) where `field-sizing` is unsupported, and the 320px cap (128 × 2.5) holds.
The thresholds in the enhancer (0.8, 0.9, 1) match the docs' "80, 90 and 100 percent".

### F1 (high, CSS state cascade): disabled and read-only textareas keep the invalid inset ring

`.atlas-textarea:is([aria-invalid="true"], :user-invalid)` (line 4670) sets `border-color` and
`box-shadow: inset 0 0 0 …`. The read-only rule (4674) and the disabled rule (4675) come later at the same
specificity and override `border-color` and `background`, never `box-shadow`, so a disabled or read-only
textarea that also carries `aria-invalid="true"` paints the red inner ring over the disabled or read-only
fill. Same as text-field F2 and tag-input F1. Fix: scope the invalid rule to editable controls:

```css
.atlas-textarea:is([aria-invalid="true"], :user-invalid):not(:disabled, [readonly]) { … }
```

Status: fixed in 1.82.0 (57cfa08d). The invalid rule carries `:not(:disabled, [readonly])`, so a disabled or read-only textarea keeps its own border, fill and width.
### F2 (medium, CSS cascade): hovering an invalid textarea removes the danger border

`.atlas-textarea:hover:not(:disabled, [readonly])` (4669) has specificity (0,3,0) against the invalid rule's
(0,2,0), so on hover the border colour switches from danger to `border.strong` (= `border.input`) while only
the 1px inset shadow stays red. An invalid textarea visibly loses its red outline under the pointer. Fix:
exclude the invalid state from the hover rule, e.g.
`.atlas-textarea:hover:not(:disabled, [readonly], [aria-invalid="true"], :user-invalid)` (and pair with F3
so hover still changes something when the state is valid).

Status: fixed in 1.82.0 (57cfa08d). The hover rule excludes `[aria-invalid="true"]` and `:user-invalid`, so an invalid textarea keeps its danger outline under the pointer.
### F3 (medium, visual affordance): hover changes nothing

The hover rule (4669) sets `border-strong`, which equals `border-input` in both themes (#70757b light,
#c1c4c8 dark): resting and hovered outlines are the same colour (4.65:1 light / 9.67:1 dark identically
before and after). Same finding as text-field F4 and the tag-input systemic note. Fix: give hover a role
that differs from rest (a semantic hover role or a deliberate `border.strong` change — one decision for the
field family), and route it through a component token (`control.border-hover`, F5).

Status: fixed in 1.82.0 (57cfa08d). Hover reads the new `control.border-hover` token (`color.border.input-hover`), so the hovered outline differs from rest.
### F4 (medium, accessibility contrast): disabled and read-only boundaries are invisible or under 3:1

Measured against their own fills (1.4.11 asks 3:1 for UI boundaries):
- disabled: `border.subtle` on `bg.disabled` is neutral.100 on neutral.100 in light and neutral.700 on
  neutral.700 in dark: **1.00:1** in both themes, so the disabled field has no visible edge. Disabled text
  is 8.13:1 light but **3.24:1** dark on the disabled fill; disabled placeholder is the same 3.24:1 dark.
- read-only: `border.default` on `bg.input-readonly` is #dbdee1 on #ebedef **1.15:1** light and #565b61 on
  #2d3135 **1.91:1** dark; the read-only fill against the page canvas is 1.09:1 light / 1.50:1 dark; the
  disabled fill against the canvas is 1.09:1 light / 2.06:1 dark.

Fix: add component tokens for the disabled and read-only edge and text (F5) with roles that clear 3:1.
Measured candidates: `border.strong` on `bg.disabled` is 3.96:1 light / 5.45:1 dark and on
`bg.input-readonly` 3.96:1 light / 7.49:1 dark. Same as text-field F3, tag-input F3 and switch F4; one
decision on the disabled/read-only pair serves the field family.

Status: fixed in 1.82.0 (57cfa08d). Disabled takes `control.border-disabled` (`color.border.strong`, 3.96:1 light and 5.45:1 dark on the disabled fill), read-only reuses the field outline (3.96:1 light and 7.49:1 dark on the read-only fill), and disabled text and placeholder read `control.text-disabled`.
### F5 (medium, component token layer): only three tokens exist, so every state bypasses the component layer

`_core/component-tokens.json` holds only `root.bg`, `root.text` and `root.border`. The placeholder (4668),
hover border (4669), invalid border and ring (4671-4672), read-only fill and border (4674) and disabled
fill, border, text and placeholder (4676-4681) are drawn straight from semantic roles
(`color.text.placeholder`, `color.border.strong`, `color.action.danger.bg`, `color.bg.input-readonly`,
`color.border.default`, `color.bg.disabled`, `color.border.subtle`, `color.text.disabled`). The core
contract's 3-token list and the four native contracts therefore expose none of them, and overriding the
component tokens cannot restyle any state. Same gap as text-field F5, tag-input F5, switch F4 and
radio-group F3. Add under `textarea` in `_core/component-tokens.json`, mirror into the CSS and the spec
`tokens` list:

- `control.placeholder-text` → `{color.text.placeholder}`
- `control.border-hover` → the F3 role
- `control.border-invalid` → `{color.border.danger}` (F6), plus `invalid-ring` if the shadow stays (F2/F14)
- `control.bg-readonly` → `{color.bg.input-readonly}`, `control.border-readonly` → the F4 role
- `control.bg-disabled` → `{color.bg.disabled}`, `control.border-disabled` → the F4 role,
  `control.text-disabled` → the F4 role

Status: fixed in 1.82.0 (57cfa08d). textarea now carries `control.placeholder-text`, `control.border-hover`, `control.border-invalid`, `control.bg-readonly`, `control.bg-disabled`, `control.border-disabled` and `control.text-disabled` beside the three root tokens, and the CSS draws every state from them; the spec token list, core contract and four native contracts follow.
### F6 (medium, token role): the invalid outline borrows the destructive-action fill role

The invalid rule (4671-4672) uses `--atlas-color-action-danger-bg` — a destructive-button fill role — for a
border and its inset ring. The outline role is `--atlas-color-border-danger`. The values coincide today
(danger.500 light, danger.300 dark; 4.85:1 light / 7.05:1 dark on the surface), but the two roles are
separate: a brand or high-contrast override that retunes action fills would move the field outline with it.
Fix: use `color.border.danger` through the `control.border-invalid` component token (F5), and drop
`--atlas-color-action-danger-bg` from the spec `tokens` list.

Status: fixed in 1.82.0 (57cfa08d). The invalid outline reads `control.border-invalid` (`color.border.danger`), the destructive-action fill role is gone from the section and from the spec token list.
### F7 (medium, typography): lg uses the heading-h5 role on textarea text

`.atlas-textarea[data-size="lg"]` (4667) copies `--atlas-typography-heading-h5-size` and `-leading`
(16px/24px) while the weight stays `body-base` 400; heading-h5 is 600, so the rule takes half a heading role
for a form control (the misuse recorded for text-field F6, tag-input F4, switch F5, radio-group F2 and
checkbox F5). Fix: use the body-large role for lg (`--atlas-typography-body-large-size` /
`-leading`, the same 16/24, weight 400), keep body-base 14/22 for md and body-small 12/18 for sm; drop the
heading-h5 tokens from the spec `tokens` and add the body-large ones.

Status: fixed in 1.82.0 (57cfa08d). lg reads `body-large` size and leading; the heading-h5 tokens leave the spec token list.
### F8 (medium, CSS: dead rules and the coarse-pointer target): two blocks, one dead coarse rule, sizes flattened on touch

Section 15 opens `.atlas-textarea` three times inside the same layer:
- the first block (4664) sets `min-block-size: var(--_h)` and `padding-block: px4`; the second block
  (4684-4688) sets `min-block-size: calc(var(--_h) * 2.5)` (80 / 100 / 120px) and `padding-block: px8`, so
  the first block's `min-block-size` and `padding-block` never apply;
- the first coarse rule (4683, `min-block-size: max(var(--_h), var(--atlas-size-tap-target))`) is dead: on
  fine pointers 4684 overrides it, on coarse pointers 4694 does;
- the last coarse rule (4694) sets `min-block-size: calc(var(--atlas-size-tap-target) * 2.5)` = 110px for
  every size, so on a touch screen sm grows 80→110, md 100→110 and lg shrinks 120→110, and density
  (compact/spacious control sizes) is ignored.

Fix: one base block; on coarse pointers scale the size-aware height, for example
`min-block-size: calc(max(var(--_h), var(--atlas-size-tap-target)) * 2.5)` (or
`max(calc(var(--_h) * 2.5), calc(var(--atlas-size-tap-target) * 2.5))`), and delete the dead declarations.
Re-prove 80 / 100 / 120px on fine pointers and each size's ≥ 110px height on coarse pointers.

Status: fixed in 1.82.0 (57cfa08d). One base block sets `min-block-size: calc(var(--_h) * 2.5)` and the block padding, the dead coarse rule and the duplicated declarations are deleted, and the coarse rule reads `max(calc(var(--_h) * 2.5), calc(var(--atlas-size-tap-target) * 2.5))` so each size keeps its step and never drops below 110px on touch.
### F9 (medium, JS enhancer): the data-max soft limit overwrites an author's aria-invalid on init

`if (soft) ta.setAttribute('aria-invalid', n > max ? 'true' : 'false')` runs inside `render()`, which is
called once with `silent = true` at init. For a textarea with `data-max` and no `maxlength`, the init call
sets `aria-invalid="false"` unconditionally, clearing any `aria-invalid="true"` the author or server put on
it for its own validation; on every later input it toggles it back and forth. It also never touches the
paired `.atlas-field__error`, so after going over and back under the limit the error text can stay visible
with `aria-invalid="false"` (and when over, the aria-invalid cue appears with no error text). Fix: leave
`aria-invalid` untouched at init (only act from the first input), set it only when the over state changes,
and document that data-max soft-limit toggling leaves the error message to the author.

Status: fixed in 1.82.0 (57cfa08d). The enhancer tracks its own over state: an author's aria-invalid survives init, the attribute changes only when the script's own over state changes, and the header comment and a usage hint say the error message stays the author's.
### F10 (low, JS enhancer and docs): one written state has no style and data-max has no example

`render()` writes `counter.dataset.state` as `ok`, `limit` or `over`, but the counter rule in section 12
styles only `[data-state="over"]`; `limit` (the count exactly at max) is dead. `data-max` is in the
contract's API and read by the enhancer, yet no example uses it and nothing explains what it does (soft
limit vs the hard `maxlength`). Fix: style `limit` (or stop writing it), and add a "Soft limit" example
using `data-max` with a hint such as "Up to 280 characters; you can keep typing past the limit."

Status: fixed in 1.82.0 (57cfa08d). The counter's at-the-limit state is styled (secondary ink, danger ink past the limit), and a new Soft limit example uses `data-max` with a hint that the limit is soft.
### F11 (low, docs: states): raw selectors, and two styled states are missing from the list

`states[].how` prints raw selectors (`[aria-invalid="true"], :user-invalid`, `:disabled`, `[readonly]`,
`:focus-visible`) verbatim in the docs and contracts (show-more F4, count F6, text-field F10), and lists
only four states although section 15 styles two more (`:hover` 4669, `[aria-busy="true"]` 4682) and the
Loading example uses the field-control spinner. Rewrite as prose and add the two missing states:
- invalid: `aria-invalid="true"` on the textarea (or native `:user-invalid` after interaction) turns the
  outline to the danger colour and thickens it; pair it with a .atlas-field__error linked through
  aria-describedby; not shown on disabled or read-only fields (F1)
- disabled: `disabled` fills the field with the disabled surface, greys text and placeholder, blocks edits
  and sets a not-allowed cursor
- read only: `readonly` fills the field with the read-only surface, keeps the value focusable and
  selectable, and blocks edits
- loading: `aria-busy="true"` on the textarea sets the progress cursor; on the surrounding
  .atlas-field__control it shows the field spinner (see the Loading example)
- focus: `:focus-visible` draws the shared 2px focus ring outside the border
- hover: `.atlas-textarea:hover:not(:disabled, [readonly])` strengthens the outline on an enabled,
  editable field (once F3 makes the change visible)

Status: fixed in 1.82.0 (57cfa08d). The seven states are prose and say what each one does (invalid limited to editable fields, disabled, read only, loading, focus, hover, at the limit).
### F12 (low, API documentation): the API is native textarea attributes, and the docs never say so

`api.attributes` holds only `maxlength`, `data-max` and `data-resize`, so the contract's 8 props miss
everything the examples themselves use and everything a textarea needs: `rows` (in all nine examples),
`name`, `placeholder`, `required`, `readonly`, `disabled`, `autocomplete`, `minlength`, `cols`, `wrap`,
`dir`, `spellcheck`, `form`, `id` — the same builder gap as text-field F12. Also undocumented:
`data-atlas-label-remaining`, the string template `label$2` reads for the threshold announcement
("{n} characters remaining"); and the resize default is `vertical` (`resize: vertical`, 4687), which is
not in the `data-resize` enum (none / auto only). Fix: add `api.attributes` with the native attributes
(booleans detected by the build), document the remaining-string hook and the default resize, and rebuild so
the core and native contracts carry the props.

Status: fixed in 1.82.0 (57cfa08d). `api.attributes` lists data-size, data-resize, data-max, the remaining-label hook and the native textarea attributes, so the contract and the four native contracts carry them; a usage hint documents the remaining-string hook and the resize default.
### F13 (low, contract a11y typing): name.from is ["text"], aria-label and aria-busy are missing, no labelRequired

The generated contract says `a11y.name: { from: ["text"] }`. For a native textarea the text content is its
value, not its name; the accessible name comes from `<label for>`, `aria-label` or `aria-labelledby` (the
build special-cases text-field; line 1197 of `_core/build.mjs`). `a11y.aria` lists only `aria-describedby`
and `aria-invalid`, although the canonical example uses `aria-label` and the Loading example uses
`aria-busy`. And `a11y.labelRequired: true` is set only for text-field (build line 1204), so the textarea
contract carries no label-required flag. Fix: derive `name.from` for form controls as
`['label', 'aria-label', 'aria-labelledby']`, set `labelRequired` for every labelled control, add
`aria-label` and `aria-busy` to `a11y.aria`, rebuild.

Status: fixed in 1.82.0 (57cfa08d). The build already derives `name.from` from label, aria-label and aria-labelledby for field-rooted specs and sets labelRequired; `a11y.aria` now lists aria-label, aria-labelledby and aria-busy as well.
### F14 (low, variants defaults): data-size and data-resize carry no defaults

`variants` lists `sm, md, lg` and `none, auto` without `(default)` markers; the CSS defaults are md
(`--_h: var(--atlas-size-control-md)`, 4664) and vertical resize (4687). The contract carries no defaults.
Fix: write `md (default)` and `vertical (default)`, and rebuild.

Status: fixed in 1.82.0 (57cfa08d). Variants read `md (default)` and `vertical (default)`, and the contracts carry both defaults.
### F15 (low, docs: Do's, Don'ts, usage hints, a11y metadata)

`doDont` is one item each ("Use min-block-size, text can grow" reads like an internal note; "Announce the
count on every key" describes the component's own behaviour rather than authoring guidance),
`ai.usageHints` has three lines, `a11y.notes` one line, and the `wcag` list (1.3.5, 1.4.12, 3.3.2, 4.1.2)
omits 1.4.11 (the 3:1 boundary the component paints) and 2.5.8 (the minimum target it declares). Expand in
the house style (as text-field F13):

- do: "Give every textarea a visible label (a <label for> in .atlas-field); the placeholder is an example,
  never the label"; "Set maxlength for a hard limit, or data-max for a soft one; put the counter in
  .atlas-field__counter inside the same .atlas-field"; "Use data-resize=\"auto\" with rows for a field that
  grows with content"; "Link hint and error with aria-describedby and set aria-invalid=\"true\""
- dont: "Use the placeholder as the only label"; "Use a textarea for a single-line answer (text-field)";
  "Wrap a textarea in .atlas-field__control unless it is loading; the spinner is the only thing that
  needs it"; "Rely on the red outline alone: always pair aria-invalid with an error message"
- `ai.usageHints` add: "data-size sm|md|lg (default md) sets 80/100/120px min height with 12/14/16px text;
  data-resize none|auto (default vertical) turns resizing off or grows with content"
- `ai.usageHints` add: "data-max is a soft limit: without maxlength the enhancer sets aria-invalid when the
  count passes it; maxlength is the browser's hard cap"
- `ai.usageHints` add: "The threshold announcement reads data-atlas-label-remaining on the textarea or an
  ancestor; default '{n} characters remaining'"
- `ai.usageHints` add: "For loading put aria-busy=\"true\" on .atlas-field__control (field spinner) and on
  the textarea (progress cursor)"
- `a11y.notes` add: "Give every textarea a visible label linked with for/id, or aria-label"; "The counter
  is aria-hidden; the live region announces the remaining count when the text crosses 80, 90 and 100
  percent, not on every key"; "Set aria-invalid=\"true\" and link the .atlas-field__error with
  aria-describedby; never rely on the outline colour alone"; "On coarse pointers the field is at least 110px
  tall (the 2.5× control height)"
- add `aria-busy` and `aria-label` to `a11y.aria`; add `1.4.11` and `2.5.8` to `a11y.wcag`

Status: fixed in 1.82.0 (57cfa08d). Do's cover the visible label, the hard and soft limits with the counter placement, auto-grow and the linked hint and error; Don'ts cover placeholder-only labels, the wrong control, the needless control wrapper and colour-only invalid; the usage hints add size, resize, the soft limit, the remaining hook and loading; a11y gains five notes, aria-label and aria-busy, and wcag gains 1.4.11 and 2.5.8.
### F16 (low, examples): two hints are unlinked, three examples carry a floating-label leftover, and two hints read like build notes

- "Basic with counter" and "Auto-grow" give the hint an id (`a1-hint`, `a2-hint`) that the textarea never
  references with `aria-describedby`; the hint is visible but not announced. Add the reference (the Label
  examples do).
- "Sizes", "Label above (default)" and "Label at the start" set `placeholder=" "` on the textareas although
  no floating label is used; the single-space placeholder is only needed for `data-label-position="floating"`
  (field section 12). Remove it from the non-floating examples.
- The hints in "Basic with counter" ("Counter is announced at 80, 90 and 100 percent.") and "Auto-grow"
  ("Grows with content where field-sizing is supported.") describe the implementation to the end user
  instead of helping them fill the field; rewrite as practical hints such as "Up to 120 characters." and
  "Type as much as you need; the box grows."

Status: fixed in 1.82.0 (57cfa08d). The counter and auto-grow hints are linked with aria-describedby, the single-space placeholders leave the three non-floating examples, and the two implementation-flavoured hints read as practical help.
### F17 (low, keyboard docs): editing shortcuts are missing

The `keyboard` list covers Tab, Enter and the arrow/Home/End keys only. Add "Ctrl/Cmd+A: Select all" and
"Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z: Undo and redo typing", and note that Tab moves focus out of the field (no
tab character is inserted) — the same gap as text-field F14, worsened here because a textarea invites
long typing.

Status: fixed in 1.82.0 (57cfa08d). The keyboard table adds Ctrl/Cmd+A and Ctrl/Cmd+Z with Shift, and the Tab row says it never inserts a tab character.
### F18 (low, native contracts): they inherit the thin token list, raw states and missing props, and map busy to "Loading"

All four native contracts mirror the 3 tokens, the 4 raw-selector states and the 8 props; after F5, F11,
F12 and F14 land and the contracts are regenerated they follow the core. Two platform points, the same as
text-field F17: `aria-busy` maps to a "Loading" value/label in flutter (`Semantics(liveRegion: true,
value: "Loading")`), kotlin (`stateDescription = "Loading"`) and swift (`.accessibilityValue("Loading")`) —
a busy textarea can be validating or saving, not necessarily Loading (React Native's
`accessibilityState={{ busy: true }}` is correct); and the native a11y block has no `labelRequired`
(F13).

Status: fixed in 1.82.0 (57cfa08d). A textarea entry in `COMPONENT_ROLE_MAP` maps the multi-line native field, exposes busy as a state instead of a fixed Loading label and states that a label is required; the four native contracts are rebuilt.

## Systemic notes from this pass

- `color.border.strong` equals `color.border.input` in both standard themes: textarea's hover rule (F3)
  joins text-field F4 and tag-input's systemic note; one decision on a visible hover border role serves the
  field family.
- Form-family component token layer: textarea F5 joins text-field F5, switch F4, radio-group F3 and
  tag-input F5.
- Heading roles on body text: textarea F7 joins text-field F6, tag-input F4, switch F5, radio-group F2 and
  checkbox F5.
- Disabled boundary pair (`border.subtle` equal to `bg.disabled`, 1.00:1 in both themes) and read-only
  boundaries (1.15:1 light, 1.91:1 dark): textarea F4 joins text-field F3, tag-input F3 and switch F4.
- The invalid ring surviving disabled and read-only: textarea F1 joins text-field F2 and tag-input F1.
- The invalid cue disappearing under forced colors: section 125 has no textarea rule, so the inset shadow
  is dropped and the outline is forced to the system colour; invalid and valid look the same. Same gap as
  text-field F7, tag-input F2 and switch F1; add the textarea invalid rule alongside theirs.
- Contract `a11y.name.from` defaulting to `["text"]` for form controls, and `labelRequired` special-cased
  to text-field only: textarea F13 joins text-field F1 and F17.
- Native `aria-busy` mapped to a Loading label: textarea F18 joins text-field F17; `_core/platforms-native.mjs`
  still has no per-component override hook.
- Positive: the 32-token list is exact, rest fill/placeholder/invalid border come through component
  tokens (3 of them), the shared focus ring applies, the auto-grow fallback is clean and the enhancer
  tears down its listener.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). `92cdd61` verified this run: workflow run 51725177662, job `ci` success
completed 2026-12-25T04:38:37Z; job `visual` informational failure on Linux fonts only. Findings stay open
until applied, built, proved and their CI is green.
