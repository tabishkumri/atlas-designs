# Atlas Design: component review notes (66)

Entry for password-field (66 of 116), reviewed 26 Dec 2026 at main `0022a131` (Atlas 1.104.0) and fixed in the
same pass in Atlas Design 1.105.0. The automation state carries cursor 66; next: popover (67 of 116).

## 66. password-field (reviewed 26 Dec 2026)

Source read at main `0022a131`: spec in `_core/atlas.data.js`, contract `_core/contracts/password-field.json`,
CSS section 14 in `_core/atlas.css`, enhancer `_core/src/*password-field*.js` (adds the toggle when omitted,
toggles type between password and text, keeps the label static and aria-pressed as the state, reverts on
submit), `_core/component-tokens.json` (`password-field`: input bg, input text, toggle text), the class
registry, the four native contracts and the generated docs entry.

Present and correct: native input with a real label; the toggle is a type="button" with a static "Show password"
label and aria-pressed, and the slashed eye gives a state cue that is not colour; paste is never blocked;
autocomplete guidance covers 3.3.8; the input keeps the direction ltr for passwords; readonly, disabled and
invalid states are painted, with the invalid ring inset; aria-busy shows a progress cursor; targets are the
control heights and 44px on coarse pointers; six states were already written in prose.

### F1 (medium, typography): heading-h6 on the input, heading-h5 on the large size

The input took the heading-h6 family, size, weight and leading, and the large size took heading-h5 size and
leading. Same family as text-field, textarea, toggle-button, tag-input, dialog F1, drawer F1, menu F1 and the
rest of this series: an input's text belongs to the body role.

Status: fixed in 1.105.0. The input takes `body-base` (family, size, weight, leading); the large size takes
`body-large` size and leading.

### F2 (medium, component token layer): outlines, fills and the toggle fills read roles

`_core/component-tokens.json` held only the input fill, input text and toggle ink. Read straight from roles: the
outline (`color.border.input`), the placeholder ink (`color.text.placeholder`), the invalid outline and inset
ring (`color.border.danger`), the read-only fill and outline (`color.bg.input-readonly`,
`color.border.default`), the disabled fill and outline (`color.bg.disabled`, `color.border.subtle`), the
disabled ink (`color.text.disabled`, read by the input and the toggle) and the toggle hover and active fills
(`color.action.ghost.bg-hover`, `color.action.ghost.bg-active`).

Status: fixed in 1.105.0. Ten tokens added under `password-field`: `input.border`, `input.placeholder`,
`input.invalid`, `input.readonly-bg`, `input.readonly-border`, `input.disabled-bg`, `input.disabled-border`,
`toggle.bg-hover`, `toggle.bg-active`, `text-disabled`; no `--atlas-color-*` role is left in the section and
the spec token list is recomputed from the section.

## Systemic notes from this pass

- text-field, textarea, password-field and search-field share the field block (section 12) and the same input
typography; after this pass all four inputs read the body role.
- The field block's own state rules are untouched; password-field's input states are local to section 14 and now
  read its tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the password-field route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
