# Atlas Design: component review

Recurring review of every component, one per pass, in the order of `_core/contracts/index.json` (116 components). Each entry checks existence across HTML examples, the CSS section, the JS enhancer, the contract, and the md docs; real usage and whether the documented usage is accurate for web and mobile; accessibility (roles, aria, keyboard, focus, contrast, target size); semantic token inheritance with no raw values; clear, accurate Do's and Don'ts; and anything that does not serve the component and can go.

Fixes are recorded here with the exact change needed, so they can be applied in one pass when the build can run. When a fix ships, the entry says which version carried it.

## Cursor

- Reviewed: 2 of 116. Last reviewed: load-more (23 Dec 2026, Atlas 1.66.0, main 66d7db1).
- Next: datetime (3 of 116).
- Status: fixes recorded, not applied (the Mac is unreachable since 20 Dec 2026, so no build, commit, tag or release).

## Order (from _core/contracts/index.json)

1 show-more, 2 load-more, 3 datetime, 4 count, 5 footer, 6 coachmark, 7 captcha, 8 affix, 9 button, 10 button-group, 11 calendar, 12 checkbox, 13 color-picker, 14 combobox, 15 copy-button, 16 date-picker, 17 date-range, 18 error-summary, 19 fab, 20 field, 21 file-upload, 22 filter-bar, 23 icon-button, 24 inline-edit, 25 listbox, 26 masked-input, 27 number-field, 28 password-field, 29 pin-input, 30 passkey-button, 31 radio-group, 32 range-slider, 33 rating, 34 search-field, 35 segmented-control, 36 select, 37 slider, 38 split-button, 39 switch, 40 tag-input, 41 text-field, 42 textarea, 43 time-picker, 44 toggle-button, 45 transfer-list, 46 accordion, 47 alert, 48 alert-dialog, 49 banner, 50 bottom-navigation, 51 bottom-sheet, 52 breadcrumb, 53 command-palette, 54 context-menu, 55 dialog, 56 disclosure, 57 drawer, 58 hover-card, 59 lightbox, 60 link, 61 menu, 62 menubar, 63 meter, 64 navbar, 65 navigation-rail, 66 pagination, 67 popover, 68 progress, 69 progress-circle, 70 sidenav, 71 skeleton, 72 skip-link, 73 spinner, 74 stepper, 75 tabs, 76 toast, 77 toc, 78 toggletip, 79 toolbar, 80 tooltip, 81 tour, 82 tree-view, 83 avatar, 84 avatar-group, 85 badge, 86 card, 87 carousel, 88 chart-frame, 89 code-block, 90 data-grid, 91 description-list, 92 divider, 93 empty-state, 94 figure, 95 kbd, 96 list, 97 media, 98 page-header, 99 prose, 100 quote, 101 sparkline, 102 split-pane, 103 stat, 104 table, 105 tag, 106 timeline, 107 notification-row, 108 export-menu, 109 row-actions, 110 utility-bar, 111 cta-band, 112 hero, 113 filter-pills, 114 choice-card, 115 output, 116 copy-value.

## 1. show-more (reviewed 23 Dec 2026)

