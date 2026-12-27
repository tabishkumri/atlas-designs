# Atlas Design: component review notes (116)

Entry for hero (116 of 116, index 112 in the contract order), reviewed 27 Dec 2026 at main `1a8d44a9a`
(Atlas 2.54) and fixed in the same pass in Atlas Design 2.55. The automation state carries cursor 116; the
component review is complete (116 of 116). Next per the owner sequence of 27 Dec 2026: the website redesign with
the fresh 2027 aesthetic, then the folder audit, then the Atlas MCP server.

## 116. hero (reviewed 27 Dec 2026)

Source read at main `1a8d44a9a`: spec in `_core/atlas.data.js`, contract `_core/contracts/hero.json`, CSS
section 119 in `_core/atlas.css` (4,011 characters), no JS enhancer, `_core/component-tokens.json` (`hero`: root
bg, root text, overline text), the class registry, the four native contracts and the generated docs entry.

Present and correct: a page hero with an optional overline, one h1, a lead paragraph, two actions and an
optional metrics slot; the inner grid stacks on small screens and splits into content and metrics columns from
the lg breakpoint, widening from the xl to the 2xl container at 96rem; logical properties throughout; the
overline uses the overline role, the title the display-large role with balanced wrapping and a long-word
break, the metric values the heading-h2 role and the labels body-small with leading; the metrics use an auto-fit
grid capped by the sm container half; the actions wrap at the control gap; the inverse surface is a documented
variant; WCAG covered 1.3.1, 1.4.3, 1.4.10, 1.4.11, 2.4.6 and 2.5.8.

### F1 (medium, component token layer): ten role reads across the default and inverse surfaces

Thirteen `--atlas-color-*` role reads across ten roles: `color.bg.inverse` for the inverse fill,
`color.text.inverse` for the inverse root, title and metric value, `color.border.focus` and
`color.border.focus-on-inverse` for the focus rings, `color.text.primary` for the title and metric value,
`color.text.secondary` for the lead and metric label, `color.border.subtle` for the metrics rule, and on the
inverse surface `color.text.link-inverse` for the overline, `color.text.inverse-secondary` for the lead and
metric label and `color.border.inverse-muted` for the metrics rule.

Status: fixed in 2.55. Nine tokens added under `hero`: `inverse.bg`, `inverse.text`, `inverse.overline-text`,
`inverse.lead-text`, `inverse.rule`, `lead-text`, `rule`, `focus-ring` and `focus-ring-inverse`; the title and
metric values read the existing `root-text` token and the lead and metric label share `lead-text` (one token
per value); no `--atlas-color-*` role is left in the section and the spec token list is recomputed from the
section (38).

### F2 (medium, typography): the lead paragraph set the heading-h5 size and leading

`.atlas-hero__lead` set the heading-h5 size and leading (20/28) for body copy.

Status: fixed in 2.55. The lead takes the body-large size and leading.

### F3 (medium, docs: variant with no example): `data-surface="inverse"` was never shown

`variants` documented `data-surface: inverse`, and the notes and usage hints tell the reader to use the inverse
button variants on that surface, but neither example used it: both examples were the default surface with the
same content, so the variant and its paired button looks had no live proof.

Status: fixed in 2.55. A third example, Inverse surface, puts the hero on `data-surface="inverse"` with
inverse and ghost-inverse actions and its own labelled h1 id; the Do list and usage hints now say to match the
action variants to the surface.

### F4 (low, docs: states, criteria and name): one static state, one criterion missing, name from text

`states` was the single static line with no mention of the focus ring on either surface. `a11y.wcag` omitted
2.4.7 even though the hero draws the focus ring on both surfaces. `a11y.name.from` was `["text"]` for a region
landmark, which takes its name from the author, and the spec listed only `aria-labelledby` so the contract did
not carry `aria-label` or `aria-labelledby` as props.

Status: fixed in 2.55. The static prose state names the surface focus ring; 2.4.7 added; `nameFrom` is
`["aria-label", "aria-labelledby"]` with both in `a11y.aria` and seeded through `api.attributes`, so the core
and native contracts carry both props; a note says the section is named with aria-labelledby pointing at the
hero title.

## Systemic notes from this pass

- The builder adds `aria-labelledby` to props when `nameFrom` includes it (line 1207) but not `aria-label`; the
  spec seeds both through `api.attributes`, the same workaround as list (review-100 F5).
- The component review is complete: 116 of 116 reviewed.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the hero route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
