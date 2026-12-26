# Atlas Design: component review notes (52)

Entry for breadcrumb (52 of 116), reviewed 26 Dec 2026 at main `229ecd36` (Atlas 1.90.0) and fixed in the same
pass in Atlas Design 1.91.0. The automation state carries cursor 52; next: command-palette (53 of 116).

## 52. breadcrumb (reviewed 26 Dec 2026)

Source read at main `229ecd36`: spec in `_core/atlas.data.js`, contract `_core/contracts/breadcrumb.json`, CSS
section 47 in `_core/atlas.css`, no enhancer (a static trail), `_core/component-tokens.json` (`breadcrumb`, 3
tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, core and four native contracts, class registry, docs entry, keyboard
table and two examples exist; the nav carries an aria-label; the list wraps on narrow screens; the separator
is drawn in CSS (not typed) and turns with `--_dir` for right-to-left pages; the current page takes the
primary ink and pointer-events none; the link target is 24px and 44px on coarse pointers; the spec token list
equals the tokens the section reads.

### F1 (medium, component token layer): one stroke of the separator read a raw role while the other read the token

`item.border` already held `{color.text.secondary}` for the separator, but only the inline stroke used it; the
block stroke read `var(--atlas-color-text-secondary)` directly, so the same decorative glyph took two paths and
the raw role stayed in the spec token list.

Status: fixed in 1.91.0. Both strokes read `--atlas-component-breadcrumb-item-border` and the raw role leaves
the section; the spec token list drops from 12 to 11.

### F2 (low, docs: states): one raw selector and two missing states

`states` printed `[aria-current=page]` only and did not say what the current state does or that the list wraps.

Status: fixed in 1.91.0. Three states in prose: current (primary ink, no underline, pointer-events off),
focus (shared ring on a link), wrap (second line on narrow screens, separator stays with its item).

### F3 (low, accessibility metadata): contrast and focus criteria missing

`a11y.wcag` listed 1.3.1, 1.4.1, 2.1.1, 2.4.8 and 2.5.8 and omitted 1.4.3 (text contrast) and 2.4.7 (focus
visible). The notes were two lines and did not say what names the nav or that the last item is the current page.

Status: fixed in 1.91.0. The list gains 1.4.3 and 2.4.7; the notes cover the aria-label, the current page and
the target height.

### F4 (low, docs: guidance): thin Do's, Don'ts and hints; Tab missing from the keyboard table

`doDont` was two lines each, `ai.usageHints` two, `commonMistakes` one, and the keyboard table listed Enter only.

Status: fixed in 1.91.0. Do's and Don'ts add the wrapping label, the aria-label and the non-clickable current
item; the hints give the markup; common mistakes add the missing aria-current and aria-label; the keyboard
table adds Tab.

## Systemic notes from this pass

- The separator glyph is a rotated border corner like the old accordion chevron, but it is direction-aware
  through `--_dir`; when the chevron clip-path approach is revisited, breadcrumb is the place to check.
- Component token layer: breadcrumb F1 is the smallest form of the same finding as the larger components: one
  decorative element still reading a raw role.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the breadcrumb route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
