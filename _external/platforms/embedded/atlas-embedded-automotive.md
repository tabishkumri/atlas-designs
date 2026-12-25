# Embedded and automotive: Atlas Design 1.67.11 palette and guidance

The machine-readable palette is `_external/platforms/embedded/atlas-embedded-palette.json` (`atlas.embedded/1`). It is generated from the same semantic tokens as every other export, plus the high-contrast overrides, so a vehicle or embedded screen shows the same meaning as the web, email and voice surfaces. This page says how to use it.

## Palette

| Role | Token | Day | Night | High day | High night |
|---|---|---|---|---|---|
| Background behind every screen | `color.bg.canvas` | `#f6f7f8` | `#0a0b0c` | `#ffffff` | `#000000` |
| Cards, panels and sheets | `color.bg.surface` | `#ffffff` | `#1a1d20` | `#ffffff` | `#000000` |
| Raised panels and dialogs | `color.bg.surface-raised` | `#ffffff` | `#2d3135` | `#ffffff` | `#000000` |
| Inverse bands and tooltips | `color.bg.inverse` | `#1a1d20` | `#ebedef` | `#000000` | `#ffffff` |
| Selected row and option | `color.bg.selected` | `#dff0ff` | `#013151` | `#dff0ff` | `#013151` |
| Disabled fields and controls | `color.bg.disabled` | `#ebedef` | `#41464a` | `#ebedef` | `#2d3135` |
| Scrim over content behind a dialog | `color.bg.scrim` | `#1b1e228c` | `#000000b3` | `#1b1e228c` | `#000000b3` |
| Primary readouts and body text | `color.text.primary` | `#1a1d20` | `#ffffff` | `#0a0b0c` | `#ffffff` |
| Secondary labels and units | `color.text.secondary` | `#2d3135` | `#ebedef` | `#0a0b0c` | `#ffffff` |
| Text on inverse and solid fills | `color.text.inverse` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#000000` |
| Links and inline actions | `color.text.link` | `#00446e` | `#84c7ff` | `#013151` | `#bee0fe` |
| Disabled text | `color.text.disabled` | `#41464a` | `#92979d` | `#41464a` | `#dbdee1` |
| Hairline dividers | `color.border.subtle` | `#ebedef` | `#41464a` | `#565b61` | `#70757b` |
| Field and card borders | `color.border.default` | `#dbdee1` | `#565b61` | `#41464a` | `#92979d` |
| Emphasised borders | `color.border.strong` | `#70757b` | `#c1c4c8` | `#1a1d20` | `#ffffff` |
| Focus ring and keyboard focus | `color.border.focus` | `#05588c` | `#84c7ff` | `#0a0b0c` | `#ffffff` |
| Primary action fill | `color.action.primary.bg` | `#05588c` | `#84c7ff` | `#013151` | `#84c7ff` |
| Text on the primary action | `color.action.primary.text` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#0a0b0c` |
| Secondary action fill | `color.action.secondary.bg` | `#dff0ff` | `#013151` | `#ffffff` | `#2d3135` |
| Text on the secondary action | `color.action.secondary.text` | `#00446e` | `#f0f8ff` | `#0a0b0c` | `#ffffff` |
| Border of the secondary action | `color.action.secondary.border` | `#066fb0` | `#4da7ee` | `#0a0b0c` | `#ffffff` |
| Destructive action fill | `color.action.danger.bg` | `#d5322f` | `#f8877b` | `#5f0c0c` | `#feb5ac` |
| Text on the destructive action | `color.action.danger.text` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#0a0b0c` |
| Success solid fill | `color.status.success.solid-bg` | `#08743a` | `#46a968` | `#01230e` | `#aad8b5` |
| Text on success solid fill | `color.status.success.solid-text` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#0a0b0c` |
| Warning solid fill | `color.status.warning.solid-bg` | `#934c00` | `#cb7e04` | `#2f1600` | `#ecc49a` |
| Text on warning solid fill | `color.status.warning.solid-text` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#0a0b0c` |
| Danger solid fill | `color.status.danger.solid-bg` | `#d5322f` | `#ec5c52` | `#380706` | `#feb5ac` |
| Text on danger solid fill | `color.status.danger.solid-text` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#0a0b0c` |
| Info solid fill | `color.status.info.solid-bg` | `#005759` | `#26a7a8` | `#002223` | `#9cd7d7` |
| Text on info solid fill | `color.status.info.solid-text` | `#ffffff` | `#0a0b0c` | `#ffffff` | `#0a0b0c` |

