# Atlas Design: component review notes (46)

Entry for accordion (46 of 116), reviewed 26 Dec 2026 at main `5d58b2ab` (Atlas 1.84.0) and fixed in the same
pass in Atlas Design 1.85.0. The automation state carries cursor 46; next: the component after accordion in
`_core/contracts/index.json`. `_core/docs/component-review.md` prints the cursor at 46 after the build pass.

## 46. accordion (reviewed 26 Dec 2026)

Source read at main `5d58b2ab`: spec in `_core/atlas.data.js`, contract `_core/contracts/accordion.json`, CSS
section 45 in `_core/atlas.css`, JS enhancer `_core/src/035-accordion.js` (an `enhancer` that adds keyboard
movement between summaries and emits `atlas:toggle`), `_core/component-tokens.json` (`accordion`, 3 tokens), the
class registry, the four native contracts, and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and two examples exist; the spec token list equals the tokens section 45 reads; no raw colours,
no `!important`; the focus ring sits inside the clipped container; the chevron transition respects reduced
motion through the height-animation block and the glyph itself is instant; the enhancer listens with a disposer
and tears down.

### F1 (medium, component token layer): only three tokens existed, so hover, divider and panel ink bypassed the layer

`_core/component-tokens.json` held `root.bg`, `root.text` and `root.border`. The summary hover fill
(`color.bg.hover`), the divider between items (`color.border.default`, the same role as the root outline) and the panel text
(`color.text.secondary`) were drawn straight from semantic roles, so the core contract's 3-token list and the
four native contracts exposed none of the hover and panel colours and overriding component tokens could not restyle them. Same as
time-picker F5, textarea F5, text-field F5, tag-input F5, toggle-button F2 and switch F4.

Status: fixed in 1.85.0. Two tokens added under `accordion` (five in all): `summary.bg-hover` and `panel.text`; the divider reads the root
outline token because the build keeps one token per value in a component. The CSS reads them and the spec token
list is recomputed from the section.

### F2 (medium, visual affordance in RTL): the chevron was drawn with a logical border and mirrored in right-to-left pages

`.atlas-accordion__summary::after` drew the chevron from `border-inline-end` and `border-block-end` on an 8px box
rotated 45 degrees. In right-to-left pages the inline-end border is the left edge, so the corner and the rotation
gave a mirrored, tilted chevron. Same family as toggle-button F3 (the check glyph) and the field-family icon
notes.

Status: fixed in 1.85.0. The chevron is a clipped shape (`background: currentColor` and a `clip-path` polygon on
the same 8px box, the approach the button and checkbox glyphs use), so it points down in both directions and in
forced colors; the open rule turns it 180 degrees instead of the old 225-degree rotation and the optical margin
hacks are gone. The two optical-offset tokens leave the spec list.

### F3 (low, docs: states): one raw selector and two styled states missing

`states` printed the bare selector `details[open]` and left out the hover fill and the inset focus ring, so the
docs and contracts never described them.

Status: fixed in 1.85.0. Four states in prose: closed, open, hover, focus.

### F4 (low, accessibility metadata): the WCAG list and the target note were thin

`a11y.wcag` listed 1.4.11, 2.1.1, 2.4.6 and 4.1.2 and omitted 1.4.3 (text contrast), 2.4.7 (focus visible) and
2.5.8 (target size minimum) although the component paints all three; `minTarget` said "summary height >= 44px
at lg density", which misreads the role it uses.

Status: fixed in 1.85.0. The list gains 1.4.3, 2.4.7 and 2.5.8; the target note says the summary row is at
least 48px tall (the large control height); the notes cover the native announcement, headings in summaries,
the exclusive group, the direction-neutral glyph and the arrow-key convenience.

### F5 (low, keyboard docs): Tab was missing and the wrapping was undocumented

The keyboard table listed Enter/Space, the arrows and Home/End only; the enhancer wraps from the last summary
to the first, which the table never said, and Tab (which visits every summary natively) was absent.

Status: fixed in 1.85.0. The table adds the Tab row and says the arrows wrap at the ends.

### F6 (low, docs: guidance and examples): thin Do's, Don'ts and hints; no heading-in-summary example

`doDont` was two lines each, `ai.usageHints` one line, and neither example put a heading inside a summary
although the anatomy allows `h3` there and the notes recommend it for the document outline.

Status: fixed in 1.85.0. Do's and Don'ts cover the exclusive name, headings and outline, starting open, what
belongs in panels, hiding required fields, nesting, interactive content in a summary and relying on the
chevron; the usage hints name the enhancer's keys and event; a new example puts `h3` titles and a rich panel
(list) inside summaries.

## Systemic notes from this pass

- Direction-neutral glyphs: accordion F2 joins toggle-button F3 and checkbox; all three now use clip-path shapes
  rather than rotated logical borders.
- Component token layer: accordion F1 joins the other components whose states moved onto component tokens.
- The enhancer is additive only (arrow keys and the event) and needs no ARIA: the native details/summary pair
  carries the state.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the accordion route and
the seven-width Firefox smoke on the Mac; the CI run on the release commit is green.
