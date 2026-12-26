# Atlas Design: component review notes (65)

Entry for pagination (65 of 116), reviewed 26 Dec 2026 at main `3f6f3f4a` (Atlas 1.103.0) and fixed in the same
pass in Atlas Design 1.104.0. The automation state carries cursor 65; next: password-field (66 of 116).

## 65. pagination (reviewed 26 Dec 2026)

Source read at main `3f6f3f4a`: spec in `_core/atlas.data.js`, contract `_core/contracts/pagination.json`, CSS
section 48 in `_core/atlas.css`, JS enhancer `_core/src/*pagination*.js` (client-side paging with data-atlas-page,
the `atlas:page` event and announcement), `_core/component-tokens.json` (`pagination`: link text, link bg,
ellipsis text), the class registry, the four native contracts and the generated docs entry.

Present and correct: links for server paging or buttons for client paging; aria-current marks the current page
by fill, outline and ink, never colour alone; a collapsed range instead of every page number; prev and next are
labelled; targets are control-md and 44px on coarse pointers; tabular numerals; ellipsis is not focusable;
the stub `aria-disabled` keeps its place in the tab order.

### F1 (low, typography): heading-h6 size without a leading on the pager

`.atlas-pagination` set only `heading-h6-size`, with no leading. Same family as menu F1, menubar F1, navbar F1,
dialog F1, drawer F1, hover-card F1, alert F1 and banner F1.

Status: fixed in 1.104.0. The pager takes `body-base` size and leading.

### F2 (low, component token layer): the current page and the disabled ink read roles

`_core/component-tokens.json` held the link ink and hover fill and the ellipsis ink. The current page outline
(`color.action.primary.bg`), the current page fill (`color.bg.selected`) and the disabled ink
(`color.text.disabled`) were read straight from roles; the hover and current ink read `color.text.primary`,
which the link text token already holds.

Status: fixed in 1.104.0. Three tokens added under `pagination.link`: `bg-selected`, `border-selected`,
`text-disabled`; the hover and current ink read `link-text`; no `--atlas-color-*` role is left in the section
and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): hover and focus missing, three criteria missing

`states` printed current and disabled only; `a11y.wcag` omitted 1.4.3, 1.4.11 and 2.4.7.

Status: fixed in 1.104.0. Four states in prose (current, hover, disabled, focus); the list gains 1.4.3, 1.4.11
and 2.4.7.

## Systemic notes from this pass

- pagination was already one of the leaner components (two groups, three tokens); the review adds the state
  tokens and the leading.
- The current page is marked by outline and fill as well as ink, which satisfies 1.4.1 without extra work.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the pagination route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
