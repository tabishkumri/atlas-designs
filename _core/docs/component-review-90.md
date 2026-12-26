# Atlas Design: component review notes (90)

Entry for card (90 of 116, index 86 in the contract order), reviewed 27 Dec 2026 at main `61b93898`
(Atlas 2.28) and fixed in the same pass in Atlas Design 2.29. The automation state carries cursor 90; next:
carousel (91 of 116).

## 90. card (reviewed 27 Dec 2026)

Source read at main `61b93898`: spec in `_core/atlas.data.js`, contract `_core/contracts/card.json`, CSS section
59 in `_core/atlas.css` (7602 characters), the enhancer that binds the stretched target when `data-interactive`
is set, `_core/component-tokens.json` (`card`: surface bg, border, elevation, hover bg, inverse bg and text,
accent bg and border), the class registry, the four native contracts and the generated docs entry.

Present and correct: a single primary action through a stretched link on the title link only, with the card kept
as an article so the real control keeps focus and its name; the action row stays above the stretched link; the
focus ring is drawn on the card and the control keeps a transparent outline; hover lifts 2px only when motion
is allowed; horizontal orientation stacks below the sm breakpoint; reduced motion respected; the title,
subtitle, meta and body use roles.

### F1 (medium, component token layer): ten role reads on the base, raised, filled, ghost and inverse rules

Read straight from roles: `color.border.default` (base and ghost outline), `color.text.primary` (card and title
ink), `color.bg.surface-raised` (raised fill), `color.bg.surface-sunken` (filled fill and media well),
`color.text.secondary` (subtitle, meta, body), `color.border.focus` (interactive ring),
`color.border.inverse` (inverse outline), `color.text.inverse-secondary` (inverse subtitle, meta, body),
`color.bg.inverse-subtle` (inverse hover fill) and `color.border.focus-on-inverse` (inverse ring).

Status: fixed in 2.29. Ten tokens added under `card`: `border`, `text`, `raised-bg`, `filled-bg`,
`text-secondary`, `focus-ring`, `inverse-border`, `inverse-text-secondary`, `inverse-hover-bg`,
`focus-ring-inverse`; no `--atlas-color-*` role is left in the section and the spec token list is recomputed
from the section.

### F2 (low, docs: states and criteria): selector-style state text, one criterion missing

`states` described hover, focus and interactive with selector fragments and left out variants, padding and
orientation. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 2.29. Five prose states: variants, padding and orientation, interactive, hover, focus-visible;
the list gains 1.4.3.

## Systemic notes from this pass

- card and tour both style dark/inverse surfaces; the inverse pairs now sit on card tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the card route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
