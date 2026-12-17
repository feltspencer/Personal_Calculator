# Browser testing The Cow-culator

## What we can now test here

Chromium's navigation to `file:`, `data:` and local `http:` URLs is blocked in this environment. Nevertheless, Chromium can render an HTML document provided directly through Playwright's `page.set_content`. The included `tests/browser_smoke.py --inline` does the following:

- Embeds the application's local CSS and JavaScript in one browser document (no network requests).
- Stubs browser storage for this *inline test only*, since an opaque-origin page has no regular localStorage.
- Runs at an iPhone-sized 390 × 844 layout with touch input.
- Verifies startup, version, keypad, MathML fraction/exponent rendering, placeholder navigation, non-shifting function sheet, undo/redo icons, unit conversion, and sending an expression to Graph.
- Saves screenshots and machine-readable results in `browser-test-artifacts/`.

This method **does not** reproduce service-worker behavior, cross-origin Math.js loading, actual iOS Safari rendering or physical multitouch. These require a normally hosted app.

## Full browser integration tests

A GitHub Actions workflow is included in `.github/workflows/browser-smoke.yml`. After installing this release into the repository, a push to `main` or `master` (or a manual workflow trigger) starts Chromium on a GitHub-hosted runner. It runs a real localhost HTTP server and uploads screenshots and JSON test results as a `cow-browser-smoke` Actions artifact.

You can also run the test from a Mac or PC:

```bash
python3 -m pip install playwright beautifulsoup4
python3 -m playwright install chromium
python3 -m http.server 8765
# In a second Terminal in the repository:
python3 tests/browser_smoke.py --url http://127.0.0.1:8765/
```

If the app is hosted under a project-specific subdirectory, supply its full URL instead of the localhost URL. Keep the tests and source together; they do not require any direct access to your GitHub account.

## Sharing the browser results

Send back the GitHub Actions browser-test artifact ZIP or its screenshots and JSON. I can inspect them and diagnose regressions against actual browser output. If you share new screenshots from your installed iPhone app, those remain the authoritative check for Safari-specific layout and touch behavior.
