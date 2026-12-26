# Atlas Design: component review notes (32)

Entry for range-slider (32 of 116), reviewed 25 Dec 2026 at Atlas 1.67.8, main `c9e5782`. At review, its findings were all open: the review ran while the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and the code fixes need `node _core/build.mjs` to regenerate `_core/atlas.js`, the contracts and the docs, which the GitHub API route cannot do. The automation state carries cursor 32; next: rating (33 of 116). `_core/docs/component-review.md` still prints cursor 25 until the build pass edits it. The previous pass's commit `c9e5782` (review 31, radio-group) is verified: its `ci` job succeeded (run 51693021300, job 159795833729, completed 00:27:02Z); its `visual` job (159795833977) failed on the Linux baseline comparison as before (snapshot baselines are informational on Linux).

Resolution: applied in Atlas Design 1.72.0 (commit `a85aa037`, tag `v1.72.0`). Findings still open are marked open below; the native-contract finding (F14) is partially fixed and stays open (systemic).

## 32. range-slider (reviewed 25 Dec 2026)

Source read at main `c9e5782` (Atlas 1.67.8): spec in `_core/atlas.data.js`, contract `_core/contracts/range-slider.json`, CSS section 101 in `_core/atlas.css`, JS enhancer `init$6` in `_core/atlas.js` (section 78, Atlas.extended), `_core/component-tokens.json`, generated `_core/docs/components.md` and `_core/docs/accessibility.md`, and the four native contracts `_external/platforms/{flutter,swift,react-native,kotlin}/contracts/range-slider.json`.

Present and correct: two HTML examples (Canonical dual with prefix and min-gap, Single thumb), CSS section 101, the progressive JS enhancer `init$6` (registered in the extended component map and run from `init()`), contract, generated docs and the four native contracts. The spec's token list matches section 101 exactly (37 names each way, checked programmatically); no raw colours or lengths beyond 0 and percentages. Contrast passes in both themes for the parts that carry the value and the labels: rail `border.input` 4.65:1 light / 9.67:1 dark on the surface; thumb knob `action.primary.bg` 7.55:1 / 9.35:1, separated from the rail by its 3px `bg.surface` ring (4.65:1 / 9.67:1 against the rail); focus ring `border.focus` 7.55:1 / 9.35:1; invalid knob `action.danger.bg` 4.85:1 / 7.05:1; label `text.primary` 16.93:1 both; output `text.secondary` 13.11:1 light / 14.42:1 dark; tick marks `border.strong` 4.65:1 / 9.67:1; disabled knob `text.disabled` on `bg.disabled` 8.13:1 light / 3.24:1 dark. Without JavaScript the native range inputs stay visible and submit. Keyboard follows the APG slider/multi-thumb slider: arrows step (Left/Right follow reading direction on a horizontal slider in RTL, Up always increases), PageUp/PageDown take the large step, Home/End go to each thumb's own limit; each thumb is one tab stop. Pointer drag uses pointer capture and keeps focus on the thumb; pressing the track moves the nearest thumb (a non-drag alternative). Coarse pointers get a 44px hit area on each thumb (`::after`) and a 44px control height horizontally. The thumbs carry `aria-valuenow/min/max/valuetext/orientation/readonly/disabled/invalid/describedby`, the dual thumbs never cross through `limits()`, `data-disabled` disables the hidden native inputs too so a disabled slider does not submit, form reset and attribute changes are watched, and teardown removes every node and listener.

### F1 (medium, accessibility and semantic tokens): thumb sizes come from density spacing tokens, dropping under the 24px floor in compact density and disagreeing with the stated 24/28/32

Section 101 sets `--_thumb: var(--atlas-density-space-px28)` for md, `var(--atlas-size-icon-lg)` (24px) for sm and `var(--atlas-density-space-px32)` for lg. The `--atlas-density-space-px*` tokens are multiplied by `--atlas-density-scale` (`0.75` compact, `1` comfortable, `1.25` spacious), so the rendered thumb is: sm 24px fixed; md 21 / 28 / 35px; lg 24 / 32 / 40px. The contract and docs say `minTarget: "24px (thumb 24, 28 or 32px; 44px hit area on coarse pointers)"`, which only holds at comfortable density; in compact the md thumb is 21px, below the 24px WCAG 2.5.8 floor the component claims, and in spacious lg is 40px, not 32. The sm 24px floor also uses the icon role `--atlas-size-icon-lg` where `--atlas-size-target-min` is the same 1.5rem (the fix recorded for show-more F2, footer F2, radio-group F2).

Fix in section 101:

