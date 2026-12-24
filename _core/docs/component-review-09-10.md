# Atlas Design: component review notes (9-10)

Entries for button (9 of 116) and button-group (10 of 116), reviewed 24 Dec 2026 at Atlas 1.66.0, main `eb5672c`. These are the entries to append to `_core/docs/component-review.md` before its `## Reviewed` list. The cursor in `_core/docs/component-review.md` still reads 8 of 116, next button; move it to 10 of 116, next: calendar (11 of 116), when these are merged.

## 9. button (reviewed 24 Dec 2026)

Source read at main `eb5672c` (Atlas 1.66.0): contract `_core/contracts/button.json`, CSS section 8 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/button.json`).

Present and correct: HTML examples (nine: canonical, variants, sizes, with icon, states, hover/active/focus, form actions, inverse band, appearance and tone), CSS section 8, no JS enhancer (matches the spec's `jsEnhancer: null` and `js: "none"`), contract, docs, class registry, and the spec's token list matches section 8. Native keyboard (Enter/Space activates), focus ring on `:focus-visible` with the focus token (inverse variants switch to the inverse focus token), coarse-pointer rule raises all looks to 44px via `--atlas-size-tap-target` (the link look excepted, F1). Contrast: the fill/text pairs are covered by the build's contrast matrix (the appearance and tone pairs were added in 1.56.0), no raw colours in section 8. Do's and Don'ts are accurate apart from the anchor exception in F2; nothing to remove beyond F4/F7.

### F1 (medium, accessibility): the link variant overrides the coarse-pointer 44px target

`.atlas-button[data-variant="link"] { min-block-size: var(--atlas-size-icon-lg); }` (specificity 0,2,0) sits after the `@media (pointer: coarse) { .atlas-button { min-block-size: max(var(--_h), var(--atlas-size-tap-target)); } }` rule (0,1,0), so the link-style button stays at 24px on touch, against `minTarget` "24px (44px on coarse pointers)". It also holds the 24px floor with the icon size role instead of the pointer-target role. Fix in section 8:

```css
.atlas-button[data-variant="link"] { ... min-block-size: var(--atlas-size-target-min); ... }
@media (pointer: coarse) {
  .atlas-button[data-variant="link"] { min-block-size: var(--atlas-size-tap-target); }
}
```

In the spec's `tokens` list replace `--atlas-size-icon-lg` with `--atlas-size-target-min` (`--atlas-size-tap-target` is already listed).

### F2 (medium, contract and examples): the anchor root contradicts the spec, the a11y note and the Don't

The contract's root `el` is `["a", "button"]` and four examples in other components put `<a class="atlas-button" href>`: hover-card's footer "Open team", card's footer "Download report", and empty-state's "Create invoice" and "Connect an account". The spec's anatomy `el` is `button`, its `native` is `button (type=button, submit, reset)`, its a11y note says "Always set type.", its Don't says "Use a link styled as a button for actions", and the contract's own `type` prop is required for `button` roots only, so an anchor is documented nowhere and has no type or keyboard rule. Fix, choose one rule and apply it everywhere:

- Recommended: make the button a `<button>` only. Change those four examples to `<button type="button" class="atlas-button" ...>` (or the link component when the intent is navigation), which also returns the contract's root `el` to `["button"]` on rebuild.
- Or, if anchors are wanted for navigation destinations: add `a` to `anatomy`/`native`, state in `a11y.notes` that an anchor styled as a button must carry `href` and takes no `type` (Enter activates, Space does not), and rewrite the Don't to name actions only.

### F3 (medium, native contracts): "Always set type." copied into the four native contracts

The a11y note "Always set type." is in the spec and generated verbatim into the flutter, kotlin, react-native and swift contracts (confirmed in `_external/platforms/flutter/contracts/button.json`), where there is no HTML `type` attribute. Fix: in `_core/platforms-native.mjs`, drop HTML-only notes from the native button's `a11y.notes` (keep "aria-busy keeps focus…" and the inverse focus note), then rebuild the four contracts.

### F4 (low, CSS and component tokens): neutral solid active reuses the hover token, and the sm rule repeats the base size

- `.atlas-button[data-appearance="solid"][data-tone="neutral"] { --_bg-active: var(--atlas-component-button-neutral-solid-bg-hover); }` — active and hover are the same fill while danger has its own `danger-solid-bg-active`. Fix: add `neutral-solid-bg-active` under `button` in `_core/component-tokens.json` mapped to the matching active semantic role (the inverse/active surface role, alongside `neutral-solid-bg` → `color.bg.inverse` and `neutral-solid-bg-hover` → `color.bg.inverse-subtle`), use it in section 8 and add it to the spec's `tokens` list; rebuild.
- `.atlas-button[data-size="sm"] { --_h: var(--atlas-size-control-sm); font-size: var(--atlas-typography-body-small-size); }` repeats the `font-size` the base `.atlas-button` already sets. Fix: drop the `font-size` from the sm rule and keep `--_h`.

### F5 (medium, contract): the prop list carries dead demo hooks from other components

`_core/contracts/button.json` (and the four native contracts) list `data-pc-set` (a progress-circle example script hook) and eight `data-atlas-*` hooks that belong to other components: `data-atlas-close` (dialog), `data-atlas-copy-button`, `data-atlas-copy-text`, `data-atlas-label-copied`, `data-atlas-label-announce-copied` (copy-button), `data-atlas-initial-focus`, `data-atlas-sheet` (bottom-sheet), `data-atlas-tour-start` (tour). None is part of the button API; the contract generator is harvesting every `data-*` attribute from button examples across all components. Fix: in the contract prop scan in `_core/build.mjs`, exclude `data-atlas-*` and `data-pc-*` hooks (or scan only this component's own examples/slots), then rebuild the core and four native contracts.

### F6 (low, component token docs): neutral and danger solid descriptions are identical across parts and states

In `_core/component-tokens.json`, all three `button.neutral-solid-*` tokens read "Button neutral solid appearance." and all four `button.danger-solid-*` read "Button danger solid appearance.". Fix: `neutral-solid-bg` "Button neutral solid fill.", `neutral-solid-bg-hover` "… fill on hover.", `neutral-solid-bg-active` "… fill on active (pressed).", `neutral-solid-text` "Button neutral solid label."; `danger-solid-bg` "Button danger solid fill.", `danger-solid-bg-hover` "… fill on hover.", `danger-solid-bg-active` "… fill on active (pressed).", `danger-solid-text` "Button danger solid label."

### F7 (low, docs typo): "Recipienty name"

The "Form actions: submit, reset and a hidden value" example labels its field "Recipienty name". Fix in `examples[6].html` of the button spec in `_core/atlas.data.js`: "Recipient name", then rebuild.

### F8 (low, contract and a11y docs): aria hooks are in the contract but undocumented, and aria-haspopup only allows menu

The spec's `a11y.aria` lists only `aria-busy`, `aria-disabled` and `aria-label`, while the contract props also carry `aria-controls`, `aria-describedby`, `aria-expanded` and `aria-haspopup`. `aria-haspopup`'s enum is `["menu"]` only, though a button can open a dialog or listbox. Fix: add `aria-controls`, `aria-describedby`, `aria-expanded`, `aria-haspopup` to `a11y.aria`; widen `aria-haspopup` values to `menu`, `listbox`, `tree`, `grid`, `dialog`; add a note: "When a button opens a menu, dialog or listbox, set aria-haspopup, aria-expanded and aria-controls, and keep aria-expanded in step with the popup". Rebuild.

## 10. button-group (reviewed 24 Dec 2026)

Source read at main `eb5672c` (Atlas 1.66.0): contract `_core/contracts/button-group.json`, CSS section 10 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/component-tokens.json`, and the native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/button-group.json`; flutter read).

Present and correct: eight HTML examples (canonical separate, separate, attached, attached toggles, vertical attached, aligned end full width, disabled and loading members, hover/active/focus), CSS section 10, no JS enhancer (matches `jsEnhancer: null` and `js: "none"`), contract, docs, class registry, and the spec's token list matches section 10 exactly (`--atlas-component-button-group-root-gap` → `density.gap-control`, plus `--atlas-border-default`, `--atlas-layer-base`, `--atlas-radius-control`); the component token's description is accurate, no raw colours. Native keyboard (Tab moves through each button; no roving, matching "not a toolbar"), focus ring from the buttons inside, target size met by the buttons inside (button and toggle-button raise to 44px through their own `@media (pointer: coarse)` rules), logical corner properties so the attached radii mirror in RTL, Do's and Don'ts accurate and lean (tightened in G5); nothing to remove.

### G1 (medium, contract and accessibility): the group's name is documented as coming from text, and aria-labelledby is missing

The contract (and the four native contracts) sets `a11y.name.from` to `["text"]`, copied from the button pattern. `role="group"` takes no name from its contents; a group is named only by `aria-label` or `aria-labelledby`, which the spec's `a11y.aria` lists. The contract props carry `aria-label` only, not `aria-labelledby`. Fix: in the contract generator, set the group's `a11y.name.from` to `["aria-label", "aria-labelledby"]` and add `aria-labelledby` as a string prop, then rebuild the core and four native contracts (the native contracts map aria-labelledby to their label semantics too).

### G2 (medium, contract consistency): the required button slot is missing from the contract

The spec anatomy lists two required parts: `root` and `button` (`.atlas-button`, `required: true`), and the generated docs print `.atlas-button` as required, but `_core/contracts/button-group.json` (and the native contracts) has only `root` in `slots`. Cause: `.atlas-button` is the button component's root, so the slot scan in `_core/validate.mjs` treats it as a nested component and skips it (the same root cause as datetime F1 and affix F4). Fix with the datetime F1 change (count a nested component root that carries one of this contract's slot classes, without descending into it), then rebuild; the contract then carries the button slot as required.

### G3 (medium, CSS stacking): the attached hover/focus/pressed lift does not lift earlier members

`.atlas-button-group[data-attached] > :where(:hover, :focus-visible, [aria-pressed="true"]) { z-index: var(--atlas-layer-base); }` and `--atlas-layer-base` is `--atlas-p-z-0`, i.e. 0. The buttons are `position: relative` with `z-index: auto`; a positioned `z-index: 0` sibling paints in the same layer in tree order, so a hovered or focused first or middle member still paints under the next member, whose negative margin overlaps its border. Only the last child shows its whole border. Fix in section 10:

```css
.atlas-button-group[data-attached] > :where(:hover, :focus-visible, [aria-pressed="true"]) { z-index: calc(var(--atlas-layer-base) + 1); }
```

(the pattern the floating label and the table sticky corner already use; `--atlas-layer-base` stays in the token list). The same rule is in `.atlas-split-button` (section for split-button, 38 of 116) and should get the same fix when that component is reviewed.

### G4 (low, docs wording): state lines read like broken selectors

`states[].how` is `data-attached: :hover on a child lifts it above its neighbours`, `data-attached: :focus-visible on a child` and `data-attached: [aria-pressed="true"] on a child`, which the docs and both contract levels print as selectors. Rewrite to the load-more convention (show-more F4):

- `attached hover`: `with data-attached, hovering a member lifts it above its neighbours so its full border shows`
- `attached focus`: `with data-attached, keyboard focus on a member lifts it the same way`
- `attached pressed`: `with data-attached, a pressed toggle member ([aria-pressed="true"]) stays lifted`

This also clears the prose out of the contract's `states.*.selector` fields.

### G5 (low, docs and usage): thin Do/Don't and no hint for what each variant does

"Do: Label the group" does not say with what, and the Don't "Use role=toolbar without roving tabindex" does not say what toolbar needs. The variants line only says "data-attached joins borders". Fix in the spec and rebuild:

- Do: "Label the group with aria-label or aria-labelledby" (replaces "Label the group").
- Don't: "Use role=toolbar unless you implement arrow-key roving with one tab stop" (replaces the current wording); add "Use data-attached for a long row on a narrow screen: attached never wraps and the row overflows".
- usageHint: `data-attached joins the borders and stops wrapping; data-orientation=vertical stacks the members; data-align=end pushes them to the inline end; data-block stretches the members across the container.`
