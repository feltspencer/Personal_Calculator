# 2.1.1 validation and UI audit

Baseline: released 2.1.0 ZIP, bundled Math.js 13.2.0 retained. The top-level release directory matches the archive name. No storage migrations.

## Control audit
- Main calculator: xʸ replaces visible caret; the square shortcut remains for speed. 2ND + xʸ inserts ʸ√x (nthRoot(radicand,degree)), replacing the cube-root key. Underlying ^ and cbrt remain supported to preserve saved expressions. Undo/Redo use explicit text rather than ambiguous arrow icons; cursor arrows remain directional.
- Function editor: stable left/right, UNDO, REDO, CLEAR, DEL toolbar on every keyboard layer; undo/redo disabled when unavailable. Functions tab aligns ordinary, inverse, and hyperbolic trig in blue, purple, and green rows respectively. Log and numeric functions are adjacent, roots share a row with named-function calls. Symbols holds fraction, reciprocal, factorial and variables. CLEAR can be undone before saving. Save is a full-width footer action.
- Matrix and parameter keypads: aligned CLEAR top right, DEL bottom right; existing numeric and cursor keys retained. Matrix history uses text labels.
- SPECIAL: labeled function families, common hyperbolic color, cancel before calculate. Graph: retained plot-first navigation and overlay dismissal; primary analysis/apply actions emphasized, clear annotation before calculate.
- Remaining workspaces: reviewed existing static and generated controls; native text entry and distinct operations such as clearing all history or deleting a worksheet retain contextual wording. No broad redesign of forms or settings.

## Automated runs
13 core math, 18 engineering/storage, 15 worker fallback, 15 worker full Math.js, 8 cache simulations, 13 native SymPy, 6 static checks, 19 isolated Chromium UI check groups = 107 passing cases/groups. See tests/results/2.1.1 for output. The UI checks exercise actual nth-root key insertion, MathML rendering, shared evaluation, CLEAR/DEL and undo, and prior calculator/graph behaviors.

## Limitations
Physical iPhone/Safari, live HTTP service-worker installation, real browser worker transport, and Pyodide browser integration were not exercised. Browser rendering uses isolated Chromium with inlined assets; workers run in a VM and symbolic tests use native Python. Function editor and long overlay contents may still scroll internally on small displays. Exact rational engine does not support general radicals. A test of integrating sqrt(x) over [0,1] exposed the existing adaptive integrator's refusal to converge at a finite nonsmooth endpoint; the worker instead passes a smooth root integral over [1,4]. This numerical limitation is not fixed in this UI release; it reports an error rather than an unsupported result.
