# Atlas Design 1.67.11, tokens for Figma

Import these in Figma Design, in the Variables view. Each file becomes one mode, so drag a collection's files in together.

| Collection | Files | Modes |
|---|---|---|
| Atlas theme | `atlas-theme-light.json`, `atlas-theme-dark.json` | Light, Dark |
| Atlas density | `atlas-density-comfortable.json`, `atlas-density-compact.json`, `atlas-density-spacious.json` | Comfortable, Compact, Spacious |
| Atlas motion | `atlas-motion-full.json`, `atlas-motion-reduced.json` | Full, Reduced |

Steps: open Variables, create a new collection, then drag that collection's files into the Variables view. Figma only creates a variable for a token that appears in every file with the same type, which is how these are built.

The theme collection carries every token at the default density and with full motion. Density and motion sit in their own collections, since Figma picks one mode per collection and cannot combine two.

Names use `/` for groups: `color/bg/canvas` is the variable canvas, in group bg, in group color. Values are in the Design Tokens Community Group format Figma imports: colours as sRGB, dimensions in px, durations in seconds, font families as a single name. An alias is kept where a token points at another token in the same file, so editing a primitive updates the roles that use it.

Not importable, and left out (77 tokens): cubicBezier 6, dimension 30, fontWeight 25, shadow 6, duration 10. Figma has no variable type for those. They stay in `_core/primitives.json` and `_core/semantics.json`, and the CSS carries them.

These files are generated: rebuild them with `node _core/build.mjs`, never by hand.