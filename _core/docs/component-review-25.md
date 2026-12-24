# Atlas Design: component review notes (25)

Entry for listbox (25 of 116), reviewed 24 Dec 2026 at Atlas 1.67.7, main `04c8330`. Its findings shipped in Atlas Design 1.67.8 (commit `f46171e`, tag v1.67.8, release 496393061). Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md` through `_core/docs/component-review-24.md`, before its `## Reviewed` list, and set the cursor to 25 of 116, next: masked-input (26 of 116).

## 25. listbox (reviewed 24 Dec 2026)

Source read at main `04c8330` (Atlas 1.67.7): contract `_core/contracts/listbox.json`, CSS section 20 in `_core/atlas.css`, the enhancer in `_core/src/016-listbox.js`, spec in `_core/atlas.data.js`, `_core/component-tokens.json`, the four native contracts and generated `_core/docs/components.md` and `_core/docs/accessibility.md`.

Present and correct: seven HTML examples (canonical, single, grouped, states, active and invalid, loading), CSS section 20, the enhancer, contract, docs, three component tokens (root background, text, border) wired into the section, the coarse-pointer 44px rule on options, the 24px floor, RTL-aware horizontal arrows, type-ahead, the check mark on selected (shape, not tint alone), the inner focus ring, reduced motion on the spinner, no raw values in the section. axe zero serious or critical on the route, no console errors, 320px and 390px no sideways scroll, 44px options on a 390px touch context. Findings F1-F13 fixed in 1.67.8; F14 open (systemic).

### F1 (medium, accessibility and contract): the accessible name source was text

The contract and the four native contracts read `a11y.name.from: ["text"]`, which is wrong for a `role=listbox` root: the role takes its name from the author only, through aria-label or aria-labelledby, never from its contents (the same gap as calendar F5 and button-group G1). Fix: the spec sets `a11y.nameFrom: ["aria-label", "aria-labelledby"]`, and both are in `a11y.aria`; the build now writes `name.from: ["aria-label", "aria-labelledby"]` to the core and native contracts, and the notes say the list is named by label or labelledby. Re-test: contract reads the two sources; axe zero.

### F2 (medium, semantic tokens): the invalid border used the action fill token

`.atlas-listbox:is([aria-invalid="true"])` painted the border with `--atlas-color-action-danger-bg` (the solid fill role). Text-field, color-picker, transfer-list and inline-edit use the border role `--atlas-color-border-danger` (danger-500 in light, danger-300 in dark). Fix: the rule uses `--atlas-color-border-danger` and the spec token list swaps the two. Re-test: computed border rgb(213, 50, 47) in light and rgb(248, 135, 123) in dark, matching the border-danger token (the old fill token would have stayed danger-500 in dark).

### F3 (low, semantic tokens): the 24px floor used the icon size role

`.atlas-listbox__option` took `min-block-size: max(var(--atlas-size-control-md), var(--atlas-size-icon-lg))`. The target role exists (same 1.5rem, no visual change, the control height still wins). Fix: uses `--atlas-size-target-min`; spec token list swaps `--atlas-size-icon-lg` for `--atlas-size-target-min`. Re-test: option height still 40px at md, 44px at coarse pointer.

### F4 (medium, examples): the Grouped example labels did not match its cities

The Spain group listed Cairo and Alexandria and the Japan group listed Amman. Fix: Spain lists Madrid and Barcelona, Japan lists Tokyo and Osaka. Re-test: route renders the corrected groups, axe zero.

### F5 (medium, docs and contract): states were bare selectors and missed invalid and loading

The four state lines read like selectors (`[aria-selected="true"]`), and CSS states for `aria-invalid` (danger border) and `aria-busy` (spinner, progress cursor) had no entry at all although examples show both. Fix: all six states are written in words (selected, active, disabled, readonly, invalid, loading) describing what each does. Re-test: contract states carry the six names and the docs' States line reads as sentences.

### F6 (medium, docs and contract): the API named three attributes and hid the option contract

The API list had only `data-atlas-name`, `aria-multiselectable` and the deprecated `data-name`, while the component reads aria-label, aria-labelledby, aria-describedby, aria-orientation, aria-disabled, aria-readonly, aria-invalid and aria-busy; the option markup (role="option", aria-selected, data-value) and the hidden-input posting were only implied. Fix: the API lists all ten attributes (`aria-orientation=vertical|horizontal`), the notes explain that the enhancer sets role=listbox and tabindex=0 and fills in missing role=option, ids and aria-selected=false, that data-value is the submitted and event value (text otherwise), and that data-atlas-name posts one hidden input per selected value. Re-test: contract props carry all ten attributes; docs line matches.

