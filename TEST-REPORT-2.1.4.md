# Cow-culator 2.1.4 — Release validation

Baseline: Cow-culator 2.1.3 ZIP. Changes are confined to graph/table presentation, shared numeric input, release metadata and regression tests. Math.js 13.2.0 remains bundled. No migration or installer is required.

| Suite | Passed |
|---|---:|
| Core mathematics | 13 |
| Engineering and storage | 18 |
| Numerical worker VM, fallback | 15 |
| Numerical worker VM, bundled Math.js | 15 |
| Service worker cache simulation | 8 |
| Native Python/SymPy | 13 |
| Static source and checksum validation | 6 |
| Isolated Chromium UI check groups | 30 |
| Total | 118 |

Actual output: `tests/results/2.1.4/`. All eight suites completed successfully. Browser tests use bundled Math.js and isolated DOM/CSS, not HTTP delivery. They exercise real button clicks, modal nesting and layout checks at 320×568, 375×667, 390×844, 430×932, and 844×390, plus all existing regression workflows. New groups cover matching navigation order, one Range control, direct function editing, enable/disable behavior, separate AUTO/ASK selection, shared coordinate modes, π numeric expressions, invalid division rejection, column-fit dismissal, trace-tool guidance and a graph window of 2π.

## Design decisions and limitations
- Graph and Table use the same coordinate mode; both display its name and a Mode button. Graph's Mode dialog also retains plot-specific settings. Table has separate AUTO/ASK data-entry modes. Applying a range switches to AUTO, preserving ASK data.
- The shared function store is retained. A graph-hidden function must be enabled before it can appear in Table; the selector explicitly describes this side effect. Hiding a table column does not hide the graph curve. The existing dedicated editor is reused.
- Numeric fields accept restricted arithmetic involving numbers, π, +, −, ×, ÷, parentheses and scientific notation, with implicit multiplication before π or an opening parenthesis. DONE converts to a finite floating-point value, not a saved symbolic expression. Invalid entries stay in the overlay. Existing readonly native-keyboard suppression remains.
- Long menus and table data may scroll internally. No new native typing dependency is introduced. Native file dialogs and select controls are unchanged.
- Physical iPhone/Safari testing, live service-worker installation, actual browser worker transport and browser-based Pyodide remain unverified. These checks are not a human usability study or a guarantee of all mathematical results.
