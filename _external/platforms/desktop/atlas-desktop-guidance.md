# Atlas Design 1.67.10: desktop native guidance

How macOS and Windows desktop apps consume Atlas tokens and the native component contracts.

## What each desktop surface reads

- **macOS (SwiftUI, AppKit)** uses `_external/platforms/swift/AtlasTokens.swift`, the Swift contracts in `_external/platforms/swift/contracts/` and the starter primitives in `_external/platforms/swift/primitives/`.
- **Windows (WinUI, WPF)** reads the resolved tokens in `_external/platforms/atlas-tokens.resolved.json` and the contract schema at `_external/platforms/swift/contracts/schema.json` (the contract shape is platform independent apart from the `platform` field). A dedicated XAML export is an RFC.

## Desktop rules

- **Tokens only.** Colours, spacing, radius, type, density and motion come from the token export or the resolved JSON; no literal values and no second design language.
- **Density.** Map the desktop density setting to the comfortable, compact or spacious token values; keep control heights from the size.control tokens so rows and toolbars align.
- **Focus and keyboard.** Every interactive control shows the focus ring from `colorBorderFocus`. Keep the keyboard map from each contract (`a11y.keyboard`): Enter and Space activate buttons, Escape closes dialogs and menus, Tab and Shift+Tab move through the trap in dialogs, arrow keys move inside menus, tabs and grids.
- **Pointer targets.** Keep the 24 px floor and prefer the 32 to 44 px control heights from the density tokens; menus and toolbars stay usable at compact density.
- **Theme and contrast.** Ship light and dark from the token values; when the OS asks for high contrast, use the high-contrast values in `atlas-tokens.resolved.json` and keep focus and borders visible.
- **Motion.** Use the motion duration and easing tokens; when the OS asks for reduced motion, use the reduced duration values.
- **Menus, dialogs and sheets.** Follow the menu, dialog, drawer and popover contracts for roles, focus return and dismissal; do not invent new behaviours.
- **Telemetry.** None. Desktop exports send nothing.

## Regenerate and verify

```sh
node _core/build.mjs           # regenerates desktop inputs and checks every reference
node _core/build.mjs --check   # fails if anything is stale or drifted
```
