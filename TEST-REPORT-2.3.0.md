# 2.3.0 release candidate validation

Baseline: user's uploaded 2.1.5 repository. The seven roadmap milestones are implemented as feature groups in a single combined release. Intermediate independently packaged releases were not generated.

| Suite | Passing check groups |
|---|---:|
| Core mathematics | 14 |
| Engineering/storage | 18 |
| Numerical worker fallback | 15 |
| Numerical worker Math.js | 15 |
| Service worker simulation | 13 |
| Static application | 6 |
| Original native SymPy | 13 |
| Expanded native SymPy | 28 |
| Math milestone algorithms | 25 |
| CAS client lifecycle simulation | 10 |
| Chromium interface | 46 |
| Total | 203 |

Actual outputs in tests/results/2.3.0; baseline and ui-first/second/third logs are historical development runs. HTTP browser test was attempted and blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR); it is not counted as passing. Chromium isolated testing uses actual DOM/CSS, touch simulation and real Blob numerical workers, local bundled Math.js, simulated storage and a native SymPy bridge instead of live Pyodide transport. The cache lifecycle is simulated, not a live installed PWA. New Math workspaces checked at 320x568, 375x667, 390x844, 430x932 and 844x390.

## Reproduce
Run node tests/math.cjs, node tests/engineering.mjs, node tests/worker.cjs, COW_FULL=1 node tests/worker.cjs, node tests/cache.cjs, python3 tests/static.py, python3 tests/symbolic.py, python3 tests/symbolic-milestones.py, node tests/math-milestones.cjs, node tests/cas-client.cjs, python3 tests/ui-isolated.py. Python symbolic tests require SymPy; UI tests require Playwright, Chromium and BeautifulSoup. The separate tests/browser.py runs a live localhost server test where permitted. Test dependencies are for developers only.

## Scope and limitations
- Actual Pyodide CDN installation/transport and real Safari/PWA service-worker behavior not verified. Optional full offline CAS is a download/cache mechanism, not a vendored runtime. Storage may be evicted. Native SymPy and the browser-side result contract were tested separately.
- Symbolic parser is intentionally restricted; unsupported syntax and mathematically unevaluated operations must not be confused with closed-form results. Symbolic expressions do not substitute stored numerical variables unless explicitly requested. Local Math.js offers basic differentiation/simplification. Domain restrictions can require independent verification.
- Numerical matrix and statistics algorithms are finite-precision. General symbolic matrix calculations, full statistical import/filter workflow, stiff ODEs, PDEs and general boundary-value solvers are not delivered. Numerical ODE remains nonstiff scalar/two-state IVP; exact ODE focuses on scalar first/second order. Numerical integration is not a proof of convergence for arbitrary functions.
- Custom keyboard for editable text/number fields; native selection and file chooser controls remain. Long results, menus and data grids may scroll internally. Real touch accessibility/legibility needs device testing.

## Deployment acceptance
Back up data and Git repository. Copy complete directory contents into existing GitHub Pages publishing location; preserve .git and URL. Open app online, check version and cache; force-close/reopen. Verify main arithmetic, DEL/UNDO, graph/table, each Math workspace. Verify optional CAS install online, then close/reopen in airplane mode and calculate exact factorization/integration and numerical integral/ODE. Confirm no native text keyboard appears. Verify portrait and landscape. Use repair.html for stale cache, avoiding clearing saved site data without backup.
