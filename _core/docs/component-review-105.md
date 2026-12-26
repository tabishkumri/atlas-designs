# Atlas Design: component review notes (105)

Entry for sparkline (105 of 116, index 101 in the contract order), reviewed 27 Dec 2026 at main `9ae765ee5`
(Atlas 2.43) and fixed in the same pass in Atlas Design 2.44. The automation state carries cursor 105; next:
split-pane (106 of 116).

## 105. sparkline (reviewed 27 Dec 2026)

Source read at main `9ae765ee5`: spec in `_core/atlas.data.js`, contract `_core/contracts/sparkline.json`, CSS
section 94 in `_core/atlas.css`, the enhancer (draws line, bar or area SVG from data-atlas-values, sets
data-atlas-ready, keeps the svg aria-label summary), `_core/component-tokens.json` (`sparkline`: root text and
colour, caption text), the class registry, the four native contracts and the generated docs entry.

Present and correct: a tiny inline chart of one series as line, bar or area; three sizes; meaning never rests on
colour (end marker circle, baseline, direct labels); the plot mirrors in right-to-left; the table is the text
alternative and the no-JS fallback and stays in the accessibility tree once the chart is drawn; caption and table
use the body-small role; WCAG list already covered 1.1.1, 1.3.1, 1.4.1, 1.4.11 and 1.4.10.

### F1 (medium, component token layer): four role reads on the baseline, the table and its caption

`color.border.strong` was read for the bar baseline; `color.text.primary` and `color.text.secondary` for the
table ink and its caption; `color.border.subtle` for the table cell divider. The 1 to 11 dataviz series colours
stay on their chart colour roles, as in chart-frame.

Status: fixed in 2.44. Two tokens added under `sparkline`: `baseline`, `table-border`; the table ink and caption
read `root-text` and `caption-text`; only the dataviz roles remain in the section and the spec token list is
recomputed from the section.

### F2 (low, docs: states and criteria): selector-only states, one criterion missing

`states` used data attributes for table visible and enhanced and left out series and the empty case. `a11y.wcag`
omitted 1.4.3 (text contrast).

Status: fixed in 2.44. Four prose states: table visible, no data, enhanced, series; 1.4.3 added.

## Systemic notes from this pass

- sparkline follows the chart-frame decision from 2.31: the dataviz palette stays read from `color.dataviz.*`,
  the frame chrome sits on component tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the sparkline route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
