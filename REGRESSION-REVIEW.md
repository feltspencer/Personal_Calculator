# Cow-culator 2.0.1 regression review

Compared the supplied 1.22 ZIP against the generated 2.0 ZIP. The bottom navigation and original calculator undo/redo IDs were present in both HTML files. At a 390 × 844 Chromium viewport both original and 2.0 initialized the SVG navigation. Therefore the reported missing icons were not reproduced in a complete isolated local load; an incomplete/mixed deployment or Safari-specific layout/startup issue is plausible but not proven. No access to the user's actual deployed files or phone state was available.

| Finding | Origin | Repair |
|---|---|---|
| Bottom navigation depended on the design-system script running without error | Inherited design weakness | SVGs in HTML; startup checks and stable tab area |
| Redo was left of Undo; arrow glyphs relied on platform font rendering | Inherited | Undo left, Redo right; explicit SVGs; disable unavailable actions |
| Middle insertion moved the cursor to expression end; redo restored the wrong cursor | Reproduced in 1.22 and 2.0 | Preserve insertion cursor; restore exact history snapshots |
| Small-screen keypad overlapped footer; broad minimum button sizes worsened it | Reproduced in 2.0, also an inherited compact-screen limitation | Restrict generic sizing, independent workspace scrolling, fixed navigation allocation |
| Offline fallback treated the Math workspace HTML element as Math.js | Inherited named-global collision; reproduced without CDN | Check callable evaluate, not simply existence |
| New symbolic button lost its original class and aria-label | 2.0 | Restored both |
| New engineering panels could interact with the old accordion and initially expanded a long screen | 2.0 | Separate legacy accordion, collapse new panels initially |
| Release number could render before all scripts initialized | Inherited | Startup readiness checks and visible diagnostics |
| A successful HTTP response could contain a wrong-version asset; recovery page could itself be cached | 2.0 cache weakness | Per-asset checksums at install, live repair fetches, revision bump |
| Installer did not update release-manifest revision, could replace unrelated numeric text, and always redownloaded | 2.0 | Narrow revision changes and reuse existing vendor distribution |

## Verification scope

The new UI test uses a real Chromium rendering engine with the project's local HTML, CSS, classic scripts and ES modules inlined into an isolated document. LocalStorage is simulated, CDN unavailable by design, and there is no actual service-worker registration or Worker transport in this test. This is not a substitute for HTTPS deployment testing or Safari on iPhone. Network navigation remained blocked in the execution environment. Numerical workers and service worker code are tested separately with VM/mock primitives; native SymPy is tested independently. Full Math.js and Pyodide downloads remain unavailable here.

## Deployment

1. Back up calculator data (Settings > Backup and restore) if available and back up repository files.
2. Overlay the full 2.0.1 source tree at the SAME GitHub Pages path. Keep `.git` and any already-downloaded `vendor/math.min.js` and `vendor/MATHJS-LICENSE.txt`.
3. If using local Math.js, run `python3 tools/install-mathjs.py` in the project root. It reuses both existing vendor files when present; otherwise downloads the pinned distribution. It changes revision 2010 to 2011. Do not deploy the vendor config from one revision with HTML or service worker from another.
4. Commit/push all changed files together, including `asset-manifest.json`. Wait for GitHub Pages deployment to finish. Visit `repair.html` on the same site, Check Files, and check for missing/wrong-content entries. If the previous version persists, run Repair Cache & Reopen, then close all Safari and installed app sessions and reopen. Repair does not deliberately delete localStorage. Backups are still advisable.
5. Confirm v2.0.1 and startup checks passed in Settings; verify five bottom tabs, Undo/Redo, graph, functions, engineering, and offline mode on iPhone.
