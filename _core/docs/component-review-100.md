# Atlas Design: component review notes (100)

Entry for list (100 of 116, index 96 in the contract order), reviewed 27 Dec 2026 at main `b96e5433`
(Atlas 2.38) and fixed in the same pass in Atlas Design 2.39. The automation state carries cursor 100; next:
media (101 of 116).

## 100. list (reviewed 27 Dec 2026)

Source read at main `b96e5433`: spec in `_core/atlas.data.js`, contract `_core/contracts/list.json`, CSS section
62 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`list`: root text, root bg, meta text), the
class registry, the four native contracts and the generated docs entry.

Present and correct: plain, divided and bordered variants; non-interactive rows with title, meta and trailing
value; interactive rows where a link or button carries the `atlas-list__link` class and fills the row; the current
row uses `aria-current` with a fill and a start bar; long titles wrap without pushing the trailing value out; the
coarse-pointer rule raises the row link to the 44px tap target; `bdi` isolates names and amounts.

### F1 (medium, component token layer): seven role reads across the section

Read straight from roles: `color.border.subtle` (both row dividers), `color.border.default` (bordered outline),
`color.text.primary` (title), `color.text.secondary` (trailing value), `color.bg.hover` (row link hover),
`color.bg.selected` (current row fill) and `color.action.primary.bg` (current row bar).

Status: fixed in 2.39. Five tokens added under `list`: `border`, `border-subtle`, `hover-bg`, `selected-bg`,
`accent`. The title reads the existing `root-text` token and the trailing value reads `meta-text` (the same
secondary role, so no duplicate token). No `--atlas-color-*` role is left in the section and the spec token list
is recomputed from the section. Token descriptions corrected: `root-text` is list and title text, `root-bg` is the
bordered variant fill, `meta-text` is meta and trailing value text.

### F2 (medium, typography): meta set size and leading without tracking

`.atlas-list__meta` read the body-small size and leading but not the body-small tracking.

Status: fixed in 2.39. The meta takes `--atlas-typography-body-small-tracking` as well.

### F3 (medium, accessibility): the current row bar did not mirror in right-to-left pages

`box-shadow: inset var(--atlas-border-heavy) 0 0` draws the start bar on the physical left in every direction.

Status: fixed in 2.39. A `[dir="rtl"]` rule mirrors the inset offset to the right edge, using the new `accent`
token.

### F4 (low, token semantics): the 24px link floor used the icon-lg role

`.atlas-list__link` set `min-block-size: var(--atlas-size-icon-lg)` for a target-minimum floor (both resolve to
24px today).

Status: fixed in 2.39. It reads `--atlas-size-target-min`, and the spec token list swaps the roles.

### F5 (medium, docs: states, criteria, name and keyboard): selector-style states, missing criteria, name from text

`states` were three selector strings (`[aria-current=page|true] on .atlas-list__link`, `:hover ...`,
`:focus-visible ...`) and left out the variants. `a11y.wcag` omitted 1.4.3 (text contrast) and 2.4.7 (focus
visible). `a11y.name.from` was `["text"]` for role=list, which takes its name from the author, not its items, and
the spec did not list `aria-label` or `aria-labelledby` so the contract did not carry them. The keyboard map
listed Tab only.

Status: fixed in 2.39. Six prose states (none, divided, bordered, current, hover, focus); WCAG gains 1.4.3 and
2.4.7; `nameFrom` is `["aria-label", "aria-labelledby"]` with both in `a11y.aria` and seeded through
`api.attributes`, so the core and native contracts carry both props; notes explain the author name, `aria-current`
and the single row target; keyboard adds Enter and Space; the min-target line names the row height.

### F6 (low, docs: Do/Don't, hints, example): thin guidance and an odd example name

Do had two short lines, Don't two, and the usage hints three terse fragments ("Simple collections.") without a
word on the default (no `data-variant` is an undivided padded list; `plain` drops the inline padding). The long-titles
example said "Uploaded by Japan Lee".

Status: fixed in 2.39. Fuller Do (role=list, one link or button per row, aria-current, variants, separate title and
meta) and Don't; hints cover the default and variants, the row link, aria-current and record-table choices;
whenToUse/whenNotToUse/commonMistakes expanded; example name corrected to Priya Nair.

## Systemic notes from this pass

- The builder adds `aria-labelledby` to props when `nameFrom` includes it (line 1207) but not `aria-label`; a spec
  that wants both must seed them through `api.attributes`. Worth a builder fix later.
- `nameFrom` defaulting to `["text"]` keeps mislabelling non-textbox roles such as `list`; the same fix as
  button-group and listbox, now applied to list.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad reports
its errors, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the list route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
