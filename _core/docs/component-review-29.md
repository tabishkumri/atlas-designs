# Atlas Design: component review notes (29)

Entry for pin-input (29 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `5467f5b`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 29; next: passkey-button (30 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `5467f5b` (review 28) has its `ci` job green (run 51680911178, job 159755842784); its `visual` job (159755842428) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux).

Resolution: applied in Atlas Design 1.70.0 (commit `b2a0f433`, tag `v1.70.0`, CI run 51894152429 success at 2026-12-26T04:08:35Z). Findings still open are marked open below; the native-contract finding (F20) stays open (systemic).

## 29. pin-input (reviewed 25 Dec 2026)

Source read at main `5467f5b` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/pin-input.json`, CSS section 28 in `_core/atlas.css`, enhancer `_core/src/018-pin-input.js` (compiled into `_core/atlas.js`, registered as `init$_` in the `Atlas.forms` inits), helpers `_core/src/007-shared-helpers-for-forms.js` (`enhance`, `hook$1`, `hasHook$1`, `label$2`, `emit`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/pin-input.json`.

Present and correct: HTML examples (nine: canonical, single input with a label and hint, invalid and disabled split group, lengths 4 / 5 / 8, busy, 4-digit card PIN, 6-digit code with a resend button and countdown copy, error, expired), CSS section 28 (single real input under a decorative frame of N cells with `letter-spacing` / `text-indent` cell math, lengths 4 / 5 / 6 / 8, split mode as N digit inputs in a `direction: ltr` inline-flex row, cell border / fill, focus-within border, invalid border via `:has()` plus a digit rule, disabled cell and digit fills, expired fill and text, complete border, coarse-pointer height lift, narrow-screen cell and gap sizing), the enhancer (progressive and idempotent through `enhance`, single mode cleans to the pattern and truncates to length, sets `maxLength`, `autocomplete="one-time-code"` and `inputmode="numeric"` when missing, adds a hidden input named `data-atlas-name` and keeps its value in sync, emits `atlas:change` with `{value, complete}`, split mode sets `maxLength=1`, `inputmode`, `autocomplete` on the first digit and auto-labels each digit `Digit n of total` through `label$2` / `data-atlas-label-digit`, ArrowLeft / ArrowRight move between digits, Backspace on an empty box clears and focuses the previous one, multi-character autofill into one box spreads across the boxes, paste is prevented and filled from the clipboard, focus selects the box's digit, teardown removes every listener), the spec token list matches section 28 exactly (27 tokens, no raw values), and contrast passes in both themes: input text 16.93:1, cell and digit border (`border-input`) 4.65:1 light / 9.67:1 dark, invalid border 4.85:1 light / 7.05:1 dark, disabled text on disabled fill 8.13:1 light / 3.24:1 dark (3:1 UI), focus ring 7.55:1 light / 9.35:1 dark. The contract's props, slots, states and a11y mirror the spec except where noted below.

### F1 (medium, accessibility and contract): the accessible-name source is wrong and the ARIA list and roles are incomplete

The core contract and the four native contracts read `a11y.name.from: ["text", "aria-label"]`. A native `input` is named by its associated `label`, `aria-label` or `aria-labelledby`; its text content is not an accessible name. Cause: the spec sets no `a11y.nameFrom` and its `a11y.aria` is only `["aria-label"]`, so the builder used the fallback recorded in masked-input F1, number-field F1 and password-field F1. Meanwhile the examples and CSS rely on `aria-describedby`, `aria-invalid`, `aria-labelledby` and `aria-busy`, and the split examples put `role="group"` with `aria-labelledby` or `aria-label` on the root, yet `a11y.roles` is `[]`. Fix in `_core/atlas.data.js`: under `a11y`, add `"nameFrom": ["label", "aria-label", "aria-labelledby"]`, set `"aria": ["aria-label", "aria-labelledby", "aria-describedby", "aria-invalid", "aria-busy"]` and `"roles": ["group"]`, and say in the pattern line that split mode groups the digit inputs under `role="group"` with one name. Rebuild so the core and four native contracts carry the three name sources, the ARIA list and the group role.

Status: fixed in 1.70.0 (b2a0f433). The accessible-name fallback returns label, aria-label and aria-labelledby for the input root and sets labelRequired; the aria list and role group are in the spec and contracts; the pattern line was added.

### F2 (medium, docs and contract): the `data-atlas-length` variant list is corrupted

Spec `variants["data-atlas-length"]` is `["4", "6 (default) 6", "5", "8"]`, so the generated docs print `data-atlas-length 4 / 6 (default) 6 / 5 / 8` and the core and native contracts carry `props["data-atlas-length"].values: ["4", "6 (default) 6", "5", "8", "6"]` (a malformed value string plus a duplicate `6` appended by the build). The "(default)" convention is valid in a variant entry (field, switch, skeleton, tour use e.g. `"6 (default)"`), but this entry has both the marker and a stray `6`. Fix in `_core/atlas.data.js`: `"data-atlas-length": ["4", "5", "6 (default)", "8"]`. Rebuild so docs and contracts print four clean values with default `6`.

Status: fixed in 1.70.0 (b2a0f433). `data-atlas-length` variants read 4, 5, 6 (default) and 8.

### F3 (medium, API and contract): the API block omits every native attribute the component uses, and the split label hook is documented nowhere

`api.attributes` lists only the `data-atlas-*` hooks and their deprecated `data-*` spellings. The core and native contracts therefore omit the native attributes the examples and enhancer depend on: on the input `id`, `name`, `maxlength`, `value`, `disabled`, `readonly`, `inputmode`, `autocomplete`, `aria-invalid`, `aria-busy` (the contract carries only `aria-describedby`, `aria-label` and `aria-labelledby`); on the split root `role` and its `aria-*`; and on each digit `value`, `maxlength`, `disabled`, `aria-invalid`, `aria-label`. The enhancer also reads the translatable hook `data-atlas-label-digit` through `label$2(host, 'digit', 'Digit {n} of {total}', { n: i + 1, total: length })`, which is documented nowhere. Fix in `_core/atlas.data.js`: extend `api.attributes` with `id`, `name`, `maxlength`, `value`, `disabled`, `readonly`, `inputmode`, `autocomplete`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-busy`, `role`, `data-atlas-label-digit`; add notes that `data-atlas-name` on the root adds the hidden input that submits the value in split mode (and duplicates a native `name` in single mode if both are set), and that `data-atlas-label-digit="Digit {n} of {total}"` on the root or an ancestor replaces the generated English digit labels. Rebuild.

Status: fixed in 1.70.0 (b2a0f433). `api.attributes` gains the native attributes, role and `data-atlas-label-digit`; the split label hook is documented.

### F4 (medium, anatomy and contract consistency): the anatomy marks the single input required, but split mode has no `.atlas-pin-input__input`

Spec `anatomy` has `input` with `required: true` and `digit` with `required: false`, so the docs print `.atlas-pin-input__input` without "(optional)"; yet split mode replaces it with N `.atlas-pin-input__digit` inputs, and the contract slot already says `input.required: false`. A reader of the docs cannot tell that the two are alternatives. Fix in `_core/atlas.data.js`: set the `input` anatomy entry `"required": false` and add to `ai.usageHints`: "One required part: `.atlas-pin-input__input` in single mode, or N `.atlas-pin-input__digit` inputs with `data-atlas-split`." Rebuild so the docs print both as optional alternatives.

Status: fixed in 1.70.0 (b2a0f433). The input anatomy is optional.

### F5 (medium, behaviour): `data-atlas-length` accepts any number while the CSS only sizes 4, 5, 6 and 8

The enhancer reads `const length = Number(hook$1(host, 'length') || 6)` and uses it for `maxLength`, the slice in single mode and the split `Digit {n} of {total}` labels, but section 28 only has `--_n` rules for 4, 5, 6 and 8 (anything else stays at 6 cells). A typo such as `data-atlas-length="7"`, `"4 digits"` or a trailing space makes a 6-cell frame behave as a 7- or NaN-length field (`maxLength = NaN` is ignored; `slice(0, NaN)` empties the value). In split mode `total` is the attribute, not the number of digit inputs, so a mismatch labels the boxes "of 6" when there are 4. Fix in `_core/src/018-pin-input.js`: accept only 4, 5, 6 or 8 (else fall back to 6) for the single-input length, and in split mode derive the total from `digits.length`; note the supported lengths in `a11y.notes` / `ai.usageHints`.

Status: fixed in 1.70.0 (b2a0f433). The script clamps `data-atlas-length` to 4, 5, 6 or 8.

### F6 (medium, behaviour): split `fill()` does not clear trailing boxes and paste always fills from the first box

`fill(start, text)` writes only the characters it has into `digits[start + k]` and never clears the boxes after them, so pasting or autofilling a 4-digit code into a 6-box field that already holds digits leaves the old digits in boxes 5 and 6; `value()` then returns a stale 6-character code and `complete` can fire true for the wrong value. `onPaste` always calls `fill(0, …)`, ignoring the box that received the paste: pasting a single digit into box 3 writes it into box 1. Fix: in `fill(start, text)`, clear every box from `start` to the end (or at least from `start + chars.length` to the end) before writing, and in `onPaste` start at the target box's index when the pasted text is shorter than the remaining boxes (or paste whole codes from 0 only when the clean length exceeds one box); document the chosen paste behaviour in `a11y.notes`.

Status: fixed in 1.70.0 (b2a0f433). `fill()` clears trailing boxes and paste fills from the pasted box.

### F7 (medium, states, CSS and examples): the complete state is colour-only, has no split-mode styling, is never set by the script and is shown by no example

Section 28 styles `data-atlas-complete` only on `.atlas-pin-input__cell` (the single-mode frame); `.atlas-pin-input__digit` gets no rule, so in split mode `data-atlas-complete` changes nothing. The CSS comment says "The frame turns to the success border, never colour alone", but the only change is `border-color: var(--atlas-color-status-success-border)`, which violates the system rule "Status is never colour alone". The enhancer never sets or removes `data-atlas-complete` (it only emits `complete` in `atlas:change`), and none of the nine examples shows an accepted code. Fix: toggle `data-atlas-complete` on the host in `done()` when `value.length === length` and remove it when not; style `.atlas-pin-input__digit` as well as the cells; pair the success border with a word or icon (for example a status line / check glyph) instead of colour alone; add an example of the accepted state and say in the docs whether the author or the script sets the attribute.

Status: partially fixed in 1.70.0 (b2a0f433). The script sets `data-atlas-complete` and split digits take styling from it; the cue is still colour only.

### F8 (medium, examples): the canonical example has no visible label

Example 1 ("Canonical") is a bare `.atlas-pin-input` whose input carries `aria-label="Code, 6 digits"` and no visible label, against the system rule "Every control has a visible label" and against every other pin-input example that wraps the control in `.atlas-field` with a `<label for>` (the same pattern as password-field F6). Fix `examples[0].html`:

```html
<div class="atlas-field">
  <label class="atlas-field__label" for="otp">Verification code</label>
  <div class="atlas-pin-input" data-atlas-length="6">
    <span class="atlas-pin-input__frame" aria-hidden="true"><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span></span>
    <input class="atlas-pin-input__input" id="otp" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
  </div>
</div>
```

Status: fixed in 1.70.0 (b2a0f433). The canonical example has a visible label.

### F9 (medium, examples): the second example's hint sentence is broken and sits outside its field

Example 2 ("Single input, 6 digits") starts with `<p class="atlas-field__hint">Paste works. In  pages this falls back to one plain box.</p>`: a word is missing between "In" and "pages", and the paragraph sits before the `.atlas-field` wrapper instead of inside it, so it is not styled or tied to the control. Fix: move it inside the field after the label and reword it: "Paste works. Without JavaScript the field falls back to one plain input." Keep `aria-describedby="o1-hint"` on the input.

Status: partially fixed in 1.70.0 (b2a0f433). The RTL wording in the second example hint was restored; the hint paragraph still sits outside its field.

### F10 (medium, examples and CSS): the lengths example claims the row wraps on small screens, but the CSS never wraps and the cell math breaks when it shrinks

Example 4's hint says "Cells keep a fixed size and wrap the row on small screens." Section 28 has no `flex-wrap` on `.atlas-pin-input__frame` (`display: flex`) or on the split row (`display: inline-flex`): cells shrink (`flex: 1 1 0`) and stay in one row. At the narrow breakpoint (`max-width: 39.9375rem`) cells are 40px with a 4px gap, so 8 digits need 8 × 40 + 7 × 4 = 348px; under a 320px content width the root clamps to 100% and the cells shrink, but the single input's `letter-spacing: calc(var(--_cell) + var(--_gap) - 1ch)` and `text-indent` keep the unsrunk cell math, so the digits drift off the shrunk cells. Fix: either add `flex-wrap: wrap` to the frame and split row (and let the input grow to match) or change the hint to say the cells shrink to fit, and recompute or guard the letter-spacing at narrow widths (for example drop the letter-spacing at the narrow breakpoint or set `--_cell` from a container query so the row never overflows).

Status: open. The narrow-screen wrap and cell math were not changed.

### F11 (low, semantic tokens): the invalid border uses the action danger fill role

`.atlas-pin-input:has(.atlas-pin-input__input[aria-invalid="true"]) .atlas-pin-input__cell` and `.atlas-pin-input__digit[aria-invalid="true"]` draw their border with `--atlas-color-action-danger-bg` (the filled action role). The border role exists (`--atlas-color-border-danger`, used by text-field, number-field and password-field invalid outlines, same primitive in light, dark and high contrast). Fix: use `var(--atlas-color-border-danger)` in both rules and swap `--atlas-color-action-danger-bg` for `--atlas-color-border-danger` in the spec's `tokens` list.

Status: fixed in 1.70.0 (b2a0f433). The invalid border uses `color.border.danger`.

### F12 (low, CSS states): the hover and cell focus-within rules are no-ops in light and dark

`.atlas-pin-input__digit:hover:not(:disabled) { border-color: var(--atlas-color-border-strong); }` sets a colour identical to the digit's base border (`--atlas-color-border-input`), and `.atlas-pin-input:focus-within .atlas-pin-input__cell { border-color: var(--atlas-color-border-strong); }` sets a colour identical to the cell's base border (`--atlas-component-pin-input-cell-border` → `{color.border.input}`). `border-strong` equals `border-input` in light, dark and high-contrast light (they differ only in high-contrast dark). So hover on a digit changes nothing, and focusing the single input does not change the cell frame (focus is carried only by the global `:focus-visible` outline around the input). Same systemic hover issue as password-field F14. Fix: drop the hover rule or give it a token that differs from `border-input` in every theme, and use `--atlas-color-border-focus` (or a stronger ring-style cue) for the focus-within cell rule so the frame visibly tracks focus; then drop `--atlas-color-border-strong` from the token list if unused.

Status: fixed in 1.70.0 (b2a0f433). The dead hover rule was dropped and the cell focus-within uses the focus border.

### F13 (low, accessibility docs): the WCAG list misses non-text contrast, focus visible and target size, and the min-target line does not match the sizes

`a11y.wcag` is `["1.3.5", "2.1.1", "3.3.7", "3.3.8", "4.1.2"]`. The component has cell and digit borders and invalid borders whose contrast the build measures (1.4.11), a focus ring from the global `:focus-visible` rule on the input and each digit (2.4.7), and a stated pointer target (2.5.8). Fix: `["1.3.5", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.7", "3.3.8", "4.1.2"]` (same additions as masked-input F7, number-field F8 and password-field F15). `a11y.minTarget` reads `"44px"`, but the cells are 48px wide and `--atlas-size-control-lg` tall (56px spacious, 40px compact; coarse pointers lift the height to 44px via `--atlas-size-tap-target`). Reword in the house style, for example "24px floor (48px cells, 40px at compact density; 44px on coarse pointers)".

Status: fixed in 1.70.0 (b2a0f433). The WCAG list and the minTarget line were corrected.

### F14 (low, docs and contract wording): state lines are bare selectors, the busy selector is broader than the CSS, and focus is missing

Spec `states` prints `invalid ([aria-invalid="true"])`, `disabled (:disabled)`, `busy ([aria-busy="true"])`, `expired (.atlas-pin-input[data-atlas-expired])`, `complete (.atlas-pin-input[data-atlas-complete])`: none says what the state looks like, and the busy selector claims any `[aria-busy="true"]` while the CSS rule is `.atlas-pin-input__input[aria-busy="true"] { cursor: progress; }` (split mode and the root get no busy cue). Fix in `_core/atlas.data.js`: reword with the full selectors and the visible result, and add focus:

- `invalid`: `aria-invalid="true"` on the input or a digit: the danger border at heavy width; pair with a `.atlas-field__error` line linked by `aria-describedby`
- `disabled`: `disabled` on the input or the digits: the disabled fill, subtle border and not-allowed cursor
- `busy`: `aria-busy="true"` on `.atlas-pin-input__input` (single mode): the progress cursor; extend the rule to split digits or say it is single-mode only
- `expired`: `.atlas-pin-input[data-atlas-expired]`: the disabled cell or digit fill and disabled text; disable the input too and put the reason and resend beside it
- `complete`: `.atlas-pin-input[data-atlas-complete]`: the success border settled in F7
- `focus`: `:focus-visible` on the input or a digit draws the 2px focus ring

Status: fixed in 1.70.0 (b2a0f433). The states are written in words, including focus and busy.

### F15 (low, docs): the keyboard list leaves out typing, paste, Tab and single-mode editing

`keyboard` has only `ArrowLeft, ArrowRight` and `Backspace` for split mode. The script also moves to the next box when a digit is typed, fills boxes on paste, and the boxes are ordinary tab stops; single mode is native editing (arrows move the caret, Backspace deletes, paste and one-time-code autofill work). Fix the `keyboard` list: add "Type: Enters the digit and moves to the next box (split)", "Paste: Fills the boxes (split) or pastes natively (single)", "Tab, Shift+Tab: Moves between the digits (split)" and "Backspace (on an empty box): Clears the previous digit (split)", and note that single mode uses native input keys.

Status: fixed in 1.70.0 (b2a0f433). Keyboard rows for typing, paste, Tab and Backspace on an empty box were added.

### F16 (low, component tokens and docs): the text token description has a doubled word and "icon ink", and the component tokens skip split mode

`_core/component-tokens.json`: `pin-input.input.text.$description` reads "Pin input input text and icon ink." — "input" twice, and the pin input has no icons — fix to "PIN input text." (and use "PIN" in the two cell descriptions for consistency: "PIN input cell fill.", "PIN input cell outline colour."). Also section 28 uses the three component tokens only on the single-mode `.atlas-pin-input__cell` and `.atlas-pin-input__input`; `.atlas-pin-input__digit` draws from `--atlas-color-border-input`, `--atlas-color-bg-surface` and `--atlas-color-text-primary` directly, so overriding the component tokens restyles single mode only. Fix: use `--atlas-component-pin-input-cell-bg`, `--atlas-component-pin-input-cell-border` and `--atlas-component-pin-input-input-text` on the digit too (same values; no visual change) or state in the token docs that they are single-mode only.

Status: fixed in 1.70.0 (b2a0f433). Token descriptions were corrected and split digits use the component tokens.

### F17 (low, docs): the Do's and Don'ts and notes leave out split markup, pattern and name

The list is one Do ("Use autocomplete=\"one-time-code\"") and two Don'ts ("Block paste", "Auto-submit without a way to correct"). Nothing covers split mode's `role="group"` and group name, the script-generated digit labels and `data-atlas-label-digit`, what `data-atlas-pattern` accepts, or that `data-atlas-name` adds the hidden input that submits the value (and duplicates a native `name` in single mode). `ai.usageHints` is empty. Fix: add notes and hints — "Split mode: root `role=\"group\"` with `aria-label` or `aria-labelledby`; each digit is labelled `Digit n of total` by the script, replaceable with `data-atlas-label-digit`"; "`data-atlas-pattern` is a regular expression for allowed characters, default `[0-9]`"; "`data-atlas-name` adds a hidden input that carries the combined value in split mode; in single mode give the input its own `name` instead"; "`autocomplete=\"one-time-code\"` for a one-time code, `off` for a card PIN". Add a Do ("Use one real input with a decorative frame by default; add data-atlas-split only when separate boxes are required") and a Don't ("Leave the split group unnamed or its digits unlabelled").

Status: fixed in 1.70.0 (b2a0f433). Do's, Don'ts and notes cover split markup, pattern and name.

### F18 (low, contract): no `recommendedAttrs` for autocomplete

The spec mentions autocomplete only in the Do line, never in `a11y.notes`, and the builder derives `a11y.recommendedAttrs: ["autocomplete"]` from `s.a11y.notes.some((n) => /autocomplete/i.test(n))`, so the core and native contracts carry none. Fix: add to `a11y.notes`: "Autocomplete is required for 3.3.8: one-time-code for a one-time code, off for a card PIN." Rebuild.

Status: fixed in 1.70.0 (b2a0f433). The autocomplete note was added and `recommendedAttrs` carries it.

### F19 (low, behaviour robustness): an invalid `data-atlas-pattern` regex throws and aborts the whole forms init

`new RegExp(hook$1(host, 'pattern') || '[0-9]', 'g')` runs in `setup` without a try/catch; `enhance` calls `setup(el)` inside its loop with no guard, so a malformed `data-atlas-pattern` throws and stops `Atlas.forms.init(root)`, leaving every later form component on the page unenhanced. Also, when a custom pattern allows letters, the script still sets `inputmode="numeric"` unless the author set one, giving phones the wrong keyboard. Fix: wrap the RegExp in try/catch with a `[0-9]` fallback, and only default `inputmode` to `numeric` when the pattern is the default digit class.

Status: fixed in 1.70.0 (b2a0f433). An invalid `data-atlas-pattern` falls back to digits instead of throwing.

### F20 (low, native contracts): Open (systemic)

Same open systemic item as masked-input F11, number-field F12 and password-field F19: the four generated native contracts copy the web a11y wording (including F1's `name.from: ["text", "aria-label"]` and the two-row keyboard), the corrupted `data-atlas-length` values from F2, and the web state selectors from F14, and lack the props from F3 and the WCAG additions from F13. Open (systemic).

Status: open (systemic). The four native contracts still copy the web a11y wording.

## Systemic notes from this pass

- Hover and focus border no-op (pin-input F12): `--atlas-color-border-strong` equals `--atlas-color-border-input` in standard light and dark themes (and high-contrast light), so any rule that swaps one for the other changes nothing; several field components share this. High-contrast dark is the only theme where they differ.
- Accessible-name fallback for input-rooted components (masked-input F1, number-field F1, password-field F1, pin-input F1): still only `text-field` sets `a11y.nameFrom: ["label", "aria-label", "aria-labelledby"]`; the builder fallback by root element in `_core/build.mjs` would fix this class.
- `api.attributes` must list the native attributes a component uses (masked-input F2, number-field F2, password-field F2, pin-input F3); the build seeds contract props from it, so anything left out disappears from the core and four native contracts.
- Variant list typos reach the docs and contracts verbatim (pin-input F2): `variant` values are hand-written strings and the build only appends the default; a build check for a value containing a space or a parenthesised marker in the middle (like "6 (default) 6") would catch this.
- Text-only component token descriptions still say "... and icon ink." (datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17, pin-input F16).
- Component tokens that only style one mode of a two-mode component (pin-input F16): split-mode digits bypass the component tokens.

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `5467f5b` verified: `ci` job success (run 51680911178, job 159755842784), `visual` job failure is the Linux baseline comparison (informational on Linux, same on `aa4f20c`).
