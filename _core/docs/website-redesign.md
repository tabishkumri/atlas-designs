# Atlas Design website redesign

Owner direction (27 December 2026): fresh 2027 aesthetic, no outdated styles; lean and interactive, not verbose; unique, not a copy of a trend; a stranger knows what the site is within five seconds; html/css/js/json/mjs only, no Markdown, no rule engines. Keep the 134 routes and the tests green, then audit the folder, then build the Atlas MCP server.

## 2.57 — one host and the rest of the chrome

Done in 2.57:
- One site host, `https://atlas-designs.tabish-kumri.workers.dev`: the index.html JSON-LD (SoftwareApplication, WebSite and Organization) and inline SITE constant, `_core/build.mjs` SITE_URL (llms.txt, llms-full.txt, sitemap.xml, robots.txt), `_core/platforms-native.mjs` native contract `$id`, `_core/crawl.mjs` default and README.md. No active Netlify reference remains; only the historical release notes in the data file still name it.
- Route kinds: the Foundations and Components index routes report `data-route-kind="index"` instead of `guide`.
- Page heads: the Guide fallback no longer special-cases heuristic and ai (every non-foundation page is Guide).
- Foundations index: the Motion card prints its full lead like the other index cards (the first-sentence trim is gone).
- Tables: a table wrapper takes `tabindex="0"` only while it actually scrolls (checked on route render, on resize and once fonts load), so a table that fits adds no dead tab stop.
- Verified: build and build --check green; DTCG schema, lifecycle proof, syntax, validator fixtures and smoke harness green; smoke 134 routes clean in Chromium, Firefox and WebKit; 134 routes x 7 widths clean in Chromium (no console errors, no sideways scroll, no target under 24px); axe WCAG A/AA across 135 routes 0 serious, 0 critical, 0 moderate, 0 minor; visual baselines unchanged on 22 key routes.

Next:
- Datetime: shipped in 2.58 (the date field is wrapped in atlas-date-picker on init, so the Atlas calendar dialog opens instead of the native date popup, while the time field stays native). Next: the owner's header/theme redesign (no logo, wordmark +2px ABeeZee, centred menu, Search as an icon, theme auto default with the theme design by the footer), density Spacious default with its control only in Live components, Font selector removed, the Live components form coverage and width rules (text field and dropdown/combobox at a standard compact width, buttons half that, switch half the button) with a separator before Light/Dark, then the folder audit, then the Atlas MCP server.

## 2.56 — live surface: chrome and Overview

Done in 2.56:
- Top bar: transparent on the canvas (the 1.62 shell rule kept: static, no border, no shadow band), brand mark filled with the primary action colour, primary nav as a pill switch (active item on bg-selected), inline search, preview settings.
- Page heads: eyebrow, display title, lead, meta chips; no vertical eyebrow rail, no numbered section pills, no hairline counters.
- Sections: heading-h4 headings with one hairline above; no decorative counters.
- Examples: hairline frame, flat canvas stage (no paper-dot backdrop, no mock window chrome), code bar attached below.
- Overview: hero statement and CTAs, flat four-stat row (atlas-stat data-variant=plain), then the live component tray: Button, Text field, Select, Switch and Tabs chips plus a light/dark switch that mount the real first example of each spec (demotePreviewHeadings base 3, runScripts, Atlas.init) and link to the component page. Then What you get (two-column definition rows), How it is built (layer flow), Start in two steps, Headless primitives.
- Verified: build --check green; smoke 134 routes x 7 widths in Chromium clean (no console or page errors, no sideways scroll, no target under 24px); a11y axe WCAG A/AA across 135 routes: 0 serious, 0 critical, 0 moderate, 0 minor; visual baselines refreshed (22 routes).

Next:
- Review the rest of the site routes (Foundations, components index, guides, accessibility) against the new chrome in another pass, then the folder audit, then the Atlas MCP server.
- Known open items: review-41 F8, build guards, context-menu states note, netlify-host leftovers in llms.txt/sitemap/robots/JSON-LD/$id/crawl default.
