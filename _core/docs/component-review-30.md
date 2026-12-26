# Atlas Design: component review notes (30)

Entry for passkey-button (30 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `3d1aa13`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 30; next: radio-group (31 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `3d1aa13` (review 29) has its `ci` job green (run 51684628529, job 159768074009, 23:20:46Z); its `visual` job (159768074510) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux).

Resolution: applied in Atlas Design 1.71.0 (commit `11861ddf`, tag `v1.71.0`, CI run 51895318706). Findings still open in part are marked below; the native-contract finding (F16) stays open (systemic).

## 30. passkey-button (reviewed 25 Dec 2026)

Source read at main `3d1aa13` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/passkey-button.json`, CSS section 29 in `_core/atlas.css`, enhancer `_core/src/085-passkey-button.js` (compiled into `_core/atlas.js` as `AtlasPasskeyButton`, `define$6`, under `Atlas.forms`), helpers `_core/src/007-shared-helpers-for-forms.js` (`emit`, `label$2`), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/passkey-button.json`.

Present and correct: three HTML examples (canonical passkey above the password line, unsupported fallback, pending and verified), CSS section 29 (column flex host, the glyph at `--atlas-size-icon-sm`, status line in the three status colours, `:empty` status hidden, fallback prose capped at `--atlas-container-prose`, `[hidden]` fallback), enhancer (Custom Element with light DOM; builds a missing button, icon, status and fallback; teardown removes every listener; `state` getter/setter validates against the six states; `supported` and `conditional` getters; `reset()`; `emit` on click and on detection; icon wrapper `aria-hidden`; status gets `role="status"`; pending sets `aria-busy` and `aria-disabled` on the button and the global button capture guard already blocks clicks on it), the spec's token list matches section 29 exactly (10 tokens, no raw values), status contrast passes for the states that use the right roles (text-secondary 12.22:1 light / 16.78:1 dark on canvas, 13.11:1 / 14.42:1 on surface; text-primary 15.78:1 / 19.70:1; status.success.text 8.03:1 light / 12.38:1 dark on canvas, 8.61:1 / 10.64:1 on surface), the 16px key glyph `SVG.key` is stroke-only so `fill: none; stroke: currentColor` draws it, the file's own teardown and `.atlas-button` focus ring and coarse-pointer 44px lift are inherited, the Do's and Don'ts are accurate and lean. The contract's props, slots, states and events mirror the spec except where noted below.

### F1 (high, behaviour and documentation): detection overwrites a server-set `data-atlas-state`, breaking the documented "skips the check" rule and two examples

The usage hint says "data-atlas-state in the markup skips the check: a server that already knows can render the answer", and example 2 (`data-atlas-state="unsupported"`) is titled "No WebAuthn: the fallback, as a server can render it", example 3 sets `pending` and `verified`. But `connectedCallback()` always calls `_build()`, `_bind()` and `_detect()`, and `_detect()` unconditionally runs `this.state = this._supported ? 'supported' : 'unsupported'` when the promise resolves. So in any modern browser the `unsupported` example flips to `supported` (button shown, fallback hidden), and the `pending` / `verified` examples lose their status text and become plain `supported` buttons. `_build()` only adds `checking` when the attribute is absent; it never guards `_detect()`. Fix in `_core/src/085-passkey-button.js`: remember in `_build()` whether the markup set the state (`this._authoredState = this.hasAttribute('data-atlas-state')`), and in `_detect()` still record `_supported` / `_conditional` and emit `atlas:support`, but only assign the detected state when no authored state was present (or when the authored one is `checking`). State the rule in the note: an authored state wins over detection; detection only fills in the default. Re-test examples 2 and 3 after the change.

Status: fixed in 1.71.0 (11861ddf). An authored `data-atlas-state` wins over detection, `reset()` returns to checking before detection resolves, and clicks are ignored while checking.

### F2 (high, semantic tokens and contrast): the failed status text uses the danger button's label colour and is invisible in both themes

Section 29 draws the failed status with `color: var(--atlas-color-action-danger-text)`. That is the label ink on a danger fill (`color.action.danger.text`): `--atlas-p-color-white` in light theme (line 796) and `--atlas-p-color-neutral-950` in dark theme (line 953). On the page background that is white on near-white in light and near-black on near-black in dark — roughly 1:1, so "That did not work. Try again, or use a one-time code." cannot be read in either theme. The build's contrast table never measures `action.danger.text` against canvas or surface, so the gate missed it. The role for error text is already in the system (`color.status.danger.text`, used by `field.error.text`; 9.10:1 light / 11.65:1 dark on canvas, 9.76:1 / 10.01:1 on surface). Fix:

- In `_core/component-tokens.json`, under `passkey-button.status`, add `text-failed` → `{color.status.danger.text}`, description "Passkey button status text in the failed state." (cssVar `--atlas-component-passkey-button-status-text-failed`).
- In `_core/atlas.css` section 29, change line 6045 to `color: var(--atlas-component-passkey-button-status-text-failed)`.
- In the spec's `tokens` list, replace `--atlas-color-action-danger-text` with `--atlas-component-passkey-button-status-text-failed`.
- Rebuild so the Tokens section emits the new variable and the core and native contracts carry it; the contrast check can add `status.danger.text` on canvas and surface (already in the documented pairs).

Status: fixed in 1.71.0 (11861ddf). The failed status uses the new component token on `color.status.danger.text`.

### F3 (medium, accessibility roles and native contracts): only `status` is listed as a role, so the root is mapped to a live region and the button role disappears

Spec `a11y.roles` is `["status"]` and the pattern line reads "Native button; the ceremony is the browser's, the states are the page's". The contract therefore carries `a11y.role: "status"`, and all four native contracts emit `role: [{ source: "status", native: liveRegion … }]` on the root (`atlas-passkey-button`), with no button mapping. The live region is the `.atlas-passkey-button__status` child, not the root: a Swift, Kotlin, Flutter or React Native build from the contract would announce the whole component (button and fallback included) as a live region and lose the button role that `copy-button` carries (`role: [{ source: "button", native: "Semantics(button: true, label: ...)" }]`). Fix in `_core/atlas.data.js`: set `a11y.roles: ["button", "status"]` and the pattern to "Button with a polite live-region status message; the ceremony is the browser's, the states are the page's"; in `_core/platforms-native.mjs` map the `status` role to the status line (the `status` slot), not the root, or add a note on the slot. Rebuild so the core contract's `a11y.role` is `button` and the four native contracts carry the button mapping plus the status line as the live region.

Status: partially fixed in 1.71.0 (11861ddf). Roles are button and status, with the fallback line as the status live region; the native role placement for the status is documented in a note, the generator unchanged.

### F4 (medium, accessibility docs): the WCAG list and the stated target size do not match the component

`a11y.wcag` is `["1.3.1", "2.1.1", "2.4.7", "3.3.1", "4.1.3"]`. Compared with `button` and `copy-button` (`1.4.1`, `1.4.11`, `2.5.3`, `2.5.8`, `4.1.2`, `4.1.3`), it misses 4.1.2 (name, role, value on the button), 2.5.8 (the pointer target, whose 44px the component itself states) and 1.4.11 (the focus ring and glyph contrast); 1.4.1 (state is carried by words as well as colour) and 2.5.3 (the visible label "Sign in with a passkey" is the accessible name) apply as they do to copy-button. Fix: `["1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "2.5.3", "2.5.8", "3.3.1", "4.1.2", "4.1.3"]`. `a11y.minTarget` reads `"44px"`, but the action is `.atlas-button` at md: 40px tall by default and lifted to 44px only on coarse pointers (`--atlas-size-tap-target`). Reword in the house style, for example "24px floor (40px at md, 32px sm, 48px lg; 44px on coarse pointers)". Rebuild so the docs and contracts print the corrected list and target.

Status: fixed in 1.71.0 (11861ddf). `a11y.wcag` adds 1.4.1, 1.4.11, 2.5.3, 2.5.8 and 4.1.2, and the minTarget sentence was rewritten.

### F5 (medium, API and contract): the ARIA attributes and three label hooks the component uses are undocumented

`api.attributes` lists only `data-atlas-state`, `data-atlas-label-action`, `data-atlas-label-fallback`, `disabled`. The script and markup also use:

- `aria-label` on the action button (named in `a11y.aria`, but not in the API, so the contract and the native contracts carry no `aria-label` prop and the native `aria` map is `{}` unlike copy-button's `{"aria-label": …}`);
- `aria-busy` and `aria-disabled` on the action button (set by `_sync()` in pending, listed in `a11y.aria`, absent from the API and the contract);
- `data-atlas-label-status-pending`, `data-atlas-label-status-verified`, `data-atlas-label-status-failed` (read by `_t('status-pending' | 'status-verified' | 'status-failed', …)` through `label$2`, i.e. `[data-atlas-label-<key>]` on the host or an ancestor; unlisted and undocumentable);
- `data-atlas-conditional` (written by `_detect()` as `"true"` / `"false"`; undocumented, never removed on disconnect).

Also `data-atlas-label-action` only has an effect when the script creates the missing `<button>` (it sets `textContent` in that branch only); on an authored button the attribute does nothing, while the button's own text wins — say so in the notes, or apply the label to the authored button's text when it has no child elements. Fix in `_core/atlas.data.js`: extend `api.attributes` with `aria-label`, `aria-busy`, `aria-disabled`, `data-atlas-label-status-pending`, `data-atlas-label-status-verified`, `data-atlas-label-status-failed` and notes for their defaults ("Waiting for your passkey…", "Verified", "That did not work. Try again, or use a one-time code.") and placeholders; add `data-atlas-conditional` as documented read-only or stop writing it; rebuild.

Status: fixed in 1.71.0 (11861ddf). The API documents aria-label, aria-busy, aria-disabled, the four status label hooks and `data-atlas-conditional`.

### F6 (medium, behaviour): the unsupported state prints the same sentence twice

In `_sync()`, the `unsupported` entry in `words` reuses the `fallback` label ("This browser cannot use a passkey. Sign in with a one-time code.") and writes it into `.atlas-passkey-button__status`, while `.atlas-passkey-button__fallback` is also shown with that same text (it is either authored or created with `this._t('fallback', …)`). Both elements are visible in the unsupported state (the status is not `:empty`, the fallback is un-hidden), so the reader sees the sentence twice in a row, and the live region announces the same sentence that is already on screen. Fix in `_core/src/085-passkey-button.js`: leave `status.textContent` empty for `unsupported` (the status hidden by `:empty`) and make the fallback the announced element — either set `role="status"` on the fallback or keep the empty status span before the fallback and do not repeat the sentence in it. Update the a11y notes to say which element announces the fallback.

Status: fixed in 1.71.0 (11861ddf). The status is empty in the unsupported state and the fallback line is the live region, so the sentence is not repeated.

### F7 (medium, behaviour): the `type="button"` default guard never fires

`_build()` has `if (!this.button.type) this.button.type = 'button';`. `HTMLButtonElement.type` is never empty: with no `type` attribute it reads back `"submit"` per the HTML spec. So an authored `<button class="atlas-passkey-button__action">` with no `type` inside a form stays a submit button, and clicking it (once the page's `atlas:passkey` listener runs the ceremony) also submits the form and reloads the page. The canonical example sets `type="button"`, but the guard was written for the missing case and does nothing. Fix: `if (!this.button.hasAttribute('type')) this.button.type = 'button';`, and add the button component's Do ("Always set type") or a Do here: "Give the action button `type="button"` so it never submits a form".

Status: fixed in 1.71.0 (11861ddf). The guard uses `hasAttribute('type')`.

### F8 (medium, behaviour and API): `disabled` is split between the host and the button with no link between them

The variant reads "disabled (present): the button cannot be pressed, and stays readable", the state selector is `.atlas-passkey-button__action[disabled]`, the API lists `disabled` as a root prop and the click guard tests `this.hasAttribute('disabled')` on the host. So:

- `<atlas-passkey-button disabled>`: the guard silently ignores clicks, but the inner button is not disabled, keeps focus and looks enabled; nothing in section 29 styles the host, and assistive technology is not told it is disabled.
- `<button class="atlas-passkey-button__action" disabled>`: the button is properly disabled and dimmed by `.atlas-button:disabled`, but the component never reads the button's own `disabled` state (no state sync, no aria-disabled), and `disabled` on the host has no visual result.
- There is no `attributeChangedCallback`, so toggling `disabled` (or `data-atlas-state`) from script on the host does not run `_sync()` or re-render.

Fix: choose one home — recommend keeping `disabled` on the inner button (the native mechanism, matching the state selector and `.atlas-button:disabled`) and reflecting a host-level `disabled` onto it in `_build()` / `_sync()` (`this.button.disabled = this.hasAttribute('disabled') || this.button.disabled`), so both spellings work and both look and announce disabled; drop the bare `this.hasAttribute('disabled')` click check or keep it only as a fallback. Document which element carries it and what it looks like.

Status: fixed in 1.71.0 (11861ddf). `disabled` on the host reflects to the button and an attribute observer follows `disabled` and `data-atlas-state`.

### F9 (medium, behaviour): the `checking` state is live and `reset()` before detection resolves hides the button

While `data-atlas-state="checking"` (the default until `_detect()` resolves), the button is shown and enabled, and the click handler only blocks `pending`, `unsupported`, `aria-disabled` and the host `disabled`. A click before the promise settles therefore emits `atlas:passkey` with `{ supported: false, conditional: false }`, telling the page to start a ceremony the browser may well support. `reset()` sets `this.state = this.supported ? 'supported' : 'unsupported'`; before detection completes `_supported` is undefined, so `reset()` on a fresh component flips to `unsupported` and hides the button in a supporting browser. Fix: in the click handler ignore clicks while `state === 'checking'` (or keep the button `aria-disabled` until detection lands), and in `reset()` restore `'checking'` when detection has not finished (track a `_detected` flag), else the supported/unsupported answer. Note the checking state in the docs (F11).

Status: fixed in 1.71.0 (11861ddf). `reset()` removes the state to checking before detection resolves and clicks are ignored while checking.

### F10 (medium, examples): the "as a server can render it" example has no fallback in its markup

Example 2 is `<atlas-passkey-button data-atlas-state="unsupported"><button …>Sign in with a passkey</button></atlas-passkey-button>`. A server that renders that HTML cannot render the fallback line: the `<p class="atlas-passkey-button__fallback">` is only created by the script, and without JavaScript the browser shows the button alone, which is exactly the control the example says is not offered. Fix `examples[1].html`: include the fallback paragraph in the markup (the script hides it in every supported state and keeps the authored text),

```html
<atlas-passkey-button data-atlas-state="unsupported">
  <button type="button" class="atlas-button atlas-passkey-button__action" data-variant="primary">Sign in with a passkey</button>
  <p class="atlas-passkey-button__fallback">This browser cannot use a passkey. <a href="#code">Sign in with a one-time code</a>.</p>
</atlas-passkey-button>
```

(or the plain sentence with no link if the example should stay static), and say in the docs that the fallback can be authored for the no-JavaScript case.

Status: fixed in 1.71.0 (11861ddf). The no-WebAuthn example now carries the fallback markup.

### F11 (low, docs wording): the states list omits `checking` and every line is a bare selector

`states` prints `supported ([data-atlas-state="supported"])`, and so on, with no description of what each state looks or does — the same pattern fixed for show-more F4 and count F6. It also leaves out `checking`, the initial state in `PASSKEY_STATES` and a documented variant value. Rewrite in words:

- `checking`: default before detection resolves; the button is shown and waits (F9)
- `supported`: the browser has WebAuthn: the button is offered
- `unsupported`: the button is hidden and the fallback line takes its place
- `pending`: the button keeps focus, `aria-busy` and `aria-disabled` are set (the `.atlas-button` loading spinner shows) and the status line reads "Waiting for your passkey…"
- `verified`: the status line reads "Verified" in the success colour
- `failed`: the status line shows the error message in the danger colour (F2)
- `disabled`: `disabled` on the action button: the button's disabled look; it cannot be pressed

Status: fixed in 1.71.0 (11861ddf). Seven states are written in words, including checking.

### F12 (low, component token docs): the status token descriptions use the icon-ink boilerplate and terse labels

`_core/component-tokens.json` `passkey-button.status.text.$description` reads "Passkey button status text and icon ink." — the status line has no icon (the glyph sits in the button, and the icon wrapper is decorative). `text-pending` reads "Passkey button status text pending." and `text-verified` "Passkey button status text verified." (the same boilerplate recorded for datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17, pin-input F16). Fix: "Passkey button status text.", "Passkey button status text in the pending state.", "Passkey button status text in the verified state.", plus "Passkey button status text in the failed state." for F2's new token.

Status: fixed in 1.71.0 (11861ddf). The token descriptions are rewritten in plain words.

### F13 (low, examples): no failed example and no translated-labels example

The third example shows pending and verified only, though the caption names `failed`; the failed state (message, colour, retry by clicking again) has never been seen in an example, which is how F2's invisible text shipped. Add a fourth example, "Failed, try again", with `data-atlas-state="failed"` and a short caption it retries by pressing the button again. Add a fifth, "Translated labels", with the five `data-atlas-label-*` hooks (action, fallback, status-pending, status-verified, status-failed) on the host, matching the pattern of other components' translated examples.

Status: fixed in 1.71.0 (11861ddf). A failed example and a translated-labels example were added.

### F14 (low, cleanup): `this._made` is written and never read; `data-atlas-conditional` is left behind

`_build()` pushes every created node into `this._made`, but nothing ever reads `_made`: teardown in `disconnectedCallback` removes listeners only, and the created nodes stay (the rebuild path finds them by query, so nothing duplicates). Either remove `_made` or use it in `disconnectedCallback` to remove the nodes the script created and leave authored markup intact. On disconnect also remove `data-atlas-conditional` so a stale detection result is not left on the host.

Status: fixed in 1.71.0 (11861ddf). `_made` is read and teardown removes script-created nodes and `data-atlas-conditional`.

### F15 (low, docs): `related` lists alert-dialog without a reason

`related` is `["button", "pin-input", "alert-dialog"]`. Neither the notes nor any example mention an alert dialog, while the password field and one-time code are named in whenNotToUse and the fallback. Recommend `["button", "password-field", "pin-input"]` (or explain the alert-dialog link in a hint if there is one).

Status: fixed in 1.71.0 (11861ddf). `related` lists button, password-field and pin-input.

### F16 (low, native contracts): Open (systemic)

The four generated native contracts copy the web a11y wording and stand empty where the web uses ARIA: `role` carries only the `status` live-region mapping on the root (F3), `aria` is `{}` because the contract has no aria props (F5), `a11y.wcag` and `minTarget` repeat F4, `tokens` carry only the three component tokens (the failed one from F2 arrives only after the rebuild), and the two `keyboard` rows mirror the spec. Open (systemic) until the build pass rebuilds them from the corrected spec.

Status: open (systemic). The four native contracts still copy the web a11y wording.

## Systemic notes from this pass

- Wrong semantic role for danger text on a surface (passkey-button F2): `color.action.danger.text` is the label ink on a danger fill (white in light, neutral.950 in dark) and is close to 1:1 on canvas and surface. The contrast gate never pairs `action.*.text` with background roles, so any component that reaches for an action text role for plain text would ship invisible; a build check could reject `action.*-text` used outside an action fill.
- A `role` whose element is a child, not the root (passkey-button F3): when the only role in `a11y.roles` is a child (status, live region), the contract and native `role` mapping point at the root. Components whose root is a native control (button) should list that role first.
- ARIA attributes set by script or required by markup should be listed in `api.attributes` (passkey-button F5, masked-input F2, number-field F2, password-field F2, pin-input F3): the build only seeds contract props from it, so `aria-label` and `aria-busy` vanish from the core and native contracts.
- The `type` guard pattern `if (!el.type) el.type = 'button'` never fires on a button (passkey-button F7); the build could check for the pattern in `_core/src/*.js`.
- Text-only component token descriptions still say "... and icon ink." (datetime F6, count F8, footer F6, coachmark F8, masked-input F9, number-field F9, password-field F17, pin-input F16, passkey-button F12).
- Authored state overwritten by detection (passkey-button F1): the same rule applies wherever a component probes the platform on connect; an authored `data-atlas-state` should win.

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `3d1aa13` verified this run: `ci` job success (run 51684628529, job 159768074009), `visual` job failure is the Linux baseline comparison (informational on Linux, same on `5467f5b`).
