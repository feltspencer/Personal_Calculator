# CalcLab 1.7 — Test report

**Baseline:** CalcLab 1.6. This release layers a new Functions library/editor over the existing shared function store and mathematical engine.

## Browser checks (Chromium, mobile emulation)
- 126 assertions passed across 375×667, 390×844 and 430×932 CSS-pixel viewports.
- No startup JavaScript exceptions or horizontal page overflow.
- Calculator arithmetic, graph plotting, tables, matrix UI and engineering unit calculation regressions passed.
- Function library displays six slots; visibility toggles update the stored state.
- Dedicated editor uses a 5×5 keypad with at least 44 CSS pixels of key height in tested viewports.
- Input never focuses a native text input in the editor.
- Cancel discards edits; Done saves; legacy function storage key remains compatible.
- Undo/redo, Home/End, numeric input, Functions/Symbols layers and incomplete-expression rejection passed.
- Updated function `x^2+1` evaluated as 5 at x=2 through Graph; Function Table output reflected the change.
- Parameters and saved-function evaluation controls remain accessible in a separate tools view.

## Mathematical regression suites (on the assembled 1.7 project)
- `test-core.js`: 10 assertions passed.
- `test-engine15.js`: 518 assertions passed.
- `test-foundation.js`: 340 assertions passed, plus reference vectors and randomized arithmetic.
- `test-offline.js`: 11 assertions passed.
- `test-editor.js`: 10 assertions passed.

## Release integration
- Service-worker install/activation simulation passed with 30 URLs precached.
- `repair.html` JavaScript syntax passed Node validation.
- Applying the 1.6 patch to 1.5.1, then the 1.7 patch, reconstructs the tested project byte-for-byte.
- The reconstructed project independently passed all 126 1.7 browser assertions.

## Limits and caveats
- iOS Safari and Home Screen PWA behavior have **not** been physically tested.
- The new mathematics display is an accessible MathML preview backed by a cursor-aware string; not yet a complete two-dimensional typesetting editor.
- Syntactic lint catches common problems but does not guarantee that all graph functions will evaluate for every input.
- Math.js and SymPy remain online dependencies on a first install; the offline fallback remains limited.
- No destructive data migration; the established `calclab-functions-v08` storage key remains in use.