Source read at main `66d7db1` (Atlas 1.66.0): contract `_core/contracts/show-more.json`, CSS section 110 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`.

Present and correct: HTML examples (two: closed, and open on arrival), CSS section 110, no JS enhancer (matches the spec's `jsEnhancer: null` and native `details` + `summary`), contract, docs. Native keyboard (Tab to the summary, Enter/Space toggles), focus ring on `:focus-visible` with the focus token, no raw colours, spacing and colour through semantic and component tokens, Do's and Don'ts accurate and lean, nothing to remove.

### F1 (medium, accessibility): coarse-pointer target is documented but not implemented

The a11y metadata and contract say "min target 24px on the summary's label (44px on coarse pointers)", but CSS section 110 has no `@media (pointer: coarse)` rule. The label stays at 24px on touch. Fix, inside the `@layer atlas.components` block of section 110:

```css
@media (pointer: coarse) { .atlas-show-more__label { min-block-size: var(--atlas-size-tap-target); } }
```

### F2 (low, semantic tokens): target minimum uses an icon size token

`.atlas-show-more__label { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px minimum with the icon size role. The target-size role exists: `--atlas-size-target-min` (same 1.5rem, no visual change). Fix: use `var(--atlas-size-target-min)` in the base rule. In the spec's `tokens` list, replace `--atlas-size-icon-lg` with `--atlas-size-target-min` and add `--atlas-size-tap-target` (F1).

### F3 (medium, contract and anatomy): the label's two state parts are undocumented

`.atlas-show-more__label-closed` and `.atlas-show-more__label-open` are styled in section 110, used in every example, and listed in the class registry, but missing from the spec's anatomy and the contract slots (both list only `.atlas-show-more__label`). Without the two spans the label never changes on open. Fix: add to `anatomy` in the spec, after `label`, then rebuild to regenerate the contract and docs:

```json
{ "part": "label-closed", "selector": ".atlas-show-more__label-closed", "required": false },
{ "part": "label-open", "selector": ".atlas-show-more__label-open", "required": false }
```

Add one line to `ai.usageHints`: "Put both spans, .atlas-show-more__label-closed (Show more) and .atlas-show-more__label-open (Show less) inside .atlas-show-more__label so the label swaps when the block opens."

### F4 (low, docs wording): the state lines read like broken selectors

Spec `states[].how` begins with a selector and no hook, so the docs and contract print `closed (.atlas-show-more__summary shows the excerpt and the Show more label)`. Match the convention used by load-more (`data-state=loading: ...`):

- closed: `default: the summary shows the excerpt and the label reads Show more`
- open: `[open]: the label swaps to Show less and .atlas-show-more__more is shown`

### F5 (low, docs): the plain variant has no example or description

`data-variant="plain"` is listed under Variants but has no example and nothing says what it does: the label drops its underline and moves from the link colour to the secondary text colour (`--atlas-component-show-more-label-text-plain`). Fix: add a third example, "Plain, no underline", using the closed example markup with `data-variant="plain"` on `<details>`.

## Systemic note (applies to every component that underlines)

`text-underline-offset: .2em` (and `0.25em` in date-picker, calendar and navbar) is a raw value inside component CSS, about 20 places across sections (show-more, toast action, disclosure trigger, navbar link, chart-frame summary, captcha, alert and banner links, and others). If the no-raw-values rule covers it, add one semantic typography token (for example `--atlas-typography-underline-offset` at 0.2em) and a second role or an explicit exception for the 0.25em cases, rather than a component token per component.

## 2. load-more (reviewed 23 Dec 2026)

Source read at main `66d7db1` (Atlas 1.66.0): contract `_core/contracts/load-more.json`, CSS section 111 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/component-tokens.json`.

Present and correct: HTML examples (three: more to load, loading, end of the list), CSS section 111, no JS enhancer (matches the spec's `jsEnhancer: null` and `js: none`; the shared Atlas script already swallows clicks on an `aria-busy="true"` or `aria-disabled="true"` button, and the button's own CSS draws the spinner and blocks pointer clicks), contract, docs, token list matches the CSS exactly. Native keyboard (Tab to the button, Enter/Space activates), focus ring from the button component, no raw colours or spacing, spacing and colour through semantic and component tokens (`status.text` maps to `color.text.secondary`, `status.text-loading` to `color.text.primary`, `root.gap` to `density.space.px8`), status contrast 12.22:1 light and 16.78:1 dark, target size met by the button inside (40px md default; 44px on coarse pointers through the button's own `@media (pointer: coarse)` rule), Do's and Don'ts accurate and lean, nothing to remove.

### F1 (low, docs): the data-align variant is undocumented

`data-align="start"` is listed under Variants in the contract and docs, and CSS section 111 styles it (`align-items: flex-start`), but no example uses it and nothing says what it does; without it the status and button are centred. Fix: add a fourth example to the spec, "Start aligned", using the "More to load" markup with `data-align="start"` on the root, and add one line to `ai.usageHints` (it prints in the docs Notes): data-align="start" aligns the status and button to the inline start; without it they are centred.

### F2 (low, docs accuracy and a11y): the loading example changes the button label

The "Loading" example in `_core/atlas.data.js` changes the button's label to "Loading", which contradicts the button component's own Don't: "Change the label to show loading, use aria-busy" (the button renders the spinner from `aria-busy="true"` alone). The accessible name also changes mid-action. Fix: keep the label in the example:

```html
<div class="atlas-load-more" data-state="loading">
  <p class="atlas-load-more__status" role="status">Loading the next 20 accounts…</p>
  <button type="button" class="atlas-button" data-variant="secondary" aria-busy="true" aria-disabled="true">Load 20 more</button>
</div>
```

and update the spec's second `a11y.notes` entry to name both attributes: "While loading, set aria-busy and aria-disabled on the button and say so in the status line".

## Reviewed

1. show-more (1.66.0): F1-F5 recorded, not applied.
2. load-more (1.66.0): F1-F2 recorded, not applied.
