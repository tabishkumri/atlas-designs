# Atlas Design: component review notes (15)

Entry for copy-button (15 of 116), reviewed 24 Dec 2026 at Atlas 1.66.0, main `f1b111e`. Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md`, `_core/docs/component-review-11.md`, `_core/docs/component-review-12.md`, `_core/docs/component-review-13.md` and `_core/docs/component-review-14.md`, before its `## Reviewed` list, and set the cursor to 15 of 116, next: copy-value (16 of 116). That file's cursor still reads 8 of 116, next button; the 09-10 through 15 entries wait to be merged when a full-file write or the Mac is available.

## 15. copy-button (reviewed 24 Dec 2026)

Source read at main `f1b111e` (Atlas 1.66.0): contract `_core/contracts/copy-button.json`, CSS section 99 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/074-copy-button.js` on the shared helpers `_core/src/002-helper-events.js`, `_core/src/004-helper-live-region.js` and `_core/src/007-shared-helpers-for-forms.js`, namespace `_core/src/082-namespace-extended.js`, entry `_core/src/086-entry.js`, compiled `_core/atlas.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, the examples rendered in `index.html`, the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/copy-button.json`), and its two nearest consumers: copy-value (section 122) and code-block (`_core/src/047-code-block.js`).

Status: all findings open; fixes recorded below, not applied. The Mac is unreachable, and every fix touches `_core/atlas.css`, `_core/atlas.data.js` or `_core/src/074-copy-button.js` and needs `node _core/build.mjs` to regenerate `atlas.js`, contracts, docs, index/llms and the kit (CI only runs `--check` and cannot regenerate them).

Present and correct: a real progressive enhancer on a native `<button>` that also carries `.atlas-button` or `.atlas-icon-button`; server markup is an inert labelled button and the script rebuilds its content as an icon plus a two-cell label grid so the idle and confirmation strings share one width; the fallback copies through a token-only off-screen `.atlas-copy-buffer` textarea placed in the top layer when the button is in an open dialog or popover, restores the previous selection and returns focus, and the 1.66.0 fix removed its raw inline styles; the confirmation is never colour alone (copy, check and error icons swap by shape, the visible label swaps, the shared polite live region announces "Copied to clipboard" and an assertive region announces the failure, and the copied text itself is never announced); success and danger text sit on their checked status pairs (`color.status.success.text` on `success.bg`, `color.status.danger.text` on `danger.bg`) in light, dark and high contrast; the state paints from `data-state="idle|copied|error"` with a 2000 ms default reset; the paired button supplies the 24px floor and the 44px coarse-pointer target, the focus-visible ring and the disabled look; the icon swap transition lives inside `prefers-reduced-motion: no-preference` and nothing animates under reduce; the enhancer honours `:disabled` and `aria-disabled="true"`, is idempotent through the shared registry, and its teardown restores the original markup, clears the timer and removes `data-state`; the three component tokens (`copy-button.root.bg`, `.bg-error`, `.text`) alias semantic roles and are all used; no raw colours, space, radius, type or motion values appear in section 99; `.atlas-copy-buffer` is in the class index; the contract, spec, docs and all four native contracts exist and the examples validate.

### F1 (medium, behaviour/error handling): an invalid `data-atlas-copy-target` selector throws and the click goes silent

`source()` runs `document.querySelector(a('copy-target'))` with no guard. A typo such as `data-atlas-copy-target="#cb key"` or any selector the browser rejects raises a `SyntaxError` DOMException inside the async `copy()`, so nothing is copied, `data-state` never changes, no `atlas:copyerror` fires, nothing is announced and the reset timer is never set. The button looks dead instead of showing the documented failure state, for the most author-error-prone hook in the component. Fix in `074-copy-button.js`:

```js
const source = () => {
  if (a('copy-text') !== null) return a('copy-text');
  let t = null;
  try { t = a('copy-target') && document.querySelector(a('copy-target')); } catch (_) { t = null; }
  if (!t) return '';
  return 'value' in t && typeof t.value === 'string' ? t.value : t.textContent.trim();
};
```

Re-test: `data-atlas-copy-target="#cb key"` and a selector matching nothing both land in `data-state="error"`, announce the failure and emit `atlas:copyerror` with `reason: "empty"`; a valid target still copies.

### F2 (medium, docs/API/contract): the localisation keys and the reset hook are recorded four different ways

The enhancer reads eight `data-atlas-*` hooks: `copy-button`, `copy-text`, `copy-target`, `reset`, and four labels — `label-copied` ("Copied"), `label-copy-failed` ("Copy failed"), `label-announce-copied` ("Copied to clipboard"), `label-announce-failed` ("Copy failed. Select the text and copy it manually."). The four records disagree:

- Spec `api.attributes` (and the docs API line): `data-atlas-copy-button`, `-copy-text`, `-copy-target`, `-reset`, `-label-copied`, `-label-copy-failed`. Missing both announcement keys.
- Contract `props` (and all four native contracts): carries the variants, `aria-label`, `-copy-button`, `-copy-target`, `-copy-text`, `-label-announce-copied`, `-label-copied`. Missing `-reset`, `-label-copy-failed`, `-label-announce-failed`. `-label-announce-copied` is there only because the translated example happens to use it.
- The enhancer's own header comment lists "Labels: data-atlas-label-copied, -copy-failed, -announce-copied" and omits `-announce-failed`.
- The docs Do says "Translate the confirmation with data-atlas-label-copied", while the translated example sets `data-atlas-label-announce-copied` (undocumented) and leaves the failure strings in English.

Fix: add all four label keys with their English defaults and no placeholders to `api.attributes` and the notes, keep `data-atlas-reset` ("milliseconds, default 2000"); fix the header comment; regenerate the contract and native contracts from `api.attributes` as well as from examples (the same contract-builder gap recorded for combobox F8 and calendar F5), so every hook reaches `props`. Re-test: setting each of the four `data-atlas-label-*` keys on the button or an ancestor changes both the visible confirmation and the announced message, and the regenerated contract lists all eight hooks.

### F3 (medium, accessibility/contract metadata): name metadata ignores the icon-only usage, and the `idle` and `aria-disabled` states are missing

The contract has `a11y.name.from: ["text"]` and `requiredAttrs: []`. One of the two canonical examples is the icon-only button (`<button class="atlas-icon-button atlas-copy-button" … aria-label="Copy API key"></button>`): its accessible name comes from `aria-label`, never from text content, and the docs themselves say icon-only buttons need an `aria-label`. A contract consumer that derives the name from text would build an unnamed icon button. Relatedly, the contract and spec `states` list only `copied`, `copy failed` and `:disabled`; they omit `idle`, which the CSS requires (`[data-state="idle"] svg[data-icon="copy"]` is the only rule that shows the copy icon, and the enhancer sets `data-state="idle"` from the start), and `aria-disabled="true"`, which the enhancer guards on (`el.getAttribute('aria-disabled') === 'true'`) and the paired `.atlas-button` / `.atlas-icon-button` style. This is the same contract-builder gap recorded for combobox F9 and color-picker F8. Fix in the generator: carry `aria-label` and `aria-labelledby` as name sources and state the icon-only requirement (`requiredAttrs` naming `aria-label` for the empty-button usage); add `idle` ("default state set by the enhancer; shows the copy icon") and `aria-disabled="true"` to both spec and contract. Re-test: the regenerated contract names the label sources, lists the two states, and still validates every example.

### F4 (medium, docs/variants accuracy): the variant list does not match the controls it is paired with

`variants.data-variant` is presented as the copy-button's own list — `primary`, `secondary`, `ghost`, `link` — but the component renders none of them itself; they belong to the paired `.atlas-button` or `.atlas-icon-button` ("Variant and size go on the button as data-variant and data-size"). Neither base has that set: `.atlas-button` defines `secondary`, `ghost`, `inverse`, `ghost-inverse`, `danger`, `link` (primary is the default), and `.atlas-icon-button` defines only `primary`, `secondary`, `danger` (plus the `data-appearance` / `data-tone` looks). So an icon-button copy button with `data-variant="ghost"` — a listed value — matches no ghost rules and falls back to the icon-button default look, and `link` means nothing on an icon-only button; `danger` works on both bases but is not listed. Fix: say where the variant and size really come from and list what each base offers, or change the spec to a note ("variant and size are inherited from the paired button component; see button / icon-button") and stop emitting a copy-button variant list the component does not own. Re-test: docs and contract agree with the two base components' CSS.

### F5 (medium, docs and Do/Don't): the guidance misses the author's real footguns and repeats a stale instruction

- No "set `type="button"`": all examples carry it, but no note or Do says it; a copy button inside a `<form>` without it submits the form on click and loses the confirmation.
- "Needs the extended group initialised" is stale: `_core/src/086-entry.js` auto-calls `init()` on load, which includes `init$1(root)` for the extended group (same stale note as combobox F18). Say it initialises itself, and name `Atlas.extended.init(root)` only for markup added later.
- "Confirmation is not colour alone: the icon changes to a check and a visible label says Copied" — icon-only buttons have no visible label; say "the icon changes to a check (and the visible label says Copied on text buttons)".
- The notes never say the enhancer rebuilds the button's content from its trimmed plain text (`el.textContent = ''`, then icon and label spans), so any nested markup inside the button (an icon, a `<kbd>`) is discarded; nor that icon-only mode is decided by empty text, so a `.atlas-sr-only` span inside the button is not hidden — it becomes the visible label and turns the button into a text button. Icon-only must use `aria-label`.
- Do mentions only `data-atlas-label-copied` for translation; the live-region and failure strings also have keys (F2).
- Don't "Rely on the colour change alone" is the component's own guarantee rather than an author action, and Don't "Use it for downloads or sharing (use a button or share action)" names the component itself as the alternative; name a non-copy pattern (a download link, the native share sheet).
- The notes don't say `data-atlas-copy-target` is any CSS selector resolved against `document` (first match), reads a field's `value` or an element's trimmed `textContent`, and cannot reach into shadow roots.

Rewrite the Do/Don't around author actions (always `type="button"`; pair with `.atlas-button` or `.atlas-icon-button`; name icon-only buttons with `aria-label`; translate all four label keys; place it next to what it copies) and update the notes. Re-test: docs render the new lines and the three examples still validate.

### F6 (medium-low, native contracts): the four native contracts carry web-only notes and never say what the control does on the platform

The Flutter, Kotlin, React Native and Swift contracts for copy-button are the button mapping plus the web notes verbatim: "Uses navigator.clipboard in secure contexts, otherwise a hidden textarea selection and execCommand", "The label swap keeps the button width fixed so nothing around it shifts" — DOM and `execCommand` details that cannot apply on those platforms. None says what the control is for or which platform clipboard API to call (Flutter `Clipboard.setData(ClipboardData(text: …))`, Swift `UIPasteboard.general.string`, Compose `LocalClipboardManager.setText` / `ClipboardManager`, React Native `Clipboard.setString` or the community clipboard package), nor the 2000 ms confirmation or the announcement. Fix in `platforms-native.mjs`: give native contracts a behaviour block per platform (copy the value to the system clipboard, show the confirmation for 2000 ms, announce through the platform's live region, keep the button's label stable on icon-only controls) and drop the DOM/execCommand and width notes from native output. Re-test: regenerated native contracts describe the clipboard behaviour and contain no `navigator` or `execCommand` text.

### F7 (low-medium, CSS state): the confirmation repaints ghost and link variants, and beats the disabled look

- `.atlas-copy-button[data-state="copied"]` (and `error`) sets `--_bg`, `--_bd` and `--_fg` on any `.atlas-button` or `.atlas-icon-button`. `ghost` and `link` are defined as transparent with `--_bd: transparent`; during the confirmation they become a filled success box with a success border for two seconds, so the button stops looking like the variant the author chose. Scope the fill to variants that own one (`primary`, `secondary`, `danger`, `inverse`) and let `ghost` / `link` take the state colour on `--_fg` only, or add explicit per-variant state tokens.
- The state rule's specificity is (0,3,0) (`:is(.atlas-button, .atlas-icon-button)` + `.atlas-copy-button` + `[data-state]`), higher than `.atlas-button:disabled` and `.atlas-icon-button[aria-disabled="true"]` (0,2,0), and it sits later in the stylesheet than `.atlas-button[data-appearance]:disabled` (0,3,0). A button disabled while the confirmation is showing keeps the success/danger paint instead of the disabled paint. Add `:not(:disabled):not([aria-disabled="true"])` to both state rules.

Re-test: ghost and link confirmations keep their variant look with only the icon/ink change; disabling mid-confirmation shows the disabled look.

### F8 (low, behaviour/label width): the fixed-width claim breaks on the error swap

`done` is filled with "Copied" at init and the idle string is the other grid child, so the reserved width is max(idle, "Copied"). On failure `setState('error')` writes "Copy failed" (or the translated `copy-failed` string) into the same span; "Copy failed" is wider than both "Copy" and "Copied" in the default case, so the button widens at the moment of failure and shifts its neighbours, contradicting the note "The label swap keeps the button width fixed so nothing around it shifts". Fix: build both state strings into separate spans at init (`done-copied`, `done-failed`) stacked in the same grid cell and toggle `[data-hidden]` / `aria-hidden`, so the cell reserves the widest string from the start. Re-test with a short label ("Copy") and an empty target: measure the button width through idle → error → idle; it stays constant.

### F9 (low, behaviour/reset parsing): an empty `data-atlas-reset` resets the confirmation instantly

`Number(a('reset'))` is `0` for an empty attribute, and `Number.isFinite(0) && a('reset') !== null` is true, so `data-atlas-reset=""` (an attribute added without a value, or a template rendering it empty) sets `setTimeout(…, 0)` and the confirmation flashes for no time. Negative values are accepted too. Fix:

```js
const raw = a('reset');
const ms = raw !== null && raw.trim() !== '' ? Number(raw) : NaN;
timer = setTimeout(() => setState('idle'), Number.isFinite(ms) && ms > 0 ? ms : 2000);
```

Document that the value is milliseconds. Re-test: empty, `0`, `-5` and `500` give 2000, 2000, 2000 and 500 ms.

### F10 (low, accessibility/name stability): a text button's accessible name changes with the state

The idle and done spans toggle `aria-hidden`, so while the button is focused its accessible name goes "Copy Account" → "Copied" → "Copy Account" while the live region simultaneously says "Copied to clipboard". Screen readers that announce a focused control's name change read the result twice, and "Copied" no longer says what was copied; the docs advise a stable name only for icon-only buttons. Fix: keep the name stable for text buttons too — set `aria-hidden="true"` on the visible label wrapper and give the button a stable accessible name (a visually hidden `.atlas-sr-only` span built from the original text, or `aria-label` when the author did not set one), letting the visible swap paint only and the live region carry the result. Re-test with VoiceOver or NVDA: one announcement per copy, name stays "Copy Account".

### F11 (low, docs/events): the event detail values and the `source` semantics are undocumented

The spec lists `{text, source}`, `{text, method, source}` and `{reason, source}` without the value sets: `source` is `pointer | keyboard | api`, and `keyboard` is also what a programmatic `el.click()` or an assistive-technology activation reports (the click event's `detail` is 0), `method` is `clipboard | fallback`, and `reason` is `empty | blocked`. Cancelling `atlas:beforecopy` leaves the state untouched and fires nothing afterwards, which is worth stating. Fix: document the values in the notes and the events block. Re-test: copy with pointer, keyboard and `atlasCopyButton.copy()`, and cancel `atlas:beforecopy`, logging each event's detail.

### F12 (low-medium, architecture/duplication): code-block re-implements the copy and has already drifted

`_core/src/047-code-block.js` writes its own copy handler rather than using copy-button: its own fallback buffer (`.atlas-sr-only` textarea appended to `document.body`, not `.atlas-copy-buffer`, and not placed inside an open dialog or popover), its own two labels (`copied`, `copy-failed` only), its own `atlas:copy` detail `{length, source: "code-block"}` instead of `{text, method, source}`, and no `beforecopy` / `copyerror`, no `data-state`, no 2000 ms in the announcement path. The code-block copy button is the most-used copy control on the site, and none of the fixes above (F1, F8, F9, F14) would reach it. Fix: route the block's copy button through the same enhancer or share the helper — e.g. extract `legacyCopy` into the shared forms helpers so both use the top-layer buffer, and have copy-button drive `.atlas-code-block__copy` with a `data-atlas-copy-target`, keeping the block's status slot; align the event detail. Re-test: code-block copy in an insecure context and inside an open dialog, plus the two events.

### F13 (low, related): related lists kbd and omits copy-value

`related: ["button", "icon-button", "kbd"]`. `copy-value` (CSS section 122) is built directly on this component (`.atlas-copy-value > .atlas-copy-button` and the copy-button enhancer), while `kbd` shares no slot, class or interaction with it. Replace `kbd` with `copy-value`. Re-test: the docs' related links resolve and show the component that actually composes it.

### F14 (low, behaviour/fallback timing): the fallback runs after an await on the rejection path

`copy()` awaits `navigator.clipboard.writeText(value)` and only when that rejects calls `legacyCopy()`, in a later microtask. `document.execCommand('copy')` needs a live user gesture in Safari and some embedded WebViews; a rejected `writeText` in Safari is often exactly when the transient gesture does not survive the await, so the documented fallback may return false and the button show the error state on a current browser. The synchronous path (no Clipboard API or an insecure context) is fine. Test in Safari with `writeText` forced to reject; if confirmed, either attempt the fallback before the async call only when clipboard-write permission is reported as denied, or document that a blocked clipboard shows the failure state on Safari. Keep the error state honest rather than reporting a copy that did not happen.
