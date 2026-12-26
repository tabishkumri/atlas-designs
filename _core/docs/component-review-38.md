# Atlas Design: component review notes (38)

Entry for split-button (38 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `2d57785` (code; the
review-37 restore commit `6b41a05` touched docs only). Its findings are all open: this pass ran while the
MacBook is off for the macOS reinstall (the Mac is not connected), and every fix below needs
`node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts, the native contracts and the docs,
which the GitHub API route cannot do. The automation state carries cursor 38; next: switch (39 of 116).
`_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. CI for `2d57785`
verified this run: workflow run 51709043567, job `ci` concluded success at 2026-12-25T02:30:36Z; job
`visual` is `continue-on-error: true` and failed on its known Linux-vs-macOS fonts only. This pass also
restored `component-review-37.md` to the fuller `4d76ede` text and appended the four parallel-pass
addenda (commit `6b41a05`).

Resolution: applied in Atlas Design 1.78.0 (commit `332a0cad`). All findings F1-F13 are fixed; the four native contracts map split-button to an action button plus a menu toggle.

## 38. split-button (reviewed 25 Dec 2026)

Source read at main `2d57785` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract
`_core/contracts/split-button.json`, CSS section 87 in `_core/atlas.css` (lines 10430-10466, component
tokens at 1503-1505, button base in section 8, menu in section 60), the JS enhancer (`jsEnhancer:
"split-button"`, `js: "progressive"`, `init$q` in `_core/atlas.js` at 5718, registered in
Atlas.extended) plus the menu enhancer `init$R` and popover `setupPopover` in Atlas.overlays,
`_core/component-tokens.json` (`split-button`, 3 tokens), generated `_core/docs/components.md` and
`_core/docs/accessibility.md`, `_core/build.mjs`, and the four native contracts
`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/split-button.json`.

Present and correct: the spec, CSS section 87, core contract, four native contracts, generated docs, class
registry and examples all exist. The spec's 9-token list equals the 9 `--atlas-*` names section 87
references, checked programmatically (none missing, none unused); the only literals are `0`, `180deg` and
intermediate vars of the button base (`--_h`, `--_fg`, `--_bg-active`). No raw colours. Logical properties
throughout (`border-start-start-radius`, `border-inline-start-color`, `padding-inline`), so RTL pairs
correctly. Reduced motion stops the chevron transition. When the toggle is wired as documented the menu
behaves as the Atlas menu: native button opens the popover, `aria-expanded` syncs from `setupPopover`,
roving focus lands on the first/last item (ArrowDown/ArrowUp on the toggle), Escape closes and restores
focus to the toggle, Tab closes and continues from the toggle, Alt+ArrowDown on the action opens the
menu, and `atlas:select` bubbles from the menu through the root. Contrast passes in both themes for the
button looks the component composes: primary 7.55:1 light / 10.88:1 dark (white on brand.700; neutral.950
on brand.300), secondary 8.79:1 / 12.55:1, danger 4.85:1 / 8.20:1; the secondary divider (brand.600 on
brand.100) is 4.62:1. The Canonical example is complete and valid; contract and docs show only the first
example by design (`examples.slice(0, 1)`).

### F1 (medium, CSS cascade): the outer corner radii never apply, so every split button renders square

Section 87 has:

```css
.atlas-split-button > .atlas-button { border-radius: 0; }
.atlas-split-button__action {
  ...
  border-start-start-radius: var(--atlas-radius-control);
  border-end-start-radius: var(--atlas-radius-control);
}
.atlas-split-button__toggle {
  ...
  border-start-end-radius: var(--atlas-radius-control);
  border-end-end-radius: var(--atlas-radius-control);
}
```

`.atlas-split-button > .atlas-button` is two classes (0,2,0) and sets the `border-radius` shorthand, while
`.atlas-split-button__action` / `__toggle` are one class (0,1,0); the shorthand's longhands therefore
beat the outer-radius longhands in both halves. Every split button renders with four square corners, not
the control radius at the two outer ends. Fix: give the radius rules the same specificity and source
order after the zeroing rule:

```css
.atlas-split-button > .atlas-split-button__action {
  border-start-start-radius: var(--atlas-radius-control);
  border-end-start-radius: var(--atlas-radius-control);
}
.atlas-split-button > .atlas-split-button__toggle {
  border-start-end-radius: var(--atlas-radius-control);
  border-end-end-radius: var(--atlas-radius-control);
}
```

(keep `border-radius: 0` on `.atlas-split-button > .atlas-button`; equal specificity then lets the later
longhands win). Re-prove visually on primary, secondary and danger in both directions.

Status: fixed in 1.78.0 (332a0cad). The outer corner radii sit on `.atlas-split-button > .atlas-split-button__action` and `__toggle` rules at equal specificity to the zeroed shorthand and later in the section, so the outer corners round on every look and direction.
### F2 (medium, accessibility): the toggle stays 32px/40px wide on coarse pointers, below the claimed 44px

`.atlas-split-button__toggle { min-inline-size: max(var(--_h), var(--atlas-size-icon-lg)); }` resolves to
32px at `data-size="sm"` and 40px at `md` (48px at `lg`). The coarse-pointer rule in the button base only
raises `min-block-size` to `var(--atlas-size-tap-target)` (44px); the toggle's width never grows, so on
touch the sm and md toggles are 32px and 40px wide while `a11y.minTarget` claims "24px (44px on coarse
pointers)". Fix in section 87:

