# Atlas Design: component review notes (48)

Entry for alert-dialog (48 of 116), reviewed 26 Dec 2026 at main `0d415d05` (Atlas 1.86.0) and fixed in the
same pass in Atlas Design 1.87.0. The automation state carries cursor 48; next: banner (49 of 116).

## 48. alert-dialog (reviewed 26 Dec 2026)

Source read at main `0d415d05`: spec in `_core/atlas.data.js`, contract `_core/contracts/alert-dialog.json`, CSS
section 32 in `_core/atlas.css`, JS enhancer `_core/src/*alert-dialog*.js` (an `enhancer` that sets
`role="alertdialog"`, wires `aria-describedby` from the description and opens the dialog through the shared
`setupDialog` with `alert: true` and least-destructive initial focus), `_core/component-tokens.json`
(`alert-dialog`, 3 tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and two examples exist; role, labelledby and describedby are present in both examples; focus
starts on the least destructive action; Escape can be blocked; the dialog never light-dismisses; the page
scroll lock is in place; buttons are full width in a column below the small breakpoint; the reduced-motion
block replaces the transition cleanly.

### F1 (medium, typography): heading-h6 on the dialog body and the pull-quote role on the title

The root set `heading-h6` size and leading for the whole dialog, and the title used the `quote` role (18/24,
weight 400) although it is an `h2`. A modal title on the body-quote role, at regular weight, reads as body copy
rather than a heading. Same family as alert F1, text-field F6, textarea F7, toggle-button and tag-input F4.

Status: fixed in 1.87.0. The root takes `body-base`; the title takes `heading-h5` (size, leading, tracking and
weight). The 18px title stays visually close while getting the heading weight an `h2` should have.

### F2 (medium, component token layer): the tone discs, scrim, elevation and description ink bypassed the layer

`_core/component-tokens.json` held only the three root tokens. The four tone disc pairs
(`color.status.*.solid-bg` / `solid-text`), the scrim (`color.bg.scrim`), the elevation
(`elevation.5`) and the description ink (`color.text.secondary`) were read straight from semantic roles, so
the component contract exposed none of them. Same class as alert F2, time-picker F5, textarea F5, text-field
F5, tag-input F5, toggle-button F2, accordion F1.

Status: fixed in 1.87.0. Eleven tokens added under `alert-dialog`: `root.backdrop`, `root.shadow`,
`description-text`, and `info`, `success`, `warning`, `danger` each with `bg` and `on`; the CSS reads them and
the spec token list is recomputed from the section.

### F3 (low, docs: states): one raw selector and three styled states missing

`states` printed `[open]` and left out the closed state, the scrim and the focus ring.

Status: fixed in 1.87.0. Four states in prose: closed, open (the two column grid), backdrop, focus.

### F4 (low, accessibility metadata): contrast and focus-visible criteria missing

`a11y.wcag` listed 2.1.1, 2.1.2, 2.4.3, 2.5.8, 3.3.4 and 4.1.2 and omitted 1.4.3 (text contrast), 1.4.11
(non-text contrast of the icon disc and outline) and 2.4.7 (focus visible), all of which the component paints.
The notes did not say what the title id is wired to or that the dialog scrolls inside its max height.

Status: fixed in 1.87.0. The list gains 1.4.3, 1.4.11 and 2.4.7; the notes cover `aria-labelledby`, the scroll
lock and the dialog's own scroll.

### F5 (low, keyboard docs): Enter / Space was missing

The keyboard table listed Tab and Escape only; the footer buttons are native buttons activated with Enter or
Space.

Status: fixed in 1.87.0. The table adds the Enter / Space row.

### F6 (low, docs: guidance and examples): thin Do's, Don'ts and hints; no focused-safe-action example

`doDont` was two lines each; the hints did not name the tones or the `command`/`commandfor` opener; neither
example showed the safe action focused first or a tone other than danger.

Status: fixed in 1.87.0. Do's and Don'ts add the safe-first focus, the description, why the component is not
for forms, generic labels and blocking Escape on reversible actions; the hints name the tones and the opener;
a new example shows the warning tone with `data-atlas-initial-focus` on "Keep writing".

## Systemic notes from this pass

- Typography: alert-dialog F1 joins alert F1, text-field F6, textarea F7, toggle-button and tag-input F4.
- Component token layer: alert-dialog F2 joins the other components whose surfaces and states moved onto
  component tokens; the shadow and backdrop tokens show the layer takes non-colour values too.
- The dialog mechanics (focus trap, Escape, scroll lock) are shared with dialog through `setupDialog`; changes
  there affect both.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the alert-dialog route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
