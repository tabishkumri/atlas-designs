# Atlas Design: component review

Recurring review of every component, one per pass, in the order of `_core/contracts/index.json` (116 components). Each entry checks existence across HTML examples, the CSS section, the JS enhancer, the contract, and the md docs; real usage and whether the documented usage is accurate for web and mobile; accessibility (roles, aria, keyboard, focus, contrast, target size); semantic token inheritance with no raw values; clear, accurate Do's and Don'ts; and anything that does not serve the component and can go.

Fixes are recorded here with the exact change needed, so they can be applied in one pass when the build can run. When a fix ships, the entry says which version carried it.

## Cursor

- Reviewed: 116 of 116. Last reviewed: hero (27 Dec 2026, main 1a8d44a9a); its findings shipped in Atlas Design 2.55 (tag v2.55) in component-review-116.md, all findings F1-F4 fixed. Entry 115 (cta-band) shipped in Atlas Design 2.54 (tag v2.54) in component-review-115.md, all findings F1-F2 fixed. Entry 114 (utility-bar) shipped in Atlas Design 2.53 (tag v2.53) in component-review-114.md, all findings F1-F2 fixed. Entry 113 (row-actions) shipped in Atlas Design 2.52 (tag v2.52) in component-review-113.md, all findings F1-F2 fixed. Entry 112 (export-menu) shipped in Atlas Design 2.51 (tag v2.51) in component-review-112.md, all findings F1-F2 fixed. Entry 111 (notification-row) shipped in Atlas Design 2.50 (tag v2.50) in component-review-111.md. Entry 110 (timeline) shipped in Atlas Design 2.49 (tag v2.49) in component-review-110.md, all findings F1-F2 fixed. Entry 109 (tag) shipped in Atlas Design 2.48 (tag v2.48) in component-review-109.md, all findings F1-F2 fixed. Entry 108 (table) shipped in Atlas Design 2.47 (tag v2.47) in component-review-108.md, all findings F1-F2 fixed. Entry 107 (stat) shipped in Atlas Design 2.46 (tag v2.46) in component-review-107.md, all findings F1-F2 fixed. Entry 106 (split-pane) shipped in Atlas Design 2.45 (tag v2.45) in component-review-106.md, all findings F1-F3 fixed. Entry 105 (sparkline) shipped in Atlas Design 2.44 (tag v2.44) in component-review-105.md, all findings F1-F2 fixed. Entry 104 (quote) shipped in Atlas Design 2.43 (tag v2.43) in component-review-104.md, all findings F1-F3 fixed. Entry 103 (prose) shipped in Atlas Design 2.42 (tag v2.42) in component-review-103.md, all findings F1-F2 fixed. Entry 102 (page-header) shipped in Atlas Design 2.41 (tag v2.41) in component-review-102.md, all findings F1-F2 fixed. Entry 101 (media) shipped in Atlas Design 2.40 (tag v2.40) in component-review-101.md, all findings F1-F2 fixed. Entry 100 (list) shipped in Atlas Design 2.39 (tag v2.39) in component-review-100.md, all findings F1-F6 fixed. Entries 26-34 shipped in 1.70.0 through 1.74.0; entry 35 (segmented-control) shipped in Atlas Design 1.75.0 (commit e88a5ef6, tag v1.75.0) in component-review-35.md, all findings F1-F15 fixed. Entry 36 (select) shipped in Atlas Design 1.76.0 (commit 87a929d8, tag v1.76.0) in component-review-36.md, all findings F1-F15 fixed. Entry 37 (slider) shipped in Atlas Design 1.77.0 (commit 4374d640, tag v1.77.0) in component-review-37.md, all findings F1-F17 and addenda A1-A4 fixed. Entry 38 (split-button) shipped in Atlas Design 1.78.0 (commit 332a0cad, tag v1.78.0) in component-review-38.md, all findings F1-F13 fixed. Entry 39 (switch) shipped in Atlas Design 1.79.0 (commit 90845b6c, tag v1.79.0) in component-review-39.md, all findings F1-F14 fixed. Entry 40 (tag-input) shipped in Atlas Design 1.80.0 (commit 9b203bca, tag v1.80.0) in component-review-40.md, all findings F1-F18 fixed. Entry 41 (text-field) shipped in Atlas Design 1.81.0 (commit 408c01d1, tag v1.81.0) in component-review-41.md, findings F1-F7 and F9-F17 fixed, F8 open on the shared builder attribute-observation fix. Entry 42 (textarea) shipped in Atlas Design 1.82.0 (commit 57cfa08d, tag v1.82.0) in component-review-42.md, all findings F1-F18 fixed. Entry 43 (time-picker) shipped in Atlas Design 1.83.0 (commit 6f6f3931, tag v1.83.0) in component-review-43.md, the remaining open findings F3, F4, F12 and F15 fixed. Entry 44 (toggle-button) shipped in Atlas Design 1.84.0 (commit 4746b0ce, tag v1.84.0) in component-review-44.md, the remaining open finding F10 fixed. Entry 46 (accordion) reviewed and fixed in Atlas Design 1.85.0 (tag v1.85.0) in component-review-46.md, all findings F1-F6 fixed. Entry 47 (alert) reviewed and fixed in Atlas Design 1.86.0 (tag v1.86.0) in component-review-47.md, all findings F1-F6 fixed. Entry 48 (alert-dialog) reviewed and fixed in Atlas Design 1.87.0 (tag v1.87.0) in component-review-48.md, all findings F1-F6 fixed. Entry 49 (banner) reviewed and fixed in Atlas Design 1.88.0 (tag v1.88.0) in component-review-49.md, all findings F1-F6 fixed. Entry 50 (bottom-navigation) reviewed and fixed in Atlas Design 1.89.0 (tag v1.89.0) in component-review-50.md, all findings F1-F5 fixed. Entry 51 (bottom-sheet) reviewed and fixed in Atlas Design 1.90.0 (tag v1.90.0) in component-review-51.md, all findings F1-F4 fixed. Entry 52 (breadcrumb) reviewed and fixed in Atlas Design 1.91.0 (tag v1.91.0) in component-review-52.md, all findings F1-F4 fixed. Entry 53 (command-palette) reviewed and fixed in Atlas Design 1.92.0 (tag v1.92.0) in component-review-53.md, all findings F1-F3 fixed. Entry 54 (context-menu) reviewed and fixed in Atlas Design 1.93.0 (tag v1.93.0) in component-review-54.md, all findings F1-F2 fixed. Entry 55 (dialog) reviewed and fixed in Atlas Design 1.94.0 (tag v1.94.0) in component-review-55.md, all findings F1-F3 fixed. Entry 56 (disclosure) reviewed and fixed in Atlas Design 1.95.0 (tag v1.95.0) in component-review-56.md, all findings F1-F3 fixed. Entry 57 (drawer) reviewed and fixed in Atlas Design 1.96.0 (tag v1.96.0) in component-review-57.md, all findings F1-F3 fixed. Entry 58 (hover-card) reviewed and fixed in Atlas Design 1.97.0 (tag v1.97.0) in component-review-58.md, all findings F1-F3 fixed. Entry 59 (lightbox) reviewed and fixed in Atlas Design 1.98.0 (tag v1.98.0) in component-review-59.md, all findings F1-F3 fixed. Entry 60 (link) reviewed and fixed in Atlas Design 1.99.0 (tag v1.99.0) in component-review-60.md, all findings F1-F3 fixed. Entry 61 (menu) reviewed and fixed in Atlas Design 1.100.0 (tag v1.100.0) in component-review-61.md, all findings F1-F3 fixed. Entry 62 (menubar) reviewed and fixed in Atlas Design 1.101.0 (tag v1.101.0) in component-review-62.md, all findings F1-F3 fixed. Entry 63 (meter) reviewed and fixed in Atlas Design 1.102.0 (tag v1.102.0) in component-review-63.md, all findings F1-F2 fixed. Entry 64 (navbar) reviewed and fixed in Atlas Design 1.103.0 (tag v1.103.0) in component-review-64.md, all findings F1-F3 fixed. Entry 65 (pagination) reviewed and fixed in Atlas Design 1.104.0 (tag v1.104.0) in component-review-65.md, all findings F1-F3 fixed. Entry 66 (password-field) reviewed and fixed in Atlas Design 1.105.0 (tag v1.105.0) in component-review-66.md, all findings F1-F2 fixed. Entry 67 (popover) reviewed and fixed in Atlas Design 1.106.0 (tag v1.106.0) in component-review-67.md, all findings F1-F3 fixed. Entry 68 (progress) reviewed and fixed in Atlas Design 1.107.0 (tag v1.107.0) in component-review-68.md, all findings F1-F2 fixed. Entry 69 (progress-circle) reviewed and fixed in Atlas Design 1.108.0 (tag v1.108.0) in component-review-69.md, all findings F1-F3 fixed. Entry 70 (radio-group) reviewed and fixed in Atlas Design 1.109.0 (tag v1.109.0) in component-review-70.md, all findings F1-F2 fixed. Entry 71 (range-slider) reviewed and fixed in Atlas Design 1.110.0 (tag v1.110.0) in component-review-71.md, all findings F1-F2 fixed. Entry 72 (rating) reviewed and fixed in Atlas Design 1.111.0 (tag v1.111.0) in component-review-72.md, all findings F1-F2 fixed. Entry 73 (navigation-rail) reviewed and fixed in Atlas Design 1.112.0 (tag v1.112.0) in component-review-73.md, all findings F1-F3 fixed; the cursor returns to the contract order (entries 65 navigation-rail, then 70 sidenav, 71 skeleton, 72 skip-link, 73 spinner, 74 stepper in its numbering). Entry 74 (sidenav) reviewed and fixed in Atlas Design 1.113.0 (tag v1.113.0) in component-review-74.md, all findings F1-F3 fixed. Entry 75 (skeleton) reviewed and fixed in Atlas Design 1.114.0 (tag v1.114.0) in component-review-75.md, all findings F1-F2 fixed. Entry 76 (skip-link) reviewed and fixed in Atlas Design 1.115.0 (tag v1.115.0) in component-review-76.md, all findings F1-F2 fixed. Entry 77 (spinner) reviewed and fixed in Atlas Design 1.116.0 (tag v1.116.0) in component-review-77.md, all findings F1-F2 fixed. Entry 78 (stepper) reviewed and fixed in Atlas Design 1.117.0 (tag v1.117.0) in component-review-78.md, all findings F1-F3 fixed. Entry 79 (tabs) reviewed and fixed in Atlas Design 1.118.0 (tag v1.118.0) in component-review-79.md, all findings F1-F2 fixed. Entry 80 (toast) reviewed and fixed in Atlas Design 1.119.0 (tag v1.119.0) in component-review-80.md, all findings F1-F3 fixed. Entry 81 (toc) reviewed and fixed in Atlas Design 1.120.0 (tag v1.120.0) in component-review-81.md, all findings F1-F2 fixed. Entry 82 (toggletip) reviewed and fixed in Atlas Design 1.121.0 (tag v1.121.0) in component-review-82.md, all findings F1-F2 fixed. Entry 83 (toolbar) reviewed and fixed in Atlas Design 1.122.0 (tag v1.122.0) in component-review-83.md, all findings F1-F3 fixed. Entry 84 (tooltip) reviewed and fixed in Atlas Design 1.123.0 (tag v1.123.0) in component-review-84.md, all findings F1-F2 fixed. Entry 85 (tour) reviewed and fixed in Atlas Design 2.24 (tag v2.24) in component-review-85.md, all findings F1-F3 fixed. From 2.24 the version follows the owner scheme (1.124 shows as 2.24). Entry 86 (tree-view) reviewed and fixed in Atlas Design 2.25 (tag v2.25) in component-review-86.md, all findings F1-F3 fixed. Entry 87 (avatar) reviewed and fixed in Atlas Design 2.26 (tag v2.26) in component-review-87.md, all findings F1-F2 fixed. Entry 88 (avatar-group) reviewed and fixed in Atlas Design 2.27 (tag v2.27) in component-review-88.md, all findings F1-F2 fixed. Entry 89 (badge) reviewed and fixed in Atlas Design 2.28 (tag v2.28) in component-review-89.md, all findings F1-F2 fixed. Entry 90 (card) reviewed and fixed in Atlas Design 2.29 (tag v2.29) in component-review-90.md, all findings F1-F2 fixed. Entry 91 (carousel) reviewed and fixed in Atlas Design 2.30 (tag v2.30) in component-review-91.md, all findings F1-F3 fixed. Entry 92 (chart-frame) reviewed and fixed in Atlas Design 2.31 (tag v2.31) in component-review-92.md, all findings F1-F2 fixed. Entry 93 (code-block) reviewed and fixed in Atlas Design 2.32 (tag v2.32) in component-review-93.md, all findings F1-F3 fixed. Entry 94 (data-grid) reviewed and fixed in Atlas Design 2.33 (tag v2.33) in component-review-94.md, all findings F1-F3 fixed. Entry 95 (description-list) reviewed and fixed in Atlas Design 2.34 (tag v2.34) in component-review-95.md, all findings F1-F2 fixed. Entry 96 (divider) reviewed and fixed in Atlas Design 2.35 (tag v2.35) in component-review-96.md, all findings F1-F3 fixed. Entry 97 (empty-state) reviewed and fixed in Atlas Design 2.36 (tag v2.36) in component-review-97.md, all findings F1-F3 fixed. Entry 98 (figure) reviewed and fixed in Atlas Design 2.37 (tag v2.37) in component-review-98.md, all findings F1-F2 fixed. Entry 99 (kbd) reviewed and fixed in Atlas Design 2.38 (tag v2.38) in component-review-99.md, all findings F1-F2 fixed. Entries 26-31, reviewed while the Mac was offline, shipped in Atlas Design 1.70.0 (commit b2a0f433, tag v1.70.0, CI run 51894152429 success) and 1.71.0 (commit 11861ddf, tag v1.71.0, CI run 51895318706): masked-input, number-field, password-field, pin-input in component-review-26.md through component-review-29.md and passkey-button, radio-group in component-review-30.md and component-review-31.md, with the findings still open marked open there. Entry 32 (range-slider) shipped in Atlas Design 1.72.0 (commit a85aa037, tag v1.72.0) in component-review-32.md, with F2, F3 and F14 open there; entry 33 (rating) shipped in Atlas Design 1.73.0 (commit 5678ce90, tag v1.73.0) in component-review-33.md, with all findings F1-F13 fixed; entry 34 (search-field) shipped in Atlas Design 1.74.0 (commit 0026f45b, tag v1.74.0) in component-review-34.md, with F1-F13 fixed and F14 partial; entry 45 is recorded open in component-review-45.md (not yet applied); entries 9-25 are in component-review-09-10.md, component-review-11.md through component-review-25.md (not yet merged into this file).
- Next: none: all 116 components reviewed (27 Dec 2026). Next per the owner sequence of 27 Dec 2026: the website redesign (fresh 2027 aesthetic), then the whole-folder audit, then the Atlas MCP server.
- Status: the Mac is reachable (25 Dec 2026). The systemic fixes recorded below shipped in Atlas Design 1.67.0 (commit 910b907), the error-summary fixes in 1.67.1 (commit 5dc1b93), the fab review and contract fixes in 1.67.2 (commit af95e79), the field fixes in 1.67.3 (commits b8d2a88 and e58a22c), the file-upload fixes in 1.67.4 (commit 075cf92) the filter-bar fixes in 1.67.5 (commit 77d382e) the icon-button fixes in 1.67.6 (commit 2505d17), the inline-edit fixes in 1.67.7 (commit fcfe958), the listbox fixes in 1.67.8 (commit f46171e), the time-picker fixes in 1.67.9 (commit 8e600eeb), the toggle-button fixes in 1.67.10 (commit 443d9de7) the transfer-list fixes in 1.67.11 (commit f11262e8) and the masked-input through radio-group fixes (components 26-31) in 1.70.0 (commit b2a0f433) 1.71.0 (commit 11861ddf) the range-slider fixes (component 32) in 1.72.0 (commit a85aa037) the rating fixes (component 33) in 1.73.0 (commit 5678ce90) and the search-field fixes (component 34) in 1.74.0 (commit 0026f45b); and the select fixes (component 36) in 1.76.0 (commit 87a929d8) and the slider fixes (component 37) in 1.77.0 (commit 4374d640) and the split-button fixes (component 38) in 1.78.0 (commit 332a0cad) and the switch fixes (component 39) in 1.79.0 (commit 90845b6c) and the tag-input fixes (component 40) in 1.80.0 (commit 9b203bca) and the text-field fixes (component 41) in 1.81.0 (commit 408c01d1) and the textarea fixes (component 42) in 1.82.0 (commit 57cfa08d) and the time-picker fixes (component 43) in 1.83.0 (commit 6f6f3931) and the toggle-button fixes (component 44) in 1.84.0 (commit 4746b0ce) the remaining recorded fixes, including the systemic native-contract note cleanup (fab F8) and the attribute-observation leak into other contracts (field F10), are open and applied in the build loop, proven before any finding is marked fixed.