```css
.atlas-range-slider { --_thumb: max(var(--atlas-density-space-px28), var(--atlas-size-target-min)); }
.atlas-range-slider[data-size="sm"] { --_thumb: var(--atlas-size-target-min); --_track: var(--atlas-density-space-px4); }
.atlas-range-slider[data-size="lg"] { --_thumb: max(var(--atlas-density-space-px32), var(--atlas-size-target-min)); --_track: var(--atlas-density-space-px8); }
```

and either keep density scaling and reword `minTarget`/the docs to "24px minimum (sm 24px; md 28px, lg 32px at comfortable density; compact clamps to 24px)" or switch to fixed size roles if 24/28/32 must hold at every density. In the spec's `tokens` list replace `--atlas-size-icon-lg` with `--atlas-size-target-min`.

Status: fixed in 1.72.0 (a85aa037). The md and lg thumb floors read `max(density, --atlas-size-target-min)` and sm reads `--atlas-size-target-min`; the token list swaps `--atlas-size-icon-lg` for `--atlas-size-target-min` and the minTarget sentence gives the sizes per density.

### F2 (medium, visual contrast and tokens): the range fill and the rail are nearly the same luminance, so the filled range disappears in dark theme

`.atlas-range-slider__fill` uses `--atlas-component-range-slider-root-fill` (`color.action.primary.bg`) and the rail uses `--atlas-component-range-slider-root-rail` (`color.border.input`). Measured: fill on rail 1.63:1 light (brand.700 on neutral.500) and 1.03:1 dark (brand.300 on neutral.300) — in dark theme the filled portion is indistinguishable from the rail by luminance or contrast (only a faint hue difference). The same pair is used by the slider component's dual-thumb rail (section 24: `linear-gradient(... var(--atlas-color-border-input) ... var(--atlas-color-action-primary-bg) ...)`), so this is a systemic token-pair issue. The thumb still identifies the component and its position, so this is not a WCAG failure by itself, but the fill the CSS draws is visually lost in dark mode. Fix: give the fill and rail roles that separate in dark (for example a rail token at neutral.500 in both themes gives 3.64:1 against the dark surface and 2.57:1 against brand.300, against 1.03 today), or if the fill is decorative make that explicit and measure the pair in the build's contrast check instead of leaving a 1.03:1 pair in the stylesheet. Apply the chosen pair to section 101, section 24's dual rail and the component tokens.

Status: open. The fill-on-rail token pair is unchanged (it is shared with slider section 24); settling it needs one token decision for both components.

### F3 (medium, semantic tokens and states): read-only and disabled fills equal the rail exactly, so the fill vanishes

- Read only: `[data-readonly]` sets `--_fill: var(--atlas-color-border-strong)` and `--_knob: var(--atlas-color-border-strong)` while the rail stays `--atlas-component-range-slider-root-rail` = `color.border.input`. `color.border.strong` and `color.border.input` resolve to the same primitive in both themes (neutral.500 light, neutral.300 dark), so the fill equals the rail; only the knob stays visible through its `bg.surface` border.
- Disabled: `[data-disabled]` sets `--_rail: var(--atlas-color-bg-disabled)` and `--_fill: var(--atlas-color-border-subtle)`. `color.bg.disabled` and `color.border.subtle` also resolve to the same primitive in both themes (neutral.100 light, neutral.700 dark), so the range fill is gone there too.

Fix: choose roles whose resolved values differ from the rail in the state and record the pairs in the contrast check. For disabled, `--_fill: var(--atlas-color-text-disabled)` against rail `bg.disabled` measures 8.13:1 light / 3.24:1 dark (knob can stay `text.disabled`). For read only, pick a fill distinct from `border.input` (for example a darker neutral in both themes or an added component token `range-slider.root.fill-readonly` / `knob-readonly` mapped to a dedicated semantic role), and similarly add component tokens for the disabled/readonly/invalid states so they are part of the contract rather than unreachable overrides; update the spec's `tokens` list and rebuild.

Status: open. The read-only and disabled fills still resolve to the rail value; no state component tokens were added in this release.

### F4 (medium, accessibility and behaviour): values that start closer than `data-atlas-min-gap`, or reversed, produce invalid ARIA ranges and out-of-sync form values

`vals` is clamped to `[min, max]` and reversed when `vals[0] > vals[1]`, but the gap is not enforced at init and a reversal is not written back to the inputs. With inputs 200 and 250 and `data-atlas-min-gap="100"`, `render()` sets thumb 0 `aria-valuenow="200"` with `aria-valuemax="150"` and thumb 1 `aria-valuenow="250"` with `aria-valuemin="300"` — the ARIA value is outside its own range, and the first arrow press jumps to 150/300. With reversed inputs (first 800, second 200), `vals.reverse()` shows 200/800 on the thumbs while the hidden native inputs still hold 800/200, so the form submits the swapped pair until the first interaction; `onReset` recomputes `vals` from the inputs without re-sorting or re-applying the gap, so resetting restores the crossing pair.

