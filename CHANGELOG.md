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
