# Atlas Design: component review notes (29)

Entry for pin-input (29 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `5467f5b`. Its findings are all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 29; next: passkey-button (30 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `5467f5b` (review 28) has its `ci` job green (run 51680911178, job 159755842784); the `visual` job on Linux failed as it did on `aa4f20c` (snapshot baselines are informational on Linux).

## 29. pin-input (reviewed 25 Dec 2026)

Source read at main `5467f5b` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/pin-input.json`, CSS section 28 in `_core/atlas.css`, enhancer `_core/src/018-pin-input.js` (compiled into `_core/atlas.js` as `init$_`, registered in the `Atlas.forms` inits), helpers `_core/src/007-shared-helpers-for-forms.js` (`enhance`, `hook$1`, `hasHook$1`, `label$2`, `emit`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/pin-input.json`.

Present and correct: nine HTML examples (canonical, single input 6 digits, invalid + disabled split, lengths 4/5/8, busy, 4-digit card PIN, 6-digit one-time code with resend, wrong-code error, expired), CSS section 28 (one real input with a decorative cell frame of N cells, cells sized from `--_cell` and `--_gap`, per-character `letter-spacing` and `text-indent` mirrored behind the input, disabled text and not-allowed cursor, busy progress cursor, split mode as N inputs with `direction: ltr`, digit hover / invalid / disabled rules, expired and complete rules, a density-driven cell size, a 39.9375rem mobile rule and a coarse-pointer height rule), the enhancer (progressive, idempotent through `enhance`, single-input cleaning and length cap, split mode with auto-advance, ArrowLeft/ArrowRight, Backspace on an empty digit clearing the previous one, paste always allowed and spread from the first box, autofill of a whole code into one box handled, focus selects the digit, `data-atlas-label-digit` hook for the generated digit names, teardown removes every listener), the three component tokens (`cell.bg`, `cell.border`, `input.text`), the class registry, and contrast passes on the pairs the build measures: input text 16.93:1 light and dark, cell border (`border.input` on `bg.surface`) 4.65:1 light / 9.67:1 dark, focus ring 7.55:1 light / 9.35:1 dark, disabled text on disabled fill 8.13:1 light / 3.24:1 dark. Logical properties throughout except the deliberate `direction: ltr` on the root and the input so digits keep left-to-right order.

### F1 (medium, accessibility and contract): the accessible-name source is `["text", "aria-label"]` and the ARIA list is just `aria-label`

The core contract and the four native contracts read `a11y.name.from: ["text", "aria-label"]`. A native input is named by its associated `label`, `aria-label` or `aria-labelledby`; its text content is not an accessible name. The spec's `a11y.aria` is only `["aria-label"]`, yet the examples use `for`/`id` labels, `aria-labelledby` and `aria-describedby` on the split group, `aria-describedby` on every input, and `aria-invalid="true"`. Cause: the builder fallback recorded in masked-input F1, number-field F1 and password-field F1 — an input-rooted spec whose `a11y.aria` includes `aria-label` falls back to `["text", "aria-label"]`. Fix in `_core/atlas.data.js`: under `a11y`, add `"nameFrom": ["label", "aria-label", "aria-labelledby"]` and set `"aria": ["aria-label", "aria-labelledby", "aria-describedby", "aria-invalid"]`. Rebuild: the core and native contracts then carry the three name sources and an `aria-labelledby` prop.

### F2 (medium, docs and contract): API attributes omit the native attributes the component uses, and the label hook is undocumented

`api.attributes` lists only the data hooks and the four deprecated names. Because the build seeds contract props from it, the core and four native contracts carry none of the native attributes the examples use or the enhancer touches: `maxlength` / `inputmode` / `autocomplete` (set by the script), `disabled`, `value`, `name`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`. The enhancer also reads the translatable hook `data-atlas-label-digit` (generated per-digit names "Digit {n} of {total}"), documented nowhere. Fix: add to `api.attributes`: `name`, `value`, `disabled`, `maxlength`, `inputmode`, `autocomplete`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `data-atlas-label-digit (text: {n} and {total} are replaced; default "Digit {n} of {total}")`; add notes naming each hook (F14). Rebuild so the contracts and docs carry the props and the API line. (The builder half — plain HTML attributes missing from contract props unless listed — stays the open systemic item recorded in masked-input F2.)

### F3 (medium, docs and contract): the `data-atlas-length` values carry a garbage entry `"6 (default) 6"`

Spec `variants` has `"data-atlas-length": ["4", "6 (default) 6", "5", "8"]`. The core contract and the four native contracts print that string as the enum value (plus the duplicated `"6"` seed), and the generated docs line reads `data-atlas-length` 4 / 6 (default) 6 / 5 / 8. Fix in `_core/atlas.data.js`: `"data-atlas-length": ["4", "5", "6 (default)", "8"]`. Rebuild.

### F4 (medium, behaviour): a malformed `data-atlas-pattern` throws inside `Atlas.init()` and stops every component after it from enhancing

`new RegExp(hook$1(host, 'pattern') || '[0-9]', 'g')` runs inside the `enhance` setup with no guard. `Atlas.init()` runs `init$Y(root)`, which maps over every Forms init with no try/catch, so one bad pattern (`"[0-9"`, or slashes such as `"/[0-9]/"` copied from a regex literal) throws out of `Atlas.init()` before the overlays, data and extended groups run: nothing else on the page enhances. `data-atlas-pattern` is also undocumented, so the author has no syntax to copy. Fix in `_core/src/018-pin-input.js`:

```js
let pattern;
try { pattern = new RegExp(hook$1(host, 'pattern') || '[0-9]', 'g'); } catch { pattern = /[0-9]/g; }
```

and document the hook: a JavaScript regular expression source string without delimiters, default `[0-9]`; every character that matches is kept and the rest is stripped on input and paste. Add to the review proof: a host with `data-atlas-pattern="[0-9"` still enhances the next `.atlas-pin-input` on the page and a following `.atlas-checkbox`.

### F5 (medium, examples and progressive enhancement): six examples rely on `data-atlas-name` (a script-built hidden input) and give the visible input no `name`

Examples 2, 4, 5, 6 and 7 set `data-atlas-name` on the root and leave the `<input class="atlas-pin-input__input">` without `name` (`maxlength`, `id`, `inputmode`, `autocomplete` only). The enhancer creates the `<input type="hidden" name="...">` that submits the value; without JavaScript the hidden input does not exist and the form submits nothing for the field. Split mode is the same: the example digits carry no `name` at all. The canonical example does it right (it has `name="otp"` on the input and no `data-atlas-name`), so the pattern a reader copies from the other examples silently breaks no-JS pages. Fix: in the single-mode examples put `name="otp"` (or the example's own name) on the visible input and drop `data-atlas-name`; keep `data-atlas-name` for split mode only, and say in the notes that split mode needs JavaScript (its no-JS fallback is one plain input). Also drop the hint in example 2 from the markup: `<p class="atlas-field__hint">Paste works. In  pages this falls back to one plain box.</p>` sits outside a `.atlas-field` as documentation copy inside product markup, and its sentence has a missing word (`In  pages`).

### F6 (medium, examples): the canonical example has no visible label

Example 1 is a bare `.atlas-pin-input` with `aria-label="Code, 6 digits"` and no visible label, against the system rule "Every control has a visible label" and against number-field F5 and password-field F6 (same fix). Fix `examples[0].html`:

```html
<div class="atlas-field">
  <label class="atlas-field__label" for="otp">Verification code</label>
  <div class="atlas-pin-input" data-atlas-length="6">
    <span class="atlas-pin-input__frame" aria-hidden="true"><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span><span class="atlas-pin-input__cell"></span></span>
    <input class="atlas-pin-input__input" id="otp" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
  </div>
</div>
```

### F7 (medium, CSS and mobile): split digits fall below the 44px target on phones and an 8-cell row does not fit, yet the example says the cells keep a fixed size and wrap

Two rules fight on small screens. `@media (max-width: 39.9375rem)` sets `--_cell: var(--atlas-density-space-px40)` — 40px at comfortable density, 30px at compact — which is under the 44px `minTarget` the spec states, on the very pointers (phones) that need it, and the later `@media (pointer: coarse)` block only lifts `--_h`, not `--_cell`. Separately an 8-digit pin needs `8 * 40 + 7 * 4 = 348px` at comfortable density; inside a 375px phone with 24px page gutters the content is 327px, so `.atlas-pin-input { max-inline-size: 100% }` clamps the box, `.atlas-pin-input__cell { flex: 1 1 0 }` shrinks the cells to about 30px each, while the single input keeps `letter-spacing: calc(var(--_cell) + var(--_gap) - 1ch)` for the 40px cell: the typed digits drift off the frame. The "Lengths 4, 5 and 8" example's hint claims "Cells keep a fixed size and wrap the row on small screens" — the frame has no `flex-wrap` and the cells are `flex: 1 1 0`, so they neither keep their size nor wrap. Fix: in the coarse block raise the cell to at least the tap target (`--_cell: max(var(--atlas-density-space-px40), var(--atlas-size-tap-target))`), cap the cell from the container so N cells fit (`--_cell: min(var(--_cell), calc((100% - (var(--_n) - 1) * var(--_gap)) / var(--_n)))` on the root, or a container-query unit), add `flex-wrap: wrap` to `__frame` only if the row is meant to wrap (in split mode the container must wrap too), and rewrite the example hint to what the CSS does.

### F8 (medium, CSS tokens): split digits bypass the component tokens

`.atlas-pin-input__digit` colours itself with `--atlas-color-bg-surface`, `--atlas-color-border-input` and `--atlas-color-text-primary` directly, while the frame uses `--atlas-component-pin-input-cell-bg` / `--atlas-component-pin-input-cell-border` and the single input uses `--atlas-component-pin-input-input-text`. The three documented override points therefore restyle single mode only; a brand that overrides `--atlas-component-pin-input-cell-border` leaves every split digit unchanged. Fix: use the component tokens in the digit rule (`background: var(--atlas-component-pin-input-cell-bg)`, `border: var(--atlas-border-default) solid var(--atlas-component-pin-input-cell-border)`, `color: var(--atlas-component-pin-input-input-text)`), and drop the three semantic tokens from the spec's token list if nothing else in section 28 needs them.

### F9 (medium, CSS states and contrast): the complete state is single-mode only, colour-only, and its border is 2.17:1 on the light surface

`.atlas-pin-input[data-atlas-complete] .atlas-pin-input__cell { border-color: var(--atlas-color-status-success-border) }` restyles the cell frame only — split digits get no complete look — and the comment says "never colour alone" while the border colour is the only cue. The colour itself, `color.status.success.border` (success.300 `#77c08b`) on `color.bg.surface` (white) computes to 2.17:1, under the 3:1 the build holds borders to; and `color.status.success.border` is not among the pairs in `guides.contrast`, so the build never measures it (file-upload done and captcha verified use the same token — systemic note). Fix: add a non-colour cue for complete (a check disc or a status line beside the field, at least in the example), use a success border that clears 3:1 on the light surface (`color.status.success.text` is success.700, 8.61:1 on surface; or let high contrast take over), add the pair to `guides.contrast` so the build measures it, and apply the rule to `.atlas-pin-input__digit` in split mode too. Add a complete-state example so the state is shown.

### F10 (low, CSS): the focus-within cell rule is a no-op and single mode has no hover

`.atlas-pin-input:focus-within .atlas-pin-input__cell { border-color: var(--atlas-color-border-strong) }` sets the same colour as `--atlas-color-border-input` in the standard light and dark themes and in high-contrast light (both resolve to neutral.500 / neutral.300 / neutral.900), so it changes nothing; the focus ring comes from the global `:where(:focus-visible)` outline on the input. Same no-op class as password-field F14. Also `.atlas-pin-input__digit` has a hover rule and the frame has none. Fix: drop the focus-within rule (or give it a token that differs), and either add the same hover border to the frame with a token that differs from `border-input`, or leave hover out of both.

### F11 (low, semantic tokens): the invalid border uses the action danger fill role and there is no `:user-invalid`

`.atlas-pin-input:has(.atlas-pin-input__input[aria-invalid="true"]) .atlas-pin-input__cell` and `.atlas-pin-input__digit[aria-invalid="true"]` draw their border with `--atlas-color-action-danger-bg` (the filled action role). The border role for the same colour exists: `--atlas-color-border-danger` (used by text-field's invalid outline). Neither selector covers `:user-invalid`, which text-field matches beside `aria-invalid`. Fix: use `var(--atlas-color-border-danger)` and match `:is([aria-invalid="true"], :user-invalid)` on both, and swap the token in the spec's list.

### F12 (low, accessibility docs): the WCAG list misses non-text contrast, focus visible and target size

`a11y.wcag` is `["1.3.5", "2.1.1", "3.3.7", "3.3.8", "4.1.2"]`. The component has a cell border whose contrast the build measures (1.4.11), a focus ring on the input and the digits from the global `:focus-visible` rule (2.4.7), and a stated `minTarget` (2.5.8). Fix: `["1.3.5", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.7", "3.3.8", "4.1.2"]` (same additions as masked-input F7, number-field F8 and password-field F15).

### F13 (low, docs and contract wording): state lines are bare selectors, one selector does not match the stylesheet, and focus and complete are missing

Spec `states` prints `invalid ([aria-invalid="true"])`, `disabled (:disabled)`, `busy ([aria-busy="true"])`, `expired (.atlas-pin-input[data-atlas-expired])`, `complete (.atlas-pin-input[data-atlas-complete])`. None says what the state looks like; `busy` claims any `[aria-busy="true"]` but the stylesheet only has `.atlas-pin-input__input[aria-busy="true"] { cursor: progress }`, so `aria-busy` on the root (where an author would naturally put it) does nothing, and the busy example's hint says "keeps the cells" while only the cursor changes; focus, with its `:focus-within` cell rule and the outline ring, is not listed. Fix in `_core/atlas.data.js`: reword each state to say what it looks like and use the selector the CSS really has, e.g.

- `invalid`: `aria-invalid="true"` or `:user-invalid` on the input (or each digit): the cell or digit border turns to the danger border at 3px; pair it with a `.atlas-field__error` line linked by `aria-describedby`
- `disabled`: `disabled` on the input (or the digits): the disabled fill, disabled text and a not-allowed cursor; the cells drop to the disabled surface
- `busy`: `aria-busy="true"` on the input: progress cursor while the code is checked; add the same rule for `[aria-busy="true"]` on the root if that is the documented place
- `expired`: `.atlas-pin-input[data-atlas-expired]` (with the input disabled): cells and digits drop to the disabled surface and text; put the reason and the resend beside it
- `complete`: `.atlas-pin-input[data-atlas-complete]`: the accepted-code cue settled in F9
- `focus`: `:focus-visible` on the input (or a digit) draws the 2px focus ring; the cells' border turns to the strong border where it differs

### F14 (low, docs): the Notes line is missing and every behaviour hook but the length is unexplained

The generated docs entry for pin-input has no **Notes** bullet, and `ai.usageHints` is empty, so eight of the nine examples' mechanisms are undocumented: `data-atlas-name` (script builds the `<input type="hidden" name>` and keeps it in sync; split mode needs it), `data-atlas-pattern` (regex source, default `[0-9]`), `data-atlas-expired` (author sets the attribute and disables the input), `data-atlas-complete` (the accepted code; the script only reports `complete` in the event detail and never sets the attribute), the script setting `maxlength` from the length, defaulting `autocomplete="one-time-code"` and `inputmode="numeric"` when absent in single mode and overriding `autocomplete` on every digit in split mode (inconsistent with single mode, which respects an authored value; fix it to check `hasAttribute` first), the generated per-digit `aria-label` and its `data-atlas-label-digit` hook, and split mode's requirement of `role="group"` plus a group name on the root. Fix: add a `notes` array with these, set `ai.usageHints` to two or three of them, and fix the split-mode `autocomplete` override.

### F15 (low, docs and contract): the anatomy marks `input` required while split mode has none

Spec `anatomy` has `input` with `required: true`, so the docs print `.atlas-pin-input__input` without "(optional)"; the split examples have no `__input` at all, and the build relaxed `slots.input.required` to `false` in the contract to pass them. A reader of the docs builds the input by hand on a split pin; a reader of the contract expects it optional. Fix in `_core/atlas.data.js`: mark `input` `required: false` and say in a note that a pin has a single `.atlas-pin-input__input` or N `.atlas-pin-input__digit` inputs with `data-atlas-split`. Rebuild so the docs print it as optional.

### F16 (low, behaviour): teardown leaves the hidden input and a re-init adds a second one

The enhancer appends the hidden input (`host.appendChild(hidden)`) and the teardown only removes listeners. `enhance` clears its registry entry on teardown, so a later `Atlas.init()` on the same host runs setup again and appends a second `<input type="hidden" name="...">`: the form then submits the same name twice. Fix: reuse an existing hidden input (`host.querySelector('input[type="hidden"][data-atlas-hidden]')`) or remove it in the teardown and guard the append.

### F17 (low, docs): the Do's and Don'ts leave out the markup the examples depend on

The list is one Do ("Use autocomplete=\"one-time-code\"") and two Don'ts ("Block paste", "Auto-submit without a way to correct"). Nothing tells the reader to label the single input or name the split group, to link the hint with `aria-describedby`, or that `data-atlas-name` is the JS-built submitted value. Fix: add Do's — "Give the single input a visible label (or aria-label) and the split group role=\"group\" with a name", "Put name on the single input; use data-atlas-name only for split mode", "Link the hint and the error line with aria-describedby" — and keep the existing three.

### F18 (low, component token docs): "and icon ink" on a text-only token

`_core/component-tokens.json`: `pin-input.input.text.$description` reads "Pin input input text and icon ink." The token colours the input's value text only; there is no icon in the component. Fix: "Pin input value text." (the same boilerplate sweep as datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9 and password-field F17).

### F19 (low, native contracts): Open (systemic)

Same open systemic item as masked-input F11, number-field F12 and password-field F19: the four generated native contracts copy the web a11y wording (including F1's `name.from` and the web keyboard rows), the web state selectors (including F13's busy selector), the garbage length enum from F3, and lack the props from F2 and the WCAG additions from F12. Open (systemic).

## Systemic notes from this pass

- The contrast pair set in `guides.contrast` misses `color.status.success.border` on `color.bg.surface`; the token is 2.17:1 in light and used as a border by pin-input complete, file-upload done and captcha verified (pin-input F9). Add the pair so the build measures it.
- A malformed spec value that feeds `new RegExp` (pin-input F4) throws out of `Atlas.init()` and stops every later group from enhancing; consider guarding per-init throws in `Atlas.forms` / `Atlas.init`, or at least in the regex readers.
- The `"In  pages"` / `"on  pages"` word holes appear in both the pin-input example hint and the masked-input a11y note in `_core/atlas.data.js`; look for the lost word (`no-JS`?) across the data file.
- The same no-op border pattern continues (password-field F14, pin-input F10): `--atlas-color-border-strong` equals `--atlas-color-border-input` in light, dark and high-contrast light.
- Accessible-name fallback and `api.attributes` seeding remain open (masked-input F1-F2, number-field F1-F2, password-field F1-F2, pin-input F1-F2).

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `5467f5b` verified: `ci` job success (run 51680911178, job 159755842784), `visual` job failure is the Linux baseline comparison (informational on Linux, same as on `aa4f20c`).