Fix in `init$6`: after computing `vals`, enforce order and gap (sort the two, then if `vals[1] - vals[0] < gap`, push apart deterministically within `[min, max]`), then write the corrected values back to both native inputs before the first `render()`; call the same enforcement in `onReset`; and enforce it in the `atlasRangeSlider.value` setter after assignment. The corrected initial gap keeps `limits()` valid so `aria-valuenow` always sits between its `aria-valuemin` and `aria-valuemax`.

Status: fixed in 1.72.0 (a85aa037). `orderVals()` sorts the thumbs and enforces `data-atlas-min-gap` inside [min, max] on init, on form reset and in the API setter, and writes the corrected values back to the native inputs, so every aria-valuenow sits inside its own range.

### F5 (medium, accessibility and CSS): the active thumb's z-index is a no-op, so a focused thumb can be painted under the other

`.atlas-range-slider__thumb[data-active] { z-index: var(--atlas-layer-base); }` resolves to `z-index: 0`. Both thumbs are absolutely positioned siblings, and positioned elements with `z-index: auto` and `z-index: 0` are painted in the same step in tree order, so the second thumb still covers the first. With two thumbs at the same value (allowed with the default gap of 0) or close enough that their focus rings overlap, the lower thumb focused by Tab has its focus ring (2.4.7) and hover/pressed knob painted underneath the upper thumb, and `data-active` does nothing visually while dragging. Fix: give the active thumb a genuinely higher paint order inside a local stacking context, for example:

```css
.atlas-range-slider__control { isolation: isolate; }
.atlas-range-slider__thumb[data-active] { z-index: var(--atlas-layer-sticky); }
```

(isolation keeps the layer token scoped to the control's own track and thumb; if a dedicated single-step layer token is added, use it instead and add it to the spec's `tokens` list). Re-test that the lower thumb's focus outline is visible when both thumbs share a value.

Status: fixed in 1.72.0 (a85aa037). The control is `isolation: isolate` and the active thumb uses `z-index: var(--atlas-layer-sticky)`; the token list swaps `--atlas-layer-base` for `--atlas-layer-sticky`.

### F6 (medium, accessibility, forced colors): the custom track, fill and ticks disappear in forced-colors mode

