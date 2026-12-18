import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportChart } from '../src/feature/laporan/domain/reportChart';
import type { Report } from '../src/feature/laporan/domain/reports';
const report = {
  sales: [{ local_day: '2026-01-01', total: 100000, cancel_day: '2026-01-03' }],
  cancellations: [{ local_day: '2025-12-01', cancel_day: '2026-01-03', total: 50000 }],
  payments: [
    { local_day: '2026-01-02', amount: 40000, sale_id: null },
    { local_day: '2026-01-03', amount: 60000 },
  ],
  refunds: [{ local_day: '2026-01-04', amount: 30000 }],
  customers: [],
  items: [],
  gross: 100000,
  received: 100000,
  returned: 30000,
  cancelled: 50000,
  debt: 0,
} as unknown as Report;
test('charts keep sales, repayments, cancellations and refunds on their own event days', () => {
  for (const [kind, day, amount] of [
    ['Penjualan', 0, 100000],
    ['Pembatalan', 2, 50000],
    ['Pengembalian', 3, 30000],
  ] as const) {
    const chart = reportChart(report, kind, '2026-01-01', '2026-01-04');
    assert.equal(chart.total, amount);
    assert.equal(chart.count, 1);
    assert.equal(chart.bars[day].amount, amount);
  }
  const payments = reportChart(report, 'Pembayaran', '2026-01-01', '2026-01-04');
  assert.equal(payments.total, 100000);
  assert.equal(payments.count, 2);
  assert.equal(payments.bars[0].amount, 0);
  assert.equal(payments.peak?.key, '2026-01-03');
});
test('long ranges use at most 12 buckets, retain zero days and reconcile totals', () => {
  const chart = reportChart(report, 'Penjualan', '2025-12-31', '2026-12-31');
  assert.ok(chart.bars.length <= 12);
  assert.equal(chart.total, 100000);
  assert.equal(chart.bars[0].amount, 100000);
  const empty = reportChart({ ...report, sales: [] }, 'Penjualan', '2026-01-01', '2026-01-01');
  assert.equal(empty.bars.length, 1);
  assert.equal(empty.count, 0);
  assert.equal(empty.peak, undefined);
});
test('debt chart shows top five but total includes all customers regardless of period', () => {
  const customers = Array.from({ length: 7 }, (_, i) => ({
    id: String(i),
    name: 'Nama sama',
    balance: i * 1000,
    active: 1,
  }));
  const chart = reportChart(
    { ...report, customers },
    'Kasbon saat ini',
    '2020-01-01',
    '2020-01-01',
  );
  assert.equal(chart.bars.length, 5);
  assert.equal(chart.total, 21000);
  assert.equal(chart.count, 6);
  assert.equal(chart.peak?.amount, 6000);
  assert.equal(new Set(chart.bars.map((b) => b.key)).size, 5);
});