```css
@media (pointer: coarse) {
  .atlas-split-button > .atlas-split-button__toggle { min-inline-size: max(var(--_h), var(--atlas-size-tap-target)); }
}
```

and add `--atlas-size-tap-target` to the spec's `tokens` list. The action's width is text-driven (a short
sm label can also fall under 44px); if the 44px promise covers both halves, give the action the same
coarse rule.

Status: fixed in 1.78.0 (332a0cad). A coarse-pointer block raises both the toggle and the action to max(--_h, --atlas-size-tap-target); the spec token list adds --atlas-size-tap-target.
### F3 (medium, JS wiring and docs accuracy): the toggle must carry `aria-controls` or the menu never gets enhanced

The split-button enhancer finds the menu through `aria-controls` or a `[role="menu"]` child and sets
`data-atlas-align="end"` on it, but the menu enhancer (`init$R`) binds its trigger with
`document.querySelector('[aria-controls="<menu.id>"][aria-haspopup]')` and gives up if that lookup is
empty. The split-button enhancer never creates the `aria-controls` link, and `anatomy` only says
the toggle is `button aria-haspopup=menu`; the docs and usage hints never say the toggle must point at
the menu's id. Without it the toggle still opens the popover natively, but roving focus, arrow keys,
typeahead, focus restore and `atlas:select` never attach (the menu enhancer returns early), and
`atlas:remember` never fires. Fix in both places: (a) spec `anatomy`: toggle `el` becomes
"button aria-haspopup=menu aria-controls=<menu id>"; add to `a11y.notes` "The toggle's aria-controls must
match the menu's id (and popovertarget when present) so the menu enhancer wires it as the trigger" and a
usage hint in the same words; (b) in `init$q`, after resolving `menu`, if `toggle` lacks `aria-controls`
and `menu` exists, set `menu.id ||= <generated id>` and set `aria-controls` (and `popovertarget` if
absent) on the toggle, so markup that omits the pair still wires when the overlays group re-inits.

Status: fixed in 1.78.0 (332a0cad). The anatomy toggle el names aria-controls=<menu id>; an a11y note and a usage hint say the pair must match; the enhancer finds the menu, assigns an id if missing and sets aria-controls and popovertarget on the toggle when absent.
### F4 (medium, JS behaviour): remember mode leaves a stale `data-atlas-value` and wipes the action's content

In `init$q`:

```js
const text = d.item.querySelector('.atlas-menu__label')?.textContent.trim() || d.item.textContent.trim();
action.textContent = text;
const v = hook$1(d.item, 'value');
if (v !== null) action.setAttribute('data-atlas-value', v);
emit(el, 'change', { value: v ?? text, label: text });
```

