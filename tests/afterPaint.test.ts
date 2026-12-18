import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterPaint } from '../src/shared/domain/afterPaint';

function frames() {
  let nextId = 0;
  const callbacks = new Map<number, () => void>();
  return {
    request(callback: () => void) {
      callbacks.set(++nextId, callback);
      return nextId;
    },
    cancel(id: number) {
      callbacks.delete(id);
    },
    advance() {
      const pending = [...callbacks.values()];
      callbacks.clear();
      pending.forEach((callback) => callback());
    },
  };
}

test('heavy content waits until the loading state has a frame to paint', () => {
  const clock = frames();
  let renders = 0;
  afterPaint(() => renders++, clock.request, clock.cancel);
  assert.equal(renders, 0);
  clock.advance();
  assert.equal(renders, 0);
  clock.advance();
  assert.equal(renders, 1);
  clock.advance();
  assert.equal(renders, 1);
});

test('closing or switching a screen cancels work before either frame', () => {
  for (const elapsedFrames of [0, 1]) {
    const clock = frames();
    let renders = 0;
    const cancel = afterPaint(() => renders++, clock.request, clock.cancel);
    if (elapsedFrames) {
      clock.advance();
    }
    cancel();
    clock.advance();
    clock.advance();
    assert.equal(renders, 0);
  }
});
