# The Cow-culator 2.3.0 — release candidate

An iPhone-oriented, installable engineering calculator built on the original Cow-culator 1.22. This is a complete replacement source tree, not a patch. Existing storage keys are preserved; no data migration is required for ordinary saved 1.22 state on the same origin and scope. Back up important data before replacing the deployed files.

## Current release

Math is now a six-workspace hub: Symbolic, Equations, Matrices, Differential equations, Statistics, and Sequences & series. The numerical calculator, graph and table remain available. Fit/Reset replaces Fit/Standard. Math.js is bundled; no installer is necessary for GitHub Pages deployment. The full symbolic engine needs Pyodide/SymPy, which is not bundled. Open Settings → Symbolic math · offline runtime → INSTALL OFFLINE CAS while online, then VERIFY and test in airplane mode. Browser storage can be evicted. Basic local symbolic derivative and simplification remain available without that download.

See TEST-REPORT-2.3.0.md for actual test results, implementation scope and deployment acceptance checks. This combined release implements the roadmap in one source tree rather than distributing seven separate versions. Live HTTP service-worker installation, Pyodide transport and physical iPhone/Safari testing remain unverified.

## Quick start on your Mac

1. Extract the archive. Enter the extracted project directory in Terminal.
2. Math.js 13.2.0 and its license are already bundled. No Python dependency installer is needed. Keep the entire vendor directory.
3. Run `python3 -m http.server 8000` from this directory, then open `http://localhost:8000/` in Safari or another browser. Do not open index.html using file://; workers, modules and service workers require HTTP(S).
4. Upload the complete directory contents (not the containing directory) to your existing GitHub Pages publishing folder. Commit the renamed/moved files, including deletions of their obsolete root copies; keep the existing repository `.git` directory and remote. Keep the deployed URL unchanged to preserve local storage. Do not delete `src`, `styles`, `icons`, or `vendor`. The `tests`, `tools`, and docs are included for development and may remain in the repository; they are not part of the cached runtime.
5. On iPhone, open the HTTPS GitHub Pages address in Safari; use Share → Add to Home Screen. Open the Home Screen app online once. In Settings → Offline Engine & Cache, check the cache and current math engine. Close all Cow-culator tabs and Home Screen instances if an update is waiting, then reopen. If an old or broken install persists, open `repair.html`, run Repair Cache & Reopen, and reload. Do not clear Safari site data unless you have exported a backup; clearing site data can erase saved calculations.
6. Test in airplane mode: force-close and reopen, perform an integral and ODE solve, graph a saved function, and (if vendored) test matrices, complex numbers and units. Actual iPhone/Safari testing remains required.

## What is new

- **2.1.5 Interface consistency:** matching calculator/graph/table toolbar heights, Fit/Standard toggle, a blue SPECIAL key, italic imaginary i, reciprocal as shifted x² and factorial as shifted i. Tap or drag on the main calculator expression or structured preview to move the cursor without a native keyboard. See `TEST-REPORT-2.1.5.md`.

- **2.1.4 Graph / Table:** aligned Functions, view switch, Window/Range, and Analyze/Tools positions; one Range entry; explicit AUTO and ASK buttons; matching Cartesian/Polar/Parametric labels and Mode controls. Table function rows support direct editing, individual column visibility and explicit enabling of graph-hidden curves. The shared numeric keypad accepts π, 2π, π/2, arithmetic and scientific notation, committing a finite numeric value. See `TEST-REPORT-2.1.4.md`.

- **2.1.3 Graph / Table:** tap the active expression to edit functions; use → Table to collect a trace value into ASK without overwriting the AUTO range. Table tools are collected into an overlay. Explicit foreground/background colors fix the independent column and custom keypad. See `UX-REVIEW-2.1.3.md`.

