# Atlas Design: component review notes (31)

Entry for radio-group (31 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `2263af9`. Its findings are all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 31; next: range-slider (32 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `2263af9` (review 30) has its `ci` job green (run 51688052150, job 159779397271, 23:47:10Z on 24 Dec); its `visual` job (159779397695) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux).

## 31. radio-group (reviewed 25 Dec 2026)

Source read at main `2263af9` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/radio-group.json`, CSS section 22 in `_core/atlas.css`, no enhancer (spec `jsEnhancer: null`, `js: "none"`; `_core/atlas.js` holds no radio-group code — its only native-radio use is the rating component's own), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/radio-group.json`.

Present and correct: six HTML examples (canonical, vertical, horizontal, states, invalid with a message, hover/active/focus), CSS section 22 (column-flex fieldset with a reset border, margin and padding, `data-orientation="horizontal"` wrapping row, legend on label-medium with `margin-block-end`, item row flex with `cursor: pointer`, 16px ring painted with `appearance: none` and a `::before` dot scaled in, hover ring on `--atlas-color-border-strong`, checked ring plus dot, invalid ring on `[aria-invalid="true"], :user-invalid` while unchecked, disabled fill/ring/dot and dimmed label, reduced-motion guard), no JS enhancer (native `fieldset` + `legend` + `input[type=radio]`), contract, docs, class registry, and the spec's 31 tokens match section 22 exactly with no raw values in the section. Contrast passes in both themes: unchecked ring `border.input` 4.65:1 light / 9.67:1 dark on the surfaced page, hover `border.strong` the same, checked ring and dot `action.primary.bg` 7.55:1 light (brand.700 on white) and 9.35:1 dark (brand.300 on neutral.900), invalid ring 4.85:1 / 7.05:1, item label `text.primary` 16.93:1 / 16.93:1, legend `text.primary`; focus draws the shared `:where(:focus-visible)` ring (`border.focus`, 2px, 2px offset; 7.55:1 light / 9.35:1 dark). Native keyboard works: arrows move and select, Space selects the focused radio, Tab enters the group at the checked radio (or the first when none is checked) and leaves it. Target size is implemented: the item row has a 24px floor and a `@media (pointer: coarse)` 44px rule with vertical centring. Checked is a shape change (dot inside a ring), not colour alone. The forced-colors block already paints `:checked` radios in Highlight. Do's and Don'ts are accurate and lean; nothing to remove beyond F8.

### F1 (medium, component tokens and native contracts): checked, hover, invalid and disabled colours bypass component tokens, so the four native contracts map only three

Section 22 draws the ring with `--atlas-color-border-input`, the hover ring with `--atlas-color-border-strong`, the checked ring with `--atlas-color-action-primary-bg`, the invalid ring with `--atlas-color-action-danger-bg`, and the disabled fill, ring and dot with `--atlas-color-bg-disabled`, `--atlas-color-border-subtle` and `--atlas-color-text-disabled` directly, while `_core/component-tokens.json` holds only `radio-group.input.bg`, `radio-group.input.text` (the dot) and `radio-group.legend.text`. The core contract's token list and all four native contracts therefore expose only those three: a Flutter, Kotlin, React Native or Swift build from the contract has no mapped token for the checked ring, the hover ring, the invalid ring or the disabled fill (checkbox, by comparison, defines five control tokens for the same states). And because `:checked` sets the ring from `--atlas-color-action-primary-bg` rather than the component token, overriding the component token recolours the dot but not its ring.

Fix in `_core/component-tokens.json`, under `radio-group.input`: add

- `border` → `{color.border.input}`, "Radio ring colour."
- `border-hover` → `{color.border.strong}`, "Radio ring colour on hover."
- `border-checked` → `{color.action.primary.bg}`, "Checked radio ring colour."
- `border-invalid` → `{color.border.danger}`, "Radio ring colour when invalid." (F5)
- `bg-disabled` → `{color.bg.disabled}`, "Radio fill when disabled."
- `border-disabled` → `{color.border.subtle}`, "Radio ring colour when disabled."
- `dot-disabled` → `{color.text.disabled}`, "Radio dot colour when disabled."

Use them in section 22 (`--atlas-component-radio-group-input-border`, `-border-hover`, `-border-checked`, `-border-invalid`, `-bg-disabled`, `-border-disabled`, `-dot-disabled`), replace the direct semantic variables in the spec's `tokens` list with these, and rebuild so the core contract, the docs and the four native contracts carry them.

### F2 (low, semantic tokens): the 24px minimum target uses the icon size role

`.atlas-radio-group__item { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px pointer-target minimum with the icon size role. The pointer-target role exists at the same value: `--atlas-size-target-min` (1.5rem, no visual change). Fix in section 22: `min-block-size: var(--atlas-size-target-min);`, and in the spec's `tokens` list replace `--atlas-size-icon-lg` with `--atlas-size-target-min` (`--atlas-size-icon-sm` stays for the 16px ring). `--atlas-size-tap-target` stays for the coarse-pointer rule. The same icon-role minimum is still on `.atlas-checkbox`; sweep it in the same pass.

### F3 (low, CSS alignment): the ring offset is computed from the quote line-height, not the item's own line-height

`.atlas-radio-group__item` sets `font-size: var(--atlas-typography-heading-h6-size)` (14px) and `line-height: var(--atlas-typography-heading-h6-leading)` (22px), but `.atlas-radio-group__input` sets `margin: calc((var(--atlas-typography-quote-leading) - var(--atlas-size-icon-sm)) / 2) 0 0;` (4px, from the 24px quote leading). Centred on the item's 22px line box the 16px ring needs 3px, so it sits 1px low against the first line of the label. Fix in section 22: use `--atlas-typography-heading-h6-leading` in the calc, and in the spec's `tokens` list drop `--atlas-typography-quote-leading` (already present: heading-h6-leading). `.atlas-checkbox__input` carries the identical line; fix both in one pass.

### F4 (low, docs accuracy and contract states): every state line is a bare selector, invalid omits `:user-invalid`, and hover and focus are states but are not listed

Spec `states` is checked (`:checked`), invalid (`[aria-invalid="true"]`), disabled (`:disabled`), so the docs, accessibility.md and the contract print `checked (:checked)` and so on, with no description of what each state looks or does (the show-more F4, count F6 and captcha F8 pattern). The invalid selector is also narrower than the CSS (`:is([aria-invalid="true"], :user-invalid)`) and than checkbox's own state (`[aria-invalid="true"], :user-invalid`), and the hover ring and focus ring that the CSS and the example rely on are not listed as states. Fix in `_core/atlas.data.js`:

- `checked`: `default: the checked radio shows a filled primary dot inside a primary ring (a shape change, not colour alone)`
- `invalid`: selector `[aria-invalid="true"], :user-invalid`; `invalid: the ring turns danger while no radio in the group is chosen; choosing one clears it`
- `disabled`: `:disabled: the radio and its label dim and cannot be changed`
- add `hover`: selector `.atlas-radio-group__item:hover .atlas-radio-group__input:not(:disabled)`; `hover: the ring darkens on pointer hover`
- add `focus`: selector `.atlas-radio-group__input:focus-visible`; `focus: the shared focus ring on the focused radio`

Rebuild so the contract, docs and accessibility.md print the new states.

### F5 (low, semantic tokens): the invalid ring uses the danger action-fill role instead of the invalid-border role

`.atlas-radio-group__input:is([aria-invalid="true"], :user-invalid):not(:checked) { border-color: var(--atlas-color-action-danger-bg); }` is an outline drawn with the danger button fill role. The system has the outline role `color.border.danger` for invalid edges (checkbox `control.invalid`, select `control.invalid`, text-field `control.border-invalid` all map to it; the values coincide today — danger.500 light, danger.300 dark — but a change to the button fill would drag the ring with it). Fix: through F1's `radio-group.input.border-invalid` → `{color.border.danger}`, and replace `--atlas-color-action-danger-bg` with `--atlas-component-radio-group-input-border-invalid` in the spec's `tokens` list.

### F6 (low, accessibility docs): the WCAG list misses 1.4.1 and 2.4.7 and the keyboard table misses Tab

`a11y.wcag` is `["1.3.1", "1.4.11", "2.1.1", "2.5.8", "3.3.2", "4.1.2"]`. The section's own comment and the state description claim the checked state is not colour alone (ring plus dot), so 1.1.1... 1.4.1 applies; focus is visible through the shared `:where(:focus-visible)` ring, so 2.4.7 applies. `keyboard` lists only "Arrow keys: Move and select (native)" and "Space: Select focused"; it omits the native roving pattern that actually gets keyboard users in and out: Tab moves into the group at the checked radio (or the first when none is checked) and Tab again leaves the group. Fix: `wcag` → `["1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.2", "4.1.2"]`; add a keyboard row `Tab: Moves into the group at the checked radio (or the first when none is checked), and out again`; add to `a11y.notes`: "One radio is a tab stop (the checked one, or the first when none is checked); arrow keys move and select inside the group." Rebuild. (Checkbox also omits 2.4.7; same pass.)

### F7 (low, accessibility and usage docs): the group's naming rules are only in the hints, and the legend requirement is unstated

`a11y.notes` is one sentence: "Do not add role=radiogroup on the fieldset." The contract, docs and the four native contracts do not say that the group's accessible name is the `<legend>` (which must be the fieldset's first child), that each radio's name is its label text, or that all radios in the group must share one `name` attribute (without it each radio becomes its own tab stop with no arrow-key movement between them). The usage hints say "All radios share one name" and "Legend is the group label" but no hint says the legend must be the first child of the fieldset, what happens without `data-orientation` (vertical column), or that an error message is attached with `aria-describedby` on the fieldset pointing at the `.atlas-field__error` paragraph (only visible in the fifth example). Fix in `_core/atlas.data.js`: `a11y.notes` → ["Do not add role=radiogroup on the fieldset.", "The group's name is the <legend>, which must be the first child of the fieldset; each radio's name is its label text.", "All radios in one group share a name attribute; without it every radio is its own tab stop and arrow keys do not move between them."]; `ai.usageHints` add: "Without data-orientation the group is a column; data-orientation=\"horizontal\" lays the items in a wrapping row." and "Attach an error line with aria-describedby on the fieldset pointing at the .atlas-field__error paragraph." Rebuild.

### F8 (low, examples): the vertical example duplicates canonical, the hover example names an active style that does not exist, and a documentation hint is inside the copied markup

- Example 2 "Vertical" repeats example 1 "Canonical" (also a vertical group of the same "Plan" legend); it adds a third option only, and nothing says what varies.
- Example 6 is titled "Hover, active and focus", but section 22 defines only `:hover` and the shared focus ring — there is no `:active` rule anywhere in the section or the base for radios.
- Example 6's markup starts with `<p class="atlas-field__hint">Hovering an option darkens its ring. Tab to the sample to see the keyboard focus ring.</p>` — documentation copy addressed to the reader of the docs site that anyone copying the example carries into their own page (checkbox's hover example does the same).
- Example 2 and example 4 carry stray whitespace from the generator (`class="atlas-radio-group" >`, `value="b" >`).

Fix in `_core/atlas.data.js`: remove the "Vertical" example; retitle example 6 "Hover and focus" and drop the hint paragraph from its markup (F4's hover and focus state lines carry the explanation); trim the stray spaces in the remaining example markup.

### F9 (low, component token docs): "and icon ink" on a component with no icons

`_core/component-tokens.json`: `radio-group.input.text.$description` reads "Radio group input text and icon ink." — the token is the inner dot (and, after F1, the checked ring) and the component has no icons; `radio-group.legend.text.$description` reads "Radio group legend text and icon ink.". Fix: "Radio dot colour.", "Radio group legend text." (plus the F1 new descriptions; the same boilerplate recorded for datetime F6, count F8, footer F6, coachmark F8, captcha, passkey-button F12).

### F10 (low, CSS hygiene): the ring offset uses a physical margin shorthand

`.atlas-radio-group__input { margin: calc(...) 0 0; }` sets the top margin through the physical shorthand; the house rule asks for logical properties so a layout stays direction-safe (the inline zeroes are symmetric, so nothing breaks in RTL — this is hygiene, and checkbox has the same line). Fix: `margin-block: calc((var(--atlas-typography-heading-h6-leading) - var(--atlas-size-icon-sm)) / 2) 0; margin-inline: 0;` (with F3's line-height swap).

### F11 (low, native contracts): Open (systemic)

The four generated native contracts copy the web a11y wording (F6, F7) and stand with only the three component tokens (F1 arrives only after the rebuild); `a11y.name.from` is `["text"]` without saying the group name comes from the legend and each radio's from its label; `role` lists `radio` then `group`, and the group mappings for Swift, Kotlin and React Native describe "the native widget" though the web group role sits on the fieldset root. Open (systemic) until the build pass rebuilds them from the corrected spec.

## Systemic notes from this pass

- Pointer-target minimum still held by `--atlas-size-icon-lg` in radio-group (and checkbox's `min-block-size`); the role is `--atlas-size-target-min` (radio-group F2). Sweep the remaining components in one pass.
- Text-only component token descriptions still read "... and icon ink." (datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17, pin-input F16, passkey-button F12, radio-group F9).
- A fixed-size input centred on the first text line off `--atlas-typography-quote-leading` while the label's own line-height is `heading-h6-leading` (radio-group F3; checkbox identical): 1px low in both.
- "Hover, active and focus" example titles and a `.atlas-field__hint` documentation paragraph inside the copied markup appear in checkbox and radio-group; neither section defines an `:active` rule (radio-group F8).
- Radio group inside an error-summary form (cross-component, not counted in the findings above): error-summary 019 walks `form.elements` and adds an item for every invalid control, so a required radio group with none checked produces one row per radio — same label, same native message, links to each input — instead of one row for the group. The error-summary validate loop should collapse radios that share a `name` into one item that links to the first radio (or the fieldset); flagged for the build pass alongside the error-summary fixes.

## Proof

Not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `2263af9` verified this run: `ci` job success (run 51688052150, job 159779397271), `visual` job failure is the Linux baseline comparison (informational on Linux, same on `3d1aa13`).
