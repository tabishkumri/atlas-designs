# Atlas Design: component review notes (28)

Entry for password-field (28 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `aa4f20c`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 28; next: pin-input (29 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `aa4f20c` (review 27) has its `ci` job green (run 51678751235, job 159748711376); the `visual` job on Linux failed as it did on `b890687` (snapshot baselines are informational on Linux).

Resolution: applied in Atlas Design 1.70.0 (commit `b2a0f433`, tag `v1.70.0`, CI run 51894152429 success at 2026-12-26T04:08:35Z). Findings still open are marked open below; the native-contract finding (F19) stays open (systemic).

## 28. password-field (reviewed 25 Dec 2026)

Source read at main `aa4f20c` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/password-field.json`, CSS section 14 in `_core/atlas.css`, enhancer `_core/src/010-password-field.js` (compiled into `_core/atlas.js`, registered as `init$16` in the `Atlas.forms` inits), helpers `_core/src/007-shared-helpers-for-forms.js` (`enhance`, `label$2`, `SVG.eye` / `SVG.eyeOff`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/password-field.json`.

Present and correct: HTML examples (nine: canonical, current password, new password invalid with the toggle omitted, disabled, sizes, visible / read only / loading, and the three label positions), CSS section 14 (input border, radius, fill, invalid border plus inset ring, read-only fill, disabled fill and text, placeholder, three sizes, toggle positioned inside the end edge with a padding-inline-end on the input that reserves its width, hover / active / disabled toggle fills, icon swap by `data-icon` and `aria-pressed`, and a `@media (pointer: coarse)` rule that lifts the input to 44px and the toggle to 44px), the enhancer (progressive, idempotent through `enhance`, creates the toggle with both `data-icon="show"` and `data-icon="hide"` glyphs when markup omits it, sets `aria-label` through the translatable `data-atlas-label-show-password` hook, sets `aria-pressed` from the input type, keeps the label static, restores the caret with `setSelectionRange`, reverts a visible password to hidden on form submit, emits `atlas:toggle` with `{open, source}`, returns a teardown that removes the click and submit listeners), paste is never intercepted, the toggle is a native button (Enter and Space work without scripting), the spec token list matches section 14 exactly (36 tokens, no raw values), and contrast passes in both themes: input text 16.93:1, placeholder 6.85:1 light / 9.67:1 dark, input border 4.65:1 light / 9.67:1 dark, invalid border 4.85:1 light / 7.05:1 dark, toggle icon (ghost text) 10.23:1 light / 9.35:1 dark, focus ring 7.55:1 light / 9.35:1 dark. The contract's props, slots, states and a11y mirror the spec except where noted below.

### F1 (medium, accessibility and contract): the accessible-name source is `["text"]` and the ARIA list is just `aria-pressed`

The core contract and the four native contracts read `a11y.name.from: ["text"]`. A native `input` is named by its associated `label`, `aria-label` or `aria-labelledby`; its text content is not an accessible name. The spec's `a11y.aria` is only `["aria-pressed"]`, yet the examples use `aria-label`, `for`/`id` labels, `aria-describedby` and `aria-invalid`, and the toggle needs its own `aria-label`. Cause: the builder fallback recorded in masked-input F1 and number-field F1 — an input-rooted spec that sets neither `a11y.nameFrom` nor `aria-label` in `a11y.aria` falls back to `["text"]`. Fix in `_core/atlas.data.js`: under `a11y`, add `"nameFrom": ["label", "aria-label", "aria-labelledby"]` and set `"aria": ["aria-pressed", "aria-label", "aria-describedby", "aria-invalid"]`. Rebuild: the core and native contracts then carry the three name sources and an `aria-labelledby` prop.

Status: fixed in 1.70.0 (b2a0f433). The accessible-name fallback returns label, aria-label and aria-labelledby for an input root and sets labelRequired; the aria list was completed.

### F2 (medium, docs and contract): there is no API block, so the contract props are only `data-size` and the docs print no API line

The spec has no `api` object at all. Because the build seeds contract props from `api.attributes` and only samples the component root's attributes, the core and four native contracts carry a single prop (`data-size`) and omit every attribute the component actually uses: on the input `type` (password|text), `name`, `value`, `placeholder`, `autocomplete` (current-password|new-password), `required`, `readonly`, `disabled`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`; on the toggle button `aria-label`, `aria-pressed`, `disabled`. The enhancer also reads the translatable label hook `data-atlas-label-show-password` (through `label$2(host, 'show-password', 'Show password')`), which is documented nowhere. Fix in `_core/atlas.data.js`: add an `api` block with `attributes`: `type`, `name`, `value`, `placeholder`, `autocomplete`, `required`, `readonly`, `disabled`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-pressed`, `data-atlas-label-show-password` (the variant `data-size` is already seeded from `variants`); add notes/usage hints: the toggle button must be `type="button"` with `aria-label="Show password"` and `aria-pressed`, the script adds it when the markup omits it, and `data-atlas-label-show-password="..."` on the field or an ancestor replaces the generated English label. Rebuild so the contract and docs carry the props and the API line.

Status: fixed in 1.70.0 (b2a0f433). An API block and hints were added: type, name, value, placeholder, autocomplete, required, readonly, disabled, the aria attributes and `data-atlas-label-show-password`; the contracts rebuilt from it.

### F3 (low, contract): the contract carries no `recommendedAttrs` for autocomplete

The spec puts "autocomplete is required for 3.3.8" only in `ai.usageHints`. The builder derives `a11y.recommendedAttrs: ["autocomplete"]` from a note that mentions autocomplete (`s.a11y.notes.some((n) => /autocomplete/i.test(n))`), so the core and native contracts carry none. Fix: add to `a11y.notes`: "Autocomplete is required for 3.3.8: current-password for sign-in, new-password for sign-up." Rebuild.

Status: fixed in 1.70.0 (b2a0f433). An a11y note covers autocomplete and `recommendedAttrs` now carries it.

### F4 (medium, contract consistency): the anatomy marks the toggle required, the contract and the example treat it as optional

Spec `anatomy` has `toggle` with `required: true`, so the docs print it without "(optional)", but the contract slot is `required: false` (the build relaxed it to pass the "New password, invalid" example, which omits the toggle and says JS adds it) and the enhancer creates the toggle when missing. A reader of the docs builds the button by hand; a reader of the contract expects it optional. Fix in `_core/atlas.data.js`: set the `toggle` anatomy entry `"required": false` and add to `ai.usageHints`: "The script inserts the toggle button when the markup omits it; include it for no-JS pages." Rebuild so the docs print the toggle as optional.

Status: fixed in 1.70.0 (b2a0f433). The anatomy marks the toggle optional, as the contract and example treat it.

### F5 (medium, behaviour): a JS-created toggle ignores a disabled input

The enhancer sets `toggle.type`, `aria-label` and `aria-pressed` but never copies `input.disabled` to the toggle (nor observes `disabled` changes). The Disabled example only works because its markup hand-disables the button; the documented "toggle added by JS" example on a disabled field would render an enabled button that reveals a disabled password. Fix in `_core/src/010-password-field.js`: set `toggle.disabled = input.disabled` when creating or binding it, keep it in sync when the input is disabled or re-enabled (e.g. a `disabled` attribute MutationObserver, disconnected in the teardown, or re-sync on click and focus), and ignore clicks while `input.disabled`. Note the behaviour in `a11y.notes`.

Status: fixed in 1.70.0 (b2a0f433). A script-created or authored toggle follows a disabled input.

### F6 (medium, examples): the canonical example has no visible label

Example 1 ("Canonical") is a bare `.atlas-password-field` with `aria-label="Password"` and no visible label, against the system rule "Every control has a visible label" and against every other password-field example (and number-field F5 fixed the same pattern). Fix in `examples[0].html`:

```html
<div class="atlas-field">
  <label class="atlas-field__label" for="pw">Password</label>
  <div class="atlas-password-field">
    <input class="atlas-password-field__input" id="pw" name="password" type="password" autocomplete="current-password">
    <button type="button" class="atlas-password-field__toggle" aria-label="Show password" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" data-icon="show"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke-width="2"/></svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" data-icon="hide"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke-width="2"/><path d="M3 3l18 18" stroke-width="2"/></svg>
    </button>
  </div>
</div>
```

Status: fixed in 1.70.0 (b2a0f433). The canonical example has a visible label.

### F7 (medium, examples): the canonical toggle carries only the show icon, so the button goes blank when pressed

Example 1's toggle contains only the `data-icon="show"` SVG. CSS hides `[data-icon="show"]` when `aria-pressed="true"` and shows `[data-icon="hide"]`; with no hide icon the button is empty in the revealed state. Every other example ships both icons. Fix: use the markup in F6, which adds the `data-icon="hide"` SVG to the canonical toggle (or omit the button so the script inserts both icons).

Status: fixed in 1.70.0 (b2a0f433). The canonical toggle carries both icons.

### F8 (medium, examples): the Visible example changes the toggle label, against the component's own rule

The "Visible, read only and loading" example sets `aria-label="Hide password"` on the `aria-pressed="true"` toggle. The spec note says "Toggle label is static 'Show password'; aria-pressed is the state", the Don't says "Change the toggle label with state", and the enhancer never changes the label. Copying the example leaves the button labelled "Hide password" in both states. Fix in `examples[5].html`: change that toggle's `aria-label` to "Show password".

Status: fixed in 1.70.0 (b2a0f433). The Visible example keeps the static toggle label.

### F9 (medium, examples and CSS): the loading example's spinner lands on the toggle and the busy cursor rule never fires

The Loading example puts `aria-busy="true"` on a `.atlas-field__control` wrapper. That wrapper's `::after` spinner sits at the inline end of the control, which is exactly where the absolute toggle button is, and the field rule `.atlas-field__control[aria-busy="true"] > :where(input, select, textarea)` does not reach the nested `.atlas-password-field__input`, so no end padding is added. Section 14's own `.atlas-password-field__input[aria-busy="true"] { cursor: progress; }` never matches the example. Pick one pattern, make the CSS and example agree, and list loading in `states`:

- Either keep the `.atlas-field__control[aria-busy="true"]` wrapper and add password-field rules (offset the field spinner clear of the toggle, or hide the toggle while busy, and pad the nested input's inline end), or
- Put `aria-busy="true"` on the input itself (the existing rule then fires) and add a busy treatment for the password field (e.g. a progress cursor on the wrapper and a spinner placed inside the field's start or beside the toggle).

Add a usage hint naming the chosen attribute position.

Status: open. The loading example spinner and the busy cursor rule were not changed.

### F10 (low, examples): the Disabled example's eye icon is only the pupil

Example 4's toggle SVG is `<svg viewBox="0 0 24 24" aria-hidden="true" data-icon="show"><circle cx="12" cy="12" r="3" stroke-width="2"/></svg>`: the eye outline path is missing, so the button renders a lone circle. It also has no `data-icon="hide"` glyph. Fix: use the same two-SVG markup as the other examples (the button is disabled, so the hide glyph only matters if it is re-enabled).

Status: fixed in 1.70.0 (b2a0f433). The Disabled example carries the full eye icon.

### F11 (low, CSS): on coarse pointers the input's end padding is smaller than the 44px toggle

Section 14 sets `padding-inline-end: calc(max(var(--_h), var(--atlas-size-icon-lg)) + var(--atlas-density-space-px8))` on the input and, under `@media (pointer: coarse)`, widens the toggle to `var(--atlas-size-tap-target)` (44px) without widening the input padding. At `data-size="sm"` that padding is 32px + 8px = 40px (24px + 8px = 32px at compact density) against a 44px button, so a long password can slide under the toggle. Fix inside the coarse block:

```css
.atlas-password-field__input { padding-inline-end: calc(max(var(--_h), var(--atlas-size-tap-target)) + var(--atlas-density-space-px8)); }
```

Status: fixed in 1.70.0 (b2a0f433). On coarse pointers the input end padding clears the 44px toggle.

### F12 (low, semantic tokens): the 24px target floor is an icon size token

`.atlas-password-field__toggle` uses `max(var(--_h), var(--atlas-size-icon-lg))` for its inline size and in the `inset-inline-end` calc, and the input's `padding-inline-end` repeats it. That is the 24px pointer-target floor, and the target-size role exists at the same value: `--atlas-size-target-min` (same convention as show-more F2 and footer F2). Fix: use `var(--atlas-size-target-min)` in those three places (no visual change: `--_h` is never below 24px) and swap `--atlas-size-icon-lg` for `--atlas-size-target-min` in the spec's `tokens` list.

Status: fixed in 1.70.0 (b2a0f433). The 24px floor reads `--atlas-size-target-min`.

### F13 (low, semantic tokens): the invalid border uses the action danger fill role

`.atlas-password-field__input:is([aria-invalid="true"], :user-invalid)` draws its border and inset ring with `--atlas-color-action-danger-bg` (the filled action role). The border role for the same colour exists (`--atlas-color-border-danger`, used by text-field's invalid outline, same primitive in light, dark and high contrast). Fix: use `var(--atlas-color-border-danger)` in both declarations and list it in the spec's `tokens` list in place of `--atlas-color-action-danger-bg`.

Status: fixed in 1.70.0 (b2a0f433). The invalid border uses `color.border.danger`.

### F14 (low, CSS states): the hover rule is a no-op

`.atlas-password-field__input:hover:not(:disabled, [readonly]) { border-color: var(--atlas-color-border-strong); }` sets a colour identical to the base border: `--atlas-color-border-strong` and `--atlas-color-border-input` both resolve to neutral.500 in light, neutral.300 in dark and neutral.900 in high-contrast light. Hover changes nothing (the same rule exists on text-field, textarea, search-field, number-field, select and combobox — systemic note). Fix for this component: drop the hover rule until a semantic tier has a stronger input border, or give the hover border a token that differs from `border-input` in every theme; do not list hover as a styled state unless it changes.

Status: fixed in 1.70.0 (b2a0f433). The no-op hover rule was dropped.

### F15 (low, accessibility docs): the WCAG list misses non-text contrast, focus visible and target size

`a11y.wcag` is `["1.3.5", "2.1.1", "3.3.8", "4.1.2"]`. The component has an input border and invalid border whose contrast the build measures (1.4.11), a focus ring on the input and toggle from the global `:focus-visible` rule (2.4.7), and a toggle whose own `minTarget` states the 24px / 44px minimum (2.5.8). Fix: `["1.3.5", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.8", "4.1.2"]` (same additions as masked-input F7 and number-field F8).

Status: fixed in 1.70.0 (b2a0f433). The WCAG list was completed to cover the component.

### F16 (low, docs and contract wording): state lines are bare selectors, one is not a selector at all, and three styled states are missing

Spec `states` prints `visible (toggle[aria-pressed="true"])`, `invalid ([aria-invalid="true"])`, `disabled (:disabled)`. `toggle` is a part name, not a selector (the CSS rule is `.atlas-password-field__toggle[aria-pressed="true"]`), and none of the lines says what the state looks like. Read-only, loading and focus are styled (or shown in examples) but not listed; hover is listed in F14. Fix in `_core/atlas.data.js`: reword as, and use the full selector:

- `visible`: `.atlas-password-field__toggle[aria-pressed="true"]`: the slashed eye shows; the script switches the input to `type="text"`
- `invalid`: `aria-invalid="true"` or `:user-invalid` on the input: the danger border and inset ring; pair it with a `.atlas-field__error` line linked by `aria-describedby`
- `disabled`: `disabled` on the input: the disabled fill and text with a not-allowed cursor; disable the toggle with it
- `read only`: `readonly` on the input: the read-only fill; the value stays visible and the toggle can reveal it
- `loading`: the busy state settled in F9: progress cursor while the field waits
- `focus`: `:focus-visible` on the input or the toggle draws the 2px focus ring

Status: fixed in 1.70.0 (b2a0f433). The six states are written in words.

### F17 (low, component token docs): "and icon ink" on a token that colours only text, and text on an icon-only token

`_core/component-tokens.json`: `password-field.input.text.$description` reads "Password field input text and icon ink." The input's icons (the toggle eye) are coloured by the toggle token, so this token colours input text only. `password-field.toggle.text.$description` reads "Password field toggle text and icon ink." though the toggle is icon-only (there is no label text in it). Fix: "Password field input text." and "Password field toggle icon ink." (the same boilerplate sweep as datetime F6, count F8, footer F6, coachmark F8, masked-input F9 and number-field F9).

Status: fixed in 1.70.0 (b2a0f433). The token descriptions were corrected.

### F18 (low, docs): the Do's and Don'ts leave out the toggle's required markup

The list is one Do ("Use current-password or new-password") and two Don'ts ("Block paste", "Change the toggle label with state"). Nothing says the toggle button needs `type="button"`, `aria-label` and `aria-pressed`, or that the script adds it when omitted. Fix: add a Do, "Include the toggle button (type=\"button\", aria-label=\"Show password\", aria-pressed) — the script adds it when omitted", and a Don't, "Put aria-pressed on the input (it belongs on the button)". Keep the existing three.

Status: fixed in 1.70.0 (b2a0f433). The Do's and Don'ts cover the toggle markup.

### F19 (low, native contracts): Open (systemic)

Same open systemic item as masked-input F11 and number-field F12: the four generated native contracts copy the web a11y wording (including F1's `name.from: ["text"]` and the Enter/Space row) and the web state selectors (including F16's invalid `toggle[aria-pressed="true"]`), and lack the props from F2 and the WCAG additions from F15. Open (systemic).

Status: open (systemic). The four native contracts still copy the web a11y wording.

## Systemic notes from this pass

- Hover border no-op (password-field F14): `--atlas-color-border-strong` equals `--atlas-color-border-input` in light, dark and high-contrast themes, so every field hover rule that sets `border-color: var(--atlas-color-border-strong)` changes nothing (text-field, textarea, search-field, number-field, select, combobox, password-field). Either add a distinct hover border token or drop the rules.
- Accessible-name fallback for input-rooted components (masked-input F1, number-field F1, password-field F1): still only `text-field` gets `a11y.name.from: ["label", "aria-label", "aria-labelledby"]` and `labelRequired: true`; consider the fallback by root element in `_core/build.mjs`.
- `api.attributes` must list the native attributes a component uses (masked-input F2, number-field F2, password-field F2); the build seeds contract props from it, so anything left out disappears from the core and four native contracts. A spec with no `api` block at all loses every attr but its root variants.
- `a11y.recommendedAttrs: ["autocomplete"]` is derived only from `a11y.notes` (password-field F3); specs that mention autocomplete only in `ai.usageHints` miss it. Consider checking `ai.usageHints` too.
- Text-only component token descriptions still say "... and icon ink." (datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17).

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `aa4f20c` verified: `ci` job success (run 51678751235), `visual` job failure is the Linux baseline comparison (informational on Linux, same on `b890687`).
