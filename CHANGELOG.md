## 2.3.0 — Combined Math overhaul (release candidate)
- 2.2.0: six-category Math hub, symbolic calculator and exact-result history, structured notation, operation dialogs and Fit/Reset.
- 2.2.1: symbolic single equations, rearrangement, systems, polynomial and inequality solving; bracketed numerical root and existing numerical system solver.
- 2.2.2: matrix operation overlays, REF/RREF, rank, eigenpairs, characteristic polynomial, LU/QR, diagonalization and vector operations.
- 2.2.3: exact scalar ODEs, redesigned numerical RK45 workspace, direction fields and solution/phase data views.
- 2.2.4: editable statistical lists, regression, probability distributions, inference and sampled data visualization.
- 2.2.5: Taylor/Fourier series, sums/products and transforms through the restricted symbolic parser.
- 2.3.0: optional cache-only CAS installation/verification, backup additions, numerical integration endpoint smoothing, mobile and landscape layout checks, and regression coverage. The full runtime is not bundled.
- The milestones are feature groups in the combined release, not seven independently shipped builds. See TEST-REPORT-2.3.0.md for actual verification and scope limitations.

## 2.1.5 — Aesthetic consistency and touch editing
- Match calculator, graph and table header button heights (34px or 30px on short portrait viewports), colors, corners, and gaps; remove unused calculator toolbar column.
- Fit button switches to Standard after successful fitting; Standard restores −10 to 10 on both axes. Manual window changes reset the button to Fit. Failed fitting does not change its state.
- SPECIAL has its own blue key color; CLEAR and DEL share the intended brown palette. Imaginary i uses italic serif lettering in the calculator and compatible secondary keyboards.
- Move reciprocal x⁻¹ to shifted x²; move factorial n! to shifted i. Function editor uses the same postfix reciprocal syntax; saved expressions remain compatible.
- Main LCD supports tap and drag cursor placement in the raw expression and structural preview via pointer capture; ordinary arrows remain available. Native keyboard stays disabled. Long expressions can pan near the display edges.
- Cache revision 2150; all eight targeted test suites rerun. Physical Safari verification remains outstanding.

## 2.1.4 — Consistent graph and table menus
- Align primary navigation: Functions, Table/Graph, Window/Range, Analyze/Tools. Use Cartesian, Polar and Parametric names; Mode opens coordinate controls from either workspace.
- Remove duplicate Range action and use a noninteractive range summary. Separate AUTO and ASK selection; show ADD VALUE only in ASK.
- Replace table function checkboxes with six color-coded, full-width rows matching Graph. Tap expression to edit directly, toggle column visibility independently of the graph when enabled, or enable a graph-hidden curve with explicit notice.
- Clarify Tools actions, close on column-fit changes, preserve AUTO when collecting trace values.
- Add π and arithmetic operators to the numeric keypad. Restricted finite-number parser supports implicit multiplication with π, parentheses and scientific notation without using arbitrary code evaluation.
- Retain bundled Math.js and all existing storage keys. Revision 2140.

## 2.1.3 — Graph/table usability and palette
- Fix independent-variable column contrast; use shared palette and matching numeric/trig key colors in the custom input overlay.
- Graph: direct trace-to-table action, tappable active expression, visible TRACE state, explicit Plot settings and Params labels.
- Table: non-destructive trace collection in ASK, duplicate prevention, range summary, compact Tools overlay, function-column labels with expressions and disabled hidden curves, helpful empty states.
- Update cache revision to 2130 and add UI regression checks.

## 2.1.2 — Self-contained input and table redesign
- Shared modal input pad for numeric, text and expression fields; native typing disabled with readonly and inputmode=none. Dynamic inputs are protected, and ODE Custom mode no longer re-enables native input.
- Table: AUTO bounded range, ASK individual values, sticky headers, color-coded columns, precise cell inspector, graph tracing, paging and full-range CSV. Persist ranges and manual values, include them in backup.
- Preserve original graph and calculator workflows; bundle Math.js; update cache revision and tests.

## 2.1.1 — Button consistency
- Unified visible UNDO/REDO text, CLEAR/DEL naming and destructive-edit colors.
- Function editor: fixed edit strip, trig families in aligned color-coded rows, grouped roots and saved functions.
- General xʸ key and nth-root radical template; MathML, real numerical fallback and symbolic parser support. Existing expressions retain their syntax.
- Grouped SPECIAL menu; graph action emphasis and calculation action order.
- Preserved graphing workflow and bundled Math.js.

## 2.1.0 — Plot-first graph workspace
- Full-height plot with compact controls, modal function list, exact window, analysis, settings and trace tools.
- Six curve selectors, direct touch tracing and panning, pinch zoom, persisted window, and live parameters.
- Tangent and signed-integral annotations with scope-change invalidation.
- Graph/table/function editor integration retained; bundled Math.js unchanged.

