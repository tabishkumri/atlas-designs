# Atlas Design: component review notes (26)

Entry for masked-input (26 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `622306f`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. Append this entry to `_core/docs/component-review.md` and set its cursor to 26 of 116, next: number-field (27 of 116), when the build can run; the automation state already carries cursor 26, next number-field.

Resolution: applied in Atlas Design 1.70.0 (commit `b2a0f433`, tag `v1.70.0`, CI run 51894152429 success at 2026-12-26T04:08:35Z). Findings still open are marked open below; the native-contract finding (F11) stays open (systemic).

## 26. masked-input (reviewed 25 Dec 2026)

Source read at main `622306f` (Atlas 1.67.8): contract `_core/contracts/masked-input.json`, CSS section 103 in `_core/atlas.css`, the enhancer `_core/src/078-masked-input.js` (compiled into `_core/atlas.js`, registered as `init$4` in the extended group), spec in `_core/atlas.data.js`, `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the native contract `_external/platforms/swift/contracts/masked-input.json` (the four native contracts are generated from the core contract by the same build).

Present and correct: the CSS section 103 (input text through the component token `--atlas-component-masked-input-control-text`, `direction: ltr`, `text-align: start`, tabular figures, the `mono` variant's code font, no raw values); size, border, focus ring, invalid border, read-only fill, disabled state and the coarse-pointer 44px target all come from the paired `.atlas-text-field` rules (40px at md, `max(--_h, --atlas-size-tap-target)` under `pointer: coarse`, never below the 24px floor); text contrast 16.93:1 light and dark (`color.text.primary` on `color.bg.surface`), placeholder 6.85:1 light and 9.67:1 dark, error text 9.76:1 light and 10.01:1 dark. The enhancer is progressive, idempotent through `enhance`, registered in `Atlas.extended` inits and run from `init()`, and returns a teardown that removes every listener, restores the input's `name` from the raw hidden field, and removes the elements it inserted. Pattern compilation (`#` digit, `A` letter, `*` letter or digit, `\` escape, everything else a literal), lazy literals, `beforeinput` handling for insert/paste/drop/delete with caret re-flow, the `input` pass for autofill/undo/IME, the custom validity message on incomplete values, the raw submission hidden field, `atlas:change` and `atlas:complete` with the documented details, and the `atlasMaskedInput` raw/value/complete API all match the docs. Mobile: `inputmode="numeric"` is set for digit-only masks, spellcheck is off, value order stays left to right. Do's and Don'ts are accurate and lean except F6. The contract props, states and events mirror the CSS and enhancer, except F1 and F2.

### F1 (medium, accessibility and contract): the accessible name source is `["text"]`

The core contract and the four native contracts read `a11y.name.from: ["text"]`. A native `input` is named by its associated label, `aria-label` or `aria-labelledby`; its text content is not an accessible name. Cause: the builder's fallback gives `["text"]` unless the spec sets `a11y.nameFrom` or `a11y.aria` includes `aria-label`, and this spec does neither (its `a11y.aria` is only `["aria-describedby", "aria-invalid"]`, yet example 2 and the contract use `aria-label`). Fix in `_core/atlas.data.js`: under `a11y`, add `"nameFrom": ["label", "aria-label", "aria-labelledby"]` and add `"aria-label"` to `a11y.aria`. Rebuild: the core and native contracts then list the three name sources and gain an `aria-labelledby` prop (the builder adds it when `nameFrom` includes it). Also consider teaching the builder that any contract whose root element includes `input` takes `nameFrom: ["label", "aria-label", "aria-labelledby"]` and `labelRequired: true` (today both are hard-coded to `text-field`).

Status: fixed in 1.70.0 (b2a0f433). The accessible-name fallback returns label, aria-label and aria-labelledby for an input root and sets labelRequired; aria-label is in the aria list and the API.

### F2 (medium, docs and contract): the API list hides the attributes and strings the component uses

`api.attributes` lists only `data-atlas-mask`, `data-atlas-transform` and `data-atlas-submit`. Because the build seeds contract props from this list, the core and native contracts carry only seven props (`data-variant`, `data-atlas-transform`, `data-atlas-submit`, `data-size`, `data-atlas-mask`, `aria-describedby`, `aria-label`) and omit everything else the enhancer reads or relies on: native `name`, `value`, `placeholder`, `required`, `readonly`, `disabled`, `inputmode`, `autocomplete`, and `aria-invalid`; the generated hidden hint, error line and rejected-keystroke message, translatable through `data-atlas-label-hint`, `data-atlas-label-incomplete`, `data-atlas-label-rejected` and the kind names `data-atlas-label-kind-digits`, `data-atlas-label-kind-letters`, `data-atlas-label-kind-any` (none documented anywhere in the spec or docs); and the `mask` member of `atlasMaskedInput`. `data-atlas-mask-error` is also read (`field.querySelector('.atlas-field__error[data-atlas-mask-error]')`) and appears nowhere in the docs. Fix in `_core/atlas.data.js`: extend `api.attributes` with `name`, `value`, `placeholder`, `required`, `readonly`, `disabled`, `inputmode`, `autocomplete`, `aria-invalid`, `aria-describedby`, `aria-label` and the six `data-atlas-label-*` strings; add `atlasMaskedInput.mask` to `api.properties`; and add Notes/usage hints: the enhancer writes a placeholder from the mask (`(###) ###-####` becomes `(___) ___-____`) unless the author sets one, sets `inputmode="numeric"` for digit-only masks and `spellcheck="false"`, `autocapitalize="off"` and `autocomplete="off"` unless the author sets them; it generates a visually hidden hint ("Enter {count} {kinds}."), an error line ("Enter all {count} {kinds}.") and a polite rejection message ("Only {kinds} are accepted here."), all replaceable with the `data-atlas-label-*` strings on the input or an ancestor; `data-atlas-submit="raw"` moves `name` onto a hidden input that posts the raw characters; and `atlas:change`'s `source` is `keyboard`, `paste`, `input` or `api` (init and reset emit nothing).

Status: fixed in 1.70.0 (b2a0f433). `api.attributes` gains the native attributes and the six `data-atlas-label-*` strings, `api.properties` gains `atlasMaskedInput.mask`, and the contracts were rebuilt with them.

### F3 (medium, behaviour and accessibility): an authored error is duplicated or wiped

The enhancer looks for an error element only as `.atlas-field__error[data-atlas-mask-error]` (spec `_core/atlas.data.js` does not document that attribute). Any ordinary authored `.atlas-field__error` is ignored, so the enhancer appends a second error paragraph: two messages appear. When an element marked `data-atlas-mask-error` does exist (or after the enhancer owns it), `setError(false)` sets `err.textContent = ''` and `err.hidden = true` regardless of `ownErr`, so an authored server-rendered message is destroyed; worse, the silent init call runs `if (!err.hidden && (complete || !raw)) setError(false)`, which hides a server-rendered error and strips `aria-invalid` whenever the field is empty or complete on load. Teardown also leaves `aria-invalid` behind when an error is showing. Fix in `_core/src/078-masked-input.js`: look up the field's `.atlas-field__error` (no special attribute), and track whether the error element and `aria-invalid` were created by the enhancer; only hide, clear, remove and reset what the enhancer itself created (an authored error and its `aria-invalid` are the app's to clear), skip the clear on the silent init sync, and on teardown remove `aria-invalid` only when the enhancer set it. Drop `data-atlas-mask-error` from the markup contract (or document it if the hook is kept).

