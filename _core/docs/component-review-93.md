# Atlas Design: component review notes (93)

Entry for code-block (93 of 116, index 89 in the contract order), reviewed 27 Dec 2026 at main `10d59e64`
(Atlas 2.31) and fixed in the same pass in Atlas Design 2.32. The automation state carries cursor 93; next:
data-grid (94 of 116).

## 93. code-block (reviewed 27 Dec 2026)

Source read at main `10d59e64`: spec in `_core/atlas.data.js`, contract `_core/contracts/code-block.json`, CSS
section 70 in `_core/atlas.css`, the enhancer (wires the copy button, writes Copied / Copy failed into the live
status slot and clears it), `_core/component-tokens.json` (`code-block`: root bg, text, border), the class
registry, the four native contracts and the generated docs entry.

Present and correct: a figure with a header (language label and copy button) and a focusable, scrollable pre with
dir ltr so code reads correctly in any page direction; the pre drops the base pre frame so the figure's border
is not doubled; the status slot is hidden when empty and clears after 2 s; 44px copy button on coarse pointers;
data-wrap switches to wrapping; the code role sets family, size, leading and tracking; the syntax example covers
the syntax roles and a highlighted line.

### F1 (medium, component token layer): seven role reads on the header and the copy button

Read straight from roles: `color.border.subtle` (header divider), `color.text.secondary` (header and status ink),
`color.action.secondary.border`, `.bg`, `.text`, `.bg-hover` and `.bg-active` (copy button states).

Status: fixed in 2.32. Seven tokens added under `code-block`: `border-subtle`, `text-secondary`, `button-border`,
`button-bg`, `button-text`, `button-bg-hover`, `button-bg-active`; no `--atlas-color-*` role is left in the
section and the spec token list is recomputed from the section.

### F2 (low, docs: states): selector-only ready state

`states` used `[data-atlas-ready]` for ready and left out wrap.

Status: fixed in 2.32. Five prose states: ready, copied, copy failed, focus, wrap.

### F3 (low, docs: criteria): two criteria missing

`a11y.wcag` omitted 1.4.3 (text contrast) and 2.4.7 (focus visible).

Status: fixed in 2.32. Both added.

## Systemic notes from this pass

- code-block copied the secondary action pair onto its copy button the same way carousel did; both now sit on
  their own component tokens.
- A second automation instance shipped 2.31 (chart-frame) while this run was preparing the same component; main
  HEAD is checked before each release so a release is never written twice.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the code-block route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
