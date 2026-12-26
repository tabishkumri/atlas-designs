# Atlas Design: component review notes (102)

Entry for page-header (102 of 116, index 98 in the contract order), reviewed 27 Dec 2026 at main `5674a2bd`
(Atlas 2.40) and fixed in the same pass in Atlas Design 2.41. The automation state carries cursor 102; next:
prose (103 of 116).

## 102. page-header (reviewed 27 Dec 2026)

Source read at main `5674a2bd`: spec in `_core/atlas.data.js`, contract `_core/contracts/page-header.json`, CSS
section 72 in `_core/atlas.css` (a pattern layer), no JS enhancer, `_core/component-tokens.json` (`page-header`:
root border, breadcrumb text, eyebrow text), the class registry, the four native contracts and the generated docs
entry.

Present and correct: a header inside main carrying the breadcrumb, an optional overline eyebrow, one h1, a
description capped at the prose measure and actions; a display size for marketing pages; borderless option; a
named container moves the actions to a second column from 40rem; the title balances and breaks long words; the
eyebrow uses the overline role; the action link keeps a 32px minimum height.

### F1 (medium, component token layer): two role reads on the title and the description

`color.text.primary` was read straight for the title and `color.text.secondary` for the description.

Status: fixed in 2.41. One token added under `page-header`: `title-text`; the description reads the existing
`breadcrumb-text` token (one token per value); no `--atlas-color-*` role is left in the section and the spec
token list is recomputed from the section.

### F2 (low, typography and docs: breadcrumb leading, states, criteria): breadcrumb size with no leading, single static state, one criterion missing

The breadcrumb set `body-small` size with no leading, and `states` was the single entry none. `a11y.wcag`
omitted 1.4.3 (text contrast).

Status: fixed in 2.41. The breadcrumb takes `body-small-leading`; four prose states: none, size, borderless,
action placement; 1.4.3 added.

## Systemic notes from this pass

- page-header is the first pattern-layer section reviewed in this stretch; its tokens follow the same
  component-token rules as the component sections.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the page-header route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
