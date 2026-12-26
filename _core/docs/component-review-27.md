# Atlas Design: component review notes (27)

Entry for number-field (27 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `b890687`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 27; next: password-field (28 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it.

Resolution: applied in Atlas Design 1.70.0 (commit `b2a0f433`, tag `v1.70.0`, CI run 51894152429 success at 2026-12-26T04:08:35Z). Findings still open are marked open below; the native-contract finding (F12) stays open (systemic).

## 27. number-field (reviewed 25 Dec 2026)

Source read at main `b890687` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/number-field.json`, CSS section 17 in `_core/atlas.css`, enhancer `_core/src/013-number-field.js` (compiled into `_core/atlas.js`, registered as `init$13` in the `Atlas.forms` inits), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/number-field.json`.

Present and correct: HTML examples (nine: canonical, with steppers, without steppers + unit, states, sizes, read only / loading / at the limit, and the three label positions), CSS section 17 (wrapper border, radius, fill, hover, invalid border plus inset ring, disabled fill, read-only fill, focus ring drawn on the wrapper, `appearance: textfield` hides the native spinners, tabular figures, placeholder and disabled text, step buttons square at `max(--_h, icon-lg)` with the wrapper border overlapped, down/up borders and corner radii on the button side, unit line, and a `@media (pointer: coarse)` rule that lifts the input to 44px and the steps to 44px), the enhancer (progressive, idempotent through `enhance`, creates steppers only with `data-atlas-steppers`, `data-atlas-step` hooks read either spelling, Arrow and Page stepping, hold-to-repeat, limit sync through `bounds()` plus a MutationObserver on `disabled, readonly, min, max, step, value`, teardown removes every listener, observer and generated element), the contract props (`data-size` sm/md/lg, `data-atlas-steppers`, `data-atlas-big-step`, `min`, `max`, `step`, and the deprecated `data-steppers` / `data-big-step`), the spec and docs entries, the class registry, and the three component tokens (`root.bg`, `root.border`, `input.text`) match what section 17 reads. Native `<input type=number>` works without JavaScript. Step icons are `aria-hidden` and drawn with `currentColor`; no raw colours or spacing in the section; contrast passes (input text 16.93:1 light and dark, border input 4.65:1 light / 9.67:1 dark, focus ring 7.55:1 light / 9.35:1 dark). Logical properties throughout except the deliberate `direction: ltr; text-align: end` on the input so the value keeps left-to-right order; Do's and Don'ts are accurate and lean.

### F1 (medium, accessibility and contract): the accessible-name source is `["text"]` and the ARIA list is nearly empty

The core contract and the four native contracts read `a11y.name.from: ["text"]`. A native `input` is named by its associated `label`, `aria-label` or `aria-labelledby`; its text content is not an accessible name. The spec's `a11y.aria` is only `["aria-hidden"]`, yet the canonical example uses `aria-label="Quantity"` on the input, the labelled examples use `label` + `for`, every hint/error example wires `aria-describedby`, and the invalid state uses `aria-invalid="true"`. Cause: the same builder fallback recorded in masked-input F1 — any input-rooted spec that sets neither `a11y.nameFrom` nor `aria-label` in `a11y.aria` falls back to `["text"]`. Fix in `_core/atlas.data.js`: under `a11y`, add `"nameFrom": ["label", "aria-label", "aria-labelledby"]` and extend `aria` to `["aria-hidden", "aria-label", "aria-describedby", "aria-invalid"]`. Rebuild: the core and native contracts then carry the three name sources and the ARIA props (`aria-label`, `aria-describedby`, `aria-invalid`).

Status: fixed in 1.70.0 (b2a0f433). The accessible-name fallback returns label, aria-label and aria-labelledby for an input root and sets labelRequired; the aria list carries aria-label, aria-describedby and aria-invalid.

### F2 (medium, docs and contract): API attributes omit the native attributes the component relies on, and the step hook is undocumented

`api.attributes` lists only `data-atlas-steppers`, `data-atlas-big-step`, `min`, `max`, `step` and the two deprecated names. Because the build seeds contract props from this list, the core contract and the four native contracts carry none of the native attributes the enhancer reads or the examples use: `value`, `placeholder`, `disabled`, `readonly`, `aria-label`, `aria-describedby`, `aria-invalid`, and on the text variant `type` / `inputmode`. The step buttons' own hook, `data-atlas-step="down|up"`, appears in every example and is read by JS and CSS (`hookSel('step', ...)`, `[data-atlas-step="down"]`), but is documented nowhere; the legacy `data-step` spelling is matched by CSS but also undocumented. Fix: add to `api.attributes`: `value`, `placeholder`, `disabled`, `readonly`, `type`, `inputmode`, `autocomplete`, `aria-label`, `aria-describedby`, `aria-invalid`, `data-atlas-step`, and `data-step (deprecated, use data-atlas-step)`; add a Notes/usage hint: "Author steppers as `<button type=\"button\" class=\"atlas-number-field__step\" data-atlas-step=\"down|up\" tabindex=\"-1\" aria-hidden=\"true\">`; with `data-atlas-steppers` the script inserts any missing step button before and after the input." Rebuild. (The builder half — plain HTML attributes missing from contract props unless listed — stays the open systemic item recorded in masked-input F2.)

Status: fixed in 1.70.0 (b2a0f433). `api.attributes` gains value, placeholder, type, inputmode, autocomplete, disabled, readonly, the aria attributes, `data-atlas-step` and its deprecated spelling.

### F3 (medium, behaviour): the text variant writes "NaN" when the value is not a plain number

The enhancer says text + `inputmode="decimal"` gets the same steps by hand, and `keydown` routes ArrowUp/ArrowDown and PageUp/PageDown on any non-number input to `step()`. `step()` then computes `Number(input.value)`: for `abc` (letters typed, or pasted) or `1,5` (a decimal comma from a locale keyboard), `cur` is `NaN`, `next` is `NaN`, and `input.value = String(Number(NaN.toFixed(6)))` writes the literal string `NaN` into the field, firing input and change events. Fix in `_core/src/013-number-field.js`, in `step()`: bail out when the current value cannot be read as a number (and accept a decimal comma on text inputs):

```js
if (input.value !== '') {
  const raw = input.type === 'number' ? input.value : input.value.trim().replace(',', '.');
  if (!isFinite(Number(raw))) return false;
}
```

and read `cur` from that parsed number. Add to the review proof: a text input holding `abc` stays `abc` after ArrowUp, and `1,5` steps to `2,5` with `step="0.5"`. In `bounds()` treat a non-finite value like an empty one (both steps stay enabled) instead of relying on `NaN` comparisons.

Status: open. The text variant stepping still has no guard for a value that is not a plain number.

### F4 (low, behaviour): `step="any"` is stepped by 1

`step="any"` is valid on a native number input and means "no stepping". `step()` does `Number(input.step) > 0 ? Number(input.step) : 1`, so `any` (NaN) becomes 1 and PageUp/PageDown on a `step="any"` field changes its value, contrary to the native number semantics the description claims ("Native number input"). Fix: at the top of `step()`, `if (input.step === 'any') return false;` so PageUp/PageDown on such a field do nothing, matching the browser's own arrows.

Status: open. `step` still falls back to 1 when it is `any`.

### F5 (medium, examples): the canonical example has no visible label

Example 1 is a bare `.atlas-number-field` with `aria-label="Quantity"` and no visible label, against the system rule "Every control has a visible label" and against the pattern every other number-field example uses (and masked-input F4 fixed the same pattern). A reader who copies the canonical snippet ships an unlabelled field for sighted users. Fix in `examples[0].html`:

```html
<div class="atlas-field">
  <label class="atlas-field__label" for="qty">Quantity</label>
  <div class="atlas-number-field" data-atlas-steppers>
    <input class="atlas-number-field__input" id="qty" name="qty" type="number" min="0" max="10" value="1">
  </div>
</div>
```

Status: fixed in 1.70.0 (b2a0f433). The canonical example has a visible label.

### F6 (medium, examples and docs): the text + `inputmode="decimal"` variant is described in one hint and has no example

The description and the enhancer header both cover a text variant ("Use inputmode=\"decimal\" for text variant", "For type=text inputmode=decimal the same steps are applied by hand"), and the ai hint is the only place it appears: no example uses `type="text"`, nothing says why to choose it (e.g. a decimal keypad on phones, or a page that does not want the native number spinners/localised parsing), and the Don't ("Use for IDs or phone numbers (text + inputmode)") points at `text-field`, not this field. Fix: add an example, "Text input for decimals":

```html
<div class="atlas-field">
  <label class="atlas-field__label" for="n-dec">Amount</label>
  <p class="atlas-field__hint" id="n-dec-hint">Arrow keys step 0.5; Page keys step 5.</p>
  <div class="atlas-number-field" data-atlas-steppers>
    <input class="atlas-number-field__input" id="n-dec" name="amount" type="text" inputmode="decimal" autocomplete="off" min="0" max="10" step="0.5" value="2.5" aria-describedby="n-dec-hint">
  </div>
</div>
```

and add to `ai.usageHints`: "type=\"text\" with inputmode=\"decimal\" gives the decimal keypad without the native spinners; min, max, step and Arrow/Page stepping still work through the enhancer." (The page needs `min`/`max`/`step` as attributes because the browser does not clamp or step a text input.)

Status: open. The text + `inputmode="decimal"` variant still has no example.

### F7 (low, docs wording and states): state lines read like bare selectors, one is not a selector at all, and two styled states are missing

Spec `states` prints "invalid (`[aria-invalid=\"true\"], :user-invalid`), disabled (`:disabled`), at-limit (`stepper :disabled`)". `stepper :disabled` matches no element (`stepper` is a component name, not a tag; the CSS rule is `.atlas-number-field__step:disabled`), and none of the three lines says what the state looks like. Read-only and focus are styled in section 17 (`:has(.atlas-number-field__input[readonly])`, `:has(.atlas-number-field__input:focus-visible)`) and read-only is shown in the States example, but neither is listed. Fix in `_core/atlas.data.js`:

- `invalid`: `aria-invalid="true"` or `:user-invalid` on the input: the wrapper takes the danger border and an inset ring (the text-field invalid look); pair it with a `.atlas-field__error` line linked by aria-describedby
- `disabled`: `disabled` on the input: the disabled fill and text, cursor not-allowed, and the step buttons disabled
- `read only`: `readonly` on the input: the read-only fill, the value stays visible and focusable, and the step buttons do not step
- `at-limit`: the step button at the min or max is disabled (`.atlas-number-field__step:disabled`)
- `focus`: `:focus-visible` on the input draws the 2px focus ring on the wrapper (inherited from text-field)
- `hover`: the wrapper border turns to the strong border colour

and use `.atlas-number-field__step:disabled` as the at-limit selector so the contract matches the stylesheet.

Status: fixed in 1.70.0 (b2a0f433). Seven states are written in words, covering focus, the at-limit disabled steppers (`.atlas-number-field__step:disabled`) and read-only.

### F8 (low, accessibility docs): the WCAG list misses non-text contrast and focus visible

`a11y.wcag` is `["1.3.5", "2.1.1", "2.5.8", "3.3.2", "4.1.2"]`. The component has an input border and an invalid border whose contrast the build measures (1.4.11, as recorded for masked-input F7 and time-picker), and a 2px wrapper focus ring on the text-field's `:focus-visible` rule (2.4.7). Fix: `["1.3.5", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.2", "4.1.2"]`.

Status: fixed in 1.70.0 (b2a0f433). The WCAG list was completed.

### F9 (low, component token docs): "and icon ink" on a token no icon uses

`_core/component-tokens.json`: `number-field.input.text.$description` reads "Number field input text and icon ink." The token colours the input's value text only; the step buttons draw with `--atlas-color-action-ghost-text`, not with this token. Fix: "Number field input text." (the same boilerplate as datetime F6, count F8, footer F6, coachmark F8 and masked-input F9).

Status: fixed in 1.70.0 (b2a0f433). The description reads "Number field input text.".

### F10 (low, examples and enhancer): the step buttons carry `aria-label` while `aria-hidden="true"`

Every example's step buttons and the buttons `make()` creates carry both `aria-hidden="true"` and `aria-label="Decrease|Increase"` (plus `tabindex="-1"`). An `aria-hidden` element is removed from the accessibility tree, so the labels are dead weight; worse, hiding an operable button from AT means a screen-reader touch user can never reach the visible +/− buttons. Fix — pick one and make examples, JS, notes and contract agree:

- Keep the pointer-only design (matches the a11y note "Steppers have tabindex=-1 and aria-hidden"): drop `aria-label` from the example buttons and from `make()` (the labels there are also fixed English and not translatable).
- Or expose the buttons: drop `aria-hidden`, keep a translatable name (`label$2(host, 'decrease', 'Decrease')` / `data-atlas-label-decrease|-increase`), and update the note and `a11y.aria`.

Status: fixed in 1.70.0 (b2a0f433). The dead aria-label was dropped from the step buttons in the examples and in `make()`.

### F11 (low, CSS): the hover rule tests a `data-disabled` attribute number-field does not have

`.atlas-number-field:hover:not([data-disabled])` references `data-disabled`, which is a field idea; number-field documents and sets only `disabled` on the input, and its own disabled look comes from `:has(.atlas-number-field__input:disabled)`, which follows and overrides the hover border anyway. The guard never matches anything. Fix in section 17: use `.atlas-number-field:hover:not(:has(:disabled))` so a disabled field does not take the hover border, or drop the guard and rely on the later disabled rule.

Status: fixed in 1.70.0 (b2a0f433). The hover rule is guarded with `:not(:has(:disabled))`.

### F12 (low, native contracts): Open (systemic)

Same open systemic item as masked-input F11: the four generated native contracts copy the web a11y notes and keyboard rows (including F1's `name.from: ["text"]` and the tabs/notes wording), carry `data-steppers` / `data-big-step` without the `deprecated` flag, and lack the native props from F2. Open (systemic).

Status: open (systemic). The four native contracts still copy the web a11y wording.

## Systemic notes from this pass

- Accessible-name fallback for input-rooted components (masked-input F1, number-field F1): only `text-field` gets `a11y.name.from: ["label", "aria-label", "aria-labelledby"]` and `labelRequired: true`; every other input-rooted spec without `nameFrom` falls back to `["text"]`. Consider the fallback by root element in `_core/build.mjs`.
- `api.attributes` must list the native attributes a component uses (masked-input F2, number-field F2); the build seeds contract props from it, so anything left out disappears from the core and four native contracts.
- Text-only component token descriptions still say "and icon ink" (datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9).

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only check run; the findings stay open until they are applied, built, proved and their CI is green.
