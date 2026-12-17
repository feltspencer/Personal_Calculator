# The Cow-culator v1.28 — Verification report

## Tested in this session

- 201 / 201 previous mathematical JavaScript regression assertions passed (same test cases, tolerances, source engines).
- 6 / 6 symbolic SymPy calculations passed (six previous reference operations).
- 9 / 9 Chromium inline-app UI checks passed at a simulated 390 × 844 touchscreen viewport, including MathML superscripts/fractions, keypad position unchanged when the function sheet opens, modal closing, and expression transfer to Graph.
- Zero uncaught browser initialization exceptions in the inlined run.
- JavaScript syntax, inline scripts, local file references, and ZIP integrity are checked during packaging.

## Coverage limitations

The browser's URL-navigation restriction prevents local-hosted page loads in the execution environment. Browser tests instead use Playwright's `page.set_content` with all local source embedded. The tool uses a test-only ephemeral localStorage shim. This tests the real browser DOM/CSS/JS interaction, but not HTTP loading, CDN connectivity, service workers or Safari. The included GitHub Actions workflow performs local HTTP serving on a runner with full browser privileges. Physical iPhone verification remains pending.

## Unchanged computation paths

`engine.js`, `core.js`, `offline-core.js`, `symbolic.py`, `graph.js`, `graph-interactions.js`, and other computation engines are unchanged byte for byte relative to v1.27.
