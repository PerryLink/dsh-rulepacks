# `pack-cn-archive` (v2027.1.0)

Pure declarative rule pack for Chinese administrative & enterprise archival register checks and general electronic archival metadata checks (`DA/T 70—2018`), built on `rulepack-spec v0.1` and `rulepack-eval/1`.

## Scope & Boundaries

- **15 deterministic rules (`AR-001`–`AR-015`)**: Covers register completeness, archival number uniqueness, item-number continuity, date/year consistency, transfer-period hints, and `DA/T 70—2018` metadata/manifest integrity.
- **Two-tier copyright discipline**:
  - Statutory/regulatory sources (`《档案法》`、`《实施条例》`772号令、国家档案局令第8/10号) use `public_domain`.
  - Industry standards (`DA/T 22—2015`, `DA/T 70—2018`) strictly use `metadata_only` (zero verbatim standard text; clause anchors and author-written paraphrases only).
- **Honest degradation**: Binary-dependent rules (`AR-009`, `AR-010`, `AR-014`) declare `requiredCapabilities` (`hash_sha256`, `ofd_parse`, `signature_verify`, `av_scan`, `pdf_metadata`) and MUST output `SKIPPED_UNSUPPORTED` on text-only hosts.
- **Advisory only**: `executable: false`, `evalContract.advisoryOnly: true`. Does not replace institutional retention schedules or official archival acceptance.
