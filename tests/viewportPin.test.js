import test from 'node:test'
import assert from 'node:assert/strict'
import { bottomGap } from '../src/lib/viewportPin.js'

test('at rest the bar does not move', () => {
  assert.equal(bottomGap({ layoutHeight: 844, vvHeight: 844, vvOffsetTop: 0 }), 0)
})
test('huge stale gap is ignored so the bar can never be carried off screen', () => {
  assert.equal(bottomGap({ layoutHeight: 384, vvHeight: 844, vvOffsetTop: 0 }), 0)
})
test('small gap: bar moves down to the visible bottom', () => {
  assert.equal(bottomGap({ layoutHeight: 784, vvHeight: 844, vvOffsetTop: 0 }), 60)
})
test('layout viewport scrolled under the visual one: bar follows the visible bottom', () => {
  assert.equal(bottomGap({ layoutHeight: 844, vvHeight: 844, vvOffsetTop: 120 }), 120)
})
test('pinch zoom and bad numbers leave it alone', () => {
  assert.equal(bottomGap({ layoutHeight: 844, vvHeight: 400, vvOffsetTop: 0, scale: 2 }), 0)
  assert.equal(bottomGap({ layoutHeight: NaN, vvHeight: 844, vvOffsetTop: 0 }), 0)
})