Status: open. The enhancer still finds its error element only as `.atlas-field__error[data-atlas-mask-error]`.

### F4 (medium, examples): an unlabelled example and four undocumented-by-example features

Example 2, "Upper case letters and digits", uses `aria-label="Account code"` and no visible label, against the system rule "a label on every field" and the canonical example's own pattern. `data-atlas-submit="raw"`, `data-size` sm/lg, and the three states (invalid, read only, disabled) have no example. Fix in `_core/atlas.data.js` examples: wrap example 2 in `.atlas-field` with a visible `<label for="code">Account code</label>` and a hint naming the format; add "Raw submit" (a field with `data-atlas-submit="raw"`, a hint "Submits the 10 digits without the punctuation", and `name="phone"`), "Sizes" (three labelled fields with `data-size="sm"`, default, `data-size="lg"`), and "States" (an invalid field with `aria-invalid="true"` and a `.atlas-field__error` line linked by `aria-describedby`, a `readonly` field with a value, and a `disabled` field with a value). The States example also exercises the F3 error handling once it is fixed.

Status: partially fixed in 1.70.0 (b2a0f433). Example 2 now has a visible label, hint and input attributes, and the canonical example sets `autocomplete="tel"`; the extra examples for raw submit, sizes and transforms remain open.

### F5 (low, docs wording): the RTL word is missing from the note

`a11y.notes[3]` reads "Value keeps left to right order on  pages." The word RTL is gone (the same loss in pin-input's "In  pages this falls back..." and date-picker's keyboard row "Day or week (flip in )"). Fix for this component: "Value keeps left to right order on RTL pages." Sweep the other two in the same pass.

Status: fixed in 1.70.0 (b2a0f433). The note reads "Value keeps left to right order on RTL pages"; the same loss in pin-input hint and date-picker keyboard row was restored in the same release.

