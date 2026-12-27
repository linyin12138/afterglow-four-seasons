# Afterglow audit and performance plan

Goal: find reproducible interaction defects and reduce CPU/drawing work without changing the scene, timing, controls, probabilities or music.
Architecture: retain Canvas 2D and the local-only folder. Capture the existing dist under work/audit-before-20261210; compare deterministic images and browser timing before/after. Fix only verified defects.
Tech: HTML, JavaScript, Canvas 2D, Node, Playwright/Edge.

- [x] Baseline: real browser frame costs, call counts, offline music; snapshot current runtime.
- [x] Audit: all model tests; browser interaction, mobile orientation/fullscreen, card/music, missing assets, cancellation races, graphics/background recovery and six-minute simulation.
- [x] Reproduce any findings in focused failing tests before changing runtime.
- [x] Optimize the measured hot path, prove exact pixels unchanged for representative states/projections, repeat identical timing conditions.
- [x] Independent review, regression pass, rebuild the same offline entry, verify production hashes unchanged, update local report. No deployment or DeepSeek notification.