Two defects: (a) when the chosen menu item has no `data-atlas-value` and the action already carried one,
the attribute is left stale, so the next click emits `atlas:action` with the old value while the label
reads the new choice (`emit(el, 'action', { value: hook$1(action, 'value') ?? action.textContent.trim() })`);
(b) `action.textContent = text` destroys any icon or child markup the author put in the action (an
`.atlas-button__icon` svg disappears), even though the docs never warn of it. Fix: `if (v !== null)
action.setAttribute('data-atlas-value', v); else action.removeAttribute('data-atlas-value');` so the
action falls back to its new text; replace only the text node (keep a child `svg`/icon if present); and
say in the description and usage hints that remember updates the primary action for the current page
only (it is not persisted across loads).

Status: fixed in 1.78.0 (332a0cad). Remember mode removes a stale data-atlas-value when the item has none, updates a .atlas-button__label or the text node beside an icon so the svg survives, and the description and usage hints say it updates the primary action for the current page only.
### F5 (medium, examples): the "Secondary" example ships an empty toggle and an empty menu

The second example in `examples` is:

```html
<button type="button" class="atlas-button atlas-split-button__toggle" aria-label="More export options" aria-haspopup="menu" aria-expanded="false" aria-controls="sb2-menu" popovertarget="sb2-menu"></button>
<div id="sb2-menu" class="atlas-menu" role="menu" popover="auto" aria-label="Export options"></div>
```

No chevron svg inside the toggle (an icon-only button with no visual content, only a 40/32px blank box)
and no menu items (opening it shows an empty popover). Anyone copying the secondary example gets a blank
toggle and a dead menu. Fix the example in `_core/atlas.data.js`:

```html
<div class="atlas-split-button" data-atlas-split-button role="group" aria-label="Export options" data-variant="secondary">
  <button type="button" class="atlas-button atlas-split-button__action">Export</button>
  <button type="button" class="atlas-button atlas-split-button__toggle" aria-label="More export options"
          aria-haspopup="menu" aria-expanded="false" aria-controls="sb2-menu" popovertarget="sb2-menu">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke-width="2"/></svg>
  </button>
  <div id="sb2-menu" class="atlas-menu" role="menu" popover="auto" aria-label="Export options">
    <button type="button" class="atlas-menu__item" role="menuitem" data-atlas-value="csv">Export as CSV</button>
    <button type="button" class="atlas-menu__item" role="menuitem" data-atlas-value="pdf">Export as PDF</button>
  </div>
</div>
```

Status: fixed in 1.78.0 (332a0cad). The Secondary example gains the chevron svg in its toggle and two menu items with data-atlas-value csv and pdf.
### F6 (low, examples and docs): danger, sizes and `data-atlas-remember` have no example

Only Canonical (primary, md) and the broken Secondary exist. There is no example for `data-variant="danger"`
(the danger look composes the button look, with the white `--_fg` divider), none for `data-size="sm"` or
`"lg"`, and none for `data-atlas-remember` even though the feature is the first thing the description
mentions and its behaviour (label swap, `atlas:change`, current-page-only) is not obvious. Fix: add a
"Danger, small" example and a "Remember the last choice" example (root with `data-atlas-remember`, action
with `data-atlas-value="save"`, menu items with `data-atlas-value`), matching the menu's own example
style. Rebuild so the docs and the index preview show them.

Status: fixed in 1.78.0 (332a0cad). New examples: Danger, small (data-variant=danger data-size=sm) and Remember the last choice (data-atlas-remember with data-atlas-value items and the current-page hint).
### F7 (low, API and contract prop placement): `data-atlas-value` and `data-atlas-align` are listed as root attributes

`api.attributes` is `["data-atlas-split-button", "data-atlas-remember", "data-atlas-value",
"data-atlas-align (on the menu)"]`. The enhancer reads `data-atlas-value` from the action button
(`hook$1(action, 'value')`) and menu items use their own `data-atlas-value` (menu API); `data-atlas-align`
is read from the menu (`hook(el, 'align')`) and accepts `start | center | end` (JS defaults it to `end`).
Because the builder seeds contract `props` from this list, the contract and all four native contracts show
`data-atlas-value` and `data-atlas-align` as root props, which misleads consumers into putting them on
the root. Fix the API strings: `"data-atlas-value (on the action; defaults to its text)"` and
`"data-atlas-align (on the menu: start | center | end; JS defaults to end)"`; keep menu items' value in
the menu API; add a usage hint "Put data-variant and data-size on the root; data-atlas-value on the
action; data-atlas-align on the menu". Rebuild the contracts.

