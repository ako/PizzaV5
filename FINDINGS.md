# Findings

Surprises, and how each was verified. Newest last.

## 2026-12-31 — Bootstrap

- **Quality baseline of the blank project**: 93.3/100 (Security 96, Quality 88, Architecture 99,
  Performance 100, Naming 99, Design 70). Lint 27 findings (0 errors, 11 warnings, 16 info), all in
  Atlas/marketplace modules. `mx check`: 0 errors, 16 warnings. Recorded in `verify-baseline/`.
- **The binding specification repository is not available to this build.** Only the public story page
  and the prototype were used. Seed data the stories reference but neither source defines is invented,
  and listed in `RUN/delivery-notes.md`.
- **`illustrations/no-results.png` is a 404 on the prototype site**; the prototype itself shows an
  "IMAGE_PENDING" placeholder there. We do the same.
