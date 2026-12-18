import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runVoiceSession } from '../src/feature/kasir/data/voiceSession';

test('a recognizer that never returns results stops waiting and is cancelled', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let cancelled = 0;
  let outcome = 'pending';
  let message = '';
  const waiting = runVoiceSession(
    () => new Promise<string[]>(() => {}),
    async () => {
      cancelled++;
    },
  ).then(
    () => {
      outcome = 'resolved';
    },
    (error) => {
      outcome = 'rejected';
      message = error.message;
    },
  );
  t.mock.timers.tick(30_000);
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(outcome, 'rejected', 'Voice loading must end when the recognizer never calls back');
  await waiting;
  assert.equal(cancelled, 1);
  assert.match(message, /waktu|terlalu lama/i);
});

test('completed and failed recognition clear the deadline without cancelling a later session', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let cancelled = 0;
  const cancel = async () => {
    cancelled++;
  };
  assert.deepEqual(await runVoiceSession(async () => ['aqua satu botol'], cancel), [
    'aqua satu botol',
  ]);
  const error = new Error('Mikrofon belum tersedia');
  await assert.rejects(
    runVoiceSession(async () => {
      throw error;
    }, cancel),
    error,
  );
  t.mock.timers.tick(30_000);
  assert.equal(cancelled, 0);
});
