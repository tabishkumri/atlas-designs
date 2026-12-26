# Atlas Design: component review notes (92)

Entry for chart-frame (92 of 116, index 88 in the contract order), reviewed 27 Dec 2026 at main `e5059e58`
(Atlas 2.30) and fixed in the same pass in Atlas Design 2.31. The automation state carries cursor 92; next:
code-block (93 of 116).

## 92. chart-frame (reviewed 27 Dec 2026)

Source read at main `e5059e58`: spec in `_core/atlas.data.js`, contract `_core/contracts/chart-frame.json`, CSS
section 71 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`chart-frame`: root bg, text,
border), the class registry, the four native contracts and the generated docs entry.

Present and correct: a layout and colour frame for hand-authored SVG charts with no chart engine; the data table
fallback is a native details element and every example ships a text summary; marks differ by shape, dash or
direct label and never by colour alone; the plot is tabbable and scrolls, with the focus ring drawn inside; the
SVG keeps a 30rem minimum width and scrolls rather than shrinking chart text; the legend stacks below a 24rem
container; light, dark and high contrast are all shown; the series and scale colours read the chart colour roles.

### F1 (medium, component token layer): the remaining frame colours read roles

Read straight from roles: `color.border.strong` (swatch outline), `color.border.subtle` (data table divider),
`color.text.link` (table summary ink), `color.text.secondary` (description, legend, tick),
`color.text.primary` (title, label), `color.bg.surface` (bar, point and slice separation strokes).

Status: fixed in 2.31. Four tokens added under `chart-frame`: `border-strong`, `border-subtle`, `text-link`,
`text-secondary`; the primary ink and surface strokes reuse `root-text` and `root-bg` (one token per value).
The dataviz roles (series 1 to 11, sequential and diverging steps, neutral, positive, negative, axis, grid)
deliberately stay read directly from `color.dataviz.*`: the build's consumer-evidence rule requires a chart CSS
rule to consume each stable dataviz role, and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-style state text, two criteria missing

`states` used selector fragments for focus and open and left out series, scales and the narrow layout. `a11y.wcag`
omitted 1.4.3 (text contrast) and 2.4.7 (focus visible).

Status: fixed in 2.31. Five prose states: focus, open, series, scales, narrow; the list gains 1.4.3 and 2.4.7.

## Systemic notes from this pass

- The build refuses a component token layer over `color.dataviz.*`: every stable dataviz role must be consumed
  by a CSS rule directly. Progress-circle aliases series 1 to 11 in component tokens only because other chart
  components keep consuming those roles; roles used only by one component stay on the role. Worth keeping in mind
  for sparkline and stat.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the chart-frame route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
