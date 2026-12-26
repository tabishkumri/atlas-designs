# Atlas Design: component review notes (83)

Entry for toolbar (83 of 116, index 79 in the contract order), reviewed 26 Dec 2026 at main `244f8ecf`
(Atlas 1.121.0) and fixed in the same pass in Atlas Design 1.122.0. The automation state carries cursor 83; next:
tooltip (84 of 116).

## 83. toolbar (reviewed 26 Dec 2026)

Source read at main `244f8ecf`: spec in `_core/atlas.data.js`, contract `_core/contracts/toolbar.json`, CSS
section 54 in `_core/atlas.css`, the enhancer (one tab stop, arrow keys move inside, vertical orientation),
`_core/component-tokens.json` (`toolbar`: root bg, root text, root border), the class registry, the four native
contracts and the generated docs entry.

Present and correct: an APG toolbar for three or more related controls; a group and separator structure;
vertical orientation stacks the groups and turns separators into rules; sticky mode stays at the block end with
its source order intact; plain toolbar buttons have 24px minimum targets and 44px on coarse pointers; Atlas
buttons inside keep their own styles.

### F1 (medium, docs accuracy): the description carried a truncated phrase

The description read "arrow keys move, -aware, horizontal or vertical": the word before the dash was missing.

Status: fixed in 1.122.0. The description now says "right-to-left aware".

### F2 (medium, component token layer): role colours on the lift, separator and button states

`_core/component-tokens.json` held the toolbar fill, ink and border. Read straight from roles: the sticky lift
(`elevation.2`), the separator line (`color.border.default`, the root border value), the button ink
(`color.action.ghost.text`), the hover and active fills (`color.action.ghost.bg-hover`, `.bg-active`), the
toggled fill and ink and outline (`color.bg.selected`, `color.text.primary`, `color.action.primary.bg`) and the
disabled ink (`color.text.disabled`).

Status: fixed in 1.122.0. Seven tokens added under `toolbar`: `shadow` (type shadow, `{elevation.2}`),
`button.text`, `button.bg-hover`, `button.bg-active`, `button.bg-pressed`, `button.border-pressed`,
`button.text-disabled`; the separator and toggled ink read `root-border` and `root-text` (one token per value);
no `--atlas-color-*` or elevation token is left in the section and the spec token list is recomputed from the
section.

### F3 (low, docs: states and criteria): selector-only state names, two criteria missing

`states` led with the selector strings `[aria-pressed=true]` and `[aria-disabled=true]`, and left out hover,
pressed fill and orientation. `a11y.wcag` omitted 1.4.3 and 1.4.11.

Status: fixed in 1.122.0. Five prose states: pressed, disabled, hover and pressed, sticky at the block end,
orientation; the list gains 1.4.3 and 1.4.11.

## Systemic notes from this pass

- The description line is data agents and the docs both read; a clipped phrase is a real finding and is fixed
  here rather than left.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the toolbar route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
