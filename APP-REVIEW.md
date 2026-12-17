# The Cow-culator — Whole-app product and visual review (post-v1.35)

Scope: hands-on Chromium rendering and interaction of the v1.35 local sources, source review of all 12 workspace IDs (including the Math hub), 10 workspace screenshots/geometry evaluations at each of four viewports (375×667, 390×844, 430×932 and 844×390), and existing mathematical test harness. No physical iPhone Safari testing and no side-by-side competitor experiment were performed.

## Overall judgement

**Broad capability, uneven task design.** The product has a useful engineering feature set and excellent touch graph gestures, but newcomers still encounter hardware-calculator conventions, nested menus, inconsistent expression editors and meaningful online/offline capability differences. This release reduces clutter and fixes defects without completing the major architectural work.

## Findings by priority

| Priority | Finding | Evidence and significance | Current action / recommended next work |
|---|---|---|---|
| **P0 fixed** | Offline graphs could silently show axes and no curves | The `id="math"` workspace creates a browser named property `window.math`. Old `offline-core.js` checked only existence and skipped fallback initialization. `sin(1)` and `exp(1)` produced nonfinite graph series. | v1.35 checks for a functioning engine API; offline graph evaluations now work; added regression test. |
| **P1** | The calculator still feels crowded | 47 visible controls in Calculate at a 390×844 viewport; many keys duplicate Functions options, while keyboard modes (2ND/ALPHA) remain dominant. | v1.36: offer a default streamlined numeric/scientific layout with an optional legacy full keypad. |
| **P1** | Mathematical editing is not unified | Calculate supports MathML and templates, Functions has its own editor, Calculus selects saved functions and displays preview. This release only standardizes more previews. | v1.37: one parse tree and structured editing model, caret semantics, editable bounds/exponents and undo across workspaces. |
| **P1** | Online/offline capability divergence | Offline fallback supports basic arithmetic and graphing, while several advanced matrix and symbolic operations require the full Math.js or SymPy runtime. | v1.38: on-device dependencies, capability diagnostics and explicit "requires online download" versus "available offline" badges. |
| **P1** | Small viewport content could be inaccessible | Before the fix, matrix, calculus, ODE and Settings had `scrollHeight > clientHeight` with constrained overflow; 390×844 Settings overflowed by ~224 CSS px. | v1.35 makes advanced workspaces scrollable while global tabs remain fixed; check iOS Safari keyboard and VoiceOver. |
| **P1** | Graph does not yet have direct analysis selection | Pinch-zoom works and analysis algorithms exist, but some roots/extrema require opening an advanced panel. | v1.39: tap/drag analysis points, a single Analyze control and clear zoom/reset controls. |
| **P1** | Solver results are not standardized | Result fields mix prose, raw numeric text, error codes and symbolic approximations. | v1.40: reusable result cards with exact/approximate status, domain, units, residual/uncertainty and transfer actions. |
| **P2** | Matrix workflow still has a second keypad | Dedicated matrix keypad and separate source syntax are efficient for some tasks but cause a very tall screen; result and input compete for space. | v1.39: grid-first cells with focused editing, sticky result, operations sheet and dimension chooser. |
| **P2** | Calculus operation choice is overcomplicated | Exact and numerical methods have separate advanced controls; bound fields are not always self-explanatory. | v1.40: differentiate/integrate/limit/solve task wizard, method selection under Advanced. |
| **P2** | Statistics lacks a data-first table model | Comma-separated lists are efficient for copying, but hard to edit on a phone; sorting mutates data. | v1.40: spreadsheet-style cells, preview and explicit destructive-operation confirmation. |
| **P2** | Engineering contains disparate tool types | Unit converter, complex numbers, constants, solvers and notation are in one long workspace. | v1.40: engineering task gallery with separate focused views; temperature conversion as a dedicated affine case. |
| **P2** | Source architecture remains tightly coupled | Numerous script files and a large inline HTML application, global state (`expr`, `functionStore`, `page`), and multiple mathematical layers. | v1.41: modularize application state and create reliable UI-to-math integration tests. |
| **P2** | Accessibility needs dedicated review | Some controls were under 40 CSS px high, and some checkboxes/sliders are smaller. Geometry alone cannot establish screen-reader usability. | v1.35 increases common tap targets; v1.41 VoiceOver, screen magnification, contrast and keyboard audits. |
| **P2** | Release cache and runtime need full end-to-end testing | Current restricted browser can inline assets, but cannot navigate localhost; service-worker update/HTTP origin remains unverified in this environment. | GitHub Actions now runs HTTP Chromium tests; manually test offline on iPhone. |

