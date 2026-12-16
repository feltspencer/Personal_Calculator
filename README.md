# CalcLab 1.2 — Mathematical Foundation

**Release focus:** Consistent evaluation, typed results, input validation, function dependency checking, meaningful errors, and reliable number formatting. The HP-inspired mobile calculator design and the existing workspaces remain intact. This is **not** the 1.3 editor, 1.4 graphing, or 1.5 symbolic/offline engine release.

## GitHub Pages installation

Upload these **runtime files** to the ROOT of your `calclab` GitHub Pages repository, replacing their previous versions:

- `index.html`
- `ui11.css`, `ui11.js`
- `foundation.js`, `foundation-bridge.js` **(new)**
- `offline-core.js`, `editor.js`, `core.js`, `advanced.js`, `enhancements.js`, `graph.js`
- `sw.js`, `manifest.webmanifest`, `icon.svg`

The two new foundation files are required. The remaining files must be updated together because the HTML and JavaScript interfaces have changed. Commit your changes and allow GitHub Pages to deploy. The service-worker cache uses a new `calclab-v12-20261216` key. Check the website in Safari if your installed Home Screen app still shows the older build. **Do not delete the site's data just to update**: that would erase locally stored calculations and functions.

The test files, reports, and preview screenshots are for development and are **not required** for GitHub Pages. The project remains a static web app, without an App Store membership or paid Python server.

## Architecture and decisions

- `foundation.js`: a browser/Node-compatible pure mathematical façade. Standardizes normalization, validation, function references, dependency checks, evaluated result metadata, formatting, and error codes. Unlike a second full parser, it delegates numerical work to the configured backend: Math.js when loaded, the existing **limited** offline evaluator otherwise.
- `foundation-bridge.js`: routes the main calculator, graph and table functions, the primary numeric Calculus/ODE expression compilation, and engineering expression entry through the façade. Preserves the former `calclab07`, `calclab-functions-v08`, and table visibility storage formats. Maintains `calclab12-format` for display settings and `calclab12-results` for structured metadata about new results, alongside the original human-readable history.
- `foundation.js` does **not** use `eval()` or `new Function()`. Inputs have length, token and nesting limits, reject unexpected characters and selected dangerous Math.js operations, and reject assignments. This is defense-in-depth, not an independently audited security boundary.
- Named `f`, `g`, `h`, and `Y1` through `Y6` functions reference the shared six function slots; references can compose, and direct/indirect cycles are detected.
- Result objects distinguish numeric types (number, complex, fraction, BigNumber, unit, matrix), exactness where established, approximate status, runtime/backend, angle mode, warnings and errors. Structured history preserves **display and metadata** but does not yet serialize every arbitrary Math.js result value for lossless restoration.
- Fixed SCI, ENG, FIX and AUTO formatting, with a selectable 0–12 digit setting and optional SI-prefix output. In SCI/ENG/AUTO the setting is **significant digits** (minimum 1); in FIX, it is decimal places. The displayed string never replaces the underlying in-memory numerical answer.
- Nonfinite arithmetic (including overflow, division by zero and undefined real-domain values) returns an explicit error instead of silently setting `Ans` to Infinity/NaN. When the full Math.js backend is present, complex-valued results such as `sqrt(-1)` may be valid, rather than a real-domain error.

## Independent comparisons and conventions

- **NumWorks:** adopts the distinction between exact and approximate results and a reusable `Ans` convention, though this release does not implement a complete symbolic exact-result engine.
- **Math.js:** retains its parser, typed numeric ecosystem and ability to compile reusable expressions; guards the accepted expression surface and avoids relying on mutable parser state. Math.js is still loaded from a **version-pinned CDN** (`13.2.0`) and is not yet bundled for fully offline advanced work.
- **TI-84, scientific and engineering calculators:** keeps radian/degree modes, mathematical order of operations, and engineering exponents divisible by three. Calculator display formatting is separate from numerical storage.

Sources: https://mathjs.org/docs/expressions/parsing.html ; https://mathjs.org/docs/expressions/security.html ; https://mathjs.org/docs/core/configuration.html ; https://www.numworks.com/manual/calculation/

## Test commands

From this project folder, with Node, Python 3, Chromium and Playwright installed:

```
node --check foundation.js
node --check foundation-bridge.js
node test-foundation.js
python oracle-test.py
node test-core.js
node test-offline.js
node test-editor.js
python verify_release.py
python test-browser-foundation.py
```

The independent mathematical oracle uses Python `mpmath`. Refer to `TEST-RESULTS.txt` for counts and limitations. The browser tests run simulated phone dimensions in Chromium, **not on physical Safari**. CDN access is unavailable in the test environment, so full Math.js parsing and advanced symbolic features were **not end-to-end tested** in this release. This limitation matters when using CalcLab for engineering calculations.

## Important limitations and remaining 1.2→1.5 work

- Full Math.js and symbolic calculus/advanced matrix operations still require the online library. Pyodide/SymPy, fully offline advanced math, and unit-aware dimensional analysis remain future 1.5 work.
- Degree-mode trig, named function evaluation, and basic arithmetic are tested in the offline backend; full Math.js behavior must be verified on a connected iPhone.
- The offline evaluator supports fewer symbols and operations than Math.js. The UI clearly identifies it as `BASIC ENGINE` instead of presenting it as equivalent.
- Legacy specialized algorithms (e.g. symbolic derivative routines, numerical root-search, matrix solvers) still use their established Math.js/CalcCore methods. Their inputs now use the shared evaluation/compiler where applicable, but algorithms have **not** been rewritten or independently certified.
- Large nested factorials/powers and extremely expensive functions should eventually execute in a bounded worker to protect responsiveness.
- The app does not provide medical, financial, industrial or safety-critical calculation guarantees.
- 1.3 will focus on structured math editing and a true visual matrix editor; 1.4 on linked graphs; 1.5 on deeper symbolic/engineering math and complete offline dependency packaging.
