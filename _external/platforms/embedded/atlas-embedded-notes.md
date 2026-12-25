# Atlas Design 1.67.11: embedded and automotive notes

Companion to `atlas-embedded-automotive.md` (palette, measured contrast and rules) for teams building embedded and in-vehicle interfaces from the component contracts.

- **Start from the palette.** Read day, night, high day and high night from `_external/platforms/embedded/atlas-embedded-palette.json`; the build measures every contrast pair and fails below target.
- **Contracts on a fixed screen.** Use the 116 contracts in `_external/platforms/swift/contracts/` (or `kotlin` for Android Automotive) for roles, states, slots and keyboard/controller maps. Ignore hover-only states: embedded input is touch, rotary controller, steering-wheel keys or voice, so focus, selected, pressed and disabled are the states that must be visible.
- **Targets and density.** Use the compact density control heights only when they stay at or above 48 dp; otherwise use comfortable heights and the space scale. Keep one primary action per screen.
- **Glanceable status.** Use the status background, border and text tokens for alerts and banners; never carry meaning by colour alone: pair tone with an icon or a short label.
- **Motion and attention.** Use the motion duration tokens and the reduced values when the vehicle is moving; no animated carousels. For streaming or loading states follow `_core/agent-interaction.json`.
- **Feedback cues.** Haptics and audio cues are defined in `_core/feedback.json` (six haptic patterns and four opt-in audio cues); fire them on confirmation, error and warning only, and never auto-play audio.
- **Offline and private.** No network calls, no telemetry, no analytics; persist theme and contrast preference on the device.
- **Verify.** Run contrast checks from the palette file and check every screen in day, night and both high-contrast palettes before release.