- **Calculator / Graph / Calculus / ODE:** existing interface and shared function slots retained. Numerical integration uses a smaller irregular initial partition and independent off-grid probes. Numerical differentiation checks one-sided slopes. Both numerical derivative buttons, both integral buttons, and both ODE solve buttons use cancellable workers with a 30-second timeout. The symbolic worker also has cancellation (45-second timeout). These checks reduce known false convergence, but finite sampling cannot prove correctness for arbitrary expressions.
- **Engineering → Saved variables:** enter e.g. `v_R`, expression `1000`, then save. Use the variable from its Use button to insert it into the calculator, or use the Symbols layer of the function editor. Scalar variables are persisted and included in numerical worker snapshots. Symbolic CAS does not automatically substitute these names; use the CAS override or explicit expressions.
- **Engineering → Engineering worksheets:** edit the sequential `v_name = expression` lines, calculate, save under a name, reload or export as CSV. RC circuit, voltage divider, projectile, solid-disk rotational dynamics and conduction templates included. The unit-aware RC template needs full Math.js; other templates use consistent SI inputs, and the projectile template requires RAD mode. Worksheets do not change the global named-variable store.
- **Engineering:** vector dot/cross products, phasor arithmetic (degrees in polar inputs), polynomial transfer-function Bode plots (frequency in Hz, s in rad/s), and independent-input first-order uncertainty propagation.
- **Math tools:** local Newton solver for up to six nonlinear residual expressions with initial guesses (not a global or symbolic solver).
- **Calculus → Symbolic mathematics:** optional expression/variable override, Laplace transform t→s, inverse Laplace s→t, partial fractions. SymPy is still an online-on-demand Pyodide dependency; it uses RAD and a restricted explicit-multiplication expression parser. Unilateral Laplace convergence conditions are not displayed; validate the region of convergence yourself. CAS may leave an operation unevaluated. Symbolic tests run native Python/SymPy, not the browser's Pyodide runtime.
- **Table / ODE:** export all configured table rows (including polar and parametric columns) or stored ODE points as CSV. ODE CSV is not a guaranteed complete record of every internal integration step.
- **Settings:** JSON backup/restore, cache diagnostics and update checks. Restore merges known calculator keys after confirmation; a backup is not cloud synchronization. The existing original storage remains local to the browser and URL.

## File structure

```
Cow-culator-2.1.5/
├── index.html                 # main UI entrypoint
├── manifest.webmanifest       # install metadata
├── sw.js                      # release-scoped service worker
├── asset-manifest.json        # generated precache asset list
├── repair.html                # recovery page
├── src/
│   ├── math/                  # numerical core, evaluator, fallback, engineering module
│   ├── ui/                    # calculator and workspace controllers; new native ES modules
│   ├── workers/               # numerical worker, SymPy worker, restricted Python CAS
│   └── storage/               # backup/restore module
├── styles/                    # extracted CSS and engineering styles
├── icons/                     # Home Screen / PWA icons
├── vendor/                    # dependency configuration; local Math.js installed here
├── tools/                     # vendor installer and asset-manifest generator
├── tests/                     # executable regression tests and original run logs
├── CHANGELOG.md
├── TEST-REPORT.md
└── RELEASE-MANIFEST.json
```

### Maintaining the project

The original UI has shared classic-script bindings and deliberately ordered adapters. They are now grouped by responsibility, and redundant legacy numeric solvers were removed. The new engineering and storage features use native ES modules with explicit imports. The remaining legacy UI has **not** been completely rewritten as ES modules; do not arbitrarily reorder its scripts. The old global interfaces are retained to limit regressions.

When changing a production file, increment the cache revision in the HTML, worker client URLs, service worker and module imports, then run `python3 tools/generate-assets.py`. Deploy atomically. The cache uses the exact versioned URLs and normal service-worker activation after old tabs close. Keep previous cached files until the next release; this is not an immutable server-side versioned directory scheme. The local installer handles its own revision bump.

### Tests

Run these commands from the root (Node 18+ and Python 3 recommended):

```sh
node tests/math.cjs
node tests/engineering.mjs
node tests/worker.cjs
node tests/cache.cjs
python3 tests/static.py
python3 -m pip install sympy
python3 tests/symbolic.py
```

Optional browser smoke tests: `python3 -m pip install playwright` and install Chromium, set `CHROMIUM` to the browser executable, then run `python3 tests/browser.py`. The included test deliberately forces the fallback path by blocking the CDN; after vendoring, it exercises the bundled engine instead. It starts a temporary local server, tests startup, workers, cancellation and offline reload. Run on a browser without administrator navigation restrictions. The test could not complete in the build environment. The results are accurately recorded in `TEST-REPORT.md`; read it before using the calculator as your sole source for engineering calculations.

## 2.0.1 maintenance release

See `REGRESSION-REVIEW.md` for the comparison with 1.22, confirmed defects, changes and upgrade instructions. Keep your existing local vendor library and license when overlaying the full release. `python3 tools/install-mathjs.py` reuses those files when both exist; if not, it downloads them. `--redownload` forces retrieval. The generated asset manifest now includes SHA-256 content checksums for every required asset other than the manifest itself. Regenerate it after any production asset modification and increment the revision before deploying. Settings reports startup readiness as distinct from the version label.

