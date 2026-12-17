# The Cow-culator v1.27

Cumulative release covering the planned v1.23–v1.27 interface and reliability cycle. Upgrade directly from **v1.22**; do not install intermediate versions.

## Changes

- **v1.23 — Keypad simplification:** optional contextual function controls (Scientific, Algebra, Calculus, Engineering). The numeric keypad and existing math-template keys stay in their established positions. To conserve space, the contextual controls are collapsed by default.
- **v1.24 — Expression handoff and editor:** replaced the older “Use expression in…” menu handlers. A calculator expression may now be validated, saved into an existing or empty Y-slot, and sent to Graph, Table, or Calculus. Existing saved functions are not overwritten. The existing structured template editor is preserved; this release does **not** provide a completely new two-dimensional expression engine.
- **v1.25 — Engineering:** new category / amount / from / to unit picker with swap. Converts using the local dimensional-analysis engine, including offline. Advanced expression conversion is retained under an expandable section. Added an editable 2–4 equation coefficient grid over the existing linear solver.
- **v1.26 — Interface and regression:** compact layout constraints and 201 original JavaScript math assertions + 6 symbolic assertions repeated; an additional 214 unit conversion round-trip checks passed.
- **v1.27 — Offline/cache:** versioned asset URLs and service-worker revision, local-asset diagnostics in Settings. This is an incremental reliability improvement, not a completed automated browser or performance benchmark.

## New unit converter

Open **Engineering → Unit conversion**. Select unit type (e.g. Length), enter an Amount, select From and To units, and use ⇄ to reverse the direction. The result updates on each change. Temperature with offsets is intentionally not included because the current dimensional engine handles multiplicative conversions only. Use Advanced expression converter for compound unit expressions.

## “Use expression in…”

On Calculate, enter an expression that depends on x (e.g. `x^2+1`), open **Use expression in…**, then tap Graph, Table or Calculus. It saves to a matching Y-slot or the first empty one; if all six slots are occupied, the user receives an explicit error. Existing functions are never silently replaced. The expression editor's mathematical validation applies to handoffs as well. Calculus selects the transferred slot.

## GitHub deployment

Upload the **PATCH** ZIP contents to the root of the v1.22 GitHub Pages repository. Replace existing files with identical names and add the new `experience.js`. Do not create version-numbered copies or remove other source files. Commit changes together. After Pages publishes, close/reopen the installed application; if old assets persist, use the app's cache repair page. The footer should say **The Cow-culator · v1.27**.

If you are not certain that v1.22 is correctly deployed, use the **FULL** package instead, preserving existing localStorage data on your phone. Keep your previous ZIP or Git commit available for rollback.

## Verification limits

The original JavaScript (201) and symbolic (6) mathematical checks pass; the unit pair round-trip checks pass (214). Static JavaScript/inline syntax, local file references, duplicate IDs, and ZIP integrity were checked. **A live app browser smoke test and physical iPhone test could not be completed in this environment**, so the new UI behavior must be verified on-device before calling the release stable. For a complete log see `TEST-REPORT.md`.
