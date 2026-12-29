// Builds the portable components kit: one zip a developer or an AI tool can open and work from
// with no site, no network and no dependency on anyone. Run after the build.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const core = path.join(root, '_core');
const js = fs.readFileSync(path.join(core, 'atlas.js'), 'utf8');
const version = (js.match(/const version = '([^']+)'/) || [])[1] || '0.0.0';

const dataSrc = fs.readFileSync(path.join(core, 'atlas.data.js'), 'utf8');
const data = (() => {
  const sandbox = { window: {} };
  new Function('window', dataSrc)(sandbox.window);
  return sandbox.window.ATLAS_DATA;
})();

const parts = data.specs.filter((s) => s.type === 'component' && s.examples && s.examples.length);
const groups = [...new Set(parts.map((p) => p.group))].filter(Boolean);
let serial = 0;
const byGroup = groups.map((g) => ({ group: g, items: parts.filter((p) => p.group === g).map((p) => ({ n: ++serial, p })) }));
const flat = byGroup.flatMap((g) => g.items);

// Demo headings are demoted so the kit page keeps one h1 and no skipped levels; data-ds-h restores the
// original type size from the token scale. The example source in atlas.data.js is unchanged.
function demoteHeadings(html) {
  const opens = [...html.matchAll(/<h([1-6])([\s][^>]*)?>/gi)];
  if (!opens.length) return html;
  const min = Math.min(...opens.map((m) => +m[1]));
  const levels = [];
  let prev = 3;
  for (const m of opens) {
    const orig = +m[1];
    const lvl = Math.min(6, 4 + (orig - min), prev + 1);
    prev = lvl;
    levels.push(lvl);
  }
  let k = 0;
  const stack = [];
  return html.replace(/<(\/?)h([1-6])([\s][^>]*)?>/gi, (m, close, origS, attrs = '') => {
    const orig = +origS;
    if (!close) {
      const lvl = levels[k++];
      stack.push(lvl);
      return lvl === orig ? `<h${lvl}${attrs}>` : `<h${lvl} data-ds-h="${orig}"${attrs}>`;
    }
    const lvl = stack.pop() || orig;
    return `</h${lvl}>`;
  });
}

const gallery = `<!doctype html>
<html lang="en" dir="ltr" data-theme="light" data-brand="default" data-density="comfortable">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>Atlas components, v${version}</title>
<link rel="stylesheet" href="_core/atlas.css">
<style>body{margin:0;padding:2rem;font-family:var(--atlas-font-family-sans);background:var(--atlas-color-bg-canvas);color:var(--atlas-color-text-primary)}h1{font-size:var(--atlas-font-size-32)}section{margin-block:3rem}h2{font-size:var(--atlas-font-size-28)}.ex{border:1px solid var(--atlas-color-border-subtle);border-radius:var(--atlas-radius-lg);padding:1.5rem;margin-block:1rem;background:var(--atlas-color-bg-surface)}.ex h3{font-size:var(--atlas-font-size-14);margin:0 0 1rem}.ex h3 .n{display:inline-block;min-inline-size:2.75rem;color:var(--atlas-color-text-tertiary);font-variant-numeric:tabular-nums}.ex-body [data-ds-h="1"]{font-size:var(--atlas-font-size-32);line-height:var(--atlas-leading-36);letter-spacing:var(--atlas-tracking-neg-0-01)}.ex-body [data-ds-h="2"]{font-size:var(--atlas-font-size-28);line-height:var(--atlas-leading-36);letter-spacing:var(--atlas-tracking-neg-0-01)}.ex-body [data-ds-h="3"]{font-size:var(--atlas-font-size-22);line-height:var(--atlas-leading-30);letter-spacing:var(--atlas-tracking-0)}.ex-body [data-ds-h="4"]{font-size:var(--atlas-font-size-18);line-height:var(--atlas-leading-24);letter-spacing:var(--atlas-tracking-0)}.ex-body [data-ds-h="5"]{font-size:var(--atlas-font-size-16);line-height:var(--atlas-leading-24);letter-spacing:var(--atlas-tracking-0)}.ex-body [data-ds-h="6"]{font-size:var(--atlas-font-size-14);line-height:var(--atlas-leading-22);letter-spacing:var(--atlas-tracking-0-02)}</style>
<script src="_core/atlas.data.js"></script>
<script src="_core/atlas.js"></script>
</head>
<body>
<h1>Atlas components, v${version}</h1>
<p>${flat.length} components in numbered order, rendered from the shipping stylesheet and script. Open this file directly, no server needed. <a href="index.html">Index</a></p>
${byGroup.map(({ group, items }) => `
<section>
  <h2>${group}</h2>
