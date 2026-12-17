# Cow-culator 2.0.2 validation

Baseline: user's uploaded 2.0.1 repository with local Math.js 13.2.0 and license. Revision 2020. Existing storage keys retained; Git metadata and macOS metadata excluded from the release archive.

| Suite | Passing cases/check groups |
|---|---:|
| Static checks | 6 |
| Core mathematics | 13 |
| Engineering and backup | 18 |
| Worker VM, fallback | 12 |
| Worker VM, full Math.js | 12 |
| Service-worker simulation | 8 |
| Native SymPy | 8 |
| Isolated Chromium UI with bundled Math.js | 12 |
| Total | 89 |

The isolated Chromium run uses real DOM, CSS and button clicks, simulated storage and a deterministic numerical worker response for the new UI contract. Actual numerical worker code is independently executed in VM with both engines. The HTTP browser smoke test was attempted and blocked by administrator policy on localhost (see logs). Live service-worker registration, real browser worker message transport, browser Pyodide and iPhone Safari remain unverified. No claim of 89 independent end-to-end tests. Existing numerical methods are approximations, not proofs. Root tool finds a single root using an explicit sign-changing bracket; it does not enumerate every root.

Physical-device checks: direct angle toggle; STO 5 into x; x^2 gives 25; ALPHA insert a saved variable; close and reopen; SPECIAL integrate x^2 from 0 to 1 with x already stored; use result in arithmetic; inspect symbolic-only Math calculus; verify navigation and small-screen scrolling; test offline after cache installation. The local symbolic derivative/simplify operations use radians convention. Named storage supports finite real scalars only. The main numerical tools are argument-entry panels, not nested inline expression syntax.

Logs: `tests/results/2.0.2/automated.txt` and `http-browser.txt`.
