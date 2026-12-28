<!-- Source file, not generated: node _core/build/build.mjs never overwrites this file. Linked from tokens.md. -->
# Primitive token audit

Audit of all 304 primitive tokens in `_core/primitives.json` for Atlas Design 3.11 (28 December 2026). Every token was checked one by one for necessity, single purpose, value justification, definition quality and inheritance into the semantic layer.

**Counts:** 304 audited = **254 stable** + **0 experimental** + **50 deprecated**. Stable tokens are inherited by the semantic layer, the high-contrast overrides or a kept alias, or are kept as a defined scale step with a clear purpose; experimental tokens are labelled in the docs and held for review before promotion; deprecated tokens are old names kept as working aliases to their replacement for the governance deprecation window.

**Verification status:** verified for 2.59 — the header, every count and the token statuses match `_core/primitives.json` as built, and the build fails if this header, the counts or this line drift from the release.

**Status vocabulary:** every token carries one of three statuses. **stable** (no `$extensions.atlas.status`), **experimental** (`$extensions.atlas.status: "experimental"`, usable but may change before promotion), **deprecated** (`$extensions.atlas.status: "deprecated"`, still shipped and checked but no longer recommended; its description names the replacement, and every deprecated token names its removal release 2.0.0 in `$extensions.atlas.removalVersion` and carries `"$deprecated": true`). The build rejects any other value and rejects a deprecated token without a removal release.

**What changed in 2.58:** no primitive token changed. The 2.58 release adds a progressive enhancer to the Datetime component (Atlas calendar dialog); tokens, components and contracts stay as they were in 2.57.

**What changed in 2.57:** no primitive token changed. The 2.57 release moves the docs site onto one workers.dev host and the live-surface chrome; tokens, components and contracts stay as they were in 2.56.

**What changed in 2.56:** no primitive token changed. The 2.56 release is the docs-site redesign; tokens, components and contracts stay as they were in 2.55.

**What changed in 2.55:** no primitive token changed. The 2.55 release is the hero review: nine component tokens alias the hero surfaces, inks, rule and focus rings. Tokens, components and contracts otherwise stay as they were in 2.54.

**What changed in 2.54:** no primitive token changed. The 2.54 release is the cta-band review: one component token aliases the inverse focus ring. Tokens, components and contracts otherwise stay as they were in 2.53.

**What changed in 2.53:** no primitive token changed. The 2.53 release is the utility-bar review: one component token aliases the inverse focus ring. Tokens, components and contracts otherwise stay as they were in 2.52.

**What changed in 2.52:** no primitive token changed. The 2.52 release is the row-actions review: one component token aliases the destructive item ink. Tokens, components and contracts otherwise stay as they were in 2.51.

**What changed in 2.51:** no primitive token changed. The 2.51 release is the export-menu review: docs and one declaration value (the description ink reads the existing format text token). Tokens, components and contracts stay as they were in 2.50.

**What changed in 2.50:** no primitive token changed. The 2.50 release is the notification-row review: nineteen component tokens alias the list count and body text, the unread fill, edge and dot, the hover fill, the focus ring, the icon disc and ink, the four tone pairs, the title link inks and the timestamp. Tokens, components and contracts otherwise stay as they were in 2.49.

**What changed in 2.49:** no primitive token changed. The 2.49 release is the timeline review: five component tokens alias the connector line and the four marker tones. Tokens, components and contracts otherwise stay as they were in 2.48.

**What changed in 2.48:** no primitive token changed. The 2.48 release is the tag review: twenty-eight component tokens alias the tone pairs, outline edges, fills and remove button states. Tokens, components and contracts otherwise stay as they were in 2.47.

**What changed in 2.47:** no primitive token changed. The 2.47 release is the table review: eight component tokens alias the scroll edge cover, rules, fills, accent and hover link ink. Tokens, components and contracts otherwise stay as they were in 2.46.

**What changed in 2.46:** no primitive token changed. The 2.46 release is the stat review: four component tokens alias the value ink and the three delta icons. Tokens, components and contracts otherwise stay as they were in 2.45.

**What changed in 2.45:** no primitive token changed. The 2.45 release is the split-pane review: three component tokens alias the bordered outline, the active line and the focus ring. Tokens, components and contracts otherwise stay as they were in 2.44.

**What changed in 2.44:** no primitive token changed. The 2.44 release is the sparkline review: two component tokens alias the bar baseline and the data table divider. Tokens, components and contracts otherwise stay as they were in 2.43.

**What changed in 2.43:** no primitive token changed. The 2.43 release is the quote review: two component tokens alias the card variant fill and outline. Tokens, components and contracts otherwise stay as they were in 2.42.

**What changed in 2.42:** nothing. The 2.42 release is the prose review; no primitive token changed and no token was added. Tokens, components and contracts stay as they were in 2.41.

**What changed in 2.41:** no primitive token changed. The 2.41 release is the page-header review: one component token aliases the page title ink. Tokens, components and contracts otherwise stay as they were in 2.40.

**What changed in 2.40:** no primitive token changed. The 2.40 release is the media review: one component token aliases the frame outline. Tokens, components and contracts otherwise stay as they were in 2.39.

**What changed in 2.39:** no primitive token changed. The 2.39 release is the list review: five component tokens alias the bordered outline, row dividers, hover fill, current row fill and start bar. Tokens, components and contracts otherwise stay as they were in 2.38.

**What changed in 2.38:** no primitive token changed. The 2.38 release is the kbd review: four component tokens alias the subtle outline, inverse ink, pressed fill and separator ink. Tokens, components and contracts otherwise stay as they were in 2.37.

**What changed in 2.37:** nothing. The 2.37 release is the figure review; no primitive token changed and no CSS changed. Tokens, components and contracts stay as they were in 2.36.

**What changed in 2.36:** no primitive token changed. The 2.36 release is the empty-state review: two component tokens alias the bordered variant outline and fill. Tokens, components and contracts otherwise stay as they were in 2.35.

**What changed in 2.35:** no primitive token changed. The 2.35 release is the divider review: one component token aliases the strong rule. Tokens, components and contracts otherwise stay as they were in 2.34.

**What changed in 2.34:** nothing. The 2.34 release is the description-list review; no primitive token changed and no CSS changed. Tokens, components and contracts stay as they were in 2.33.

**What changed in 2.33:** no primitive token changed. The 2.33 release is the data-grid review: fourteen component tokens alias the grid rules, ink, fills, accent and resize button states. Tokens, components and contracts otherwise stay as they were in 2.32.

**What changed in 2.32:** no primitive token changed. The 2.32 release is the code-block review: seven component tokens alias the header divider, header and status ink and the copy button states. Tokens, components and contracts otherwise stay as they were in 2.31.

**What changed in 2.31:** no primitive token changed. The 2.31 release is the chart-frame review: four component tokens alias the swatch outline, table divider, link ink and secondary text. Tokens, components and contracts otherwise stay as they were in 2.30.

**What changed in 2.30:** no primitive token changed. The 2.30 release is the carousel review: five component tokens alias the button outline, hover and pressed fills and the disabled fill and ink. Tokens, components and contracts otherwise stay as they were in 2.29.

**What changed in 2.29:** no primitive token changed. The 2.29 release is the card review: ten component tokens alias the outline, text, raised and filled fills, secondary ink and focus ring with their inverse pairs. Tokens, components and contracts otherwise stay as they were in 2.28.

**What changed in 2.28:** no primitive token changed. The 2.28 release is the badge review: thirteen component tokens alias the brand wash, solid tone pairs, primary pair, outline fill and ghost brand ink. Tokens, components and contracts otherwise stay as they were in 2.27.

**What changed in 2.27:** nothing. The 2.27 release is the avatar-group review; no primitive token changed. Tokens, components and contracts stay as they were in 2.26.

**What changed in 2.26:** no primitive token changed. The 2.26 release is the avatar review: two component tokens alias the group ring and the overflow count fill. Tokens, components and contracts otherwise stay as they were in 2.25.

**What changed in 2.25:** no primitive token changed. The 2.25 release is the tree-view review: two component tokens alias the selected row fill and the row focus ring. Tokens, components and contracts otherwise stay as they were in 2.24.

