# `pack-cn-sensitive-dlp` (v2027.1.0)

Pure declarative rule pack for local Chinese sensitive-data self-inspection and pre-flight redaction screening, built on `rulepack-spec v0.1` and `rulepack-eval/1`.

## Scope & Boundaries

- **Deterministic local screening (`DLP-001`+)**: Covers suspected state-secret marker hard blocks (`《保守国家秘密法》`), PRC resident ID (GB 11643 check digit), bank card (Luhn), mobile phone, USCC (GB 32100 Mod 31), high-entropy API secrets/keys, database connection strings with credentials, contextual Chinese names, undisclosed M&A/financial co-occurrence, and OOXML/DOCX metadata & revision-trace checks.
- **Two-tier copyright discipline**:
  - Statutory sources (`《保守国家秘密法》`、`《个人信息保护法》`、`《数据安全法》`) use `public_domain`.
  - National/industry standards (`GB/T 35273—2020`, etc.) strictly use `metadata_only` (zero verbatim standard text; clause anchors and author-written paraphrases only).
- **Honest degradation**: OOXML-dependent rules (`DLP-010`, `DLP-011`) declare `requiredCapabilities: ["docx_properties"]` and MUST output `SKIPPED_UNSUPPORTED` when executed on plain-text-only hosts.
- **Advisory only**: `executable: false`, `evalContract.advisoryOnly: true`. Not a classified-information compliance or declassification tool. If suspected state-secret markers appear, disconnect immediately and report to your organization's secrecy office.
