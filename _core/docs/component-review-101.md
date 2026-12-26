# Atlas Design: component review notes (101)

Entry for media (101 of 116, index 97 in the contract order), reviewed 27 Dec 2026 at main `771edb14`
(Atlas 2.39) and fixed in the same pass in Atlas Design 2.40. The automation state carries cursor 101; next:
page-header (102 of 116).

## 101. media (reviewed 27 Dec 2026)

Source read at main `771edb14`: spec in `_core/atlas.data.js`, contract `_core/contracts/media.json`, CSS section
75 in `_core/atlas.css`, no JS enhancer, `_core/component-tokens.json` (`media`: frame bg, caption text,
transcript text), the class registry, the four native contracts and the generated docs entry.

Present and correct: native video and audio with source and track, and embedded content in one frame; native
controls stay; the frame fixes a ratio with named options; audio takes full width without a frame; transcript is
a native details element capped at the prose measure; captions use the label-medium role; WCAG list already
covers 1.2.1, 1.2.2, 1.2.3, 1.2.5, 1.4.2, 2.1.1, 2.2.2 and 4.1.2.

### F1 (medium, component token layer): two role reads on the frame outline and the fallback and transcript ink

`color.border.default` was read straight for the frame outline and `color.text.secondary` for the fallback and
transcript body ink.

Status: fixed in 2.40. One token added under `media`: `frame-border`; the fallback and transcript body read the
existing `caption-text` token (one token per value); no `--atlas-color-*` role is left in the section and the spec
token list is recomputed from the section.

### F2 (low, typography and docs: states and criteria): summary leading, single static state, one criterion missing

The transcript summary set `body-small` size with no leading, and `states` was the single entry none. `a11y.wcag`
omitted 1.4.3 (text contrast).

Status: fixed in 2.40. The summary takes `body-small-leading`; four prose states: none, ratio, audio, transcript;
1.4.3 added.

## Systemic notes from this pass

- media and figure both carry a caption at the label-medium role; media keeps the frame, figure keeps the fit and
  cover controls, and the two sections stay separate by design.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the media route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
