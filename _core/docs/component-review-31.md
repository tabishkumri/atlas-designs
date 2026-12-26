# Atlas Design: component review notes (31)

Entry for radio-group (31 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `2263af9`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 31; next: range-slider (32 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `2263af9` (review 30) is verified: its `ci` job green (run 51688052150, job 159779397271, completed 23:47:10Z), its `visual` job (159779397695) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux); the superseded duplicate `15dace2` also passed `ci` (run 51687868176). Two passes ran for this component within minutes while the hourly run and a check-back overlapped: commits `742cb59` and `b6547b2` (typo fix) added an earlier review-31, and commit `d98ca2ac` superseded it; this consolidated file merges both passes into one entry and replaces both.

Resolution: applied in Atlas Design 1.71.0 (commit `11861ddf`, tag `v1.71.0`, CI run 51895318706). Findings still open are marked open below; the native-contract finding (F12) stays open (systemic).

## 31. radio-group (reviewed 25 Dec 2026)

Source read at main `2263af9` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/radio-group.json`, CSS section 22 in `_core/atlas.css`, no JS enhancer (`jsEnhancer: null`, `js: "none"`; `_core/atlas.js` holds no radio-group code — its only native-radio use is the rating component's own; native `fieldset` + `legend` + `input[type=radio]`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/radio-group.json`.

Present and correct: six HTML examples (canonical, vertical, horizontal, states, invalid with a message, hover/active/focus), CSS section 22 (column-flex fieldset reset to no border, margin or padding with a control gap; horizontal row with wrap and a 24px column gap; legend on label-medium with a block-end margin; item row flex with `cursor: pointer`; 16px ring painted with `appearance: none` and an emphasis border plus a `::before` dot scaled in; hover ring on `--atlas-color-border-strong`; checked ring plus dot; invalid ring on `[aria-invalid="true"], :user-invalid` while unchecked; disabled fill, ring, dot and dimmed label; reduced-motion guard). The spec's token list matches section 22 exactly (31 names each way, checked programmatically); no raw colours or lengths outside `0` and the dot's `scale(0|1)`. Contrast passes in both themes: unchecked ring `border.input` 4.65:1 light / 9.67:1 dark on the surfaced page; checked ring and dot `action.primary.bg` 7.55:1 light (brand.700 on white) and 9.35:1 dark (brand.300 on neutral.900); invalid ring 4.85:1 / 7.05:1; item label and legend `text.primary` 15.78:1 light / 19.70:1 dark on canvas and 16.93:1 / 16.93:1 on surface; focus draws the shared `:where(:focus-visible)` ring (`border.focus`, 2px, 2px offset; 7.55:1 light / 9.35:1 dark) on the native input. Target size is implemented by the label item: 24px floor at fine pointers, 44px on coarse pointers (`--atlas-size-tap-target`) with vertical centring. Native keyboard and grouping are correct: fieldset + legend name the group, each wrapping label names its radio, role radio and group match the semantics, no role=radiogroup is needed, arrows move and select, Space selects; checked is a shape change (dot inside a ring), not colour alone. The forced-colors block already paints `:checked` radios in Highlight/HighlightText so the dot survives. Contract props (`data-orientation`, `aria-describedby`), slots, states and a11y mirror the spec; the four native contracts mirror the core contract (swift maps `radio` to `.isSelected` plus native Picker and `group` to the native control label, `aria-describedby` to `.accessibilityHint`).

### F1 (medium, CSS and docs accuracy): the hover rule overrides checked and invalid rings, and does nothing on unchecked radios in the standard themes

Same defect recorded for checkbox F3, and the specificity here is the same. `.atlas-radio-group__item:hover .atlas-radio-group__input:not(:disabled)` has specificity (0,4,0), above `:checked` (0,2,0) and above the invalid rule (0,3,0), so:

- hovering a checked radio replaces its brand ring (`color.action.primary.bg`, 7.55:1 light / 9.35:1 dark) with `border.strong` (neutral.500 light, neutral.300 dark), turning the checked ring grey while the dot stays brand;
- hovering an invalid radio replaces its danger ring with neutral, erasing the invalid cue;
- `border.strong` equals `border.input` in standard light and dark (both neutral.500 light, both neutral.300 dark), so an unchecked radio shows no hover change at all, and high-contrast dark moves neutral.100 to white rather than darkening.

The example "Hover, active and focus" says "Hovering an option darkens its ring" and its title promises an active state that section 22 does not style. Fix in section 22:

```css
.atlas-radio-group__item:hover .atlas-radio-group__input:not(:checked, :disabled, [aria-invalid="true"], :user-invalid) { border-color: var(--atlas-color-border-strong); }
```

Rename the example "Hover and focus" and drop the darkening sentence from its hint (see F7; the hover state line in F5 carries the explanation until `color.border.strong` differs from `color.border.input`; that token equality is systemic and already recorded under checkbox F3).

Status: fixed in 1.71.0 (11861ddf). The hover rule applies only to `:not(:checked, :disabled, [aria-invalid="true"], :user-invalid)`.

### F2 (medium, semantic token roles): label and centring use heading and quote roles, the 24px floor uses an icon role, and the ring offset is a physical shorthand

Same defects recorded for checkbox F5 (review 12 noted radio-group and switch sit on the same pattern and should be fixed in one pass); the physical-margin hygiene item is the same line as checkbox.

- `.atlas-radio-group__item` sets `font-size: var(--atlas-typography-heading-h6-size)` and `line-height: var(--atlas-typography-heading-h6-leading)` (14/22) for unstyled body-weight text; heading-h6 also carries weight 600 and tracking that the rule never sets. `body-base` is the same 14/22: switch both to `--atlas-typography-body-base-size` and `-leading` (no visual change).
- `.atlas-radio-group__input` centres with `margin: calc((var(--atlas-typography-quote-leading) - var(--atlas-size-icon-sm)) / 2) 0 0`; the quote role's 24px leading is 2px taller than the item's 22px line, so the circle sits 1px below the first line's centre (4px top margin instead of 3px). Use `var(--atlas-typography-body-base-leading)` (after the swap above; 3px top margin for the 16px circle).
- While touching that rule, replace the physical shorthand with logical properties: `margin-block: calc((var(--atlas-typography-body-base-leading) - var(--atlas-size-icon-sm)) / 2) 0; margin-inline: 0;` (nothing breaks in RTL today because the inline zeroes are symmetric; this is hygiene).
- `.atlas-radio-group__item { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px pointer floor with an icon role. `--atlas-size-target-min` is the same 1.5rem (the fix recorded for show-more F2, footer F2, calendar F11, checkbox F5); use it. `--atlas-size-icon-sm` stays for the 16px ring; `--atlas-size-tap-target` stays for the coarse-pointer rule.
- Update the spec's `tokens` list: drop `--atlas-typography-heading-h6-size`, `--atlas-typography-heading-h6-leading` and `--atlas-typography-quote-leading`; add `--atlas-typography-body-base-size`, `--atlas-typography-body-base-leading` and `--atlas-size-target-min`.

Status: fixed in 1.71.0 (11861ddf). Label and centring use the body-base typography, the margins are logical, and the 24px floor uses `--atlas-size-target-min`.

### F3 (medium, component tokens and semantic roles): the ring states bypass the border roles and the component token layer

Section 22 draws the ring with `--atlas-color-border-input`, the hover ring with `--atlas-color-border-strong`, the checked ring and dot with `--atlas-color-action-primary-bg` (the dot through the `input-text` component token), the invalid ring with `--atlas-color-action-danger-bg`, and the disabled fill, ring and dot with `--atlas-color-bg-disabled`, `--atlas-color-border-subtle` and `--atlas-color-text-disabled` directly, while `_core/component-tokens.json` holds only `radio-group.input.bg`, `radio-group.input.text` and `radio-group.legend.text`. So the core contract's token list and all four native contracts expose only three: a Flutter, Kotlin, React Native or Swift build from the contract has no mapped token for the checked ring, the hover ring, the invalid ring or the disabled fill (checkbox, by comparison, defines five control tokens for the same states), and overriding the component token recolours the dot but not its checked ring.

The invalid ring also uses `color.action.danger.bg`, the danger button fill role, where checkbox (`control.invalid`), select (`control.invalid`) and text-field (`control.border-invalid`) all use the outline role `color.border.danger`. The values coincide in all four themes today (danger.500 light, danger.300 dark; the action role matches in high contrast too), so contrast is safe, but a change to the button fill would drag the ring with it.

Fix in `_core/component-tokens.json`, under `radio-group.input`:

- `border` → `{color.border.input}`, "Radio ring colour.", cssVar `--atlas-component-radio-group-input-border`
- `border-hover` → `{color.border.strong}`, "Radio ring colour on hover.", cssVar `--atlas-component-radio-group-input-border-hover`
- `border-checked` → `{color.action.primary.bg}`, "Checked radio ring and dot colour.", cssVar `--atlas-component-radio-group-input-border-checked`
- `border-invalid` → `{color.border.danger}`, "Radio ring colour when invalid.", cssVar `--atlas-component-radio-group-input-border-invalid`
- `bg-disabled` → `{color.bg.disabled}`, "Radio fill when disabled.", cssVar `--atlas-component-radio-group-input-bg-disabled`
- `border-disabled` → `{color.border.subtle}`, "Radio ring colour when disabled.", cssVar `--atlas-component-radio-group-input-border-disabled`
- `dot-disabled` → `{color.text.disabled}`, "Radio dot colour when disabled.", cssVar `--atlas-component-radio-group-input-dot-disabled`

Use them in section 22 (border, hover border, checked border and dot, invalid border, disabled fill/ring/dot), replace the direct semantic variables in the spec's `tokens` list with these (keep `--atlas-color-text-primary` for the label and any token still used directly), and rebuild so the core contract, the docs and the four native contracts carry the expanded token list.

Status: fixed in 1.71.0 (11861ddf). The ring states move to eight component tokens (bg, border, border-hover, border-checked, border-invalid, bg-disabled, border-disabled, dot-disabled), the invalid ring is on border-danger, and `input-text` is gone.

### F4 (medium, accessibility metadata and notes): the WCAG list misses 1.4.1 and 2.4.7, the aria metadata is absent, and the group's naming and error wiring are undocumented

`a11y` is `pattern`, `roles`, `wcag`, `minTarget`, one note. Compared with checkbox and text-field/textarea/select:

- `wcag` is `["1.3.1", "1.4.11", "2.1.1", "2.5.8", "3.3.2", "4.1.2"]`. The section's own comment and the state description say the checked state is not colour alone (ring plus dot), so `1.4.1` applies; focus is visible through the shared `:where(:focus-visible)` ring, so `2.4.7` applies. Use `["1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.2", "4.1.2"]`. (Checkbox also omits 2.4.7; same pass.)
- no `aria` list, where text-field, textarea, select and field list `aria-describedby` and `aria-invalid`. Add `aria: ["aria-describedby", "aria-invalid"]`.
- notes only say "Do not add role=radiogroup on the fieldset." Add the rules the examples rely on but never state:
  - "The group's name is the `<legend>`, which must be the first child of the fieldset; each radio's name is the text of its own `<label>`."
  - "All radios in one group share a `name` attribute; without it every radio is its own tab stop and arrow keys do not move between them."
  - "One radio is a tab stop (the checked one, or the first when none is checked); arrow keys move and select inside the group."
  - "Put aria-invalid=\"true\" on every radio in the group (the CSS follows [aria-invalid=\"true\"] and :user-invalid on the input), and link the error message with aria-describedby on the fieldset pointing at the .atlas-field__error paragraph."

Rebuild so the docs and the four native contracts print the corrected WCAG list and notes.

Status: fixed in 1.71.0 (11861ddf). The aria metadata adds aria-describedby and aria-invalid, the WCAG list adds 1.4.1 and 2.4.7, and five notes cover naming, shared name and error wiring.

### F5 (low, docs wording): the states list prints bare selectors and omits hover, focus and :user-invalid

The spec's `states` are `checked (:checked)`, `invalid ([aria-invalid="true"])`, `disabled (:disabled)`, so the docs, accessibility.md and the contract print `checked (:checked)` and so on, with no description of what each state looks or does (the show-more F4, count F6, passkey F11 pattern). The invalid selector is also narrower than the CSS (`:is([aria-invalid="true"], :user-invalid)`) and than checkbox's own state, and the hover ring and focus ring that the CSS and the example rely on are not listed. Rewrite as prose, matching the shipped show-more wording:

- checked: `default: the checked radio shows a filled primary dot inside a primary ring (a shape change, not colour alone)`
- invalid: `aria-invalid="true" on the input, or :user-invalid: a danger ring on every unchecked radio; choosing one clears it`
- disabled: `:disabled: the radio and its label dim and cannot be changed`
- hover: `.atlas-radio-group__item:hover .atlas-radio-group__input:not(:checked, :disabled): a stronger ring on an unchecked, enabled radio` (after F1)
- focus: `:focus-visible on the input: the shared focus ring`

Rebuild so the contract, docs and accessibility.md print the new states.

Status: fixed in 1.71.0 (11861ddf). The states are written in words, including hover, focus and `:user-invalid`.

### F6 (low, docs keyboard): the keyboard list omits Tab into and out of the group

`keyboard` lists only "Arrow keys: Move and select (native)" and "Space: Select focused". The group's entry and exit is missing: native radio groups are one tab stop (the checked radio, or the first when none is checked), and Tab moves in and out. Choice-card's row in the accessibility docs already lists "Tab: Enter the group on the checked card and leave the group". Add the Tab row, for example:

```json
{ "keys": "Tab / Shift+Tab", "action": "Move into the group to the checked radio (or the first when none is checked), and out again" }
```

Status: fixed in 1.71.0 (11861ddf). A Tab keyboard row covers entering and leaving the group.

### F7 (low, examples): the Vertical example duplicates the canonical, documentation copy sits inside the copied markup, the hover example names an active style that does not exist, and the invalid group marks one radio required

- "Vertical" repeats the canonical example (vertical is already the default: column flex with a control gap) with a third option and a needless `<div class="atlas-stack">` wrapper; the "Horizontal" example carries the same wrapper. Drop the Vertical example (or make it a real new case, such as a hint and required example) and remove the wrappers.
- Example 6 is titled "Hover, active and focus", but section 22 defines only `:hover` and the shared focus ring — no `:active` rule exists for radios in the section or the base (checkbox's same-titled example matches). Retitle "Hover and focus".
- Example 6's markup starts with `<p class="atlas-field__hint">Hovering an option darkens its ring. Tab to the sample to see the keyboard focus ring.</p>` — documentation copy addressed to the docs reader that anyone copying the example carries into their own page (checkbox's hover example does the same). Drop the hint paragraph from the markup (F5's hover and focus state lines carry the explanation).
- The markup in Vertical, Horizontal and States has stray spaces before `>` (`class="atlas-radio-group" >`, `value="b" >`); clean it.
- In "States" the invalid group marks only the first radio `required` while every radio carries `aria-invalid="true"`. Native validation applies `required` to the whole group, but a reader copying the markup cannot tell; set `required` on every radio in the group (or none in a pure state demo).
- Nothing shows a group hint; add a short "With hint" example using `<p class="atlas-field__hint" id="…">` and `aria-describedby` on the fieldset, since F4 recommends that wiring.

Status: fixed in 1.71.0 (11861ddf). The examples were rewritten: a hint example, the wrapper divs removed, `required` on every radio, and the hover example carries no documentation hint.

### F8 (low, docs Do's and Don'ts and usage hints): the Do's and Don'ts are two fragments and the notes leave out defaults and error wiring

`doDont` is `do: ["Preselect a safe default when one exists"]`, `dont: ["Use for more than 7 options (select)"]`. Expand in the house style used by checkbox:

- do: "Put each radio's input and its label text inside one <label> so the text names the option and the whole row is clickable"; "Wrap the group in a fieldset whose legend names the choice, and preselect a safe default when one exists"
- dont: "Use for more than 7 options (select)"; "Use for an instant on/off setting (switch)"; "Give the radios in one group different name values: a group submits one value"
- `ai.usageHints` add: "Every radio in a group shares one name; only the checked radio's value is submitted"; "required on a radio makes the whole group required"; "Without a checked radio nothing is submitted for the group"; "Without data-orientation the group is a column; data-orientation=\"horizontal\" lays the items in a wrapping row"; "Attach an error line with aria-describedby on the fieldset pointing at the .atlas-field__error paragraph."

Status: fixed in 1.71.0 (11861ddf). The Do's, Don'ts and hints were expanded.

### F9 (low, component token docs): descriptions carry the icon-ink boilerplate and `input-text` names the wrong thing

In `_core/component-tokens.json`, `radio-group.input.bg` reads "Radio group input fill.", `radio-group.input.text` reads "Radio group input text and icon ink." and `radio-group.legend.text` reads "Radio group legend text and icon ink.". There is no icon in this component, and `input-text` colours the checked dot (`color` → `background: currentColor` on `::before`), not text (the same boilerplate recorded for datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17, pin-input F16, passkey-button F12). Fix the descriptions: "Radio circle fill when unchecked.", "Radio dot colour.", "Radio group legend text." (and describe the new tokens from F3 in the same plain words).

Status: fixed in 1.71.0 (11861ddf). The descriptions were rewritten (Radio circle fill when unchecked, Radio ring colour, Radio group legend text, and the rest of the eight tokens).

### F10 (low, semantic token roles): the dot inset uses a density layout token inside a fixed-size control

`.atlas-radio-group__input::before { inset: var(--atlas-density-space-px2); }` is scaled by `--atlas-density-scale`, so compact or comfortable density changes the dot size inside a 16px circle whose size does not change (the ring's border width stays 2px). The 2px inset equals the ring width: use `var(--atlas-border-emphasis)` (2px, already in the token list; the dot stays 8px at the default) or a dedicated size token, and drop `--atlas-density-space-px2` from the spec's token list.

Status: fixed in 1.71.0 (11861ddf). The dot inset uses `--atlas-border-emphasis`.

### F11 (low, accessibility, cross-component): a required radio group produces one error-summary row per radio

Not counted in radio-group's own CSS but found while checking how it is used in forms: error-summary (`_core/src/019-error-summary.js`) walks `form.elements` and adds an item for every invalid control, so a required radio group with none checked produces one row per radio — same group label, same native message, each linking to one input — instead of one row for the group. Fix in the error-summary validate loop: collapse radios that share a `name` into one item that links to the first radio (or the fieldset). Flagged for the build pass alongside the error-summary fixes.

Status: fixed in 1.71.0 (11861ddf). Error summary collapses radios sharing a name into one row named by the fieldset legend, linking to the first radio.

### F12 (low, native contracts): Open (systemic)

The four generated native contracts repeat the web a11y wording and stand behind where the web uses ARIA: their `tokens` list carries only the three current component tokens (ten after F3), `a11y.wcag` and `notes` repeat F4, `states` selectors will follow F5, `a11y.name.from` is the generic `["text"]` without saying the group name comes from the legend and each radio's from its label, `aria` maps only `aria-describedby` (F4 adds no new props because `aria-invalid` sits on the input slot), and `role` lists `radio` then `group` with the group mappings for Swift, Kotlin and React Native describing "the native widget" though the web group role sits on the fieldset root. Open (systemic) until the build pass rebuilds them from the corrected spec.

Status: open (systemic). The four native contracts still copy the web a11y wording.

## Systemic notes from this pass

- The checkbox F3 and F5 fixes reach radio-group (F1, F2); switch (40) is the last component of the same trio (section 23 still on heading-h6 and quote-leading).
- The component token layer is uneven across the form controls (F3): radio-group reaches directly for semantic roles for its ring states instead of component tokens, and uses the danger action-fill role where checkbox, select and text-field use the invalid-border role. Overriding component tokens cannot restyle a radio ring today.
- Pointer-target minimum still held by `--atlas-size-icon-lg` in radio-group and checkbox's `min-block-size`; the role is `--atlas-size-target-min` (radio-group F2, checkbox F5). Sweep the remaining components in one pass.
- Text-only component token descriptions still say "... and icon ink." (radio-group F9; list continued from passkey-button F12).
- Density spacing tokens used for fixed control geometry (radio-group F10): density should scale layout gaps, not the dot inside a fixed 16px radio.
- "Hover, active and focus" example titles and a `.atlas-field__hint` documentation paragraph inside the copied markup appear in checkbox and radio-group; neither section defines an `:active` rule (radio-group F7).
- Radio group inside an error-summary form (radio-group F11): error-summary should collapse radios sharing a name into one row.

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `2263af9` verified this run: `ci` job success (run 51688052150, job 159779397271, completed 23:47:10Z), `visual` job failure is the Linux baseline comparison (informational on Linux, same as previous passes).
