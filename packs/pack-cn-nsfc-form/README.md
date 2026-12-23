# `pack-cn-nsfc-form` (v2027.1.0)

Pure declarative form-check rule pack for National Natural Science Foundation of China (NSFC) grant application drafts, built on `rulepack-spec v0.1` and `rulepack-eval/1`.

## Scope & Boundaries

- **Pure data, zero code**: `executable: false`, `containsClassifiedMaterial: false`, `evalContract.advisoryOnly: true`.
- **Two-tier copyright discipline**: Anchored exclusively on public-domain statutory/guideline sources (`《国家自然科学基金条例》`国务院令第796号、`《2026 年度国家自然科学基金项目指南·申请规定》`), never redistributing copyrighted GB/T, DA/T, or ISO full texts.
- **Literal diff & anchors only**: Outputs objective literal differences and clause anchors (`NF-001`–`NF-015`). Does **not** make legal, academic-integrity, or eligibility determinations.
- **Honest degradation**:
  - Institution-specific thresholds (page/char limits, rosters, secret-term lists) ship empty and record `skipped` when unconfigured.
  - Binary metadata rules (`NF-005`–`NF-008`) declare `requiredCapabilities: ["docx_properties"]` and MUST degrade to `SKIPPED_UNSUPPORTED` on text-only hosts.
- **Synthetic fixtures only**: All samples under `fixtures/` are explicitly marked `"synthetic": true` and contain zero real applicant PII.
