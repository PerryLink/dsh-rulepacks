#!/usr/bin/env node
/**
 * Q3 Blind-Test False-Positive-Rate (<15% Gate) & Honest-Degradation Evaluator
 * for `dsh-rulepacks` (`pack-cn-nsfc-form`, `pack-cn-archive`, etc.).
 *
 * Input JSON format:
 * {
 *   "packId": "pack-cn-archive",
 *   "version": "2027.1.0",
 *   "synthetic": true,
 *   "cases": [
 *     {
 *       "caseId": "CASE-001",
 *       "expected": "defect | clean | skip_unsupported | skip_exception | config_missing",
 *       "predicted": "defect | clean | skip_unsupported | skip_exception | config_missing"
 *     }
 *   ]
 * }
 *
 * Usage:
 *   node scripts/eval-fpr.mjs <blind-test-results.json> [--max-fpr 0.15]
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const DEGRADED_STATES = new Set(['skip_unsupported', 'skip_exception', 'config_missing'])

export function evaluateBlindTest(doc, { maxFpr = 0.15 } = {}) {
  const cases = Array.isArray(doc?.cases) ? doc.cases : []
  let tp = 0
  let fp = 0
  let tn = 0
  let fn = 0
  let degradationTotal = 0
  let degradationCorrect = 0
  let silentPassCount = 0

  for (const c of cases) {
    const exp = c.expected
    const pred = c.predicted
    if (DEGRADED_STATES.has(exp)) {
      degradationTotal += 1
      if (pred === exp) {
        degradationCorrect += 1
      } else if (pred === 'clean') {
        silentPassCount += 1
      }
      continue
    }
    if (exp === 'defect' && pred === 'defect') tp += 1
    else if (exp === 'clean' && pred === 'defect') fp += 1
    else if (exp === 'clean' && pred === 'clean') tn += 1
    else if (exp === 'defect' && pred === 'clean') fn += 1
  }

  const ratio = (num, den) => (den === 0 ? null : Number((num / den).toFixed(4)))
  const falsePositiveRate = ratio(fp, fp + tn)
  const precision = ratio(tp, tp + fp)
  const recall = ratio(tp, tp + fn)
  const honestDegradationAccuracy = ratio(degradationCorrect, degradationTotal)

  const fprPass = falsePositiveRate === null ? true : falsePositiveRate < maxFpr
  const degradationPass = silentPassCount === 0 && (honestDegradationAccuracy === null || honestDegradationAccuracy === 1)

  return {
    packId: doc?.packId ?? 'unknown',
    version: doc?.version ?? 'unknown',
    synthetic: Boolean(doc?.synthetic),
    totalCases: cases.length,
    confusion: { tp, fp, tn, fn },
    precision,
    recall,
    falsePositiveRate,
    maxFprThreshold: maxFpr,
    honestDegradationAccuracy,
    silentPassCount,
    gatePassed: fprPass && degradationPass,
  }
}

function main() {
  const args = process.argv.slice(2)
  const inputPath = args.find((a) => !a.startsWith('-'))
  const maxFprIdx = args.indexOf('--max-fpr')
  const maxFpr = maxFprIdx >= 0 ? Number(args[maxFprIdx + 1]) : 0.15

  if (!inputPath || !Number.isFinite(maxFpr)) {
    console.error('Usage: node scripts/eval-fpr.mjs <blind-test-results.json> [--max-fpr 0.15]')
    process.exit(2)
  }

  const doc = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'))
  const report = evaluateBlindTest(doc, { maxFpr })
  console.log(JSON.stringify(report, null, 2))
  process.exit(report.gatePassed ? 0 : 1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main()
}
