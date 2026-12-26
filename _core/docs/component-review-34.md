# Atlas Design: component review notes (34)

Entry for search-field (34 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `d8ca820` (1.67.8). At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and every code fix needs `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 34; next: segmented-control (35 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `d8ca820` (review 33, rating) is verified: its `ci` job succeeded (run 51696130263, completed 00:49:48Z).

Resolution: applied in Atlas Design 1.74.0 (commit `0026f45b`, tag `v1.74.0`). Findings F1-F13 are fixed; F14 is applied by regenerating the four native contracts, with the systemic native-role note left open below.

## 34. search-field (reviewed 25 Dec 2026)

Source read at main `d8ca820` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/search-field.json`, CSS section 16 in `_core/atlas.css`, JS enhancer in `_core/src/012-search-field.js` (compiled into `_core/atlas.js`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{flutter,swift,react-native,kotlin}/contracts/search-field.json`.

Present and correct: the spec, CSS section 16, the progressive JS enhancer (it adds the clear button when missing, hides it when the field is empty, clears on Escape and on the button, dispatches native `input`/`change` and emits `atlas:change`), the core and four native contracts, the generated docs, and the class registry (`.atlas-search-field`, `__icon`, `__input`, `__clear`) all exist for search-field. The spec's 43-token list equals the 43 `--atlas-*` tokens section 16 references (checked programmatically); custom properties are the two component tokens plus internal `--_h`. The base works without JavaScript: a native `input type=search` in a form, the WebKit cancel button is hidden so there is only one clear, the clear hides by `:placeholder-shown` while the field is empty, the glass is `aria-hidden`, and the icon/clear placement is logical (mirrors in RTL). Target size is met: the clear button is 24 to 40px by size and 44px on coarse pointers (`@media (pointer: coarse)` sets the input to `max(var(--_h), var(--atlas-size-tap-target))` and the clear to 44px), matching `minTarget`. The clear button's ink is `action.ghost.text` on the input fill (10.23:1 light, 9.35:1 dark), the icon is `text.secondary`, and the placeholder is `text.placeholder` on the surface (6.85:1 light, 9.67:1 dark). The floating, start and top label positions all work inside `.atlas-field` (section 12 already offsets the floating label past `.atlas-search-field__icon`).

### F1 (high, JS behaviour): read-only and disabled fields still clear on Escape and on the clear button

`doClear` only checks `input.value === ''`. It never checks `input.readOnly` or `input.disabled`, so in the documented "Invalid and read only" example the clear button clears a read-only value, dispatches native `input`/`change`, moves focus into it and emits `atlas:change { value: '', source: 'button' }`; the same happens with Escape. A disabled input that carries a value also gets a JS-added clear button that is still enabled and still clears it on click. Read-only and disabled must be inert.

Fix in `_core/src/012-search-field.js`:

```js
const locked = () => input.disabled || input.readOnly;
const sync = () => {
  clear.hidden = input.value === '';
  clear.disabled = input.disabled;
};
const doClear = (source) => {
  if (locked() || input.value === '') return;
  input.value = '';
  fireNative(input);
  sync();
  input.focus();
  emit(host, 'change', { value: '', source });
};
```

and in section 16 make the clear rules skip a disabled button: `.atlas-search-field__clear:hover:not(:disabled) { ... }`, `.atlas-search-field__clear:active:not(:disabled) { ... }`, and `.atlas-search-field__clear:disabled { cursor: not-allowed; }`. No-JS authors get the same guard in CSS: `.atlas-search-field__input:disabled ~ .atlas-search-field__clear { pointer-events: none; opacity: var(--atlas-state-disabled); }` (add `--atlas-state-disabled` to the spec `tokens` list if used).

Status: fixed in 1.74.0 (0026f45b). `locked()` blocks Escape and the clear button for read-only and disabled inputs, `sync` sets `clear.disabled` from the input, and section 16 skips hover and active on a disabled clear, gives it a not-allowed cursor and makes a disabled input's clear inert in pure CSS.

### F2 (medium, CSS and layout): typed text runs under the clear button at `lg` and on coarse pointers

The input reserves a fixed `padding-inline-end: calc(var(--atlas-size-icon-lg) + var(--atlas-density-space-px8))` = 32px whatever the size, while the clear button grows with the height: at `md` it is `max(40 - 8, 24)` = 32px inset 4px (ends 36px from the inline end, a 4px gap), but at `lg` it is `max(48 - 8, 24)` = 40px inset 4px (spans 44px, overlapping the text area by 12px), and on coarse pointers it is 44px at `inset-inline-end: 0` (spanning 44px, overlapping by 12px). Long text sits behind the button at `lg` and on touch. Fix: drive both from one local size.

```css
.atlas-search-field { --_clear: max(calc(var(--_h) - var(--atlas-density-space-px8)), var(--atlas-size-icon-lg)); }
.atlas-search-field__input { padding-inline-end: calc(var(--_clear) + var(--atlas-space-inline-tight) + var(--atlas-density-space-px4)); }
.atlas-search-field__clear { inline-size: var(--_clear); block-size: var(--_clear); }
@media (pointer: coarse) {
  .atlas-search-field { --_clear: var(--atlas-size-tap-target); }
}
```

The tokens this uses are already in the spec list; no visual change at `md` comfortable density.

Status: fixed in 1.74.0 (0026f45b). One `--_clear` custom property drives the clear button size and the input's inline-end padding, and becomes the 44px tap target on coarse pointers.

### F3 (medium, JS lifecycle): teardown leaves the generated clear button and its label behind, and the button state goes stale

`init` creates a `<button>` when the author gave none, injects `aria-label` when the button has no name, and sets `clear.hidden`; the returned cleanup removes the three listeners and nothing else. After teardown the created button stays in the DOM (with its injected label) and `clear.hidden` keeps its last value. Also `sync` runs only on native `input` events, so an author script setting `input.value` (or a form reset) leaves a visible clear button on an empty field.

Fix: track what the script created or changed and reverse it in cleanup, and re-sync on the other value-changing events:

```js
let created = false, named = false;
if (!clear) { clear = document.createElement('button'); /* ... */ created = true; }
if (!clear.hasAttribute('aria-label') && !clear.textContent.trim()) {
  clear.setAttribute('aria-label', label$2(host, 'clear', 'Clear search')); named = true;
}
input.addEventListener('change', sync);
input.addEventListener('search', sync);
return () => {
  input.removeEventListener('input', sync);
  input.removeEventListener('change', sync);
  input.removeEventListener('search', sync);
  input.removeEventListener('keydown', onKey);
  clear.removeEventListener('click', onClear);
  if (named) clear.removeAttribute('aria-label');
  if (created) clear.remove();
};
```

Status: fixed in 1.74.0 (0026f45b). The enhancer records whether it created the button or named it and reverses both on teardown, re-syncs on `change` and `search` as well as `input`, and keeps the clear button in step with the disabled state.

### F4 (medium, semantics and tokens): the input uses the heading-h6 role for typed text

`.atlas-search-field__input` sets `font-family: heading-h6-family; font-size: heading-h6-size; font-weight: heading-h6-weight; line-height: heading-h6-leading`, which is Inter 14px / weight 600 / 22px with no letter-spacing: headings-role, semibold. The `sm` and `lg` rules override only size and leading, so the placeholder and every typed character stay semibold at all three sizes. text-field and textarea use `body-base` (14px, weight 400, 22px, tracking), so the same form shows regular text in a text field and bold text in a search field. heading-h6 is also a heading role and a `font-weight` the Atlas rules forbid for styling.

Fix: switch the base rule to the body role and carry tracking, as text-field does:

```css
font-family: var(--atlas-typography-body-base-family);
font-size: var(--atlas-typography-body-base-size);
font-weight: var(--atlas-typography-body-base-weight);
line-height: var(--atlas-typography-body-base-leading);
letter-spacing: var(--atlas-typography-body-base-tracking);
```

Keep the `sm` override on body-small size and leading (weight 400 is inherited) and the `lg` override on heading-h5 size and leading, exactly as text-field does. In the spec `tokens` list replace `--atlas-typography-heading-h6-family`, `-leading`, `-size`, `-weight` with `--atlas-typography-body-base-family`, `-size`, `-weight`, `-leading`, `-tracking`. (Systemic: see the note below; select and number-field share the heading-h6 style.)

Status: fixed in 1.74.0 (0026f45b). The input uses body-base family, size, weight, leading and tracking; the spec token list swaps the four heading-h6 tokens for the five body-base tokens.

### F5 (medium, accessibility): the loading state is visual only and the notes never say how to announce it

While loading, `[aria-busy="true"]::before` draws a spinner by fading the glass (`opacity: 0`) and adding a CSS pseudo-element; a pseudo-element with no text is not read. `aria-busy="true"` sits on the form and nothing else tells a screen reader that results are loading, nor where the results will appear. The a11y metadata lists `aria-busy` but the single note says nothing about it. Fix (docs and metadata; the CSS spinner is right): add to `a11y.notes`: "While loading, set aria-busy=\"true\" on the form and state the loading in a polite status region (or Atlas.announce) next to the results; the spinner is decorative"; and state the same in the `loading` state wording (F6).

Status: fixed in 1.74.0 (0026f45b). The a11y notes and the loading state now say to set aria-busy on the form and announce the loading in a polite status region; the spinner stays decorative.

### F6 (medium, docs accuracy): the states list is incomplete and prints prose where a selector belongs

Section 16 styles `[aria-invalid="true"], :user-invalid` (danger outline), `[readonly]` (sunken fill), hover (`border-strong`, `:hover`), and every control gets the global `:focus-visible` ring, and the "Invalid and read only" example uses both. Yet `states` lists only `loading` (`[aria-busy="true"]`), `disabled` (`:disabled`) and `empty` ("clear button hidden"), so the docs and the contract states omit invalid, read only, hover and focus, and "empty" is a sentence in the selector slot that the contract copies as `"selector": "clear button hidden"`. Rewrite the states in the prose-after-selector convention used by text-field and range-slider:

- `loading`: `[aria-busy="true"]` — the glass is replaced by a spinner while results load
- `invalid`: `[aria-invalid="true"], :user-invalid` — the outline turns danger colour; pair it with an error message linked by `aria-describedby`
- `disabled`: `:disabled` — dimmed fill and no pointer; text, the clear button and Escape do nothing
- `read only`: `[readonly]` — sunken fill; the value can be read and copied but not typed or cleared
- `empty`: `default with :placeholder-shown` — the clear button is hidden while the field is empty (needs `placeholder=" "` for the no-JS rule; the script hides it regardless)
- `hover`: `:hover` — the outline darkens (not on disabled or read-only)
- `focus`: `:focus-visible` — the global 2px focus ring

Status: fixed in 1.74.0 (0026f45b). The states are rewritten as selector plus prose: loading, invalid, disabled, read only, empty, hover and focus.

### F7 (medium, accessibility metadata): the landmark's accessible name cannot come from text, and aria-labelledby is missing

`a11y.name.from` is `["text", "aria-label"]` and `a11y.aria` is `["aria-busy", "aria-label"]`. The root is `form[role=search]` (a landmark; `<search>` is the same landmark), and a landmark takes its name only from author attributes (`aria-label`, `aria-labelledby`), never from its content; only the `searchbox` input inside it takes its name from a `<label>` or `aria-label`. As printed, the contract tells a generator that the landmark can be named from text, and `aria-labelledby` is missing from both the aria list and the contract props (the same class recorded on rating F5 and radio-group F4). The WCAG list `1.3.5, 2.1.1, 2.5.8, 3.3.2, 4.1.2` also omits `1.4.11` (input border, icon and focus contrast, which text-field and select claim) and `2.4.7` (the clear button's focus ring).

Fix: `a11y.name.from: ["aria-label", "aria-labelledby"]`; `a11y.aria` add `aria-labelledby`, `aria-describedby`, `aria-invalid`; `a11y.wcag` add `1.4.11`, `2.4.7`. Replace the note with two: "Name the search landmark with aria-label (or aria-labelledby) on the form, or use a <search> element; name the input with a <label> or aria-label" and "The clear button needs its own name: Clear search, or data-atlas-label-clear". These print in the docs Accessibility line and flow to the contracts on rebuild.

Status: fixed in 1.74.0 (0026f45b). `a11y.nameFrom` is `['aria-label', 'aria-labelledby']`, `a11y.aria` adds aria-labelledby, aria-describedby and aria-invalid, WCAG adds 1.4.11 and 2.4.7, and the notes are split as asked.

### F8 (medium, contract and API surface): the input's attributes and the clear-label hook are missing from the contract

The contract's props hold only `data-size`, `aria-busy` and `aria-label`. Everything the input actually carries in the documented examples (`name`, `placeholder`, `autocomplete`, `enterkeyhint`, `value`, `disabled`, `readonly`, `aria-invalid`, `aria-describedby`, `aria-labelledby`, `action`, `method`) is dropped by the builder's `data-*`/`aria-*`-only filter — the shared blocker recorded on date-picker F2, combobox F8, calendar F5 and copy-button F2. Separately, the script reads `data-atlas-label-clear` (`label$2(host, 'clear', 'Clear search')`) to translate the clear button's default name, and no doc, note, API list or example mentions it.

Fix: the builder pass for plain HTML attributes (shared); then document `data-atlas-label-clear` in the spec notes ("The script names a generated or unnamed clear button Clear search; set data-atlas-label-clear on the form or an ancestor to translate it") and add the translated example from F9. Rebuild.

Status: fixed in 1.74.0 (0026f45b). `api.attributes` lists data-size, action, method, name, value, placeholder, autocomplete, enterkeyhint, disabled, readonly, aria-label, aria-labelledby, aria-describedby, aria-invalid, aria-busy and data-atlas-label-clear, so the core and four native contracts carry them; data-atlas-label-clear is documented in the notes and shown in the Translated clear label example.

### F9 (low, docs and examples): one misleading example hint, and two behaviours have no example

- The "Basic" example's first line is `<p class="atlas-field__hint">Type to show the clear button; Escape clears.</p>` directly inside the example, outside any `.atlas-field` and not tied to the input by `aria-describedby`: on the live page it floats above the field as loose text and screen readers never associate it. Either attach it (`id` + `aria-describedby` on the input) or drop it and put the sentence in the notes.
- No example shows `data-atlas-label-clear` (e.g. a "Translated clear label" example: the Basic markup with `data-atlas-label-clear="Clear search text"` on the form).
- No example shows a disabled field with a value (the "Loading and disabled" disabled example is empty, so the clear button is hidden and the F1 fixed path is never demonstrated); give the disabled input a `value` so the disabled state shows with content and no clear.

Status: fixed in 1.74.0 (0026f45b). Basic drops the loose hint paragraph; a Translated clear label example sets data-atlas-label-clear on the form with no clear button; the disabled field in Loading and disabled carries value="invoices".

### F10 (low, semantic tokens and CSS details)

- The invalid outline uses `--atlas-color-action-danger-bg` (a solid destructive-button fill role) for both the border and the inset fill. The border role is `--atlas-color-border-danger` (same value today in light and dark — danger.500 / danger.300 — so no visual change, but the role is wrong and would drift if the action fill moved), and text-field keeps a component token for it (`text-field.control.border-invalid` → `{color.border.danger}`). Fix: add `search-field.input.border-invalid` → `{color.border.danger}` ("Search field outline when invalid.") to `_core/component-tokens.json`, use it in both declarations, and swap `--atlas-color-action-danger-bg` for `--atlas-component-search-field-input-border-invalid` in the spec `tokens` list. (Same in number-field; sweep.)
- `.atlas-search-field__input:hover:not(:disabled)` also matches a read-only input, so hovering a read-only field darkens its border; text-field uses `:hover:not(:disabled, [readonly])`.
- The disabled placeholder keeps `--atlas-color-text-placeholder`; text-field also dims `:disabled::placeholder` to `--atlas-color-text-disabled`.
- The input has no `transition` on border-color/outline-color, while text-field does; add the same two transitions (`--atlas-motion-duration-fast`, `--atlas-motion-easing-standard`).

Status: fixed in 1.74.0 (0026f45b). search-field.input.border-invalid maps to {color.border.danger} and paints both the border and the inset ring, the hover rule skips readonly, the disabled placeholder dims to text.disabled, and the input transitions border and outline colour with the motion duration and easing tokens.

### F11 (low, component-token docs): the input-text token claims to colour icons

In `_core/component-tokens.json`, `search-field.input.text.$description` reads "Search field input text and icon ink." The token colours typed text only: the glass icon uses `--atlas-color-text-secondary` and the clear button uses `search-field.clear.text`. Change to "Search field typed text." (`search-field.input.bg` "Search field input fill." and `search-field.clear.text` "Search field clear button icon ink." are fine).

Status: fixed in 1.74.0 (0026f45b). search-field.input.text reads "Search field typed text."

### F12 (low, docs wording): description and Do/Don't

- Description: "Search form with glass icon..." reads as a material; say "magnifying-glass icon".
- Do: "Keep a placeholder so the clear button can hide in pure CSS" — add why and where the button goes: the no-JS rule is a sibling selector, so the clear button must come after the input; always give the field a `placeholder` (even `" "` inside `.atlas-field`).
- Add a Don't: "Put the clear button before the input: the :placeholder-shown rule only hides a following sibling".
- Notes add: Escape clears only while the caret is in the input (not from the clear button); the clear button is added by the script if missing and named Clear search unless it already has a name (`data-atlas-label-clear` translates it); read-only and disabled fields ignore Escape and the clear button; clearing dispatches native `input` and `change` on the input and emits `atlas:change` with `{ value: "", source }`, `source` being `escape` or `button`.

Status: fixed in 1.74.0 (0026f45b). The description says magnifying-glass icon; the Do's say where the clear button goes and why; the Don't is added; the notes cover Escape scope, the generated clear name and data-atlas-label-clear, locked fields and the atlas:change sources.

### F13 (low, keyboard and events docs)

The keyboard table lists only Enter (Submit) and Escape (Clear the text). Add: `Tab`: moves from the input to the clear button while it is shown (and on to the next control); `Enter / Space`: on the clear button, clears. Scope Escape to the input, as in F12. The event detail is documented as `{value, source}` but the two source values (`escape`, `button`) are never listed; list them in the notes.

Status: fixed in 1.74.0 (0026f45b). Keyboard adds Tab and Enter / Space on the clear button and scopes Escape to the input; the event detail lists the escape and button sources.

### F14 (low, native contracts)

The four platform contracts map the roles and tokens correctly (Flutter `TextField` with `labelText` and `Semantics`, Swift `.isSearchField`, Kotlin/RN `accessibilityRole="search"`), but they copy the web-only note "The input still needs an accessible name (label or aria-label)." and map `aria-busy` to a whole-field live region/value ("Loading"), which is not how the loading state is conveyed here. These follow the systemic native-note cleanup recorded on fab F8; after the F7 note split, rebuild so the four contracts pick the new notes and props up.

## Systemic notes from this pass

- Forms typography is split: search-field (F4), number-field and select use the heading-h6 role (14px, weight 600) for typed text, while text-field and textarea use body-base (14px, weight 400, with tracking). One sweep across the Forms sections should move select and number-field to body-base too, and update their token lists.
- Invalid outline tokens: search-field (F10) and number-field paint the invalid outline with `--atlas-color-action-danger-bg`; text-field uses a component token mapped to `{color.border.danger}` and select/checkbox use `--atlas-color-border-danger` directly. One pass can add the missing component tokens and swap all three fields.
- States written as prose in the selector slot (`"how": "clear button hidden"` in search-field; `"how"` strings elsewhere that are sentences) print in the contract as selectors. The builder could keep a `selector` field separate from a prose `description`; until then keep the selector first and the words after.
- The contract builder still drops every plain HTML attribute (F8), the shared blocker for fields (date-picker F2, combobox F8, calendar F5, copy-button F2). Fix it once and rebuild every field contract in the same pass.
- Native contracts still carry web-only notes (F14, fab F8); rebuild the four after the spec notes change.

Proof: not run this pass in a browser or a build (the MacBook is off for the macOS reinstall, last seen 24 Dec 2026 21:21 UTC, and every fix above needs `node _core/build.mjs`). The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `d8ca820` verified this run: `ci` job success (run 51696130263, completed 00:49:48Z).

Status: fixed in 1.74.0 (0026f45b). The four native contracts were regenerated from the new props and split notes; the systemic native-role note stays open below.