## 2.0.3 — Overlay menus and viewport-fit calculator
- Modal SPECIAL, STO and ALPHA; automatic dismissal on successful selection, explicit close, backdrop and Escape.
- Move transfer destinations and fraction template into SPECIAL; remove visible slot-jump buttons from calculator and function editor.
- Rebalance LCD and keypad for portrait and landscape, fit structural MathML to available height, render straightforward implicit multiplication. Ambiguous mixed division/implicit multiplication falls back to literal notation.
- Keep Math.js bundled and increment all cache revisions.

# 2.0.2 — Keypad and calculus cleanup

- Consolidated main keypad and function editor layers; direct x, STO and RAD/DEG toggle.
- Persistent ALPHA variable chooser, shared with Engineering and backup/restore.
- Numerical derivative, integral, limit and bracketed root from SPECIAL on the main calculator; results in Ans.
- Symbolic-only calculus workspace with local symbolic derivative/simplification retained.
- Bundled local Math.js from the supplied baseline; updated cache revision and regression tests.

# Cow-culator development milestones

## 1.23 — mathematical reliability
- Reduced the initial Simpson subdivision count from 16,384 to 16 irregular cells, with additional off-grid probes to reduce false convergence on oscillatory inputs.
- Compared one-sided first derivatives to reject the known cusp example; retained numerical convergence diagnostics.
- Added 13 reproducible core regression cases, passed at this stage.

## 1.24 — offline and backup foundation
- Generated a release asset manifest and switched service worker to a release-scoped cache-first shell, exact cached assets, and normal lifecycle activation.
- Replaced stale cache diagnostics with exact URL checks; added pinned dependency installer and backup module foundation.
- The Math.js download was blocked by DNS/network restrictions; CDN fallback remains in this package, with a local install tool provided. SymPy remains online on demand.
- 13 core regression cases passed. Full browser offline behavior was not established at this stage.

## 1.25 — phone responsiveness
- Offloaded both integral, both derivative and both ODE solve controls to a dedicated numerical worker with cancellation/timeout; provided symbolic cancellation and explicit angle-mode handling.
- Added landscape and coarse-pointer layout adjustments, larger touch targets and reduced-motion support.
- 13 core cases passed. Browser smoke attempt failed at localhost navigation due to administrator restrictions; the failure log is included.

## 1.30 — source organization
- Moved numerical/evaluator code to `src/math`, UI to `src/ui`, workers to `src/workers`, backup to `src/storage`, CSS to `styles` and icons to `icons`.
- Extracted inline application JS and CSS. Updated all dependency/worker/manifest references, preserving original script order and global adapter compatibility.
- Removed superseded fixed-step/RK4 and Simpson UI implementations; consolidated active numeric controls under the worker integration.
- 13 core cases passed after relocation and syntax checks passed. A complete classic-script-to-ES-module rewrite remains future work.

## 2.0 — engineering environment
- Persistent named scalar variables and reusable saved worksheets; SI templates and optional Math.js unit-aware worksheet.
- Vector, phasor, frequency-response, nonlinear Newton, and uncertainty tools.
- Added Laplace, inverse Laplace and partial fraction operations in the restricted SymPy bridge.
- CSV output for table, worksheets, Bode and ODE; JSON backup/restore and update status.
- Added native ES modules for new engineering computation, backup and UI, plus explicit testable dependencies.
- Final test results: 13 core + 17 engineering/backup + 8 worker VM + 8 native SymPy + 6 service-worker simulation + 5 static checks = 57 passing cases/check groups. Browser/iPhone and external dependency integration remain unverified.

## 2.0.1 — UI and deployment regression repair

- Five original bottom navigation SVG icons are now present in HTML, rather than created only by the design-system controller. Kept original labels, destinations and selected-state behavior.
- Explicit undo/redo SVGs, Undo to the left of Redo, accessible titles, disabled state when history is empty, and correct cursor restoration. Middle-of-expression insertion no longer jumps to the end (inherited bug).
- Restricted the 1.25 generic minimum button-height rule so it no longer expands the calculator's compact keypad. Workspace content scrolls independently on small/landscape screens; the bottom navigation remains visible. The smallest screens may need to scroll to the final keypad row.
- Fixed a latent fallback-engine collision: `window.math` may refer to the `<section id="math">` HTML element when Math.js has not loaded. The fallback now checks for a callable `evaluate` method.
- Restored symbolic-action styling and accessible label; new engineering panels are collapsed by default and no longer participate in the legacy two-section accordion.
- Added startup health checks, early load/runtime error reporting and explicit release asset revision in Settings. The visible version number alone does not prove successful initialization.
- Cache revision 2010; generated SHA-256 checksums reject mixed or stale content even when HTTP returns 200; repair bypasses stale cached HTML when online; live repair checks report checksum mismatches. No localStorage deletion in repair.
- Math.js installer can reuse an existing library plus license from the preceding installation, updates release revision consistently, and does not indiscriminately replace numerical constants.
- Added executable isolated Chromium UI regression suite for legacy and 2.0 workspaces at five viewport sizes; updated service-worker and static suites.
