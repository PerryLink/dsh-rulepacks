import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateBlindTest } from '../scripts/eval-fpr.mjs'

test('passes when false positive rate is strictly below 15% and honest degradation is 100%', () => {
  const report = evaluateBlindTest({
    packId: 'pack-cn-archive',
    version: '2027.1.0',
    synthetic: true,
    cases: [
      { caseId: 'C1', expected: 'defect', predicted: 'defect' },
      { caseId: 'C2', expected: 'defect', predicted: 'defect' },
      { caseId: 'C3', expected: 'clean', predicted: 'clean' },
      { caseId: 'C4', expected: 'clean', predicted: 'clean' },
      { caseId: 'C5', expected: 'clean', predicted: 'clean' },
      { caseId: 'C6', expected: 'clean', predicted: 'clean' },
      { caseId: 'C7', expected: 'clean', predicted: 'clean' },
      { caseId: 'C8', expected: 'clean', predicted: 'clean' },
      { caseId: 'C9', expected: 'clean', predicted: 'clean' },
      { caseId: 'C10', expected: 'clean', predicted: 'defect' }, // 1/8 = 12.5% < 15%
      { caseId: 'C11', expected: 'skip_unsupported', predicted: 'skip_unsupported' },
    ],
  })

  assert.equal(report.gatePassed, true)
  assert.equal(report.falsePositiveRate, 0.125)
  assert.equal(report.honestDegradationAccuracy, 1)
  assert.equal(report.silentPassCount, 0)
})

test('fails gate when false positive rate reaches or exceeds 15%', () => {
  const report = evaluateBlindTest({
    packId: 'pack-cn-nsfc-form',
    version: '2027.1.0',
    synthetic: true,
    cases: [
      { caseId: 'C1', expected: 'clean', predicted: 'defect' },
      { caseId: 'C2', expected: 'clean', predicted: 'clean' },
      { caseId: 'C3', expected: 'clean', predicted: 'clean' },
      { caseId: 'C4', expected: 'clean', predicted: 'clean' },
    ],
  })

  assert.equal(report.gatePassed, false)
  assert.equal(report.falsePositiveRate, 0.25)
})

test('fails gate on silent-pass coercion of skip_unsupported', () => {
  const report = evaluateBlindTest({
    packId: 'pack-cn-archive',
    version: '2027.1.0',
    synthetic: true,
    cases: [
      { caseId: 'C1', expected: 'clean', predicted: 'clean' },
      { caseId: 'C2', expected: 'skip_unsupported', predicted: 'clean' },
    ],
  })

  assert.equal(report.gatePassed, false)
  assert.equal(report.silentPassCount, 1)
  assert.equal(report.honestDegradationAccuracy, 0)
})
