import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { swipeIsOpen, swipeOffset } from '../src/shared/ui/swipeGesture';
test('swipe stays within action width and reveals only past halfway or a left fling', () => {
  assert.equal(swipeOffset(0, -200, 88), -88);
  assert.equal(swipeOffset(-88, 200, 88), 0);
  assert.equal(swipeOffset(-88, 40, 88), -48);
  assert.equal(swipeIsOpen(-30, 0, 88), false);
  assert.equal(swipeIsOpen(-60, 0, 88), true);
  assert.equal(swipeIsOpen(-10, -0.8, 88), true);
  assert.equal(swipeIsOpen(-70, 0.8, 88), false);
});
