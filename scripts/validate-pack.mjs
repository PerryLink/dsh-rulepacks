#!/usr/bin/env node
// Zero-dependency static validator for rulepack-spec v0.1 (RF-008 ~ RF-010 + checksums).
// Usage: node scripts/validate-pack.mjs packs/pack-cn-nsfc-form
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FORBIDDEN_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.py', '.sh', '.ps1', '.bat', '.cmd', '.exe']);
const ALLOWED_CAPS = new Set([
  'pdf_metadata',
  'ofd_parse',
  'hash_sha256',
  'signature_verify',
  'av_scan',
  'docx_properties',
]);
const ALLOWED_COND_KEYS = new Set(['paramEq', 'paramIn', 'allOf', 'anyOf', 'not']);

/**
 * Static ReDoS lint (RF-012): validates regex syntax and rejects classic
 * catastrophic-backtracking constructs (nested quantifiers, quantified
 * identical alternations, quantified backreferences).
 * @param {string} pattern
 * @returns {string[]} list of violation reasons (empty if safe)
 */
export function checkRegexReDoS(pattern) {
  const issues = [];
  if (typeof pattern !== 'string' || pattern.length === 0) {
    issues.push('regex pattern must be a non-empty string');
    return issues;
  }
  try {
    // eslint-disable-next-line no-new
    new RegExp(pattern, 'u');
  } catch (err) {
    issues.push(`invalid regex syntax: ${err instanceof Error ? err.message : String(err)}`);
    return issues;
  }

  // Strip escaped characters and character classes to inspect group/quantifier structure
  let stripped = '';
  let inClass = false;
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === '\\') {
      i += 1;
      stripped += 'a';
      continue;
    }
    if (ch === '[' && !inClass) {
      inClass = true;
      stripped += 'a';
      continue;
    }
    if (ch === ']' && inClass) {
      inClass = false;
      continue;
    }
    if (!inClass) stripped += ch;
  }

  // 1. Nested quantifiers: a group containing +, *, or {m,} followed by +, *, or {m,}
  const stack = [];
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (ch === '(') {
      stack.push({ start: i, hasInnerQuantifier: false });
    } else if (ch === ')' && stack.length > 0) {
      const group = stack.pop();
      const after = stripped.slice(i + 1);
      const outerQuant = /^(?:[+*]|\{\d+,\d*\})/.test(after);
      if (group.hasInnerQuantifier && outerQuant) {
        issues.push('nested quantifier detected (catastrophic backtracking / ReDoS risk)');
      }
      if (stack.length > 0 && (group.hasInnerQuantifier || outerQuant)) {
        stack[stack.length - 1].hasInnerQuantifier = true;
      }
      // 2. Quantified duplicate alternation inside a simple group e.g. (a|a)+
      if (outerQuant) {
        const inner = stripped.slice(group.start + 1, i).replace(/^\?(?::|<=|<!|=|!)/, '');
        if (!inner.includes('(') && inner.includes('|')) {
          const alts = inner.split('|');
          if (new Set(alts).size < alts.length) {
            issues.push('quantified duplicate alternation detected (ReDoS risk)');
          }
        }
      }
    } else if (stack.length > 0) {
      if (ch === '+' || ch === '*') {
        stack[stack.length - 1].hasInnerQuantifier = true;
      } else if (ch === '{') {
        const rest = stripped.slice(i);
        if (/^\{\d+,\d*\}/.test(rest)) {
          stack[stack.length - 1].hasInnerQuantifier = true;
        }
      }
    }
  }

  // 3. Quantified backreference e.g. (\w+)\1+
  if (/\\[1-9](?:[+*]|\{\d+,\d*\})/.test(pattern)) {
    issues.push('quantified backreference detected (ReDoS risk)');
  }

  return issues;
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function validateCondition(cond, ruleId, errors) {
  if (typeof cond !== 'object' || cond === null || Array.isArray(cond)) {
    errors.push(`[RF-009] ${ruleId}: exceptionLogic must be a structured object, not a string or array`);
    return;
  }
  const keys = Object.keys(cond);
  if (keys.length !== 1 || !ALLOWED_COND_KEYS.has(keys[0])) {
    errors.push(`[RF-009] ${ruleId}: invalid exceptionLogic operator (${keys.join(',')})`);
    return;
  }
  const op = keys[0];
  if (op === 'allOf' || op === 'anyOf') {
    if (!Array.isArray(cond[op]) || cond[op].length === 0) {
      errors.push(`[RF-009] ${ruleId}: ${op} must be a non-empty array`);
    } else {
      for (const child of cond[op]) validateCondition(child, ruleId, errors);
    }
  } else if (op === 'not') {
    validateCondition(cond.not, ruleId, errors);
  } else if (op === 'paramEq') {
    if (typeof cond.paramEq?.key !== 'string' || !('value' in cond.paramEq)) {
      errors.push(`[RF-009] ${ruleId}: paramEq requires key and value`);
    }
  } else if (op === 'paramIn') {
    if (typeof cond.paramIn?.key !== 'string' || !Array.isArray(cond.paramIn?.values)) {
      errors.push(`[RF-009] ${ruleId}: paramIn requires key and values[]`);
    }
  }
}

