# CalcLab 1.1 — Instrument UI Refactor

CalcLab is a static, installable personal calculator web app. Upload the **runtime files at the root** of your GitHub Pages repository: `index.html`, `ui11.css`, `ui11.js`, `offline-core.js`, `editor.js`, `core.js`, `advanced.js`, `enhancements.js`, `graph.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`.

## This release

- Shared editing primitive for calculator and function fields, followed by a fixed calculator face using actual screen height and safe-area padding; physical five-column keypad with bottom-right ENTER and no mandatory main-screen scrolling.
- Dedicated left/right editing controls, visible insertion caret, history and calculator settings as optional bottom sheets.
- Collapsed graph window/trace/inequality controls to maximize graph area.
- A shared six-function editor for graphing, function tables, calculus and ODEs. Its custom keyboard needs no native iOS keyboard.
- Real responsive HTML function-table columns, with a tap on an X value to trace it on the graph.
- Better accessibility through labeled buttons, strong focus outlines, live status messages and high contrast settings.
- Fixed startup errors in the v1.0 enhancement module (constant format reassignment); moved initialization targets before scripts.
- Offline fallback parser for elementary arithmetic, scientific functions and normal function plots. The **full Math.js engine still loads from a CDN when available** and is required for symbolic derivatives, matrices, complex arithmetic and parts of engineering tools. This is intentionally not represented as full offline support.
- Updated app shell service worker with network-first document fetches and a new cache version. Existing settings/functions continue using their older local-storage keys.

## Device install

1. Upload the runtime files to the root of your existing public GitHub repository and commit.
2. Check Settings → Pages and use `main` / `/ (root)`.
3. Visit `https://YOUR-USERNAME.github.io/calclab/` in iPhone Safari. Open the website while online once, then Add to Home Screen.
4. If the previous version remains, reopen in Safari and refresh; the service worker should fetch the newer build. If still stale, clear website data for that site, noting this also deletes stored functions/history.

## Known limitations

- This is **not a complete TI-84 emulator**, and browser iOS measurements must still be checked on a real device.
- Offline mode is limited. There is no embedded SymPy/NumPy/SciPy package and symbolic calculus remains online-library dependent.
- Legacy advanced workspaces use the native keyboard for numerical fields. The calculator and function-editor keypads avoid the native keyboard.
- The primary calculator does not scroll; complex workspaces can scroll if needed to keep controls readable.
- The graph engine can miss discontinuities or tangent roots and numerical routines require independent validation before engineering use.
- Published functions and user history stay in local browser storage; there is not yet backup/export.

## Testing

- `node --check` validates JavaScript syntax.
- `node test-core.js` checks a subset of mathematical core routines.
- `node test-offline.js` exercises the limited parser.
- `test_inline.py` is a headless Chromium interaction smoke test; it inlines static assets to run in restricted automation environments. It is **not a substitute for a full Safari test**.