### F7 (low, keyboard docs): horizontal arrows were implemented but undocumented

The enhancer moves with ArrowLeft and ArrowRight when `aria-orientation="horizontal"` (reversed in right-to-left pages), while the keyboard table listed only ArrowUp and ArrowDown. Fix: a keyboard row reads `ArrowLeft, ArrowRight: Move when aria-orientation is horizontal (reversed in right-to-left pages)`. Re-test: the Horizontal example moves Day to Week and back with right and left arrows.

### F8 (low, examples): the horizontal orientation had no example

`aria-orientation` was a documented variant with no example. Fix: a Horizontal example (Calendar view: Day, Week, Month) with a hint naming the left and right arrows. Re-test: renders in one row, arrow keys move between options, no overflow.

### F9 (low, docs): Do/Don't were one line each and whenToUse said multi-select only

Do was "Label the listbox" and Don't "Use for navigation"; whenToUse read "Visible multi-select lists" although single select is the default. Fix: Do adds aria-multiselectable with aria-selected and the aria-describedby error pair; Don't adds focusable controls inside an option; whenToUse reads "Visible lists that stay on the page, one selection or several" and whenNotToUse names tabs and links.

### F10 (low, examples): the busy list was shown twice

The States example carried a Loading list identical in purpose to the dedicated Loading example. Fix: the busy list leaves States (Loading keeps the aria-busy example); aria-busy stays a prop through the API list. Re-test: States shows disabled, read-only and invalid; Loading shows the spinner.

### F11 (low, behaviour and teardown): cleanup left the hidden inputs and the active state, and role=option was never filled in

The teardown removed the three listeners only, leaving the generated hidden inputs (a re-rendered form would post the old value), the data-active option and aria-activedescendant on the root; and the enhancer set role=listbox on the root but not role=option on its own `.atlas-listbox__option` elements. Fix: setup gives any class-named option without a role the role `option` before collecting them; teardown removes the hidden inputs, clears data-active and removes aria-activedescendant. Re-test: class-only markup gets role=option on both items, ArrowDown activates B, and after teardown hidden inputs are 0, data-active cleared and aria-activedescendant null.

### F12 (low, accessibility docs): WCAG and ARIA lists were incomplete, notes thin

The WCAG list was 1.4.11, 2.1.1, 4.1.2 only, and the ARIA list four attributes. Fix: WCAG adds 1.4.1 (selected is a check mark, not tint alone), 2.4.7 (inner focus ring) and 2.5.8 (24px target); `a11y.aria` lists the eleven attributes the component uses; notes add the name source and the one-tab-stop with aria-activedescendant behaviour beside the check mark note.

### F13 (low, CSS): disabled and read-only listboxes still showed a pointer cursor

Options keep `cursor: pointer` on a disabled or read-only listbox although the enhancer blocks selection. Fix: `.atlas-listbox[aria-disabled="true"] .atlas-listbox__option { cursor: not-allowed; }` and `.atlas-listbox[aria-readonly="true"] .atlas-listbox__option { cursor: default; }`. Re-test: computed cursors not-allowed and default on the States example.

### F14 (low, native contracts): the a11y notes carry web ARIA wording into the four native contracts — OPEN

The notes ("role=listbox takes no name from its contents", aria-activedescendant) are copied into the swift, kotlin, flutter and react-native contracts. Same systemic item as fab F8 and inline-edit F13: the native-contract note cleanup is still open. Status: open (systemic).

Proof: `node _core/build.mjs` and `--check` clean at 1.67.8 (304 primitive, 379 semantic, 441 component tokens, 116 contracts, 118 specs, 2,902 style rules all layered), validator fixtures clean (good.html 0 errors, bad.html 10 errors), lifecycle proof 9/9, syntax check, smoke harness 134 routes, chromium smoke 134 routes clean, axe zero on listbox, computed checks in chromium (invalid border light rgb(213, 50, 47) and dark rgb(248, 135, 123), cursors, horizontal arrows, check mark, role=option fill, teardown cleanup, 44px coarse options, 390px and 320px no scroll), tagged v1.67.8 and release 496393061 published.