Section 125's forced-colors block paints checkbox, radio and switch with Highlight/HighlightText but has no range-slider rule. In forced-colors the track, fill and tick marks are backgrounds and box-shadows, which are forced to Canvas/dropped, so the scale disappears and only the thumb's border and the focus outline remain (and the thumb's `box-shadow` outline is dropped). Add a forced-colors block rule alongside the others, for example:

```css
.atlas-range-slider__track { forced-color-adjust: none; background: Canvas; border: var(--atlas-border-default) solid CanvasText; }
.atlas-range-slider__fill { forced-color-adjust: none; background: Highlight; }
.atlas-range-slider__thumb { forced-color-adjust: none; background: Highlight; border-color: CanvasText; box-shadow: none; }
.atlas-range-slider__tick::before { forced-color-adjust: none; background: CanvasText; }
.atlas-range-slider[data-disabled] .atlas-range-slider__fill,
.atlas-range-slider[data-disabled] .atlas-range-slider__thumb { background: GrayText; }
```

Verify in Windows High Contrast (or a forced-colors emulator) that the rail, fill, ticks and thumb remain distinguishable in both high-contrast themes.

Status: fixed in 1.72.0 (a85aa037). A range-slider block joins the forced-colors rules: track, fill, thumb and tick repaint with Canvas, CanvasText, Highlight and GrayText.

### F7 (medium, accessibility and docs): the group takes role=group but gets no accessible name unless the author wires aria-labelledby by hand

`init$6` adds `role="group"` when missing and computes `groupLabel` as a fallback for thumb names, but it never sets `aria-labelledby`/`aria-label` on the root. If the author includes the required `.atlas-range-slider__label` without `aria-labelledby` on the root (nothing in the docs says the group must be named), the group is unnamed while the thumbs are named; `a11y.requiredAttrs` is empty and the docs Accessibility line never mentions naming the group. Fix in `init$6`: when the root has neither `aria-label` nor `aria-labelledby`, find `.atlas-range-slider__label`, give it an `id` if it lacks one, and set `aria-labelledby` on the root (matching both examples); keep an explicit author `aria-label`/`aria-labelledby` untouched. Add the a11y notes: "Name the group with aria-labelledby pointing at the label (or aria-label)"; "Each thumb takes its name from its native input's aria-label, its label, or the group label plus min/max"; "Keep aria-live=\"off\" on the output so the value is not announced twice"; "data-invalid only recolours the track and sets aria-invalid; pair it with a visible error message linked through aria-describedby on the group".

Status: fixed in 1.72.0 (a85aa037). The enhancer gives the root `aria-labelledby` pointing at `.atlas-range-slider__label` when the author set neither aria-label nor aria-labelledby; four a11y notes cover group naming, thumb naming, the output live rule and the visible-error pairing.

### F8 (medium, docs and examples): only two examples; vertical, ticks, sizes and the states have none

The spec has two examples (Canonical, Single thumb). None uses `data-orientation="vertical"`, `data-atlas-ticks` or `data-atlas-tick-labels`, `data-size="sm|lg"`, `data-readonly`, `data-disabled`, `data-invalid`, or `data-atlas-large-step`. Because no example sets `data-atlas-tick-labels` bare, the contract also types it as a string (see F10). Add to `examples` in the spec:

- "Vertical": a single thumb with `data-orientation="vertical"` and `style="--atlas-range-slider-length: 12rem"` (the custom property is the documented hook). State in the notes/hint that the CSS hides the tick row in vertical orientation, which nothing currently says.
- "Ticks and large step": a single thumb with `data-atlas-ticks="25" data-atlas-tick-labels data-atlas-large-step="50"` and `data-atlas-suffix="%"`, so the tick labels and PageUp/PageDown step are visible.
- "Invalid with an error": `data-invalid` with a visible error paragraph and `aria-describedby` on the group pointing at it (so the invalid state is not colour alone).
- "Read only and disabled": two sliders, one `data-readonly`, one `data-disabled`, showing both states.
- "Sizes": sm, md and lg side by side.

Rebuild so the docs, `index.html` and the four native contracts pick them up.

Status: fixed in 1.72.0 (a85aa037). Five examples were added: Vertical, Ticks and large step, Invalid with an error, Read only and disabled, and Sizes.

### F9 (low, docs wording): the states list prints bare selectors and says nothing about what each state does

The spec's `states` are selector-only (`focus (.atlas-range-slider__thumb:focus-visible)`, `dragging ([data-dragging])`, `disabled ([data-disabled])`, `read only ([data-readonly])`, `invalid ([data-invalid])`), so the docs, accessibility.md and the contracts print bare selectors (the show-more F4, count F6, radio-group F5 pattern). Rewrite as prose:

- focus: `.atlas-range-slider__thumb:focus-visible` on a thumb: the shared 2px focus ring
- dragging: `[data-dragging]` while a pointer drags a thumb: the active thumb darkens and the cursor reads grabbing
- disabled: `[data-disabled]` or a disabled fieldset: the rail, fill and knob dim, the thumbs leave the tab order with aria-disabled and the native inputs are disabled so nothing submits
- read only: `[data-readonly]`: the value cannot be changed and the thumb keeps the default cursor
- invalid: `[data-invalid]`: the fill and knob turn danger and the thumbs get aria-invalid; pair it with visible error text, since colour alone is not enough

Status: fixed in 1.72.0 (a85aa037). The five states are written in words.

### F10 (low, contract): the contract props omit aria-describedby and mistype data-atlas-tick-labels

- `aria-describedby` is read by `init$6` (copied from the group onto every thumb and watched with a MutationObserver), is listed in `a11y.aria`, and is in the docs Notes ("Set aria-describedby on the group to link error text to every thumb"), yet the core contract and all four native contracts have no `aria-describedby` prop, because `_core/atlas.data.js` `api.attributes` does not list it. Add `"aria-describedby"` to `api.attributes`; the build's aria seeding types it as a string.
- `data-atlas-tick-labels` is a presence flag (`el.hasAttribute('data-atlas-tick-labels')`), but the contracts type it as `string` because it is seeded from `api.attributes` and no example sets it. Adding the Tick example from F8 with the bare attribute turns it into a boolean through the build's observed-attribute rule (or add it to `variants` as `(present)` / to `BOOL_DATA`). Rebuild to update the core and the four native contracts.

Status: fixed in 1.72.0 (a85aa037). `aria-describedby` is in `api.attributes` and the contract; `data-atlas-tick-labels` is in the build boolean list and the Tick example sets it bare, so the contract types it boolean.

### F11 (low, behaviour and events): a click without movement fires a change event, and the API setter behaves differently from pointer and keyboard

- `onPointerDown` sets `dirty = i` unconditionally; `onPointerUp` then calls `finish(i, 'pointer')` even when the value never changed, so a plain click on a thumb dispatches a native `change` and `atlas:change` with no preceding `input` event. Set `dirty` only when `setVal` reports a change (or reset it in `onPointerDown` and only advance it in the changed branch).
- The `atlasRangeSlider.value` setter updates `vals` and the inputs, then calls `render()` and emits `atlas:change` even when no value changed, and it never dispatches the native `input`/`change` events that pointer and keyboard changes dispatch via `fireNative`. Make the setter use the same change path (changed check, write inputs, dispatch native events when changed, emit only on change) so listeners on the native inputs stay in sync.

Status: fixed in 1.72.0 (a85aa037). `dirty` is set only when the value changed, so a click without movement fires no change event; the value setter now uses the same change path and dispatches the native input and change events when the value changed, emitting atlas:input and atlas:change only then.

### F12 (low, docs notes): the scale is read from the first input only, and a few defaults are unstated

`init$6` reads `min`, `max` and `step` from `inputs[0]` only (defaults 0, 100, 1) and ignores those attributes on the second input; `large` defaults to a tenth of the range rounded to the step; the vertical length defaults to `--atlas-density-space-px128` (8rem at comfortable density). Add to `ai.usageHints` / Notes: "Both inputs must share the same min, max and step; the component reads them from the first input"; "Without data-atlas-large-step, PageUp/PageDown move by a tenth of the range rounded to the step"; "The tick row is hidden when data-orientation=\"vertical\"".

Status: fixed in 1.72.0 (a85aa037). Three usage hints were added: shared min/max/step from the first input, the default large step, and the hidden tick row in vertical orientation.

### F13 (low, component token docs): descriptions carry the icon-ink boilerplate

In `_core/component-tokens.json`, `range-slider.label.text` reads "Range slider label text and icon ink." though the component has no icons (the same boilerplate recorded for datetime F6, count F8, footer F6, coachmark F8, radio-group F9, masked-input F9, number-field F9, password-field F17, pin-input F16, passkey-button F12). Fix the descriptions: "Range slider active range fill.", "Range slider track rail.", "Range slider label text." (and describe any new state tokens from F3 in the same plain words).

Status: fixed in 1.72.0 (a85aa037). The descriptions read "Range slider active range fill.", "Range slider track rail." and "Range slider label text.".

### F14 (low, native contracts): Open (systemic)

The four generated native contracts mirror the core contract but carry only the three current component tokens, repeat the a11y wording and states, and will need the F1-F13 rebuild: `aria-describedby` in props, `data-atlas-tick-labels` as boolean, the rewritten states notes and any new component tokens. Also check the group role mapping in `_core/platforms-native.mjs`: Flutter maps `group` to "Semantics(label: ..., value: ...) on the native widget" and Swift to "native control role plus .accessibilityLabel and .accessibilityValue" although only each thumb has a value; the group should be a labelled container without a value. Open (systemic) until the build pass rebuilds them from the corrected spec.

Status: partially fixed in 1.72.0 (a85aa037). The four native contracts were rebuilt with the corrected props, boolean tick-labels, states and notes; the group role mapping (a labelled container without a value) is unchanged and stays open (systemic).

## Systemic notes from this pass

- Density spacing tokens are still used for fixed control geometry: range-slider's thumb (F1) is the latest after radio-group F10; the slider and color-picker thumbs and rails should be swept in the same pass.
- The fill-on-rail token pair (F2) is shared with slider's dual-thumb rail (section 24) — the 1.03:1 dark pair should be settled once for both.
- State fills that alias the rail exactly (F3) show the value vanishing in read-only and disabled; measure every state fill against its rail in the contrast check for custom-drawn tracks.
- Contract props miss `aria-describedby` when it is listed only in `a11y.aria` (F10); sweep the other components that document aria-describedby only there.
- Text-only component token descriptions still say "... and icon ink." (F13; list continued from radio-group F9).

Proof: not run this pass in a browser or a build — the MacBook is off for the macOS reinstall (last seen 24 Dec 2026 21:21 UTC), and every fix above needs `node _core/build.mjs` to regenerate `atlas.js`, the contracts and the docs. The docs commit that adds this file is the only new check run; the findings stay open until they are applied, built, proved and their CI is green. Previous commit `c9e5782` verified this run: `ci` job success (run 51693021300, job 159795833729, completed 00:27:02Z); `visual` job failure is the Linux baseline comparison (informational on Linux, same as previous passes).
