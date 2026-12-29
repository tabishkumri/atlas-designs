# Atlas Design

A general, industry-agnostic design system in plain HTML, CSS, JS, JSON and `.mjs`: one stylesheet (`_core/atlas.css`), one script (`_core/atlas.js`) and one data file (`_core/atlas.data.js`). Live at https://atlas-designs.tabish-kumri.workers.dev.

116 components and 13 foundations (118 specifications, 134 routes), 304 primitive, 380 semantic and 936 component tokens, 116 generated contracts, 460 documented contrast checks.

## Quick start

Save this as `index.html` and open it in a browser. It links the version-pinned stylesheet and script on the live site, so it works from any folder, with no copy of the repo and no build step:

```html
<!doctype html>
<html lang="en" data-theme="auto" data-density="comfortable">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Atlas page</title>
  <link rel="stylesheet" href="https://atlas-designs.tabish-kumri.workers.dev/v3.23/_core/atlas.css">
  <script src="https://atlas-designs.tabish-kumri.workers.dev/v3.23/_core/atlas.js"></script>
</head>
<body>
  <a class="atlas-skip-link" href="#main">Skip to main content</a>
  <main id="main" tabindex="-1" class="atlas-container atlas-stack" data-gap="4">
    <h1 class="atlas-type-h2">Atlas page</h1>
    <button type="button" class="atlas-button" data-variant="primary">Continue</button>
  </main>
</body>
</html>
```

Pin the version in both URLs (`/v3.23/_core/...`) so an upgrade is a deliberate edit. For a local copy instead, download the kit (`dist/atlas-design-<version>.zip`) and link `_core/atlas.css`, `_core/brands.css` and `_core/atlas.js`.

AI agents: the Atlas MCP server is hosted at `https://atlas-designs.tabish-kumri.workers.dev/mcp` (Streamable HTTP, nothing to install): add `{"mcpServers":{"atlas-design":{"url":"https://atlas-designs.tabish-kumri.workers.dev/mcp"}}}` to Cursor or any remote-capable client, add the URL under Claude Desktop's Settings, Connectors, Add custom connector, or run `claude mcp add --transport http atlas-design https://atlas-designs.tabish-kumri.workers.dev/mcp` in Claude Code. A local stdio server (`_core/mcp/server.mjs`, zero dependencies) runs from a copy of the repo or the kit: `{"mcpServers":{"atlas-design":{"command":"node","args":["/path/to/atlas-designs/_core/mcp/server.mjs"]}}}` or `claude mcp add atlas-design -- node /path/to/atlas-designs/_core/mcp/server.mjs`. Both expose the same tools, resources and prompts.

## Layout

| Path | What it is |
|---|---|
| `index.html`, `ai/llms.txt`, `ai/llms-full.txt`, `ai/robots.txt`, `ai/sitemap.xml`, `_redirects`, `_headers` | Generated docs site and machine-readable surface: the AI and crawler files live under `ai/`, and `_redirects` serves them at the standard root URLs `/robots.txt`, `/sitemap.xml`, `/llms.txt` and `/llms-full.txt`. `_headers` sends `Access-Control-Allow-Origin: *` for `/_core/*`, `/_external/*` and `/ai/*` (so a page on another site that links `atlas.css` loads its fonts) and immutable caching for the version-pinned trees. The build writes no Markdown files; the documents are rendered in memory for `llms-full.txt` only. |
| `v<version>/_core/` | Version-pinned assets: each release publishes its own `_core/` tree (e.g. `/v3.22/_core/atlas.css`, `/v3.23/_core/atlas.css`), written once and never changed by a later build, so a page can pin a version in its links. The build writes the current version's folder and checks the published ones. |
| `LICENSE` | MIT licence, Copyright (c) 2026 Tabish Kumri; included in the kit. |
| `_core/build/build.mjs` | The build: regenerates tokens, stylesheet, script, data, contracts, platform exports, docs HTML and the ai/ llms files, then runs every check. Fails on stale output or a broken rule. |
| `_core/atlas.css`, `_core/atlas.js`, `_core/atlas.data.js` | The product: stylesheet, script (assembled from `_core/src/*.js` in filename order) and component specs, examples and guides. |
| `_core/primitives.json`, `_core/semantics.json`, `_core/component-tokens.json`, `_core/contrast-high.json` | Three-tier tokens in DTCG 2025.10 typed format, high-contrast overrides, all build-checked. |
| `_core/agent-interaction.json`, `_core/feedback.json` | Agent interaction patterns (`atlas.agent/1`) and feedback cue tokens (`atlas.feedback/1`). |
| `_core/data/countries.json` | All 195 countries with ISO 3166-1 alpha-2 codes, the data list the combobox country examples draw from. |
| `_core/brands.json`, `_core/brands.css`, `_core/build/brand.mjs` | Brand overrides and the helper that adds, removes and lists them. |
| `_core/contracts/` | One generated contract per component, `index.json`, `schema.json` and validator fixtures. |
| `_core/schemas/`, `_core/build/dtcg-schema.mjs` | Vendored DTCG 2025.10 JSON Schema with source and SHA-256 in `_core/schemas/README.md`, its validator and good/bad fixtures. |
| `_core/fixtures/lifecycle/`, `_core/build/lifecycle.mjs`, `_core/proofs/lifecycle-proof.mjs` | Token lifecycle fixtures and enforcement proof. |
| `_core/docs/` | The three build-enforced audit records: `css-audit.md`, `primitive-audit.md`, `semantic-audit.md` (also included in `ai/llms-full.txt`). |
| `_core/src/`, `_core/assets/fonts/` | Script sections and the bundled ABeeZee and Inter font files with their licences. |
| `_core/mcp/` | The Atlas MCP server for AI tools and agents: `core.mjs` (data and tools), `rpc.mjs` (shared JSON-RPC), `server.mjs` (stdio), `worker.mjs` (Streamable HTTP Cloudflare Worker entry, configured by `wrangler.jsonc`) and `manifest.json`. Tools, resources and prompts for components, tokens, contracts, rules and HTML validation; hosted at `/mcp` on the site's Worker, which reads the site's own assets so no data is bundled. Proof: `_core/proofs/mcp-proof.mjs` (stdio child process and the HTTP worker in-process). |
| `_core/proofs/smoke.mjs`, `_core/proofs/a11y.mjs`, `_core/proofs/visual.mjs`, `_core/proofs/headless-proof.mjs`, `_core/proofs/crawl.mjs`, `_core/build/validate.mjs` | Proof scripts: route and width smoke, axe-core accessibility, screenshot comparison, headless primitives, live-site crawl and the HTML/contract validator. |
| `_core/build/platforms.mjs`, `_core/build/platforms-native.mjs`, `_core/build/kit.mjs`, `_core/build/docs-content.mjs` | Generators for the platform exports and the docs. |
| `_external/` | Generated exports: the pure DTCG 2025.10 token file in `_external/tokens/` and platform exports in `_external/platforms/` (Swift, Kotlin, Dart, React Native tokens with a contract per component and starter primitives, email CSS, embedded palette, voice tokens, MANIFEST), all parsed back by the build. |
| `_core/data/` | Sample JSON data the examples draw from: all 195 countries for the combobox (`countries.json`) and the two report datasets (`payments-trend.json`, `transactions-by-hour.json`). Shipped in the kit. |
| `dist/` | The components kit: one file, `atlas-design-<version>.zip` for the current release. Older zips are removed on each kit build. |
| `_core/package.json`, `_core/package-lock.json` | Dev tooling only (Playwright and axe-core for the proof scripts); the kit ships zero runtime dependencies. Crawler files live under `ai/` and are served at the root URLs by the generated `_redirects` rules. |
| `visual-baselines/` | 480 screenshot baselines for `_core/proofs/visual.mjs`: every component and the four key pages at desktop 1280 and mobile 390, light and dark. |
| `.github/workflows/` | `ci.yml` (build check, DTCG, lifecycle, syntax, validator, smoke in three browsers, seven widths, axe, headless proof) and `atlas.yml` (build check and width smoke on every push). |

