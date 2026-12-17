# Cow-culator 2.1.2 verification

Baseline: complete 2.1.1 release. Local Math.js 13.2.0 included, unchanged. Asset revision 2120.

## Executed final release suites

| Suite | Cases/check groups |
|---|---:|
| Core mathematics | 13 |
| Engineering and backup | 18 |
| Worker VM, fallback | 15 |
| Worker VM, full Math.js | 15 |
| Service worker simulation | 8 |
| Native Python SymPy | 13 |
| Static integrity and syntax | 6 |
| Isolated Chromium interface | 24 |
| Total | 112 |

All passed; see `tests/results/2.1.2/`. The isolated UI suite loads actual local assets, uses real Chromium DOM and CSS, simulates storage and uses mocked numerical-worker response for the UI contract. It is not an HTTP end-to-end test.

New UI cases: graph window and trace fields use the shared pad rather than fill(); AUTO range validation and paging, full-range CSV source, ASK rows and editing/removal, graph trace transfer and persisted settings, undefined/polar/parametric values, custom alphabetic keyboard and cancel, dynamic editable-field audit, table and nested numeric pad at five viewport dimensions. No uncaught errors reported. ODE custom expression stays read-only at the DOM level, but is editable through the app pad when Custom mode is selected.

## Design research
- TI-84 Plus table modes: https://education.ti.com/en/customer-support/knowledge-base/ti-83-84-plus-family/product-usage/34427
- Casio fx-CG50 numerical methods and table range: https://education.casio.co.uk/blog/navigating-numerical-methods-on-the-fx-cg50/
- Desmos tables: https://help.desmos.com/hc/en-us/articles/4405489674381-Tables

## Remaining limitations
- No physical iPhone/Safari session: actual suppression of the iOS software keyboard, gestures, nested dialog behavior and safe-area rendering need device testing. Native selects and file pickers remain platform controls; no ordinary text/number input requires the system keyboard. The app's generic pad edits plain text, not structured MathML, while the dedicated function editor keeps its existing structured notation.
- Service-worker simulation and checksum validation pass, but live registration, offline installation and network deployment were not tested. Browser worker transport and Pyodide loading remain unverified. Native Python SymPy tests passed.
- The table shows selected enabled functions; it is not a free-form spreadsheet. It pages at 15 rows, with a 10,000-row cap; only the data area may scroll vertically or horizontally. CSV uses the same data model and covers all configured rows. The test checks the data source, not the system file picker or download interaction.
- Existing mathematical limitations (e.g. challenging endpoint integrals) are unchanged; see earlier release notes.

## Physical-device acceptance
Open Graph > Window, tap X min, enter a negative decimal on the app pad, DONE, Apply window. Test Plot Settings range, trace step, graph calculus bounds, Engineering names and worksheet multiline text, ODE Custom expression, and numerical calculus parameters. Confirm no iOS keyboard. Test AUTO table with fractional/descending range, ASK with irregular values, trace to and from graph, and CSV export offline. Verify the displayed version and asset health in Settings.
