# The Cow-culator v1.27 — test report

| Test | Result |
|---|---|
| Original JS mathematical assertions (same suite as prior audits) | 201 / 201 passed |
| Original symbolic / local SymPy cases | 6 / 6 passed |
| Added unit-conversion round trips across categories | 214 / 214 passed |
| All JavaScript files parse (`node --check`) | Pass |
| Inline `<script>` syntax | Pass |
| Static local asset references | Pass (0 missing) |
| Duplicate HTML element IDs | None |
| Core numerical / symbolic engine source unchanged from v1.22 | Verified |
| Browser runtime / expression-transfer clicks | Not verified (browser navigation blocked / inline smoke timed out) |
| iPhone gesture and layout regression | Not verified |
| Offline cold install + service-worker update behavior | Not verified on device |
| Performance benchmarking | Not performed |

**Scope:** 207 results cover specified examples, not all supported math or UI workflows. The additional 214 checks perform forward-then-reverse conversion comparisons of multiplicative unit dimensions and therefore do not independently establish correctness of all physical conversion constants. Engine numerical code is unchanged from the v1.22 release. Verify the new UI on an actual iPhone before relying on it in coursework.

**Device smoke checklist:** Check the expression menu for `x^2+1` to Graph/Table/Calculus; when all six Y-slots are occupied check error feedback. Check 1 psi→Pa (6894.757293168) and ⇄, 10 inches→centimeters (25.4), different categories, blank amount, and offline behavior. Check the 2×2 system 2x+y=5 / x−y=1 gives x=2, y=1. Check graph pinch zoom, matrices, footer version, and saved data.
