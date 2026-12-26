# Atlas Design: component review notes (49)

Entry for banner (49 of 116), reviewed 26 Dec 2026 at main `d09f597b` (Atlas 1.87.0) and fixed in the same
pass in Atlas Design 1.88.0. The automation state carries cursor 49; next: bottom-navigation (50 of 116).

## 49. banner (reviewed 26 Dec 2026)

Source read at main `d09f597b`: spec in `_core/atlas.data.js`, contract `_core/contracts/banner.json`, CSS
section 40 in `_core/atlas.css`, JS enhancer `_core/src/*banner*.js` (an `enhancer` that binds the optional
dismiss button through the shared `bindDismiss` helper), `_core/component-tokens.json` (`banner`, 3 tokens),
the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; the root is a labelled `section` and never `role="banner"`; the tone
comes through the disc and text (1.4.1); the dismiss target is 24px and 44px on coarse pointers; the narrow
breakpoint drops the actions under the message in the text column; the three appearances and six tones are
all exercised by the examples.

### F1 (medium, typography): heading-h6 on the banner body and the pull-quote leading in three margins

The root set `heading-h6-size` / `heading-h6-leading` for the banner text, and three margins (icon top,
dismiss block, coarse dismiss block) used `--atlas-typography-quote-leading` (the blockquote role) as the line
height they centred against. Same family as alert F1, alert-dialog F1, text-field F6, textarea F7,
toggle-button and tag-input F4.

Status: fixed in 1.88.0. The root takes `body-base` size and leading, and the three margins read the
body-base leading.

### F2 (medium, component token layer): the tone discs and soft washes bypassed the layer

`_core/component-tokens.json` held only the three root tokens. The six tone disc pairs
(`color.action.primary.bg` / `text` for brand, `color.status.*.solid-bg` / `solid-text` for the four status
tones, `color.text.secondary` / `color.bg.surface` for neutral) and the six soft washes were read straight
from semantic roles, so the component contract exposed none of them. Same class as alert F2, alert-dialog F2,
time-picker F5, textarea F5, text-field F5, tag-input F5, toggle-button F2, accordion F1.

Status: fixed in 1.88.0. Seventeen tokens added under `banner`: `brand-bg`, `brand-on`, `brand-soft-bg`, and
`info`, `success`, `warning`, `danger`, `neutral` each with `bg` and `soft-bg` plus `on` for the four status
tones; the neutral glyph reads the root fill token, since the build keeps one token per value. The CSS reads
them and the spec token list is recomputed from the section.

### F3 (low, docs: states): one raw selector and two styled states missing

`states` printed `[hidden]` and left out the dismiss hover and the focus ring the section paints.

Status: fixed in 1.88.0. Three states in prose: hidden, dismiss hover, focus.

### F4 (low, accessibility metadata): non-text contrast and focus-visible criteria missing

`a11y.wcag` listed 1.4.1, 1.4.3, 2.1.1, 2.4.11 and 2.5.8 and omitted 1.4.11 (the icon disc and edge bar) and
2.4.7 (focus visible). The notes did not say what the dismiss button is or that the icon is hidden from
assistive tech.

Status: fixed in 1.88.0. The list gains 1.4.11 and 2.4.7; the notes cover the dismiss button type and name,
the hidden icon and the icon-plus-text tone.

### F5 (low, keyboard docs): Tab was missing

The keyboard table listed Enter/Space only; the action links and the dismiss button are reached with Tab.

Status: fixed in 1.88.0. The table adds the Tab row.

### F6 (low, docs: guidance): thin Do's, Don'ts and hints

`doDont` was two lines each and the hints did not name the tones, the appearances or the dismiss hook.

Status: fixed in 1.88.0. Do's and Don'ts add the next step, naming the dismiss button, colour-only tone and
sticky banners without scroll padding; the hints name the six tones, the three appearances, the dismiss hook
and the event.

## Systemic notes from this pass

- Typography: banner F1 joins alert F1, alert-dialog F1, text-field F6, textarea F7, toggle-button and
  tag-input F4.
- Component token layer: banner F2 joins the other components whose surfaces and states moved onto component
  tokens. Error-summary and alert share the same `--_tone` variable names, so edits must stay inside the
  banner section slice.
- The dismiss button shares `bindDismiss` with alert and toast.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the banner route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
