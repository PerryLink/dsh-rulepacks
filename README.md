# dsh-rulepacks (`rulepack-spec v0.1`)

> 独立可升级、可 Git PR 审阅的纯声明式合规核查规则包集合（Apache-2.0）。  
> **边界声明**：本仓库仅包含纯声明式规则数据与零依赖静态校验脚本，**不含任何运行时业务代码**，不作法律、医疗、海关或合规性定性结论；公开规则包**绝不打包分发受版权保护的推荐性国标（GB/T）、行业标准（DA/T）或 ISO 正文**；完全排除涉密与军工装备采购场景。

## 目录结构

```text
dsh-rulepacks/
├── spec/
│   ├── rulepack-manifest.schema.json   # rulepack-manifest/0.1 清单规范
│   ├── rulepack-sources.schema.json    # 两档版权分级与条目级效期规范
│   └── rulepack-rules.schema.json      # 结构化例外条件与能力依赖规范
├── scripts/
│   └── validate-pack.mjs               # 零依赖静态门禁（RF-008 ~ RF-010 + SHA-256 核验）
└── packs/
    ├── pack-cn-nsfc-form/              # P0 样板 #1：国自然基金申请书形式核查（国务院令第796号）
    ├── pack-cn-archive/                # P0 样板 #2：文书类电子档案归档核查（772号令 + DA/T 22 / DA/T 70）
    ├── pack-cn-sensitive-dlp/          # 敏感信息本地自检（12 条规则，含国家秘密标识硬阻断与 OOXML 旁路）
    ├── pack-cn-tech-transfer/          # 成果转化合同条款审阅（4 类合同路由 + 28 条规则 + 双立场）
    └── pack-ai-training-copyright/     # 训练数据版权合规清单（14 条规则，含 Data-BOM、TC260-003 与 EU AI Act）
```

## 快速校验

```bash
node scripts/update-checksums.mjs
npm run validate:all
node --test
```

## 门禁纪律（`RF-008` – `RF-010`）

1. **`RF-008`（版权两档分层 + 禁可执行文件）**：`sources.yaml` 仅允许 `public_domain` 或 `metadata_only`；`metadata_only` 严禁填入正文 `excerpt`，须改填自主编写的 `paraphrase`；扫描整个规则包目录，发现任何 `.js/.mjs/.cjs/.ts/.py/.sh/.ps1/.bat` 文件直接报错拦截。
2. **`RF-009`（结构化例外条件）**：`exceptionLogic` 仅允许结构化对象（`paramEq` / `paramIn` / `allOf` / `anyOf` / `not`），严禁字符串表达式，保证 `executable: false` 名副其实。
3. **`RF-010`（能力声明与效期巡检）**：非纯文本核查项必须显式声明 `requiredCapabilities`（宿主缺能力时诚实输出 `SKIPPED_UNSUPPORTED`）；按 `sources.yaml` 条目级 `lastVerifiedAt + reviewCycleDays` 自动预警过期来源。