${items.map(({ n, p }) => `  <div class="ex" id="c${n}"><h3><span class="n">${n}.</span> ${p.name}</h3><div class="ex-body">${demoteHeadings(p.examples[0].html)}</div></div>`).join('\n')}
</section>`).join('\n')}
</body>
</html>
`;

const index = `<!doctype html>
<html lang="en" dir="ltr" data-theme="light" data-brand="default" data-density="comfortable">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>Atlas Design kit, v${version}</title>
<link rel="stylesheet" href="_core/atlas.css">
<style>body{margin:0;padding:2rem;font-family:var(--atlas-font-family-sans);background:var(--atlas-color-bg-canvas);color:var(--atlas-color-text-primary);max-inline-size:48rem}h1{font-size:var(--atlas-font-size-32)}ol{columns:2;gap:2rem}</style>
<script src="_core/atlas.data.js"></script>
<script src="_core/atlas.js"></script>
</head>
<body>
<h1>Atlas Design, v${version}</h1>
<p>Start with <a href="README.md">README.md</a>: what each file is, the asset links, the class rules, tokens and quick examples. The portable kit carries the stylesheet, the script, the specs and the tokens, with every component rendered in <a href="components.html">components.html</a> in numbered order. Open it directly, no server needed.</p>
<p>For an AI agent: <code>ai/llms.txt</code> is a short index of the system and <code>ai/llms-full.txt</code> carries the documentation in full. <a href="ai/llms.txt">ai/llms.txt</a> · <a href="ai/llms-full.txt">ai/llms-full.txt</a></p>
<h2>${flat.length} components</h2>
<ol>${flat.map(({ n, p }) => `<li><a href="components.html#c${n}">${p.name}</a></li>`).join('')}</ol>
</body>
</html>
`;

