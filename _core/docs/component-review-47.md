# Atlas Design: component review notes (47)

Entry for alert (47 of 116), reviewed 26 Dec 2026 at main `381958aa` (Atlas 1.85.0) and fixed in the same pass
in Atlas Design 1.86.0. The automation state carries cursor 47; next: alert-dialog (48 of 116).

## 47. alert (reviewed 26 Dec 2026)

Source read at main `381958aa`: spec in `_core/atlas.data.js`, contract `_core/contracts/alert.json`, CSS
section 39 in `_core/atlas.css`, JS enhancer `_core/src/*alert*.js` (an `enhancer` that binds the optional
dismiss button through the shared `bindDismiss` helper), `_core/component-tokens.json` (`alert`, 21 tokens),
the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; tone colours come through component tokens; the solid icon disc plus
title text carry the tone (1.4.1); the dismiss target is 24px and 44px on coarse pointers; the dismiss button
is a real button; the four appearances and six tones are all exercised by the examples.

### F1 (medium, typography): heading-h6 on the alert body and the pull-quote leading for the icon centring

The root set `heading-h6-size` / `heading-h6-leading` for the alert text, and the icon's top margin was keyed
to `--atlas-typography-quote-leading` (the blockquote role, 24px) so the disc centred on the first line. A
second `:has(...)` rule repeated that same margin for alerts with a title, so one of the two was dead. Same
family as text-field F6, textarea F7, toggle-button and tag-input F4.

Status: fixed in 1.86.0. The root takes `body-base` size and leading; the icon margin reads the body-base
leading; the duplicated `:has` rule is deleted. The title stays `heading-h5` because it is a real title.

### F2 (medium, component token layer): the outlines and the soft washes bypassed the layer

`_core/component-tokens.json` held the three tone tokens per tone, but the neutral outline
(`color.border.default`), the info outline (`color.status.info.border`) and all six soft-appearance washes
(`color.status.*.bg`, `color.bg.surface-sunken`, `color.bg.brand-subtle`) were drawn straight from semantic
roles, so the component contract exposed none of them. Same class as time-picker F5, textarea F5, text-field
F5, tag-input F5, toggle-button F2, accordion F1.

Status: fixed in 1.86.0. Eight tokens added under `alert`: `root-border`, `info.border` and `info.soft-bg`,
`success.soft-bg`, `warning.soft-bg`, `danger.soft-bg`, `neutral.soft-bg`, `brand-soft-bg` (the brand tone is
stored flat like its siblings); the CSS reads them and the spec token list is recomputed from the section.

### F3 (low, docs: states): one raw selector and two styled states missing

`states` printed `[hidden]` and left out the dismiss hover and the focus ring the section paints.

Status: fixed in 1.86.0. Three states in prose: hidden, dismiss hover, focus.

### F4 (low, accessibility metadata): 2.4.7 missing and the aria list empty

`a11y.wcag` omitted 2.4.7 (focus visible) although the shared focus ring applies to the dismiss button and
the action links, and `a11y.aria` was empty while `role` and `aria-label` are the two the component relies on.
The notes did not say the dismiss button needs a name or that it is a `type="button"`.

Status: fixed in 1.86.0. The list gains 2.4.7; `a11y.aria` names `role` and `aria-label`; a note covers the
dismiss button name and type.

### F5 (low, keyboard docs): Tab was missing

The keyboard table listed Enter/Space only; the action links and the dismiss button are reached with Tab.

Status: fixed in 1.86.0. The table adds the Tab row.

### F6 (low, docs: guidance): thin Do's, Don'ts and hints

`doDont` was two lines each and the usage hints did not name the appearances or the dismiss hook.

Status: fixed in 1.86.0. Do's and Don'ts cover the icon and title, the next step, when to add the live role,
naming the dismiss button, what the component is not for, stacking, colour-only tone and the static
`role=alert`; the hints name the six tones, the four appearances, the dismiss hook and the machine contract.

## Systemic notes from this pass

- Heading roles on body text: alert F1 joins text-field F6, textarea F7, toggle-button and tag-input F4.
- Component token layer: alert F2 joins the other components whose states and surfaces moved onto component
  tokens.
- The dismiss button shares `bindDismiss` with banner and toast; the shared helper is the place to change
  focus movement for all three.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the alert route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
