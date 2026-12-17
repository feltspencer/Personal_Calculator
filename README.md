# The Cow-culator v1.28 — Main calculator interface repair

This is an incremental release from **v1.27**, not a replacement for earlier features. All existing user-storage keys and mathematical engine source files remain unchanged.

## Installation

1. Save a backup of the working v1.27 repository or Git commit.
2. Copy the modified files in `Cow-culator-v1.28-PATCH.zip` to the **same relative paths** in GitHub, replacing the files with matching names. Include the new `.github/workflows/browser-smoke.yml` and `tests/` files if you want automatic browser testing on GitHub.
3. Commit the changes. Wait for GitHub Pages to finish deploying and launch the app. Reload if the footer is still showing an older version.
4. Confirm the footer says `The Cow-culator · v1.28`, check the equation display, the function overlay, and an expression transfer.
5. If the app gets stuck on old cached code, use the existing `repair.html` recovery page and reload. Do not clear saved data unnecessarily.

## Changes

- `More functions` opens a modal sheet overlay above the keypad. It no longer pushes the display down or changes the keypad layout. Selecting a function inserts the token and closes the sheet.
- The mathematical preview is rendered as visible MathML. Fractions, roots, and exponents display structurally, and the raw expression remains available as a smaller editing source for nontrivial expressions.
- Undo and redo now use recognizably different vector icons, with preserved labels and edit-history handlers.
- The permanent template bar is hidden. Its two slot navigation controls appear only while an incomplete mathematical placeholder is present. Fraction/root/power insertion remains available via `More functions` > `Algebra`.
- `Use expression in…` now lives under `More functions`. Transfer no longer refuses to save and navigate simply because the external mathematics library is unavailable. Graph rendering itself still needs the supported graph math library.
- Footer, cache revision, and application metadata show v1.28.

## Scope

No new mathematical algorithms or navigation workspaces. Matrix, engineering, graph gestures, Settings, stored expressions, and offline engines are inherited unchanged from v1.27.

See `TEST-REPORT.md` and `BROWSER-TESTING.md`.
