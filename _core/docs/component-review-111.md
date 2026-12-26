# Atlas Design: component review notes (111)

Entry for notification-row (111 of 116, index 107 in the contract order), reviewed 27 Dec 2026 at main `bfbe0cc64`
(Atlas 2.49) and fixed in the same pass in Atlas Design 2.50. The automation state carries cursor 111; next:
export-menu (112 of 116).

## 111. notification-row (reviewed 27 Dec 2026)

Source read at main `bfbe0cc64`: spec in `_core/atlas.data.js`, contract `_core/contracts/notification-row.json`,
CSS section 114 in `_core/atlas.css` (5,292 characters), the list enhancer in `_core/src/085d-notification-row.js`,
`_core/component-tokens.json` (`notification-row`: root bg, text, border), the class registry, the four native
contracts and the generated docs entry.

Present and correct: a list that keeps its own unread count in a status region, updated by a MutationObserver
whenever `data-unread="true"` rows change; rows are list items whose title link stretches over the whole row
(one target per row); hover and the focus ring belong to the row; a tone disc in four status tones; an unread
dot before the title that is never the only cue (the count is in words and the edge and fill change);
`atlas:change` with `{unread, total}`; labels through the three `data-atlas-label-*` hooks; timestamps in
`<time datetime>`; and a narrow layout that drops the time under the text.

### F1 (medium, component token layer): nineteen role reads across the count, the row states and the icon

Read straight from roles: `color.text.secondary` (count and body), `color.border.strong` and
`color.bg.brand-muted` (unread), `color.bg.hover`, `color.border.focus`, `color.bg.surface-sunken` and
`color.icon.secondary` (icon disc and glyph), the four `color.status.*.bg` and `*.icon` pairs,
`color.text.link` and `color.text.link-hover`, `color.action.primary.bg` (unread dot) and `color.text.tertiary`
(time).

Status: fixed in 2.50. Nineteen tokens added under `notification-row`: `secondary-text`, `hover-bg`, `unread-bg`,
`unread-border`, `unread-dot`, `focus-ring`, `icon-bg`, `icon-ink`, `info-bg`, `info-icon`, `success-bg`,
`success-icon`, `warning-bg`, `warning-icon`, `danger-bg`, `danger-icon`, `link-text`, `link-hover`, `time-text`;
the count and the body share `secondary-text`; the root text description no longer claims the icon ink; no
`--atlas-color-*` role is left in the section and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-style states, one criterion missing

`states` described unread, hover and focus with selector fragments and left out the tone; `a11y.wcag` omitted
2.4.7 (focus visible).

Status: fixed in 2.50. Four prose states: unread, hover, focus, tone; 2.4.7 added.

### F3 (low, accessibility: forced colors): the unread dot was dropped in High Contrast

The unread dot is a background on the title's `::before`, and the unread edge and fill are colours; Windows
forced colors flattens all three, so an unread row looked like a read one (the count only says how many).

Status: fixed in 2.50. `.atlas-notification-row[data-unread="true"] .atlas-notification-row__title::before` joins
the shared forced-colors block with `forced-color-adjust: none; background: Highlight`, and the a11y notes say
so.

### F4 (low, docs: API, variants and example copy): data-unread in the ARIA list, the tone's part unnamed, stray copy

`a11y.aria` listed `data-unread`, which is not an ARIA attribute; the Variants table printed `data-tone` without
saying it goes on the icon span (the row reads no tone); the example copy mixed `$1,84,500.00` (dollar sign,
Indian grouping), "2,000.00 USD of the 20,000.00 USD daily transfer limit is left" and a recipient called
"Japan Lee".

Status: fixed in 2.50. `a11y.aria` is `aria-label, role=status`; the variant key is `icon data-tone` (the
contract prop stays `data-tone`) and a usage hint says the tone sits on the icon; the copy reads `$184,500.00`,
"Daily transfer limit left: 2,000.00 USD of 20,000.00 USD." and "returned 2,400.00 USD to the sender".

## Systemic notes from this pass

- The icon tone is a part-level variant: the stylesheet reads `data-tone` on `.atlas-notification-row__icon`, not
  on the contract root, so the variant key now names the icon the way export-menu names its placement.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the notification-row route
and the seven-width Firefox run on the Mac; the CI run on the release commit is checked in automation state.
