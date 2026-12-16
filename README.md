# CalcLab 1.3 — Mathematical Interaction and Workflow Navigation

## Install on GitHub Pages

Extract **calclab-v1.3-deploy.zip** and upload *all 17 runtime files* to the **root** of your existing `calclab` GitHub repository. Replace older versions. Do **not** upload the ZIP itself or an extra enclosing folder. GitHub Pages remains configured to deploy `main` / `(root)`. Commit, allow Pages to deploy, then close/reopen the installed Home Screen app if needed. The service worker now uses `calclab-v13-20261216` and clears old CalcLab caches. Avoid deleting Safari site data if you want to retain your locally saved functions and history.

## Navigation and development tags

Sidebar navigation is grouped by common workflow:

- **EVERYDAY** — Calculator (STABLE), Functions (BETA)
- **EXPLORE** — Graphing (BETA), Tables (BETA), Statistics (EARLY)
- **SOLVE** — Calculus (BETA), Matrices (BETA), Differential equations (EARLY)
- **TOOLS** — Engineering (EARLY)

`STABLE` means routine input/operations have automated regression coverage, **not** mathematical certification. `BETA` means usable but still expanding and/or only partially verified. `EARLY` means substantive gaps, prototype methods, or limited testing. History and Settings remain calculator overlays, not redundant top-level pages.

## New interaction capabilities

- **Textbook-style expression preview:** a dependency-free native MathML display formats supported arithmetic, fractions, exponents, roots, function calls, and exponential functions. The editable underlying input is still a cursor-aware **string expression**; this release is **not yet a complete two-dimensional structured editor** with fraction-slot cursor navigation. Unsupported/incomplete syntax falls back to harmless plain text. MathML rendering uses text nodes and never evaluates untrusted input.
- **Undo/redo for calculator expression and function edits:** up to 90 snapshots per undo stack. The current answer and memory register are not included in undo snapshots. Editing remains through CalcLab's custom touch keyboard without opening iOS keyboard.
- **Matrix editor:** directly edit cells in A and B, resize rows and columns (1×1 through 5×5), move between cells, use a custom numerical keypad, and undo/redo edits. It synchronizes with the previously implemented determinant, inverse, RREF, transpose, multiplication, addition, and eigenvalue operations. Blank or malformed cells cannot be submitted. The **5×5 limit** is a deliberate touch-layout constraint; a larger editor is future work. Numeric-only cells are supported for now.
- **Scalar parameters:** `a` and `b` are saved locally with a custom numeric keypad in the Functions workspace; they are available in calculator evaluations, graph expressions, tables, and calculus selections through the shared engine. This first pass supports finite decimal parameter values only; full symbolic variable definitions and live sliders are planned for 1.4.
- **Improved navigation:** consistent categorized sidebar and on-screen development badges, instead of an undifferentiated list of pages.

## Research-derived choices

- TI's matrix editing workflows suggest a cell-by-cell grid with dimensions and direct navigation instead of comma/semicolon strings. Reference: https://education.ti.com/en/product-resources/eguides/eguide-84-evo/calculator/calc-how-to/create-and-store-a-matrix
- Math.js expression-tree documentation motivated a non-destructive mathematical view; 1.3 uses a much smaller local display parser to avoid requiring Math.js for the visual layer: https://mathjs.org/docs/expressions/expression_trees.html
- MathLive is a benchmark for full native 2-D editor cursor navigation and mathematical virtual-keyboard interactions. CalcLab 1.3 deliberately does not claim that entire capability: https://mathlive.io/mathfield/api/

## Testing and limitations

Tested locally on December 16, 2026:

- 340 foundation numerical assertions, 740 comparisons against independent high-precision mpmath references, 10 existing core checks, 11 offline-parser checks, 10 editor checks.
- 39 existing integration checks plus 93 new interface checks across simulated 375×667, 390×844 and 430×932 iPhone-size Chromium viewports.
- 270 math-display rendering and malformed-input cases.
- Startup JavaScript errors and horizontal page overflow: none in these simulated configurations.

**Not verified:** physical iPhone Safari touch behavior, full online Math.js backend from its CDN, end-to-end numerical matrix operations when that backend is unavailable, full offline symbolic math, and robust 2D cursor navigation inside fraction/exponent slots. No claim of TI-84 parity or engineering-grade certification is made.

## Local checks

Node 22+, Python, Playwright/Chromium, and `mpmath` are used for the bundled tests. Example commands:

```sh
node test-foundation.js
node test-core.js
node test-editor.js
node test-offline.js
python oracle-test.py
python test-browser-foundation.py
python test-browser13.py
python test-mathview13.py
```

Deploy only the runtime contents of the deployment ZIP; tests and preview images are provided in the source-and-tests ZIP.
