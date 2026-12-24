# Atlas Design: component review notes (30)

Entry for passkey-button (30 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `3d1aa13`. Its findings are all open: the review ran while the MacBook is off for the macOS reinstall (terminal access returns after the user logs in and sets it up, later on 25 Dec), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 30; next: radio-group (31 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `3d1aa13` (review 29, pin-input) was verified: its `ci` job is green (job 159768074009, completed 23:20:46Z), its `visual` job (159768074510) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux, same on `aa4f20c`).

## 30. passkey-button (reviewed 25 Dec 2026)

Source read at main `3d1aa13` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/passkey-button.json`, CSS section 29 in `_core/atlas.css`, enhancer `_core/src/085-passkey-button.js` (compiled into `_core/atlas.js` as the `Atlas.forms` section, registered by `define$6()` inside the Forms `define`), label helper `label$2` in `_core/src/007-shared-helpers-for-forms.js`, `_core/component-tokens.json`, generated `_core/docs/components.md`, and the four native contracts `_external/platforms/{swift,kotlin,flutter,react-native}/contracts/passkey-button.json`.

Present and correct: three HTML examples (canonical passkey above the password, a server-rendered unsupported state, pending and verified side by side), CSS section 29 (light-DOM `<atlas-passkey-button>` column with the action button, the 16px glyph, the status line and the fallback sentence; no raw colours, sizes or spacing, and the spec's ten-token list matches the vars section 29 uses exactly), the enhancer (idempotent build, listeners removed on disconnect, a real native `<button>` with native Enter/Space activation and the button component's own focus ring and 44px coarse-pointer target, the status span gets `role="status"` and is a polite live region, pending sets `aria-busy` and `aria-disabled` and keeps focus, the icon is `aria-hidden`, click emits `atlas:passkey` with `{supported, conditional}` and never calls `navigator.credentials.get()`), the component tokens (three scoped aliases, declared in all themes), the contract (`props`, `slots`, `states`, `events`, `tokens`, `ai` mirror the spec), the class registry (tag plus the four classes), and the `atlas:passkey`/`atlas:support` events. Status colours pass except the failed state (F1): default status text is `text-secondary` 13.11:1 light / 16.78:1 dark, pending is `text-primary`, verified is `status.success.text` 8.61:1 light / 10.64:1 dark, fallback text is `text-secondary`.

### F1 (high, CSS and tokens): the failed state's status text is invisible in every theme

Section 29 draws the failed status with `--atlas-color-action-danger-text`:

```css
atlas-passkey-button[data-atlas-state="failed"] .atlas-passkey-button__status { color: var(--atlas-color-action-danger-text); }
```

That token is the action "ink on a danger fill" role: white in light, `neutral.950` in dark. The status line sits on the page surface (`white` light, `neutral.900` dark), so the sentence "That did not work. Try again, or use a one-time code." renders at 1.00:1 in light and 1.16:1 in dark — the one state that needs to be read is the one that cannot be seen. Fix: add a failed status component token and use it, like the verified one.

In `_core/component-tokens.json`, under `passkey-button.status`:

```json
"text-failed": {
  "$type": "color",
  "$value": "{color.status.danger.text}",
  "$description": "Passkey button status text after the ceremony failed.",
  "$extensions": { "atlas": { "cssVar": "--atlas-component-passkey-button-status-text-failed" } }
}
```

In `_core/atlas.css` section 29, replace `var(--atlas-color-action-danger-text)` with `var(--atlas-component-passkey-button-status-text-failed)`. In the spec's `tokens` list, replace `--atlas-color-action-danger-text` with `--atlas-component-passkey-button-status-text-failed`. Rebuild: the component token lands in `:root,[data-theme],...`, the core and four native contracts carry it, and the measured contrast is 9.76:1 light (`danger.700` on white) and 10.01:1 dark (`danger.200` on `neutral.900`).

### F2 (high, behaviour and contract): a state set in the markup is overwritten by the connect probe

The spec's variant key, its third usage hint and the docs all say: "data-atlas-state in the markup skips the check: a server that already knows can render the answer." The code does not skip it. `connectedCallback` runs `_build()`, `_bind()` and then `_detect()` unconditionally, and `_detect()` ends with:

```js
this._supported = !!supported;
this._conditional = !!conditional;
this.setAttribute('data-atlas-conditional', String(this._conditional));
this.state = this._supported ? 'supported' : 'unsupported';
```

So an element authored with `data-atlas-state="pending"` (example 3), `"verified"` (example 3) or `"unsupported"` (example 2) is reset to `supported` in any WebAuthn browser as soon as the promise resolves: the unsupported example's fallback disappears and the button reappears, pending loses `aria-busy`/`aria-disabled` and its "Waiting for your passkey…" line within a tick, verified loses "Verified". The `atlas:support` event also fires although the page said it already knew. Fix in `_core/src/085-passkey-button.js`: in `connectedCallback`, run `_detect()` only when the element's state is `checking` (no attribute, or `data-atlas-state="checking"`):

```js
const authored = this.getAttribute('data-atlas-state');
// Build first so _sync() paints the authored state, then probe only when the page did not answer.
if (!authored || authored === 'checking') this._detect();
```

Keep `_supported`/`_conditional` false when the probe is skipped and say so in the notes (a page that authored the state already knows; `atlas:support` does not fire). `reset()` should then return to the authored non-checking state rather than reading `this.supported` (which is false when skipped) — e.g. clear back to `supported`/`unsupported` only when the probe ran, else to the authored state. Note in `ai.usageHints` and `a11y.notes` that the probe is skipped, not just the rendering.

### F3 (high, behaviour and docs): the unsupported state prints the fallback sentence twice and announces it on load

`_sync()` writes the fallback sentence into the status line as well as showing the fallback paragraph:

```js
const words = { …, unsupported: this._t('fallback', 'This browser cannot use a passkey. Sign in with a one-time code.') };
this.button.hidden = state === 'unsupported';
this.fallback.hidden = state !== 'unsupported';
this.status.textContent = words[state] || '';
```

In `unsupported` the reader sees the same sentence twice under the hidden button (once in `.atlas-passkey-button__status`, once in `.atlas-passkey-button__fallback`) and the polite live region carries it at load — directly against the note "The status line is a polite live region and is empty until there is something to say, so the page does not announce anything on load." If the author supplied a fallback with their own wording, the status line still prints the English default beside it. Fix in `085-passkey-button.js`: drop the `unsupported:` entry from `words` so the status line stays empty in that state and the fallback paragraph is the single source (`this.fallback` text from `_t('fallback', …)` only when the script creates it, or the author's own). Rebuild.

### F4 (medium, behaviour and API): changing `data-atlas-state` after connect does nothing to the status, busy state or visibility

The state attribute is in `api.attributes` and the examples set it in markup, but the element has no `observedAttributes`/`attributeChangedCallback`: only the `state` setter calls `_sync()`. A page or framework that writes `el.setAttribute('data-atlas-state', 'verified')` (or a server-rendered element that is later re-rendered) recolours the status text through the CSS selectors while the status text, `aria-busy`/`aria-disabled` and the hidden button/fallback keep the old state — e.g. pending markup then `setAttribute('data-atlas-state','verified')` leaves `aria-busy="true"` and "Waiting for your passkey…". Fix: add to the class in `085-passkey-button.js`:

```js
static get observedAttributes() { return ['data-atlas-state']; }
attributeChangedCallback(name, oldValue, newValue) { if (name === 'data-atlas-state' && oldValue !== newValue) this._sync(); }
```

(then the `state` setter needs no separate `_sync()` call). Rebuild.

### F5 (medium, accessibility, contract and native contracts): the contract's role says `status`, so a native build gets a live region instead of a button

`a11y.roles` is `["status"]`, so the core contract carries `"role": "status"` and the four generated native contracts map the whole component to a live-region idiom: Swift `AccessibilityNotification.Announcement`, React Native `accessibilityLiveRegion="polite"`, and the same for Kotlin (`liveRegion = LiveRegionMode.Polite`) and Flutter (`Semantics(liveRegion: true)`). Nothing maps the action to a button role, and the docs print "Native button; …; roles status". The `role="status"` belongs to the internal status line only; the control the user operates is a `<button>`. Fix in `_core/atlas.data.js`: set `a11y.roles` to `["button", "status"]` and word the pattern line "Native button inside a light-DOM custom element; the status line is a separate polite live region". The builder already turns a multi-role list into an array (`build.mjs`, `role: s.a11y?.roles?.length ? (… length === 1 ? roles[0] : roles) …`), and `platforms-native.mjs` maps each entry, so the core contract reads `["button", "status"]` and the four native contracts list `.isButton`/`Role.Button`/`Semantics(button: true)`/`accessibilityRole="button"` for the action alongside the live region for the status. Rebuild.

### F6 (medium, examples and CSS): no example shows the fallback or status markup, and the "server can render it" state does not present without the script

Example 2, "No WebAuthn: the fallback, as a server can render it", contains only `<atlas-passkey-button data-atlas-state="unsupported">` and the button; the fallback sentence is never in the markup, and section 29 has no rule that hides `.atlas-passkey-button__action` and shows `.atlas-passkey-button__fallback` from the state attribute — the hiding is done only by `this.button.hidden` in the script. Before the script runs (and without it) the server-rendered `unsupported` element shows the button and no fallback at all, and an authored fallback paragraph would show in every state because nothing defaults it to hidden. Fix: drive the presentation from the attribute in section 29 so the authored state is correct on first paint and without JS:

```css
.atlas-passkey-button__fallback { display: none; }
atlas-passkey-button[data-atlas-state="unsupported"] .atlas-passkey-button__action { display: none; }
atlas-passkey-button[data-atlas-state="unsupported"] .atlas-passkey-button__fallback { display: block; }
```

(the existing `.atlas-passkey-button__fallback[hidden] { display: none; }` and the global `[hidden]` rule still win for the script's hidden toggles), and write the markup in example 2 so the server renders the whole answer:

```html
<atlas-passkey-button data-atlas-state="unsupported">
  <button type="button" class="atlas-button atlas-passkey-button__action" data-variant="primary">Sign in with a passkey</button>
  <p class="atlas-passkey-button__fallback">This browser cannot use a passkey. Sign in with a one-time code.</p>
</atlas-passkey-button>
```

Add `<span class="atlas-passkey-button__status" role="status"></span>` to example 3 so the pending/verified examples show where the message appears, and mention in the anatomy/usage hint that the icon and status are created by the script when missing. Rebuild.

### F7 (medium, API and docs): the translatable label keys are incomplete, and two of the listed ones only reach script-created nodes

`label$2(host, key, fallback)` reads `data-atlas-label-<key>` from the element or an ancestor. The script reads five keys: `action`, `fallback`, `status-pending`, `status-verified`, `status-failed` (`_sync()` uses the last three on every state change). `api.attributes` lists only `data-atlas-label-action` and `data-atlas-label-fallback`, so the three status strings cannot be translated from the docs or the contract. Worse, `action` and `fallback` are only read in `_build()` when the script creates the button or paragraph: an author-provided `<button>` keeps its English text and an authored fallback keeps its own text, so the two documented attributes do nothing on the markup every example uses. Also `_detect()` sets `data-atlas-conditional="true|false"` on the host, an attribute that is in no API list. Fix in `085-passkey-button.js`: in `_build()`, after finding the author's button (no script-created icon yet), apply `this._t('action', …)` when `data-atlas-label-action` is present on the host or an ancestor, and do the same for the fallback text; or state in the notes that the two labels seed only the generated nodes. In the spec add `data-atlas-label-status-pending`, `data-atlas-label-status-verified`, `data-atlas-label-status-failed` and `data-atlas-conditional` to `api.attributes` (as strings/host-set attribute) and note that every `data-atlas-label-<key>` may sit on the element or an ancestor. Rebuild.

### F8 (low-medium, contract and behaviour): `disabled` has two homes and three readings

The contract prop `disabled` points at the attribute on the root; the state selector is `.atlas-passkey-button__action[disabled]` (the inner button); the click handler checks `this.hasAttribute('disabled')` (the root) and `aria-disabled` (the button). Setting `disabled` on the root — the contract's own prop — is not reflected to the button: it keeps its enabled paint, stays in the tab order and is announced enabled, and a press does nothing because the handler silently returns. Conversely a button with `disabled` in markup never reaches the handler at all (native), so the root check is dead weight. Fix: make the action button the single home. In the spec, keep the `disabled` prop but say it is set on the action button (like the button component), and in `_build()` mirror a host-level `disabled` onto the button if the host form is wanted:

```js
if (this.hasAttribute('disabled')) { this.button.disabled = true; }
```

and drop the `this.hasAttribute('disabled')` early return in `click` (native `disabled` covers it; keep the `aria-disabled` and pending checks). Rebuild so the contract, docs and native contracts describe the same element.

### F9 (low, docs): state lines are bare selectors, the default `checking` is missing, focus is missing

`states[]` prints "supported (`[data-atlas-state="supported"]`), unsupported (`[data-atlas-state="unsupported"]`), pending (…), verified (…), failed (…), disabled (`.atlas-passkey-button__action[disabled]`)" — no line says what any state looks like. `checking` is in the `data-atlas-state` variant enum but in no state entry, and focus (the button's own 2px ring) is not listed. The default is not marked, so the contract has no `default` for `data-atlas-state`. Fix in `_core/atlas.data.js`: write the variant values as `["checking (default)", "supported", "unsupported", "pending", "verified", "failed"]` and give each state the visible result, in the load-more/pin-input convention:

- checking: before the probe answers (or when the page authored it): the button is shown, the status line is empty
- supported: the button is shown and the fallback is hidden
- unsupported: the button is hidden and the fallback sentence is shown in its place
- pending: the button carries aria-busy and aria-disabled and the status line reads "Waiting for your passkey…" in primary ink
- verified: the status line reads "Verified" in success ink
- failed: the status line reads "That did not work. Try again, or use a one-time code." in danger ink
- disabled: the action button is natively disabled (disabled fill, subtle border, not-allowed cursor)
- focus: the button draws its ordinary 2px focus ring

Rebuild so the docs and contracts print the descriptions.

### F10 (low, accessibility docs): WCAG list misses 2.5.8 while the component states a target

`a11y.wcag` is `["1.3.1", "2.1.1", "2.4.7", "3.3.1", "4.1.3"]` while `minTarget` claims 44px. The pointer target is the button's (40px at md, 44px on coarse pointers), which meets 2.5.8 (24px). Add `"2.5.8"` to the list (same addition as pin-input F13). Rebuild.

### F11 (low, component token docs): boilerplate "and icon ink" and terse state descriptions

`_core/component-tokens.json` `passkey-button.status.text.$description` reads "Passkey button status text and icon ink." — the status line has no icon. `text-pending` reads "Passkey button status text pending." and `text-verified` "Passkey button status text verified.", which only restate the name. Fix: "Passkey button status text.", "Passkey button status text while waiting for the passkey.", "Passkey button status text after the server verifies the passkey.", and the new failed token from F1 ("Passkey button status text after the ceremony failed."). Rebuild.

### F12 (low, cleanup): dead `_made` list and a stale header comment

`_build()` pushes every script-created node into `this._made`, which is never read anywhere (the nodes are found again by `querySelector` on reconnect), so remove `_made` and its pushes. The section's header comment shows `<atlas-passkey-button data-atlas-label="Sign in with a passkey">`, but the script never reads a bare `data-atlas-label`; `label$2` reads `data-atlas-label-action` (the same key the API lists). Change the comment to `data-atlas-label-action="Sign in with a passkey"`.

### F13 (low, behaviour): a click while `checking` fires the event with unsupported detail, and `reset()` during `checking` flips to unsupported

Between connect and the probe resolving (or when the page authored `checking`), `state` is `checking`, the button is live, and `click` emits `atlas:passkey` with `{ supported: this.supported, conditional: this.conditional }` — both false before `_detect()` sets them. If the page starts `navigator.credentials.get()` on that event it does so on a browser whose support was never read. `reset()` has the same gap: `this.supported ? 'supported' : 'unsupported'` returns `unsupported` while the probe is still pending. Fix: treat `checking` like `pending` in the click guard (return without emitting while `this.state === 'checking'`), or await the probe promise before emitting; and make `reset()` a no-op (or set `checking`) until the probe has answered. Rebuild.

### F14 (low, docs): event detail wording

Both events say only `{supported, conditional}`. In the spec say for `atlas:passkey`: "`{supported, conditional}` booleans read when the button is activated; the page runs `navigator.credentials.get()` with the server's challenge", and for `atlas:support`: "`{supported, conditional}` booleans, fired once per connect after the probe (not fired when the markup authored the state, F2)". Rebuild.

### F15 (low-medium, behaviour and CSS): a script-created button misses `.atlas-button`

The section comment and the docs say "The button itself is `.atlas-button`, so it carries the button's sizes, focus ring and hit area". When the author leaves the element empty, `_build()` creates the button with `this.button.className = 'atlas-passkey-button__action'` only — no `atlas-button`, no primary variant — so the generated control is an unstyled native button with the browser's default height, no focus ring and no coarse-pointer target, and the contract slot `action` requires the author to supply the button anyway. Fix: either create it as `this.button.className = 'atlas-button atlas-passkey-button__action'` (the bare `.atlas-button` default is primary, matching the examples) or drop the auto-creation and rely on the required slot with the `_t('action', …)` text only when the author left the button empty.

### F16 (low-medium, behaviour): the `type` guard on the button never runs

```js
this.button.classList.add('atlas-passkey-button__action');
if (!this.button.type) this.button.type = 'button';
```

`HTMLButtonElement.type` defaults to `"submit"` when the attribute is absent, so `!this.button.type` is always false and a `<button>` without `type` inside a form stays a submit button — pressing the passkey button would submit the form as well as emit `atlas:passkey`. Fix: `if (!this.button.hasAttribute('type')) this.button.type = 'button';`. Rebuild.

## Systemic notes from this pass

- `--atlas-color-action-<tone>-text` is ink on the action fill (white in light, near-black in dark), never text on a surface (F1). Any status or label rule that colour is text on the page with is at 1.0-1.2:1; sweep the stylesheet for `color: var(--atlas-color-action-` outside action components.
- `if (!el.type) el.type = 'button'` run against an IDL property is dead for buttons; search `_core/src` for the same guard on `type`.
- Enhancers that probe the browser on connect (passkey-button F2) overwrite a state attribute the page authored; the "markup skips the check" promises in a spec must match a guard in `connectedCallback`.
- Script-created controls must carry the component's own base class (F15): `atlas-passkey-button__action` alone is not `atlas-button`.
- `data-atlas-state` (and similar state attributes) should be observed in the element (F4) or the docs must say the property is the only way to move state.

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (terminal access returns once the user logs in and sets it up, later on 25 Dec), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proven and their CI is green. Previous commit `3d1aa13` verified: `ci` job success (job 159768074009), `visual` job failure is the Linux baseline comparison (job 159768074510, informational on Linux).

## Reviewed

30. passkey-button (1.67.8): F1-F16 recorded, not applied.
