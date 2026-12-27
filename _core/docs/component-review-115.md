# Atlas Design: component review notes (115)

Entry for cta-band (115 of 116, index 111 in the contract order), reviewed 27 Dec 2026 at main `e87f9f14f`
(Atlas 2.53) and fixed in the same pass in Atlas Design 2.54. The automation state carries cursor 115; next:
hero (116 of 116).

## 115. cta-band (reviewed 27 Dec 2026)

Source read at main `e87f9f14f`: spec in `_core/atlas.data.js`, contract `_core/contracts/cta-band.json`, CSS
section 118 in `_core/atlas.css` (1,768 characters), no JS enhancer, `_core/component-tokens.json` (`cta-band`:
root bg, root text, text text), the class registry, the four native contracts and the generated docs entry.

Present and correct: a full-width call-to-action band on the inverse surface with a heading (heading-h2 with
balanced wrapping), one line of text and two actions; the inner row wraps and spans the xl container; content
is capped at the prose measure; the buttons keep their own states; WCAG covered 1.3.1, 1.4.3, 1.4.11, 2.4.3 and
2.5.8.

### F1 (medium, component token layer and typography): the focus ring role read, the title ink read, body text on a heading role

`color.border.focus-on-inverse` was read for the focus ring; the title read `color.text.inverse`; the line of
text set the heading-h5 size and leading (20/28) for body copy.

Status: fixed in 2.54. One token added under `cta-band`: `focus-ring`; the title reads `root-text` (one token per
value); the line of text moves to the body-large size and leading; no `--atlas-color-*` role is left in the
section and the spec token list is recomputed from the section (18).

### F2 (low, docs: states and criteria): one static state, focus criterion missing

`states` held only none. `a11y.wcag` omitted 2.4.7 even though the band draws the inverse focus ring.

Status: fixed in 2.54. The single prose state now names the inverse focus ring; 2.4.7 added.

## Systemic notes from this pass

- Third inverse-surface section in the last four (utility-bar, cta-band); the inverse focus ring token is
  repeated locally per component, as one-token-per-component requires.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the cta-band route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
