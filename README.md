<<<<<<< Updated upstream
# CalcLab 1.4 — Connected Graphing Edition

## Deploy to GitHub Pages

Extract `calclab-v1.4-deploy.zip` and place **all its files at the repository root**, replacing older versions. Commit, then wait for GitHub Pages to redeploy. Reopen the installed Home Screen web app. A service-worker update may require closing and reopening it. Your previous saved functions and history remain in the same local-storage keys; do not clear site data unless you deliberately want a reset.

## New in 1.4

- Graph modes: Cartesian Y(x), polar r(t), with t representing theta, and parametric x(t)|y(t).
- Dedicated function-editor `|` key for parametric pairs, without the iOS keyboard.
- Consistent mode-specific coordinate trace and tap-to-trace geometry.
- Detected points of interest for Cartesian graphs: intercepts, local extrema, intersections (numerical approximations).
- Snap-to-point controls and configurable trace steps.
- Shared a, b sliders with configurable ranges. Changing a slider updates functions through the existing CalcLab parameter registry.
- Transfer trace coordinates to tables; polar and parametric tables show appropriate parameter and coordinate columns.
- A collapsed controls panel prioritizes the graph on narrow iPhones.
- Settings persist on this device.

## How to try it

1. Open Functions and set Y1 to `x^2-4`, Y2 to `x`; enable both. Go to Graph, select Y1 and use SNAP NEAREST in POINTS settings. TRACE and left/right follow the selected curve. Tap the graph near a root to snap to it.
2. Define Y1 as `a*sin(x)+b`, open POINTS → LIVE PARAMETERS on Graph, and move the a and b sliders. Table uses the same values.
3. In Functions, enter `cos(t)|sin(t)` using the custom `|` key. Select PARAMETRIC on Graph. Trace uses t; Table gives t, x(t), and y(t).
4. To plot a polar circle, set Y1 to `2` and select POLAR. Use `t` for the angular variable theta in other polar expressions. Table reports theta, r, x, and y.

## Deliberate limitations

- Intercept, extremum, and intersection detection is numerical and window-limited. Tangencies, tightly spaced solutions, singularities, and discontinuities may not be identified reliably; use the Calculus workspace for quantitative analysis.
- For polar and parametric modes, the curve parameter and trig functions are in radians even if the main calculator is in DEG mode. Cartesian functions honor the calculator angle mode.
- In polar or parametric mode, the selected function represents a curve instead of an ordinary y(x) relation. Those curves are not automatically appropriate inputs for the Calculus or ODE workspaces.
- The advanced Math.js engine is still delivered from a CDN. Only limited basic operations are available without the downloaded library. Math.js must be loaded for complete capabilities.
- The new module reuses the existing mathematical evaluator; the refactor of all old graph modules into one module is future technical debt.
- Current tests use Chromium mobile emulation and an offline fallback; real iPhone Safari and full CDN engine testing remain outstanding.

## File structure

`index.html`, `sw.js`, `manifest.webmanifest`, `icon.svg` and JS/CSS in the deployment ZIP are needed at runtime. `graph14.js` is new in this version. Test scripts and screenshots are included only in the source-and-tests ZIP.
=======
# CalcLab 1.5 — Advanced Mathematics Engine

CalcLab is an iPhone-friendly Progressive Web App hosted with GitHub Pages. This release builds upon 1.4 and retains its physical calculator controls, saved functions, graph, table, matrix editor, settings, history, and shared parameters.

## Publishing / updating your iPhone

1. Unzip `calclab-v1.5-deploy.zip`.
2. Open your existing public `calclab` GitHub repository in a browser.
3. Upload/replace **all runtime files at the repository root** (the same level as `index.html`), including `engine15.js`, `upgrade15.js`, `engine15.css`, `symbolic15.py`, and `cas15.worker.js`.
4. Commit and check Settings > Pages for a successful deployment.
5. Reopen the installed Home Screen app. If it shows an old version, open the GitHub Pages URL in Safari and refresh; the service worker may require another launch after updating.

Do not delete the site storage if you want to preserve saved functions and history. Back up any critical work independently; local storage is not a reliable permanent archive.

## What is new

### 1. Exact rational / high magnitude calculation

Open **Calculator > Settings > Exact fractions & big numbers**. It evaluates the current LCD expression with JavaScript BigInt fractions, not floating-point. Supported: decimal and scientific numeric literals, +, -, *, /, integral powers, and parentheses. Example `0.1+0.2` returns exactly `3/10`; `2^100` produces an exact integer. The separate decimal rendering uses 1–100 requested places and identifies rounded results. This **does not** turn the entire calculator or graphing system into arbitrary precision; expressions using functions, variables, and trigonometry still use the regular engine.

### 2. Symbolic calculus, optional online runtime

In **Calculus > Symbolic Calculus · SymPy**, select an operation and run. Supported: symbolic indefinite and definite integrals, 1st–6th derivatives, simplify, two-sided/one-sided limits. The symbolically valid input subset uses explicit multiplication (`2*x`, not `2x`) and names `x`, `y`, `t`, `a`, `b`, `pi`, `e`, `sin`, `cos`, `tan`, `sqrt`, `log`, `exp`, etc. Only allowlisted expression constructs are passed into SymPy via `symbolic15.py`.

