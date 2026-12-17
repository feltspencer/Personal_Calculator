# The Cow-culator v1.35 — Release verification

**Status:** development release, automated checks green, native iPhone Safari verification still pending.

## Cumulative stage checks

| Stage | Changes exercised | Test evidence | Result |
|---|---|---|---|
| v1.30 | Searchable Functions, stable keypad, clearer variable errors | Functions search and fixed-key count | Passed |
| v1.31 | MathML preview in Calculator and Calculus; function formatting reuse | Fraction display and Calculus preview; existing 9-step smoke | Passed, but full 2D rich editing not implemented |
| v1.32 | Graph canvas priority and analysis disclosure, Table input refresh | Offline `sin`/`exp` graph evaluations, controls, Table change | Passed for exercised scenarios |
| v1.33 | Matrix and Calculus task grouping, Statistics confirmation | Collapsed Matrix, opened operation controls, integral bound visibility, cancelled Sort | Passed |
| v1.34 | Engineering picker, one-at-a-time panels, Settings organization | 1 psi → 6894.757293168 Pa, 158 directed unit-category round trips, disclosure state | Passed |
| v1.35 | Scroll/touch/accessibility/offline tests and CI | 40 workspace-size combinations, no horizontal page overflow, all overflowing tool workspaces scrollable | Passed in Chromium |

## Mathematical test suites

- **201 / 201** original JavaScript numerical/exact/unit/ODE/derivative/limit assertions passed, running `node tests/math_regression.js .` against this package.
- **6 / 6** local symbolic SymPy calculations passed.
- **158 / 158** directed unit conversions round-tripped with numerical tolerances across the new picker categories. These are internal consistency checks, not independent calibration of every conversion constant.
- An additional *offline startup regression* verifies that the existence of the DOM element `id="math"` does not prevent the fallback `window.math` engine from initializing. Both `sin(1)` and `exp(1)` then return finite graph values.

## Browser test suites

- Baseline browser smoke: **9 / 9** (MathML, Functions panel, editing icons, units and expression transfer).
- Expanded, screen-specific browser review: **16 / 16** (each stage above plus mobile viewport checks).
- Workspaces examined in geometry tests: Calculator, Graph, Matrix, Calculus, ODE, Statistics, Engineering, Table, Functions, Settings on **375×667, 390×844, 430×932, and 844×390** viewports (**40** combinations).
- All 12 workspace IDs were inventoried in the post-release application audit and interface metrics.
- Screenshots: `browser-test-artifacts/*.png`.
- No JavaScript page initialization exceptions in the embedded-source runs.

## Source and deployment checks

- All JavaScript syntax checked with Node; inline script syntax, referenced local assets and duplicate HTML IDs validated.
- App footer, release manifest and versioned assets are **1.35** and **1350** respectively; the new `refinement.js` is precached.
- GitHub Actions `.github/workflows/browser-smoke.yml` runs source, math, symbolic and served-URL Playwright tests on `main` / `master` pushes.
- The patch is a direct upgrade from v1.29, retaining saved-data identifiers and existing mathematical engine APIs.

## Limitations and follow-up

The current container's Chromium cannot navigate to its local HTTP server (`net::ERR_BLOCKED_BY_ADMINISTRATOR`); embedded-source browser tests work and execute the actual local scripts and CSS. Real HTTP loading, CDN download, service-worker lifecycle, cache replacement, iOS Safari gestures, VoiceOver, keyboard overlays, and physical-device performance were **not** certified here. GitHub Actions is configured for the served-URL test, but CI execution after your push must still be confirmed.

The unified structural math editor, complete offline advanced-math parity, and guided engineering workflow remain future roadmap items; the v1.35 work is a genuine but incremental UX and reliability improvement.
