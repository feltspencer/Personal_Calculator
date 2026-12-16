# CalcLab 1.8 — stable source paths

Baseline: the supplied 1.7 repository. Upload all files in the patch to the repository root, replacing matching names. Delete the old paths listed in RELEASE-MANIFEST.json in the same commit if possible. Keep all other files. Wait for GitHub Pages to deploy; use repair.html if the app is stale. Do not clear site data.

This migration preserves script order, CSS order, mathematical logic and localStorage keys. Modules with different responsibilities remain separate. Future updates must use these stable paths.
