import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stats } from '../src/profile.js'

test('Pooled percentiles use nearest rank and count long frames separately from skipped slots', () => {
  const values = [33.3, ...Array(94).fill(6.9), 13.9, 13.9, 13.9, 13.9, 20.8]
  const result = stats(values, 1000 / 144)
  assert.equal(result.frames, 100)
  assert.equal(result.p95, 13.9)
  assert.equal(result.p99, 20.8)
  assert.equal(result.overBudget, 2)
  assert.equal(result.estimatedMissedRefreshes, 10)
  assert.equal(result.estimatedMissed60HzSlots, 1)
  assert.equal(result.intervalsMs[6.9], 94)
})
