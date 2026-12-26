# Atlas Design: component review notes (103)

Entry for prose (103 of 116, index 99 in the contract order), reviewed 27 Dec 2026 at main `a556e03f9`
(Atlas 2.41) and fixed in the same pass in Atlas Design 2.42. The automation state carries cursor 103; next:
quote (104 of 116).

## 103. prose (reviewed 27 Dec 2026)

Source read at main `a556e03f9`: spec in `_core/atlas.data.js`, contract `_core/contracts/prose.json`, CSS
section 73 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`prose`: root bg, root text,
root border), the class registry, the four native contracts and the generated docs entry.

Present and correct: long-form content from plain semantic HTML; the container rhythm lives in the base layer
and this section adds the block elements that only appear in long text; a header and footer take the secondary
ink; a footer gets a rule above; an aside gets padding, a sunken fill and spacing between its children; sections
space their blocks; addresses take their own ink token; links wrap anywhere. WCAG list already covered 1.3.1,
2.4.6, 2.4.10 and 1.4.8.

### F1 (low, component token layer): the header and footer read the secondary ink role

`color.text.secondary` was read straight for the header and footer while the address already used the prose ink
token with the same value.

Status: fixed in 2.42. The header and footer read `root-text` (one token per value); no `--atlas-color-*` role is
left in the section and the spec token list is recomputed from the section. No new token was needed.

### F2 (low, typography and docs: footer leading, states, criteria): footer size with no leading, single static state, one criterion missing

The footer set `body-small` size with no leading, and `states` was the single entry none. `a11y.wcag` omitted
1.4.3 (text contrast).

Status: fixed in 2.42. The footer takes `body-small-leading`; three prose states: none, rhythm, footer; 1.4.3
added.

## Systemic notes from this pass

- prose is a thin section on purpose; most of its typography sits in the base layer and is covered by the base
  audit, not this review.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the prose route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
