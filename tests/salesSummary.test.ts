import { test } from 'node:test';
import assert from 'node:assert/strict';
import { salesSummary, summaryRange } from '../src/feature/laporan/domain/salesSummary';
import type { Sale } from '../src/shared/domain/types';
test('donut partitions gross sales into initial payments and initial debt without counting later repayments', () => {
  const sales: Array<Pick<Sale, 'total' | 'initial_paid' | 'method'> & Partial<Sale>> = [
    { total: 100000, initial_paid: 40000, method: 'Tunai', balance: 0 },
    { total: 30000, initial_paid: 30000, method: 'Transfer', cancelled_at: '2026-11-30T00:00:00Z' },
    { total: 20000, initial_paid: 20000, method: 'QRIS' },
    { total: 10000, initial_paid: 0, method: 'Tunai' },
  ];
  const summary = salesSummary(sales);
  assert.equal(summary.total, 160000);
  assert.equal(summary.count, 4);
  assert.deepEqual(
    summary.segments.map((s) => s.amount),
    [40000, 30000, 20000, 70000],
  );
  assert.equal(
    summary.segments.reduce((sum, s) => sum + s.amount, 0),
    summary.total,
  );
  assert.equal(
    summary.segments.reduce((sum, s) => sum + s.fraction, 0),
    1,
  );
  assert.equal(summary.segments[3].offset, 0.5625);
});
test('empty and single-segment charts have finite fractions and offsets', () => {
  assert.ok(salesSummary([]).segments.every((s) => s.fraction === 0 && s.offset === 0));
  const cash = salesSummary([{ total: 100, initial_paid: 100, method: 'Tunai' }]);
  assert.equal(cash.segments[0].fraction, 1);
  assert.equal(cash.segments[1].fraction, 0);
});
test('quick filters keep the chosen local day and handle Monday, Sunday, leap year and year boundary', () => {
  assert.deepEqual(summaryRange('day', '2026-11-30'), { start: '2026-11-30', end: '2026-11-30' });
  assert.deepEqual(summaryRange('week', '2026-11-30'), { start: '2026-11-30', end: '2026-11-30' });
  assert.deepEqual(summaryRange('week', '2026-01-04'), { start: '2025-12-29', end: '2026-01-04' });
  assert.deepEqual(summaryRange('month', '2024-02-29'), { start: '2024-02-01', end: '2024-02-29' });
});
