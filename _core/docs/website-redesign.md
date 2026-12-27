# Atlas Design website redesign

Owner direction (27 December 2026): fresh 2027 aesthetic, no outdated styles; lean and interactive, not verbose; unique, not a copy of a trend; a stranger knows what the site is within five seconds; html/css/js/json/mjs only, no Markdown, no rule engines. Keep the 134 routes and the tests green, then audit the folder, then build the Atlas MCP server.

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
