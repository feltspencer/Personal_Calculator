# 2.1.3 verification

Baseline: complete 2.1.2 ZIP with bundled Math.js 13.2.0. Eight automated suites, 114 targeted cases/check groups:

| Suite | Passing |
|---|---:|
| Core math | 13 |
| Engineering and storage | 18 |
| Worker VM (fallback) | 15 |
| Worker VM (full Math.js) | 15 |
| Cache simulation | 8 |
| Native SymPy | 13 |
| Static asset checks | 6 |
| Isolated Chromium UI | 26 |

Logs: `tests/results/2.1.3/`. New UI coverage includes actual computed colors for the independent and dependent cell buttons, number and editing keys, direct graph trace transfer without changing AUTO bounds, duplicate trace suppression, Tools menu, and no-function state. The full previous viewport, keypad, graph and table tests were rerun with the intentional trace-transfer behavior updated.

Reproduce: `node tests/math.cjs`, `node tests/engineering.mjs`, `node tests/worker.cjs`, `COW_FULL=1 node tests/worker.cjs`, `node tests/cache.cjs`, `python tests/symbolic.py`, `python tests/static.py`, `python tests/ui-isolated.py` (requires Playwright/Chromium and BeautifulSoup).

No actual iPhone, Safari, live HTTPS deployment, native service-worker installation, browser worker transport, or Pyodide runtime validation. No human usability testing. The supplied tests simulate localStorage and worker/cache APIs and use actual Chromium for layout and UI interaction. See UX review for remaining tradeoffs.
