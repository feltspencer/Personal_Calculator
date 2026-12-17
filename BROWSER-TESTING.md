# Browser testing — The Cow-culator v1.35

Two complementary Playwright modes are included in `tests/browser_smoke.py` and `tests/review_browser.py`.

## Embedded-source testing (works in restricted environments)

```bash
python tests/browser_smoke.py --inline
python tests/review_browser.py --inline
python tests/ui_metrics.py
```

This mode embeds local JS and CSS in the browser document; it substitutes temporary `localStorage` because an opaque origin cannot reliably access the real store. It executes actual application interface logic and includes the offline fallback. It cannot verify network fetches, service workers, real origin persistence, or iPhone Safari touch behavior.

## Live HTTP tests (GitHub Actions or a local computer)

```bash
pip install playwright beautifulsoup4 sympy
python -m playwright install chromium
python -m http.server 8765
# In another terminal:
python tests/browser_smoke.py --url http://127.0.0.1:8765/
python tests/review_browser.py --url http://127.0.0.1:8765/
```

The GitHub Actions workflow runs source validation, math regressions, symbolic cases, both browser suites, and layout screenshots. Find the results in GitHub **Actions → latest verification run → Artifacts → cow-v135-browser-review**. No repository secrets should be needed. External CDN loading may vary with network access and should be inspected in CI logs.

## Device-level checks that still need human verification

Open the deployed site on your iPhone, navigate all five global tabs, test a long fraction/exponent, the Functions overlay and search, graph pinch/pan, matrix disclosures, calculus scroll, unit swap and engineering tasks, offline mode, reconnection, and updating an existing home-screen installation. Inspect small-phone portrait and landscape orientation. User screenshots are the source of truth for Safari visual issues that Chromium cannot reproduce.
