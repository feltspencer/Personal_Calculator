# The Cow-culator — Interface and competitive audit (v1.29)

Audit basis: current v1.28 source modules and visual screenshots; v1.29 changes only the Functions overlay presentation. This is a usability and interface inventory, **not** a device-certified feature or mathematical accuracy audit. Priority = H (high), M (medium), L (low).

## Governing design rules

1. The active math object and its result get the largest area. Input keys and a single primary action come next.
2. Input symbols, workspace navigation, and computation operations should not be styled identically.
3. The essential action is always visible; advanced parameters, method selections, and export remain in disclosures.
4. Keep a stable numeric keypad and stable global navigation. Avoid hidden changes to arithmetic keys.
5. One mathematical input representation should provide both a faithful two-dimensional display and a reliably editable cursor source.
6. Never silently change a calculation when switching angle mode, exact/approximate mode, or entering/leaving offline mode.

## Workspace-by-workspace control inventory and recommendations

| Workspace | Controls visible in source | Strengths | Poor fits / excess | Proposed priority |
|---|---|---|---|---|
| Calculate | Cursor arrows, undo/redo, history, exact, scientific keypad, templates, More functions, expression transfer | Familiar fixed numeric keypad; direct input and result; formatted math display | Numeric keypad duplicates `x²`, `xʸ`, `√` already in Functions; dedicated format/shift/alpha modes compete with new menu; HISTORY is large; app title repeated. `x` is treated as a free symbol even when unset. | H: keep math display, digit keys, arithmetic and Enter. Move obscure operations to Functions. Add variable-entry/undefined-symbol explanation and a compact history control. |
| Functions drawer | 5 scientific + 5 algebra + 3 routing + 4 engineering/constant actions in v1.29 | Full inventory visible; non-shifting overlay; insertions separate from `→` navigation | Several buttons are routes, not insertable formulas; math templates currently insert text rather than full structured editing | H: introduce a searchable catalog with favorite functions after this release; keep categories visible; implement real derivative/integral templates before labeling these as insertions. |
| Graph | Plot/Functions/Table; Standard/Fit; graph mode; trace, zero, min/max, intersect, table; advanced window/sliders | Touch pan and pinch zoom, multi-function analysis | Separate analysis controls occur in multiple locations; many compact buttons compete with graph canvas; `STANDARD` ambiguous | H: large graph, compact trace toggle and Analyze sheet. A discoverable Reset view icon; points of interest tapped directly. |
| Functions / Y= | Save/return, function keypad, parameters, evaluate, function store | Shared reusable Y functions | Separate editing keypad and duplicate graph/table navigation; complicated distinction between edit and save | H: direct edit from Graph's expression list, use one Save/Done action, show visible function state. |
| Table | Generate, previous/next, table options, trace X, fit columns | Clear tabulated values, graph-linked data | Manual generation and previous/next may feel noninteractive; `Fit columns` not an everyday task | M: generate automatically after confirmed input; scroll values vertically; hide table layout options. |
| Matrix | A/B, dimensions, cell numeric keypad, row/column size, undo/redo, next, det/inverse/RREF/transpose/multiply/add/eigenvalues | Good dedicated cell input and common linear algebra operations | Dense operation grid, redundant arrows vs Next Cell; matrix editing still occupies most space even when viewing result | H: matrix grid dominates, Next Cell prominent. Move resize to a dimensions selector; group Operations in an action sheet; show full result. |
| Calculus | Select function, derivative, derivative at x, definite integral, simplify, roots, numerical advanced, symbolic advanced | Broad breadth across numeric and symbolic methods | Multiple derivative/integral options have similar labels but different semantics; result/method choices hard to scan | H: choose a single operation (Differentiate, Integrate, Limit, Solve); then show only essential inputs. Show exact/numerical and tolerance as results metadata or advanced options. |
| Differential equations | Function, initial value problem, adaptive advanced, phase view | Appropriate IVP workflow with advanced solver | Solver-method terminology overwhelms users if shown first | M: `Equation / Initial value / Interval / Solve` first. Tolerances, RK method, event settings under Advanced; phase plot as a result view. |
| Statistics | Data list(s), 1-variable stats, regression, sort | Supports core coursework | Regression and 1-variable results compete; Sort could mutate data unexpectedly | M: begin with data grid; `Analyze` choice for 1-variable versus paired data; show confirm for destructive sorting. |
| Engineering | Conversion, complex/phasor, constants/display, equations, engineering notation | Contextual category-based units with swap; engineering workflows | Mixed tasks in tall nested accordion; constants/display is partly formatting, which belongs in Settings; equation text fallback is technical | H: hub with Convert / Solve / Complex / Constants. Use coefficient grid; move global display prefs to Settings. |
| History | History, clear, back | Simple recall | Clearing is a dangerous primary action; redundant back button with global tabs | M: tap to reuse; use a menu/confirmation for Clear; remove redundant global back. |
| Settings | Angle, number format, precision, complex and exact controls, appearance, diagnostics | Global accessibility across tabs | Some settings are partly application diagnostics; too many precision and formatting choices in an undifferentiated view | M: groups for Math, Display, Graph, Data, Diagnostics. Distinguish global from per-workspace preferences. |
| Math tools hub | Matrix, Calculus, ODE, Statistics launchers | Reduces global tab count | No recent tools or clear search, tools listed equally | M: group Solve / Analyze / Data; recent tools near top, avoid two taps when returning to previous task. |

