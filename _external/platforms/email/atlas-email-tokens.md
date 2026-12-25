# Atlas Design 1.67.10: email tokens

Static values for HTML email. Email clients drop CSS custom properties, so every value here is literal: inline them on the element (`style="color: #151719"`) or use the generated classes in `_external/platforms/email/atlas-email.css`. The dark column applies through the class media query or a dark-mode inline override.

## Colours

| Token | Variable | Class | Light | Dark | Use |
|---|---|---|---|---|---|
| `color.bg.canvas` | `--atlas-color-bg-canvas` | `ae-bg-canvas` | `#f6f7f8` | `#0a0b0c` | Page background behind all surfaces; use on the body and full-page wrappers, never on cards or fields. |
| `color.bg.surface` | `--atlas-color-bg-surface` | `ae-bg-surface` | `#ffffff` | `#1a1d20` | Default card, panel and field surface; the base layer for content placed on the page. |
| `color.bg.surface-raised` | `--atlas-color-bg-surface-raised` | `ae-bg-surface-raised` | `#ffffff` | `#2d3135` | Raised layer above surface: popovers, menus, select lists, dialogs and toasts. |
| `color.bg.surface-sunken` | `--atlas-color-bg-surface-sunken` | `ae-bg-surface-sunken` | `#ebedef` | `#0a0b0c` | Recessed surface: wells, table headers, code blocks and skeleton placeholders. |
| `color.bg.inverse` | `--atlas-color-bg-inverse` | `ae-bg-inverse` | `#1a1d20` | `#ebedef` | Inverse surface for tooltips, snackbars and inverse sections; text on it uses text.inverse. |
| `color.bg.brand-subtle` | `--atlas-color-bg-brand-subtle` | `ae-bg-brand-subtle` | `#dff0ff` | `#031f35` | Soft brand wash for badges, tags, avatars and selected brand surfaces. |
| `color.bg.accent-subtle` | `--atlas-color-bg-accent-subtle` | `ae-bg-accent-subtle` | `#f9f5ff` | `#35274c` | Soft accent wash for the atlas-bg-accent-subtle utility. Experimental: utility-only; no component inherits it yet. |
| `color.bg.nav` | `--atlas-color-bg-nav` | `ae-bg-nav` | `#35274c` | `#35274c` | Navigation bar, tab bar and other dark brand surfaces; text on it uses text.on-nav. |
| `color.bg.hover` | `--atlas-color-bg-hover` | `ae-bg-hover` | `#ebedef` | `#2d3135` | Neutral hover wash for rows, list items and interactive surfaces. |
| `color.bg.active` | `--atlas-color-bg-active` | `ae-bg-active` | `#dbdee1` | `#41464a` | Neutral pressed wash for interactive surfaces while active. |
| `color.bg.selected` | `--atlas-color-bg-selected` | `ae-bg-selected` | `#dff0ff` | `#013151` | Selected row, item or option background; pair with border.selected or a check mark so selection is not colour alone. |
| `color.bg.selection` | `--atlas-color-bg-selection` | `ae-bg-selection` | `#bee0fe` | `#00446e` | Text selection background (::selection); pairs with color.text.primary. |
| `color.bg.disabled` | `--atlas-color-bg-disabled` | `ae-bg-disabled` | `#ebedef` | `#41464a` | Disabled control background; pair with text.disabled and a non-colour cue. |
| `color.bg.scrim` | `--atlas-color-bg-scrim` | `ae-bg-scrim` | `#1b1e228c` | `#000000b3` | Modal backdrop behind dialogs, drawers, sheets and lightboxes; aliases the scrim primitive palette. |
| `color.bg.brand-muted` | `--atlas-color-bg-brand-muted` | `ae-bg-brand-muted` | `#f0f8ff` | `#031f35` | Quietest brand wash for emphasised table columns and notification rows. |
| `color.bg.inverse-subtle` | `--atlas-color-bg-inverse-subtle` | `ae-bg-inverse-subtle` | `#2d3135` | `#ebedef` | Second inverse surface inside bg.inverse for hover or a raised region. |
| `color.bg.nav-hover` | `--atlas-color-bg-nav-hover` | `ae-bg-nav-hover` | `#4b366c` | `#4b366c` | Hover background for an item on bg.nav. |
| `color.bg.nav-selected` | `--atlas-color-bg-nav-selected` | `ae-bg-nav-selected` | `#61458d` | `#61458d` | Selected item background on bg.nav. |
| `color.bg.input-readonly` | `--atlas-color-bg-input-readonly` | `ae-bg-input-readonly` | `#ebedef` | `#2d3135` | Read-only field background; use instead of bg.surface when a field cannot be edited. |
| `color.bg.skeleton` | `--atlas-color-bg-skeleton` | `ae-bg-skeleton` | `#70757b` | `#70757b` | Skeleton placeholder base block while content loads; decorative and hidden from assistive technology. |
| `color.bg.skeleton-shimmer` | `--atlas-color-bg-skeleton-shimmer` | `ae-bg-skeleton-shimmer` | `#ebedef` | `#41464a` | Skeleton shimmer highlight over bg.skeleton; the shimmer stops under reduced motion. |
| `color.bg.highlight` | `--atlas-color-bg-highlight` | `ae-bg-highlight` | `#f8e4d0` | `#4f2800` | Mark and search-match highlight background; text on it uses text.on-highlight. |
| `color.text.primary` | `--atlas-color-text-primary` | `ae-text-primary` | `#1a1d20` | `#ffffff` | Body text, headings and primary labels on surfaces and canvas. |
| `color.text.secondary` | `--atlas-color-text-secondary` | `ae-text-secondary` | `#2d3135` | `#ebedef` | Supporting text, descriptions, captions and labels beside primary text. |
| `color.text.tertiary` | `--atlas-color-text-tertiary` | `ae-text-tertiary` | `#41464a` | `#dbdee1` | Hints, metadata and timestamps; still meets 4.5:1 on canvas and surface. |
| `color.text.placeholder` | `--atlas-color-text-placeholder` | `ae-text-placeholder` | `#565b61` | `#c1c4c8` | Placeholder text inside empty inputs; meets 4.5:1 on input surfaces. |
| `color.text.disabled` | `--atlas-color-text-disabled` | `ae-text-disabled` | `#41464a` | `#92979d` | Disabled text and labels; meets 4.5:1 on bg.disabled in the light theme. |
| `color.text.inverse` | `--atlas-color-text-inverse` | `ae-text-inverse` | `#ffffff` | `#0a0b0c` | Primary text on bg.inverse, such as tooltips, snackbars and inverse sections. |
| `color.text.on-nav` | `--atlas-color-text-on-nav` | `ae-text-on-nav` | `#ffffff` | `#ffffff` | Primary text and icons on bg.nav. |
| `color.text.on-nav-muted` | `--atlas-color-text-on-nav-muted` | `ae-text-on-nav-muted` | `#ebedef` | `#dbdee1` | Secondary text and icons on bg.nav, such as inactive navigation items. |
| `color.text.link` | `--atlas-color-text-link` | `ae-text-link` | `#00446e` | `#84c7ff` | Inline links and link-styled buttons on surfaces; keep the underline so colour is not the only cue. |
| `color.text.link-hover` | `--atlas-color-text-link-hover` | `ae-text-link-hover` | `#013151` | `#bee0fe` | Hover state of inline links. |
| `color.text.visited` | `--atlas-color-text-visited` | `ae-text-visited` | `#4b366c` | `#c9b6ef` | Visited link colour (a:visited); meets 4.5:1 on every surface. |
| `color.text.brand` | `--atlas-color-text-brand` | `ae-text-brand` | `#00446e` | `#84c7ff` | Brand-coloured text on surfaces when it is not a link, such as a checked option mark. |
| `color.text.accent` | `--atlas-color-text-accent` | `ae-text-accent` | `#61458d` | `#c9b6ef` | Accent-coloured text on surfaces for accent emphasis. |
| `color.text.on-highlight` | `--atlas-color-text-on-highlight` | `ae-text-on-highlight` | `#1a1d20` | `#ffffff` | Text on bg.highlight and bg.highlight-active, keeping 4.5:1 contrast. |
| `color.text.inverse-secondary` | `--atlas-color-text-inverse-secondary` | `ae-text-inverse-secondary` | `#dbdee1` | `#41464a` | Supporting text on bg.inverse and inverse sections. |
| `color.text.link-inverse` | `--atlas-color-text-link-inverse` | `ae-text-link-inverse` | `#84c7ff` | `#00446e` | Links on bg.inverse and inverse sections. |
| `color.text.required` | `--atlas-color-text-required` | `ae-text-required` | `#b31319` | `#feb5ac` | Required-field marker text; pair with the word required or an asterisk, never colour alone. |
| `color.border.subtle` | `--atlas-color-border-subtle` | `ae-border-subtle` | `#ebedef` | `#41464a` | Hairline dividers inside components, such as table row lines and section separators. |
| `color.border.default` | `--atlas-color-border-default` | `ae-border-default` | `#dbdee1` | `#565b61` | Default card, panel and control border; the standard 1px outline on surfaces. |
| `color.border.strong` | `--atlas-color-border-strong` | `ae-border-strong` | `#70757b` | `#c1c4c8` | Emphasised borders, control hover outlines and table header rules. |
| `color.border.input` | `--atlas-color-border-input` | `ae-border-input` | `#70757b` | `#c1c4c8` | Form control outline; meets 3:1 against surface, canvas, sunken and hover washes. |
| `color.border.focus` | `--atlas-color-border-focus` | `ae-border-focus` | `#05588c` | `#84c7ff` | Focus ring colour for controls on light and dark surfaces; meets 3:1. |
| `color.border.focus-on-inverse` | `--atlas-color-border-focus-on-inverse` | `ae-border-focus-on-inverse` | `#84c7ff` | `#00446e` | Focus ring on inverse surfaces in both themes; use on inverse buttons and links. |
| `color.border.focus-on-nav` | `--atlas-color-border-focus-on-nav` | `ae-border-focus-on-nav` | `#84c7ff` | `#84c7ff` | Focus ring on the dark navigation, bottom navigation and lightbox surfaces in both themes; meets 3:1. |
| `color.border.danger` | `--atlas-color-border-danger` | `ae-border-danger` | `#d5322f` | `#f8877b` | Invalid field or validation outline; pair with an error message, never colour alone. |
| `color.border.brand` | `--atlas-color-border-brand` | `ae-border-brand` | `#05588c` | `#84c7ff` | Brand accent rule such as the quote marker bar; meets 3:1. |
| `color.border.selected` | `--atlas-color-border-selected` | `ae-border-selected` | `#05588c` | `#84c7ff` | Selected card or option outline; pair with a check mark or selected surface. |
| `color.border.inverse` | `--atlas-color-border-inverse` | `ae-border-inverse` | `#ffffff` | `#0a0b0c` | Border on inverse surfaces, such as an outlined inverse button. |
| `color.border.inverse-muted` | `--atlas-color-border-inverse-muted` | `ae-border-inverse-muted` | `#c1c4c8` | `#70757b` | Divider on inverse surfaces such as inverse sections. |
| `color.action.primary.bg` | `--atlas-color-action-primary-bg` | `ae-action-primary-bg` | `#05588c` | `#84c7ff` | Primary action fill and active control emphasis, including primary buttons, progress, sliders and checked controls. |
| `color.action.primary.bg-hover` | `--atlas-color-action-primary-bg-hover` | `ae-action-primary-bg-hover` | `#00446e` | `#bee0fe` | Hover state of primary action fills and active controls. |
| `color.action.primary.bg-active` | `--atlas-color-action-primary-bg-active` | `ae-action-primary-bg-active` | `#013151` | `#dff0ff` | Pressed state of primary action fills and active controls. |
| `color.action.primary.text` | `--atlas-color-action-primary-text` | `ae-action-primary-text` | `#ffffff` | `#0a0b0c` | Text and icons on primary action fills; meets 4.5:1 in both themes. |
| `color.action.secondary.bg` | `--atlas-color-action-secondary-bg` | `ae-action-secondary-bg` | `#dff0ff` | `#013151` | Secondary tonal button fill for a quieter action beside a primary one. |
| `color.action.secondary.bg-hover` | `--atlas-color-action-secondary-bg-hover` | `ae-action-secondary-bg-hover` | `#bee0fe` | `#00446e` | Hover state of the secondary tonal button fill. |
| `color.action.secondary.bg-active` | `--atlas-color-action-secondary-bg-active` | `ae-action-secondary-bg-active` | `#84c7ff` | `#05588c` | Pressed state of the secondary tonal button fill. |
| `color.action.secondary.text` | `--atlas-color-action-secondary-text` | `ae-action-secondary-text` | `#00446e` | `#f0f8ff` | Text and icons on the secondary tonal button. |
| `color.action.secondary.border` | `--atlas-color-action-secondary-border` | `ae-action-secondary-border` | `#066fb0` | `#4da7ee` | Border of the secondary tonal button. |
| `color.action.ghost.text` | `--atlas-color-action-ghost-text` | `ae-action-ghost-text` | `#00446e` | `#84c7ff` | Text and icons of a ghost or text button on a neutral surface. |
| `color.action.ghost.bg-hover` | `--atlas-color-action-ghost-bg-hover` | `ae-action-ghost-bg-hover` | `#f0f8ff` | `#031f35` | Hover background of a ghost or text button. |
| `color.action.ghost.bg-active` | `--atlas-color-action-ghost-bg-active` | `ae-action-ghost-bg-active` | `#dff0ff` | `#013151` | Pressed background of a ghost or text button. |
| `color.action.danger.bg` | `--atlas-color-action-danger-bg` | `ae-action-danger-bg` | `#d5322f` | `#f8877b` | Destructive action fill for delete and irreversible buttons. |
| `color.action.danger.bg-hover` | `--atlas-color-action-danger-bg-hover` | `ae-action-danger-bg-hover` | `#b31319` | `#feb5ac` | Hover state of a destructive action fill. |
| `color.action.danger.bg-active` | `--atlas-color-action-danger-bg-active` | `ae-action-danger-bg-active` | `#8a0e11` | `#ffddd9` | Pressed state of a destructive action fill. |
| `color.action.danger.text` | `--atlas-color-action-danger-text` | `ae-action-danger-text` | `#ffffff` | `#0a0b0c` | Text and icons on destructive action fills; meets 4.5:1. |
| `color.action.inverse.bg` | `--atlas-color-action-inverse-bg` | `ae-action-inverse-bg` | `#ffffff` | `#0a0b0c` | Solid button fill on an inverse surface. |
| `color.action.inverse.bg-hover` | `--atlas-color-action-inverse-bg-hover` | `ae-action-inverse-bg-hover` | `#ebedef` | `#41464a` | Hover state of a solid button on an inverse surface. |
| `color.action.inverse.bg-active` | `--atlas-color-action-inverse-bg-active` | `ae-action-inverse-bg-active` | `#dbdee1` | `#565b61` | Pressed state of a solid button on an inverse surface. |
| `color.action.inverse.text` | `--atlas-color-action-inverse-text` | `ae-action-inverse-text` | `#1a1d20` | `#ffffff` | Text and icons on a solid inverse button. |
| `color.action.inverse-ghost.text` | `--atlas-color-action-inverse-ghost-text` | `ae-action-inverse-ghost-text` | `#ffffff` | `#0a0b0c` | Text and icons of a ghost button on an inverse surface. |
| `color.action.inverse-ghost.bg-hover` | `--atlas-color-action-inverse-ghost-bg-hover` | `ae-action-inverse-ghost-bg-hover` | `#2d3135` | `#ebedef` | Hover background of a ghost button on an inverse surface. |
| `color.action.inverse-ghost.bg-active` | `--atlas-color-action-inverse-ghost-bg-active` | `ae-action-inverse-ghost-bg-active` | `#41464a` | `#dbdee1` | Pressed background of a ghost button on an inverse surface. |
| `color.action.inverse-disabled.bg` | `--atlas-color-action-inverse-disabled-bg` | `ae-action-inverse-disabled-bg` | `#2d3135` | `#dbdee1` | Disabled fill of a solid button on an inverse surface. |
| `color.action.inverse-disabled.text` | `--atlas-color-action-inverse-disabled-text` | `ae-action-inverse-disabled-text` | `#c1c4c8` | `#41464a` | Disabled text and icons on inverse buttons and inverse ghost buttons. |
| `color.action.danger-ghost.text` | `--atlas-color-action-danger-ghost-text` | `ae-action-danger-ghost-text` | `#8a0e11` | `#f8877b` | Destructive text action on a neutral surface, such as a danger menu item. |
| `color.action.danger-ghost.bg-hover` | `--atlas-color-action-danger-ghost-bg-hover` | `ae-action-danger-ghost-bg-hover` | `#ffddd9` | `#380706` | Hover background of a destructive ghost action or danger menu item. |
| `color.accent.bg` | `--atlas-color-accent-bg` | `ae-accent-bg` | `#7a59ae` | `#ad94da` | Solid accent fill for accent emphasis, currently the accent floating action button. |
| `color.accent.on` | `--atlas-color-accent-on` | `ae-accent-on` | `#ffffff` | `#0a0b0c` | Text and icons on accent.bg; meets 4.5:1 in both themes. |
| `color.status.success.bg` | `--atlas-color-status-success-bg` | `ae-status-success-bg` | `#d5eeda` | `#01230e` | Success background wash for a success alert, badge, tag or toast. |
| `color.status.success.border` | `--atlas-color-status-success-border` | `ae-status-success-border` | `#77c08b` | `#06582b` | Success outline for completed or verified states and items. |
| `color.status.success.text` | `--atlas-color-status-success-text` | `ae-status-success-text` | `#06582b` | `#aad8b5` | Text on status.success.bg and in success messages; meets 4.5:1. |
| `color.status.success.icon` | `--atlas-color-status-success-icon` | `ae-status-success-icon` | `#08743a` | `#46a968` | Success icon, meter fill and progress tone on surfaces and subtle success backgrounds; meets 3:1. |
| `color.status.success.solid-bg` | `--atlas-color-status-success-solid-bg` | `ae-status-success-solid-bg` | `#08743a` | `#46a968` | Solid success fill for solid badges, banner markers and alert icons; pair with status.success.solid-text. |
| `color.status.success.solid-text` | `--atlas-color-status-success-solid-text` | `ae-status-success-solid-text` | `#ffffff` | `#0a0b0c` | Text and icons on status.success.solid-bg; meets 4.5:1. |
| `color.status.warning.bg` | `--atlas-color-status-warning-bg` | `ae-status-warning-bg` | `#f8e4d0` | `#2f1600` | Warning background wash for a warning alert, badge, tag or toast. |
| `color.status.warning.border` | `--atlas-color-status-warning-border` | `ae-status-warning-border` | `#dda05b` | `#703900` | Warning outline for warning state borders. |
| `color.status.warning.text` | `--atlas-color-status-warning-text` | `ae-status-warning-text` | `#4f2800` | `#ecc49a` | Text on status.warning.bg and in warning messages; meets 4.5:1. |
| `color.status.warning.icon` | `--atlas-color-status-warning-icon` | `ae-status-warning-icon` | `#703900` | `#cb7e04` | Warning icon, meter fill and progress tone on surfaces and subtle warning backgrounds; meets 3:1. |
| `color.status.warning.solid-bg` | `--atlas-color-status-warning-solid-bg` | `ae-status-warning-solid-bg` | `#934c00` | `#cb7e04` | Solid warning fill for solid badges, banner markers and alert icons; pair with status.warning.solid-text. |
| `color.status.warning.solid-text` | `--atlas-color-status-warning-solid-text` | `ae-status-warning-solid-text` | `#ffffff` | `#0a0b0c` | Text and icons on status.warning.solid-bg; meets 4.5:1. |
| `color.status.danger.bg` | `--atlas-color-status-danger-bg` | `ae-status-danger-bg` | `#ffddd9` | `#380706` | Danger background wash for a danger alert, badge, tag or toast. |
| `color.status.danger.border` | `--atlas-color-status-danger-border` | `ae-status-danger-border` | `#f8877b` | `#8a0e11` | Danger outline for an error or invalid-control state. |
| `color.status.danger.text` | `--atlas-color-status-danger-text` | `ae-status-danger-text` | `#8a0e11` | `#feb5ac` | Text on status.danger.bg and in danger messages; meets 4.5:1. |
| `color.status.danger.icon` | `--atlas-color-status-danger-icon` | `ae-status-danger-icon` | `#b31319` | `#ec5c52` | Danger icon, meter fill and progress tone on surfaces and subtle danger backgrounds; meets 3:1. |
| `color.status.danger.solid-bg` | `--atlas-color-status-danger-solid-bg` | `ae-status-danger-solid-bg` | `#d5322f` | `#ec5c52` | Solid danger fill for solid badges, banner markers and alert icons; pair with status.danger.solid-text. |
| `color.status.danger.solid-text` | `--atlas-color-status-danger-solid-text` | `ae-status-danger-solid-text` | `#ffffff` | `#0a0b0c` | Text and icons on status.danger.solid-bg; meets 4.5:1. |
| `color.status.info.bg` | `--atlas-color-status-info-bg` | `ae-status-info-bg` | `#d2ecec` | `#002223` | Info background wash for a info alert, badge, tag or toast. |
| `color.status.info.border` | `--atlas-color-status-info-border` | `ae-status-info-border` | `#69bdbe` | `#005759` | Info outline for informational state borders. |
| `color.status.info.text` | `--atlas-color-status-info-text` | `ae-status-info-text` | `#005759` | `#9cd7d7` | Text on status.info.bg and in info messages; meets 4.5:1. |
| `color.status.info.icon` | `--atlas-color-status-info-icon` | `ae-status-info-icon` | `#007275` | `#26a7a8` | Info icon, meter fill and progress tone on surfaces and subtle info backgrounds; meets 3:1. |
| `color.status.info.solid-bg` | `--atlas-color-status-info-solid-bg` | `ae-status-info-solid-bg` | `#005759` | `#26a7a8` | Solid info fill for solid badges, banner markers and alert icons; pair with status.info.solid-text. |
| `color.status.info.solid-text` | `--atlas-color-status-info-solid-text` | `ae-status-info-solid-text` | `#ffffff` | `#0a0b0c` | Text and icons on status.info.solid-bg; meets 4.5:1. |
| `color.dataviz.1` | `--atlas-color-dataviz-1` | `ae-dataviz-1` | `#752870` | `#e7566b` | Categorical chart series 1 of 6; pass CVD separation (OKLab >= 0.08 normal/protan/deutan) and 3:1 against surfaces; pair with a label, marker or pattern. |
| `color.dataviz.2` | `--atlas-color-dataviz-2` | `ae-dataviz-2` | `#c27600` | `#00f0f2` | Categorical chart series 2 of 6; pass CVD separation (OKLab >= 0.08 normal/protan/deutan) and 3:1 against surfaces; pair with a label, marker or pattern. |
| `color.dataviz.3` | `--atlas-color-dataviz-3` | `ae-dataviz-3` | `#5f80f5` | `#6684fb` | Categorical chart series 3 of 6; pass CVD separation (OKLab >= 0.08 normal/protan/deutan) and 3:1 against surfaces; pair with a label, marker or pattern. |
| `color.dataviz.4` | `--atlas-color-dataviz-4` | `ae-dataviz-4` | `#924200` | `#ffba00` | Categorical chart series 4 of 6; pass CVD separation (OKLab >= 0.08 normal/protan/deutan) and 3:1 against surfaces; pair with a label, marker or pattern. |
| `color.dataviz.5` | `--atlas-color-dataviz-5` | `ae-dataviz-5` | `#cd509f` | `#00b5ce` | Categorical chart series 5 of 6; pass CVD separation (OKLab >= 0.08 normal/protan/deutan) and 3:1 against surfaces; pair with a label, marker or pattern. |
| `color.dataviz.6` | `--atlas-color-dataviz-6` | `ae-dataviz-6` | `#611300` | `#b53989` | Categorical chart series 6 of 6; pass CVD separation (OKLab >= 0.08 normal/protan/deutan) and 3:1 against surfaces; pair with a label, marker or pattern. |
| `color.dataviz.7` | `--atlas-color-dataviz-7` | `ae-dataviz-7` | `#752870` | `#e7566b` | Deprecated: the categorical palette is capped at 6 series; this token cycles to series 1. Use direct labels, markers or patterns instead of more colours. |
| `color.dataviz.8` | `--atlas-color-dataviz-8` | `ae-dataviz-8` | `#c27600` | `#00f0f2` | Deprecated: the categorical palette is capped at 6 series; this token cycles to series 2. Use direct labels, markers or patterns instead of more colours. |
| `color.dataviz.9` | `--atlas-color-dataviz-9` | `ae-dataviz-9` | `#5f80f5` | `#6684fb` | Deprecated: the categorical palette is capped at 6 series; this token cycles to series 3. Use direct labels, markers or patterns instead of more colours. |
| `color.dataviz.10` | `--atlas-color-dataviz-10` | `ae-dataviz-10` | `#924200` | `#ffba00` | Deprecated: the categorical palette is capped at 6 series; this token cycles to series 4. Use direct labels, markers or patterns instead of more colours. |
| `color.dataviz.11` | `--atlas-color-dataviz-11` | `ae-dataviz-11` | `#cd509f` | `#00b5ce` | Deprecated: the categorical palette is capped at 6 series; this token cycles to series 5. Use direct labels, markers or patterns instead of more colours. |
| `color.dataviz.seq.1` | `--atlas-color-dataviz-seq-1` | `ae-dataviz-seq-1` | `#d2ecec` | `#002223` | Sequential chart scale step 1 of 7, low to high magnitude (low-magnitude fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.seq.2` | `--atlas-color-dataviz-seq-2` | `ae-dataviz-seq-2` | `#9cd7d7` | `#003c3d` | Sequential chart scale step 2 of 7, low to high magnitude (low-magnitude fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.seq.3` | `--atlas-color-dataviz-seq-3` | `ae-dataviz-seq-3` | `#69bdbe` | `#005759` | Sequential chart scale step 3 of 7, low to high magnitude (low-magnitude fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.seq.4` | `--atlas-color-dataviz-seq-4` | `ae-dataviz-seq-4` | `#26a7a8` | `#007275` | Sequential chart scale step 4 of 7, low to high magnitude (low-magnitude fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.seq.5` | `--atlas-color-dataviz-seq-5` | `ae-dataviz-seq-5` | `#008e90` | `#008e90` | Sequential chart scale step 5 of 7, low to high magnitude. |
| `color.dataviz.seq.6` | `--atlas-color-dataviz-seq-6` | `ae-dataviz-seq-6` | `#005759` | `#26a7a8` | Sequential chart scale step 6 of 7, low to high magnitude. |
| `color.dataviz.seq.7` | `--atlas-color-dataviz-seq-7` | `ae-dataviz-seq-7` | `#002223` | `#9cd7d7` | Sequential chart scale step 7 of 7, low to high magnitude. |
| `color.dataviz.div.1` | `--atlas-color-dataviz-div-1` | `ae-dataviz-div-1` | `#8a0e11` | `#f8877b` | Diverging chart scale step 1 of 7, strong negative (red). |
| `color.dataviz.div.2` | `--atlas-color-dataviz-div-2` | `ae-dataviz-div-2` | `#d5322f` | `#d5322f` | Diverging chart scale step 2 of 7, negative mid fill (mid fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.div.3` | `--atlas-color-dataviz-div-3` | `ae-dataviz-div-3` | `#feb5ac` | `#5f0c0c` | Diverging chart scale step 3 of 7, negative light fill (mid fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.div.4` | `--atlas-color-dataviz-div-4` | `ae-dataviz-div-4` | `#dbdee1` | `#41464a` | Diverging chart scale step 4 of 7, neutral midpoint. |
| `color.dataviz.div.5` | `--atlas-color-dataviz-div-5` | `ae-dataviz-div-5` | `#9cd7d7` | `#003c3d` | Diverging chart scale step 5 of 7, positive light fill (mid fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.div.6` | `--atlas-color-dataviz-div-6` | `ae-dataviz-div-6` | `#008e90` | `#008e90` | Diverging chart scale step 6 of 7, positive mid fill (mid fills may be under 3:1: outline cells or print the value). |
| `color.dataviz.div.7` | `--atlas-color-dataviz-div-7` | `ae-dataviz-div-7` | `#005759` | `#69bdbe` | Diverging chart scale step 7 of 7, strong positive (blue). |
| `color.dataviz.grid` | `--atlas-color-dataviz-grid` | `ae-dataviz-grid` | `#ebedef` | `#41464a` | Chart gridline colour, decorative only. |
| `color.dataviz.axis` | `--atlas-color-dataviz-axis` | `ae-dataviz-axis` | `#70757b` | `#c1c4c8` | Chart axis lines and ticks, 3:1 on surfaces. |
| `color.dataviz.neutral` | `--atlas-color-dataviz-neutral` | `ae-dataviz-neutral` | `#92979d` | `#92979d` | De-emphasised, no-data or other chart series, 3:1. |
| `color.dataviz.positive` | `--atlas-color-dataviz-positive` | `ae-dataviz-positive` | `#08743a` | `#46a968` | Chart gain colour; always pair with an arrow or sign, never colour alone. |
| `color.dataviz.negative` | `--atlas-color-dataviz-negative` | `ae-dataviz-negative` | `#d5322f` | `#ec5c52` | Chart loss colour; always pair with an arrow or sign, never colour alone. |
| `color.icon.primary` | `--atlas-color-icon-primary` | `ae-icon-primary` | `#1a1d20` | `#ffffff` | Default foreground icon on surfaces; shares the value of text.primary for consistency. |
| `color.icon.secondary` | `--atlas-color-icon-secondary` | `ae-icon-secondary` | `#70757b` | `#c1c4c8` | Supporting or muted icon on surfaces; meets 3:1. |
| `color.code.inline-bg` | `--atlas-color-code-inline-bg` | `ae-code-inline-bg` | `#ebedef` | `#41464a` | Inline code chip background. |
| `color.code.line-highlight` | `--atlas-color-code-line-highlight` | `ae-code-line-highlight` | `#f8e4d0` | `#2d3135` | Highlighted line background inside a code block. |
| `color.code.comment` | `--atlas-color-code-comment` | `ae-code-comment` | `#5a6066` | `#9aa1a8` | Syntax highlighting: comments; meets 4.5:1 on bg.surface-sunken. |
| `color.code.punctuation` | `--atlas-color-code-punctuation` | `ae-code-punctuation` | `#43484e` | `#c3c8cd` | Syntax highlighting: punctuation and operators; meets 4.5:1 on bg.surface-sunken. |
| `color.code.keyword` | `--atlas-color-code-keyword` | `ae-code-keyword` | `#0665a0` | `#58a9e6` | Syntax highlighting: keywords; meets 4.5:1 on bg.surface-sunken. |
| `color.code.string` | `--atlas-color-code-string` | `ae-code-string` | `#51412b` | `#d6bfa0` | Syntax highlighting: strings; meets 4.5:1 on bg.surface-sunken. |
| `color.code.number` | `--atlas-color-code-number` | `ae-code-number` | `#6b3c03` | `#e3a75a` | Syntax highlighting: numbers; meets 4.5:1 on bg.surface-sunken. |
| `color.code.function` | `--atlas-color-code-function` | `ae-code-function` | `#3f68b5` | `#8fb0e8` | Syntax highlighting: functions; meets 4.5:1 on bg.surface-sunken. |
| `color.code.type` | `--atlas-color-code-type` | `ae-code-type` | `#373a3d` | `#b9c0c6` | Syntax highlighting: types; meets 4.5:1 on bg.surface-sunken. |
| `color.code.variable` | `--atlas-color-code-variable` | `ae-code-variable` | `#a92e21` | `#f08d7e` | Syntax highlighting: variables; meets 4.5:1 on bg.surface-sunken. |
| `color.code.constant` | `--atlas-color-code-constant` | `ae-code-constant` | `#625146` | `#b9a89a` | Syntax highlighting: constants; meets 4.5:1 on bg.surface-sunken. |
| `color.graphic.black` | `--atlas-color-graphic-black` | `ae-graphic-black` | `#000000` | `#000000` | Pure black for CSS mask luminance, gradient stops and dark edges over colour. |
| `color.graphic.white` | `--atlas-color-graphic-white` | `ae-graphic-white` | `#ffffff` | `#ffffff` | Pure white for gradients, mask highlights and knob borders over colour. |
| `color.caret` | `--atlas-color-caret` | `ae-caret` | `#1a1d20` | `#ffffff` | Text caret colour in inputs and editable fields; use caret-color: var(--atlas-color-caret). |

## Type and spacing (px)

| Role | Token | Value (px) |
|---|---|---|
| Font size 12 | `font.size.12` | 12 |
| Font size 14 | `font.size.14` | 14 |
| Font size 16 | `font.size.16` | 16 |
| Font size 18 | `font.size.18` | 18 |
| Font size 20 | `font.size.20` | 20 |
| Font size 24 | `font.size.24` | 24 |
| Font size 28 | `font.size.28` | 28 |
| Font size 32 | `font.size.32` | 32 |
| Font size 36 | `font.size.36` | 36 |
| Font size 48 | `font.size.48` | 48 |
| Font size 64 | `font.size.64` | 64 |
| Line height 18 | `leading.18` | 18 |
| Line height 22 | `leading.22` | 22 |
| Line height 24 | `leading.24` | 24 |
| Line height 28 | `leading.28` | 28 |
| Line height 32 | `leading.32` | 32 |
| Line height 36 | `leading.36` | 36 |
| Line height 44 | `leading.44` | 44 |
| Line height 48 | `leading.48` | 48 |
| Line height 56 | `leading.56` | 56 |
| Line height 72 | `leading.72` | 72 |
| Radius none | `radius.none` | 0 |
| Radius 2xs | `radius.2xs` | 2 |
| Radius xs | `radius.xs` | 4 |
| Radius sm | `radius.sm` | 6 |
| Radius md | `radius.md` | 8 |
| Radius lg | `radius.lg` | 12 |
| Radius xl | `radius.xl` | 16 |
| Radius 2xl | `radius.2xl` | 24 |
| Radius full | `radius.full` | 9999 |

Font stack: body and UI is `Inter` first, display and headings are `ABeeZee` first, then `Helvetica Neue, Arial, sans-serif`; mono is `SF Mono, Menlo, Consolas, monospace`. Most email clients load neither web font, so the fallback stack carries the message.
