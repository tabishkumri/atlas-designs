# Atlas Design: component review notes (84)

Entry for tooltip (84 of 116, index 80 in the contract order), reviewed 26 Dec 2026 at main `e71b0bd9`
(Atlas 1.122.0) and fixed in the same pass in Atlas Design 1.123.0. The automation state carries cursor 84; next:
tour (85 of 116).

## 84. tooltip (reviewed 26 Dec 2026)

Source read at main `e71b0bd9`: spec in `_core/atlas.data.js`, contract `_core/contracts/tooltip.json`, CSS
section 35 in `_core/atlas.css`, the enhancer (opens on hover and focus, positions the bubble, sets data-placed,
aria-describedby), `_core/component-tokens.json` (`tooltip`: surface bg, surface text), the class registry, the
four native contracts and the generated docs entry.

Present and correct: short text only, no interactive content; the inverse surface for contrast on any background;
the bubble is a popover in the top layer; anchor positioning with flip fallbacks where supported and a placed
flag so it never flashes at the wrong spot; fade only when motion is allowed; a no-popover fallback; the section
reads only its two surface tokens, no raw roles.

### F1 (low, docs: states): selector-only state

`states` was the single entry `open` with `:popover-open`, and left out placed, anchor positioning, motion and
the fallback.

Status: fixed in 1.123.0. Five prose states: open, placed, anchor positioning, motion, fallback.

### F2 (low, accessibility metadata): two criteria missing

`a11y.wcag` listed 1.3.1, 1.4.13, 2.1.1 and 4.1.2 but not 1.4.3 (text contrast) or 2.4.7 (focus visible).

Status: fixed in 1.123.0. The list gains 1.4.3 and 2.4.7.

## Systemic notes from this pass

- The stylesheet was already clean; this pass is spec and docs only, same shape as spinner.
- The tooltip has no shadow token; it rides the inverse surface. Fine, since its contrast does the work.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the tooltip route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