## Systemic fixes shipped in 1.67.0

- Contract props seeded from the documented API (date-picker F2, calendar F3, checkbox F9, and the builder half of button F5, combobox F8/F9, copy-button F1/F2): `_core/build.mjs` seeds `props` from `spec.api.attributes` before merging observed example attributes, so documented attributes that no example uses reach the core contract and the four native contracts (204 props added across 55 components, none lost; deprecated API names carry `deprecated: true`).
- Nested slot scan (datetime F1, affix F4): `_core/validate.mjs` counts a nested component root that carries one of the contract's own slot classes (e.g. `input.atlas-text-field.atlas-datetime__field`) without descending into it, so `field.required` on datetime and `control.required` on affix are true again in the core and native contracts.

## Systemic fix shipped in 1.67.5

- Accessible names for a role=group root (button-group G1, calendar F5, color-picker F8, date-range F3, filter-bar F2): `_core/build.mjs` sets `a11y.name.from` to `['aria-label', 'aria-labelledby']` whenever the root element declares `role=group` (a spec `a11y.nameFrom` can override), and adds both as string props, mirrored in the four native contracts. Six components updated: color-picker, filter-bar, filter-pills, range-slider, split-button, transfer-list.

## Systemic fix shipped in 1.67.6

- Button-rooted contracts carry the type prop (icon-button F3): every contract whose root element includes button now gets `type` (button|submit|reset, default button, required when the root is a button) in the core contract and the four native contracts: button, copy-button, fab, icon-button, tag, toggle-button. `a11y.nameFrom` is computed once and adds `aria-labelledby` as a string prop whenever a component name can come from it (icon-button F2), and the loading `when`/`requires` contract now covers icon-button as well as button (F5).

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

