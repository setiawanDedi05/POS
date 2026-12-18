import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupSales } from '../src/feature/riwayat/domain/history';
import type { Sale } from '../src/shared/domain/types';
const sale = (id: string, day: string) =>
  ({ id, local_day: day, created_at: '2026-01-01T23:00:00Z', timezone: 'Asia/Jakarta' }) as Sale;
test('daily groups use saved local day and sort newest first without dropping sales', () => {
  const sales = [sale('a', '2026-01-01'), sale('b', '2026-01-02'), sale('c', '2026-01-01')];
  const groups = groupSales(sales, 'day');
  assert.deepEqual(
    groups.map((g) => [g.key, g.data.map((s) => s.id)]),
    [
      ['2026-01-02', ['b']],
      ['2026-01-01', ['a', 'c']],
    ],
  );
  assert.equal(sales[0].id, 'a');
  assert.deepEqual(groupSales([], 'day'), []);
});
test('weeks run Monday through Sunday across year and month boundaries', () => {
  const groups = groupSales(
    [sale('a', '2026-01-04'), sale('b', '2025-12-29'), sale('c', '2026-01-05')],
    'week',
  );
  assert.deepEqual(
    groups.map((g) => [g.key, g.data.length]),
    [
      ['2026-01-05', 1],
      ['2025-12-29', 2],
    ],
  );
  assert.equal(groups[1].title, '29 Desember 2025 – 4 Januari 2026');
});
test('months separate years and retain leap day', () => {
  const groups = groupSales(
    [sale('a', '2024-02-29'), sale('b', '2025-02-01'), sale('c', '2024-02-01')],
    'month',
  );
  assert.deepEqual(
    groups.map((g) => [g.key, g.data.length]),
    [
      ['2025-02', 1],
      ['2024-02', 2],
    ],
  );
  assert.equal(groups[0].title, 'Februari 2025');
});
