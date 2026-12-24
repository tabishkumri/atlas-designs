# Atlas Design: component review notes (12)

Entry for checkbox (12 of 116), reviewed 24 Dec 2026 at Atlas 1.66.0, main `7d89744`. Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md` and `_core/docs/component-review-11.md`, before its `## Reviewed` list, and set the cursor to 12 of 116, next: color-picker (13 of 116). That file's cursor still reads 8 of 116, next button; the 09-10, 11 and 12 entries wait to be merged when a full-file write or the Mac is available.

## 12. checkbox (reviewed 24 Dec 2026)

Source read at main `7d89744` (Atlas 1.66.0): contract `_core/contracts/checkbox.json`, CSS section 21 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/014-checkbox.js` on the shared forms helpers `_core/src/007-shared-helpers-for-forms.js` and `_core/src/002-helper-events.js`, compiled `_core/atlas.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/checkbox.json`).

Status: F9 fixed in 1.67.0 (commit 910b907); the other findings are open and recorded below. The Mac is reachable again (24 Dec 2026), so the remaining fixes go through the build, proof, commit, push, tag and release loop.

Present and correct: seven HTML examples (canonical, states, select all, invalid with a message, hover/focus, consent statement with a two-line description, sizes), CSS section 21, JS enhancer `014-checkbox.js` (Atlas.forms `checkbox`), contract, docs, class registry, and a token list matching section 21 exactly (31 names each way). The five component tokens (`checkbox.control.bg`, `.border`, `.invalid`, `.checked-bg`, `.check`) point at semantic roles and their descriptions are accurate. Contrast passes in both themes: check glyph 7.55:1 light (white on brand.700) and 10.88:1 dark (neutral.950 on brand.300); unchecked border 4.65:1 light (neutral.500 on white) and 9.67:1 dark (neutral.300 on neutral.900); invalid border 4.85:1 light (danger.500 on white) and 7.05:1 dark (danger.300 on neutral.900); focus ring 7.55:1 light and 9.35:1 dark; label 16.93:1 both; hint/description 13.11:1 light and 14.42:1 dark. Native input keeps the checkbox role and takes its name from the wrapping label, Space toggles, focus-visible draws the ring from the global rule, and the target floor is met (24px row at fine pointers, 44px on coarse pointers through `--atlas-size-tap-target`). Forced-colors overrides paint checked and indeterminate with Highlight/HighlightText. No raw colours or lengths outside the clip-path geometry.

### F1 (high, behaviour/JS): select-all checks only the first unchecked box

`onParent` in `_core/src/014-checkbox.js` compares each child against the live `box.checked` while each dispatched child `change` bubbles to the scope's `onKid` listener, which calls `sync()`. `sync()` recomputes the parent from the children — still incomplete — and sets `box.checked` back to false (and `indeterminate` true) mid-loop, so the loop's `k.checked !== box.checked` test then matches nothing and every remaining unchecked child is skipped. Reproduce in the docs' own "Select all" example: uncheck News so both children are empty, then click "Select all"; only News gets checked, the parent stays mixed, and a second click is needed for Offers. Any time two or more children are unchecked, one click fails to check them all. Fix in `onParent`, capturing the target first:

```js
const onParent = () => {
  const next = box.checked;
  for (const k of kids()) if (!k.disabled && k.checked !== next) { k.checked = next; k.dispatchEvent(new Event('change', { bubbles: true })); }
  box.checked = next;
  box.indeterminate = false;
  emit(box, 'change', { value: next, source: 'select-all' });
};
```

(Or set a `syncing` flag that `onKid` ignores while the loop runs.) Re-test: clicking the mixed or empty parent checks or clears every enabled child in one click; the parent never ends mixed after a click; disabled children stay untouched.

### F2 (medium, JS and API accuracy): the deprecated `data-all` is documented but never read

`api.attributes` lists `data-all (deprecated, use data-atlas-all)`, but `init$12` reads only `box.getAttribute('data-atlas-all')` and `clear()` tests `box.hasAttribute('data-atlas-all')`; unlike `data-atlas-indeterminate`, the `hook$1` / `hasHook$1` helpers are not used, so `data-all=".kid"` makes no select-all parent at all. Fix in `014-checkbox.js`:

```js
const clear = () => { if (box.indeterminate && !hasHook$1(box, 'all')) { box.indeterminate = false; box.removeAttribute('data-indeterminate'); box.removeAttribute('data-atlas-indeterminate'); } };
const sel = hook$1(box, 'all');
```

and update the file's header comment to name both spellings.

### F3 (medium, CSS and docs accuracy): the hover rule overwrites invalid and checked states, and its own example promises states that do not exist

`.atlas-checkbox:hover .atlas-checkbox__input:not(:disabled)` has specificity (0,4,0), above the invalid rule (0,3,0) and the checked rule (0,2,0), so:

- hovering an invalid unchecked box replaces its 3px danger border with neutral, erasing the invalid cue while hovered;
- hovering a checked or indeterminate box puts a neutral border around the brand fill (`border-strong` against brand.700 is 1.63:1 light, and against brand.300 1.33:1 dark).

Separately, `border-strong` equals `border-input` in both themes (neutral.500 light, neutral.300 dark), so the hover border change does nothing on an unchecked box — yet the example "Hover, active and focus" says "Hovering the label darkens the box border", and no `:active` rule exists for checkbox at all. Fix in section 21, mirroring switch's guard:

```css
.atlas-checkbox:hover .atlas-checkbox__input:not(:checked, :indeterminate, :disabled, [aria-invalid="true"], :user-invalid) { border-color: var(--atlas-color-border-strong); }
```

Then correct the example: rename it "Hover and focus" and drop the darkening sentence until `color.border.strong` differs from `color.border.input`. That token equality is systemic (text-field, select, textarea and the rest have the same no-op hover); record it once for the forms pass rather than per component.

### F4 (low-medium, accessibility): invalid treatment is incomplete for checked, indeterminate and disabled boxes

`is([aria-invalid="true"], :user-invalid):not(:checked, :indeterminate)` styles the border only when unchecked, and `:checked` gets a `box-shadow` ring of `--atlas-border-default` (1px) — thinner than the 3px border on an unchecked invalid box and than text-field's 2px invalid cue. `:indeterminate` with invalid matches neither rule, so a mixed box shows no invalid cue at all. Also the invalid rule's (0,3,0) outranks `:disabled` (0,2,0), so a disabled invalid box keeps its danger border. Fix in section 21:

```css
.atlas-checkbox__input:is([aria-invalid="true"], :user-invalid):not(:disabled, :checked, :indeterminate) { border-color: var(--atlas-component-checkbox-control-invalid); }
.atlas-checkbox__input:is([aria-invalid="true"], :user-invalid):not(:disabled):is(:checked, :indeterminate) { box-shadow: 0 0 0 var(--atlas-border-emphasis) var(--atlas-component-checkbox-control-invalid); }
```

`--atlas-border-emphasis` is already in the spec's token list.

### F5 (low, semantic token roles): body label text and box centring use heading and quote roles, and the 24px floor uses an icon role

- `.atlas-checkbox` sets `font-size: var(--atlas-typography-heading-h6-size)` and `line-height: var(--atlas-typography-heading-h6-leading)` (14/22) for unstyled body-weight text; heading-h6 also carries weight 600 and 0.02em tracking that this rule never sets. `body-base` is the same 14/22: switch both to `--atlas-typography-body-base-size` and `-leading` (no visual change).
- `margin: calc((var(--atlas-typography-quote-leading) - var(--_box)) / 2) 0 0` centres the box against the quote role's 24px leading, not the label's 22px line, so the box sits 1px below the line's centre. Use `var(--atlas-typography-body-base-leading)` (after the swap above); the 16px box then gets a 3px top margin.
- `.atlas-checkbox { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px pointer floor with an icon role. `--atlas-size-target-min` is the same 1.5rem (the fix recorded for show-more F2, footer F2 and calendar F11); use it.
- Update the spec's `tokens` list: drop `--atlas-typography-heading-h6-size`, `--atlas-typography-heading-h6-leading` and `--atlas-typography-quote-leading`; add `--atlas-typography-body-base-size`, `--atlas-typography-body-base-leading` and `--atlas-size-target-min`. The same heading-h6 / quote-leading pattern sits in radio-group and switch (sections 22-23); fix them in the same pass.

### F6 (medium, docs accuracy): `atlas:change` only fires for a select-all parent, and select-all scope is undocumented

`emit(box, 'change', …)` runs only inside `if (sel)`; a plain checkbox fires only the native `change`. The docs print "Events: `atlas:change`" and drop the detail column, so a consumer listening for `atlas:change` hears nothing from ordinary boxes. Also `data-atlas-all` matches inside `box.closest('form, fieldset, [data-atlas-scope]') || document`, disabled children are skipped, and `data-atlas-scope` appears in the example but in no note or API line. Fix in the spec: add to `ai.usageHints`:

- "A plain checkbox fires the native change event; atlas:change fires on the select-all parent with {value, source: \"select-all\"}."
- "data-atlas-all matches its selector inside the closest form, fieldset or [data-atlas-scope] element (else the whole document); disabled boxes are skipped and the parent mirrors all, some or none."
- "data-atlas-indeterminate and data-atlas-all need the script; without JavaScript the checkbox is a plain native checkbox."

(Alternatively emit `atlas:change` for every change; that changes runtime behaviour and is not needed for the docs to be true.)

### F7 (low, accessibility docs): hint text inside the label joins the accessible name

The "With hint" example nests `.atlas-checkbox__hint` inside `.atlas-checkbox__label` inside the `<label>`, so a screen reader names the control "With hint Shown under the label." The a11y note explains this deliberately for `__description` only. Fix: add to `a11y.notes`: "Text inside the label, including __hint and __description, is read as part of the control's name; keep hints short or point aria-describedby at longer text outside the label."

### F8 (low, docs and Do/Don't): default size and Do/Don't are thin

Nothing says what no `data-size` gives: the base rule sets `--_box: var(--atlas-size-icon-sm)`, so the default is sm, 16px. `doDont` is two fragments ("Wrap in label" / "Use for instant settings (switch)"). Fix in the spec then rebuild:

- add to `ai.usageHints`: "Without data-size the box is sm (16px)."
- `doDont.do`: "Wrap the box and its label text in one <label> so the text names the control and the whole row is clickable"; "Group related boxes in a fieldset with a legend"
- `doDont.dont`: "Use for an instant setting that saves on change (switch)"
- the "Choosing" line's snippet has no label text, so the copied control has no accessible name: end it with `<span class=\"atlas-checkbox__label\">…</span></label>`.

### F9 (low, contract): props omit the two behaviour attributes (same builder gap as calendar F3)

Status: fixed in 1.67.0 (commit 910b907, release v1.67.0). checkbox's core and four native contracts now carry `data-atlas-indeterminate` and `data-atlas-all` (boolean) and the deprecated `data-indeterminate` / `data-all` as string props marked `deprecated: true`.

`checkbox.json` `props` holds only `data-size`, though both `data-atlas-indeterminate` and `data-atlas-all` appear in the examples and in `api.attributes`, and the docs list the deprecated `data-indeterminate` / `data-all`. This is the contract-builder defect already recorded for calendar F3: when it seeds props from every `spec.api.attributes` entry, checkbox gets `data-atlas-indeterminate`, `data-atlas-all`, and the two deprecated names (as strings, noted deprecated) in the core and four native contracts with no further checkbox change.

### F10 (low, cleanup): a redundant disabled rule

`.atlas-checkbox__input:disabled:is(:checked, :indeterminate) { background: var(--atlas-color-bg-disabled); }` repeats the background already set by `.atlas-checkbox__input:disabled` two lines above and declares nothing else, so disabled checked and unchecked already match. Remove the rule (or, if disabled-checked was meant to look different, give it a distinct declaration).
