# Atlas Design: component review notes (110)

Entry for timeline (110 of 116, index 106 in the contract order), reviewed 27 Dec 2026 at main `d466a7737`
(Atlas 2.48) and fixed in the same pass in Atlas Design 2.49. The automation state carries cursor 110; next:
notification-row (111 of 116).

## 110. timeline (reviewed 27 Dec 2026)

Source read at main `d466a7737`: spec in `_core/atlas.data.js`, contract `_core/contracts/timeline.json`, CSS
section 69 in `_core/atlas.css` (3,496 characters), no JS enhancer, `_core/component-tokens.json` (`timeline`:
marker bg, time text, title text), the class registry, the four native contracts and the generated docs entry.

Present and correct: an ordered list in chronological order with decorative markers (aria-hidden); the
connector runs between markers and stops at the last item, never painting over a filled marker; dates and times
are bidi-isolated and tabular; the current item outlines its marker with an offset ring so it does not rely on
colour; four tone fills; body copy takes the body-small role with its leading; time and title already read
component tokens.

### F1 (medium, component token layer): six role reads on the line, the markers and the body copy

`color.border.strong` was read for the connector line, the marker edge and the current outline;
`color.action.primary.bg` for the brand marker; `color.status.success.solid-bg`, `.warning.solid-bg` and
`.danger.solid-bg` for the other three tones; `color.text.secondary` for the body copy.

Status: fixed in 2.49. Five tokens added under `timeline`: `line`, `brand-marker`, `success-marker`,
`warning-marker`, `danger-marker`; the body copy reads `time-text` (one token per value); no `--atlas-color-*`
role is left in the section and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): one state, tone missing, two criteria missing

`states` held only current and left out the tone attribute. `a11y.wcag` covered 1.3.1 and 1.4.1 but omitted
1.4.3 (text contrast) and 1.4.11 (non-text contrast of the markers and the current ring).

Status: fixed in 2.49. Two prose states: current, tone; 1.4.3 and 1.4.11 added.

## Systemic notes from this pass

- Timeline reuses the status solid fills as the same four tones badge and tag run; the token names are local to
  the component, as the token layer requires.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the timeline route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