Run the new isolated DOM/CSS test with `python3 -m pip install playwright beautifulsoup4`, `playwright install chromium`, then `python3 tests/ui-isolated.py`. It uses real Chromium layout and local code with simulated storage, not actual network delivery, service-worker registration, or physical iPhone testing. `tests/browser.py` remains the separate HTTP integration test to run locally.

## 2.0.2 keypad and calculus cleanup

See `TEST-REPORT-2.0.2.md` for the current release verification. On the main keypad, RAD/DEG directly toggles, x is a direct key, STO opens a variable chooser, ALPHA inserts saved or new variable names, and SPECIAL opens numerical calculus and additional functions. The imaginary unit i is a direct key; scientific notation uses the shifted e key (e.g. 2e-3). Numerical calculus accepts the current expression and explicit arguments, runs in a worker, and places successful estimates in Ans. USE RESULT replaces the expression with Ans for continued arithmetic. It is a calculator panel, not nested inline calculus syntax. Roots use one explicit sign-changing bracket. The Math calculus workspace now presents symbolic tools only, including local Math.js derivative/simplification. STO supports finite real scalars, including x/y/t, A–Z and v_name; a/b remain dedicated graph parameters. Variables persist on the same web origin and participate in backup/restore. The calculus independent variable shadows any stored value of the same name. Legacy memory is no longer exposed. Existing stored data and vendor Math.js are retained.

## 2.0.3 overlay and viewport cleanup
SPECIAL, STO and ALPHA are modal dialogs; tap outside, use CLOSE or press Escape to dismiss. SPECIAL includes the fraction template and Use expression in… (Graph, Table, Symbolic calculus). Normal arrow keys or tapping the math preview can place the cursor in a fraction. The main calculator is viewport-fit; very short displays trade key size for visibility, and long expressions may pan horizontally. Other workspaces may still scroll; menus with unusually long content can scroll internally. Math.js is bundled. See TEST-REPORT-2.0.3.md.

## 2.1.0 plot-first graphing
Graph opens directly on the plot. Functions toggles six shared curves and opens the existing editor; Window applies exact bounds, standard and equal axes; Analyze searches approximate visible roots, intersections, extrema and intercepts, with slope and signed integral overlays. Tap a curve to trace, drag to pan, pinch to zoom, or use Go to for exact coordinates and trace-to-table. Settings contains Cartesian/polar/parametric mode, range, snap and shading. Parameters opens live sliders. Window and trace preferences persist. Graph calculus uses the numerical worker. See TEST-REPORT-2.1.0.md.

## 2.1.1 control consistency
Use UNDO and REDO for history, DEL for one character and CLEAR for the current expression or cell. The function editor keeps these controls in a fixed strip above the tabs. General powers use the xʸ key (stored as ^). The shifted ʸ√x key inserts nthRoot(,) with the cursor in the radicand; enter the radicand, move right over the comma, then enter the degree. In the function editor, the same key is on FUNCTIONS. Legacy cbrt expressions are retained. See TEST-REPORT-2.1.1.md.

## 2.1.2 — Self-contained input and tables
- Tap any editable number, text or expression field to open the shared input pad. The actual HTML field is read-only and uses inputmode=none. Numeric fields have a compact numeric pad; text fields have 123, abc (with ABC shift), functions and symbols. CLEAR, DEL, cursor movement, UNDO and REDO work in the draft. DONE commits and fires existing input/change handlers; CANCEL discards the draft. The ODE expression is editable only in Custom mode. Existing dedicated calculator, function and matrix keypads remain. Native select controls, file import and system download/share remain platform controls; the physical keyboard is optional, not required.
- Graph → Table opens a fixed-layout, color-coded view of the shared enabled functions. AUTO uses Start, End and Step under Range, accepting either increasing or decreasing ranges, with a 10,000-row safety limit. PREV/NEXT page through 15 rows at a time. ASK switches to individually requested independent values: ADD VALUE, then tap any cell for full precision, graph trace, editing or removal. Switching modes preserves each mode's data; ranges and requested values persist. Selecting Range and applying it switches to AUTO.
- Functions controls table-column visibility; editing functions uses the shared editor. Add graph trace imports the current plotted independent value into ASK without altering AUTO. CSV includes the whole configured table, not just the visible page. Undefined entries are shown as a dash and exported blank. Polar and parametric modes retain their coordinate columns. Table settings are included in backup/restore. Long tables scroll within their data region, never the entire table workspace.
- Physical iOS keyboard suppression, native dialogs, service-worker registration and browser-based Pyodide remain device/integration acceptance checks. See TEST-REPORT-2.1.2.md.
