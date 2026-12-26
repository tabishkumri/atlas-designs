# Atlas Design: component review notes (95)

Entry for description-list (95 of 116, index 91 in the contract order), reviewed 27 Dec 2026 at main `f26990ef`
(Atlas 2.33) and fixed in the same pass in Atlas Design 2.34. The automation state carries cursor 95; next:
divider (96 of 116).

## 95. description-list (reviewed 27 Dec 2026)

Source read at main `f26990ef`: spec in `_core/atlas.data.js`, contract `_core/contracts/description-list.json`,
CSS section 63 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`description-list`: term
text, desc text, group border), the class registry, the four native contracts and the generated docs entry.

Present and correct: a dl with div groups of dt and dd; a named container so the layout follows its own width
rather than the viewport; wide side-by-side layout with a stable term column; stacked fallback when narrow;
data-divided rules; terms use the body-small role and the component's own tokens. No CSS change was needed; the
section reads only its three component tokens and typography roles.

### F1 (low, docs: states): single static state

`states` was one entry, none, and did not describe the wide, narrow or divided layout.

Status: fixed in 2.34. Four prose states: none, wide, narrow, divided.

### F2 (low, docs: criteria): text contrast criterion missing

`a11y.wcag` listed only 1.3.1 and omitted 1.4.3 (text contrast).

Status: fixed in 2.34. 1.4.3 added.

## Systemic notes from this pass

- After the heavy token passes (badge 13, data-grid 14) description-list was already clean on tokens; its gap
  was documentation only.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the description-list
route and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