**What changed in 2.24:** no primitive token changed. The 2.24 release is the tour review: seven component tokens alias the scrim, spotlight, card outline and lift, accent, dots and footer divider. Tokens, components and contracts otherwise stay as they were in 1.123.0.

**What changed in 1.123.0:** nothing. The 1.123.0 release is a tooltip spec and docs pass; no primitive token changed. Tokens, components and contracts stay as they were in 1.122.0.

**What changed in 1.122.0:** no primitive token changed. The 1.122.0 release is the toolbar review: seven component tokens alias the sticky lift and the button states. Tokens, components and contracts otherwise stay as they were in 1.121.0.

**What changed in 1.121.0:** no primitive token changed. The 1.121.0 release is the toggletip review: four component tokens alias the trigger fills, the content outline and the content lift. Tokens, components and contracts otherwise stay as they were in 1.120.0.

**What changed in 1.120.0:** no primitive token changed. The 1.120.0 release is the toc review: four component tokens alias the boxed fill, hover fill, current bar and current fill. Tokens, components and contracts otherwise stay as they were in 1.119.0.

**What changed in 1.119.0:** no primitive token changed. The 1.119.0 release is the toast review: twenty component tokens alias the lift, outline, tone colours, inks and washes. Tokens, components and contracts otherwise stay as they were in 1.118.0.

**What changed in 1.118.0:** no primitive token changed. The 1.118.0 release is the tabs review: one shadow component token aliases elevation.1. Tokens, components and contracts otherwise stay as they were in 1.117.0.

**What changed in 1.117.0:** no primitive token changed. The 1.117.0 release is the stepper review: six component tokens alias the connector, accent, focus ring and inks. Tokens, components and contracts otherwise stay as they were in 1.116.0.

**What changed in 1.116.0:** nothing. The 1.116.0 release is a spinner spec and docs pass; no primitive token changed. Tokens, components and contracts stay as they were in 1.115.0.

**What changed in 1.115.0:** no primitive token changed. The 1.115.0 release is the skip-link review: one shadow component token aliases elevation.3. Tokens, components and contracts otherwise stay as they were in 1.114.0.

**What changed in 1.114.0:** no token changed. The 1.114.0 release is the skeleton review: the shimmer gradient reads the existing skeleton block fill token; no token was added. Tokens, components and contracts otherwise stay as they were in 1.113.0.

**What changed in 1.113.0:** no primitive token changed. The 1.113.0 release is the sidenav review: four component tokens alias the link states. Tokens, components and contracts otherwise stay as they were in 1.112.0.

**What changed in 1.112.0:** no primitive token changed. The 1.112.0 release is the navigation-rail review: nine component tokens alias the edge border, item states and badge states. Tokens, components and contracts otherwise stay as they were in 1.111.0.

**What changed in 1.111.0:** no primitive token changed. The 1.111.0 release is the rating review: three component tokens alias the disabled star colours and the invalid outline and fill. Tokens, components and contracts otherwise stay as they were in 1.110.0.

**What changed in 1.110.0:** no primitive token changed. The 1.110.0 release is the range-slider review: eleven component tokens alias the thumb ring, focus ring, inks, strong colour and state fills. Tokens, components and contracts otherwise stay as they were in 1.109.0.

**What changed in 1.109.0:** no token changed. The 1.109.0 release is the radio-group review: its option label ink and disabled option ink now read existing radio-group tokens; no token was added. Tokens, components and contracts otherwise stay as they were in 1.108.0.

**What changed in 1.108.0:** no primitive token changed. The 1.108.0 release is the progress-circle review: fifteen component tokens alias the four tone fills and the eleven series fills. Tokens, components and contracts otherwise stay as they were in 1.107.0.

**What changed in 1.107.0:** no primitive token changed. The 1.107.0 release is the progress review: three component tokens alias the bar outline and the success and danger fills. Tokens, components and contracts otherwise stay as they were in 1.106.0.

**What changed in 1.106.0:** no primitive token changed. The 1.106.0 release is the popover review: two component tokens alias the elevation and the body ink. Tokens, components and contracts otherwise stay as they were in 1.105.0.

**What changed in 1.105.0:** no primitive token changed. The 1.105.0 release is the password-field review: ten component tokens alias the outlines, placeholder ink, fills, disabled ink and toggle fills. Tokens, components and contracts otherwise stay as they were in 1.104.0.

**What changed in 1.104.0:** no primitive token changed. The 1.104.0 release is the pagination review: three component tokens alias the current fill, the current outline and the disabled ink. Tokens, components and contracts otherwise stay as they were in 1.103.0.

**What changed in 1.103.0:** no primitive token changed. The 1.103.0 release is the navbar review: fifteen component tokens alias the muted ink, focus rings, panel outline, shadow, inks, divider and item fills. Tokens, components and contracts otherwise stay as they were in 1.102.0.

**What changed in 1.102.0:** no primitive token changed. The 1.102.0 release is the meter review: twenty component tokens alias the status fills and inks, the bar outline, the series track, the neutral tone fill and the eleven series colours. Tokens, components and contracts otherwise stay as they were in 1.101.0.

**What changed in 1.101.0:** no primitive token changed. The 1.101.0 release is the menubar review: four component tokens alias the trigger fills, the open underline and the disabled ink. Tokens, components and contracts otherwise stay as they were in 1.100.0.

**What changed in 1.100.0:** no primitive token changed. The 1.100.0 release is the menu review: seven component tokens alias the elevation, item fills and inks, muted ink and separator. Tokens, components and contracts otherwise stay as they were in 1.99.0.

**What changed in 1.99.0:** no primitive token changed. The 1.99.0 release is the link review: five component tokens alias the focus ring, subtle hover, inverse, visited and disabled inks. Tokens, components and contracts otherwise stay as they were in 1.98.0.

**What changed in 1.98.0:** no primitive token changed. The 1.98.0 release is the lightbox review: five component tokens alias the scrim, on-nav ink, focus ring and thumbnail outline, and the broken a11y block is restored. Tokens, components and contracts otherwise stay as they were in 1.97.0.

**What changed in 1.97.0:** no primitive token changed. The 1.97.0 release is the hover-card review: three component tokens alias the elevation, muted ink and footer divider. Tokens, components and contracts otherwise stay as they were in 1.96.0.

**What changed in 1.96.0:** no primitive token changed. The 1.96.0 release is the drawer review: seven component tokens alias the elevation, scrim, body ink, footer divider and close button roles. Tokens, components and contracts otherwise stay as they were in 1.95.0.

**What changed in 1.95.0:** no primitive token changed. The 1.95.0 release is the disclosure review: one component token aliases the link hover ink. Tokens, components and contracts otherwise stay as they were in 1.94.0.

**What changed in 1.94.0:** no primitive token changed. The 1.94.0 release is the dialog review: eleven component tokens alias the outlines, text inks, close button and tone title inks. Tokens, components and contracts otherwise stay as they were in 1.93.0.

**What changed in 1.93.0:** no primitive token changed. The 1.93.0 release is the context-menu review: two component tokens alias the region outline and its open colour. Tokens, components and contracts otherwise stay as they were in 1.92.0.

**What changed in 1.92.0:** no primitive token changed. The 1.92.0 release is the command-palette review: thirteen component tokens alias the elevation, scrim, search row, close button and result roles. Tokens, components and contracts otherwise stay as they were in 1.91.0.

**What changed in 1.91.0:** no token value changed. The 1.91.0 release is the breadcrumb review: the separator reads the existing item border token on both strokes and the raw secondary text role leaves the section. Tokens, components and contracts otherwise stay as they were in 1.90.0.

**What changed in 1.90.0:** no primitive token changed. The 1.90.0 release is the bottom-sheet review: ten component tokens alias the scrim, two elevations, the handle, body ink, footer divider and close button roles. Tokens, components and contracts otherwise stay as they were in 1.89.0.

**What changed in 1.89.0:** no primitive token changed. The 1.89.0 release is the bottom-navigation review: twelve component tokens alias the active, outline, nav surface, hover, selected and badge roles. Tokens, components and contracts otherwise stay as they were in 1.88.0.