## 3. datetime (reviewed 23 Dec 2026)

Source read at main `66d7db1` (Atlas 1.66.0): contract `_core/contracts/datetime.json`, CSS section 112 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/datetime.json`).

Present and correct: HTML examples (two: one row, stacked for a narrow column), CSS section 112, no JS enhancer (matches the spec's `jsEnhancer: null` and `js: none`; native `input type=date` plus `input type=time`), contract, docs, token list matches the CSS (the three component tokens plus `--atlas-density-gap-control`, body-small size and leading). Native keyboard (Tab moves from the date field to the time field, typing and arrows edit the segments), focus ring on each field from the global `:where(:focus-visible)` rule, no raw colours, label contrast 16.93:1 light and dark, zone contrast 13.11:1 light and 14.42:1 dark (both AAA), control height 40px at md and 44px on coarse pointers through the text-field's own `@media (pointer: coarse)` rule (matches minTarget), each input keeps its own aria-label and the group is named by `aria-labelledby`, documented usage accurate for web and mobile (native pickers carry their own keyboard on desktop and the OS picker on phones), Do's and Don'ts accurate and lean, nothing to remove.

### F1 (medium, contract consistency): the required field slot is marked optional in the contract

Status: fixed in 1.67.0 (commit 910b907, release v1.67.0). The slot scan in `_core/validate.mjs` counts a nested component root that carries one of this contract's slot classes without descending into it; `field.required` is true in the core contract and the four native contracts after rebuild, and the build's drift, example validation and native generation checks pass.

Spec anatomy has `field` (`required: true`) and the generated docs print `.atlas-datetime__field` as required, but `_core/contracts/datetime.json` (and the four native contracts generated from it) has `"field": { "selector": ".atlas-datetime__field", "required": false }`. Cause: the datetime inputs also carry `.atlas-text-field`, so `validate.mjs` gives them to the `text-field` contract in its owner map and the slot scan skips them as nested-component elements; the build's relaxation loop then flips `field.required` to false. Fix: in `_core/validate.mjs`, in the slot `gather` step inside `validateHtml`, count a nested component root that carries one of this contract's slot classes, without descending into it:

```js
const slotClasses = Object.values(contract.slots).map((sl) => sl.selector.slice(1));
(function gather(node) {
  for (const c of node.children) {
    if (c.tag === '#text') continue;
    const own = owner.get(c);
    if (own && own !== name) {
      if (slotClasses.some((cls) => hasClass(c, cls))) subtree.push(c); // e.g. input.atlas-text-field.atlas-datetime__field
      continue;
    }
    subtree.push(c);
    gather(c);
  }
})(rootEl);
```

Then rebuild; `field.required` returns to true in the core contract and the four platform contracts.

### F2 (medium, docs accuracy): the example's zone line names a wrong offset

The example in `_core/atlas.data.js` and the docs show `<p class="atlas-datetime__zone">Dublin time, GMT+4</p>`. Dublin is UTC+0 in winter (GMT) and UTC+1 in summer (Irish Standard Time), never GMT+4. Fix in `examples[0].html`: change the zone text to `Dubai time, GMT+4` (GMT+4 year-round, no DST). It prints in `components.md`, `atlas-1.66.0.md` and the contract example after the rebuild.

### F3 (low, docs and usage accuracy): the stacked example leaves out the zone line

The description ("with the time zone named in words rather than assumed") and the component's own Do ("Say the time zone in words under the fields") make the zone line the point of the component, yet the second example, "Stacked for a narrow column", has no `.atlas-datetime__zone`, while the zone slot is optional in the anatomy. Anyone copying the stacked example ships a moment with no time zone. Fix: add the zone line to `examples[1].html` after the fields div:

```html
  <p class="atlas-datetime__zone">Dubai time, GMT+4</p>