The worker loads the pinned Pyodide v0.29.2/SymPy distribution **on demand from a third-party CDN**. The first use requires internet and may take noticeable time or memory. This runtime is **not bundled in the deployment ZIP** and **is not guaranteed offline**. The worker is terminated after a 45-second timeout to avoid trapping the interface. Some integrals remain unevaluated; they are labeled as such. Symbolic code was tested with host Python/SymPy, but **Pyodide execution on iPhone Safari has not been verified**.

### 3. Numerical integration

The Definite Integral action now uses partitioned adaptive Simpson quadrature. It reports a numerical result, a heuristic estimated absolute error, and function-evaluation count. The error figure **is not a mathematically rigorous guarantee**. Divergence, nonfinite evaluations, and failure to converge are reported rather than masked. Oscillations, singularities, and sharp spikes can still fool finite-sample integrators: cross-check sensitive results.

### 4. Adaptive ODE solving

**Differential Equations** uses Dormand–Prince RK45 (5th-order solution with 4th-order error estimate), relative/absolute tolerances, 1- and 2-state systems, a solution trajectory graph, phase-plane plot, and optional terminal threshold crossing with rising/falling direction. Event times are now refined with RK45 substep bisection. Supports backwards integration and explicit finite dimension checking. Nonstiff initial-value problems only; the app does not currently offer implicit BDF or Radau, so some stiff problems will fail or require very many steps. A 20,000-step user-facing limit prevents runaway computation. Event times and solver results are **approximate**.

### 5. Units and physical constants

In **Engineering**, examples include `10 inch to cm`, `90 km/h to m/s`, `5 m + 30 cm`, `3 N * 2 m`. A limited offline unit analyzer checks base dimensions (length, mass, time, electric current, temperature); incompatible dimensions are rejected, as are unknown unit names. Common electrical SI units, forces, pressures, masses, time and length are supported. This is **not** a complete physical units library: offset units (°C/°F), affine conversion, uncertainty propagation, and all of SI are not yet provided. Math.js, when available online/cached, supports more units. The built-in constant lookup includes speed of light, standard gravity, Planck's constant, elementary charge and Boltzmann constant.

### 6. Offline shell and diagnostics

The app shell and limited offline evaluator are precached by `sw.js`; `Settings > Offline engine & cache` inspects actual cache entries. Math.js is an external fixed-version dependency and is cached opportunistically during online use. The Pyodide/SymPy runtime is NOT part of the guaranteed offline shell. Test in airplane mode after a successful online installation, especially if you require reliable access away from service.

## Reference designs and numerical standards

- Math.js offers established complex, unit, BigNumber, and Fraction support. CalcLab wraps its operations instead of replacing it with an unsafe general-purpose parser. https://mathjs.org/docs/datatypes/units.html
- SciPy's `RK45` and `solve_ivp` demonstrate correct tolerance scaling, event handling, and the distinction between nonstiff and stiff ODE solvers. https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html
- SciPy's QUADPACK integration is used as an independent numerical test reference. https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.quad.html
- SymPy performs exact symbolic calculus through a constrained Python AST interface. https://docs.sympy.org/latest/index.html
- Pyodide supports running Python inside a worker with packages loaded on demand. https://pyodide.org/en/0.29.2/usage/quickstart.html

## How to run the supplied tests

Requires Node.js (22 tested), Python 3 with SymPy and SciPy, Playwright Python and local Chromium for UI simulation.

```sh
node test-engine15.js
python test-reference15.py
python test-symbolic15.py
python test-browser15.py
node test-core.js && node test-editor.js && node test-offline.js && node test-foundation.js
python test-mathview13.py && python test-browser13.py && python test-browser14.py
```

The browser harness inlines local JS/CSS and simulates 375×667, 390×844, and 430×932 touch viewports. It exercises the **limited fallback engine**, not the remote Math.js or Pyodide runtimes. This environment blocks Chromium's loopback navigation and outbound CDN network requests; a real GitHub Pages deployment and physical Safari must be tested separately. The full test record is in `TEST-RESULTS.txt`.

## Known limitations / reliability

- Math.js dynamic loading and Pyodide/SymPy web-worker operation were not tested with the actual remote runtime in this environment; SymPy *algorithmic source* was tested in Python. Do not treat them as device-verified.
- The main numeric evaluator uses IEEE-754 binary64. Exact BigInt rational mode is a separate limited tool.
- Numerical integration's error estimate and ODE event times are approximations; computations for physical safety-critical applications require independent confirmation.
- Matrices and complex numbers need a full Math.js engine. Limited offline fallback does not implement every workspace.
- Some specialized inputs still use iOS's keyboard rather than the dedicated CalcLab keypad.
- This is a personal experimental tool, not a certified scientific instrument.
>>>>>>> Stashed changes
