# Atlas Design: component review notes (80)

Entry for toast (80 of 116, index 76 in the contract order), reviewed 26 Dec 2026 at main `1c21b170`
(Atlas 1.118.0) and fixed in the same pass in Atlas Design 1.119.0. The automation state carries cursor 80; next:
toc (81 of 116).

## 80. toast (reviewed 26 Dec 2026)

Source read at main `1c21b170`: spec in `_core/atlas.data.js`, contract `_core/contracts/toast.json`, CSS
section 38 in `_core/atlas.css`, the `Atlas.toast()` enhancer (region as a manual popover, 6s floor, pause on
hover and focus, tone and appearance options), `_core/component-tokens.json` (`toast`: root bg, root text, root
text-primary, brand bg, on and text, neutral bg, on and soft bg), the class registry, the four native contracts
and the generated docs entry.

Present and correct: the region is a manual popover in the top layer so no z-index is needed; scroll padding is
reserved on `<html>` so a focused element is never hidden (2.4.11); a toast never dismisses in under 6 seconds
and pauses on hover or focus (2.2.1); tones show in the edge bar, icon disc and title text, not colour alone; the
closing state slides and fades only when motion is allowed; action and dismiss grow to 44px on coarse pointers;
solid appearance switches the hover fill to a colour-mix of the ink.

### F1 (medium, typography): the toast text sat on the heading-h6 role

The root set `heading-h6` size and leading (the same 14/22 as body-base). The title keeps the heading-h5 role,
which is right for a title.

Status: fixed in 1.119.0. The root takes `body-base` size and leading. The icon and dismiss alignment math still
reads the title line-height on purpose (it centres on the 24px title line).

### F2 (medium, component token layer): twenty role reads across tones, outline, lift and hover

`_core/component-tokens.json` held nine toast tokens. Read straight from roles: the lift
(`elevation.4`), the outline (`color.border.default`), the info tone bar, icon ink and soft wash
(`color.status.info.solid-bg`, `.solid-text`, `color.status.info.bg`), the same three for success, warning and
danger plus each tone's title ink (`color.status.X.text`), the brand soft wash (`color.bg.brand-subtle`), the
action link ink (`color.text.link`) and the hover fill (`color.bg.hover`).

Status: fixed in 1.119.0. Twenty tokens added under `toast`: `shadow` (type shadow, `{elevation.4}`), `border`,
`info-bg`, `info-on`, `info-soft-bg`, `success-bg`, `success-on`, `success-text`, `success-soft-bg`,
`warning-bg`, `warning-on`, `warning-text`, `warning-soft-bg`, `danger-bg`, `danger-on`, `danger-text`,
`danger-soft-bg`, `brand-soft-bg`, `link`, `hover-bg`; no `--atlas-color-*` or elevation token is left in the
section and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): selector-only state, two criteria missing

`states` was the single entry `closing` with a selector; tones, appearance, pause, action and dismiss and the
popover routing were not written down. `a11y.wcag` omitted 1.4.3 and 1.4.11.

Status: fixed in 1.119.0. Five prose states: tone and appearance, closing, pause, action and dismiss, focus and
routing; the list gains 1.4.3 and 1.4.11.

## Systemic notes from this pass

- toast is the largest token pass of the series so far (twenty new tokens, 56 in the component); it carries four
tones times three roles, brand, neutral and info, so the count is expected.
- alert and banner use the same tone pattern; if they grow the same soft and solid appearances, their tone token
names should match toast's.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the toast route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
