# Atlas Design: component review notes (98)

Entry for figure (98 of 116, index 94 in the contract order), reviewed 27 Dec 2026 at main `7c9f8ae3`
(Atlas 2.36) and fixed in the same pass in Atlas Design 2.37. The automation state carries cursor 98; next:
kbd (99 of 116).

## 98. figure (reviewed 27 Dec 2026)

Source read at main `7c9f8ae3`: spec in `_core/atlas.data.js`, contract `_core/contracts/figure.json`, CSS
section 67 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`figure`: media bg, media border,
caption text), the class registry, the four native contracts and the generated docs entry.

Present and correct: figure with figcaption; alt text required (empty only when decorative); media box with
overflow clipped and a fixed radius; img, video, svg and iframe fill the box with cover, or contain with
data-fit; four named ratios; bordered option; captions use the label-medium role and the caption ink token. No
CSS change was needed.

### F1 (low, docs: states): single static state

`states` was one entry, none, and left out ratio, fit and bordered.

Status: fixed in 2.37. Four prose states: none, ratio, fit, bordered.

### F2 (low, docs: criteria): two criteria missing

`a11y.wcag` omitted 1.3.1 (info and relationships for the caption pairing) and 1.4.3 (text contrast).

Status: fixed in 2.37. Both added.

## Systemic notes from this pass

- figure and empty-state are the two lightest sections left in this stretch; empty-state had two role reads,
  figure none.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the figure route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
