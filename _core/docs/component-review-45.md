# Atlas Design: component review notes (45)

Entry for transfer-list (45 of 116), reviewed 25 Dec 2026 at main `78461caf` (Atlas 1.67.10) and fixed in place
in Atlas Design 1.67.11, commit `f11262e8`, tag `v1.67.11`. CI verified for f11262e8: workflow run 51820073517
job `ci` success at 2026-12-25T17:18:55Z (build check, DTCG schema, lifecycle proof, syntax check, validator
fixtures, smoke harness, smoke in Chromium, Firefox and WebKit, seven-width smoke, axe-core across every route,
canvas proof and headless proof), workflow runs 51820073462 and 51820079324 (`atlas`) success at
2026-12-25T17:16:04Z and 2026-12-25T17:15:36Z; the `visual` job is informational (continue-on-error) and
failed on its known Linux-vs-macOS fonts only. The tag v1.67.11 is pushed. The GitHub Release object is held for the owner's yes under the tabishkumri
account (act_01maq32dh3s3eb1d2wd8gvd3n6; the v1.67.9 and v1.67.10 release actions still wait too). The
automation state carries cursor 45; next: accordion (46 of 116).

## 45. transfer-list (reviewed 25 Dec 2026)

Source read at main `78461caf` (Atlas 1.67.10): spec in `_core/atlas.data.js`, contract
`_core/contracts/transfer-list.json`, CSS section 97 in `_core/atlas.css`, JS enhancer
`_core/src/072-transfer-list.js`, `_core/component-tokens.json`, the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/transfer-list.json`, the generated docs entry
in `_core/docs/components.md`, `_core/docs/accessibility.md` and `_core/build.mjs`.

Present and correct: spec, CSS section 97, JS enhancer, core contract, four native contracts, class registry,
docs entry, keyboard table (arrow focus, Space toggle, Shift range, Ctrl+A, Enter and Alt+Arrow move, Escape,
type-ahead) and the three own examples existed. The tokens list was matched to the tokens section 97 read by
the build and now lists 38 tokens; no raw colours, no `!important`, logical properties throughout, focus ring
from the focus token, the move buttons are real icon-buttons with aria-disabled and the coarse-pointer hit
area raised to the 44px tap target, the selected state draws a check mark as well as the tint, every move is
announced through the polite live region, and the enhancer is idempotent with a teardown. Contrast is
unchanged by this pass because the new component tokens only alias the same semantic roles; the contrast
matrix stays at 452 checks passing.

### F1 (high, CSS state cascade): data-size sm beat the coarse-pointer 44px row target

`@media (pointer: coarse) { .atlas-transfer-list { --_row: var(--atlas-size-tap-target); } }` (specificity
0,1,0) sat after `.atlas-transfer-list[data-size="sm"]` and `[data-size="lg"]` (0,2,0), so on touch devices
both size variants overrode the 44px row target: sm rows computed max(control-sm, icon-lg) about 32px instead
of 44px. The same specificity bug as calendar F1 and date-range F1.

Status: fixed in 1.67.11 (f11262e8). The media rule now matches `.atlas-transfer-list, .atlas-transfer-list[data-size]`.
Proven in WebKit with touch emulation (pointer: coarse true): the sm example row computes 44px and the md
canonical row 44px (before the fix sm was 32px).

### F2 (medium, token role): the 24px row floors used the icon size role

All three `--_row` floors used `max(control-*, var(--atlas-size-icon-lg))`: the 24px navigation icon size role
instead of the 24px minimum pointer target role (`--atlas-size-target-min`). Same as listbox, icon-button and
filter-bar findings.

Status: fixed in 1.67.11 (f11262e8). Root, sm and lg `--_row` floors use `var(--atlas-size-target-min)`;
`--atlas-size-icon-lg` left the token list and `--atlas-size-target-min` joined it (38 tokens).

### F3 (medium, colour role): the invalid ring painted the solid danger fill as a 1px ring

The invalid list rule used `var(--atlas-color-action-danger-bg)` for its inset ring while its border used
`var(--atlas-color-border-danger)`; the action fill is a solid background role, not a boundary role. Same as
inline-edit and listbox findings.

Status: fixed in 1.67.11 (f11262e8). Border and ring both read the new component token
`--atlas-component-transfer-list-list-border-invalid` (alias of `color.border.danger`), and
`--atlas-color-action-danger-bg` left the token list. Proven in Firefox: the invalid chosen list's computed
border and box-shadow colour equal the resolved `--atlas-color-border-danger` value.

### F4 (medium, RTL): the horizontal move arrows never mirrored in right-to-left pages

The enhancer already reversed Alt+Arrow direction in RTL (`rtl()`), but the CSS kept `--_flip: 1` on the
forward chevron and `-1` on the back one, so in an RTL layout, where grid swaps the panels, the forward button
pointed at the list it came from.

Status: fixed in 1.67.11 (f11262e8). Two `[dir="rtl"]` rules swap `--_flip` for the horizontal layout; the
stacked rules keep their vertical rotation (their higher specificity re-sets `--_flip: 1`). Proven in Firefox:
in an RTL wrapper the forward svg computes `--_flip: -1` and `matrix(-1, 0, 0, 1, 0, 0)`, the back svg
`--_flip: 1`.

### F5 (medium, JS layout): authored data-stacked was cleared by the resize observer and removed on teardown

The ResizeObserver was skipped only when `data-layout` was present, so a root that forced the stacked layout
with the documented `data-stacked` attribute lost it below/above 28rem on the first resize; teardown also
removed `data-stacked` even when the author wrote it.

Status: fixed in 1.67.11 (f11262e8). Setup records `ownStacked = !el.hasAttribute('data-stacked')`; the
ResizeObserver only runs when the enhancer owns the attribute, and teardown removes it only when owned.
Proven in Firefox: a 900px wide root with authored `data-stacked` keeps the attribute after two frames and
200ms (observer would have been at 900px > 28rem), and teardown leaves it in place.

### F6 (medium, JS read-only): Escape cleared the selection in a read-only list

The keydown handler returned early only for `data-disabled`; Escape called the clear-selection branch whenever
`sel(L).length`, so a read-only list with a selected option lost its selection on Escape while the pointer and
Space paths were locked.

Status: fixed in 1.67.11 (f11262e8). The Escape branch requires `!locked()`. Proven in Firefox: a read-only
list with an authored selected option keeps `aria-selected="true"` after Escape, Enter moves nothing and the
move buttons stay aria-disabled; a normal list still clears its selection on Escape.

### F7 (medium, docs and API): the ten label hooks and the aria attributes were undocumented

The enhancer reads ten `data-atlas-label-*` keys (available, chosen, empty, move, move-all, move-selected,
count, hint, moved-one, moved-many) and the root carries data-size, data-layout, data-stacked, aria-label,
aria-labelledby and aria-invalid on the chosen list, but `api.attributes` listed none of them, so the docs API
line was silent and the contract props lacked them. `data-stacked` was typed string in the contract although
it is a boolean flag.

Status: fixed in 1.67.11 (f11262e8). `api.attributes` lists all of them, the build seeds them into the core
contract and the four native contracts, `data-stacked` joined BOOL_DATA in `_core/build.mjs` so it types
boolean, and the new Translated labels example exercises the keys.

### F8 (medium, component token layer): only three tokens existed, so every state bypassed the layer

`_core/component-tokens.json` held only `root.text`, `list.bg` and `count.text`; the list outline, the invalid
outline and ring, the read-only and disabled fills and outlines, the hover and selected option fills and the
disabled ink were drawn straight from semantic roles, so no state could be overridden through the component
layer. The root and count descriptions also claimed icon ink the token does not paint.

Status: fixed in 1.67.11 (f11262e8). Added 9 tokens (12 in all, one per distinct semantic role):
`list.border`, `list.border-invalid`, `list.bg-readonly`, `list.border-readonly`, `list.bg-disabled`,
`list.border-disabled`, `option.bg-hover`, `option.bg-selected`, `option.text-disabled`. The title, list text
and empty message reuse `root-text` and `count-text` (one token per value); the root description reads
"Transfer list text." and the count description "Transfer list count and empty message ink."

### F9 (low, docs): a stale "Needs the extended group initialised" hint

The usage hints ended with "Needs the extended group initialised", a leftover from before the group auto-initialises.

Status: fixed in 1.67.11 (f11262e8). The hint is removed; new hints cover the label keys, the stacked layout
below 28rem and the root data-atlas-value mirror.

### F10 (low, contract and states): selector states and a phantom option selector

The six states were written as bare selectors and "disabled option" read `option[aria-disabled="true"]`, an
element selector matching nothing because options are `li[role="option"]`.

Status: fixed in 1.67.11 (f11262e8). All six states are written in words and cover the behaviour (invalid
border and ring with aria-describedby, disabled lists and buttons out of the tab order, read-only sunken list,
selected check mark, disabled option dimmed and not movable, stacked behaviour and its 28rem/`data-layout`
triggers).

### F11 (low, keyboard docs): Alt+Arrow was documented only as left/right

The enhancer also accepts Alt+ArrowDown from the available list and Alt+ArrowUp from the chosen list (the
vertical direction when stacked), and reverses left/right in RTL; the keyboard row named only the horizontal keys.

Status: fixed in 1.67.11 (f11262e8). The row reads "Alt+ArrowRight, Alt+ArrowLeft, Alt+ArrowDown,
Alt+ArrowUp" and the action names the side-by-side and stacked directions and the RTL reversal.

### F12 (low, accessibility metadata): WCAG list missed 1.4.1 and 1.4.3

Selection is shown by a check mark as well as tint (1.4.1 is claimed by the note but was not listed) and text
contrast (1.4.3) was missing from the list.

Status: fixed in 1.67.11 (f11262e8). Both are in `a11y.wcag`.

### F13 (low, JS housekeeping): teardown left generated state behind and the type-ahead timers stayed live

Teardown left the ids and `aria-selected="false"` that setup had added to options, the data-active marker and
the root `data-atlas-value` mirror, and did not clear pending type-ahead timers; `choose()` took an unused
parameter.

Status: fixed in 1.67.11 (f11262e8). Setup snapshots each option's authored id and aria-selected into a map;
teardown restores or removes them, strips data-active, drops the root data-atlas-value mirror and clears the
timers; the unused parameter is gone. Proven in Firefox: after teardown the option has no id and no
aria-selected, data-atlas-value and the actions, count and hint nodes are gone, and the list loses
tabindex, aria-multiselectable and aria-activedescendant.

### F14 (low, native contracts, open): web-only notes in the native contracts

All four native contracts carry the web ARIA notes (same systemic item as fab F8).

Status: open, systemic.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check` (all checks pass: 473
component tokens across 116 components, 116 contracts, 118 specifications, 452 contrast checks), DTCG schema
good fixture, export and bad fixture, `node _core/lifecycle-proof.mjs` 9 cases, `node --check` on every
`_core/*.mjs` and `_core/atlas.js`, validator good fixture and bad fixture exit 1, `node _core/smoke.mjs
--harness` (134 routes) on the Mac. Chromium will not start on this Mac right after launch (GPU / icudtl.dat
environment failure, same as reviews 43 and 44), so browser proof ran in Firefox and WebKit on the Mac: the
134-route smoke loaded clean in Firefox and WebKit, and a targeted transfer-list proof passed 43 checks in each engine
(7 examples enhanced, 4 move buttons, button labels, counts, click select, move to chosen, hidden fields
`roles:editor`/`roles:viewer`, data-atlas-value mirror, atlas:change detail, move back, Space toggle, Enter
move, API move, Escape clear, invalid border and ring colours, Spanish count/button/hint labels, RTL flip and
matrix, authored data-stacked, teardown restoration, read-only Escape/Enter/buttons, axe zero violations on
the route); WebKit additionally with touch emulation (pointer: coarse) computed 44px rows for sm and md. CI for
f11262e8: workflow run 51820073517 job `ci` and atlas runs 51820073462 and 51820079324 started at
2026-12-25T17:13Z; the `ci` job is success at 2026-12-25T17:18:55Z and both atlas runs are success at
17:16:04Z and 17:15:36Z. All findings marked fixed above were applied, rebuilt and rechecked locally, and CI is
green.
