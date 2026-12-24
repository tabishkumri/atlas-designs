# Atlas Design: component review notes (11)

Entry for calendar (11 of 116), reviewed 24 Dec 2026 at Atlas 1.66.0, main `2bbaeca`. Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md`, before its `## Reviewed` list, and set the cursor to 11 of 116, next: checkbox (12 of 116). That file's cursor still reads 8 of 116, next button; the 09-10 and 11 entries wait to be merged when a full-file write or the Mac is available.

## 11. calendar (reviewed 24 Dec 2026)

Source read at main `2bbaeca` (Atlas 1.66.0): contract `_core/contracts/calendar.json`, CSS section 76 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/051-calendar.js` on the shared engine `_core/src/050-shared-calendar-engine-for-extended.js` (shared with date-range), generated `_core/docs/components.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/calendar.json`).

Status: F3 fixed in 1.67.0 (commit 910b907); the other findings are open and recorded below. The Mac is reachable again (24 Dec 2026), so the remaining fixes go through the build, proof, commit, push, tag and release loop.

Present and correct: three HTML examples (canonical with native fallback, limits and disabled dates, Monday first with Today shortcut and small size), CSS section 76, JS enhancer `051-calendar.js` on the shared `050` engine, contract, docs, class registry, and a token list matching section 76 exactly (47 names each way). The three component tokens (`calendar.root.bg`, `.text`, `.border`) point at semantic roles; their descriptions are accurate here, since the navigation chevrons do draw in the root text ink. Keyboard matches the APG inline date grid: roving tabindex with one tab stop, arrows by day or week, Home/End to the week's ends, PageUp/PageDown by month, Shift+PageUp/PageDown by year, Enter/Space to select; disabled days stay focusable with `aria-disabled`; the grid is labelled by its month title and month changes go to a polite live region; each day button has a full date name; selected is a filled cell and today a border plus underline, so neither is colour alone; no raw colours; spacing, type, radius, border and motion go through semantic or component tokens; the focus ring comes from the global `:where(:focus-visible)` rule. Without JavaScript the native date input shows. Nothing in the contract is dead weight; the Do/Don't are thin (F10). Section 76's `text-underline-offset: 0.25em` is already named in the systemic underline note above.

### F1 (high, accessibility): the sm and lg size rules override the 44px coarse-pointer target

Section 76 sets the coarse pointer rule on `.atlas-calendar` (specificity 0,1,0):

```css
@media (pointer: coarse) { .atlas-calendar { --_day: max(var(--atlas-size-control-md), var(--atlas-size-tap-target)); } }
```

but `.atlas-calendar[data-size="sm"]` and `[data-size="lg"]` (0,2,0) are declared before it and set `--_day` to `control-sm` / `control-lg` directly, so they win on touch. A small calendar stays at 32px (24px at compact density) and a large one at 48px (40px at compact density), against `minTarget` "24px floor at compact density, 44px on coarse pointers". Both rules also repeat `--_fs: var(--atlas-typography-body-small-size)`, which is already the root value. Fix the media rule to match the same specificity, placed after the size rules, and drop the repeated `--_fs`:

```css
.atlas-calendar[data-size="sm"] { --_day: var(--atlas-size-control-sm); }
.atlas-calendar[data-size="lg"] { --_day: var(--atlas-size-control-lg); }
@media (pointer: coarse) {
  .atlas-calendar,
  .atlas-calendar[data-size] { --_day: max(var(--atlas-size-control-md), var(--atlas-size-tap-target)); }
}
```

Date-range repeats the same override at section 77 (`.atlas-date-range[data-size="sm"] .atlas-calendar`, 0,3,0) and should get the same coarse rule when date-range is reviewed.

### F2 (medium, component API): the documented cssHook `--atlas-calendar-day-size` does nothing

The spec's `api.cssHooks` lists `--atlas-calendar-day-size`, so the docs and contract offer it as the way to size the calendar's cells, but section 76 never reads that name: it sets an internal `--_day` and uses it for the nav size, the day block size and the day max inline size. It is the only non-JS-set cssHook among the 55 that is absent from `atlas.css` (the others, such as `--atlas-lightbox-thumb-size`, are read as `var(--hook, fallback)`). A consumer setting `--atlas-calendar-day-size: 3rem` gets no effect. Fix in section 76: define one local on the root that reads the hook, then use it in the three sizing consumers:

```css
.atlas-calendar { ... --_cell: var(--atlas-calendar-day-size, var(--_day)); ... }
.atlas-calendar__nav, .atlas-calendar__nav-gap { inline-size: var(--_cell); block-size: var(--_cell); ... }
.atlas-calendar__day { max-inline-size: calc(var(--_cell) * 1.15); block-size: var(--_cell); ... }
```

and add `--atlas-calendar-day-size` to the calendar spec's `tokens` list (the list must match the section's `var()` names; lightbox and rating list their hooks the same way). Date-range renders its grid under an `.atlas-calendar` root too, so the fallback covers it.

### F3 (medium, contract): the contract props drop `data-atlas-numerals` and `data-atlas-readonly`

Status: fixed in 1.67.0 (commit 910b907, release v1.67.0). The contract builder seeds props from spec.api.attributes; calendar's core contract and all four native contracts carry `data-atlas-numerals` (string) and `data-atlas-readonly` (boolean), checked after rebuild with the drift and validation checks passing.

The spec's `api.attributes` and the docs' API line list twelve attributes, including `data-atlas-numerals` and `data-atlas-readonly`, and the JS reads both; `data-atlas-readonly` is even a state selector in the same contract (`[data-atlas-readonly]`). The contract's `props` object (and all four native contracts) has only eleven: both are missing because the contract builder seeds props from the attributes used in examples plus a scan, and no example uses numerals or readonly. A consumer building from the contract cannot see either. Fix in `_core/build.mjs`'s contract builder: seed `props` from every entry in `spec.api.attributes` (`data-atlas-numerals` string, `data-atlas-readonly` boolean) before merging example attributes, then rebuild the core contract and the four native contracts. Do the same for any other component whose API-only attributes miss its contract props.

### F4 (medium, accessibility and behaviour): the read-only state is neither styled nor announced, and a root-disabled calendar still changes month

`data-atlas-readonly` is documented in the API and contract states, and `select()` silently returns when it is set, but section 76 has no rule for `[data-atlas-readonly]` and the engine does not expose it: days keep hover background, pointer cursor and no disabled or read-only state in the accessibility tree, so a read-only calendar looks and reads as selectable and ignores clicks. Separately, `aria-disabled="true"` on the root reaches the days (`isDisabled` checks it, so they get `aria-disabled` and the disabled styling) but not the month navigation: `paint()` sets prev/next `aria-disabled` from min/max only, so the arrows still change month on a disabled calendar even though the CSS shows `cursor: not-allowed` on them. Fix:

- In `050-shared-calendar-engine-for-extended.js`, let `paint()` take a lock into account for the nav buttons (`prev`/`next` `aria-disabled` also true when an `o.locked?.()` getter returns true, and the click handler already refuses `aria-disabled` nav), and set `aria-readonly="true"` on the grid table when an `o.readonly?.()` getter returns true.
- In `051-calendar.js`, pass `locked: () => el.getAttribute('aria-disabled') === 'true'` and `readonly: () => el.hasAttribute('data-atlas-readonly')` to `createEngine`; return early in the footer click handler (`if (locked()) return;`) so Today does not move focus on a locked calendar.
- In section 76 add the read-only affordance:

```css
.atlas-calendar[data-atlas-readonly] .atlas-calendar__day,
.atlas-calendar[data-atlas-readonly] .atlas-calendar__action { cursor: default; }
.atlas-calendar[data-atlas-readonly] .atlas-calendar__day:hover,
.atlas-calendar[data-atlas-readonly] .atlas-calendar__action:hover { background: transparent; }
```

- Add `aria-readonly` to the spec's `a11y.aria` list and note that read-only keeps month navigation and focus but cannot change the value; add a read-only or disabled example so both states appear in the docs.

### F5 (medium, accessibility and contract): `a11y.name.from` is `["text"]` for a `role="group"` root, and `aria-labelledby` is missing from the props

The calendar root gets `role="group"` (JS sets it when absent). A group takes no name from its contents; it is named only by `aria-label` or `aria-labelledby`, and the JS honours both (it checks `aria-labelledby` and keeps the consumer's value, and falls back to `aria-label`). The contract and the four native contracts say `a11y.name.from: ["text"]` and list only an `aria-label` prop, the same defect recorded for button-group (G1). The spec's `a11y.aria` already lists `aria-labelledby`. Fix in the contract generator: for a role that takes no name from contents, set `a11y.name.from` to `["aria-label", "aria-labelledby"]` and add `aria-labelledby` as a string prop (mapping it to the label semantics in the four native contracts), then rebuild. Update the spec's Do from "Give the calendar an accessible name (aria-label)" to "Name the calendar with aria-label or aria-labelledby" so it matches the API and date-range's own Do.

### F6 (medium, docs accuracy): the description stops mid-sentence

The spec `description`, the contract `description`, every generated doc and all four native contracts carry: "Inline month grid for picking one date. Native date input as fallback, APG grid keyboard, min, max, disabled dates, week start and ." The sentence was cut off. Fix in the spec in `_core/atlas.data.js`: "Inline month grid for picking one date. Native date input as fallback, APG grid keyboard, min, max, disabled dates, week start and locale." Then rebuild so the contract, docs and native contracts pick it up.

### F7 (low, anatomy and contract): the JS-built structural parts are not in the anatomy, including the state carriers

The spec anatomy and contract slots list root, fallback, months, header, nav, grid and day. Section 76 and `051-calendar.js` also build and style `.atlas-calendar__month`, `.atlas-calendar__title` (the target of the grid's `aria-labelledby`), `.atlas-calendar__live` (the polite status region), `.atlas-calendar__cell` (the `td role="gridcell"` that carries `aria-selected` and the range `data-range`/`data-preview`), `.atlas-calendar__footer` and `.atlas-calendar__action` (the Today button added by `data-atlas-show-today`); the contract's selected and today state selectors and date-range's band all key off parts that are in no anatomy. Fix: append to the calendar spec's `anatomy` before `day` (or after it as optional JS parts), matching the existing "(built by JS)" convention:

```json
{ "part": "month", "selector": ".atlas-calendar__month", "required": false, "el": "div (built by JS)" },
{ "part": "title", "selector": ".atlas-calendar__title", "required": false, "el": "div (built by JS)" },
{ "part": "live", "selector": ".atlas-calendar__live", "required": false, "el": "div role=status (built by JS)" },
{ "part": "cell", "selector": ".atlas-calendar__cell", "required": false, "el": "td role=gridcell (built by JS)" },
{ "part": "footer", "selector": ".atlas-calendar__footer", "required": false, "el": "div (built by JS)" },
{ "part": "action", "selector": ".atlas-calendar__action", "required": false, "el": "button (built by JS)" }
```

Then rebuild the contract, docs and native contracts. `.atlas-calendar__nav-gap` and `.atlas-calendar__blank` are presentation helpers and can stay out.

### F8 (low, behaviour and docs): enhancing the fallback drops its `required` and `disabled` attributes

`init` reads the native `input[type="date"]` for name, value, min, max and its label, then calls `native.remove()` and appends a hidden input with the name and value only. A `required` date field silently stops being validated once the script runs (a hidden input cannot take part in constraint validation), and a `disabled` fallback becomes an enabled hidden input. Fix in `051-calendar.js`: before removing the native input, map its disabled state to the root (`if (native.disabled) el.setAttribute('aria-disabled', 'true')`, which `sync()` already turns into `hidden.disabled`), and add to `a11y.notes` (and a usage hint): "The script replaces the fallback input with a hidden one; `required` is not enforced after enhancement, so validate `atlasCalendar.value` in your form's submit handler." Do not leave the docs implying the fallback's attributes carry over.

### F9 (low, CSS stacking): the focused day uses the base layer instead of lifting above its neighbours

`.atlas-calendar__day:focus-visible { ... z-index: var(--atlas-layer-base); }` sets z-index 0 (`--atlas-layer-base` is `--atlas-p-z-0`). The cells are positioned, so an earlier day's 2px-offset focus ring paints in tree order under the next cell's fill, and a selected neighbour can cover the ring, exactly the defect recorded for button-group G3 and split-button. Fix in section 76:

```css
.atlas-calendar__day:focus-visible { outline: var(--atlas-border-emphasis) solid var(--atlas-color-border-focus); outline-offset: var(--atlas-focus-ring-offset); z-index: calc(var(--atlas-layer-base) + 1); }
```

### F10 (low, docs and usage): the embedded variant and two attributes are unexplained, and the Do/Don't do not teach the API

`data-variant="embedded"` is a documented variant with CSS (drops the frame, padding, radius, background and width cap) but no example and no sentence saying what it is for; `data-atlas-show-today` and `data-atlas-name` appear only in example titles or not at all (`data-atlas-name` is in no usage hint, though a JS-only calendar needs it to submit a value); `data-atlas-numerals` is in no example. The Don't "Rely on colour alone to show the selected date" describes the component's own CSS rather than something the caller controls. Fix in the spec then rebuild:

- Add a fourth example, "Embedded in a panel": `<div class="atlas-calendar" data-variant="embedded" data-atlas-calendar data-atlas-name="due" aria-label="Due date"></div>`.
- Add usage hints: "data-variant=\"embedded\" drops the frame, padding and width cap for an inline calendar inside a panel; data-atlas-show-today adds a Today shortcut; data-atlas-numerals picks the numbering system (for example arab); data-atlas-name names the submitted field."
- Do: "Name the calendar with aria-label or aria-labelledby" (F5); "Set data-atlas-name, or keep the fallback input's name, so the chosen date submits with the form"; "Set min and max when the range is known".
- Don't: "Use a calendar to enter a birth date years back (use typed entry)"; "Override the selected fill or today's border so the state is colour alone" (replaces the current wording).

### F11 (low, semantic token roles): the 24px floors use the icon role, and the 20rem cap is raw

Three small token corrections in section 76, all with no visual change:

- `.atlas-calendar__nav, .atlas-calendar__nav-gap { min-inline-size: var(--atlas-size-icon-lg); min-block-size: var(--atlas-size-icon-lg); }` and `.atlas-calendar__action { min-block-size: max(var(--atlas-size-control-sm), var(--atlas-size-icon-lg)); }` hold the 24px pointer minimum with an icon role. `--atlas-size-target-min` is the same 1.5rem role (the fix already recorded for show-more F2 and footer F2): use it in both rules, keep `--atlas-size-icon-sm` for the chevrons, and swap `--atlas-size-icon-lg` for `--atlas-size-target-min` in the spec's tokens list.
- `max-inline-size: 20rem` on the root is the same raw 20rem recorded for coachmark F7 (tooltip, hover-card, tour, combobox, menu). Add calendar to that list and use the one measure role added there (for example `--atlas-size-measure-compact: 20rem`) rather than a calendar-only token. The same 20rem appears again in section 77 for date-range.
- `max-inline-size: calc(var(--_day) * 1.15)` is the only raw ratio in the section; either keep it with a comment saying the day cell may grow 15% wider than tall, or move the ratio to a named local on the root. The 1px visually-hidden values are the shared sr-only pattern.