```

(or reword the Do to say the zone is needed only when the moment is tied to one; adding the line matches the description and the first example).

### F4 (low, semantic tokens): raw 9rem field basis in section 112

`.atlas-datetime__field { flex: 1 1 9rem; min-inline-size: 0; }` is the only raw length in the section, and no semantic token holds 9rem. The nearest density-space token is `--atlas-density-space-px128` (8rem). Fix: `flex: 1 1 var(--atlas-density-space-px128);` (flex-grow absorbs the 1rem difference), or add a semantic field-basis role and reuse it here and in `.atlas-date-range__presets { min-inline-size: 9rem; }` (CSS line 9453), the only other 9rem consumer.

### F5 (low, typography consistency): the group label uses body-small, not the label role

`.atlas-datetime__label` uses `--atlas-typography-body-small-size` and `-leading` (12px, weight 400, no tracking). Every other group legend in Atlas uses label-medium (12px, weight 500, tracking 0.02em): `.atlas-radio-group__legend` (line 5308), `.atlas-choice-group__legend` (line 12651) and `fieldset.atlas-field > legend.atlas-field__label` (lines 4377 and 4425). The datetime group label reads as plain body text rather than a form label. Fix in section 112: give `.atlas-datetime__label` `font-size: var(--atlas-typography-label-medium-size); line-height: var(--atlas-typography-label-medium-leading); letter-spacing: var(--atlas-typography-label-medium-tracking);` and add `--atlas-typography-label-medium-leading`, `--atlas-typography-label-medium-size` and `--atlas-typography-label-medium-tracking` to the spec's `tokens` list (keep the body-small tokens; the zone line still uses them).

### F6 (low, component token docs): "and icon ink" on a component with no icons

`_core/component-tokens.json`: `datetime.label.text.$description` reads "Datetime label text and icon ink." and `datetime.zone.text.$description` reads "Datetime zone text and icon ink." Datetime has no icons. Fix: "Datetime label text." and "Datetime zone text." (The same boilerplate is on other text-only components, e.g. load-more's status tokens; this pass records datetime.)

## 4. count (reviewed 23 Dec 2026)

Source read at main `66d7db1` (Atlas 1.66.0): contract `_core/contracts/count.json`, CSS section 113 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/count.json`).

Present and correct: HTML examples (three: standalone, overlaid on an icon-button, neutral and large), CSS section 113, no JS enhancer (matches the spec's `jsEnhancer: null` and `js: none`), contract, docs, class registry. Contrast passes in both themes: attention fill 4.85:1 light (white on danger.500) and 5.83:1 dark (neutral.950 on danger.400); info 8.37:1 light (white on info.700) and 6.73:1 dark (neutral.950 on info.400); neutral 14.42:1 light (neutral.900 on neutral.100) and 19.70:1 dark (white on neutral.950). The overlay is `pointer-events: none`, the icon-button is `position: relative` so the absolute corner sits on it, the overlaid count is `aria-hidden` while the control's accessible name carries the number, and the component is not interactive so no target-size duty applies. Do's and Don'ts are short and accurate, nothing to remove.

### F1 (high, CSS): line height is display-large, so every pill renders 48px tall

`.atlas-count` sets `font-size: var(--atlas-typography-body-small-size)` (12px) and `line-height: var(--atlas-typography-display-large-leading)` (leading.48 = 3rem, 48px). The inline-flex box has no fixed block size, so its line box sets its height: every count renders 48px tall instead of the 20px/24px the `min-block-size` intends, and the `data-overlay` offsets and corner placement assume a 20px pill (inside the 40px icon-button example it overflows the button). Fix in section 113:

```css
line-height: var(--atlas-typography-body-small-leading); /* 18px, fits the 20px min */
```

In the spec's `tokens` list replace `--atlas-typography-display-large-leading` with `--atlas-typography-body-small-leading`.

### F2 (medium, visual and tokens): the neutral tone's ring is invisible in light theme

`.atlas-count[data-tone="neutral"]` sets `background: var(--atlas-component-count-root-bg-neutral)` (`color.bg.surface-sunken`: neutral.100 light, neutral.950 dark) and `box-shadow: inset 0 0 0 var(--atlas-border-default) var(--atlas-color-border-subtle)`. In light theme `color.border.subtle` is also neutral.100, the same colour as the fill, so the ring is a no-op; in dark theme it is neutral.700 on neutral.950 and visible. The neutral pill has an edge in dark and none in light (and none against a sunken surface). Fix: draw the ring with `--atlas-color-border-default` (neutral.200 light, neutral.600 dark), through the component token in F3.

### F3 (medium, contract and native contracts): info and neutral tones bypass component tokens

CSS draws `data-tone="info"` with `--atlas-color-status-info-solid-bg` and `-text`, and the neutral tone's text and ring with `--atlas-color-text-primary` and `--atlas-color-border-subtle`, while `_core/component-tokens.json` holds only `count.root.bg` (the danger fill), `count.root.text` and `count.root.bg-neutral`. The core contract's token list and all four native contracts therefore expose only those three; a Flutter, Kotlin, React Native or Swift build from the contract has no mapped token for the info tone or for the neutral text and ring. Badge, by comparison, defines a component token per tone. Fix: add under `count.root` in `_core/component-tokens.json`:

- `bg-info` → `{color.status.info.solid-bg}`, description "Info tone fill."
- `text-info` → `{color.status.info.solid-text}`, description "Info tone text."
- `text-neutral` → `{color.text.primary}`, description "Neutral tone text."
- `border-neutral` → `{color.border.default}`, description "Neutral tone ring." (F2)

Use them in section 113 (`--atlas-component-count-root-bg-info`, `--atlas-component-count-root-text-info`, `--atlas-component-count-root-text-neutral`, `--atlas-component-count-root-border-neutral`), update the spec's `tokens` list, and rebuild so the core contract, docs and four native contracts carry them.

### F4 (low, semantic tokens): raw min sizes in section 113

`min-inline-size: 1.25rem; min-block-size: 1.25rem;` and `[data-size="lg"] { min-inline-size: 1.5rem; min-block-size: 1.5rem; }` are raw lengths. The 20px and 24px roles exist and badge uses them for the same job: `--atlas-size-icon-md` and `--atlas-size-icon-lg`. Fix: use `var(--atlas-size-icon-md)` in the base rule and `var(--atlas-size-icon-lg)` for `data-size="lg"` (or introduce a dedicated count size role if icon roles are unwanted on a non-icon pill; either way no raw rem). Add the two token names to the spec's `tokens` list.

### F5 (low, docs): data-tone="info" has no example and the tone set is not explained

`data-tone` lists neutral and info only, and nothing says what happens with no `data-tone` (the CSS default is the solid danger attention fill) or when info is the right tone. Only neutral has an example ("Neutral tone, large"). Fix: add a fourth example to the spec:

```html
<p class="atlas-type-body">Open support tickets <span class="atlas-count" data-tone="info">4</span></p>
```

with title "Info tone", and add to `ai.usageHints`: "With no data-tone the count takes the solid danger (attention) fill; data-tone=\"info\" is the solid info fill; data-tone=\"neutral\" is a sunken fill with a border."

### F6 (low, docs wording): the state line reads like a broken selector

Spec `states[0].how` is `.atlas-count carries the attention tone`, so the docs and contract print "default (`.atlas-count carries the attention tone`)". Match the load-more convention (show-more F4): change it to `default: no data-tone takes the solid danger (attention) fill; data-tone="neutral" or "info" switches the tone`.

### F7 (low, alignment): no vertical-align, so the pill sits on the baseline

Badge sets `vertical-align: middle` so the pill centres against neighbouring text; count is inline-flex with no `vertical-align`, so in `Unread messages <span class="atlas-count">12</span>` it aligns on the number's baseline and floats above the line. Fix: add `vertical-align: middle;` to `.atlas-count` in section 113.

### F8 (low, component token docs): icon wording and a terse description

`count.root.text.$description` reads "Count text and icon ink." though count has no icons (the same boilerplate recorded for datetime F6); `count.root.bg-neutral.$description` reads "Count bg neutral." and `count.root.bg` reads "Count fill." Fix: "Count text on the attention fill.", "Count fill for the attention (danger) tone." and "Neutral tone fill." (the same pass can sweep the other text-only components).

## 5. footer (reviewed 23 Dec 2026)

Source read at main `66d7db1` (Atlas 1.66.0): contract `_core/contracts/footer.json`, CSS section 106 in `_core/atlas.css`, spec in `_core/atlas.data.js`, shared year helper in `_core/src/085e-year.js` (compiled into `_core/atlas.js` as `initYear`), generated `_core/docs/components.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/footer.json`).

