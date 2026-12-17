# Cow-culator 2.0 — validation report

## Recorded execution

| Milestone | Tests run in sequence | Result |
|---|---|---|
| 1.23 | Node core suite | 13 passed |
| 1.24 | Node core suite | 13 passed |
| 1.25 | Node core suite; Chromium mobile viewport attempt | 13 passed; browser blocked |
| 1.30 | Node core suite; JS syntax checks | 13 passed; syntax checks passed |
| 2.0 | Core, engineering/backup, worker VM, native SymPy, service-worker simulation, static checks | 57 passing cases/check groups (13+17+8+8+6+5) |

Actual stdout/stderr is in `tests/results/`. These are targeted regression checks, not the original 1.22 release's reported assertion suite. Reproducible historical snapshots are not included; the archive contains the final code and stage logs. The 1.24–1.30 runs were core regressions, not independent end-to-end tests of all stage-specific features. The final simulations validate the actual scripts using mock browser primitives.

## Important validated cases

- Polynomial and smooth integration, reversed bounds, an integrable endpoint singularity, and the specific high-frequency cosine aliasing regression. That oscillatory case must either return a result close to zero or report nonconvergence; it must not report 1. A finite sampling algorithm cannot rule out all adversarial aliasing.
- Undefined first derivative of abs(x) at x=0 rejected; smooth first derivative checked. One-sided slopes do not prove higher-order differentiability.
- RK45 exponential and event cases, plus worker two-state system and degree/named-variable snapshots.
- Exact fractions, linear solver, dimensional conversion, recursive function error.
- Engineering tools including RC cutoff response, vector/phasor, nonlinear Newton convergence and failure, uncertainty, worksheet dependency evaluation, CSV escaping, backup validation and round trip.
- Actual worker source and dependency imports executed in Node VM; not actual Worker browser transport or timing.
- Native SymPy 1.14.0 CAS expression parser and eight operations/errors, not Pyodide initialization or network downloads.
- Actual service worker source exercised against mock fetch/cache: complete install, activation isolation, offline navigation, exact asset reads, cache-first behavior and rejection of incomplete release.
- Static script/style/icon paths, unique HTML IDs, versioned ES imports, asset manifest entries, JS syntax.

## Blocked or not tested

- Chromium browser attempt could not navigate to localhost: `net::ERR_BLOCKED_BY_ADMINISTRATOR` (see `tests/results/1.25-browser.txt`). No Safari/iPhone, Home Screen, touch/graph, full browser integration, actual offline cache or performance tests were completed. Run `tests/browser.py` on your machine and use the checklist below.
- External Math.js distribution was not available: npm returned `EAI_AGAIN` and direct retrieval was unavailable. The original pinned CDN remains configured; `tools/install-mathjs.py` is provided but its network path was not successfully executed here. All full-Math.js-dependent features, including unit-aware worksheets, advanced matrices and the Math.js branch of numerical workers, are unverified in this build. Local fallback does not claim these capabilities.
- Pyodide download and full browser CAS integration not tested. Symbolic operations are not guaranteed offline.
- The retained legacy UI is not completely converted to ES modules, and no complete baseline browser comparison was possible. Nonlinear/uncertainty tools are bounded but synchronous; actual phone responsiveness needs checking.
- Numerical reliability is improved for tested cases, not certified for arbitrary functions; the integrator may reject rapidly oscillating or difficult integrals, the Newton solver is local, and RK45 is intended for nonstiff systems.

## Physical-device acceptance checklist

- [ ] Back up old state; upgrade at same GitHub Pages path and verify history/functions/matrices remain.
- [ ] Install pinned Math.js locally before deployment; verify `ADVANCED ENGINE` status and 100% cache diagnostic.
- [ ] Open in Safari, install to Home Screen, reopen in airplane mode; basic, matrix, complex, unit, integral and ODE checks.
- [ ] Compare original calculator keypad, cursor editing, undo/redo, function editing, trace, roots, zoom/pinch and coordinate tables with 1.22.
- [ ] Test DEG/RAD (polar/parametric geometry explicitly radians); validate numerical and symbolic results with known solutions.
- [ ] Exercise numerical and symbolic cancellation, reload, and update after closing old sessions.
- [ ] Test worksheet save/load, named variable insertion, backups, CSV downloads and new tools.
- [ ] Test portrait/landscape, small iPhone, text fields with keyboard, accessible labels and scroll areas.
- [ ] Benchmark difficult problems, verify no frozen interface or unexpectedly large battery/memory usage.

## 2.0.1 follow-up

All seven final suites ran successfully: 13 core + 17 engineering/backup + 8 worker VM + 8 cache simulation + 6 static + 8 native SymPy + 10 isolated Chromium UI check groups = 70 targeted cases/check groups. See `tests/results/2.0.1-*.txt`. The 10 UI groups include real keypad clicks, calculator cursor/undo/redo, five bottom tabs and selected state, function editor save/undo/redo, table, saved variables/worksheets, engineering handlers, and 25 viewport/workspace combinations (five dimensions by five tabs). All passed without uncaught JavaScript errors in the isolated document. The updated cache tests reject HTTP-200 stale file content and check online repair retrieval.

This supersedes the earlier statement that no browser UI checks were possible: actual Chromium DOM rendering was exercised by inlining local assets, but HTTP navigation, real service-worker registration, full Math.js, Pyodide, and physical Safari/iPhone remain unverified. The reported disappearing icons were not reproduced on a complete isolated 2.0 load. The source contains them, so the precise deployed-device cause remains unknown. See `REGRESSION-REVIEW.md`.