**What changed in 1.88.0:** no primitive token changed. The 1.88.0 release is the banner review: seventeen component tokens alias the tone disc pairs and the six soft washes. Tokens, components and contracts otherwise stay as they were in 1.87.0.

**What changed in 1.87.0:** no primitive token changed. The 1.87.0 release is the alert-dialog review: eleven component tokens alias the four solid tone pairs, color.bg.scrim, elevation.5 and color.text.secondary. Tokens, components and contracts otherwise stay as they were in 1.86.0.

**What changed in 1.86.0:** no primitive token changed. The 1.86.0 release is the alert review: eight component tokens alias color.border.default, color.status.info.border and the six soft washes. Tokens, components and contracts otherwise stay as they were in 1.85.0.

**What changed in 1.85.0:** no primitive token changed. The 1.85.0 release is the accordion review: two component tokens alias color.bg.hover and color.text.secondary, and the chevron becomes a clipped shape. Tokens, components and contracts otherwise stay as they were in 1.84.0.

**What changed in 1.84.0:** no primitive token changed. The 1.84.0 release applies the remaining component review fix for toggle-button: the disabled outline token aliases color.border.strong and the disabled ink token aliases color.text.placeholder. Tokens, components and contracts otherwise stay as they were in 1.83.0.

**What changed in 1.83.0:** no primitive token changed. The 1.83.0 release applies the remaining component review fixes for time-picker: the hover and disabled component tokens alias color.border.input-hover and color.border.strong, and the read-only edge token is removed because it now reads the field outline token. Tokens, components and contracts otherwise stay as they were in 1.82.0.

**What changed in 1.82.0:** no primitive token changed. The 1.82.0 release applies the component review fixes for textarea: seven component tokens are added for the placeholder, hover, invalid, read-only and disabled colours and the disabled text, aliasing existing semantic roles, and the section is rebuilt on one base block. Tokens, components and contracts otherwise stay as they were in 1.81.0.

**What changed in 1.81.0:** no primitive token changed. The 1.81.0 release applies the component review fixes for text-field: four component tokens are added for the hover outline, the disabled outline, the control text and the disabled text, aliasing existing semantic roles, and the CSS uses them; the build attribute observation is unchanged (the leak is a shared builder blocker, see review 41 F8). Tokens, components and contracts otherwise stay as they were in 1.80.0.

**What changed in 1.80.0:** no primitive token changed. The 1.80.0 release applies the component review fixes for tag-input: the CSS moves the chips, remove button, suggestions, options and every state to 17 new component tokens aliasing existing semantic roles, draws the invalid cue as a real outline, keeps a visible disabled chip and a 3:1 read-only outline, and replaces the raw rem lengths with density tokens; the enhancer, spec, contracts, native contracts and token descriptions carry the rest. Tokens, components and contracts otherwise stay as they were in 1.79.0.

**What changed in 1.79.0:** no primitive token changed. The 1.79.0 release applies the component review fixes for switch: the CSS moves the label and state colours, hover, invalid and disabled states to component tokens, adds the RTL direction multiplier, blocks pointer changes while busy and draws the invalid cue as an outer ring; the spec, contracts, native contracts and token descriptions carry the rest. Tokens, components and contracts otherwise stay as they were in 1.78.0.

**What changed in 1.78.0:** no primitive token changed. The 1.78.0 release applies the component review fixes for split-button: the CSS restores the outer corner radii with equal-specificity rules, moves the toggle floor to the target-minimum role and adds a coarse-pointer tap-target rule for both halves; the enhancer, spec, contracts, native contracts and token descriptions carry the rest. Tokens, components and contracts otherwise stay as they were in 1.77.0.

**What changed in 1.77.0:** no primitive token changed. The 1.77.0 release applies the component review fixes for slider: the CSS moves the thumb and control floors to the target-minimum role, drives the dual rail from the component token and existing state roles, and takes the gradient direction from a custom property; the enhancer, spec, contracts, native contracts and token descriptions carry the rest. Tokens, components and contracts otherwise stay as they were in 1.76.0.

**What changed in 1.76.0:** no primitive token changed. The 1.76.0 release applies the component review fixes for select: the CSS moves the control and grouped option typography to the existing body-base role, the open list option floors to the target-minimum role, and the open list height cap to the existing px128 density token; the new select.control.border-hover component token aliases the new color.border.input-hover semantic role, which itself aliases existing neutral primitives, and the rest is spec, contract, example, native-contract and token-description work. Tokens, components and contracts otherwise stay as they were in 1.75.0.

**What changed in 1.75.0:** no primitive token changed. The 1.75.0 release applies the component review fixes for segmented-control: the CSS uses existing semantic roles (the target-minimum role for the 24px floors, the heavy border for the selected bar, heading-h5 and label-medium typography for the label and legend) and one new component token maps to {color.border.danger} for the invalid outline; the rest is spec, contract, example, native-contract and token-description work. Tokens, components and contracts otherwise stay as they were in 1.74.0.

**What changed in 1.74.0:** no primitive token changed. The 1.74.0 release applies the component review fixes for search-field: the CSS uses existing semantic roles (the body-base typography for typed text, motion duration and easing for the border transition, state.disabled for the disabled clear), one new component token maps to {color.border.danger} for the invalid outline, and the rest is spec, contract, example, enhancer and token-description work. Tokens, components and contracts otherwise stay as they were in 1.73.0.

**What changed in 1.73.0:** no primitive token changed. The 1.73.0 release applies the component review fixes for rating: the CSS uses the existing target-minimum role for the target floors, the enhancer and spec gain the invalid, aria-disabled, read-only and group handling, and two component token descriptions were corrected, no value; the build learns to keep interactive-only slots required and to validate display examples without interactive slots. Tokens, components and contracts otherwise stay as they were in 1.72.0.

**What changed in 1.72.0:** no primitive token changed. The 1.72.0 release applies the component review fixes for range-slider (thumb floor on the target-minimum role, sticky layer for the active thumb, forced-colors rules, gap and order enforcement, events) and the controller/spec/docs work; a component token description changed, no value. Tokens, components and contracts otherwise stay as they were in 1.71.0.

**What changed in 1.71.0:** no primitive token changed. The 1.71.0 release applies the component review fixes for passkey-button and radio-group and the error-summary radio group fix: the passkey button gains a status danger text component token and the radio group layer grows to eight component tokens; the rest is spec, CSS-rule, enhancer and docs work. Tokens, components and contracts otherwise stay as they were in 1.70.0.

**What changed in 1.70.0:** no primitive token changed. The 1.70.0 release applies the component review fixes for masked-input, number-field, password-field and pin-input and the systemic contract fixes: label-based accessible names for field-rooted components, native attributes in the four contracts, corrected WCAG, state and keyboard lists, and the review's CSS, JS and token-description fixes. Tokens, components and contracts otherwise stay as they were in 1.69.0.

**What changed in 1.69.0:** no primitive token changed. The 1.69.0 release merges the Motion gallery into the Foundations page: its header link and separate route are gone, #motion-gallery opens the section, and the twelve live motion examples validate with the Foundations examples. Tokens, components and contracts stay as they were in 1.68.0.

**What changed in 1.68.0:** no primitive token changed. The 1.68.0 release removes the Canvas and the generated Markdown files; tokens, components and contracts stay as they were in 1.67.11.

**What changed in 1.67.9:** no primitive token changed. The time-picker component review fixes add 14 component tokens (each an alias to an existing semantic role) and point the stylesheet section at them; every primitive token keeps its value and status.

**What changed in 1.67.8:** no token changed. The listbox component review fixes touch the stylesheet section (two cursor rules added, two declaration values swapped to existing semantic tokens), the enhancer, the spec, contracts and docs; every token keeps its value and status.

**What changed in 1.67.7:** no token changed. The inline-edit component review fixes touch the stylesheet section (a coarse-pointer rule and an outlined read-only rule added, four declaration values swapped to existing semantic and component tokens), the enhancer, the spec, contracts and docs; every token keeps its value and status.

**What changed in 1.67.6:** no token changed. The icon-button component review fixes touch one stylesheet rule added, the contract builder (the type prop on button-rooted contracts, aria-labelledby as a name prop, the loading requirement), the spec, contracts and docs; every token keeps its value and status.

