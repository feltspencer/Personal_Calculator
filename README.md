# CalcLab 1.7 — Mathematical Input Rebuild

## Upgrade path
This is an incremental update: **CalcLab 1.6 → 1.7**.
Upload only the files in this update ZIP to the root of your existing GitHub Pages repository and overwrite matching filenames. Do not delete files that aren't listed. Do not upload the containing folder or ZIP itself.

## What changed
- Separate Functions library and dedicated editor; six visible function slots.
- Large five-column keypad with NUMBERS, FUNCTIONS, and SYMBOLS layers.
- No iPhone software keyboard for ordinary saved-function input.
- Tap-to-position cursor, Home/End, undo/redo, Cancel vs Done/Save.
- Detects obvious invalid/incomplete expressions before saving, reuses existing shared function store.
- Shared Parameters and Evaluate tools are preserved via a secondary tools view.

## Upgrading from GitHub Pages
1. Download and unzip this **patch**.
2. Upload the changed/new application files (including `index.html`, `sw.js`, `repair.html`) into the root of your existing `calclab` repository.
3. Commit. Wait for GitHub Pages to deploy.
4. Open the GitHub Pages URL in Safari to confirm it loads. Relaunch the Home Screen app.
5. If a stale version appears, visit `/repair.html` in Safari and select **CHECK FILES**, then **REPAIR CACHE & REOPEN CALCLAB** if necessary. Repair does not intentionally clear localStorage.

## Compatibility and limitations
- The baseline is CalcLab 1.5.1. Applying a patch to an older release can leave required JavaScript missing.
- Each subsequent patch builds on the previous one. **Apply 1.6 before 1.7.**
- The visual math preview is MathML, not a full two-dimensional editing engine.
- Advanced Math.js/SymPy remain externally loaded; the offline fallback is limited.
- Tested in headless Chromium with simulated 375×667, 390×844, 430×932 mobile viewports, not physical iPhone Safari.
- Mathematical engine modules are unchanged. See the separate test report for regressions and validation limitations.

## Project installation
The accompanying `RELEASE-MANIFEST.json` lists all runtime files and SHA-256 hashes, plus precisely which files were changed since the prior version.
