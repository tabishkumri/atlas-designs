# Atlas Design: component review notes (56)

Entry for disclosure (56 of 116), reviewed 26 Dec 2026 at main `8afb019b` (Atlas 1.94.0) and fixed in the same
pass in Atlas Design 1.95.0. The automation state carries cursor 56; next: drawer (57 of 116).

## 56. disclosure (reviewed 26 Dec 2026)

Source read at main `8afb019b`: spec in `_core/atlas.data.js`, contract `_core/contracts/disclosure.json`, CSS
section 46 in `_core/atlas.css`, JS enhancer `_core/src/*disclosure*.js` (the button form keeps
`aria-expanded` in step with the controlled region), `_core/component-tokens.json` (`disclosure`, 3 tokens), the
class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; details and the button form render the same; the chevron turns with
`--_dir` so it mirrors in right-to-left pages; the target is 24px and 44px on coarse pointers; the label does
not change with state; `hidden="until-found"` is documented and shown.

### F1 (low, component token layer): the hover ink bypassed the layer

`_core/component-tokens.json` held the root ink, the summary link ink and the content ink. The hover ink
(`color.text.link-hover`) was read straight from a semantic role.

Status: fixed in 1.95.0. One token added under `disclosure`: `summary.hover`; the CSS reads it and the spec token
list is recomputed from the section.

### F2 (low, docs: states): one raw selector

`states` printed `details[open] | [aria-expanded=true]` only and left out the hover and focus the section
paints.

Status: fixed in 1.95.0. Three states in prose: open, hover, focus.

### F3 (low, accessibility metadata and docs): contrast criteria missing; thin guidance

`a11y.wcag` listed 2.1.1, 2.5.8 and 4.1.2 and omitted 1.4.3 (text contrast) and 2.4.7 (focus visible);
`a11y.aria` did not name `hidden`; the notes were two lines and the hints one line.

Status: fixed in 1.95.0. The list gains 1.4.3 and 2.4.7; the aria list names `hidden`; the notes, Do's,
Don'ts, usage hints and common mistakes are expanded.

## Systemic notes from this pass

- disclosure is the lightest pass: the chevron, focus, target size and details/button parity were already
  right; only the hover ink and the docs were behind.
- Component token layer: with disclosure F1 every component reviewed in this stretch draws its own states
  through component tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the disclosure route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