const readme = `# Atlas Design ${version}: components kit

The offline copy of Atlas Design: the stylesheet, the script, the data and the tokens, with every component rendered. Open it directly; no server, no build step, no network.

## Open the kit

- \`index.html\`: the index of all ${flat.length} components in numbered order. Double-click it.
- \`components.html\`: every component rendered live in that order from the shipping \`_core/atlas.css\` and \`_core/atlas.js\`.

## What is inside

- \`index.html\`: the kit index.
- \`components.html\`: all ${flat.length} components rendered with their first example, numbered and linked as \`#c1\` to \`#c${flat.length}\`.
- \`_core/atlas.css\`: the whole stylesheet: tokens for light, dark, density and motion, base HTML styles, layout primitives and every component.
- \`_core/atlas.js\`: the only script; enhances components that need behaviour and sets \`window.Atlas\` (\`Atlas.version\`, \`Atlas.prefs\`, \`Atlas.init()\`, \`Atlas.toast\`, \`Atlas.openDialog\`, \`Atlas.headless\` controllers for dialog, menu, tabs, listbox, combobox, toggle, tooltip and focus trap, and the rest of the JavaScript API in \`llms-full.txt\`).
- \`_core/atlas.data.js\`: the component specs, examples and guides as JSON in \`window.ATLAS_DATA\`; \`index.html\` and \`components.html\` read it. A page you build with Atlas does not load it.
- \`_core/primitives.json\` and \`_core/semantics.json\`: the tokens in pinned DTCG 2025.10 typed format (typed colours, dimensions, durations, numbers, cubic-bezier, font families and shadows; aliases as \`{path}\` strings; Atlas metadata under \`$extensions.atlas\`; standard \`$deprecated: true\` beside deprecated status), for Figma variables or other tools. The pure export \`_external/tokens/atlas-tokens.dtcg.json\` is validated against the vendored official DTCG 2025.10 schema with \`_core/build/dtcg-schema.mjs\`. Semantics hold the roles a page uses; primitives hold the raw palette and scales they point at. Other modes (dark, compact, spacious, reduced motion) sit in \`$extensions.atlas.modes\`.
- \`_core/component-tokens.json\`: tier-3 component tokens for all ${flat.length} components: scoped aliases to semantic tokens, one token per value, wired into the component CSS (carried as \`--atlas-component-*\`). Override one on a selector to restyle one component.
- \`_core/contrast-high.json\`: high-contrast semantic overrides used by \`data-contrast="high"\` in light and dark.
- \`_core/contracts/index.json\` and \`_core/contracts/<name>.json\`: one machine-readable contract per component (root, props, slots, states, accessibility, keyboard, events, tokens, AI hints and minimal markup), plus \`schema.json\`. The contracts are generated from the specs and validated by the build.
- \`_core/agent-interaction.json\`: agent interaction pattern set (\`atlas.agent/1\`) for generating, streaming, human-in-the-loop confirmation, provenance, and empty, loading and error states.
- \`_core/feedback.json\`: feedback cue tokens (\`atlas.feedback/1\`, pattern in \`$extensions.atlas.pattern\`) in DTCG 2025.10 typed duration values: six haptic patterns with duration, intensity and label, and four opt-in audio cues with duration, tone and label.
- \`_core/build/validate.mjs\`: zero-dependency validator for markup against the contracts. \`node _core/build/validate.mjs --contracts _core/contracts --css _core/atlas.css <file.html>\` (add \`--json\` for structured errors). Exits 1 on any error.
- \`_core/proofs/a11y.mjs\`: axe-core WCAG A/AA accessibility check across every route (needs \`npm i -D playwright axe-core\` and the Chromium browser; not needed to use Atlas).
- \`_core/proofs/visual.mjs\`: Playwright screenshot check of all 116 components and the four key pages (desktop 1280 and mobile 390, light and dark) against a visual-baselines folder (run with \`--update\` to create or refresh baselines; not needed to use Atlas).
- \`_core/proofs/headless-proof.mjs\`: Playwright proof of the headless primitives in Chromium, Firefox and WebKit: keyboard, ARIA, state, events, idempotency and teardown per controller with reduced motion emulated (not needed to use Atlas).
- \`_external/platforms/\`: generated token exports for the other surfaces: \`_external/platforms/swift/AtlasTokens.swift\` (SwiftUI and UIKit), \`_external/platforms/kotlin/AtlasTokens.kt\` (Jetpack Compose), \`_external/platforms/flutter/atlas_tokens.dart\`, \`_external/platforms/react-native/atlas-tokens.ts\`, \`_external/platforms/email/atlas-email.css\`, \`_external/platforms/embedded/atlas-embedded-palette.json\` and \`_external/platforms/voice/atlas-voice-tokens.json\`, the resolved \`_external/platforms/atlas-tokens.resolved.json\` and \`_external/platforms/MANIFEST.json\`. Each native platform folder carries a compact contract for all 116 components under \`contracts/\` (with \`index.json\` and \`schema.json\`), six starter primitives under \`primitives/\` (Button, TextField, Card, Alert, Badge, Switch per platform); the platform matrix is in \`llms-full.txt\`. Native contract files to open: _external/platforms/swift/contracts/index.json, _external/platforms/swift/contracts/schema.json, _external/platforms/swift/primitives/AtlasButton.swift, _external/platforms/kotlin/contracts/button.json, _external/platforms/voice/atlas-voice-tokens.json, _external/platforms/embedded/atlas-embedded-palette.json.
- \`ai/llms.txt\`: a short index of the documentation for an AI assistant.
- \`ai/llms-full.txt\`: the full documentation in one file: rules, tokens, every component and foundation, accessibility, the AI contract and branding.
- \`_core/assets/fonts/\`: ABeeZee (display and headings, weight 400) and Inter (body and UI, variable 400 to 700), each with its SIL Open Font License.

## Use Atlas on a page

Copy \`_core\` beside your page (or link these files where they are), then load the assets in this order in \`<head>\`:

\`\`\`html
<link rel="stylesheet" href="_core/atlas.css">
<link rel="stylesheet" href="_core/brands.css">
<script src="_core/atlas.js"></script>
\`\`\`

\`atlas.js\` goes in the head without \`defer\`, so a saved theme, density or brand applies before first paint. \`_core/brands.css\` is your project's override file, loaded after Atlas so it wins; the kit ships an empty one for your project CSS, or leave that line out when you have none.

Set the modes on \`<html>\`: \`data-theme\` (\`light\`, \`dark\` or \`auto\`), \`data-contrast\` (\`high\` for AAA text contrast and raised UI contrast; the OS \`prefers-contrast: more\` setting enables it unless \`data-contrast="standard"\` pins standard), \`data-density\` (\`compact\`, \`comfortable\` or \`spacious\`), and \`data-brand\` when you add a brand. Any container can override theme, contrast or density for its own subtree.

A minimal page:

\`\`\`html
<!doctype html>
<html lang="en" dir="ltr" data-theme="light" data-brand="default" data-density="comfortable">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page title</title>
  <link rel="stylesheet" href="_core/atlas.css">
  <link rel="stylesheet" href="_core/brands.css">
  <script src="_core/atlas.js"></script>
</head>
<body>
  <a class="atlas-skip-link" href="#main">Skip to main content</a>
  <main id="main" tabindex="-1" class="atlas-container atlas-stack" data-gap="4">
    <h1 class="atlas-type-h2">Page title</h1>
    <p class="atlas-type-body">Body text.</p>
    <div class="atlas-cluster" data-gap="2">
      <button type="button" class="atlas-button" data-variant="primary">Continue</button>
      <button type="button" class="atlas-button" data-variant="secondary">Cancel</button>
    </div>
  </main>
</body>
</html>
\`\`\`

## The rules

- Use only Atlas classes, \`data-*\` attributes and \`--atlas-*\` tokens that exist in \`_core/atlas.css\`. Never invent a class or add another framework (Tailwind, Bootstrap, or any other CSS or UI library).
- Variants and sizes are \`data-*\` attributes (\`data-variant\`, \`data-size\`, \`data-tone\`). State is ARIA or native: \`aria-pressed\`, \`aria-expanded\`, \`aria-invalid="true"\`, \`disabled\`.
- Copy a component's canonical markup from \`components.html\` or \`ai/llms-full.txt\` and change only text, values, ids and links.
- Style with semantic tokens only; never hard-code a colour, space, radius, shadow or font, and never add an inline \`style\` or \`!important\`.
- Project CSS belongs in \`_core/brands.css\` inside \`@layer atlas.overrides\`, using semantic tokens only, and never restyles a component class.
- Every page has one \`h1\`, \`header\`, \`main\` and \`footer\` landmarks, a skip link, a label on every field, and headings in order.

The full rules, and the checks to run before returning markup, are in \`ai/llms-full.txt\`.

## Tokens

\`_core/atlas.css\` carries every token as a CSS variable (\`--atlas-...\`), in three tiers: primitives, semantics and component tokens. For a page or custom CSS, use semantic tokens (\`_core/semantics.json\`) or component tokens (\`_core/component-tokens.json\`); primitives (\`_core/primitives.json\`) hold the raw palette and scales they point to and are reference only. The files are pinned DTCG 2025.10 JSON with typed \`$value\` structures, \`$type\`, \`$description\`, and \`$extensions.atlas\` metadata (\`cssVar\`, \`modes\`, \`status\`, \`expression\`, \`pattern\`); deprecated tokens also carry \`$deprecated: true\`. \`_core/schemas/dtcg-2025.10.json\` is the vendored official schema and \`_core/build/dtcg-schema.mjs\` validates the pure export. High-contrast values live in \`_core/contrast-high.json\`. Atlas sends no telemetry and makes no network calls by default; \`Atlas.telemetry\` is opt-in and sends nothing until \`Atlas.telemetry.enable(endpoint)\` is called.

## Going further

\`_core/data/\` holds the sample JSON the examples draw from: \`countries.json\` (all 195 countries for the combobox) and the two report datasets \`payments-trend.json\` and \`transactions-by-hour.json\`. \`ai/llms-full.txt\` is the full documentation in one file and \`ai/llms.txt\` is the short index that links to it, to the documents, the contracts and the live site.

## MCP server

The MCP server in _core/mcp/server.mjs is a zero-dependency Model Context Protocol server you run with node _core/mcp/server.mjs (stdio); the manifest is _core/mcp/manifest.json.

## Licence

MIT. The full text is in \`LICENSE\` in this kit: Copyright (c) 2026 Tabish Kumri. The bundled fonts keep their own licences (ABeeZee and Inter, SIL Open Font License).`;


