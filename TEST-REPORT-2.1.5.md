# Cow-culator 2.1.5 — Validation

Baseline: the complete 2.1.4 release, including local Math.js 13.2.0. No user storage keys were changed. Cache revision 2150. The archive contains the complete source tree.

## Results

| Suite | Passing cases/check groups |
|---|---:|
| Core mathematics | 13 |
| Engineering and storage | 18 |
| Numerical worker VM, fallback | 15 |
| Numerical worker VM, full Math.js | 15 |
| Service worker simulation | 8 |
| Native Python/SymPy | 13 |
| Static validation | 6 |
| Isolated Chromium UI | 34 |
| Total | 122 |

Actual logs are in `tests/results/2.1.5/`. Commands: `node tests/math.cjs`, `node tests/engineering.mjs`, `node tests/worker.cjs`, `COW_FULL=1 node tests/worker.cjs`, `node tests/cache.cjs`, `python tests/symbolic.py`, `python tests/static.py`, `python tests/ui-isolated.py`.

New UI checks include measured matching header heights at 320×568, 375×667, 390×844, 430×932 and 844×390; filling the visible calculator toolbar width; Fit→Standard→Fit, standard bounds, manual zoom invalidation and unsuccessful Fit; computed SPECIAL/CLEAR color, italic imaginary key; reciprocal and factorial through actual shifted keys; Chromium touchscreen tap and CDP touch-drag on the expression, and tap on a fraction denominator. All previous UI regression groups passed as well.

## Design decisions and limitations

The four Graph/Table navigation buttons retain their existing functions and order; the five calculator editing buttons share their height, border, corner radius, font and spacing, not individual widths. Short-screen headers are deliberately compact to preserve a non-scrolling calculator layout. The SPECIAL key reuses the existing deep blue palette. Fit is an action on the current graph, not a continuously updating autoscale mode. Manual changes to bounds reset the action to Fit. The main calculator now supports pointer-based editing without an editable native text field. Structured preview positions map approximately to source token characters, with the raw expression and arrow keys available for precise placement. Edge panning occurs during active dragging.

Browser UI tests inline assets in an isolated Chromium document and simulate localStorage; they do not exercise live service workers, network deployment, browser worker transport, browser Pyodide or actual Safari/iPhone gestures. The touch tests use Chromium input emulation, not physical hardware. No claim of physical-device validation. Manual acceptance: install online, check version, tap and drag text and fractions on iPhone, confirm no Apple keyboard, verify header alignment and graph Fit/Standard, then reopen offline. The prior documented limitations remain.