## Build and proof

```sh
node _core/build/build.mjs            # regenerate every generated part; run every check
node _core/build/build.mjs --check    # fail if any generated part is stale or any check fails
node _core/build/kit.mjs              # build dist/atlas-design-<version>.zip
node _core/build/dtcg-schema.mjs _core/schemas/fixtures/dtcg-good.json    # DTCG 2025.10 schema: valid
node _core/build/dtcg-schema.mjs _external/tokens/atlas-tokens.dtcg.json  # pure export: valid
node _core/proofs/lifecycle-proof.mjs    # lifecycle enforcement: clean graph passes, violations fail
node _core/build/validate.mjs --contracts _core/contracts --css _core/atlas.css _core/contracts/fixtures/good.html
node _core/proofs/smoke.mjs --harness    # no browser
node _core/proofs/smoke.mjs --browser chromium   # firefox, webkit
node _core/proofs/smoke.mjs --widths --browser chromium
node _core/proofs/a11y.mjs --browser chromium
node _core/proofs/visual.mjs             # compare all 116 components and the four key pages (480 baselines) with visual-baselines/ (--update rewrites them)
node _core/proofs/headless-proof.mjs     # headless controllers in chromium, firefox and webkit
node _core/proofs/mcp-proof.mjs          # MCP server: stdio child process and the hosted HTTP worker: handshake, tools, resources, prompts, validation
node _core/proofs/crawl.mjs              # live crawl of the deployed site; exits nonzero on any issue
```

## Modes and tokens

Set on `<html>` or any container subtree: `data-theme` (`light`, `dark`, `auto`), `data-contrast` (`high`; `standard` pins standard against the OS setting), `data-density` (`compact`, `comfortable`, `spacious`), `data-brand`, and `data-font` (`abeezee`, `inter`) for the docs chrome. Motion follows the OS `prefers-reduced-motion`. Product CSS consumes semantic or component tokens only; the Tokens section of `_core/atlas.css` is the only place primitives are declared, and the build fails on any direct `--atlas-p-*` reference.

## Telemetry

Atlas makes no network calls and ships no analytics by default. `Atlas.telemetry` in `_core/atlas.js` is the one opt-in channel and is off until a product calls `Atlas.telemetry.enable(endpoint, { intervalMs })` with its own http(s) endpoint. When enabled it queues only six aggregate events with flat scalar props and no personal data; `flush()` posts them and `disable()` stops it. `_core/proofs/smoke.mjs` checks nothing is sent while off.

## Licence

MIT. The licence text is in `LICENSE` (Copyright (c) 2026 Tabish Kumri) and ships in the kit. The bundled fonts keep their own licences: ABeeZee and Inter under the SIL Open Font License, in `_core/assets/fonts/`.