### F6 (low, docs): autocomplete guidance is missing and one Do is imprecise

The enhancer sets `autocomplete="off"` unless the author sets one, while the paired text-field says "Always set autocomplete", and nothing tells a masked phone or card field to opt into `autocomplete="tel"` or `autocomplete="cc-number"`. The Do "Use data-atlas-submit=\"raw\" when the server wants digits only" is narrower than the feature: `raw` is every typed character, letters included for `A` and `*` slots. Fix in the spec: reword the Do to "Use data-atlas-submit=\"raw\" when the server wants only the typed characters, without punctuation", and add a Do (or a Notes line): "Set autocomplete where it fits (tel, cc-number, postal-code): the enhancer otherwise sets autocomplete=\"off\"", and add `autocomplete="tel"` to the canonical example.

Status: fixed in 1.70.0 (b2a0f433). The autocomplete Do and note were added.

### F7 (low, accessibility docs): the WCAG list is incomplete

`a11y.wcag` is `[1.3.1, 1.3.5, 3.3.1, 3.3.2, 4.1.2]`. The component has custom keyboard editing (2.1.1), an input border and invalid border whose contrast the build measures (1.4.11), the text-field's focus ring (2.4.7), and the 24px / 44px coarse target its own `minTarget` states (2.5.8). Fix: `["1.3.1", "1.3.5", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"]`.

Status: fixed in 1.70.0 (b2a0f433). `a11y.wcag` now lists 1.3.1, 1.3.5, 1.4.11, 2.1.1, 2.4.7, 2.5.8, 3.3.1, 3.3.2 and 4.1.2.

### F8 (low, CSS): a redundant rule and a comment that misstates the alignment

`.atlas-masked-input::placeholder { font-variant-numeric: tabular-nums; }` repeats what the input's own `font-variant-numeric` already gives the placeholder by inheritance; remove it. The section comment says the values "sit at the inline end", but `direction: ltr` with `text-align: start` aligns them to the physical left in an LTR page (the inline start) and only to the inline end in an RTL page; reword to "Formatted values stay left to right and align to the physical left (the inline end in RTL pages)."

Status: open. The `.atlas-masked-input::placeholder` rule and the section comment remain.

### F9 (low, component token docs): icon wording on a component with no icons

`_core/component-tokens.json` `masked-input.control.text.$description` reads "Masked input control text and icon ink."; the component has no icons. Fix: "Masked input control text." (the same boilerplate as datetime F6, count F8, footer F6 and coachmark F8).

Status: fixed in 1.70.0 (b2a0f433). The description reads "Masked input control text.".

### F10 (low, docs wording): state lines read like bare selectors

Spec `states` print in the docs and contract as `invalid ([aria-invalid="true"])`, `read only ([readonly])`, `disabled (:disabled)` (the pattern recorded in show-more F4 and count F6). Fix the three `how` values: invalid — `aria-invalid="true": the danger border and inset ring from text-field; pair it with an error message linked by aria-describedby`; read only — `readonly: the read-only fill from text-field; the value stays visible and focusable`; disabled — `:disabled: the disabled fill and text with a not-allowed cursor; the value cannot be edited or submitted`. The focus ring is inherited from text-field (`:focus-visible`) and can be named in the note.

Status: fixed in 1.70.0 (b2a0f433). The three `how` values are written in words.

### F11 (low, native contracts): web ARIA wording carried into the four native contracts — OPEN (systemic)

Same open item as fab F8, inline-edit F13 and listbox F14: the notes ("author a hint and reference it with aria-describedby", the keyboard rows) are copied into the swift, kotlin, flutter and react-native contracts, and the Swift contract also carries the broken "on  pages" note (F5) and the wrong `a11y.name.from` (F1). Status: open (systemic).

### Systemic notes from this pass

- The word RTL is missing from three strings in `_core/atlas.data.js` (masked-input note `on  pages`, pin-input hint `In  pages`, date-picker keyboard `flip in )`): sweep all three.
- Builder: only `text-field` gets `a11y.name.from: ["label", "aria-label", "aria-labelledby"]` and `labelRequired: true`; any input-rooted spec without `nameFrom` falls to `["text"]` (masked-input F1). Consider the fallback by root element.
- Text-only component tokens still say "... and icon ink." (datetime F6, count F8, footer F6, coachmark F8, masked-input F9).

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall from 02:11 (terminal access returns once the user logs in and sets it up, estimated later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs, which the GitHub API cannot do; main at 1.67.8 `622306f` had its CI (`ci` job) verified green (runs 51631031022 and 51631086516 completed success). This docs commit's CI is the only check run now; the fixes stay open until they are applied, built, proved and their CI is green.

Status: open (systemic). The four native contracts still copy the web a11y wording.
