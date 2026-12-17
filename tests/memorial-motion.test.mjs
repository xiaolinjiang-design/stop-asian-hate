import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mobileMemorialPhase } from '../src/lib/memorialMotion.js'

test('Jacky appears before the introduction leaves, and the row finishes lifting before the next portrait', () => {
  const phase = distance => mobileMemorialPhase(distance, 500, 600)
  assert.equal(phase(600).liftProgress, 0)
  assert.equal(phase(775).liftProgress, 0)
  assert.equal(phase(925).liftProgress, .5)
  assert.equal(phase(1075).liftProgress, 1)
  assert.equal(phase(1075).portraitStart, 1250)
  assert.ok(1075 < phase(1075).portraitStart)
  // Scrolling back restores the same intermediate position without a stuck exit state.
  assert.equal(phase(925).liftProgress, .5)
  assert.equal(phase(600).liftProgress, 0)
})
