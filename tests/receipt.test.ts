import { test } from 'node:test';
import assert from 'node:assert/strict';
import { receiptLines, wrapReceipt } from '../src/feature/riwayat/domain/receipt';
import { backupDue, backupPassword } from '../src/feature/backup/data/backup';
import type { Sale, SaleItem } from '../src/shared/domain/types';
const sale = {
  number: 'POS-123',
  created_at: '2026-11-01T10:00:00Z',
  local_day: '2026-11-01',
  customer_name: 'Ani',
  customer_id: 'customer-id',
  total: 100000,
  initial_paid: 40000,
  tendered: 40000,
  method: 'Tunai',
  balance: 0,
  cancelled_at: null,
} as Sale;
const item = {
  name: 'Produk dengan nama yang sangat panjang untuk memastikan struk terbungkus',
  qty: 2,
  unit: 'bungkus',
  price: 50000,
  subtotal: 100000,
} as SaleItem;
test('receipt preserves original credit despite later repayments and marks copies/cancellations', () => {
  const profile = { name: 'Toko', address: 'Alamat', phone: '081', footer: 'Terima kasih' };
  const original = receiptLines(sale, [item], profile, false);
  assert.ok(original.includes('Kasbon saat jual: Rp 60.000'));
  assert.ok(original.includes('Bayar saat jual: Rp 40.000'));
  assert.ok(!original.includes('*** SALINAN ***'));
  assert.ok(original.every((line) => Array.from(line).length <= 32));
  const copy = receiptLines(
    { ...sale, cancelled_at: '2026-11-03T10:00:00Z', cancel_reason: 'Salah catat' },
    [item],
    profile,
    true,
  );
  assert.ok(copy.includes('*** SALINAN ***'));
  assert.ok(copy.includes('*** DIBATALKAN ***'));
  assert.ok(copy.some((l) => l.includes('Salah catat')));
  const change = receiptLines(
    { ...sale, total: 100000, initial_paid: 100000, tendered: 120000 },
    [item],
    profile,
    false,
  );
  assert.ok(change.includes('Kembalian: Rp 20.000'));
});
test('receipt wraps Unicode and strips printer controls without losing normal text', () => {
  assert.deepEqual(wrapReceipt('a'.repeat(65)), ['a'.repeat(32), 'a'.repeat(32), 'a']);
  assert.deepEqual(wrapReceipt('Kopi\u001b@\nTeh'), ['Kopi@', 'Teh']);
  assert.ok(wrapReceipt('漢'.repeat(60)).every((l) => Array.from(l).length <= 32));
});
test('backup reminders follow local day and password validation rejects mismatches', () => {
  assert.equal(backupDue('', '2026-11-29'), true);
  assert.equal(backupDue('2026-11-29', '2026-11-29'), false);
  assert.equal(backupDue('2026-11-28', '2026-11-29'), true);
  assert.throws(() => backupPassword('short', 'short'));
  assert.throws(() => backupPassword('password', 'different'));
  assert.doesNotThrow(() => backupPassword('password', 'password'));
});

test('receipt supports the maximum 500-item cart with long names and units', () => {
  const items = Array.from({ length: 500 }, () => ({
    ...item,
    name: 'Produk panjang '.repeat(10).slice(0, 160),
    unit: 'Satuan panjang '.repeat(3).slice(0, 40),
  }));
  const lines = receiptLines(
    sale,
    items,
    { name: 'Toko', address: '', phone: '', footer: '' },
    true,
  );
  assert.ok(lines.length > 3000);
  assert.ok(lines.length <= 6000);
  assert.ok(lines.every((line) => Array.from(line).length <= 32));
});
