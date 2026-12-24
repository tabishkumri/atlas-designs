# Atlas Design: component review notes (15)

Entry for copy-button (15 of 116), reviewed 24 Dec 2026 at Atlas 1.66.0, main `f1b111e`. Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md`, `_core/docs/component-review-11.md`, `_core/docs/component-review-12.md`, `_core/docs/component-review-13.md` and `_core/docs/component-review-14.md`, before its `## Reviewed` list, and set the cursor to 15 of 116, next: date-picker (16 of 116). That file's cursor still reads 8 of 116, next button; the 09-10 through 15 entries wait to be merged when a full-file write or the Mac is available.

## 15. copy-button (reviewed 24 Dec 2026)

Source read at main `f1b111e` (Atlas 1.66.0): contract `_core/contracts/copy-button.json`, CSS section 99 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/074-copy-button.js` on the shared helpers `_core/src/002-helper-events.js`, `_core/src/004-helper-live-region.js` and `_core/src/007-shared-helpers-for-forms.js`, registration in `_core/src/082-namespace-extended.js`, compiled `_core/atlas.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/copy-button.json`). The blob SHAs of the enhancer (`baf8068`) and contract (`91c1e8f`) at main were checked against the copy read.

Status: all findings open; fixes recorded below, not applied. The Mac is unreachable, and every fix touches `_core/atlas.css`, `_core/atlas.data.js` or `_core/src/074-copy-button.js` (or `004-helper-live-region.js` and `build.mjs` for F1/F2/F4) and needs `node _core/build.mjs` to regenerate `atlas.js`, contracts, docs, index/llms and the kit (CI only runs `--check` and cannot regenerate them).

Present and correct: CSS section 99, enhancer registered in the extended group and initialised on load, contract, docs, class registry, and a spec token list matching section 99 exactly (13 names each way). The three component tokens (`copy-button.root.bg`, `.bg-error`, `.text`) resolve to semantic success/danger roles and are all used. The success text on success fill and danger text on danger fill pairs are in `guides.contrast` (4.5:1) and in the coverage matrix, so the confirmation tint is measured, not just claimed. The enhancer is a real progressive enhancement of a native `<button>`: Enter and Space work natively, focus stays on the button, the label fills one grid cell so the width never jumps, and the icon-only case keeps its `aria-label`. The live message never includes the copied text. The icon animation only runs under `prefers-reduced-motion: no-preference`; under reduce the icon swaps instantly. The legacy copy buffer already mounts inside an open dialog or popover (`074-copy-button.js` line 24). Teardown removes the click listener, clears the timer, restores `innerHTML` and removes `data-state`. No raw colours, type, radius or duration values; the only non-token arithmetic is the off-screen offset in F7. Nothing in the spec is dead weight beyond the missing state note (F10).

### F1 (medium, contract/a11y metadata): the contract says the name comes from text and requires nothing, yet the canonical icon-only button is named only by `aria-label`

`_core/contracts/copy-button.json` has `a11y.name.from: ["text"]` and `a11y.requiredAttrs: []`. The first example is `<button class="atlas-icon-button atlas-copy-button" … aria-label="Copy API key"></button>` — an empty button; the enhancer builds an `aria-hidden` icon and no text, so the accessible name comes only from `aria-label`. The spec's own note says "Icon-only buttons need an aria-label", and the button contract carries `name.from: ["text", "aria-label"]`, but `_core/build.mjs` line 1148 hardcodes the special cases (`button`, `text-field`, `dialog`) and leaves copy-button at `["text"]`. All four native contracts mirror the wrong value. Fix in `build.mjs`: add copy-button to the named cases, `['aria-label', 'text']`, and emit a `requiredAnyOf: [['aria-label']]` (or an equivalent note) so a contract-driven generator names an icon-only copy button; or add a `nameFrom` field on the spec's `a11y` and read it in the generator. Re-test: the regenerated contract and all four native contracts show `name.from` including `aria-label`, and the accessible-name rule in `validate.mjs` rejects an icon-only copy button with no name.

### F2 (medium, contract/API drift): attributes the enhancer reads are missing from the spec API and the contract, including one the spec's own example sets

The enhancer reads seven `data-atlas-*` attributes (`074-copy-button.js` lines 41-42, 63, 76, 90, 94, 103): `copy-text`, `copy-target`, `reset`, `label-copied`, `label-copy-failed`, `label-announce-copied`, `label-announce-failed`. The spec's `api.attributes` lists only `data-atlas-copy-button`, `data-atlas-copy-text`, `data-atlas-copy-target`, `data-atlas-reset`, `data-atlas-label-copied`, `data-atlas-label-copy-failed`: it omits `data-atlas-label-announce-copied`, although the third example ("Translated confirmation") sets it, and `data-atlas-label-announce-failed`. The contract's `props` has the opposite gap: it carries `data-atlas-label-announce-copied` but omits `data-atlas-reset`, `data-atlas-label-copy-failed` and `data-atlas-label-announce-failed`, and it also drops the paired-button props `data-appearance`, `data-tone`, `aria-disabled` and `type` that both the button and icon-button contracts carry. All four native contracts repeat it. Fix: in `build.mjs`'s contract builder, derive `props` from the spec's `api.attributes` (plus the generic paired props for components whose `ai.usageHints` names a paired class), and add the two missing attributes to the spec's `api.attributes` so they print in the docs API line and the native contracts. Re-test: regenerated contract props list all seven copy attributes plus `data-appearance`, `data-tone`, `aria-disabled`, `type`; a validator fixture using `data-atlas-label-announce-failed` passes.

### F3 (medium, variants metadata): the variant enum is a wrong subset of the paired button and icon-button looks, and the target claim is false for `link`

The spec and contract declare `data-variant` `["primary", "secondary", "ghost", "link"]` (inherited copy of the button's list from before 1.56), but CSS section 99 styles no `data-variant` at all; the look comes from the paired component. `.atlas-button` supports `primary`, `secondary`, `ghost`, `danger`, `link`, `inverse`, `ghost-inverse` and the 1.56 looks `data-appearance` (`solid`, `soft`, `outline`, `ghost`) × `data-tone` (`brand`, `neutral`, `info`, `success`, `warning`, `danger`); `.atlas-icon-button` supports `ghost` (the default), `primary`, `secondary`, `danger` and the same appearance/tone pairs. So the contract rejects valid looks (`data-variant="danger"` on a text copy button, a copy icon button with `data-appearance`) and accepts `ghost`/`link` on an icon-button where they do nothing. The `a11y.minTarget` text "24px (44px coarse pointer, from the paired button)" is also untrue for `data-variant="link"`, which keeps the button's 24px floor on coarse pointers (button F1 in `component-review-09-10.md`). Only two looks (`secondary`, `primary`) appear in examples. Fix: replace the duplicated `variants` block with a note that the look, size and appearance are the paired `.atlas-button` / `.atlas-icon-button` props (list the union on each paired class, or point at those components' specs), add a danger text example and a default-look icon-button example, and soften `minTarget` to stand until button F1 is fixed. Re-test: the regenerated contract enums include the paired looks or drop the block with the note, and the new examples pass the contract validator.

### F4 (medium, accessibility/live region): the shared announcement region sits in `document.body`, which is inert while a modal dialog is open, so a copy button inside a modal is silent

`_core/src/004-helper-live-region.js` creates the polite/assertive region once and appends it to `document.body` (line 15); `region()` then reuses it while it is `isConnected`. When a modal `<dialog>` is open — dialog, alert-dialog, drawer and bottom-sheet all call `showModal()` (`_core/src/024-dialog.js` line 43) — everything outside the dialog is inert and removed from the accessibility tree, including the live region. `announce()` in a copy button inside a modal (a common place for one: an API key or share dialog) therefore writes into an inert region and the result ("Copied to clipboard" or the failure) is not announced to screen reader users; the visible label still confirms, so sighted users are unaffected. The enhancer's own legacy buffer already looks for `host.closest('dialog[open], [popover]')` (`074-copy-button.js` line 24), so the live region is inconsistent with it. Fix in `004-helper-live-region.js`: place the region in the top-most open modal dialog when there is one, and move or recreate it when the container changes:

```js
function region(politeness) {
  const host = document.querySelector('dialog[open]:modal') || document.body;
  const cur = regions[politeness];
  if (cur && cur.isConnected && cur.parentNode === host) return cur;
  if (cur) cur.remove();
  const el = document.createElement('div');
  el.className = 'atlas-sr-only';
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  if (politeness === 'assertive') el.setAttribute('role', 'alert');
  else el.setAttribute('role', 'status');
  host.appendChild(el);
  return (regions[politeness] = el);
}
```

Re-test: open a modal dialog containing a copy button, copy — the status region is inside the dialog and gains the message; outside a modal nothing changes; a toast after closing the dialog still announces.

### F5 (low-medium, behaviour/robustness): a malformed `data-atlas-copy-target` throws and the button fails silently instead of showing the error state

`source()` does `document.querySelector(a('copy-target'))` unguarded (`074-copy-button.js` line 63) inside the `async copy()`. A typo such as `data-atlas-copy-target="#cb key"` throws a `SyntaxError`, rejects the returned promise with no catch on the click path, and leaves the button in `idle` with no `data-state="error"`, no `atlas:copyerror` and no announcement — although `ai.commonMistakes` says forgetting the source shows the failure state. Relatedly, when both `data-atlas-copy-text` and `data-atlas-copy-target` are set, `copy-text` silently wins; the precedence is documented nowhere. Fix: wrap the lookup in `try { … } catch (_) { return ''; }` so a bad selector lands in the existing empty-source path (`reason: 'empty'`, error state, announcement), and add a note on precedence (`copy-text` wins over `copy-target`). Re-test: the malformed selector shows "Copy failed", sets `data-state="error"` and emits `atlas:copyerror` with reason `empty`; a valid target still copies.

### F6 (low-medium, docs example accessibility): the API key example puts `aria-labelledby` on `<code>`, which ARIA prohibits

Example 1 has `<code id="cb-key" aria-labelledby="cb-key-label">ak_live_51Hx7Q2eZvKYlo2C</code>`. In ARIA 1.2 the `code` role is in "Roles which cannot be named" (Name From: prohibited; ARIA in HTML marks `<code>` naming prohibited), so the label association is invalid and ignored by assistive technology — the visible "API key" label is not tied to anything. Fix: name the group around the value and the copy button instead, and drop the attribute from `<code>`:

```html
<div class="atlas-cluster" data-gap="2" role="group" aria-labelledby="cb-key-label">
  <code id="cb-key">ak_live_51Hx7Q2eZvKYlo2C</code>
  <button type="button" class="atlas-icon-button atlas-copy-button" data-variant="secondary"
          data-atlas-copy-button data-atlas-copy-target="#cb-key" aria-label="Copy API key"></button>
