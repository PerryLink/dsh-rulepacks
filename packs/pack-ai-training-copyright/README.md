# `pack-ai-training-copyright` (v2027.1.0)

Pure declarative rule pack for AI training dataset provenance, license-conflict screening, personality-rights gating, and cross-jurisdiction (`CN` / `EU`) compliance checklists, built on `rulepack-spec v0.1` and `rulepack-eval/1`.

## Scope & Boundaries

- **Deterministic dataset & Data-BOM checks (`AI-CR-001`+)**: Covers missing SPDX/license declarations, license-laundering heuristics, `CC-BY-NC` commercial-use blocks, ShareAlike/Copyleft contamination in mixed Data-BOMs, OpenRAIL-M Appendix A propagation, PRC statutory TDM absence notice (`《著作权法》` 第 24 条), personality/biometric consent (`《民法典》` 第 1023 条), synthetic-data teacher ToS checks, `GB 45438—2025` synthetic content labeling, `TC260-003` sampling/illegal-rate thresholds, and EU AI Act Art. 53(1)(d) training-data summary notices.
- **Two-tier copyright discipline**:
  - Statutory/regulatory sources (`《著作权法》`2020 修正、`《民法典》`、`《生成式人工智能服务管理暂行办法》`、EU AI Act) use `public_domain`.
  - Technical standards/specifications (`GB 45438—2025`, `TC260-003`) strictly use `metadata_only` (zero verbatim standard text; clause anchors and author-written paraphrases only).
- **Advisory only**: `executable: false`, `evalContract.advisoryOnly: true`. Does not constitute formal legal advice; PRC Copyright Law has no broad statutory TDM exception for commercial model training.