## Competitor comparison — documented workflows

- Casio ClassWiz fx-991CW: natural textbook input, clear dedicated apps, contextual catalog, engineering notation, equations, matrices; Cow-culator offers direct mobile graphing and multi-workspace transfer, but still has inconsistent editor experiences. Official: https://www.casio.com/us/scientific-calculators/product.FX-991CW/
- NumWorks: app-based navigation, exact and decimal answers, equation templates and graph trace analysis. Cow-culator has a promising top-level tab structure and deep mathematical breadth, but more on-screen controls and more nested panels. Official: https://www.numworks.com/calculator/apps/
- Desmos: graphs and expressions are first-class objects; point-of-interest interactions and draggable views require very little menu navigation. Cow-culator's pinch zoom is a strength, but roots/intersections and expression management still need closer integration. Official: https://help.desmos.com/hc/en-us/articles/4406040715149-Getting-Started-Desmos-Graphing-Calculator
- TI-Nspire CX II CAS: integrated graph, calculator, geometry, data and documents; mathematical objects travel through workspaces. Cow-culator supports several connected flows, but transfer is still secondary and data are not universally shareable. Official: https://education.ti.com/en/products/calculators/graphing-calculators/ti-nspire-cx-ii-cx-ii-cas

## Highest-value improvements

1. **Trustworthy mathematical editing**: unified structured editor; consistent cursor, template, undo and display in all input workspaces; prevent incomplete placeholders from evaluating.
2. **Reduce visible controls**: make the result and task the focus; one primary action and optional Advanced controls.
3. **Make actions honest**: insertion buttons insert; navigation buttons open; solvers solve; clear labels on each.
4. **Graph-first analysis**: tap trace/intersections; analysis drawer instead of duplicate toolbars.
5. **Reuse without friction**: functions, matrices, datasets, previous results should appear as selectable objects; confirmed transfers with destination preview.
6. **Error design**: `Undefined x` should offer `Define x`, `Graph expression`, or `Evaluate at x`, rather than a raw parser error; consistency online/offline.

## Recommended roadmap

- **v1.30 — Input and keypad coherence:** remove duplicated scientific controls from the main deck; make `More functions` an honest, discoverable catalog with favorites; improve undefined-variable prompts and accessible action labels.
- **v1.31 — Single mathematical editor:** unified rich-editing model for calculator, functions, calculus, equation solving; two-dimensional cursor movement, structural placeholders and robust selection.
- **v1.32 — Graph and table simplification:** larger plot, tap-to-analyze, direct function cards, integrated table view, fewer always-visible tools. Preserve pinch-to-zoom.
- **v1.33 — Math workspace redesign:** matrix result-first operations, guided calculus/ODE forms, statistics data-first workflow; confirm destructive operations.
- **v1.34 — Engineering and global consistency:** dedicated solver, converter and complex flows; settings grouped; shared outputs with units and uncertainty where appropriate.
- **v1.35 — Reliability release:** expanded numerical, algebraic and offline regression; browser and iOS Safari visual checks at several screen sizes; CPU performance; accessibility and storage persistence.

### Release verification standard

- All previous 201 JS + 6 symbolic cases remain green, with additional targeted tests for each changed operation.
- Automated real Chromium interaction tests run both with inline source and HTTP URL in GitHub Actions; collect screenshots.
- Manual iPhone Safari testing checks orientation, safe areas, keyboard appearance, scrolling/overlays, data retention, and service-worker update.
- No new version-suffixed source filenames; each patch contains only modified/new files and migration instructions.

## Assessment limitations

These are recommendations from visible source structure, user screenshots, and official competitor descriptions. They are not a claim that every old button was clicked in production or that each competitor was experimentally benchmarked side-by-side. Device behavior and mathematical accuracy remain separate verification targets.