Status: fixed in 1.78.0 (332a0cad). api strings place data-atlas-value on the action and data-atlas-align on the menu with start | center | end and the JS default; a usage hint repeats the placement.
### F8 (low, contract slots): the required `menu` anatomy part is absent from the contract slots

`anatomy` lists `menu` (`.atlas-menu`, `required: true`) but the contract's `slots` hold only `root`,
`action` and `toggle` (the `.atlas-menu` selector belongs to the menu component in the owner map, so the
slot scan skips it), and the four native contracts carry the same three slots. The generated docs Anatomy
line lists `.atlas-menu`, so spec and contract disagree about a required part. Fix either way: mark the
menu part `required: false` with a usage hint "requires the Atlas menu component as the third child" (the
ownership rule then reads true), or teach the slot builder to carry cross-component parts; then rebuild.

Status: fixed in 1.78.0 (332a0cad). The menu anatomy part is optional and the usage hint says the Atlas menu is required as the third child with role=menu, an id and popover.
### F9 (low, accessibility metadata): wcag, aria and keyboard lists are thin

`a11y.wcag` is `["1.3.1", "2.1.1", "2.4.7", "2.5.8", "4.1.2"]`; it omits 1.4.3 (text and icon contrast on
every variant: primary 7.55:1/10.88:1, secondary 8.79:1/12.55:1, danger 4.85:1/8.20:1) and 1.4.11 (button
boundary, focus ring and the secondary divider 4.62:1). `a11y.aria` is `["aria-controls",
"aria-expanded", "aria-haspopup", "aria-label", "aria-busy"]`, missing `aria-labelledby` (the root group
name the contract itself accepts) and `aria-disabled` (the button CSS supports it and the disabled state
selector names it). The keyboard table has no Tab row: Tab moves from the action to the toggle, and in
the open menu closes it and continues from the toggle. Fix: `wcag` to `["1.3.1", "1.4.3", "1.4.11",
"2.1.1", "2.4.7", "2.5.8", "4.1.2"]`; `aria` to `["aria-controls", "aria-expanded", "aria-haspopup",
"aria-label", "aria-labelledby", "aria-busy", "aria-disabled"]`; add `{ "keys": "Tab", "action":
"Move from the action to the toggle; in the open menu, closes it and moves on from the toggle" }` and a
note "Full menu keys (Home, End, typeahead, submenu arrows) come from the menu component". Rebuild.

Status: fixed in 1.78.0 (332a0cad). WCAG adds 1.4.3 and 1.4.11, aria adds aria-labelledby and aria-disabled, keyboard adds the Tab row, and a note points at the menu component for the full menu keys.
### F10 (low, events docs): `atlas:select` is the menu's bubbling event, not a split-button emission

`events` lists `atlas:select` with detail `{value, item} (from the menu)`. The split-button enhancer never
emits it; the menu emits it (`emit(menu, 'select', { source, value, item, checked })`) and it bubbles
through the split-button root only because the menu is a child. It also fires for `menuitemcheckbox` /
`menuitemradio` items even though the remember handler skips them (`d.checked !== undefined`), and it does
not carry the same value when a menu item has no `data-atlas-value` (menu falls back to text too). Fix the
events list: `atlas:action` detail "{value} (action's data-atlas-value, else its text)"; `atlas:change`
detail "{value, label} (remember mode only; current page)"; `atlas:select` detail "{value, item, checked,
source} - the menu's event bubbling from the menu" and note that `atlas:open`/`atlas:close` bubble the
same way. Rebuild the contract and native contracts.

Status: fixed in 1.78.0 (332a0cad). Events read: atlas:action {value} (action's data-atlas-value, else its text); atlas:change {value, label} (remember mode only; current page); atlas:select {value, item, checked, source} with the note that atlas:open and atlas:close bubble the same way.
### F11 (low, component-token docs and contrast): root-border paints an invisible disabled divider

`_core/component-tokens.json`: `split-button.root.border` says "Split button outline colour." and maps to
`{color.border.subtle}`, but the only rule using it is
`.atlas-split-button > .atlas-button:is(:disabled, [aria-disabled="true"]) { border-inline-start-color:
var(--atlas-component-split-button-root-border); }` - the divider colour of a disabled half, not the root
outline. `color.border.subtle` equals `color.bg.disabled` in both themes (neutral.100 `#ebedef` light,
neutral.700 `#41464a` dark), so that divider is 1:1 and the disabled halves merge; disabled states are
exempt from contrast minimums, so this is cosmetic, but the token description does not say what it
paints. `split-button.toggle.border` "Split button toggle outline colour." is used only as the
secondary-variant divider (brand.600 on brand.100, 4.62:1). Fix descriptions: "Split button divider
colour when a half is disabled." and "Split button divider colour in the secondary variant." (and, if the
disabled separator should be visible, map root.border to a token that differs from bg.disabled, e.g.
border.default at 1.15:1/1.39:1, or drop the override).