function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(path.relative(root, p).split(path.sep).join('/'));
  }
  return out;
}
const fontFiles = walk(path.join(core, 'assets', 'fonts')).sort().map((f) => [f, fs.readFileSync(path.join(root, f))]);

const platformFiles = walk(path.join(root, '_external', 'platforms')).sort().map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]);
const contractFiles = walk(path.join(core, 'contracts'))
  .filter((f) => f.endsWith('.json') && !f.includes('/fixtures/'))
  .sort()
  .map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]);

const files = [
  ['README.md', readme],
  ['LICENSE', fs.readFileSync(path.join(root, 'LICENSE'), 'utf8')],
  ['index.html', index],
  ['components.html', gallery],
  ['_core/atlas.css', fs.readFileSync(path.join(core, 'atlas.css'), 'utf8')],
  ['_core/atlas.js', js],
  ['_core/brands.css', '/* Project brand overrides. Atlas loads this file after atlas.css so your rules win. Keep rules inside @layer atlas.overrides and use semantic tokens only; never restyle a component class. */\n'],
  ['_core/atlas.data.js', dataSrc],
  ['_core/data/countries.json', fs.readFileSync(path.join(core, 'data', 'countries.json'), 'utf8')],
  ['_core/primitives.json', fs.readFileSync(path.join(core, 'primitives.json'), 'utf8')],
  ['_core/semantics.json', fs.readFileSync(path.join(core, 'semantics.json'), 'utf8')],
  ['_core/component-tokens.json', fs.readFileSync(path.join(core, 'component-tokens.json'), 'utf8')],
  ['_core/contrast-high.json', fs.readFileSync(path.join(core, 'contrast-high.json'), 'utf8')],
  ['_core/agent-interaction.json', fs.readFileSync(path.join(core, 'agent-interaction.json'), 'utf8')],
  ['_core/feedback.json', fs.readFileSync(path.join(core, 'feedback.json'), 'utf8')],
  ['_core/schemas/dtcg-2025.10.json', fs.readFileSync(path.join(core, 'schemas', 'dtcg-2025.10.json'), 'utf8')],
  ['_core/schemas/README.md', fs.readFileSync(path.join(core, 'schemas', 'README.md'), 'utf8')],
  ['_core/build/dtcg-schema.mjs', fs.readFileSync(path.join(core, 'build', 'dtcg-schema.mjs'), 'utf8')],
  ['_core/build/validate.mjs', fs.readFileSync(path.join(core, 'build', 'validate.mjs'), 'utf8')],
  ['_core/proofs/a11y.mjs', fs.readFileSync(path.join(core, 'proofs', 'a11y.mjs'), 'utf8')],
  ['_core/proofs/visual.mjs', fs.readFileSync(path.join(core, 'proofs', 'visual.mjs'), 'utf8')],
  ['_core/proofs/headless-proof.mjs', fs.readFileSync(path.join(core, 'proofs', 'headless-proof.mjs'), 'utf8')],
  ['_core/mcp/core.mjs', fs.readFileSync(path.join(core, 'mcp', 'core.mjs'), 'utf8')],
  ['_core/mcp/server.mjs', fs.readFileSync(path.join(core, 'mcp', 'server.mjs'), 'utf8')],
  ['_core/mcp/manifest.json', fs.readFileSync(path.join(core, 'mcp', 'manifest.json'), 'utf8')],
  ...contractFiles,
  ...platformFiles,
  ['_core/data/payments-trend.json', fs.readFileSync(path.join(core, 'data', 'payments-trend.json'), 'utf8')],
  ['_core/data/transactions-by-hour.json', fs.readFileSync(path.join(core, 'data', 'transactions-by-hour.json'), 'utf8')],
  ['ai/llms.txt', fs.readFileSync(path.join(root, 'ai/llms.txt'), 'utf8')],
  ['ai/llms-full.txt', fs.readFileSync(path.join(root, 'ai/llms-full.txt'), 'utf8')],
  ...fontFiles,
];

