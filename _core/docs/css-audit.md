# Atlas Design 1.90.0 CSS3 audit

Audit of `_core/atlas.css` and `_core/src/*.js` against modern CSS3, the Atlas architecture rules and WCAG 2.2 AA, performed on 18 December 2026 for release 1.66.0 and carried forward through 1.90.0 (1.68.0 and 1.69.0 change no stylesheet rule, only the docs browser, its data and its checks); 1.67.1 swapped one declaration for a token alias of the same value, 1.67.2 added three declarations inside two fab rules (the lg extended label takes the heading-h5 leading and weight, and the fixed FAB scroll padding adds the offset-block and safe-area terms), 1.67.3 changed no stylesheet rule (field component review fixes are spec, contract and enhancer changes only), 1.67.4 added one rule for the file-upload review (.atlas-file-upload__list:empty hides the empty list the enhancer creates up front) and removed two dead ones (a duplicate flex-wrap and background rule for the progress row and a duplicate flex-wrap for the error row), 1.67.5 added two filter-bar rules for the filter-bar review (a coarse-pointer rule giving the bar buttons the 44px tap target and a disabled chip remove button colour) and removed one redundant align-self rule, and 1.67.6 added one rule for the icon-button review (the disabled look keeps the disabled fill for the secondary, primary and danger looks while the ghost and default looks stay borderless), 1.67.7 changed the inline-edit section for the inline-edit review (a coarse-pointer rule for the 44px tap target, an outlined read-only rule, the read-only and disabled selectors widened from button to the display part, and four declaration values swapped to the semantic target, border and component ink tokens), and 1.67.8 changes the listbox section for the listbox review (two cursor rules for the disabled and read-only listbox options, and two declaration values swapped to the semantic target-minimum and danger-border tokens), and 1.67.9 changes the time-picker section for the time-picker review (the invalid rule scoped to editable inputs and covering native :user-invalid, the state, toggle, popup and option colours moved to new component tokens, the input and list typography moved to the body roles, and the 24px floors moved to the target-minimum role), 1.67.10 changes the toggle-button section for the toggle-button review (the hover and active rules skip pressed and disabled buttons, the pressed check glyph becomes a clipped shape that keeps its direction in RTL pages, the icon slot leads the label, the lg size takes the heading-h5 leading, the fills, outlines and ink move to the expanded component token layer, and the pressed state joins the forced-colors block), and 1.67.11 changes the transfer-list section for the transfer-list review (the coarse-pointer rule now outranks both data-size rules, the 24px row floors use the target-minimum role, right-to-left rules mirror the horizontal move arrows, the redundant move-button disabled cursor rule is dropped, and the list outline, invalid ring, option hover and selected fills and read-only and disabled surfaces move to the expanded component token layer), with no other rule changed, and 1.70.0 changes the password-field, number-field and pin-input sections for their review (password-field: the invalid border and inset ring use the border-danger role, the 24px target uses the target-minimum role, the coarse-pointer input padding clears the 44px toggle, the dead hover rule is removed; number-field: the hover guard skips a disabled field; pin-input: the invalid border uses border-danger, the focus-within cell frame uses the focus border, the dead hover rule is removed, split digits use the component tokens, and data-atlas-complete also styles the split digits), and 1.71.0 changes the radio-group section for its review (the hover ring skips checked, disabled and invalid radios, the item and input use the body-base typography with logical margins and the target-minimum floor, the ring states move to component tokens, the dot inset uses the border-emphasis width, and the invalid ring uses the danger border role), and 1.72.0 changes the range-slider section for the range-slider review (the md and lg thumb floors read max(density, target-minimum), sm reads the target-minimum role, the active thumb paints above its sibling with isolation and the sticky layer, and forced-colors paints the track, fill, ticks and thumb), and 1.73.0 changes the rating section for the rating review (one glyph per item centred in the item grid with the half and whole labels no longer overlapping, the target floors read the target-minimum role, the hover and fill previews skip disabled fieldsets and aria-disabled, the invalid state colours the fill as well as the empty outline, the static display is keyed on role=img with a 10-star cap, the focus ring moves to the focused half label, the hidden input matches the visually-hidden utility, the no-op read-only colour override is dropped, and forced-colors paints the rating stars), and 1.74.0 changes the search-field section for the search-field review (the clear button and the input end padding share one --_clear size so text no longer runs under the button at lg or on coarse pointers, the input typography moves from heading-h6 to the body-base role, the disabled placeholder dims, the invalid outline and inset ring use the new border-invalid component token, the hover rule skips read-only fields, the clear button skips hover and active when disabled and a disabled input's clear is inert, and the input transitions border and outline colour, and 1.75.0 changes the segmented-control section for the segmented-control review (the selected segment gains an inset bottom bar and forced-colors paints the checked and disabled-checked segment, the coarse-pointer rule raises the inline size to the tap target and the 24px floors move to the target-minimum role, the focus ring moves inside the label edge, the invalid outline uses the new component token, the sm label keeps the body-small leading and lg takes the heading-h5 size and leading, the legend gets label-medium typography and a visible legend sits above the track), and 1.76.0 changes the select section for the select review (the picker icon hides only inside the required chevron wrapper, the filled and flush option fills move behind @supports not (appearance: base-select) so the styled open list keeps its hover and chosen fills, the three hover outlines read the new select.control.border-hover component token, the open list option rows floor on the target-minimum role with a coarse-pointer 44px rule, the control and grouped option typography move to body-base, and the open list height cap reads the px128 density token), and 1.77.0 changes the slider section for the slider review (the thumb and control box use the target-minimum role with the 44px track box on coarse pointers, the dual rail reads custom properties and follows disabled and invalid through :has(), the thumb, progress and rail read the slider.input.bg component token, the fill gradients take their direction from --_to with a :dir(rtl) override, and the control height floors on the target-minimum role), and 1.78.0 changes the split-button section for the split-button review (the outer corner radii move to equal-specificity rules after the zeroed shorthand, the toggle floor reads the target-minimum role and a coarse-pointer block raises both halves to the tap target), and 1.79.0 changes the switch section for the switch review (the hover, tone and disabled rules exclude each other, the invalid state draws an outer ring with a surface offset, the thumb translate follows --_dir in RTL, the busy state blocks pointer changes, the label takes the body-base role and the target-minimum floor, and the label, state and disabled colours move to component tokens), and 1.80.0 changes the tag-input section for the tag-input review (the invalid cue is scoped to enabled, editable controls and drawn as a real outline with a forced-colors fallback, the chips, remove button, suggestions and options move to component tokens with a visible disabled chip and a 3:1 read-only outline, the field text uses body roles, the raw rem lengths become density tokens, and the chip and remove floors use the target-minimum role), and 1.81.0 changes the text-field section for the text-field review (the explicit outline appearance rule is dropped so the base looks rule no longer overrides disabled, read-only and invalid, the invalid cue applies only to editable fields and uses a real emphasis border with a forced-colors rule, the hover, disabled and read-only colours move to component tokens with a visible 3:1 disabled outline, the control text and placeholder read component tokens, the lg size takes the body-large role, and the email, URL and tel comment describes the real alignment), and 1.82.0 changes the textarea section for the textarea review (the section collapses to one base block with a size-aware coarse height, the invalid cue applies only to editable fields and never loses to hover, hover reads its own component token, disabled and read-only edges clear 3:1 through component tokens, the invalid outline uses the danger border role as a real emphasis border with a forced-colors rule, the large size takes the body-large role, and the counter styles its at-the-limit state), and 1.83.0 changes the time-picker section for the time-picker review (the hover outline reads the input-hover role and stays off the invalid state, the invalid cue is a real emphasis border with a forced-colors rule, the disabled outline takes the strong border role, and the read-only field and popup keep the field outline), and 1.84.0 changes the toggle-button section for the toggle-button review (the disabled outline reads the strong border role, the disabled ink the muted placeholder colour, and the large size takes the body-large role), and 1.85.0 changes the accordion section for the accordion review (the summary hover and panel ink move to component tokens, the divider reads the root outline token, and the chevron becomes a clipped shape that keeps pointing down in right-to-left pages and forced colors), and 1.86.0 changes the alert section for the alert review (the alert text takes the body-base role and the icon centring reads its leading, the duplicated :has rule is gone, and the outlines and soft washes move to component tokens), and 1.87.0 changes the alert-dialog section for the alert-dialog review (the dialog text takes body-base and the title heading-h5, and the tone discs, scrim, elevation and description ink move to component tokens), and 1.88.0 changes the banner section for the banner review (the banner text takes body-base and the icon and dismiss margins read its leading, and the tone discs and soft washes move to component tokens), and 1.89.0 changes the bottom-navigation section for its review (the active ink, outline, indicator, nav surface, hover, selected and badge colours move to component tokens, and the badge reads the body-small leading), and 1.90.0 changes the bottom-sheet section for its review (the sheet text takes body-base and the title heading-h5, and the scrim, elevations, handle, body ink, footer divider and close button move to component tokens)). Scope: the complete stylesheet (13,271 lines, 2,933 style rules, 8 cascade layers, 11 `@keyframes`, 124 component and foundation sections) and the 93 script modules that assemble `_core/atlas.js` (10,886 lines).

## Method

Every rule and declaration was parsed out of the stylesheet with its enclosing `@layer`, `@media`, `@supports`, `@container` and `@keyframes` context, then counted by hand and by script against each audit axis below. The same run checked the rendered stylesheet in the build and in Chromium, Firefox and WebKit through the existing gates: build and `--check`, `node --check`, validator good and bad fixtures, lifecycle proof, DTCG schema, smoke harness and three-engine smoke, seven-width smoke, canvas proof, headless proof, axe, visual baselines, kit, and a browser parse of the stylesheet to confirm every rule and declaration stayed valid.

## Findings

12 findings: 1 high, 4 medium, 5 low, 2 informational. 8 fixed in CSS or JS, 2 documented as accepted with their reason, 2 verified clean and now guarded by the build.

| Id | Severity | Area | Evidence | Status |
|---|---|---|---|---|
| F1 | High | Correctness | 1.65.0 line 4492, `.atlas-field[data-label-position="floating"] > .atlas-field__label`: a stray comment close inside the declaration made the browser drop `transform` and `transition`, so floating labels lost their offset transition and the icon offset transform | Fixed: comment repaired; both declarations parse again |
| F2 | Medium | Accessibility | No `@media (forced-colors: active)` anywhere; checked controls and selected rows relied on background colour and inset box-shadow, both dropped in Windows High Contrast | Fixed: forced-colors block in `atlas.overrides` uses system `Highlight`/`HighlightText`, adds a selected-row border, keeps chart series colours, and pins the focus ring to Highlight |
| F3 | Medium | Print | No `@media print` rules; sticky chrome, overlays, toasts and motion printed as on screen | Fixed: print block hides overlays and floating chrome, rests sticky elements, drops animation and transition, pins light colour scheme and releases full-height covers |
| F4 | Medium | Forms, colour | No `:-webkit-autofill` rule; browser autofill painted a light field over dark surfaces | Fixed: autofill text-fill, caret and inset surface come from tokens |
| F5 | Medium | Cascade | 8 style rules sat outside every layer (the `::view-transition-*` rules and their reduced-motion reset) | Fixed: moved into `atlas.utilities`; 0 unlayered style rules remain |
| F6 | Low | Stacking | `z-index: 1` literal on the floating field label, the only z-index in the stylesheet not derived from a layer token | Fixed: `calc(var(--atlas-layer-base) + 1)` |
| F7 | Low | Script | `_core/src/074-copy-button.js` wrote a raw `style.cssText` inline string for the legacy copy textarea | Fixed: `.atlas-copy-buffer` class using tokens; script writes no raw inline style |
| F8 | Low | Tokens, typography | `text-decoration-thickness: 1px` literal in 4 rules | Fixed: `var(--atlas-border-default)` (1px) |
| F9 | Low | Tokens, layout | 65 public override-hook defaults carry a raw numeric literal (`var(--atlas-dialog-max-inline-size, 32rem)` and similar; 53 unique hooks) | Accepted: these are documented per-component override API defaults, not token definitions; token values stay in Tokens and no colour literal exists outside Tokens |
| F10 | Low | Layout, container queries | Component-local thresholds are raw rem values: table column widths 8/12/16rem, data-grid minimum column 7rem, chart plot 30 and 40rem, container-query thresholds 20/24/30/36/40rem | Accepted: intrinsic component thresholds, not viewport breakpoints; seven-width and three-engine runs prove no narrow-viewport overflow; candidates for component tokens in a later release |
| F11 | Info | Forms, states | `:invalid` is not used (0 occurrences); errors use `:user-invalid` (17) and `[aria-invalid]` (30); readonly uses `[readonly]` (20) | Verified clean |
| F12 | Info | Duplication, script | 0 unused classes (813 defined, all referenced), 0 unused keyframes, 0 duplicate rule blocks in the same condition; 22 `innerHTML` writes are static icon strings with no interpolation; no `eval`, `new Function` or `Math.random`; 52 state writes use `style.setProperty` on custom properties only | Verified clean |

## Cascade layers

| Check | Count | Result |
|---|---|---|
| Declared layer order | 8: reset, tokens, base, layout, components, patterns, utilities, overrides | Ordered before any rule |
| Layer declaration blocks | tokens 1, reset 1, base 3, layout 1, components 115, patterns 1, utilities 3, overrides 1 | All rules layered |
| Style rules outside any layer | 0 | Pass |
| `!important` | 1, `[hidden]:not([hidden="until-found"])` in Reset | Pass, build fails on any more |
| `@layer` escape hatch | `atlas.overrides` is last, so app CSS and the new print/forced-colors block win without `!important` | Pass |
| Top-level at-rules | `@property` 3, `@keyframes` 11, `@view-transition` 1 | Registered properties and keyframes stay top level by specification |
| Highest specificity carrier | `:where()` wraps base element selectors (65 selectors) and `:is()`/`:has()` carry state (136 / 108) | Specificity held low; no ID selectors |

## Tokens

| Check | Count | Result |
|---|---|---|
| Direct primitive references outside Tokens | 0 (allowlist empty) | Pass, enforced |
| Raw colour literals outside Tokens | 0 hex, 0 `rgb()`/`hsl()`/`oklch()` etc. | Pass, enforced |
| `color-mix()` | 52, all `in oklab` | Interpolates in a perceptual space |
| Raw length literals outside Tokens | 185 tokens: 38 zeros, 78 px/rem fixed, 30 em, 2 ch, 402 percent, 24 viewport-height pairs, 15 viewport-width guards | Documented in F9 and F10; no colour or border/radius/type/shadow literal |
| `var()` direct literal fallbacks | 141: 74 internal (`--_*` state values), 67 public override hooks | Documented in F9 |
| Semantic colour/tokens consumed by CSS | 379 semantic and 441 component tokens; 600 internal token consumers, 0 orphaned | Pass, token consumer graph enforced |
| Fluid clamp tokens | 1 (`font.size.fluid-32-40`), emitted as its clamp expression, 8 `clamp()` uses in CSS | Pass, build compares expression to CSS |

## Layout

| Check | Count | Result |
|---|---|---|
| Physical layout properties (`left`, `right`, `width`, `height`, `margin-left`, `padding-right`, `border-top`, ...) | 0 | Pass, enforced |
| Direction-physical keywords (`text-align/float/clear: left|right`) | 0 (`float: none` reset only) | Pass |
| Logical property uses | margin-inline 63, margin-block 111, padding-inline 160, padding-block 119, inset-inline 101, inset-block 94, border-inline 76, border-block 98 | Pass |
| Viewport `@media` width queries | 30 queries, 31 width conditions, all bound to `breakpoint.*` primitives | Pass, build substitutes and fails stray literals |
| Container queries | 7 `@container` rules, 7 `container-type` declarations (6 inline-size, 1 size) and 5 named containers | Component-level responsiveness where the container is the right axis |
| Grid usage | auto-fit grid, 1-12 column presets, dense flow, span/row-span, responsive span collapse | Pass |
| Fixed widths that could break narrow viewports | None found; max-inline and scroll wrappers guard wide tables, grids and charts; seven-width run clean | Pass |
| Overflow | `overflow: auto/hidden/clip` applied on scroll wrappers, chips and visually hidden utilities only | Pass |

## Colour and contrast

| Check | Count | Result |
|---|---|---|
| `color-scheme` | 7 declarations: light on `:root`, dark for `data-theme="dark"`, `light dark` for `auto` and print pins light | Pass |
| Focus visible | 94 `:focus-visible` selectors, 4 `:focus-within`; global `:where(:focus-visible)` ring from border/focus tokens with offset token | Pass |
| Outline removal pairing | Every `outline: none/0` in a component section sits beside a `:focus-visible`, `:focus-within` or `:has(:focus-visible)` replacement (wrapper rings for number-field, combobox, date-picker, affix, command palette) | Pass, enforced |
| Forced colors / high contrast | New `@media (forced-colors: active)` block; `data-contrast="high"` tokens and `prefers-contrast: more` token switch; high-contrast coverage matrix 296 pairs, 2,368 checks | Pass |
| Print | New `@media print` block | Pass |
| Selection, visited, caret, marker | `::selection` 1, `:visited` 2, `caret-color` 3, `::marker` 1, `accent-color` 3, `scrollbar-color` 1 | Pass |
| Autofill | `:-webkit-autofill` rules in overrides using text, caret and surface tokens | Pass |
| Reduced transparency | 1 rule turns the blurred dialog backdrop off | Pass |

## Typography

| Check | Count | Result |
|---|---|---|
| Fluid sizing | 1 clamp token and 8 `clamp()` uses, including calendar day sizing | Pass |
| Font fallback stacks | Display and sans: `'ABeeZee'`/`'Inter'` followed by ui-sans-serif, system-ui, `-apple-system`, Segoe UI, Tahoma, Helvetica Neue, Arial, sans-serif; mono: ui-monospace, SF Mono, Menlo, Consolas, Liberation Mono, monospace | Pass |
| Language coverage | self-hosted ABeeZee latin and latin-ext (4 faces), Inter variable latin 400-700 normal and italic (2 faces), `unicode-range` set; `:lang(ja/zh/ko)` line-breaking and emphasis rules; `dir`/logical properties throughout | Pass |
| Line length | `.atlas-prose` capped at `--atlas-container-prose` (40rem); `.atlas-center` the same measure | Pass |
| Decoration thickness | 12 uses now token-driven (`--atlas-border-default`); underline offsets stay relative `em` | Pass |

## Motion

| Check | Count | Result |
|---|---|---|
| Reduced-motion coverage | 22 `prefers-reduced-motion: reduce` blocks, 25 `no-preference` blocks; motion duration tokens drop to reduced duration under Reduce | Pass |
| Animations | 11 keyframes, 29 animation declarations: motion utilities live under `no-preference`; spinners, error enter, progress and skeleton each have an explicit `animation: none` in a reduce block | Pass, enforced |
| Transitions | 95 transition declarations, all durations and easings from motion tokens; action transitions reset to `none` under reduce where not already duration-zero | Pass |
| `will-change` | 0 | Avoided; no permanent compositor layers |
| Registered properties / view transitions / starting style | 3 `@property`, 1 `@view-transition`, 16 `@starting-style` uses; view-transition rules now inside `atlas.utilities` with a reduce reset | Pass |

## Forms and states

| Check | Count | Result |
|---|---|---|
| Appearance reset | 47 `appearance` declarations, 33 `none` plus native opt-ins | Pass |
| Validation and states | `:user-invalid` 17, `[aria-invalid]` 30, `:placeholder-shown` 3, `::placeholder` 18, `:disabled` 116, `[aria-disabled]` 46, `[aria-busy]` 30, `[readonly]` 20, `[data-state]` 58, `:checked` 28, `:indeterminate` 6 | Pass |
| Placeholder / file button / backdrop | `::placeholder` 18, `::file-selector-button` 4, `::backdrop` 31, `:modal` 10, `:popover-open` 25 | Pass |
| Hover / active / focus-within | `:hover` 157, `:active` 30, `:focus-within` 4 | Pass |
| Stacking | 28 `z-index` declarations, all from `--atlas-layer-*`; 0 literals | Pass, enforced |

## Browser support and performance

| Check | Count | Result |
|---|---|---|
| Floors | Chrome/Edge 125, Firefox 125, Safari 17 | `:has()`, container queries and `color-mix()` are baseline within the floor |
| Progressive features | 14 `@supports` blocks covering 6 guards: `position-area`, `field-sizing`, `animation-timeline`, `appearance: base-select`, `interpolate-size`, and `not selector(:popover-open)` fallbacks (6 blocks) | Pass, enforced |
| `@starting-style`, view transitions, `@property` | Ignored safely where unsupported: final state renders, navigation proceeds, values jump instead of interpolate | Pass |
| Dead or duplicate rules | 0 unused classes of 813, 0 unused keyframes of 11, 0 identical duplicate rule blocks in the same condition; the repeated `.atlas-navbar__link` selector sits in two distinct media conditions (mobile and coarse pointer) | Pass |
| Selector cost | 3,820 selectors, longest 129 characters, deepest selector chain 9 (`:has` toast icon rule), 24 universal selectors mostly Reset and `:where()` | Acceptable; no ID or deeply nested descendant chains |
| Script | 10,671 lines, 93 modules; 22 static `innerHTML` icon strings, 52 `style.setProperty` custom-property writes, 0 `style.cssText` or style attributes, 0 `eval`, 0 `Function`, 0 `Math.random`; `Date.now` only for long-press guard, telemetry timestamps and headless timers | Pass, enforced |

## New build guards (1.66.0)

The build now fails on: any physical layout property or direction keyword; any `z-index` not derived from a layer token; any raw colour literal outside Tokens; any style rule outside a cascade layer; any animation without reduced-motion coverage; any outline removal in a section with no focus indicator; a missing `@supports` guard for the six progressive features; missing print, forced-colors, autofill, reduced-transparency or high-contrast coverage; any raw inline style written by the script; a missing `css-audit.md` or one that does not name the current version.

## Proof

Recorded with the 1.66.0 release: build and `--check` clean, `node --check` clean, validator good 0 errors and bad 10 errors exit 1, lifecycle proof, DTCG schema validation good/export/bad, smoke harness, three-engine smoke with and without widths, canvas proof, headless proof, axe across every route, visual baselines compare after update, kit build and live readback.
