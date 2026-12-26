# Atlas Design: component review notes (75)

Entry for skeleton (75 of 116, index 71 in the contract order), reviewed 26 Dec 2026 at main `4d41ec9d`
(Atlas 1.113.0) and fixed in the same pass in Atlas Design 1.114.0. The automation state carries cursor 75; next:
skip-link (76 of 116).

## 75. skeleton (reviewed 26 Dec 2026)

Source read at main `4d41ec9d`: spec in `_core/atlas.data.js`, contract `_core/contracts/skeleton.json`, CSS
section 43 in `_core/atlas.css`, no JS enhancer (static placeholders), `_core/component-tokens.json` (`skeleton`:
block bg, block shimmer bg, root gap), the class registry, the four native contracts and the generated docs entry.

Present and correct: the container is `aria-busy` with blocks `aria-hidden`; the blocks hold layout at three
shapes (line, circle, rect) and four widths; the shimmer runs only under `prefers-reduced-motion: no-preference`
and stops to a flat fill; the gap follows density; there is nothing to focus or press.

### F1 (low, component token layer): the shimmer gradient stops read the bare role

The gradient read `--atlas-color-bg-skeleton` for its two outer stops while the block fill token already holds the
same value (`color.bg.skeleton`). The build's one-token-per-value rule forbids a second token for it.

Status: fixed in 1.114.0. Both stops read `var(--atlas-component-skeleton-block-bg)`; no token was added, no
`--atlas-color-*` role is left in the section, and the spec token list is recomputed from the section.

### F2 (low, docs: states): the shimmer state was not listed

`states` held only the static `none` entry and did not describe the shimmer or its reduced-motion fallback.

Status: fixed in 1.114.0. Two states: none (static) and shimmer (moves only when motion is allowed, flat under
reduced motion).

## Systemic notes from this pass

- skeleton is decorative: with no text and no focus, no WCAG criterion was added beyond 2.2.2 and 4.1.3.
- This is the second pass in a row with no new tokens where the right answer was to reuse a token that already
  held the value.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the skeleton route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