**What changed in 1.67.5:** no token changed. The filter-bar component review fixes touch two stylesheet rules added and one redundant one removed, the spec, contracts and docs; every token keeps its value and status.

**What changed in 1.67.4:** no token changed. The file-upload component review fixes touch one stylesheet rule added and two dead ones removed, the spec, the enhancer, contracts and docs; every token keeps its value and status.

**What changed in 1.67.3:** no token changed. The field component review fixes touch the spec, the field enhancer, contracts and docs only (no stylesheet rule change); every token keeps its value and status.

**What changed in 1.67.2:** no token changed. The fab component review fixes and the accessible-name contract fix touch stylesheet rules, specs, contracts and docs only; every token keeps its value and status.

**What changed in 1.67.1:** no token changed. The error-summary component review fixes touch its stylesheet rule, spec, contract and docs only; every token keeps its value and status.

**What changed in 1.67.0:** no token changed. The contract builder and slot validation fixes regenerate contracts, docs and the kit only; every primitive and semantic token keeps its value and status.

**What changed in 1.66.0:** no primitive token changed. The comprehensive CSS3 audit fixed stylesheet and script issues only; every primitive stays at the same value and status. 304 tokens: 254 stable, 0 experimental, 50 deprecated.

**What changed in 1.65.0:** `breakpoint.*` are stable primitives again and the single source for `@media` rules: every `@media` width query binds to one (`/* atlas-bp: md */`) and the build substitutes the width from this file, failing on any unbound literal or a width that is not the breakpoint or one pixel under it. The ten unreferenced colour ramp steps (`color.brand.500`, `color.accent.500`, `color.success.50/500/950`, `color.warning.50/500`, `color.info.50/950`, `color.danger.950`) are deleted. The shadow colour descriptions no longer name the removed `shadow.alpha` scale: each `shadow.color.*` value carries its colour and alpha precomposed. 304 tokens remain: 254 stable, 0 experimental, 50 deprecated.

**What changed in 1.64.0:** the spacing scale is named by pixel value (`space.px2` to `space.px128`, 19 pixel-valued steps including the 2px, 6px and 10px half-steps) and the old step names stay as 19 deprecated aliases; the odd steps with no consumer are gone. `breakpoint.*` are deprecated aliases of the matching container widths, and the build checks every `@media` width in the stylesheet against the container list (30 width conditions). Shadow spread is its own `shadow.spread.*` family instead of the shadow offset family. Control heights are their own `dimension.control.*` tokens (comfortable, compact and spacious) instead of spacing aliases. The unused cleanup removed `color.neutral.150/250/925`, `easing.accelerate`, `easing.emphasized`, `font.size.10/22`, `leading.1/14/30`, `opacity.overlay`, `duration.300/500`, `dimension.target.default`, `offset.0`, the duplicated `shadow.alpha.*` (alpha now sits in each shadow colour) and `shadow.color.ink/black`, and rebuilt the neutral ramp to 11 clean steps, the warning ramp and the info ramp, with the nearly grey dark ends of accent.950 and info.900 corrected. The build now also fails on a numeric dimension name that does not equal its pixel value (55 names checked) and on any deprecated token without a removal release. 314 tokens remain: 259 stable, 0 experimental, 55 deprecated; nothing is experimental any more.

**What changed in 1.63.0:** every `$value` is a typed DTCG 2025.10 value (colors `{colorSpace, components, alpha?}`, dimensions and durations `{value, unit}`, numbers and font weights as JSON numbers, cubic-bezier and font-family arrays, shadow objects) and the pure export is validated against the vendored official 2025.10 schema. The lifecycle check fails on any stable semantic or component token that depends on an experimental or deprecated primitive in default, dark, compact, spacious, reduced-motion, contrast-high or brand context.

**What changed in 1.61.0:** the primitive taxonomy was split so each concept has its own place: `dimension.*` (icon, target, avatar, container), `breakpoint.*`, `offset.*` and `measure.*`. The old overloaded `size.*` entries remain as deprecated aliases (16 tokens), `color.error.*` became a deprecated alias of `color.danger.*` and the old `z.*` steps became deprecated aliases of the renumbered scale. The primitive namespace is enforced: every primitive lives at `--atlas-p-*` and the build fails on any direct primitive reference outside the Tokens section (allowlist empty).

### Taxonomy

| Group | Tokens | Purpose |
|---|---|---|
| `border` | 4 | Border widths in px (none, thin, medium, thick). |
| `breakpoint` | 5 | Stable breakpoint widths (40, 48, 64, 80 and 96rem) and the single source for `@media` rules; the build substitutes every bound `@media` width from these values. |
| `color` | 110 | Colour ramps and palettes: white/black, brand, accent, neutral, danger (with the deprecated error alias), success, warning and info tones, dataviz light/dark series, syntax light/dark, scrim and graphic. |
| `dimension` | 28 | Purpose-built dimensions: icon, target, control height (comfortable plus compact and spacious modes), avatar and container widths. |
| `duration` | 6 | Duration primitives in milliseconds: 0, 100, 200, 400, 1200 and the reduced-motion zero. |
| `easing` | 3 | Motion easing curves as cubic-bezier lists (standard, decelerate, linear). |
| `font` | 19 | Font families, sizes and weights: ABeeZee display, Inter body and UI with weights 400 to 700, mono; sizes 12 to 64 including the fluid 32-40 clamp. |
| `leading` | 10 | Pixel-named line-height steps for the type scale (18 to 72). |
| `measure` | 1 | Reading measure for prose (`measure.prose`). |
| `offset` | 1 | Optical offset for carets and positioning. |
| `opacity` | 4 | Opacity steps for disabled, hover, pressed and focus states. |
| `radius` | 9 | Corner radii from none to full. |
| `shadow` | 31 | Shadow offsets, blurs, spread and precomposed colour parts (colour and alpha in one value; no separate alpha scale) composed into the elevation roles. |
| `size` | 16 | Deprecated alias names of the old size.* scale kept so existing names resolve; use dimension.*, breakpoint.*, offset.* or measure.*. |
| `space` | 39 | Spacing scale: pixel-named steps `space.px2` to `space.px128` (19 steps including the half-steps) plus the deprecated step-name aliases (`space.0-5` to `space.32`). |
| `tracking` | 4 | Letter-spacing steps for display, body, labels and overline. |
| `z` | 14 | Clean stacking scale: semantic layer.* roles map one step each; old step names are deprecated aliases. |

Cross-group equal values are different scales and purposes, not duplicates; within each group every value is unique by purpose. Deprecated aliases point at the new name instead of repeating the value. The Inherited by column lists the semantic roles that reach the primitive (directly or through semantic aliases); where no semantic role reaches it, it names the kept alias or the high-contrast override layer that does.