</div>
```

The copy-value examples use the same `code` + `aria-labelledby` pattern; note it there too when 116 is reviewed. Re-test: axe stays clean and the label names the group; no naming-prohibited element carries `aria-label`/`aria-labelledby`.

### F7 (low-medium, token roles): the off-screen copy buffer borrows a page-container width token as an offset and a zero space step as a position

`.atlas-copy-buffer` (section 99, lines 11407-11413) positions the hidden textarea with `inset-block-start: var(--atlas-density-space-0)` and `inset-inline-start: calc(var(--atlas-container-2xl) * -4)`. `--atlas-container-2xl` is the 96rem widest page-container width role, not an offset; `--atlas-density-space-0` is the 0 spacing step. Because the spec's `tokens` list is taken from section 99, both are published as copy-button tokens in `_core/docs/tokens.md`, inviting authors to theme the component through unrelated roles. Fix: give the buffer the existing visually-hidden technique instead of an off-screen offset, which needs no token at all:

```css
.atlas-copy-buffer {
  position: fixed;
  inline-size: 1px;
  block-size: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  pointer-events: none;
}
```

Then remove `--atlas-container-2xl` and `--atlas-density-space-0` from the spec's token list. Re-test: in an insecure context (or with `navigator.clipboard` disabled) the fallback still selects the textarea and copies; the tokens list no longer carries container/space roles.

### F8 (low-medium, component tokens): only the fills and success text are component tokens; the rest of the confirmation state reads semantic status roles directly, so the state cannot be re-themed as a unit

`_core/component-tokens.json` gives copy-button three tokens: `root.bg` → `color.status.success.bg`, `root.bg-error` → `color.status.danger.bg`, `root.text` → `color.status.success.text`. In section 99 the copied state's `--_bg-hover`/`--_bg-active` read `--atlas-color-status-success-bg` and `--_bd` reads `--atlas-color-status-success-border`; the error state's `--_fg`, `--_bd`, `--_bg-hover`, `--_bg-active` read `--atlas-color-status-danger-text`, `-border` and `-bg` directly. Overriding `--atlas-component-copy-button-root-bg` in a brand layer therefore changes the fill while the border stays the old success border, and overriding `root-text` alone does not change the error text; the component tier covers only half of the two states (the semantic audit lists `color.status.danger.border` and `color.status.success.border` as used directly by copy-button). Fix: either add component tokens for the state text, border and hover/active (`root.border`, `root.text-error`, `root.border-error`, …) and consume them in section 99, or drop the component tier for the state and document that the tint is the semantic status pair; in both cases add the state pairs to `guides.contrast` so the custom override is checked. Re-test: build check, contrast matrix and the token docs agree.

### F9 (low-medium, i18n/strings): the failure announcement tells users to select text that may not exist, and the four localisable strings are only partly documented

On failure the enhancer announces the default "Copy failed. Select the text and copy it manually." (`074-copy-button.js` line 94). When the source is `data-atlas-copy-text` (the canonical `REF-2041-8842` example), there is no text on the page to select, so the instruction is impossible to follow; the assertive wording should fit both sources ("Copy failed." and, only for a `copy-target`, the select hint), or the default should branch on whether the source is an element. Separately, four label keys are read (`copied` "Copied", `copy-failed` "Copy failed", `announce-copied` "Copied to clipboard", `announce-failed` "Copy failed. Select the text and copy it manually."): the spec's `api.attributes` names only `data-atlas-label-copied` and `data-atlas-label-copy-failed`, the contract adds `data-atlas-label-announce-copied`, and `data-atlas-label-announce-failed` appears in no doc, contract or example; the spec's header comment (line 9) also lists only three. The Do says "Translate the confirmation with data-atlas-label-copied", and the "Translated confirmation" example translates two of the four strings, leaving the failure strings English. Fix: list all four attributes in `api.attributes` and contract props (see F2), update the Do to name all four, translate both failure strings in the example, and branch the default failure announcement by source. Re-test: setting `data-atlas-label-copy-failed` and `data-atlas-label-announce-failed` on the button changes both visible and announced text.

### F10 (low, states/API docs): the default `idle` state is missing from the spec and contract, no example shows the disabled or error state, and the `data-atlas-reset` value rules are undocumented

The enhancer sets `data-state="idle"` at init and CSS selects `.atlas-copy-button[data-state="idle"] svg[data-icon="copy"]`, but `states` in the spec and contract list only `copied`, `copy failed` and `disabled`; `idle` (the default) is not listed, and `data-state` appears only under `api.cssHooks`. No example renders the disabled state or the error state, and none sets `data-atlas-reset`, so the live page, axe gate and visual baselines never see them. The reset value is read as `Number(a('reset'))` with a 2000 ms fallback; the docs say "Confirmation resets after 2000 ms; change it with data-atlas-reset" without stating the unit, and an empty attribute (`data-atlas-reset=""`) parses to 0 and resets the confirmation at once rather than falling back. Fix: add the idle/default state to `states` (or a note that idle is the default), list `data-state` under `api.attributes`, treat an empty `reset` as unset in the enhancer, document the value as milliseconds with a sensible minimum, and add examples for Disabled and a `data-atlas-reset="4000"` confirmation. Re-test: the new examples pass the validator and axe; `data-atlas-reset=""` still holds 2000 ms.

### F11 (low, a11y notes accuracy): the confirmation note describes a visible label that icon-only buttons do not have, and the name swap on text buttons is unstated

The first note reads "Confirmation is not colour alone: the icon changes to a check and a visible label says Copied." That is true for text buttons only; the icon-only button has no visible label, and its icon is `aria-hidden`, so the confirmation for icon-only users is the live-region message alone. The third note ("Icon-only buttons need an aria-label and keep it unchanged") does not say that for text buttons the accessible name does swap from "Copy Account" to "Copied" (the idle span becomes `aria-hidden`) and back after the reset, which is intended and should be stated so authors are not surprised. Fix: reword the two notes — "Text buttons swap the visible label to Copied / Copy failed and keep the width fixed; icon-only buttons swap the icon and rely on the live-region announcement. The button's accessible name is left unchanged on icon-only buttons; on text buttons it follows the swapped label." Re-test: docs render the corrected notes.

### F12 (low, docs and Do/Don't): the `type="button"` requirement is unstated, the Don't is circular, and `copy-value` is missing from related

Every example sets `type="button"` and the component is a form control, but the spec carries neither the button component's "Always set type." note nor a `type` prop in the contract. Inside a `<form>`, a button without `type` defaults to `submit`, so pressing Copy would submit the form; this is the one attribute whose omission breaks a real layout. The Don't "Use it for downloads or sharing (use a button or share action)" is circular because copy-button is a button — say "use a standard button or a share action". And `related` is `["button", "icon-button", "kbd"]`, while `copy-value` (the component built on copy-button, whose own related list names `copy-button`) is missing. Fix: add the type note and the contract `type` prop (see F2), reword the Don't, add `copy-value` to related. Re-test: docs render the new note and the related links resolve.

### F13 (low, events): the event detail values are undocumented, and a programmatic click is reported as keyboard

The three events list `atlas:beforecopy {text, source}` (cancelable), `atlas:copy {text, method, source}` and `atlas:copyerror {reason, source}` with no value sets. The enhancer sends `source` as `'pointer'` when `e.detail > 0` else `'keyboard'`, or `'api'` from `atlasCopyButton.copy()`; `method` as `'clipboard'` or `'fallback'`; `reason` as `'empty'` or `'blocked'`. A programmatic `el.click()` or an assistive-technology activation that carries `detail === 0` is reported as `'keyboard'`, which is not the real input source. Also unstated: cancelling `beforecopy` skips both the copy and the state change, and `atlasCopyButton.copy()` returns a `Promise<boolean>` on the click path too. Fix: document the enums, note that `source` is a best-effort hint (`detail > 0` means pointer), document the cancel behaviour and the promise result. Re-test: docs print the value sets; an author listening for `atlas:copy` sees `method: "clipboard"` in a secure context and `"fallback"` otherwise.

### F14 (low, native contracts): the four native contracts carry web-only mechanism notes with no platform clipboard or live-region mapping

The Flutter, Kotlin, React Native and Swift contracts copy the web `a11y.notes` verbatim — "Uses navigator.clipboard in secure contexts, otherwise a hidden textarea selection and execCommand", "the shared polite live region", "Icon-only buttons need an aria-label". None tells a native implementer what to use: Flutter `Clipboard.setData` + `Semantics(liveRegion: true)` or `SemanticsService.announce`, Swift `UIPasteboard.general.string` + `UIAccessibility.post(notification: .announcement, …)`, Compose `LocalClipboardManager` + `liveRegion = LiveRegionMode.Polite`, React Native `Clipboard.setString` + `AccessibilityInfo.announceForAccessibility`. They also inherit F1 (`name.from: ["text"]`) and F2 (missing props). Fix in `_core/platforms-native.mjs`: emit a platform note for clipboard and live-region per platform and regenerate from the corrected contract. Re-test: the regenerated native contracts name their platform clipboard and announcement APIs and carry `aria-label` in the name metadata.