## Measured contrast

The build measures every pair below in all four palettes and fails if one misses its target (text 4.5:1, UI 3:1).

| Pair | Target | Day | Night | High day | High night |
|---|---|---|---|---|---|
| primary text on canvas | 4.5:1 | 15.78:1 | 19.7:1 | 19.7:1 | 21:1 |
| primary text on surface | 4.5:1 | 16.93:1 | 16.93:1 | 19.7:1 | 21:1 |
| secondary text on surface | 4.5:1 | 13.11:1 | 14.42:1 | 19.7:1 | 21:1 |
| inverse text on inverse | 4.5:1 | 16.93:1 | 16.78:1 | 21:1 | 21:1 |
| primary action text on its fill | 4.5:1 | 7.55:1 | 10.88:1 | 13.47:1 | 10.88:1 |
| destructive action text on its fill | 4.5:1 | 4.85:1 | 8.2:1 | 13.6:1 | 11.65:1 |
| success solid text on its fill | 4.5:1 | 5.88:1 | 6.69:1 | 16.83:1 | 12.38:1 |
| warning solid text on its fill | 4.5:1 | 6.41:1 | 6.12:1 | 17:1 | 12.13:1 |
| danger solid text on its fill | 4.5:1 | 4.85:1 | 5.83:1 | 17.48:1 | 11.65:1 |
| info solid text on its fill | 4.5:1 | 8.37:1 | 6.73:1 | 16.76:1 | 12.3:1 |
| focus ring on canvas | 3:1 | 7.04:1 | 10.88:1 | 19.7:1 | 21:1 |

## Guidance

- **Four palettes, one meaning.** Day for ambient light, night for low light (always available, never an afterthought), and the two high-contrast palettes for glare, sunlight and low-vision use. Meaning never changes between them: primary action is always `colorActionPrimaryBg`.
- **Glanceability.** One primary action per screen. A driver reads for under two seconds, so the primary readout uses `colorTextPrimary` on `colorBgCanvas`, secondary labels use `colorTextSecondary`, and nothing relies on colour alone: status is always icon or text plus colour, from the status tokens.
- **Targets and spacing.** Controls are at least 48 dp (target in the palette file), and spacing comes from the space and density scales: comfortable for touch, compact only where the screen is fixed and targets stay 48 dp.
- **Type.** System sans first; ABeeZee is optional if it can be embedded. Minimum drawn size is the 14 px step for secondary labels and the 16 px step for anything a driver must read while moving. Line height and size both come from the scales.
- **Motion.** Use the motion duration tokens. When the platform reports reduced motion, or the vehicle is moving, switch to each duration's reduced value (0.01 ms): no animated transitions, no sliding carousels.
- **Contrast.** Text 4.5:1, large text and UI 3:1, and the high-contrast palettes are built for 7:1 on primary text. The table above is the measured proof; the build re-checks it on every run.
- **Security and privacy.** No telemetry, no network calls, no analytics. Persist day, night and contrast preference with the platform's own storage; never depend on a browser.
- **What is not here.** Shadows are thin by design in a vehicle: use elevation only for floating dialogs and sheets. Component behaviour comes from the contracts in `_core/contracts/`: each contract names states, accessibility roles and keyboard behaviour that map to native controls.