Present and correct: HTML examples (two: links and legal line, and minimal one line), CSS section 106, no component JS enhancer (matches the spec's `jsEnhancer: null` and `js: none`; the footer is native `<footer>` plus `<nav>` and links, and the only script that touches it is the shared current-year fill), contract, docs, class registry, and the spec's token list matches the 18 tokens section 106 uses. Native keyboard (Tab through the links in DOM order), focus ring on `:focus-visible` (`--atlas-border-emphasis`, `--atlas-color-border-focus`, `--atlas-focus-ring-offset`, `--atlas-radius-tiny`), no raw colours or spacing. Contrast passes in both themes: text 12.22:1 light and 16.78:1 dark (neutral.800 on neutral.50; neutral.100 on neutral.950), link 9.54:1 light and 10.88:1 dark (brand.800 / brand.300), link hover 12.55:1 light and 14.34:1 dark (brand.900 / brand.200), focus ring 7.04:1 light and 10.88:1 dark. Links stay underlined in every state, so hover is never colour alone. Do's and Don'ts accurate and lean. Section 106's `text-underline-offset: .2em` is another instance of the systemic underline-offset note above, not a separate fix.

### F1 (medium, accessibility): coarse-pointer 44px target is documented but not implemented

The a11y metadata and contract say "24px on the links (44px on coarse pointers)", but CSS section 106 has no `@media (pointer: coarse)` rule, so the links stay at 24px on touch. Fix, inside the `@layer atlas.components` block of section 106 (after the `.atlas-footer__links a` rule):

```css
@media (pointer: coarse) { .atlas-footer__links a { min-block-size: var(--atlas-size-tap-target); } }
```

Add `--atlas-size-tap-target` to the spec's `tokens` list.

### F2 (low, semantic tokens): the 24px link target uses the icon size role

`.atlas-footer__links a { min-block-size: var(--atlas-size-icon-lg); }` holds the 24px minimum with the icon size token. The pointer-target role exists at the same value: `--atlas-size-target-min` (1.5rem, the same 24px, no visual change). Fix in section 106: `min-block-size: var(--atlas-size-target-min);`. In the spec's `tokens` list, replace `--atlas-size-icon-lg` with `--atlas-size-target-min` (and add `--atlas-size-tap-target` from F1).

### F3 (low, docs): data-align="center" has no example and neither variant is explained

`data-align="center"` is listed under Variants in the spec, contract and docs, and section 106 styles it (`justify-content: center; text-align: center` on `__inner`), but no example uses it and nothing says what it does. `data-variant="minimal"` has the "Minimal: one line" example, but its title does not say the variant only tightens the top margin and padding (px32 to px16, px20 to px12). Fix: add a third example to the spec, "Centered", using the first example's markup with `data-align="center"` on the `<footer>`, and add to `ai.usageHints` (it prints in the docs Notes): "data-align=\"center\" centres the links and the legal line; data-variant=\"minimal\" tightens the top margin and padding for a one-line footer."

### F4 (medium, docs and example accuracy): the copyright-year helper is not documented and the example hard-codes 2026

`_core/src/085e-year.js` (`initYear`, run from `init()` in every page that loads the script) replaces the text of any `[data-atlas-year]` with the reader's current year, and its source comment uses the footer legal line as the example (`<p class="atlas-footer__legal">© <span data-atlas-year>2026</span> Atlas. All rights reserved.</p>`). The footer spec carries no enhancer and neither the spec nor the docs mention the helper, so the shipped example keeps `© 2026 Atlas Design` and reads the wrong year from 1 January 2027. Fix: in the first example's legal line use

```html
<p class="atlas-footer__legal">© <span data-atlas-year>2026</span> Atlas Design</p>
```

and add to `ai.usageHints`: "Wrap the copyright year in `<span data-atlas-year>2026</span>`; the script replaces it with the reader's current year on load."

### F5 (low, a11y docs): aria-label is listed but the docs never say what it labels

Spec `a11y.aria` is `["aria-label"]` and the example puts `aria-label="Footer"` on the inner `<nav>`, but no note says the inner nav should be named so screen readers can tell it apart from the main navigation. Fix: add to `a11y.notes`: "Label the inner <nav> with aria-label (for example Footer) so it is announced apart from the main navigation". It prints in the docs Accessibility line and the contract.

### F6 (low, component token docs): icon wording and "outline" on a top rule

`footer.root.text.$description` reads "Footer text and icon ink." and `footer.links.text.$description` reads "Footer links text and icon ink." though footer has no icons (the same boilerplate recorded for datetime F6 and count F8); `footer.root.border.$description` reads "Footer outline colour." though the token draws the top rule, not a focus outline. Fix: "Footer text.", "Footer top rule colour." and "Footer links text." in `_core/component-tokens.json`.

## 6. coachmark (reviewed 23 Dec 2026)

Source read at main `3bffaa8` (Atlas 1.66.0): contract `_core/contracts/coachmark.json`, CSS section 107 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/coachmark.json`).

Present and correct: HTML examples (two: bottom placement with Skip/Next, top placement last step), CSS section 107, no JS enhancer (matches the spec's `jsEnhancer: null` and `js: none`; the bubble is static markup the app places), contract, docs, class registry, and the spec's 14 tokens match the tokens section 107 uses. Text contrast passes in both themes: 16.93:1 light and 16.78:1 dark (white on neutral.900; neutral.950 on neutral.100). Target size is met by the buttons inside (40px at md, 44px on coarse pointers through the button's own `@media (pointer: coarse)` rule). Logical properties throughout, so the start/end placements and the arrow flip in RTL. The print rule hides the coachmark. The title's `color: inherit` fixes the heading colour on the inverse surface (noted in the CSS comment). Do's and Don'ts accurate and lean.

### F1 (medium, docs accuracy and behaviour): Escape dismissal is documented but nothing implements it

The keyboard table (spec, contract, docs, accessibility.md and the four native contracts) says "Escape: Dismisses it, wherever focus is", but the coachmark has `jsEnhancer: null` and `js: "none"`, and `_core/atlas.js` holds no coachmark code (only the tour section mentions coachmarks). With no script, Escape does nothing, so the docs promise a behaviour the component never had. Fix — pick one in the spec `_core/atlas.data.js`, then rebuild:

- Recommended (matches what the component is: static markup the app owns): drop the Escape row from `keyboard` and add to `a11y.notes`: "Non-modal and static: the app removes the coachmark when the user skips or finishes and returns focus to the control it described". Change the Tab row from "Moves to the card's actions" to "Tab: follows DOM order through the bubble's actions".
- Or, if Escape stays in the contract: add an enhancer `_core/src/085i-coachmark.js` (compiled into atlas.js, called from `init()` like `085e-year.js`) with a `document` keydown listener: on Escape over the last visible `.atlas-coachmark`, set `hidden` on it, dispatch `atlas:dismiss` so the app can clear its own state, and return focus to the control it described. Document that the app still owns removal and state.

### F2 (medium, accessibility): the buttons' focus ring is nearly invisible on the inverse bubble

The bubble is the inverse surface (`color.bg.inverse`) and the buttons are primary and secondary, whose focus ring is `.atlas-button:focus-visible { outline: 2px solid var(--atlas-color-border-focus); outline-offset: 2px; }` — the ring lands on the bubble's background. Contrast of that ring against the bubble: 2.24:1 light (brand.700 `#05588c` on neutral.900 `#1a1d20`) and 1.54:1 dark (brand.300 `#84c7ff` on neutral.100 `#ebedef`), both under the 3:1 of 1.4.11. The role for focus on inverse surfaces already exists (used by the inverse and ghost-inverse button variants): `--atlas-color-border-focus-on-inverse` (brand.300 light, 9.35:1 on the bubble; brand.800 dark, 8.72:1). Fix, inside the `@layer atlas.components` block of section 107:

```css
.atlas-coachmark .atlas-button:focus-visible,
.atlas-coachmark .atlas-icon-button:focus-visible { outline-color: var(--atlas-color-border-focus-on-inverse); }
```

and add `--atlas-color-border-focus-on-inverse` to the spec's `tokens` list.

### F3 (medium, native contracts): every native mapping makes the coachmark modal, against its own non-modal rule

The core contract and a11y notes say "Not modal: the page stays usable behind it, so no aria-modal", and the Don't says "Cover the control it describes". The four generated native contracts map `role: dialog` to modal implementations:

- flutter: `showDialog with Semantics(scopesRoute: true, namesRoute: true)` — `showDialog` pushes a modal route with a barrier that blocks the page behind.
- kotlin: `Dialog with Modifier.semantics { paneTitle = ... }` — a `Dialog` window blocks input to the window behind it.
- react-native: `accessibilityViewIsModal with accessibilityLabel` — `accessibilityViewIsModal` hides every sibling from screen readers, the opposite of a non-modal bubble.
- swift: `accessibilityViewIsModal plus .isModal` — same effect.

Fix: in `_core/platforms-native.mjs`, give the coachmark's `dialog` role a non-modal mapping (a per-component override), then rebuild the four contracts:

- flutter: `Semantics(scopesRoute: true, namesRoute: true, label: ...)` on an `OverlayEntry`/`Positioned` child (no showDialog, no barrier).
- kotlin: `Popup` with `Modifier.semantics { paneTitle = ... }` (not `Dialog`).
- react-native: `accessibilityRole="none"` (or `"summary"`) with `accessibilityLabel` and `accessibilityHint`; no `accessibilityViewIsModal`.
- swift: `.accessibilityElement(children: .contain)` with `.accessibilityLabel` and `.accessibilityHint`; no modal trait.

### F4 (medium, docs accuracy): the two example titles contradict the CSS arrow side

In section 107, `data-placement="bottom"` puts the arrow on the bubble's top edge (bubble below the control, arrow pointing up at it), and `data-placement="top"` puts the arrow on the bottom edge (bubble above the control, arrow pointing down). The examples are titled the other way round: "Pointing down at a control" uses `data-placement="bottom"`, and "Pointing up, last step" uses `data-placement="top"`. A reader copying the title's intent gets the bubble on the wrong side. Fix: name the titles for the side the bubble sits on — "Bubble below the control" and "Bubble above the control, last step" — and state the convention in the state text (F6) so placement is unambiguous.

### F5 (low, docs): start and end placements have no example and no explanation

`data-placement` lists top, bottom, start and end, and section 107 styles the start and end arrows, but nothing uses or describes them: start puts the bubble at the inline start of the control (left in LTR) with the arrow on its inline-end edge, end puts it at the inline end and points it the other way. Fix: add a third example with `data-placement="start"` (or a pair, start and end), using the first example's markup with the placement changed, and add to `ai.usageHints`: "data-placement names the side of the control the bubble sits on: top, bottom, start (inline start, left in LTR) or end; the arrow always sits on the side facing the control."

### F6 (low, docs wording): the state line reads like a broken selector, and a note contradicts the examples

Spec `states[0].how` is `data-placement moves .atlas-coachmark__arrow to the side facing the anchor`, so the docs and contract print "arrow side (`data-placement moves ...`)". Match the load-more convention: change it to `[data-placement]: bottom puts the bubble below the control with the arrow on its top edge; top puts it above; start and end put it to the inline start or end; the arrow always faces the control`.

And `a11y.notes[2]` reads "One step per coachmark; a multi-step walkthrough is the tour component" while both examples show a step counter ("Step 1 of 3", "Step 3 of 3") and a Next button. Fix: "One bubble per step; the app swaps or removes it. For an anchored Next/Back walkthrough with focus management built in, use tour." The example's Skip and Next buttons are the app's to wire; say so in a note or usage hint.

### F7 (low, semantic tokens): raw lengths in section 107

`.atlas-coachmark { max-inline-size: 20rem; }` and the arrow's `inline-size: .75rem; block-size: .75rem;` plus three `calc(.75rem / -2)` offsets are raw lengths. Fix: use `var(--atlas-density-space-px12)` for the arrow's 12px size and its half-size offsets (already in the token list), and one measure role for 20rem (tooltip, hover-card, tour, combobox and menu hold the same bubble width raw; add e.g. `--atlas-size-measure-bubble: 20rem` and use it in all of them in one pass). Add `--atlas-size-measure-bubble` to the spec's `tokens` list when it is added.

### F8 (low, component token docs): "and icon ink" on a component with no icons

`_core/component-tokens.json`: `coachmark.root.text.$description` reads "Coachmark text and icon ink."; the coachmark has no icons. Fix: "Coachmark text." (the same boilerplate recorded for datetime F6, count F8 and footer F6).

## 7. captcha (reviewed 23 Dec 2026)

Source read at main `2f9a91b` (Atlas 1.66.0): contract `_core/contracts/captcha.json`, CSS section 108 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/captcha.json`).

Present and correct: HTML examples (three: unchecked, verified, error), CSS section 108, no JS enhancer (matches the spec's `jsEnhancer: null` and `js: none`; the component is a native checkbox and a native button), contract, docs, class registry, and all 26 of the spec's tokens match section 108 exactly. The component tokens (root.bg, root.border, challenge.bg) have accurate descriptions. Contrast passes for the text in both themes: status `text-secondary` on the surface 13.11:1 light / 14.42:1 dark; error status `status-danger-text` 9.76:1 / 10.01:1; verified status `status-success-text` 8.61:1 / 10.64:1; challenge `text-primary` on `surface-sunken` 14.42:1 / 19.70:1; refresh glyph `text-link` on the surface 10.23:1 / 9.35:1 and on hover 8.72:1 / 7.24:1. Focus rings come from the global `:focus-visible` rule (checkbox) and the refresh's own rule. Do's and Don'ts accurate and lean; nothing to remove.

### F1 (medium, accessibility): coarse-pointer 44px target is documented but not implemented

`a11y.minTarget` and the contract say "24px on the checkbox row and the refresh control (44px on coarse pointers)", but section 108 has no `@media (pointer: coarse)` rule, so both stay 24px on touch. Fix, inside the `@layer atlas.components` block of section 108:

```css
@media (pointer: coarse) {
  .atlas-captcha__label,
  .atlas-captcha__refresh { min-block-size: var(--atlas-size-tap-target); }
  .atlas-captcha__refresh { min-inline-size: var(--atlas-size-tap-target); }
}
```

Add `--atlas-size-tap-target` to the spec's `tokens` list.

### F2 (medium, accessibility): the only challenge is hidden from screen readers, with no accessible alternative

The unchecked example's only challenge is `<span class="atlas-captcha__challenge" aria-hidden="true">7 + 4</span>`. Hiding it from assistive technology hides the task itself: a screen reader user hears "I am not a robot" and nothing to answer. The a11y list claims 1.1.1 and its note says "Keep any audio challenge the provider offers reachable", but no example shows an audio alternative and the anatomy has no slot for one. Fix: remove `aria-hidden="true"` from the text challenge in `examples[0].html`, and add to `ai.usageHints`: "Let a text challenge be read; an image challenge needs the provider's audio alternative reachable next to it." (A text challenge hidden in the DOM buys no bot protection either, since the markup still carries it.)

### F3 (medium, CSS state): the disabled state paints only the panel, and nothing is disabled

`.atlas-captcha[data-disabled]` sets `background` and `color`, but every child resets its own colour (`.atlas-captcha__label`, `__challenge` and `__status` set `color`; `.atlas-captcha__refresh` sets its surface fill and link colour), so no text or control visibly changes, and the checkbox and the refresh button stay usable. Fix in section 108:

```css
.atlas-captcha[data-disabled] .atlas-captcha__label,
.atlas-captcha[data-disabled] .atlas-captcha__challenge,
.atlas-captcha[data-disabled] .atlas-captcha__status { color: var(--atlas-color-text-disabled); }
.atlas-captcha[data-disabled] .atlas-captcha__refresh { background: var(--atlas-color-bg-disabled); color: var(--atlas-color-text-disabled); cursor: not-allowed; pointer-events: none; }
```

Add to `ai.usageHints`: "data-disabled styles the box; also set disabled on the checkbox and the refresh button so they cannot be used." Add a fourth example "Disabled" (the verified markup with `data-disabled` on the root and `disabled` on the checkbox and refresh).

### F4 (medium, accessibility): the refresh button's border is the subtle divider colour, under 3:1 in both themes

`.atlas-captcha__refresh` uses `border: var(--atlas-border-default) solid var(--atlas-color-border-default)` (neutral.200 light, neutral.600 dark): 1.35:1 on the white surface in light and 2.47:1 on neutral.900 in dark, under the 3:1 of 1.4.11 that captcha claims. Every other control boundary uses `--atlas-color-border-input` (4.65:1 light, 9.67:1 dark on the surface). Fix: use `var(--atlas-color-border-input)` for the border and replace `--atlas-color-border-default` with `--atlas-color-border-input` in the spec's `tokens` list.

### F5 (low, semantic tokens): raw lengths and the icon size role holding a pointer target

- `.atlas-captcha__challenge` has `min-inline-size: 6rem;` and `letter-spacing: .12em;`. 6rem already exists as `--atlas-density-space-px96`; use it and add it to the spec's `tokens` list. `.12em` has no token (the tracking roles are 0, -0.01em, 0.02em and 0.08em): either switch to `var(--atlas-typography-overline-tracking)` (0.08em, slightly tighter) or add a dedicated tracking token.
- `.atlas-captcha__label` and `.atlas-captcha__refresh` hold the 24px minimum with `--atlas-size-icon-lg`; the pointer-target role exists at the same value: `--atlas-size-target-min` (1.5rem). Fix: use `var(--atlas-size-target-min)` in both and add it to the spec's `tokens` list. (`--atlas-size-icon-lg` stays for the challenge pill's `min-block-size`.)

### F6 (medium, visual consistency): the checkbox is left as the bare OS control

The examples use `<label class="atlas-captcha__label"><input type="checkbox"> …`, and section 108 never styles that input, so the box renders as the browser's own (~13px, platform-dependent) while every other Atlas checkbox is a 16px painted box (and data-grid sizes native checkboxes with `accent-color`). Fix, inside the `@layer atlas.components` block of section 108:

```css
.atlas-captcha__label input[type="checkbox"] { inline-size: var(--atlas-size-icon-sm); block-size: var(--atlas-size-icon-sm); margin: 0; accent-color: var(--atlas-color-action-primary-bg); }
```

Add `--atlas-size-icon-sm` and `--atlas-color-action-primary-bg` to the spec's `tokens` list. (Or adopt `.atlas-checkbox` markup inside the label if the painted tick is wanted.)

### F7 (low, contract and docs accuracy): `aria-labelledby` is listed, but the component is labelled with `aria-label`

The spec's `a11y.aria` is `["aria-labelledby", "aria-live"]`, the generated docs print it, but the component has no label element to point `aria-labelledby` at, the only example uses `aria-label="Verification"`, and the core contract's prop is `aria-label` (which the native contracts map). Fix: change `a11y.aria` in `_core/atlas.data.js` to `["aria-label", "aria-live"]` and rebuild.

### F8 (low, docs wording and omitted detail)

- `states[0].how` and `states[1].how` read "data-state=verified: .atlas-captcha__status states the outcome" (same broken-selector pattern as show-more F4 and count F6). Change to `verified: data-state="verified" turns the border to the success colour; the status line states the outcome in words` and `error: data-state="error" turns the border to the danger colour; the status line states the error in words`.
- `data-disabled` is listed under Variants and States with no example and no sentence saying what it does. Add the disabled example from F3.
- Keyboard row 3 says only "Enter: Asks for a new challenge from the refresh control"; a native button also activates on Space. Change `keys` to "Enter, Space".
- The examples show a challenge with no answer field; the Notes say the provider's script mounts inside the root. Extend that note: "the example challenge stands in for the provider's widget; the provider's answer field mounts inside the root."

## 8. affix (reviewed 23 Dec 2026)

Source read at main `c79e5a9` (Atlas 1.66.0): contract `_core/contracts/affix.json`, CSS section 109 in `_core/atlas.css`, spec in `_core/atlas.data.js`, generated `_core/docs/components.md`, `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/affix.json`).

Present and correct: HTML examples (three: currency at the start, unit at the end, disabled), CSS section 109, no JS enhancer (matches `jsEnhancer: null` and `js: none`; static markup), contract, docs, class registry, and the spec's 17 tokens match section 109 exactly; the three component tokens (root.bg, root.border, item.bg) match the CSS and their descriptions are accurate. Logical properties throughout (`padding-inline`, `border-inline-start`, flex row), so the start and end items mirror in RTL. Native keyboard (Tab into the input; the affixes are not focus stops), focus ring drawn on the group via `:focus-within` with the input's own outline removed. Text contrast passes in both themes: item text 11.17:1 light and 16.78:1 dark (neutral.800 on neutral.100; neutral.100 on neutral.950); root border `border-input` 4.65:1 light and 9.67:1 dark; focus ring 7.55:1 light and 9.35:1 dark. Target height met by the input inside (40px md; 44px on coarse pointers through the text-field's own `@media (pointer: coarse)` rule). Do's and Don'ts accurate and lean; nothing to remove except F8.

### F1 (medium, states and accessibility): the error state is invisible

Affix keeps `.atlas-text-field` on the input, so an invalid field is marked by `aria-invalid="true"` / `:user-invalid`, but `.atlas-affix__control.atlas-text-field { border: none; box-shadow: none; }` (specificity 0,2,0, line 12216, later in the sheet) overrides `.atlas-text-field:is([aria-invalid="true"], :user-invalid)` (same 0,2,0, line 4533), wiping both the danger border and the inset ring. Section 109 has no invalid rule and the spec's states list has no invalid state, though the component claims WCAG 3.3.2. Number-field, the sibling composite field, draws the error on its wrapper. Fix, inside the `@layer atlas.components` block of section 109:

```css
.atlas-affix:has(:is([aria-invalid="true"], :user-invalid)) { border-color: var(--atlas-color-action-danger-bg); box-shadow: inset 0 0 0 var(--atlas-border-default) var(--atlas-color-action-danger-bg); }
```

Add `--atlas-color-action-danger-bg` to the spec's `tokens` list, add a state `invalid` (`how`: `[aria-invalid="true"], :user-invalid`), and add a fourth example "Invalid" (the currency example with `aria-invalid="true"` on the input and a `.atlas-field__error` line under the affix).

### F2 (medium, accessibility): data-disabled styles the group but disables nothing

`.atlas-affix[data-disabled]` paints the root background and border and dims the item text, but the input stays editable unless the author also writes `disabled`. The contract's only prop is `data-disabled`, no note says to set `disabled` on the input, and a build made from the contract (or the four native contracts) gets a grey box with a live input. Conversely an input with `disabled` but no `data-disabled` leaves the root looking enabled (white surface, `border-input`) while only the input text greys, because `.atlas-affix__control.atlas-text-field` overrides the background and border that `.atlas-text-field:disabled` sets. Number-field derives the disabled look from `:has(.input:disabled)`. Fix in section 109:

```css
.atlas-affix:has(.atlas-affix__control:disabled) { background: var(--atlas-color-bg-disabled); border-color: var(--atlas-color-border-subtle); }
.atlas-affix:has(.atlas-affix__control:disabled) .atlas-affix__item { background: var(--atlas-color-bg-disabled); color: var(--atlas-color-text-disabled); }
```

The second rule also stops the item keeping `surface-sunken` (near-black in dark theme) inside a disabled field. Add to `ai.usageHints`: "Set disabled on the input; the group dims from the input's own disabled state (data-disabled is the documented hook for the same look)." Update the existing `[data-disabled] .atlas-affix__item` rule to set the background too.

### F3 (medium, states): the readonly state has no styling

`.atlas-text-field[readonly]` (0,2,0, line 4537) is overridden the same way by `.atlas-affix__control.atlas-text-field` (transparent background, no border), so a readonly input inside an affix looks editable. Section 109 has no readonly rule and the spec has no readonly state. Number-field uses `:has(.input[readonly])`. Fix in section 109:

```css
.atlas-affix:has(.atlas-affix__control[readonly]) { background: var(--atlas-color-bg-input-readonly); border-color: var(--atlas-color-border-default); }
```

Add `--atlas-color-bg-input-readonly` and `--atlas-color-border-default` to the spec's `tokens` list, and a state `readonly` (`how`: `[readonly]`).

### F4 (medium, contract consistency): the required control slot is marked optional in the contract

Status: fixed in 1.67.0 (commit 910b907, release v1.67.0) with the datetime F1 change in `_core/validate.mjs`; `control.required` is true in the core and four native contracts after rebuild.

Spec anatomy has `control` (`required: true`) and the docs print `.atlas-affix__control` as required, but `_core/contracts/affix.json` (and the four native contracts) has `"control": { "selector": ".atlas-affix__control", "required": false }`. Same cause as datetime F1: the control is also `.atlas-text-field`, so it is a nested component root, the slot scan in `_core/validate.mjs` skips it, and the relaxation loop in `_core/build.mjs` (line 1218) flips `required` to false. The fix recorded in datetime F1 (gather slot classes on a nested root without descending into it) resolves affix too; rebuild then.

### F5 (low, layout geometry): the group is 42px tall, 2px taller than a plain text field

The root's `min-block-size: var(--atlas-size-control-md)` is border-box (40px including its 1px borders), but the input inside keeps `.atlas-text-field`'s `min-block-size: var(--_h)` (40px), so the flex container grows to 40 + 2 = 42px (46px on coarse pointers instead of 44), and an affix row no longer lines up with a text field beside it. Number-field subtracts the border at the input (`min-block-size: calc(var(--_h) - var(--atlas-border-default) * 2)`). Fix in section 109, keeping the text field's own coarse-pointer rule alive (a min-block-size here would override it):

```css
.atlas-affix__control.atlas-text-field { margin-block: calc(var(--atlas-border-default) * -1); }
```

The same overlap trick the number-field steppers use: the 40px (44px coarse) input fits the 38px content box and the group is exactly 40px (44px coarse).

### F6 (low, variants and visuals): no size support, no hover, and data-size on the inner input breaks the group

Affix is hard-wired to md (`min-block-size: var(--atlas-size-control-md)`, item at body-small), while `.atlas-text-field[data-size="sm"|"lg"]` still applies to the input inside it: `data-size="lg"` makes the input 48px inside a group that still claims 40px, and `sm` shrinks the text but not the group. Number-field supports `data-size` sm/md/lg through `--_h`. Fix: either add `data-size` sm/md/lg to affix and its spec (root `--_h`, root min-block-size on `--_h`, item type at body-small on sm), or add a Don't: "Do not put data-size on the input inside an affix: the group has one size."

Hover: text-field and number-field turn their border to `border-strong` on hover; affix has no hover rule, and the input's own hover rule only changes its borderless border-color. Add:

```css
.atlas-affix:not([data-disabled]):hover:has(.atlas-affix__control:not(:disabled, [readonly])) { border-color: var(--atlas-color-border-strong); }
```

and `--atlas-color-border-strong` to the spec's `tokens` list.

### F7 (medium, visual and accessibility): fill alone separates the fixed part from the editable part, at 1.17:1

`.atlas-affix__item`'s fill is `surface-sunken` (neutral.100 light, neutral.950 dark) against the field's `surface` (white light, neutral.900 dark): 1.17:1 light and 1.16:1 dark, under the 3:1 of 1.4.11, with no divider line between the item and the input. The prefix reads like placeholder text in the field for anyone with low contrast sensitivity. Fix: draw the inner edge of the item with the input boundary colour (4.65:1 light, 9.67:1 dark), whichever side the item is on:

```css
.atlas-affix__item:first-child { border-inline-end: var(--atlas-border-default) solid var(--atlas-color-border-input); }
.atlas-affix__item:last-child { border-inline-start: var(--atlas-border-default) solid var(--atlas-color-border-input); }
```

Add `--atlas-color-border-input` to the spec's `tokens` list.

### F8 (low, cleanup): a dead rule

`.atlas-affix__item + .atlas-affix__control { border-inline-start: 0; }` (line 12215) removes a border the control never has: `.atlas-affix__control.atlas-text-field` sets `border: var(--atlas-border-none)` on every side, so the sibling rule changes nothing. Remove it (with F7, the divider belongs on the item).

### F9 (low, docs): the disabled example repeats the field label

Example 3 is label "Account", item "Account", value "0000 1234 5678 9012": the affix repeats the label instead of carrying a code, unit or domain, and the value is formatted like a card number under an account label. It shows the disabled paint but not the component's job. Fix: change the label to "Account number" and the item to "IBAN" (or keep a currency item), so the affix carries information.

### F10 (low, docs wording): state lines read like broken selectors

`states[0].how` is `:focus-within on .atlas-affix` and `states[1].how` is `data-disabled`, so the docs and contract print "focus (`:focus-within on .atlas-affix`), disabled (`data-disabled`)". Match the load-more convention (show-more F4): `focus: the group's border and outline turn to the focus colour while the input has focus` and `disabled: data-disabled dims the group; set disabled on the input as well (see F2)`.

## Reviewed

1. show-more (1.66.0): F1-F5 recorded, not applied.
2. load-more (1.66.0): F1-F2 recorded, not applied.
3. datetime (1.66.0): F1-F6 recorded, not applied.
4. count (1.66.0): F1-F8 recorded, not applied.
5. footer (1.66.0): F1-F6 recorded, not applied.
6. coachmark (1.66.0): F1-F8 recorded, not applied.
7. captcha (1.66.0): F1-F8 recorded, not applied.
8. affix (1.66.0): F1-F10 recorded, not applied.