function main() {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: node scripts/validate-pack.mjs <pack-dir>');
    process.exit(1);
  }
  const packDir = path.resolve(target);
  const errors = [];
  const warnings = [];

  // RF-008: zero executable files inside pack
  for (const f of walkFiles(packDir)) {
    const ext = path.extname(f).toLowerCase();
    if (FORBIDDEN_EXTS.has(ext)) {
      errors.push(`[RF-008] executable file forbidden in rule pack: ${path.relative(packDir, f)}`);
    }
  }

  const manifestPath = path.join(packDir, 'pack.manifest.json');
  const sourcesPath = path.join(packDir, 'sources', 'sources.json');
  const rulesPath = path.join(packDir, 'rules', 'core.json');

  for (const req of [manifestPath, sourcesPath, rulesPath]) {
    if (!fs.existsSync(req)) errors.push(`missing required file: ${path.relative(packDir, req)}`);
  }
  if (errors.length) {
    console.error('FAIL:\n' + errors.map((e) => '  - ' + e).join('\n'));
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.schema !== 'rulepack-manifest/0.1') errors.push('manifest.schema must be rulepack-manifest/0.1');
  if (manifest.executable !== false) errors.push('[RF-008] manifest.executable must be false');
  if (manifest.containsClassifiedMaterial !== false) errors.push('manifest.containsClassifiedMaterial must be false');

  // Verify declared SHA-256 checksums if present
  if (manifest.checksums && typeof manifest.checksums === 'object') {
    for (const [rel, expected] of Object.entries(manifest.checksums)) {
      const abs = path.join(packDir, rel);
      if (!fs.existsSync(abs)) {
        errors.push(`checksum target missing: ${rel}`);
      } else {
        const actual = 'sha256:' + crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
        if (actual !== expected) errors.push(`checksum mismatch for ${rel}: expected=${expected}, actual=${actual}`);
      }
    }
  }

  // Optional rulepack-eval/1 evalContract validation
  if (manifest.evalContract !== undefined) {
    const ec = manifest.evalContract;
    const allowedGrading = new Set(['deterministic_diff', 'hybrid_human_review']);
    const allowedExceptions = new Set(['NO_TESTS_FOUND', 'TOOL_MISSING', 'TIMEOUT', 'SKIPPED_UNSUPPORTED', 'CONFIG_MISSING']);
    if (!ec || typeof ec !== 'object' || Array.isArray(ec)) {
      errors.push('[RF-011] manifest.evalContract must be an object');
    } else {
      if (ec.schema !== 'rulepack-eval/1') errors.push('[RF-011] evalContract.schema must be "rulepack-eval/1"');
      if (ec.advisoryOnly !== true) errors.push('[RF-011] evalContract.advisoryOnly must be true');
      if (typeof ec.inputSchemaRef !== 'string' || !ec.inputSchemaRef) errors.push('[RF-011] evalContract.inputSchemaRef required');
      if (typeof ec.outputSchemaRef !== 'string' || !ec.outputSchemaRef) errors.push('[RF-011] evalContract.outputSchemaRef required');
      if (!allowedGrading.has(ec.gradingMode)) errors.push(`[RF-011] invalid evalContract.gradingMode: ${ec.gradingMode}`);
      if (!Number.isInteger(ec.maxRecommendedAttempts) || ec.maxRecommendedAttempts < 1 || ec.maxRecommendedAttempts > 5) {
        errors.push('[RF-011] evalContract.maxRecommendedAttempts must be an integer 1..5');
      }
      if (typeof ec.fixtureSuiteRef !== 'string' || !fs.existsSync(path.join(packDir, ec.fixtureSuiteRef))) {
        errors.push(`[RF-011] evalContract.fixtureSuiteRef path missing: ${ec.fixtureSuiteRef}`);
      }
      if (!Array.isArray(ec.exceptionCodes) || ec.exceptionCodes.length === 0) {
        errors.push('[RF-011] evalContract.exceptionCodes must be a non-empty array');
      } else {
        for (const code of ec.exceptionCodes) {
          if (!allowedExceptions.has(code)) errors.push(`[RF-011] unsupported evalContract.exceptionCode: ${code}`);
        }
      }
    }
  }

  const sourcesDoc = JSON.parse(fs.readFileSync(sourcesPath, 'utf8'));
  const sourceMap = new Map();
  const now = Date.now();
  for (const s of sourcesDoc.sources || []) {
    if (s.copyrightTier !== 'public_domain' && s.copyrightTier !== 'metadata_only') {
      errors.push(`[RF-008] ${s.sourceId}: invalid copyrightTier ${JSON.stringify(s.copyrightTier)}`);
    }
    if (['recommended_gb', 'industry_standard'].includes(s.docType) && s.copyrightTier !== 'metadata_only') {
      errors.push(`[RF-008] ${s.sourceId}: ${s.docType} must use copyrightTier="metadata_only"`);
    }
    if (s.lastVerifiedAt && s.reviewCycleDays) {
      const ageDays = (now - Date.parse(s.lastVerifiedAt)) / 86400000;
      if (ageDays > s.reviewCycleDays) {
        warnings.push(`[RF-010] ${s.sourceId}: review overdue (${Math.floor(ageDays)}d > ${s.reviewCycleDays}d)`);
      }
    }
    sourceMap.set(s.sourceId, s);
  }

  const rulesDoc = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
  const seenIds = new Set();
  for (const r of rulesDoc.rules || []) {
    if (seenIds.has(r.id)) errors.push(`[RF-001] duplicate rule id: ${r.id}`);
    seenIds.add(r.id);

    // Severity ceiling discipline
    if (r.basis?.kind === 'derived-from-principle' && r.severity === 'error') {
      errors.push(`[RF-005] ${r.id}: derived-from-principle cannot exceed warn`);
    }
    if (r.basis?.kind === 'institutional-configuration' && r.severity !== 'info') {
      errors.push(`[RF-005] ${r.id}: institutional-configuration cannot exceed info`);
    }

    // RF-008 copyrightTier <-> excerpt/paraphrase linkage
    const src = sourceMap.get(r.basis?.sourceId);
    if (!src) {
      errors.push(`[RF-002] ${r.id}: unknown sourceId ${r.basis?.sourceId}`);
    } else if (src.copyrightTier === 'metadata_only') {
      if (r.basis.excerpt && r.basis.excerpt.length > 0) {
        errors.push(`[RF-008] ${r.id}: metadata_only source forbids verbatim excerpt`);
      }
      if (!r.basis.paraphrase || r.basis.paraphrase.length < 6) {
        errors.push(`[RF-008] ${r.id}: metadata_only source requires author-written paraphrase`);
      }
    } else if (src.copyrightTier === 'public_domain') {
      if (!r.basis.excerpt || r.basis.excerpt.length < 8) {
        errors.push(`[RF-003] ${r.id}: public_domain source requires verbatim excerpt (>=8 chars)`);
      }
    }

    // RF-009 structured exceptionLogic
    if (r.exceptionLogic !== undefined) validateCondition(r.exceptionLogic, r.id, errors);

    // RF-010 requiredCapabilities enum
    for (const cap of r.requiredCapabilities || []) {
      if (!ALLOWED_CAPS.has(cap)) errors.push(`[RF-010] ${r.id}: unknown capability ${cap}`);
    }

    // RF-012 static ReDoS lint on declared regex patterns
    const candidatePatterns = [];
    if (typeof r.pattern === 'string') candidatePatterns.push(r.pattern);
    if (typeof r.params?.pattern === 'string') candidatePatterns.push(r.params.pattern);
    if (Array.isArray(r.params?.patterns)) {
      for (const p of r.params.patterns) {
        if (typeof p === 'string') candidatePatterns.push(p);
      }
    }
    for (const pat of candidatePatterns) {
      for (const reason of checkRegexReDoS(pat)) {
        errors.push(`[RF-012] ${r.id}: ${reason} (pattern=${JSON.stringify(pat)})`);
      }
    }
  }

  // Fixtures presence check
  for (const sub of ['positive', 'negative', 'exceptions']) {
    const dir = path.join(packDir, 'fixtures', sub);
    if (!fs.existsSync(dir) || fs.readdirSync(dir).length === 0) {
      errors.push(`missing fixtures/${sub} sample(s)`);
    }
  }

  if (warnings.length) console.warn('WARN:\n' + warnings.map((w) => '  - ' + w).join('\n'));
  if (errors.length) {
    console.error('FAIL:\n' + errors.map((e) => '  - ' + e).join('\n'));
    process.exit(1);
  }
  console.log(`OK ${manifest.packId}@${manifest.version}: ${seenIds.size} rules, ${sourceMap.size} sources, 0 errors, ${warnings.length} warnings`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
