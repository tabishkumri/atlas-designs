# Atlas Design: component review notes (87)

Entry for avatar (87 of 116, index 83 in the contract order), reviewed 27 Dec 2026 at main `606e7257`
(Atlas 2.25) and fixed in the same pass in Atlas Design 2.26. The automation state carries cursor 87; next:
avatar-group (88 of 116).

## 87. avatar (reviewed 27 Dec 2026)

Source read at main `606e7257`: spec in `_core/atlas.data.js`, contract `_core/contracts/avatar.json`, CSS
section 58 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`avatar`: root bg, root text, root
border), the class registry, the four native contracts and the generated docs entry.

Present and correct: an image or initials, initials aria-hidden because the adjacent name is the text; four
sizes and two shapes; the image covers the square with object-fit; the group overlaps by 4px with a ring that
separates each avatar; the overflow count is real text with tabular numerals; the initials scale with the square
and never drop below the small body size.

### F1 (medium, typography): display-large leading on initials and on the overflow count

The initials kept the display-large leading on a font size that scales with the square, and the overflow count
set a body-small size with the display-large leading.

Status: fixed in 2.26. The initials drop the line-height (the grid centres them); the overflow count takes
`body-small-leading`.

### F2 (low, component token layer): the group ring, count fill and count ink read roles

`_core/component-tokens.json` held the avatar fill, ink and border. The group ring and count ring read
`color.bg.surface`, the count fill read `color.bg.surface-sunken`, and the count ink read `color.text.primary`
(the avatar ink value).

Status: fixed in 2.26. Two tokens added under `avatar`: `group-border`, `more-bg`; the count ink reads
`root-text` (one token per value); no `--atlas-color-*` role is left in the section and the spec token list is
recomputed from the section. The states read as prose: static, sizes and shapes, group.

## Systemic notes from this pass

- avatar carries part of the avatar-group styling in its own section; the avatar-group review next will check
  whether the group tokens belong with it.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the avatar route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
