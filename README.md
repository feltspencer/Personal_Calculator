# The Cow-culator v1.35 — Combined UX and reliability release

**Upgrade from v1.29.** Extract the PATCH ZIP at the root of your existing GitHub repository, preserving paths and replacing matching files. `refinement.js` is the only new application source module. Do not remove the existing mathematical engines or rename files.

## What changed, by development checkpoint

- **1.30 — Calculator controls:** searchable all-category Functions sheet, sensible search synonyms and clearer undefined-variable feedback; fixed numeric keypad retained.
- **1.31 — Mathematical notation:** safe MathML previews added to function and calculus workflows, building on the existing calculator display. The source text remains authoritative; this is **not yet a full shared two-dimensional editor**.
- **1.32 — Graph/Table:** Graph roots/extrema/intersection tools grouped in an analysis disclosure; duplicate Graph and Table navigation shortcuts hidden; clearer view buttons; active table refreshes when start/step changes.
- **1.33 — Mathematical tools:** matrix operations and resize controls are collapsed until needed; calculus operations grouped with task-sensitive bounds; stats sorting requires confirmation; ODE help simplified.
- **1.34 — Engineering/Settings:** one engineering task expanded at a time; diagnostics separated from normal settings; unit converter's category selection and swap preserved.
- **1.35 — Reliability/accessibility:** **offline math fallback startup fixed** when the `math` workspace's DOM ID masquerades as `window.math`; scrollable advanced workspaces on short screens; expanded tap targets, accessible labels, comprehensive browser review tests and GitHub Actions workflow.

The old feature set remains installed, including graph pinch zoom, saved function slots, historical calculations, matrix workspaces and the existing computation engines. Existing localStorage identifiers are unchanged.

## Version and cache

The app footer displays **The Cow-culator · v1.35**. The service worker cache revision is **1350**. The patch updates the HTML and referenced source files together so the old revision is replaced atomically after a complete GitHub deployment.

## Testing

Run locally:

```bash
node tests/math_regression.js . > /tmp/cow-math.json
python tests/symbolic_regression.py
python tests/check_release.py
python tests/browser_smoke.py --inline
python tests/review_browser.py --inline
```

In a normal developer environment, serve the directory with `python -m http.server 8765`, then run `python tests/review_browser.py --url http://127.0.0.1:8765/`. GitHub Actions automatically runs the HTTP browser tests and uploads screenshots on pushes to `main` and `master`.

## Caveats

The bundled Chromium inline-source test runs the actual local JS and CSS but not real service-worker registration, Safari/iOS rendering, or the externally loaded Math.js/SymPy bundles. The external mathematics library is still needed for certain matrix and symbolic operations. See `TEST-REPORT.md` and `APP-REVIEW.md` for the tested scope, open issues and revised roadmap.

**Manual iPhone checks after deploy:** install/update, test pinch zoom, fractions and exponents, Matrix operation disclosure, Engineering swap, scrolling in Calculus and Settings, navigation persistence and changing online/offline connection states.
