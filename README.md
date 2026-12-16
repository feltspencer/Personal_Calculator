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