// Build checks: the kit must be self-contained (every referenced local file present, fonts included)
// and every generated page must carry exactly one h1.
{
  const problems = [];
  const map = new Map(files.map(([n, c]) => [n, c]));
  if (!map.has('README.md')) problems.push('README.md is missing from the kit');
  if (!map.has('LICENSE') || !/MIT License/.test(String(map.get('LICENSE'))) || !/Copyright \(c\) 2026 Tabish Kumri/.test(String(map.get('LICENSE')))) problems.push('LICENSE (MIT, Copyright (c) 2026 Tabish Kumri) is missing from the kit');
  if (!/LICENSE/.test(String(map.get('README.md') || ''))) problems.push('the kit README does not name the LICENSE file');
  else {
    const rd = String(map.get('README.md'));
    for (const must of ['_core/atlas.css', '_core/atlas.js', 'components.html', 'ai/llms.txt', 'ai/llms-full.txt', '_core/component-tokens.json', '_core/agent-interaction.json', '_core/feedback.json', '_core/schemas/dtcg-2025.10.json', '_core/build/dtcg-schema.mjs', '_core/contracts/index.json', '_core/build/validate.mjs', '_core/proofs/a11y.mjs', '_core/proofs/visual.mjs', '_core/proofs/headless-proof.mjs', '_core/mcp/server.mjs', '_core/mcp/manifest.json', '_external/platforms/MANIFEST.json', '_external/platforms/swift/AtlasTokens.swift', '_external/platforms/swift/contracts/index.json', '_external/platforms/swift/contracts/schema.json', '_external/platforms/swift/primitives/AtlasButton.swift', '_external/platforms/kotlin/contracts/button.json', '_external/platforms/voice/atlas-voice-tokens.json', '_external/platforms/embedded/atlas-embedded-palette.json', '_external/platforms/email/atlas-email.css']) if (!rd.includes(must)) problems.push(`README.md does not mention ${must}`);
  }
  for (const f of fontFiles) if (!f[1] || !f[1].length) problems.push(`empty font file ${f[0]}`);
  if (!fontFiles.length) problems.push('the kit has no font files');
  if (!contractFiles.some(([n]) => n === '_core/contracts/index.json')) problems.push('_core/contracts/index.json is missing from the kit');
  if (!contractFiles.some(([n]) => n === '_core/contracts/schema.json')) problems.push('_core/contracts/schema.json is missing from the kit');
  if (contractFiles.some(([n]) => n.includes('/fixtures/'))) problems.push('validator fixtures must not ship in the kit');
  for (const [name, content] of files) {
    if (!name.endsWith('.html')) continue;
    const text = String(content);
    const h1 = (text.match(/<h1\b/gi) || []).length;
    if (h1 !== 1) problems.push(`${name}: ${h1} h1 elements, expected 1`);
    for (const m of text.matchAll(/(?:src|href)="(_core\/[^"]+)"/g)) if (!map.has(m[1])) problems.push(`${name}: missing ${m[1]}`);
  }
  const cssText = fs.readFileSync(path.join(core, 'atlas.css'), 'utf8');
  for (const m of cssText.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
    const u = m[2];
    if (/^(data:|https?:|#)/.test(u)) continue;
    const relPath = path.posix.normalize('_core/' + u);
    if (!map.has(relPath)) problems.push(`atlas.css references missing ${relPath}`);
  }
  if (problems.length) {
    for (const p of problems) console.error('error    ' + p);
    console.error(`${problems.length} kit problem(s). Nothing was written.`);
    process.exit(1);
  }
}

// A small zip writer: deflate each entry, no dependencies, so the build works anywhere.
const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};

const local = [];
const central = [];
let offset = 0;
const base = `atlas-design-${version}/`;
for (const [name, content] of files) {
  const nameBuf = Buffer.from(base + name, 'utf8');
  const raw = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  const deflated = zlib.deflateRawSync(raw, { level: 9 });
  const crc = crc32(raw);
  const head = Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50, 0);
  head.writeUInt16LE(20, 4);
  head.writeUInt16LE(0x0800, 6);
  head.writeUInt16LE(8, 8);
  head.writeUInt32LE(0, 10);
  head.writeUInt32LE(crc, 14);
  head.writeUInt32LE(deflated.length, 18);
  head.writeUInt32LE(raw.length, 22);
  head.writeUInt16LE(nameBuf.length, 26);
  head.writeUInt16LE(0, 28);
  local.push(head, nameBuf, deflated);
  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0);
  cen.writeUInt16LE(20, 4);
  cen.writeUInt16LE(20, 6);
  cen.writeUInt16LE(0x0800, 8);
  cen.writeUInt16LE(8, 10);
  cen.writeUInt32LE(crc, 16);
  cen.writeUInt32LE(deflated.length, 20);
  cen.writeUInt32LE(raw.length, 24);
  cen.writeUInt16LE(nameBuf.length, 28);
  cen.writeUInt32LE(offset, 42);
  central.push(cen, nameBuf);
  offset += head.length + nameBuf.length + deflated.length;
}
const cenBuf = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(cenBuf.length, 12);
end.writeUInt32LE(offset, 16);
const zip = Buffer.concat([...local, cenBuf, end]);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', `atlas-design-${version}.zip`), zip);
// One zip only: keep the current release file and remove every other atlas-design zip in dist.
for (const f of fs.readdirSync(path.join(root, 'dist'))) {
  if (/^atlas-design-.*\.zip$/.test(f) && f !== 'atlas-design-' + version + '.zip') fs.unlinkSync(path.join(root, 'dist', f));
}
console.log(`dist/atlas-design-${version}.zip`, (zip.length / 1024).toFixed(0) + ' KB', files.length + ' files (' + fontFiles.length + ' font assets)');