Status: fixed in 1.78.0 (332a0cad). Token descriptions now say "Split button divider colour when a half is disabled." and "Split button divider colour in the secondary variant."
### F12 (low, semantic token role): the 24px floor uses an icon-size token and no 44px token is declared

`.atlas-split-button__toggle { min-inline-size: max(var(--_h), var(--atlas-size-icon-lg)); }` holds its
24px floor with `--atlas-size-icon-lg`. The target role exists at the same value: `--atlas-size-target-min`
(1.5rem). Same recurring pattern as show-more F2, footer F2, select F4 and slider F1. Fix: use
`var(--atlas-size-target-min)` in the base rule (no visual change), add `--atlas-size-target-min` to the
spec's `tokens` list, and with F2 add `--atlas-size-tap-target`. Then rebuild so the contract and docs
carry the list.

Status: fixed in 1.78.0 (332a0cad). The toggle floor reads --atlas-size-target-min; the spec token list drops --atlas-size-icon-lg and adds --atlas-size-target-min and --atlas-size-tap-target.
### F13 (low, docs: Do/Don't and usage hints)

`doDont` is two lines each and the four usage hints stop short of the wiring. Fix: extend the Do to "Name
the toggle so it differs from the action, and point its aria-controls at the menu id"; add a Don't "Rely
on data-atlas-remember across page loads, or on it keeping an icon in the action"; usage hints: "The
toggle needs aria-haspopup=\"menu\" and aria-controls=<menu id>; the menu is a .atlas-menu with role=menu,
an id and popover"; "Put type=\"button\" on both buttons unless the action submits a form"; "data-atlas-value
on the action sets the atlas:action value (defaults to its text)"; "data-atlas-align on the menu is
start | center | end (JS defaults to end)".

Status: fixed in 1.78.0 (332a0cad). Do adds the aria-controls point on the toggle name; Don't adds the remember limits; the usage hints cover the toggle wiring, type=button, data-atlas-value on the action and data-atlas-align on the menu.

## Systemic notes from this pass

- Native role rows keyed by role word only (segmented-control F14, select F14, slider F16, split-button
  here): all four split-button native contracts map `group` generically ("Semantics(label: ...) on the
  native widget" in Flutter, "native semantics role plus contentDescription" in Kotlin, "accessibilityL
  abel plus accessibilityRole where a matching role exists" in React Native, "native control role plus
  .accessibilityLabel" in Swift) and map `menu` to PopupMenuButton / DropdownMenu / accessibilityRole
  menu / Menu. None says that a split button on mobile is an action button plus a menu button, or how
  the action/toggle pair is laid out. Add split-button to the per-component override table proposed on
  slider F16.
- `--atlas-size-icon-*` used as a target floor recurs (split-button F12): sweep with the target tokens.
- Component token description/value drift (split-button F11): a sweep of `component-tokens.json`
  descriptions against the CSS rule that actually reads each token would catch "outline" wording and
  tokens whose value equals the adjacent surface.
- The same contract builder constraints noted before apply (plain HTML attribute filter, slider F15); no
  new blocker here: data-variant, data-size and aria-* survive into the contract.

Proof: no build or browser run this pass (the MacBook is not connected since the reinstall, and this
sandbox holds no repository copy; the fixes need `node _core/build.mjs` for atlas.js, the contracts, the
native contracts and the docs). `2d57785` verified this run: workflow run 51709043567, job `ci` success
completed 2026-12-25T02:30:36Z; job `visual` informational failure on Linux fonts only. Findings stay
open until applied, built, proved and their CI is green.