## Screen-level priorities

| Workspace | Keep prominent | Make contextual / secondary | Future improvement |
|---|---|---|---|
| Calculate | Expression, result, keypad, Enter | History, 2ND/ALPHA, format, function catalog | Reduce total controls and clarify symbol/variable entry |
| Graph | Canvas, function selection, Trace, Reset | Roots/intersections, window, sliders, axes | Tap graph points directly; remove duplicated Table/Functions shortcuts |
| Functions | Saved function expressions, Save | Parameters, evaluator, dedicated keypad | Edit inline from Graph with shared rich math editor |
| Table | Function values, x range | Layout and export controls | Auto-update on function changes, scroll instead of paging |
| Matrices | Grid, current cell, result | Resize, RREF, inverse, eigenvalues | Replace second full keypad with focused entry mode |
| Calculus | Selected expression, operation, result | Bounds/point conditional; symbolic tolerances advanced | Unified guided operation card |
| ODE | Equation, initial value, interval, Solve | Tolerance/method, second state, phase | Result graph as primary, solver metadata secondary |
| Statistics | Data and Analyze | Sort, regression-specific second list | Spreadsheet-like data entry |
| Engineering | Current task and output | Other task categories, raw expression entry | Dedicated converter/solver screens |
| History | Reuse result | Clear all and export | Search, favorites, confirmation |
| Settings | Math, appearance, graph defaults | Diagnostics and cache repair | Group by intent; show effective/current setting |
| Math hub | Recent tool and task types | Deep categories | Faster return to recent task |

## Strengths to preserve

- **Pinch-to-zoom and graph pan gestures**, confirmed in prior iPhone testing.
- Familiar numeric keypad and consistent top-level navigation.
- Broad engineering coverage: numerical calculus, ODEs, matrices, units, complex values, statistics and shared functions.
- Good numerical foundation in the tested cases (201 JavaScript math and six symbolic regression assertions).
- Exact rational arithmetic and stable quadratic solving under the existing test suite.
- Self-hostable web app and home-screen icon, plus incremental, versioned package releases.

## Revised roadmap: finish quality before more scope

1. **v1.36 — Calculator interaction redesign.** Introduce a simplified default keypad, optional full scientific legacy layout, clear variable input, and test tap-count improvements in common workflows. Goal: fewer permanent controls without hiding essential operations.
2. **v1.37 — Real structured math editor.** Shared document/AST model for Calculator, Functions, Calculus and equation solvers. Structured fractions, radicals, exponents and integral bounds editable at cursor, including reliable undo and selection. Goal: zero representational mismatch.
3. **v1.38 — Offline and mathematics consistency.** Bundle/verify the required mathematical runtime, remove DOM-name collisions, detect missing capabilities explicitly, expand complex/matrix/unit accuracy tests, and define reproducible error bounds. Goal: core calculations give same results online/offline.
4. **v1.39 — Graph, table and matrix productivity.** Direct point tapping, unified graph/table function cards, focused matrix editing with readable results. Goal: show the math object instead of toolbars.
5. **v1.40 — Guided engineering and advanced tools.** Dedicated Convert/Solve/Complex/Constants tasks, spreadsheet-like stats, natural calculus/ODE forms, consistent result cards and data handoff.
6. **v1.41 / v2.0 readiness gate.** Real iPhone Safari manual suite, landscape, dynamic text, VoiceOver, keyboard/soft keyboard, storage migration, cached update tests, offline reconnection and measured performance budgets. Ship v2.0 only when these pass.

## Release acceptance criteria for the revised roadmap

- Keep all 207 existing mathematical checks green and add targeted edge-case tests as changes occur.
- Real Chromium HTTP and embedded-source tests, screenshots at ≥3 phone sizes and landscape.
- No hidden essential control behind fixed bottom tabs; each advanced workspace can scroll without trapping touch gestures.
- No catastrophic or misleading math results; show unsupported/error/convergence metadata rather than silently returning invalid values.
- Each primary task has an identifiable single main action, with optional advanced settings.
- No unnecessary new source files and no version suffix in runtime filenames. PATCH only modified or added files.

## Limitations

Metrics come from Chromium with the application source embedded, not an iOS simulator. Off-origin CDN scripts were omitted, so this is principally a review of offline behavior. The test suite does not yet exercise every matrix operation, eigenvalue algorithm, arbitrary symbolic expression or native Safari touch behavior. No benchmark score implies universal mathematical correctness.
