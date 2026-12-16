# CalcLab 1.8 migration checks

- All 29 supplied runtime files matched the 1.7 manifest SHA-256 hashes before migration.
- All standalone JavaScript files passed Node syntax checks after migration.
- Local HTML asset references resolve; no old renamed filenames remain in runtime text.
- Browser smoke tests were attempted but Chromium blocked local HTTP navigation (ERR_BLOCKED_BY_ADMINISTRATOR). No browser regression pass is claimed. Physical iPhone, offline activation, Math.js and SymPy remain unverified.
- No feature changes or code merging attempted.
