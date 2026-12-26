# Atlas Design: component review notes (88)

Entry for avatar-group (88 of 116, index 84 in the contract order), reviewed 27 Dec 2026 at main `951610f3`
(Atlas 2.26) and fixed in the same pass in Atlas Design 2.27. The automation state carries cursor 88; next:
badge (89 of 116).

## 88. avatar-group (reviewed 27 Dec 2026)

Source read at main `951610f3`: spec in `_core/atlas.data.js`, contract `_core/contracts/avatar-group.json`, CSS
section 89 in `_core/atlas.css`, the enhancer (applies data-max, hides extras, writes the overflow count with a
visually hidden noun), `_core/component-tokens.json` (`avatar-group`: root margin), the class registry, the four
native contracts and the generated docs entry.

Present and correct: the stack and its overflow count live in the avatar section and are extended, not
redefined, here; one data-size on the group sizes every avatar and the count together; overlap is a share of the
avatar size so the stack scales with size; hidden extras leave layout and the accessibility tree; the count is
real text with a visually hidden noun and stays "+3" in right-to-left text through direction and isolate; no raw
colour role is read.

### F1 (medium, typography): heading sizes on the overflow count

The lg and xl sizes set the count at `heading-h6` and `heading-h5` sizes with no leading (the count kept the
body-small leading from the avatar section), and the sm size set a size with no leading.

Status: fixed in 2.27. lg takes `body-base` size and leading, xl takes `body-large`, sm adds the `body-small`
leading.

### F2 (low, docs: states and criteria): selector-only state, one criterion missing

`states` was the single entry `overflow` with "data-max with more members than the limit", and left out sizes and
overlap. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 2.27. Three prose states: overflow, sizes, overlap; the list gains 1.4.3.

## Systemic notes from this pass

- The group styling split between the avatar and avatar-group sections was checked as planned in entry 87: the
  stack and count live with avatar, sizing and overflow with avatar-group, and the split reads cleanly. No move
  needed.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the avatar-group route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
