# Changelog

## 1.2.1 - 2026-12-02

- Fix: `--seed` is no longer forwarded to `hiapi-seedance-2-0-video`. The live `seedance-2.0` schema has no `seed` field and rejects unknown fields, so 1.2.0 runs with `--seed` ended in a rejected task. The workflow now stops before rendering with a clear message, and the handoff docs no longer list `--seed`.

## 1.2.0

- Make Agent Skills frontmatter specification-compliant.
- Narrow automatic routing to explicit realistic-footage requests.
- Add prompt-only, review-and-render, and direct-render modes.
- Add executable preflight and regression tests.
- Add optional validated handoff to `hiapi-seedance-2-0-video`.
- Make the realistic prompt and preflight layer model-agnostic.
- Require explicit executor selection for render modes and add generic model handoff packages.
- Add the TRACE capture framework and independently authored reference guides.
- Add a generic one-command installer.
