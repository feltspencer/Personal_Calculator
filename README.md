# CalcLab 1.5.1 — FULL RECOVERY DEPLOYMENT

This ZIP is **the complete set of local files** needed for the current CalcLab 1.5 application. It is **not a patch**. Unzip and upload the **contents of this ZIP**, not the ZIP itself or a parent folder, to the **root** of your existing GitHub Pages repository (alongside `index.html`).

## Fixing a broken app without deleting your data

1. In GitHub, open your existing `calclab` repository, and upload **ALL files in this ZIP** at the repository's top level. Overwrite the matching filenames; choose **Commit changes**. Do not upload only `index.html`. Make sure new files, including `repair.html`, `foundation.js`, `graph14.js`, `engine15.js`, `upgrade15.js`, `cas15.worker.js`, and `symbolic15.py`, appear in the root folder.
2. In **Settings → Pages** ensure the site is publishing from `main` and `/(root)`. After publishing, the app should be at `https://YOUR-USERNAME.github.io/calclab/` (unless you customized your repository name or Pages URL).
3. On the iPhone, open **Safari** and visit your site's `/repair.html` page. For the example URL, that is `https://YOUR-USERNAME.github.io/calclab/repair.html`.
4. Tap **CHECK FILES**. If any are MISSING, fix the GitHub upload before going on.
5. Tap **REPAIR CACHE & REOPEN CALCLAB**. This removes only cached CalcLab application files and its service-worker registration. **It does not erase localStorage**, so saved functions/history/settings are left intact.
6. Reopen your CalcLab Home Screen icon. If its display is still old, close the Home Screen app and open it again. You should see version 1.5.1 in the browser title.

If everything is correctly uploaded but the app still fails, share a screenshot of the `repair.html` file check results and of the broken screen. The current tool environment cannot test on physical Safari, and a failing external dependency may need more diagnosis.

## All locally deployed application files (25)

`index.html`, `sw.js`, `repair.html`, `manifest.webmanifest`, `icon.svg`, `ui11.css`, `ui11.js`, `foundation.js`, `foundation-bridge.js`, `mathview13.js`, `interaction13.js`, `interface13.css`, `parameters13.js`, `offline-core.js`, `editor.js`, `core.js`, `enhancements.js`, `graph.js`, `graph14.js`, `advanced.js`, `engine15.js`, `engine15.css`, `upgrade15.js`, `symbolic15.py`, `cas15.worker.js`.

The separate `RELEASE-MANIFEST.json` and this `README.md` are documentation and may be uploaded harmlessly, but they are not required to run the app.

## What the recovery changes

- This is the full 1.5 app plus a repair and packaging fix, not a new math feature release.
- All local JS/CSS URLs now carry a `?v=151` revision so an older service worker cannot quietly mix old scripts with a new page.
- The new service worker pre-caches this exact version of each runtime asset and prefers up-to-date assets online, with cached assets used offline.
- `repair.html` provides cache repair without clearing personal saved data.
- A visible warning reports missing local scripts rather than failing silently.

## Offline and advanced-engine limits

**Complete application files does not mean every third-party mathematical runtime is included.** Basic calculator and graphing features work with CalcLab's bundled limited evaluator. Advanced functions use Math.js v13.2.0 from the external cdnjs CDN when available. The on-demand SymPy mode downloads Pyodide/SymPy packages from external sources the first time you use it. These large dependencies could not be bundled or verified with physical Safari in this environment, and the advanced system is therefore **not guaranteed fully offline**. If the advanced library cannot load, the basic calculator should still work and advanced features may report that they are unavailable.

## Testing performed

- Checked all HTML local asset references and service-worker precache paths against actual ZIP files.
- Verified service-worker install and activation with an automated cache mock (26 precached URLs).
- Executed 33 browser smoke checks with inlined local assets in Chromium at 375x667, 390x844, and 430x932.
- Re-ran existing foundation, editor, offline evaluator, math display, graph, calculus/ODE, symbolic, and independent SciPy reference suites. All passed in this environment.
- The environment blocks browser navigation to a local HTTP server and outbound CDNs. Real GitHub Pages deployment, physical Safari, remote Math.js, and Pyodide browser execution remain **unverified**.

## Versioning policy from now on

**This full package is the baseline version `1.5.1`.** Beginning with the next release, each ZIP will be an **incremental patch** containing only added/changed files (plus instructions). Its manifest will explicitly list `added`, `modified`, and `removed` files; tests will compare the result after applying the patch to the previous baseline. Old files will not be removed unless the manifest specifically says to remove them. A full recovery package can still be created separately on request.
