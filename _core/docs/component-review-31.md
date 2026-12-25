# Atlas Design: component review notes (31)

Entry for radio-group (31 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `2263af9`. Its findings are all open: the review ran while the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 31; next: range-slider (32 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `2263af9` (review 30) is verified: its `ci` job green (run 51688052150, job 159779397271, completed 23:47:10Z), its `visual` job (159779397695) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux); the superseded duplicate `15dace2` also passed `ci` (run 51687868176).

## 31. radio-group (reviewed 25 Dec 2026)

Source read at main `2263af9` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/radio-group.json`, CSS section 22 in `_core/atlas.css`, no JS enhancer (`jsEnhancer: null`, `js: "none"`; `_core/atlas.js` holds no radio-group code; native `fieldset` + `input[type=radio]`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/radio-group.json`.

Present and correct: six HTML examples (canonical, vertical, horizontal, states, invalid with a message, hover/active/focus), CSS section 22 (column flex fieldset reset to no border or padding with a control gap, horizontal row with wrap and a 24px column gap, legend in label-medium, items at 24px floor and 44px on coarse pointers, 16px ring painted by `appearance: none` with a 2px emphasis border and a scale-in dot, checked ring, invalid ring, disabled ring and label, reduced motion). The spec's token list matches section 22 exactly (31 names each way, checked programmatically); no raw colours or lengths outside `0` and the dot's `scale(0|1)`. Contrast passes: ring 4.65:1 light / 9.67:1 dark (`border.input` on surface); checked ring and dot 7.55:1 light / 9.35:1 dark (brand.700 on white, brand.300 on neutral.900); invalid ring 4.85:1 light / 7.05:1 dark; focus ring 7.55:1 / 9.35:1 from the global `:where(:focus-visible)` rule with the 2px offset (the native input is the focusable element, so the ring draws on the circle); label and legend 15.78:1 light / 19.70:1 dark on canvas and 16.93:1 on surface. Target floor is met by the label item: 24px at fine pointers, 44px on coarse pointers (`--atlas-size-tap-target`), and the whole row clicks the radio. Native keyboard and grouping are correct: fieldset + legend name the group, each wrapping label names its radio, role radio and group match the semantics, no role=radiogroup is needed, arrows move and select, Space selects. Forced-colors override paints a checked radio Highlight/HighlightText with the dot visible. Contract props (`data-orientation`, `aria-describedby`), slots, states and a11y mirror the spec; the four native contracts mirror the core contract (swift maps `radio` to `.isSelected` plus native Picker and `group` to the native control label, `aria-describedby` to `.accessibilityHint`).

### F1 (medium, CSS and docs accuracy): the hover rule overrides checked and invalid rings, and does nothing on unchecked radios in the standard themes

Same defect recorded for checkbox F3, and the specificity here is the same. `.atlas-radio-group__item:hover .atlas-radio-group__input:not(:disabled)` has specificity (0,4,0), above `:checked` (0,2,0) and above the invalid rule (0,3,0), so:

- hovering a checked radio replaces its brand ring (`color.action.primary.bg`, 7.55:1 light / 9.35:1 dark) with `border.strong` (neutral.500 light, neutral.300 dark), turning the checked ring grey while the dot stays brand;
- hovering an invalid radio replaces its danger ring with neutral, erasing the invalid cue;
- `border.strong` equals `border.input` in standard light and dark (both neutral.500 light, both neutral.300 dark), so an unchecked radio shows no hover change at all, and high-contrast dark moves neutral.100 to white rather than darkening.

The example "Hover, active and focus" says "Hovering an option darkens its ring" and its title promises an active state that section 22 does not style. Fix in section 22:

```css
.atlas-radio-group__item:hover .atlas-radio-group__input:not(:checked, :disabled, [aria-invalid="true"], :user-invalid) { border-color: var(--atlas-color-border-strong); }
```

Rename the example "Hover and focus" and change the hint to "Tab to the sample to see the keyboard focus ring." (dropping the darkening sentence until `color.border.strong` differs from `color.border.input`; that token equality is systemic and already recorded under checkbox F3).

### F2 (medium, semantic token roles): label and centring use heading and quote roles, and the 24px floor uses an icon role

Same defect recorded for checkbox F5; review 12 noted radio-group and switch sit on the same pattern and should be fixed in one pass.

- `.atlas-radio-group__item` sets `font-size: var(--atlas-typography-heading-h6-size)` and `line-height: var(--atlas-typography-heading-h6-leading)` (14/22) for unstyled body-weight text; heading-h6 also carries weight 600 and tracking that the rule never sets. `body-base` is the same 14/22: switch both to `--atlas-typography-body-base-size` and `-leading` (no visual change).
- `.atlas-radio-group__input` centres with `margin: calc((var(--atlas-typography-quote-leading) - var(--atlas-size-icon-sm)) / 2) 0 0`; the quote role's 24px leading is 2px taller than the item's 22px line, so the circle sits 1px below the first line's centre. Use `var(--atlas-typography-body-base-leading)` (after the swap above); the 16px circle then gets a 3px top margin.
- `.atlas-radio-group__item { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px pointer floor with an icon role. `--atlas-size-target-min` is the same 1.5rem (the fix recorded for show-more F2, footer F2, calendar F11, checkbox F5); use it.
- Update the spec's `tokens` list: drop `--atlas-typography-heading-h6-size`, `--atlas-typography-heading-h6-leading` and `--atlas-typography-quote-leading`; add `--atlas-typography-body-base-size`, `--atlas-typography-body-base-leading` and `--atlas-size-target-min`.

### F3 (medium, semantic token roles and component tokens): the ring states bypass the border roles and the component token layer

Section 22 reaches for action-background roles and component tokens unevenly: the unchecked ring uses `--atlas-color-border-input` directly, the checked ring and the dot use `--atlas-color-action-primary-bg` (via the `input-text` component token), the invalid ring uses `--atlas-color-action-danger-bg`, and the hover ring uses `--atlas-color-border-strong`. Checkbox and select map these through component tokens and use `color.border.danger` for the invalid outline (`checkbox.control.invalid`, `select.control.invalid`, `text-field.control.border-invalid`); `color.action.danger.bg` is the danger button fill role. The values happen to be equal in all four themes today, so contrast is safe, but a theme or brand that overrides component tokens cannot restyle the radio ring, and the component carries 3 component tokens where checkbox carries 5. Fix in `_core/component-tokens.json` under `radio-group.input`, then section 22 and the spec's `tokens` list:

- add `border` → `{color.border.input}`, description "Radio circle outline when unchecked.", cssVar `--atlas-component-radio-group-input-border`;
- add `checked` → `{color.action.primary.bg}`, description "Radio circle outline and dot when checked.", cssVar `--atlas-component-radio-group-input-checked` (dot keeps or shares it);
- add `invalid` → `{color.border.danger}`, description "Radio circle outline when aria-invalid=\"true\" or :user-invalid.", cssVar `--atlas-component-radio-group-input-invalid`;
- in section 22 use those three for the ring (border, `:checked` border, invalid border), keeping `--atlas-component-radio-group-input-bg` for the fill;
- in the spec's `tokens` list replace `--atlas-color-border-input`, `--atlas-color-action-primary-bg` and `--atlas-color-action-danger-bg` with the three new component tokens (keep `--atlas-color-border-strong` for hover and the disabled tokens);
- rebuild so the core and four native contracts carry all six component tokens in their `tokens` list.

### F4 (medium, accessibility metadata and notes): the WCAG list misses 1.4.1, the aria metadata is absent, and the group's error wiring is undocumented

`a11y` is `pattern`, `roles`, `wcag`, `minTarget`, one note. Compared with checkbox and text-field/textarea/select:

- `wcag` is `["1.3.1", "1.4.11", "2.1.1", "2.5.8", "3.3.2", "4.1.2"]`; checkbox lists `1.4.1` (state is shape as well as colour), which this component also meets through the dot and the error message. Add `"1.4.1"`.
- no `aria` list, where text-field, textarea, select and field list `aria-describedby` and `aria-invalid`. Add `aria: ["aria-describedby", "aria-invalid"]`.
- notes only say "Do not add role=radiogroup on the fieldset." Add the rules the examples rely on but never state:
  - "Put aria-invalid=\"true\" on every radio in the group (the CSS follows [aria-invalid=\"true\"] and :user-invalid on the input), and link the message with aria-describedby on the fieldset."
  - "The legend names the group; each radio takes its name from the text inside its own <label>."
  - "The error message is a .atlas-field__error paragraph placed inside the fieldset after the options, with .atlas-field__hint for help text."

Rebuild so the docs and the four native contracts print the corrected WCAG list and notes.

### F5 (low, docs wording): the states list prints bare selectors and omits hover, focus and :user-invalid

The spec's `states` are `checked (:checked)`, `invalid ([aria-invalid="true"])`, `disabled (:disabled)`. Section 22 also follows `:user-invalid` in the invalid rule, has a hover rule and gets its focus ring from the global rule; none is recorded, and the contract/docs print bare selectors with no description (the pattern fixed for show-more F4, count F6, passkey F11). Rewrite as prose, matching the shipped show-more wording:

- checked: `:checked: the circle shows a brand ring with a filled dot inside`
- invalid: `aria-invalid="true" on the input, or :user-invalid: a danger ring on every unchecked radio`
- disabled: `:disabled: muted ring and label, not-allowed cursor`
- hover: `.atlas-radio-group__item:hover .atlas-radio-group__input:not(:checked, :disabled): a stronger ring` (after F1)
- focus: `:focus-visible on the input: the global focus ring`

### F6 (low, docs keyboard): the keyboard list omits Tab into and out of the group

`keyboard` lists only "Arrow keys: Move and select (native)" and "Space: Select focused". The group's entry and exit is missing: native radio groups are one tab stop (the checked radio, or the first when none is checked), and Tab moves in and out. Choice-card's row in the accessibility docs already lists "Tab: Enter the group on the checked card and leave the group". Add the Tab row, for example:

```json
{ "keys": "Tab / Shift+Tab", "action": "Move into the group to the checked radio (or the first one) and leave the group" }
```

### F7 (low, examples): the Vertical example duplicates the canonical, wrappers and stray spaces, and the invalid group marks one radio required

- "Vertical" repeats the canonical example (vertical is already the default: column flex with a control gap) with a third option and a needless `<div class="atlas-stack">` wrapper; the "Horizontal" example carries the same wrapper. Drop the Vertical example (or make it a real new case, such as a hint and required example) and remove the wrappers. The markup in Vertical, Horizontal and States has a stray space before `>` (`class="atlas-radio-group" >`); clean it.
- In "States" the invalid group marks only the first radio `required` while every radio carries `aria-invalid="true"`. Native validation applies `required` to the whole group, but a reader copying the markup cannot tell; set `required` on every radio in the group (or none in a pure state demo).
- "Hover, active and focus" → "Hover and focus" with the hint corrected in F1.
- Nothing shows a group hint; add a short "With hint" example using `<p class="atlas-field__hint" id="…">` and `aria-describedby` on the fieldset, since the notes from F4 recommend that wiring.

### F8 (low, docs Do's and Don'ts): the Do's and Don'ts are two fragments and miss the group's basics

`doDont` is `do: ["Preselect a safe default when one exists"]`, `dont: ["Use for more than 7 options (select)"]`. Expand in the house style used by checkbox:

- do: "Put each radio's input and its label text inside one <label> so the text names the option and the whole row is clickable"; "Wrap the group in a fieldset whose legend names the choice, and preselect a safe default when one exists"
- dont: "Use for more than 7 options (select)"; "Use for an instant on/off setting (switch)"; "Give the radios in one group different name values: a group submits one value"
- `ai.usageHints` add: "Every radio in a group shares one name; only the checked radio's value is submitted"; "required on a radio makes the whole group required"; "Without a checked radio nothing is submitted for the group".

### F9 (low, component token docs): descriptions carry the icon-ink boilerplate and `input-text` names the wrong thing

In `_core/component-tokens.json`, `radio-group.input.bg` reads "Radio group input fill.", `radio-group.input.text` reads "Radio group input text and icon ink." and `radio-group.legend.text` reads "Radio group legend text and icon ink.". There is no icon in this component, and `input-text` colours the checked dot (`color` → `background: currentColor` on `::before`), not text (the same boilerplate recorded for datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17, pin-input F16, passkey-button F12). Fix the descriptions: "Radio circle fill when unchecked.", "Radio group checked dot fill.", "Radio group legend text." (and describe the three new tokens from F3 in the same words).

### F10 (low, semantic token roles): the dot inset uses a density layout token inside a fixed-size control

`.atlas-radio-group__input::before { inset: var(--atlas-density-space-px2); }` is scaled by `--atlas-density-scale`, so compact or comfortable density changes the dot size inside a 16px circle whose size does not change (the ring's border width stays 2px). The 2px inset equals the ring width: use `var(--atlas-border-emphasis)` (2px, already in the token list; the dot stays 8px at the default) or a dedicated size token, and drop `--atlas-density-space-px2` from the spec's token list.

### F11 (low, native contracts): Open (systemic)

The four generated native contracts repeat the web a11y wording and stand behind where the web uses ARIA: their `tokens` list carries only the three current component tokens (six after F3), `a11y.wcag` and `notes` repeat F4, `states` selectors will follow F5, `a11y.name.from` is the generic `["text"]` (same as checkbox), and `aria` maps only `aria-describedby` (F4 adds no new props because `aria-invalid` sits on the input slot). Open (systemic) until the build pass rebuilds them from the corrected spec.

## Systemic notes from this pass

- The checkbox F3 and F5 fixes reach radio-group (F1, F2); switch (40) is the last component of the same trio (section 23 still on heading-h6 and quote-leading).
- The component token layer is uneven across the form controls (F3): radio-group reaches directly for action-background roles for its ring states instead of the border roles and component tokens checkbox and select use.
- Text-only component token descriptions still say "... and icon ink." (radio-group F9; list continued from passkey-button F12).
- Density spacing tokens used for fixed control geometry (radio-group F10): density should scale layout gaps, not the dot inside a fixed 16px radio.

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `2263af9` verified this run: `ci` job success (run 51688052150, job 159779397271, completed 23:47:10Z), `visual` job failure is the Linux baseline comparison (informational on Linux, same as previous passes).
