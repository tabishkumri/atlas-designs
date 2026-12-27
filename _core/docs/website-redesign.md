# Atlas Design website redesign

Owner direction (27 December 2026): fresh 2027 aesthetic, no outdated styles; lean and interactive, not verbose; unique, not a copy of a trend; a stranger knows what the site is within five seconds; html/css/js/json/mjs only, no Markdown, no rule engines. Keep the 134 routes and the tests green, then audit the folder, then build the Atlas MCP server.

## 2.59 — header, theme and Live components

Done in 2.59:
- Header: the logo mark is removed from the homepage header; the **Atlas Design** wordmark is 2px larger in ABeeZee; the four menu links are centred; Search is an icon button that opens the text field on click (the `/` key opens it too) and closes on Escape or an outside click.
- Preferences: the theme, density and Font selectors are removed from the header. Theme auto and density Spacious are the page defaults. A theme switcher (Auto, Light, Dark) sits by the footer. Density is controlled only inside the Live components tray. The Font selector is gone; the docs chrome stays in ABeeZee.
- Live components: the tray picks now cover most form components (button, text field, textarea, select, combobox, checkbox, radio group, switch, number field, password, search, datetime, time, date, toggle button, rating, range slider, slider, file upload, tag input), each mounted from its real example with scripts. The control row adds a density group and a separator before the Light/Dark preview theme. Widths: the text field and pickers share a 16rem compact width, buttons and the toggle button 8rem, the switch track 4rem.
- Verified: build and build --check green; DTCG schema, lifecycle proof, syntax, validator fixtures and smoke harness green; smoke 134 routes clean in Chromium; 135-route axe check clean; visual baselines refreshed; kit rebuilt.

## 2.57 — one host and the rest of the chrome

Done in 2.57:
- One site host, `https://atlas-designs.tabish-kumri.workers.dev`: the index.html JSON-LD (SoftwareApplication, WebSite and Organization) and inline SITE constant, `_core/build.mjs` SITE_URL (llms.txt, llms-full.txt, sitemap.xml, robots.txt), `_core/platforms-native.mjs` native contract `$id`, `_core/crawl.mjs` default and README.md. No active Netlify reference remains; only the historical release notes in the data file still name it.
- Route kinds: the Foundations and Components index routes report `data-route-kind="index"` instead of `guide`.
- Page heads: the Guide fallback no longer special-cases heuristic and ai (every non-foundation page is Guide).
- Foundations index: the Motion card prints its full lead like the other index cards (the first-sentence trim is gone).
- Tables: a table wrapper takes `tabindex="0"` only while it actually scrolls (checked on route render, on resize and once fonts load), so a table that fits adds no dead tab stop.
- Verified: build and build --check green; DTCG schema, lifecycle proof, syntax, validator fixtures and smoke harness green; smoke 134 routes clean in Chromium, Firefox and WebKit; 134 routes x 7 widths clean in Chromium (no console errors, no sideways scroll, no target under 24px); axe WCAG A/AA across 135 routes 0 serious, 0 critical, 0 moderate, 0 minor; visual baselines unchanged on 22 key routes.

Next:
- 2.59: header, theme and Live components (see the 2.59 section below). Remaining: the folder audit, then the Atlas MCP server.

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
