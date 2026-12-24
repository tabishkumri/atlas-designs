# Atlas Design: component review notes (18)

Entry for error-summary (18 of 116), reviewed 24 Dec 2026 at Atlas 1.67.0, main `e3fe3c3`. Its fixes shipped in Atlas Design 1.67.1 (commit `5dc1b93`, tag v1.67.1, release 496109644). Append it to `_core/docs/component-review.md` after the entries in `_core/docs/component-review-09-10.md` through `_core/docs/component-review-17.md`, before its `## Reviewed` list, and set the cursor to 18 of 116, next: fab (19 of 116).

## 18. error-summary (reviewed 24 Dec 2026)

Source read at main `e3fe3c3` (Atlas 1.67.0): contract `_core/contracts/error-summary.json`, CSS section 30 in `_core/atlas.css`, spec in `_core/atlas.data.js`, enhancer `_core/src/019-error-summary.js` (compiled into `_core/atlas.js`), helpers in `_core/src/002-helper-events.js`, `_core/src/004-helper-live-region.js` and `_core/src/007-shared-helpers-for-forms.js`, `_core/src/009-field.js` (aria-describedby / aria-invalid wiring), generated `_core/docs/components.md` and `_core/docs/accessibility.md`, `_core/component-tokens.json`, and the four native contracts (`_external/platforms/{flutter,kotlin,react-native,swift}/contracts/error-summary.json`).

Present and correct: five HTML examples (canonical empty shell for the enhancer, server-rendered summary, validated on submit with data-atlas-form, one error, hover and focus), CSS section 30, enhancer 019 (progressive: the server-rendered example works with no JS), contract, docs, class registry, and the spec's 27 tokens match section 30 exactly before the F2 swap. The three component tokens (root.bg, root.text, root.border) map to real semantic roles (bg.surface, text.primary, action.danger.bg) and the accent bar is the only danger fill on the panel; the title, the disc and the links carry the danger colour, so the state is never colour alone (icon "!" plus words). Contrast passes in both themes: title `status.danger.text` on the surface 9.76:1 light / 10.01:1 dark; link `text.link` 10.23:1 / 9.35:1; the "!" disc `status.danger.solid.text` on `status.danger.solid.bg` 4.85:1 / 5.83:1; focus ring `border.focus` on the surface 7.55:1 / 9.35:1; accent bar 4.85:1 / 7.05:1. Native keyboard works: Tab moves link to link and Enter follows to the field (`focusTarget` focuses the control or the first control inside a wrapper and centres it), the heading takes focus when the summary appears with `tabindex=-1` and `scroll-margin-block-start` keeps it clear of sticky headers (2.4.11), each link focuses its field, and the `::before` disc uses `content: "!" / ""` so assistive technology does not read the mark. The enhancer writes only textContent, uses Intl.PluralRules for the one/other heading, generates ids when a control has none, and emits `atlas:invalid` with `{count, items}`. Target size is implemented: links have a 24px minimum and a 44px `@media (pointer: coarse)` rule. Logical properties throughout (`border-inline-start`, `padding-inline-start`), so the accent bar and the list indent mirror in RTL. Do's and Don'ts accurate and lean, nothing to remove beyond F7. Section 30's only raw value is the systemic `text-underline-offset: 0.2em` recorded under show-more; the disc's `line-height: display-large-leading` is the same 16px-disc centring pattern used by `.atlas-field__error::before` and `.atlas-file-upload__error::before`, and because the disc box is fixed at 16px it changes no layout, so it is left as is and noted for a future shared pass.

### F1 (medium, contract and docs consistency): the link slot is required in the spec but optional in the contract

Status: fixed in 1.67.1 (commit 5dc1b93, release 496109644). Spec anatomy marked `link` (`required: true`), but the canonical example is the empty shell the enhancer or the server fills, so no example carries a link; the build's relaxation loop set `link.required` false in the core contract and the four native contracts while the docs printed `.atlas-error-summary__link` without "(optional)", contradicting the contract and the canonical markup. Fix: mark the spec anatomy `link` as `required: false`; title and list stay required. After the rebuild the docs print the link optional and the core and native contracts agree.

### F2 (low, semantic tokens): the 24px minimum target uses the icon size role

Status: fixed in 1.67.1 (commit 5dc1b93, release 496109644). `.atlas-error-summary__link { min-block-size: var(--atlas-size-icon-lg); }` held the 24px minimum with the icon size token. The pointer-target role exists at the same value: `--atlas-size-target-min` (1.5rem, no visual change). Fix: use `var(--atlas-size-target-min)` in the base rule and replace `--atlas-size-icon-lg` with `--atlas-size-target-min` in the spec's `tokens` list (the list stays alphabetical: icon-sm, tap-target, target-min). The 44px coarse-pointer rule is unchanged.

### F3 (low, docs and API accuracy): aria-labelledby missing from the documented API

The root is a `<section>` whose accessible name comes from its heading through `aria-labelledby`; every example sets it and `a11y.aria` lists it, but the printed API list carried only the data attributes (the prop reached the contract from the examples only). Fix: add `aria-labelledby` to `api.attributes`. Status: fixed in 1.67.1 (commit 5dc1b93).

### F4 (low, docs and events): the event detail omits the item shape

`events[0].detail` read `{count, items}` while the enhancer emits items of `{id, label, message}` (the control's id after generating one, the field label with "(required)" stripped, and the error message text). Fix: `{count, items: [{id, label, message}]}`. Status: fixed in 1.67.1 (commit 5dc1b93).

### F5 (low, accessibility docs): the keyboard table lists Enter only

The links are separate Tab stops in DOM order before Enter follows them, and the accessibility.md row showed only "Enter: Follow link, focus the field". Fix: add a Tab row, "Move between the error links". Status: fixed in 1.67.1 (commit 5dc1b93).

### F6 (low, docs and usage accuracy): the field dependency and the label hooks are undocumented

The enhancer fills each error from `.atlas-field__error` inside a `.atlas-field` wrapper (the field enhancer wires `aria-describedby` and syncs `aria-invalid`), and `data-atlas-label-title-one` / `data-atlas-label-title-other` replace the generated heading with `{n}` for the count; both hooks were listed in the API with no sentence saying what they do. Fix: two usage hints — one naming the `.atlas-field` / `.atlas-field__error` dependency and the aria wiring, one naming the label hooks and the `{n}` placeholder. Status: fixed in 1.67.1 (commit 5dc1b93).

### F7 (low, component token docs): icon-ink boilerplate and the wrong word for the border

`_core/component-tokens.json`: `error-summary.root.text.$description` read "Error summary text and icon ink." though the component has no icons; `error-summary.root.border.$description` read "Error summary outline colour." though the token draws the 4px inline-start accent bar, not a focus outline. Fix: "Error summary text." and "Error summary start accent bar colour.". Status: fixed in 1.67.1 (commit 5dc1b93).