| Token | Purpose | Inherited by | Status | Verdict | Reason |
|---|---|---|---|---|---|
| `border.width.medium` | 2px borders, icon strokes, carets and focus rings; whole pixels only because Chrome renders 1.5px as 1px. | sem: border.emphasis | stable | pass | Inherited, single purpose, definition names when to use it. |
| `border.width.none` | No border (0): explicitly clears an edge or resets a border on a component part. | sem: border.none | stable | pass | Inherited, single purpose, definition names when to use it. |
| `border.width.thick` | 3px borders: selection indicators, checkbox and switch edges, emphasis bars. | sem: border.heavy | stable | pass | Inherited, single purpose, definition names when to use it. |
| `border.width.thin` | 1px borders: fields, buttons, cards, dividers and rules. | sem: border.default | stable | pass | Inherited, single purpose, definition names when to use it. |
| `breakpoint.2xl` | Breakpoint 2xl: 96rem (1536px) viewport width. | build @media substitution | stable | pass | Single source for @media rules; the build substitutes and verifies every bound width. |
| `breakpoint.lg` | Breakpoint lg: 64rem (1024px) viewport width. | build @media substitution | stable | pass | Single source for @media rules; the build substitutes and verifies every bound width. |
| `breakpoint.md` | Breakpoint md: 48rem (768px) viewport width. | build @media substitution | stable | pass | Single source for @media rules; the build substitutes and verifies every bound width. |
| `breakpoint.sm` | Breakpoint sm: 40rem (640px) viewport width. | build @media substitution | stable | pass | Single source for @media rules; the build substitutes and verifies every bound width. |
| `breakpoint.xl` | Breakpoint xl: 80rem (1280px) viewport width. | build @media substitution | stable | pass | Single source for @media rules; the build substitutes and verifies every bound width. |
| `color.accent.100` | Accent ramp light tint. | high-contrast overrides | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.200` | Accent active tint. | high-contrast overrides | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.300` | Light accent shade: accent text and emphasis on dark navigation and inverse surfaces. | sem: color.text.accent, color.text.visited | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.400` | Mid accent shade: solid accent fill in dark mode. | sem: color.accent.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.50` | Lightest accent wash. | sem: color.bg.accent-subtle | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.600` | Accent action shade: solid accent fill and accent text or icons on light surfaces. | sem: color.accent.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.700` | Deep accent shade: selected item on dark navigation and accent hover. | sem: color.bg.nav-selected, color.text.accent | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.800` | Dark accent shade: hover on the dark navigation bar and accent active state. | sem: color.bg.nav-hover, color.text.visited | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.900` | Darkest accent surface: navigation bar background and accent-subtle wash. | sem: color.bg.accent-subtle, color.bg.nav | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.accent.950` | Accent ramp darkest shade. | high-contrast overrides | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.black` | Pure black: dark-theme code and sunken surfaces, and the opaque base for elevation shadows. | sem: color.graphic.black | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.100` | Light brand tint: selected row, brand-subtle wash, secondary button fill and ghost active state. | sem: color.action.ghost.bg-active, color.action.primary.bg-active, color.action.secondary.bg (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.200` | Soft brand shade: secondary button hover, selected hover, link hover and dark-mode primary active. | sem: color.action.primary.bg-hover, color.action.secondary.bg-hover, color.bg.selection (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.300` | Bright brand shade: brand borders, focus on inverse, links and brand text on dark, and primary fill in dark. | sem: color.action.ghost.text, color.action.primary.bg, color.action.secondary.bg-active (+8) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.400` | Mid brand blue: primary button hover in dark mode. | sem: color.action.secondary.border | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.50` | Lightest brand tint: brand-muted wash, ghost-button hover and secondary text on tonal fills. | sem: color.action.ghost.bg-hover, color.action.secondary.text, color.bg.brand-muted | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.600` | Brand ramp mid-dark step (600): links the core brand step to the dark brand shades and completes the 11-step brand ramp. | sem: color.action.secondary.border | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.700` | Core brand shade: primary button fill, brand solid fills, focus ring and brand/selected borders. | sem: color.action.primary.bg, color.action.secondary.bg-active, color.border.brand (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.800` | Dark brand shade: primary hover, secondary text, ghost text, links and brand text on surfaces. | sem: color.action.ghost.text, color.action.primary.bg-hover, color.action.secondary.bg-hover (+6) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.900` | Deep action shade: primary active, secondary fill, selected background and link hover. | sem: color.action.ghost.bg-active, color.action.primary.bg-active, color.action.secondary.bg (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.brand.950` | Ink brand shade: brand-subtle and brand-muted washes and ghost hover in dark mode. | sem: color.action.ghost.bg-hover, color.bg.brand-muted, color.bg.brand-subtle | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.100` | Lightest danger tint: danger alert background and subtle danger hover/active washes. | sem: color.action.danger-ghost.bg-hover, color.action.danger.bg-active, color.status.danger.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.200` | Soft danger shade: danger text on subtle backgrounds and danger hover in dark mode. | sem: color.action.danger.bg-hover, color.dataviz.div.3, color.status.danger.text (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.300` | danger border and subtle accent: invalid outlines, danger status border and danger ghost text. | sem: color.action.danger-ghost.text, color.action.danger.bg, color.border.danger (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.400` | danger icon and solid danger fill in dark mode. | sem: color.dataviz.negative, color.status.danger.icon, color.status.danger.solid-bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.50` | Lightest 50 tint step: subtle wash, focus-adjacent backgrounds and selected rows. | high-contrast overrides | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.500` | Core destructive red: destructive button fill, invalid field outline and solid danger fill. | sem: color.action.danger.bg, color.border.danger, color.dataviz.div.2 (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.600` | Destructive button hover, danger icon and required-field marker. | sem: color.action.danger.bg-hover, color.status.danger.icon, color.text.required | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.700` | danger text and active destructive fill: danger alert text, border and ghost destructive text. | sem: color.action.danger-ghost.text, color.action.danger.bg-active, color.dataviz.div.1 (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.800` | Deep danger shade: dark-mode danger hover fill, dark negative dataviz fill and high-contrast danger text, borders, icons and action fill. | sem: color.dataviz.div.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.danger.900` | Dark danger wash: danger alert background in dark theme and subtle danger hover. | sem: color.action.danger-ghost.bg-hover, color.status.danger.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.dark.1` | Categorical chart series 1 of 6 (dark), used in order with a label, marker or pattern. | sem: color.dataviz.1, color.dataviz.7 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.dark.2` | Categorical chart series 2 of 6 (dark), used in order with a label, marker or pattern. | sem: color.dataviz.2, color.dataviz.8 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.dark.3` | Categorical chart series 3 of 6 (dark), used in order with a label, marker or pattern. | sem: color.dataviz.3, color.dataviz.9 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.dark.4` | Categorical chart series 4 of 6 (dark), used in order with a label, marker or pattern. | sem: color.dataviz.10, color.dataviz.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.dark.5` | Categorical chart series 5 of 6 (dark), used in order with a label, marker or pattern. | sem: color.dataviz.11, color.dataviz.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.dark.6` | Categorical chart series 6 of 6 (dark), used in order with a label, marker or pattern. | sem: color.dataviz.6 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.light.1` | Categorical chart series 1 of 6 (light), used in order with a label, marker or pattern. | sem: color.dataviz.1, color.dataviz.7 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.light.2` | Categorical chart series 2 of 6 (light), used in order with a label, marker or pattern. | sem: color.dataviz.2, color.dataviz.8 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.light.3` | Categorical chart series 3 of 6 (light), used in order with a label, marker or pattern. | sem: color.dataviz.3, color.dataviz.9 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.light.4` | Categorical chart series 4 of 6 (light), used in order with a label, marker or pattern. | sem: color.dataviz.10, color.dataviz.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.light.5` | Categorical chart series 5 of 6 (light), used in order with a label, marker or pattern. | sem: color.dataviz.11, color.dataviz.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.dataviz.light.6` | Categorical chart series 6 of 6 (light), used in order with a label, marker or pattern. | sem: color.dataviz.6 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.error.100` | Deprecated alias of color.danger.100. Use color.danger.100. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.200` | Deprecated alias of color.danger.200. Use color.danger.200. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.300` | Deprecated alias of color.danger.300. Use color.danger.300. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.400` | Deprecated alias of color.danger.400. Use color.danger.400. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.500` | Deprecated alias of color.danger.500. Use color.danger.500. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.600` | Deprecated alias of color.danger.600. Use color.danger.600. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.700` | Deprecated alias of color.danger.700. Use color.danger.700. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.800` | Deprecated alias of color.danger.800. Use color.danger.800. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.error.900` | Deprecated alias of color.danger.900. Use color.danger.900. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `color.info.100` | Info alert background in light theme. | sem: color.dataviz.seq.1, color.status.info.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.200` | Info text on subtle cyan backgrounds in dark theme. | sem: color.dataviz.div.5, color.dataviz.seq.2, color.dataviz.seq.7 (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.300` | Info border and dataviz mid-step. | sem: color.dataviz.div.7, color.dataviz.seq.3, color.status.info.border | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.400` | Info icon and solid info fill in dark mode. | sem: color.dataviz.seq.4, color.dataviz.seq.6, color.status.info.icon (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.500` | Info mid-step: teal with the ramp's raised chroma maximum. | sem: color.dataviz.div.6, color.dataviz.seq.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.600` | Info icon in light theme. | sem: color.dataviz.seq.4, color.status.info.icon | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.700` | Info solid badge or banner fill and info text on subtle cyan surfaces. | sem: color.dataviz.div.7, color.dataviz.seq.3, color.dataviz.seq.6 (+3) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.800` | Deep info shade. | sem: color.dataviz.div.5, color.dataviz.seq.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.info.900` | Dark info wash: info alert background in dark theme; keeps the info teal hue instead of greying out. | sem: color.dataviz.seq.1, color.dataviz.seq.7, color.status.info.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.100` | Light surface shade: sunken wells, hover wash, readonly inputs and dark inverse background. | sem: color.action.inverse-ghost.bg-hover, color.action.inverse.bg-hover, color.bg.disabled (+11) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.200` | Default border shade, secondary text in dark and inverse secondary text; disabled inverse fills. | sem: color.action.inverse-disabled.bg, color.action.inverse-ghost.bg-active, color.action.inverse.bg-active (+6) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.300` | Placeholder text, disabled text and strong/input borders; inverse muted borders in dark. | sem: color.action.inverse-disabled.text, color.border.input, color.border.inverse-muted (+4) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.400` | Neutral ramp mid-grey: skeleton placeholder blocks, the neutral dataviz series and high-contrast dark borders. | sem: color.dataviz.neutral, color.text.disabled | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.50` | Page canvas background in light theme. | sem: color.bg.canvas | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.500` | Mid grey: input borders, disabled text and secondary icons; crossed with inverse muted borders. | sem: color.bg.skeleton, color.border.input, color.border.inverse-muted (+4) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.600` | Tertiary text, placeholders, strong/default borders and dark hover surfaces. | sem: color.action.inverse.bg-active, color.border.default, color.text.placeholder | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.700` | Secondary text, subtle borders, light hover/disabled surfaces in dark mode. | sem: color.action.inverse-disabled.text, color.action.inverse-ghost.bg-active, color.action.inverse.bg-hover (+9) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.800` | Dark raised and inverse-subtle surfaces, readonly inputs and code line surfaces. | sem: color.action.inverse-disabled.bg, color.action.inverse-ghost.bg-hover, color.bg.hover (+5) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.900` | Primary text and icons; inverse surfaces, dark warning text and shadow hue. | sem: color.action.inverse.text, color.bg.inverse, color.bg.surface (+4) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.neutral.950` | Ink black: text on solid brand and status fills, inverse text/border in light theme and dark canvas. | sem: color.accent.on, color.action.danger.text, color.action.inverse-ghost.text (+10) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.scrim.dark` | Modal backdrop scrim on dark themes (black at 70% alpha). | sem: color.bg.scrim | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.scrim.light` | Modal backdrop scrim on light themes (ink at 55% alpha). | sem: color.bg.scrim | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.100` | Success alert background in light theme. | sem: color.status.success.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.200` | Success text on subtle status backgrounds in dark theme. | sem: color.status.success.text | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.300` | Success alert border. | sem: color.status.success.border | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.400` | Success icon and solid fill in dark mode. | sem: color.dataviz.positive, color.status.success.icon, color.status.success.solid-bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.600` | Success icon and solid badge or banner fill in light theme. | sem: color.dataviz.positive, color.status.success.icon, color.status.success.solid-bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.700` | Success text and border on subtle green surfaces. | sem: color.status.success.border, color.status.success.text | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.800` | Deep green step. | high-contrast overrides | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.success.900` | Dark success wash: success alert background in dark theme. | sem: color.status.success.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.comment` | Syntax comment on dark surfaces. | sem: color.code.comment | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.constant` | Syntax constant on dark surfaces. | sem: color.code.constant | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.function` | Syntax function on dark surfaces. | sem: color.code.function | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.keyword` | Syntax keyword on dark surfaces. | sem: color.code.keyword | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.number` | Syntax number on dark surfaces. | sem: color.code.number | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.punctuation` | Syntax punctuation on dark surfaces. | sem: color.code.punctuation | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.string` | Syntax string on dark surfaces. | sem: color.code.string | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.type` | Syntax type on dark surfaces. | sem: color.code.type | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.dark.variable` | Syntax variable on dark surfaces. | sem: color.code.variable | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.comment` | Syntax comment on light surfaces. | sem: color.code.comment | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.constant` | Syntax constant on light surfaces. | sem: color.code.constant | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.function` | Syntax function on light surfaces. | sem: color.code.function | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.keyword` | Syntax keyword on light surfaces. | sem: color.code.keyword | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.number` | Syntax number on light surfaces. | sem: color.code.number | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.punctuation` | Syntax punctuation on light surfaces. | sem: color.code.punctuation | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.string` | Syntax string on light surfaces. | sem: color.code.string | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.type` | Syntax type on light surfaces. | sem: color.code.type | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.syntax.light.variable` | Syntax variable on light surfaces. | sem: color.code.variable | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.100` | Warning alert background and code line highlight in light theme. | sem: color.bg.highlight, color.code.line-highlight, color.status.warning.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.200` | Search highlight background and warning text on subtle amber in dark theme. | sem: color.status.warning.text | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.300` | Warning border shade. | sem: color.status.warning.border | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.400` | Active search highlight, warning icon and warning solid fill in dark mode. | sem: color.status.warning.icon, color.status.warning.solid-bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.600` | Solid warning badge or banner fill in light theme. | sem: color.status.warning.solid-bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.700` | Warning icon, border and active highlight on dark surfaces. | sem: color.status.warning.border, color.status.warning.icon | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.800` | Warning text on subtle amber surfaces. | sem: color.bg.highlight, color.status.warning.text | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.900` | Dark warning wash: warning alert background in dark theme. | sem: color.status.warning.bg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.warning.950` | Darkest 950 step: deep text and dark-theme tonal washes. | high-contrast overrides | stable | pass | Inherited, single purpose, definition names when to use it. |
| `color.white` | Pure white: light-theme surface and input fill, and text, icons and borders on brand, nav, status and inverse fills. | sem: color.accent.on, color.action.danger.text, color.action.inverse-ghost.text (+17) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.avatar.lg` | 40px avatar. | sem: size.avatar-lg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.avatar.md` | 32px avatar. | sem: size.avatar-md | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.avatar.sm` | 24px avatar. | sem: size.avatar-sm | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.avatar.xl` | 64px avatar. | sem: size.avatar-xl | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.container.2xl` | 1280px container. | sem: container.xl | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.container.3xl` | 1536px container. | sem: container.2xl | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.container.lg` | 768px container. | sem: container.md | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.container.md` | 640px container. | sem: container.sm | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.container.sm` | 480px narrow container. | prim: size.480 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.container.xl` | 1024px container. | sem: container.lg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.lg` | 48px large control height: touch-first controls. | sem: size.control-lg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.lg-compact` | 40px large control height at compact density. | sem: size.control-lg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.lg-spacious` | 56px large control height at spacious density. | sem: size.control-lg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.md` | 40px default control height: buttons, fields and selects. | sem: size.control-md | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.md-compact` | 32px default control height at compact density. | sem: size.control-md | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.md-spacious` | 48px default control height at spacious density. | sem: size.control-md | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.sm` | 32px small control height: compact buttons and fields. | sem: size.control-sm | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.sm-compact` | 24px small control height at compact density. | sem: size.control-sm | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.control.sm-spacious` | 40px small control height at spacious density. | sem: size.control-sm | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.2xl` | 40px extra-large icon. | sem: size.icon-2xl | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.2xs` | 8px glyph and indicator size. | sem: size.icon-2xs | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.lg` | 24px navigation icon and minimum pointer target. | sem: size.icon-lg | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.md` | 20px icon inside a control. | sem: size.icon-md | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.sm` | 16px icon beside text. | sem: size.icon-sm | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.xl` | 32px large icon or compact avatar. | sem: size.icon-xl | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.icon.xs` | 12px small icon and indicator size. | sem: size.icon-xs | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.target.comfortable` | 44px comfortable touch target for coarse pointers. | sem: size.tap-target | stable | pass | Inherited, single purpose, definition names when to use it. |
| `dimension.target.min` | 24px absolute minimum target size (WCAG 2.2 target size minimum). | sem: size.target-min | stable | pass | Inherited, single purpose, definition names when to use it. |
| `duration.0` | Duration step 0ms (0). | sem: motion.duration.instant | stable | pass | Inherited, single purpose, definition names when to use it. |
| `duration.100` | Duration step 100ms (100). | sem: motion.duration.fast | stable | pass | Inherited, single purpose, definition names when to use it. |
| `duration.1200` | Duration step 1200ms (1200). | sem: motion.duration.ambient | stable | pass | Inherited, single purpose, definition names when to use it. |
| `duration.200` | Duration step 200ms (200). | sem: motion.duration.base | stable | pass | Inherited, single purpose, definition names when to use it. |
| `duration.400` | Duration step 400ms (400). | sem: motion.duration.slow | stable | pass | Inherited, single purpose, definition names when to use it. |
| `duration.reduced` | Duration step 0.01ms (reduced). | sem: motion.duration.ambient, motion.duration.base, motion.duration.fast (+2) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `easing.decelerate` | Decelerating curve for things entering: arrives fast and settles. Use for menus, dialogs and reveals. | sem: motion.easing.decelerate | stable | pass | Inherited, single purpose, definition names when to use it. |
| `easing.linear` | Linear curve for progress bars, spinners and looping loading animations only. | sem: motion.easing.linear | stable | pass | Inherited, single purpose, definition names when to use it. |
| `easing.standard` | Standard curve for things moving or resizing on screen, and the default for state transitions. | sem: motion.easing.standard | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.family.display` | Display family for headings, display titles and hero text: ABeeZee, then system sans fallbacks. ABeeZee ships weight 400 only. | sem: typography.display.large.family, typography.display.medium.family, typography.display.xlarge.family (+5) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.family.mono` | Monospaced family for code blocks, kbd, copy-value strings and technical numeric fields. | sem: typography.code.base.family, typography.code.large.family | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.family.sans` | Body and UI family: Inter variable weight 100-900, self-hosted, then system sans fallbacks. Used by body, label, caption, overline, stat, quote and legal roles. | sem: typography.body.base.family, typography.body.large.family, typography.body.small.family (+8) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.12` | 12px caption and control text: helper text, labels, tags, table meta and small buttons. | sem: typography.body.small.size, typography.code.base.size, typography.label.medium.size (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.14` | 14px default UI text: body copy, fields, buttons, tabs and links. | sem: typography.body.base.size, typography.code.large.size, typography.heading.h6.size (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.16` | 16px body-large text and larger controls; h5 and dialog body. | sem: typography.body.large.size, typography.heading.h5.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.18` | 18px subheadings, quotes and larger dialog titles; h4. | sem: typography.quote.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.20` | 20px lead paragraph and large UI text. | sem: typography.body.xlarge.size, typography.heading.h4.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.24` | 24px subheading and large figure text. | sem: typography.heading.h3.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.28` | 28px page titles, stat values and prominent figures; h2. | sem: typography.heading.h2.size, typography.stat.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.32` | 32px largest fixed heading: h1 and base headings; display sizes use fluid-32-40. | sem: typography.heading.h1.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.36` | 36px display and section title step. | sem: typography.display.medium.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.48` | 48px large display heading step above the fluid 32-40 display size. | sem: typography.display.xlarge.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.64` | 64px extra-large display heading step. | sem: typography.display.xxlarge.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.size.fluid-32-40` | Fluid display heading: 32px up to a 500px viewport, growing to 40px from 1000px; use for hero and page-header display text. DTCG fallback 2.5rem, with the CSS clamp in $extensions.atlas.expression. | sem: typography.display.large.size | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.weight.400` | Regular weight 400: default body and UI text in Inter, and the only weight in ABeeZee display headings (synthetic bold is disabled). | sem: typography.body.base.weight, typography.body.large.weight, typography.body.small.weight (+12) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.weight.500` | Medium weight 500: compact labels and buttons where Inter needs a light emphasis step. | sem: typography.label.medium.weight | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.weight.600` | Semibold weight 600: strong text, table headers, legends and large labels in Inter. | sem: typography.heading.h5.weight, typography.heading.h6.weight, typography.label.large.weight (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `font.weight.700` | Bold weight 700: uppercase overline labels in Inter; never used with ABeeZee, which has no bold face. | sem: typography.overline.weight | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.18` | 18px line height paired with 12px helper, label, tag and small-button text. | sem: typography.body.small.leading, typography.code.base.leading, typography.label.medium.leading (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.22` | 22px line height paired with 14px body, field, button and tab text. | sem: typography.body.base.leading, typography.code.large.leading, typography.heading.h6.leading (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.24` | 24px line height paired with 16px body-large and 18px subhead or quote text. | sem: typography.body.large.leading, typography.heading.h5.leading, typography.quote.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.28` | 28px line height paired with 20px lead text. | sem: typography.body.xlarge.leading, typography.heading.h4.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.32` | 32px line height paired with 24px subheadings. | sem: typography.heading.h3.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.36` | 36px line height paired with 28px headings, stat values and 32px h1 text. | sem: typography.heading.h1.leading, typography.heading.h2.leading, typography.stat.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.44` | 44px line height paired with 36px display and heading text. | sem: typography.display.medium.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.48` | 48px line height paired with the fluid display heading at 32 to 40px. | sem: typography.display.large.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.56` | 56px line height paired with 48px display text. | sem: typography.display.xlarge.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `leading.72` | 72px line height paired with 64px display text. | sem: typography.display.xxlarge.leading | stable | pass | Inherited, single purpose, definition names when to use it. |
| `measure.prose` | 40rem reading measure, about 68 characters at body size (replaces the invalid 68ch dimension and keeps DTCG dimension units valid). | sem: container.prose | stable | pass | Inherited, single purpose, definition names when to use it. |
| `offset.neg-3` | -3px optical nudge. | sem: offset.optical | stable | pass | Inherited, single purpose, definition names when to use it. |
| `opacity.disabled` | Whole-element opacity when a control is disabled; used by the switch. | sem: state.disabled | stable | pass | Inherited, single purpose, definition names when to use it. |
| `opacity.focus` | Focus state strength (16%) used by state.focus. | sem: state.focus | stable | pass | Inherited, single purpose, definition names when to use it. |
| `opacity.hover` | Hover state overlay strength (8%) used by state.hover and color-mix in oklab. | sem: state.hover | stable | pass | Inherited, single purpose, definition names when to use it. |
| `opacity.pressed` | Pressed state overlay strength (14%) used by state.pressed. | sem: state.pressed | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.2xl` | Largest corner radius (24px). | sem: radius.large | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.2xs` | 2px corners: chart bars, captcha, footer badges, show-more toggle. | sem: radius.tiny | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.full` | Fully rounded pills, switches, avatars, badges and round buttons (9999px). | sem: radius.pill | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.lg` | Cards and panels: overlays, date pickers, calendars, accordions. | sem: radius.surface | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.md` | Buttons, fields, selects, segmented controls, menus and popovers. | sem: radius.control | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.none` | No rounding: edges that meet another part, drawer edges and square utility blocks. | sem: radius.zero | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.sm` | Inner corner inside a control (stepper in a number field), tags and chips, tooltips, compact fields. | sem: radius.inner | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.xl` | Dialogs, drawers and sheets, command palette, the square FAB. | sem: radius.overlay | stable | pass | Inherited, single purpose, definition names when to use it. |
| `radius.xs` | Checkbox and small indicators, links. | sem: radius.small | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.2` | Shadow blur 2px. | sem: elevation.0, elevation.1 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.24` | Shadow blur 24px. | sem: elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.3` | Shadow blur 3px. | sem: elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.4` | Shadow blur 4px. | sem: elevation.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.48` | Shadow blur 48px. | sem: elevation.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.6` | Shadow blur 6px. | sem: elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.blur.8` | Shadow blur 8px. | sem: elevation.3, elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.black-45` | Shadow black at 45% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.black-50` | Shadow black at 50% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.1, elevation.3, elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.black-55` | Shadow black at 55% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.black-60` | Shadow black at 60% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.black-70` | Shadow black at 70% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.black-80` | Shadow black at 80% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.clear` | Transparent shadow colour for elevation 0. | sem: elevation.0 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.ink-08` | Shadow ink at 8% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.1, elevation.2, elevation.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.ink-10` | Shadow ink at 10% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.2, elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.ink-12` | Shadow ink at 12% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.ink-18` | Shadow ink at 18% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.color.ink-30` | Shadow ink at 30% opacity: colour and alpha in one precomposed value (no separate alpha scale). | sem: elevation.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.offset.0` | Shadow offset 0px. | sem: elevation.0, elevation.1, elevation.2 (+3) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.offset.1` | Shadow offset 1px. | sem: elevation.1, elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.offset.12` | Shadow offset 12px. | sem: elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.offset.2` | Shadow offset 2px. | sem: elevation.2, elevation.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.offset.24` | Shadow offset 24px. | sem: elevation.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.offset.4` | Shadow offset 4px. | sem: elevation.3, elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.spread.0` | Shadow spread 0px. | sem: elevation.0, elevation.1, elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.spread.neg-1` | Shadow spread -1px. | sem: elevation.2 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.spread.neg-12` | Shadow spread -12px. | sem: elevation.5 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.spread.neg-2` | Shadow spread -2px. | sem: elevation.3 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.spread.neg-4` | Shadow spread -4px. | sem: elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `shadow.spread.neg-6` | Shadow spread -6px. | sem: elevation.4 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `size.1024` | Deprecated alias of dimension.container.xl. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.12` | Deprecated alias of dimension.icon.xs. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.1280` | Deprecated alias of dimension.container.2xl. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.1536` | Deprecated alias of dimension.container.3xl. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.16` | Deprecated alias of dimension.icon.sm. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.20` | Deprecated alias of dimension.icon.md. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.24` | Deprecated alias of dimension.icon.lg. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.32` | Deprecated alias of dimension.icon.xl. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.40` | Deprecated alias of dimension.icon.2xl. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.44` | Deprecated alias of dimension.target.comfortable. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.480` | Deprecated alias of dimension.container.sm. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.640` | Deprecated alias of dimension.container.md. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.68ch` | Deprecated alias of measure.prose. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.768` | Deprecated alias of dimension.container.lg. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.8` | Deprecated alias of dimension.icon.2xs. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `size.neg-3` | Deprecated alias of offset.neg-3. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.0` | Zero spacing: resets padding, margin or a gap to none. | sem: density.space.0, layout.sticky-offset | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.0-5` | Deprecated alias of space.px2 (2px). Use space.px2. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.1` | Deprecated alias of space.px4 (4px). Use space.px4. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.1-5` | Deprecated alias of space.px6 (6px). Use space.px6. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.10` | Deprecated alias of space.px40 (40px). Use space.px40. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.11` | Deprecated alias of space.px44 (44px). Use space.px44. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.12` | Deprecated alias of space.px48 (48px). Use space.px48. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.14` | Deprecated alias of space.px56 (56px). Use space.px56. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.16` | Deprecated alias of space.px64 (64px). Use space.px64. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.2` | Deprecated alias of space.px8 (8px). Use space.px8. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.2-5` | Deprecated alias of space.px10 (10px). Use space.px10. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.20` | Deprecated alias of space.px80 (80px). Use space.px80. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.24` | Deprecated alias of space.px96 (96px). Use space.px96. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.3` | Deprecated alias of space.px12 (12px). Use space.px12. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.32` | Deprecated alias of space.px128 (128px). Use space.px128. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.4` | Deprecated alias of space.px16 (16px). Use space.px16. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.5` | Deprecated alias of space.px20 (20px). Use space.px20. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.6` | Deprecated alias of space.px24 (24px). Use space.px24. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.7` | Deprecated alias of space.px28 (28px). Use space.px28. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.8` | Deprecated alias of space.px32 (32px). Use space.px32. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `space.px10` | 10px: horizontal padding for medium-density controls (density control-padding-x). | sem: density.space.px10 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px12` | 12px: default stack gap and control padding (density gap-stack and control-padding-x). | sem: density.control-padding-x, density.gap-stack, density.space.px12 (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px128` | 128px: largest page rhythm step for wide layouts. | sem: density.space.px128 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px16` | 16px: field-group gap and card inset (density gap-field). | sem: density.gap-field, density.space.px16, space.stack-default | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px2` | 2px: focus-ring offset and tight inline gaps between icon and label. | sem: density.space.px2, focus.ring-offset | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px20` | 20px: roomier gap inside small clusters and tours. | sem: density.space.px20 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px24` | 24px: page-level gap between blocks (density gap-page). | sem: density.space.px24, space.page-gutter | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px28` | 28px: panel padding and navigation-rail spacing. | sem: density.space.px28 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px32` | 32px: section gap and small/medium control height reference (density gap-section, control-height-sm). | sem: density.gap-section, density.space.px32 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px4` | 4px: tightest gap inside controls and between icon and text. | sem: density.space.px4, space.inline-tight | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px40` | 40px: medium control height and large block padding (density control-height-md). | sem: density.space.px40 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px44` | 44px: table and list row height (density row-height). | sem: density.row-height | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px48` | 48px: large control height and section separation (density control-height-lg). | sem: density.space.px48 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px56` | 56px: minimum large control height and generous row spacing (density control-height-lg). | sem: density.space.px56 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px6` | 6px: compact inline gap between metadata and controls (density gap-inline). | sem: density.space.px6 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px64` | 64px: major section separation and large page rhythm. | sem: density.space.px64 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px8` | 8px: base control gap and compact padding (density gap-control). | sem: density.gap-control, density.space.px8, space.inline-default (+1) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px80` | 80px: large-screen section rhythm and navigation spacing. | sem: density.space.px80 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `space.px96` | 96px: hero and major layout spacing. | sem: density.space.px96 | stable | pass | Inherited, single purpose, definition names when to use it. |
| `tracking.0` | Normal tracking for body, inputs, links, code and most components. | sem: typography.body.base.tracking, typography.body.large.tracking, typography.body.small.tracking (+7) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `tracking.0-02` | Slightly open tracking (0.02em) for small labels, buttons, h6 and badges. | sem: typography.heading.h6.tracking, typography.label.large.tracking, typography.label.medium.tracking | stable | pass | Inherited, single purpose, definition names when to use it. |
| `tracking.0-08` | Wide tracking (0.08em) for uppercase overline labels only. | sem: typography.overline.tracking | stable | pass | Inherited, single purpose, definition names when to use it. |
| `tracking.neg-0-01` | Tight tracking (-0.01em) for large headings, stats and display type so big text does not loosen. | sem: typography.display.large.tracking, typography.display.medium.tracking, typography.display.xlarge.tracking (+4) | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.0` | Stacking step 0; use the semantic layer.* role instead of this primitive. | sem: layer.base | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.10` | Deprecated alias of z.0. Use the semantic layer.* role instead. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `z.100` | Stacking step 100; use the semantic layer.* role instead of this primitive. | sem: layer.sticky | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.1000` | Deprecated alias of z.100. Use the semantic layer.* role instead. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `z.1100` | Deprecated alias of z.200. Use the semantic layer.* role instead. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `z.1150` | Deprecated alias of z.300. Use the semantic layer.* role instead. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `z.1300` | Deprecated alias of z.500. Use the semantic layer.* role instead. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `z.1400` | Deprecated alias of z.600. Use the semantic layer.* role instead. | none | deprecated | deprecated alias | Deprecated alias; still shipped and checked, names its replacement in the description. Removal release 2.0.0. |
| `z.200` | Stacking step 200; use the semantic layer.* role instead of this primitive. | sem: layer.dropdown | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.300` | Stacking step 300; use the semantic layer.* role instead of this primitive. | sem: layer.popover | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.400` | Stacking step 400; use the semantic layer.* role instead of this primitive. | sem: layer.overlay | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.500` | Stacking step 500; use the semantic layer.* role instead of this primitive. | sem: layer.modal | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.600` | Stacking step 600; use the semantic layer.* role instead of this primitive. | sem: layer.toast | stable | pass | Inherited, single purpose, definition names when to use it. |
| `z.700` | Stacking step 700; use the semantic layer.* role instead of this primitive. | sem: layer.tooltip | stable | pass | Inherited, single purpose, definition names when to use it. |
