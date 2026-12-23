# `pack-cn-tech-transfer` (v2027.1.0)

Pure declarative rule pack for Chinese technology transfer, licensing, co-development, and equity-empowerment contract clause screening, built on `rulepack-spec v0.1` and `rulepack-eval/1`.

## Scope & Boundaries

- **Archetypes & stances**: Supports `ASSIGNMENT`, `LICENSE`, `CO_DEV`, and `EQUITY_EMPOWERMENT`, with stance-aware checks for `INSTITUTE_LICENSOR` and `ENTERPRISE_LICENSEE`.
- **Deterministic clause checks (`TT-001`+)**: Covers Background/Foreground IP boundaries, improvement grant-back balance (`《民法典》` 第 875 条), anti-monopoly invalidity triggers (`《民法典》` 第 850 条), CNIPA register encumbrance verification, co-owned patent rules, service-invention inventor consent, non-commercial academic research carve-outs, license exclusivity clarity, sublicense rights, and patent-expiry fee adjustments.
- **Two-tier copyright discipline**: Statutory sources (`《民法典》`、`《促进科技成果转化法》`) use `public_domain`; non-statutory guides/standards (if referenced) use `metadata_only`.
- **Advisory only**: `executable: false`, `evalContract.advisoryOnly: true`. Highlights literal clause omissions and statutory anchors only; does not constitute formal legal or tax advice.
