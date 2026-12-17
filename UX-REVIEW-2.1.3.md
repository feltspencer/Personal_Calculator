# Graph and table usability review — 2.1.3

Heuristic source/interface review and automated Chromium interaction tests; not a study with human participants or physical iPhones. Prior releases' plot-first and overlay decisions remain in effect. No new dependency or native keyboard introduced.

| Workflow | 2.1.2 friction | 2.1.3 resolution |
|---|---|---|
| Read independent values | Legacy workspace.css set every cell button to dark green with !important, even on the dark sticky column | Explicit light text on the independent column and LCD dark text on pale dependent cells |
| Enter window or range | Generic dialog buttons inherited browser defaults | Shared palette, light number keys, brown edit keys, gold active layer/Done, color-coded trig families |
| Change a plotted function | Required finding Functions even when the active expression was visible | Active expression is now a button opening Functions |
| Recognize trace state | Trace toggle did not visually stand out | Gold pressed state |
| Collect exact point in table | Trace transfer was buried; AUTO transfer replaced start/end | Direct trace action in graph readout; switch to ASK and add/deduplicate point, preserve AUTO range |
| Table controls | Many equally prominent buttons, repeated refresh | CSV, fit and use-trace collected under Tools, remove manual Refresh, preserve paging |
| Know table range/mode | Range repeated as a button without showing current extent | Footer shows start/end in AUTO, ADD VALUE in ASK; status includes mode and step |
| Choose columns | Only Y numbers; graph-disabled functions appeared selectable | Show expressions and identify/disable graph-hidden curves; explicit edit/enable route |
| No curves or no ASK rows | Unhelpful blank table/error | Show independent values when no curves, guide user to Functions or ADD VALUE, disable invalid cell-to-graph action |

## Remaining design tradeoffs
- Fixed plot and table views preserve room for mathematical data; long function lists, data regions and dialogs can scroll internally. On small landscape screens controls remain compact and touch targets can be smaller than ideal.
- AUTO/ASK is still a toggle, rather than a separate segmented selector. The current mode and range are displayed and explained in overlays. A human usability session would establish whether a different control is preferable.
- Function visibility is shared with Graph; table-specific column choices filter enabled curves only. The table cannot independently plot disabled graph functions.
- Trace collection uses exact numeric equality for deduplication, not tolerance-based merging. ASK values are preserved across mode switches; a transferred point can be outside the AUTO range.
- Native selects, file import/export controls, actual iOS keyboard suppression, pinch gestures and Safari-specific dialog behavior remain device-validation tasks. Tests use isolated Chromium rendering and simulated browser storage, not live deployed HTTP/SW or worker transport.
- Numerical analysis is unchanged and still subject to sampling/convergence limits; no new numerical algorithms in this release.
