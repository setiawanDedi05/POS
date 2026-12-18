import { test } from 'node:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { findBarcodeProduct } from '../src/feature/produk/domain/barcode';
import { Store } from '../src/shared/data/store';
import type { DB, Value } from '../src/shared/data/schema';
import type { CartItem } from '../src/shared/domain/types';
import {
  importProducts,
  previewProducts,
  productCsv,
  templateCsv,
} from '../src/feature/produk/data/productCsv';
import { RETAIL_CATEGORIES } from '../src/feature/produk/domain/categories';
import { restoreBackup, saveBackup, backupSummary } from '../src/feature/backup/data/backup';
import { reportCsv } from '../src/feature/laporan/domain/reports';
import { csv, parseCsv } from '../src/shared/domain/csvFormat';
import { SCHEMA_VERSION } from '../src/shared/data/schema';
function fixture(filename = ':memory:') {
  const native = new DatabaseSync(filename);
  const db: DB = {
    execSync: (s) => native.exec(s),
    runSync: (s, ...v: Value[]) => native.prepare(s).run(...v),
    getAllSync: <T>(s: string, ...v: Value[]) => native.prepare(s).all(...v) as T[],
    getFirstSync: <T>(s: string, ...v: Value[]) => (native.prepare(s).get(...v) as T) ?? null,
    withTransactionSync: (task) => {
      native.exec('BEGIN');
      try {
        task();
        native.exec('COMMIT');
      } catch (e) {
        native.exec('ROLLBACK');
        throw e;
      }
    },
  };
  let now = new Date('2026-11-01T10:00:00Z');
  const store = new Store(db, randomUUID, () => now);
  store.init();
  return {
    store,
    native,
    day: (n: number) => {
      now = new Date(`2026-11-${n.toString().padStart(2, '0')}T10:00:00Z`);
    },
  };
}
const cart = (price = 100000): CartItem[] => [
  { key: 'custom', name: 'Kopi', price, unit: 'pcs', qty: 1 },
];
test('cashier search optionally matches categories while preserving other searches and active filtering', () => {
  const { store } = fixture();
  const product = {
    code: 'SAM-16',
    name: 'Sampoerna A Mild',
    category: 'Rokok',
    barcode: '899001',
    unit: 'bungkus',
    price: 39000,
    active: 1,
  };
  const first = store.saveProduct(product);
  const second = store.saveProduct({
    ...product,
    code: 'DJA-12',
    name: 'Djarum Super',
    barcode: null,
  });
  store.saveProduct({ ...product, code: 'OLD-1', name: 'Produk lama', barcode: null, active: 0 });
  store.saveProduct({
    ...product,
    code: 'KOP-1',
    name: 'Kopi',
    barcode: null,
    category: 'Minuman',
  });
  const options = { includeCategory: true };

  assert.deepEqual(
    store.products('rokok', false, options).map((p) => p.id),
    [second, first],
  );
  assert.equal(store.products('ROK', false, options).length, 2);
  assert.equal(store.products('rokok', true, options).length, 3);
  assert.deepEqual(store.products('rokok'), []);
  assert.equal(store.products('Mild', false, options)[0].id, first);
  assert.equal(store.products('SAM-16', false, options)[0].id, first);
  assert.equal(store.products('899001', false, options)[0].id, first);
  assert.equal(store.products('', false, options).length, 3);
  assert.deepEqual(store.products('tidak ada', false, options), []);
});
test('standalone categories persist before their first product and survive backup restore', () => {
  const { store } = fixture();
  store.addCategory('  Produk Lokal  ');
  store.addCategory('Produk Lokal');
  assert.equal(store.categories().filter((c) => c.name === 'Produk Lokal').length, 1);
  assert.equal(store.products().length, 0);
  assert.throws(() => store.addCategory('   '), /Kategori/);
  const { store: restored } = fixture();
  restored.replaceSnapshot(store.snapshot());
  assert.ok(restored.categories().some((c) => c.name === 'Produk Lokal'));
  restored.saveProduct({
    code: 'LOKAL-1',
    name: 'Kopi lokal',
    category: 'Produk Lokal',
    barcode: null,
    unit: 'bungkus',
    price: 5000,
    active: 1,
  });
  assert.equal(restored.products()[0].category, 'Produk Lokal');
});
test('cash change, immutable snapshot, custom catalog and duplicate checkout', () => {
  const { store } = fixture();
  const id = store.checkout('a', cart(), null, 120000, 'Tunai');
  assert.equal(store.sale(id).total, 100000);
  assert.equal(store.sale(id).balance, 0);
  assert.equal(store.sale(id).tendered - store.sale(id).initial_paid, 20000);
  assert.equal(store.products().length, 1);
  assert.equal(store.checkout('a', cart(), null, 120000, 'Tunai'), id);
  assert.equal(store.sales().length, 1);
  assert.equal(store.products().length, 1);
  const p = store.products()[0];
  store.saveProduct({ ...p, price: 200000, name: 'Baru' });
  assert.equal(store.items(id)[0].name, 'Kopi');
  assert.equal(store.items(id)[0].price, 100000);
  store.assertConsistent();
});
test('rollback includes custom products and every financial write', () => {
  const { store } = fixture();
  assert.throws(() =>
    store.checkout('a', [...cart(), { ...cart()[0], productId: 'missing' }], null, 200000, 'Tunai'),
  );
  assert.equal(store.sales().length, 0);
  assert.equal(store.products().length, 0);
  assert.equal(store.payments().length, 0);
  assert.throws(() => store.checkout('b', cart(), null, 0, 'Tunai'));
});
test('full/partial debt, FIFO, same-name customers and overpayment', () => {
  const { store, day } = fixture();
  const c = store.addCustomer('Ani');
  const other = store.addCustomer('Ani');
  const first = store.checkout('a', cart(), c, 40000, 'Tunai');
  day(2);
  const second = store.checkout('b', cart(50000), c, 0, 'Tunai');
  const payment = store.payDebt('pay', c, 80000, 'Transfer', 'Cicilan');
  assert.equal(store.payDebt('pay', c, 80000, 'Transfer', 'Cicilan'), payment);
  assert.equal(store.sale(first).balance, 0);
  assert.equal(store.sale(second).balance, 30000);
  assert.equal(store.customers().find((x) => x.id === other)?.balance, 0);
  const r = store.report('2026-11-01', '2026-11-30');
  assert.equal(r.gross, 150000);
  assert.equal(r.received, 120000);
  assert.equal(r.debt, 30000);
  assert.throws(() => store.payDebt('over', c, 30001, 'Tunai', ''));
  store.assertConsistent();
});
test('sale cancellation after cross-sale installment and payment reversal do not refund twice', () => {
  const { store, day } = fixture();
  const c = store.addCustomer('Ani');
  const a = store.checkout('a', cart(), c, 40000, 'Tunai');
  day(2);
  const b = store.checkout('b', cart(50000), c, 0, 'Tunai');
  const p = store.payDebt('p', c, 80000, 'Tunai', '');
  day(3);
  store.cancelSale(a, 'Salah transaksi', 'Tunai');
  store.cancelSale(a, 'Ulang', 'Tunai');
  assert.equal(store.sale(a).balance, 0);
  assert.equal(store.sale(b).balance, 30000);
  let r = store.report('2026-11-01', '2026-11-30');
  assert.equal(r.returned, 100000);
  assert.equal(r.cancelled, 100000);
  store.cancelPayment(p, 'Salah bayar', 'Tunai');
  store.cancelPayment(p, 'Ulang', 'Tunai');
  r = store.report('2026-11-01', '2026-11-30');
  assert.equal(r.returned, 120000);
  assert.equal(store.sale(b).balance, 50000);
  const original = store.report('2026-11-01', '2026-11-01');
  assert.equal(original.gross, 100000);
  assert.equal(original.cancelled, 0);
  store.assertConsistent();
});
test('backup round-trip and failed restore leave old database intact', () => {
  const { store } = fixture();
  const c = store.addCustomer('Ani');
  store.setSetting('storeName', 'Toko');
  const a = store.checkout('a', cart(), c, 10000, 'QRIS');
  store.payDebt('p', c, 20000, 'Transfer', '');
  const snapshot = store.snapshot();
  const target = fixture().store;
  target.replaceSnapshot(JSON.parse(JSON.stringify(snapshot)));
  assert.equal(target.sale(a).balance, 70000);
  assert.equal(target.setting('storeName'), 'Toko');
  target.assertConsistent();
  const bad = JSON.parse(JSON.stringify(snapshot));
  bad.tables.sales[0].total = 999;
  assert.throws(() => target.replaceSnapshot(bad));
  assert.equal(target.sale(a).balance, 70000);
  const badRef = JSON.parse(JSON.stringify(snapshot));
  badRef.tables.allocations[0].sale_id = 'missing';
  assert.throws(() => target.replaceSnapshot(badRef));
  assert.equal(target.sales().length, 1);
  assert.throws(() => target.replaceSnapshot({ ...snapshot, version: 999 }));
});
test('CSV handles quotes, newlines, formula text and rollback of invalid rows', () => {
  const { store } = fixture();
  store.saveProduct({
    code: 'A',
    name: '=SUM(1,2)\n"Kopi"',
    category: 'Umum',
    barcode: '001',
    unit: 'pcs',
    price: 10000,
    active: 1,
  });
  const source = productCsv(store.products());
  const preview = previewProducts(source, []);
  assert.deepEqual(preview.errors, []);
  assert.equal(preview.products[0].name, store.products()[0].name);
  const target = fixture().store;
  importProducts(target, source);
  assert.equal(target.products()[0].barcode, '001');
  assert.throws(() => importProducts(target, source + '\r\nB,B,Umum,,pcs,-1'));
  assert.equal(target.products().length, 1);
  store.saveProduct({
    code: 'KEEP',
    name: 'Tetap',
    category: 'Umum',
    barcode: null,
    unit: 'pcs',
    price: 100,
    active: 1,
  });
  importProducts(store, source.replace('10000', '20000'));
  assert.equal(store.products().length, 2);
  assert.equal(store.products().find((p) => p.code === 'A')?.price, 20000);
});
test('money rejects fractions, overflow, negative and zero amounts', () => {
  const { store } = fixture();
  for (const price of [0, -1, 1.2, Number.MAX_SAFE_INTEGER, NaN]) {
    assert.throws(() => store.checkout(randomUUID(), cart(price), null, 100000, 'Tunai'));
  }
  assert.throws(() => store.checkout('qty', [{ ...cart()[0], qty: 0 }], null, 100000, 'Tunai'));
  assert.throws(() => store.checkout('transfer', cart(), null, 120000, 'Transfer'));
});
test('inactive/changed catalog items block checkout without partial custom products', () => {
  const { store } = fixture();
  const id = store.saveProduct({
    code: 'CAT',
    name: 'Produk katalog',
    category: 'Umum',
    barcode: '001',
    unit: 'pcs',
    price: 10000,
    active: 1,
  });
  const selected = {
    key: 'cat',
    productId: id,
    name: 'Produk katalog',
    price: 10000,
    unit: 'pcs',
    qty: 1,
  };
  const p = store.products()[0];
  store.saveProduct({ ...p, price: 12000 });
  assert.throws(() => store.checkout('stale', [...cart(), selected], null, 110000, 'Tunai'));
  assert.equal(store.products().length, 1);
  assert.equal(store.sales().length, 0);
  store.saveProduct({ ...p, active: 0 });
  assert.throws(() => store.checkout('inactive', [selected], null, 10000, 'Tunai'));
  assert.equal(store.sales().length, 0);
  assert.equal(store.products().length, 0);
});
test('duplicate product code/barcode rolls back category and never overwrites catalog', () => {
  const { store } = fixture();
  const p = {
    code: 'A',
    name: 'Asli',
    category: 'Umum',
    barcode: '001',
    unit: 'pcs',
    price: 10000,
    active: 1,
  };
  store.saveProduct(p);
  assert.throws(() => store.saveProduct({ ...p, category: 'Kategori gagal', name: 'Duplikat' }));
  assert.throws(() => store.saveProduct({ ...p, code: 'B' }));
  assert.equal(store.products().length, 1);
  assert.equal(store.products()[0].name, 'Asli');
  assert.equal(
    store.categories().some((c) => c.name === 'Kategori gagal'),
    false,
  );
});
test('retail categories are seeded once and version 1 upgrades preserve custom data', () => {
  const { store } = fixture();
  assert.equal(store.categories().length, RETAIL_CATEGORIES.length);
  for (const name of RETAIL_CATEGORIES) {
    assert.ok(store.categories().some((c) => c.name === name));
  }
  store.db.execSync("DELETE FROM categories WHERE name!='Umum'; PRAGMA user_version=1;");
  store.saveProduct({
    code: 'OLD',
    name: 'Produk lama',
    category: 'Kategori sendiri',
    barcode: null,
    unit: 'pcs',
    price: 15000,
    active: 1,
  });
  store.setSetting('storeName', 'Toko lama');
  store.addCustomer('Pelanggan lama');
  store.init();
  store.init();
  assert.equal(store.categories().length, RETAIL_CATEGORIES.length + 1);
  assert.equal(store.products()[0].category, 'Kategori sendiri');
  assert.equal(store.products()[0].price, 15000);
  assert.equal(store.customers()[0].name, 'Pelanggan lama');
  assert.equal(store.setting('storeName'), 'Toko lama');
  assert.equal(store.snapshot().version, SCHEMA_VERSION);
});
test('version 1 backups still restore and gain retail categories without modifying the input', () => {
  const { store } = fixture();
  const c = store.addCustomer('Pelanggan lama');
  const id = store.checkout('old', cart(), c, 40000, 'Tunai');
  const legacy = store.snapshot();
  legacy.version = 1;
  delete legacy.tables.units;
  legacy.tables.categories = [{ name: 'Umum' }];
  const original = JSON.stringify(legacy);
  const target = fixture().store;
  target.replaceSnapshot(legacy);
  assert.equal(target.sale(id).balance, 60000);
  assert.equal(target.products().length, 1);
  assert.equal(target.categories().length, RETAIL_CATEGORIES.length);
  assert.equal(JSON.stringify(legacy), original);
  target.assertConsistent();
});
test('version 2 migration and backup restore add Rokok without rewriting old product codes', () => {
  const { store } = fixture();
  store.db.execSync("DELETE FROM categories WHERE name='Rokok'; PRAGMA user_version=2;");
  const id = store.saveProduct({
    code: 'LEGACY-001',
    name: 'Lama',
    category: 'Umum',
    barcode: null,
    unit: 'pcs',
    price: 10000,
    active: 1,
  });
  store.init();
  assert.ok(store.categories().some((c) => c.name === 'Rokok'));
  assert.equal(store.products().find((p) => p.id === id)?.code, 'LEGACY-001');
  const backup = store.snapshot();
  backup.version = 2;
  delete backup.tables.units;
  backup.tables.categories = backup.tables.categories.filter((c) => c.name !== 'Rokok');
  const target = fixture().store;
  target.replaceSnapshot(backup);
  assert.ok(target.categories().some((c) => c.name === 'Rokok'));
  assert.equal(target.products()[0].code, 'LEGACY-001');
});
test('automatic codes are generated atomically, reserve inactive codes, and preserve explicit old codes', () => {
  const { store } = fixture();
  const input = {
    code: '',
    name: 'Sampoerna',
    category: 'Rokok',
    barcode: null,
    unit: 'bungkus',
    price: 30000,
    active: 1,
  };
  assert.equal(store.nextProductCode(input.category, input.name), 'RKK-SMPR');
  const first = store.saveProduct(input);
  const second = store.saveProduct({ ...input, name: 'Rokok Sampoerna' });
  assert.equal(store.products().find((p) => p.id === first)?.code, 'RKK-SMPR');
  assert.equal(store.products().find((p) => p.id === second)?.code, 'RKK-SMPR-001');
  const old = store.products().find((p) => p.id === first)!;
  store.saveProduct({ ...old, active: 0 });
  assert.equal(store.nextProductCode('Rokok', 'Sampoerna'), 'RKK-SMPR-002');
  const other = store.products().find((p) => p.id === second)!;
  store.saveProduct({ ...other, name: 'Sampoerna Mild' });
  assert.equal(store.products().find((p) => p.id === second)?.code, 'RKK-SMPR-001');
  assert.equal(store.nextProductCode('Rokok', 'Sampoerna', second), 'RKK-SMPR-001');
});
test('custom products in one checkout get unique initials-based codes and item snapshots', () => {
  const { store } = fixture();
  const id = store.checkout(
    'custom-codes',
    [...cart(), { ...cart()[0], key: 'other' }],
    null,
    200000,
    'Tunai',
  );
  assert.deepEqual(new Set(store.items(id).map((i) => i.code)), new Set(['UMM-KP', 'UMM-KP-001']));
  assert.equal(store.products().length, 2);
  store.assertConsistent();
});
test('debt repayment, cancellation and subsequent settlement reconcile without double refunds', () => {
  const { store } = fixture();
  const c = store.addCustomer('Kasbon');
  const sale = store.checkout('credit', cart(), c, 0, 'Tunai');
  const first = store.payDebt('part', c, 30000, 'Tunai', 'Cicilan');
  store.payDebt('part', c, 30000, 'Tunai', 'Cicilan');
  store.payDebt('full', c, 70000, 'Transfer', 'Lunas');
  assert.equal(store.sale(sale).balance, 0);
  store.cancelPayment(first, 'Salah catat', 'Tunai', 30000);
  store.cancelPayment(first, 'Ulang', 'Tunai', 30000);
  assert.equal(store.sale(sale).balance, 30000);
  assert.equal(store.payment(first).remaining, 0);
  assert.equal(store.payment(first).cancel_reason, 'Salah catat');
  store.payDebt('settle-again', c, 30000, 'QRIS', 'Pelunasan ulang');
  const preview = store.saleCancellationPreview(sale);
  assert.deepEqual(preview, { refund: 100000, debt: 0 });
  store.cancelSale(sale, 'Transaksi salah', 'Transfer', preview);
  store.cancelSale(sale, 'Ulang', 'Transfer', preview);
  const report = store.report('2026-11-01', '2026-11-30');
  assert.equal(report.received, 130000);
  assert.equal(report.returned, 130000);
  assert.equal(report.debt, 0);
  assert.equal(
    store.allocationsForSale(sale).reduce((sum, a) => sum + a.refund_amount, 0),
    130000,
  );
  store.assertConsistent();
});
test('stale cancellation previews and invalid reasons/methods leave financial records intact', () => {
  const { store } = fixture();
  const c = store.addCustomer('Kasbon');
  const sale = store.checkout('credit', cart(), c, 40000, 'Tunai');
  const stale = store.saleCancellationPreview(sale);
  const p = store.payDebt('more', c, 10000, 'Tunai', '');
  assert.throws(() => store.cancelSale(sale, 'Salah', 'Tunai', stale));
  assert.throws(() => store.cancelSale(sale, ' ', 'Tunai'));
  assert.throws(() => store.cancelSale(sale, 'Salah', 'INVALID' as never));
  assert.equal(store.sale(sale).cancelled_at, null);
  assert.equal(store.report('2026-11-01', '2026-11-30').returned, 0);
  const current = store.saleCancellationPreview(sale);
  assert.deepEqual(current, { refund: 50000, debt: 50000 });
  store.cancelSale(sale, 'Salah', 'Tunai', current);
  assert.equal(store.allocationsForPayment(p)[0].refund_reason, 'Salah');
  assert.throws(() => store.cancelPayment(p, 'Salah', 'Tunai', 10000));
  assert.equal(store.payment(p).cancelled_at, null);
  assert.equal(store.report('2026-11-01', '2026-11-30').returned, 50000);
  store.assertConsistent();
});

test('units migrate from version 3 and old backups preserve custom units without mutation', () => {
  const { store } = fixture();
  store.saveProduct({
    code: 'OLD',
    name: 'Lama',
    category: 'Umum',
    barcode: 'EXTERNAL',
    unit: 'karung',
    price: 10000,
    active: 1,
  });
  const backup = store.snapshot();
  backup.version = 3;
  delete backup.tables.units;
  store.db.execSync('DROP TABLE units; PRAGMA user_version=3;');
  store.init();
  assert.ok(store.units().some((u) => u.name === 'karung'));
  assert.ok(store.units().some((u) => u.name === 'slop'));
  const original = JSON.stringify(backup);
  const target = fixture().store;
  target.replaceSnapshot(backup);
  assert.equal(JSON.stringify(backup), original);
  assert.ok(target.units().some((u) => u.name === 'karung'));
  assert.equal(target.products()[0].barcode, 'EXTERNAL');
  target.assertConsistent();
});
test('automatic barcode follows final unique code, including custom checkout and CSV', () => {
  const { store } = fixture();
  const input = {
    code: '',
    name: 'Sampoerna',
    category: 'Rokok',
    barcode: null,
    unit: 'bungkus',
    price: 30000,
    active: 1,
  };
  store.saveProduct(input);
  store.saveProduct({ ...input, name: 'Rokok Sampoerna' });
  for (const p of store.products()) {
    assert.equal(p.barcode, p.code);
  }
  store.checkout(
    'custom-unit',
    [{ key: 'c', name: 'Sampoerna', category: 'Rokok', unit: 'slop', price: 100000, qty: 1 }],
    null,
    100000,
    'Tunai',
  );
  assert.equal(store.products().find((p) => p.unit === 'slop')?.barcode, 'RKK-SMPR-002');
  importProducts(
    store,
    'kode_produk,nama,kategori,barcode,satuan,harga_jual\nIMP,Impor,Umum,,karung,50000',
  );
  assert.equal(store.products().find((p) => p.code === 'IMP')?.barcode, 'IMP');
  assert.ok(store.units().some((u) => u.name === 'karung'));
});

test('reports separate sale, repayment and reversal days without multiplying sales totals', () => {
  const { store, day } = fixture();
  const customer = store.addCustomer('Ani');
  const id = store.checkout('sale', cart(), customer, 0, 'Tunai');
  day(2);
  store.payDebt('payment', customer, 40000, 'Transfer', 'Cicilan');
  day(3);
  store.cancelSale(id, 'Salah transaksi', 'Tunai');
  const first = store.report('2026-11-01', '2026-11-01');
  const second = store.report('2026-11-02', '2026-11-02');
  const third = store.report('2026-11-03', '2026-11-03');
  assert.equal(first.gross, 100000);
  assert.equal(first.received, 0);
  assert.equal(second.gross, 0);
  assert.equal(second.received, 40000);
  assert.equal(third.cancelled, 100000);
  assert.equal(third.returned, 40000);
  assert.equal(third.gross, 0);
  assert.equal(third.debt, 0);
  const rows = parseCsv(reportCsv(first, 'Penjualan'));
  assert.equal(rows[1][6], 'UMM-KP');
  assert.equal(rows[1][11], '100000');
  assert.equal(parseCsv(reportCsv(second, 'Pembayaran'))[1][5], 'Pelunasan kasbon');
  assert.equal(parseCsv(reportCsv(third, 'Pengembalian'))[1][1], id);
  assert.throws(() => store.report('2026-02-30', '2026-03-01'));
  assert.throws(() => store.report('2026-11-03', '2026-11-01'));
});

test('restore exports a verified safety backup before changing data and preserves old data on failure', async () => {
  const original = fixture().store;
  const target = fixture().store;
  original.setSetting('storeName', 'Toko asal');
  original.checkout('backup-sale', cart(), null, 100000, 'Tunai');
  target.setSetting('storeName', 'Toko aktif');
  target.addCustomer('Data aktif');
  const before = JSON.stringify(target.snapshot());
  const snapshot = original.snapshot();
  const calls: string[] = [];
  const device = {
    encryptBackup: async (text: string) => {
      calls.push('encrypt');
      assert.equal(JSON.parse(text).tables.settings[0].value, 'Toko aktif');
      return 'encrypted';
    },
    decryptBackup: async () => '',
    saveTextFile: async () => {
      calls.push('save');
      return false;
    },
  };
  assert.equal(await restoreBackup(target, device, snapshot, 'password', 'safety.json'), false);
  assert.equal(JSON.stringify(target.snapshot()), before);
  device.saveTextFile = async () => {
    throw new Error('disk full');
  };
  await assert.rejects(() => restoreBackup(target, device, snapshot, 'password', 'safety.json'));
  assert.equal(JSON.stringify(target.snapshot()), before);
  device.saveTextFile = async () => true;
  assert.equal(await restoreBackup(target, device, snapshot, 'password', 'safety.json'), true);
  assert.equal(target.sales().length, 1);
  assert.equal(target.setting('storeName'), 'Toko asal');
  target.assertConsistent();
  assert.equal(backupSummary(snapshot).sales, 1);
  assert.ok(calls.includes('save'));
});
test('backup encrypted output excludes device PIN and encrypted-write cancellation is propagated', async () => {
  const { store } = fixture();
  store.setSetting('storeName', 'Toko');
  let output = '';
  const device = {
    encryptBackup: async (text: string) => {
      const data = JSON.parse(text);
      assert.equal(data.tables['pos-access'], undefined);
      return 'CIPHER';
    },
    decryptBackup: async () => '',
    saveTextFile: async (_name: string, _mime: string, text: string) => {
      output = text;
      return true;
    },
  };
  assert.equal(await saveBackup(store, device, 'password', 'backup.json'), true);
  assert.equal(output, 'CIPHER');
});

test('restore rejects impossible calendar dates before any replacement', () => {
  const { store } = fixture();
  store.checkout('date-backup', cart(), null, 100000, 'Tunai');
  const before = JSON.stringify(store.snapshot());
  const backup = store.snapshot();
  backup.tables.sales[0].local_day = '2026-02-30';
  assert.throws(() => store.replaceSnapshot(backup));
  assert.equal(JSON.stringify(store.snapshot()), before);
});

test('clean installation restores without exporting an empty safety backup', async () => {
  const target = fixture().store;
  const source = fixture().store;
  source.checkout('clean-restore', cart(), null, 100000, 'Tunai');
  const device = {
    encryptBackup: async () => {
      throw new Error('must not export empty database');
    },
    decryptBackup: async () => '',
    saveTextFile: async () => false,
  };
  assert.equal(await restoreBackup(target, device, source.snapshot(), '', ''), true);
  assert.equal(target.sales().length, 1);
  assert.equal(target.setting('printerAddress'), '');
  target.assertConsistent();
});

test('process termination during restore recovers the previously committed WAL database', () => {
  const directory = mkdtempSync(join(tmpdir(), 'pos-crash-'));
  try {
    const databasePath = join(directory, 'pos.sqlite');
    const snapshotPath = join(directory, 'restore.json');
    const old = fixture(databasePath);
    old.store.setSetting('storeName', 'Data sebelum interupsi');
    old.store.checkout('old-sale', cart(), null, 100000, 'Tunai');
    const before = JSON.stringify(old.store.snapshot());
    old.native.close();
    const source = fixture().store;
    source.setSetting('storeName', 'Data pengganti');
    source.checkout('new-sale', cart(50000), null, 50000, 'Tunai');
    writeFileSync(snapshotPath, JSON.stringify(source.snapshot()));
    const child = spawnSync(
      process.execPath,
      ['--import', 'tsx', 'tests/restoreCrash.worker.ts', databasePath, snapshotPath],
      { timeout: 15000, encoding: 'utf8' },
    );
    assert.equal(child.status, 91, child.stderr);
    const recovered = fixture(databasePath);
    assert.equal(JSON.stringify(recovered.store.snapshot()), before);
    recovered.store.assertConsistent();
    recovered.native.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('restore keeps the archive backup date and separately records the restore date', async () => {
  const target = fixture();
  const source = fixture().store;
  source.checkout('dated-backup', cart(), null, 100000, 'Tunai');
  const snapshot = source.snapshot();
  target.day(3);
  const device = {
    encryptBackup: async () => '',
    decryptBackup: async () => '',
    saveTextFile: async () => true,
  };
  await restoreBackup(target.store, device, snapshot, '', '');
  assert.equal(target.store.setting('lastBackupAt'), snapshot.createdAt);
  assert.equal(target.store.setting('lastBackupDay'), '2026-11-01');
  assert.equal(target.store.setting('lastRestoreAt'), '2026-11-03T10:00:00.000Z');
});

test('restore rejects null identities, malformed option names and wrong column types atomically', () => {
  const source = fixture().store;
  const customer = source.addCustomer('Pelanggan');
  source.checkout('typed-backup', cart(), customer, 40000, 'Tunai');
  const target = fixture().store;
  target.setSetting('storeName', 'Pertahankan');
  const before = JSON.stringify(target.snapshot());
  for (const [table, column, value] of [
    ['units', 'name', null],
    ['products', 'id', null],
    ['categories', 'name', 3],
    ['customers', 'id', null],
    ['payments', 'amount', '40000'],
    ['products', 'name', 'A'.repeat(161)],
  ] as const) {
    const backup = source.snapshot();
    backup.tables[table][0][column] = value;
    assert.throws(() => target.replaceSnapshot(backup), `${table}.${column}`);
    assert.equal(JSON.stringify(target.snapshot()), before);
  }
});

test('printed barcode lookup uses exact values, supports legacy codes and detects cross-column collisions', () => {
  const { store } = fixture();
  const input = { name: 'Legacy', category: 'Umum', unit: 'pcs', price: 10000, active: 1 };
  const legacy = store.saveProduct({ ...input, code: 'LEGACY', barcode: 'OLD' });
  store.db.runSync('UPDATE products SET barcode=NULL WHERE id=?', legacy);
  assert.equal(findBarcodeProduct(store.productsForBarcode('LEGACY'), 'LEGACY')?.id, legacy);
  const literal = store.saveProduct({ ...input, name: 'Literal', code: 'LITERAL', barcode: '%' });
  assert.deepEqual(
    store.productsForBarcode('%').map((p) => p.id),
    [literal],
  );
  assert.equal(store.productsForBarcode("' OR 1=1 --").length, 0);
  // Simulate a legacy/imported cross-column collision; new catalog writes reject it.
  store.db.runSync(
    'INSERT INTO products VALUES (?,?,?,?,?,?,?,?)',
    'legacy-other',
    'OTHER',
    'Other',
    'Umum',
    'LEGACY',
    'pcs',
    10000,
    1,
  );
  const before = JSON.stringify(store.snapshot());
  assert.throws(() => findBarcodeProduct(store.productsForBarcode('LEGACY'), 'LEGACY'));
  assert.equal(JSON.stringify(store.snapshot()), before);
});
test('catalog rejects duplicate names and identities atomically while allowing edits to itself', () => {
  const { store } = fixture();
  const id = store.saveProduct({
    name: 'Kopi Susu',
    code: 'KOPI',
    category: 'Minuman',
    unit: 'pcs',
    barcode: '123',
    price: 10000,
    active: 0,
  });
  const existing = store.products('', true)[0];
  assert.throws(
    () =>
      store.saveProduct({
        ...existing,
        id: undefined,
        name: ' kopi susu ',
        code: 'BARU',
        category: 'Kategori gagal',
      }),
    /Produk sudah ada/,
  );
  assert.throws(
    () =>
      store.saveProduct({ ...existing, id: undefined, name: 'Teh', code: '123', barcode: null }),
    /Kode/,
  );
  assert.throws(
    () =>
      store.saveProduct({ ...existing, id: undefined, name: 'Teh', code: 'TEH', barcode: 'KOPI' }),
    /Barcode/,
  );
  assert.equal(store.products('', true).length, 1);
  assert.ok(!store.categories().some((c) => c.name === 'Kategori gagal'));
  store.saveProduct({ ...existing, id, price: 12000 });
  assert.equal(store.products('', true)[0].price, 12000);
});
test('delete removes unused products but preserves sold products, debt and immutable sale snapshots', () => {
  const { store } = fixture();
  const unused = store.saveProduct({
    name: 'Teh',
    code: 'TEH',
    category: 'Minuman',
    unit: 'pcs',
    barcode: null,
    price: 5000,
    active: 1,
  });
  store.deleteProduct(unused);
  assert.equal(store.products('', true).length, 0);
  assert.throws(() => store.deleteProduct(unused), /tidak ditemukan/);
  const customer = store.addCustomer('Pelanggan');
  const saleId = store.checkout('delete-test', cart(), customer, 40000, 'Tunai');
  const sold = store.products()[0];
  assert.equal(store.productHasSales(sold.id), true);
  store.deleteProduct(sold.id);
  assert.equal(store.products().length, 0);
  assert.equal(store.products('', true)[0].active, 0);
  assert.equal(store.items(saleId)[0].name, 'Kopi');
  assert.equal(store.sale(saleId).balance, 60000);
  assert.throws(() =>
    store.checkout(
      'deleted-item',
      [
        {
          key: 'p',
          productId: sold.id,
          name: sold.name,
          price: sold.price,
          unit: sold.unit,
          qty: 1,
        },
      ],
      null,
      100000,
      'Tunai',
    ),
  );
  assert.equal(store.sales().length, 1);
  assert.equal(store.snapshot().tables.products.length, 1);
});

test('recent sales stay ordered by creation and expose current debt/cancellation without changing records', () => {
  const { store, native, day } = fixture();
  const customer = store.addCustomer('Pelanggan uji');
  const old = store.checkout('recent-old', cart(10000), null, 10000, 'Tunai');
  day(2);
  const debt = store.checkout('recent-debt', cart(20000), customer, 5000, 'Tunai');
  day(3);
  const cancelled = store.checkout('recent-cancelled', cart(10000), null, 10000, 'Tunai');
  day(4);
  const paid = store.checkout('recent-paid', cart(30000), null, 30000, 'Transfer');
  day(5);
  store.cancelSale(cancelled, 'Salah transaksi uji', 'Tunai');
  store.payDebt('recent-repayment', customer, 5000, 'Tunai', 'Pelunasan sebagian');
  const before = store.snapshot();
  const recent = store.sales().slice(0, 3);
  assert.deepEqual(
    recent.map((s) => s.id),
    [paid, cancelled, debt],
  );
  assert.ok(!recent.some((s) => s.id === old));
  assert.equal(recent[0].balance, 0);
  assert.equal(recent[0].total, 30000);
  assert.ok(recent[1].cancelled_at);
  assert.equal(recent[1].total, 10000);
  assert.equal(recent[2].balance, 10000);
  assert.equal(recent[2].customer_name, 'Pelanggan uji');
  assert.deepEqual(store.snapshot(), before);
  native.close();
});

test('version 4 migration removes photo settings only and is idempotent', () => {
  const { store } = fixture();
  const saleId = store.checkout('photo-migration', cart(), null, 100000, 'Tunai');
  store.setSetting('storeName', 'Toko tetap');
  store.db.runSync(
    'INSERT INTO settings VALUES (?,?)',
    'productPhoto:legacy',
    'data:image/jpeg;base64,YQ==',
  );
  store.db.execSync('PRAGMA user_version=4');
  const before = store.snapshot();
  store.init();
  store.init();
  assert.equal(store.setting('productPhoto:legacy'), '');
  assert.equal(store.setting('storeName'), 'Toko tetap');
  const after = store.snapshot();
  assert.equal(after.version, 5);
  assert.deepEqual(after.tables, {
    ...before.tables,
    settings: before.tables.settings.filter((row) => row.key !== 'productPhoto:legacy'),
  });
  assert.equal(store.sale(saleId).total, 100000);
  assert.throws(() => store.setSetting('productPhoto:new', 'anything'), /tidak digunakan/);
});

test('version 4 restore discards validated legacy photos without mutating the backup', () => {
  const source = fixture().store;
  source.checkout('photo-restore', cart(), null, 100000, 'Tunai');
  const backup = source.snapshot();
  backup.version = 4;
  backup.tables.settings.push({
    key: 'productPhoto:old',
    value: `data:image/jpeg;base64,${Buffer.alloc(2048).toString('base64')}`,
  });
  const original = JSON.stringify(backup);
  const target = fixture().store;
  target.replaceSnapshot(backup);
  assert.equal(target.setting('productPhoto:old'), '');
  assert.deepEqual(target.snapshot().tables, source.snapshot().tables);
  assert.equal(JSON.stringify(backup), original);
});

test('corrupt legacy photo does not bypass restore validation or replace existing data', () => {
  const target = fixture().store;
  target.setSetting('storeName', 'Jangan diganti');
  const before = target.snapshot();
  const invalid = fixture().store.snapshot();
  invalid.version = 4;
  invalid.tables.settings.push({ key: 'productPhoto:old', value: 'https://invalid/photo.jpg' });
  assert.throws(() => target.replaceSnapshot(invalid), /Foto produk/);
  assert.deepEqual(target.snapshot(), before);
});

test('legacy CSV photo column is ignored and exports do not contain photos', () => {
  const store = fixture().store;
  const text = csv([
    ['kode_produk', 'nama', 'kategori', 'barcode', 'satuan', 'harga_jual', 'foto'],
    [
      'OLD',
      'Produk lama',
      'Umum',
      '',
      'pcs',
      5000,
      `data:image/jpeg;base64,${Buffer.alloc(2048).toString('base64')}`,
    ],
  ]);
  assert.throws(() => parseCsv(text), /CSV terlalu besar/);
  const preview = previewProducts(text, []);
  assert.deepEqual(preview.errors, []);
  assert.equal('photo' in preview.products[0], false);
  importProducts(store, text);
  assert.equal(store.products()[0].price, 5000);
  assert.equal(
    store.db.getAllSync('SELECT key FROM settings WHERE key LIKE ?', 'productPhoto:%').length,
    0,
  );
  assert.equal(parseCsv(templateCsv())[0].length, 6);
  const exported = productCsv(store.products());
  assert.equal(parseCsv(exported)[0].includes('foto'), false);
  assert.equal(exported.includes('base64'), false);
});

test('invalid product CSV remains atomic even when an ignored photo column is present', () => {
  const store = fixture().store;
  const before = store.snapshot();
  const text = csv([
    ['kode_produk', 'nama', 'kategori', 'barcode', 'satuan', 'harga_jual', 'foto'],
    ['ONE', 'Satu', 'Umum', '', 'pcs', 1000, 'ignored'],
    ['TWO', 'Dua', 'Umum', '', 'pcs', -2000, 'ignored'],
  ]);
  assert.throws(() => importProducts(store, text));
  assert.deepEqual(store.snapshot(), before);
});

test('photo cleanup migration rolls back its changes and schema version on failure', () => {
  const { store } = fixture();
  store.db.runSync(
    'INSERT INTO settings VALUES (?,?)',
    'productPhoto:keep-until-success',
    'data:image/jpeg;base64,YQ==',
  );
  store.db.execSync(`PRAGMA user_version=4;
    CREATE TRIGGER fail_photo_cleanup BEFORE DELETE ON settings BEGIN SELECT RAISE(ABORT, 'test failure'); END;`);
  assert.throws(() => store.init(), /test failure/);
  assert.equal(
    store.db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version,
    4,
  );
  assert.equal(store.setting('productPhoto:keep-until-success'), 'data:image/jpeg;base64,YQ==');
  store.db.execSync('DROP TRIGGER fail_photo_cleanup');
  store.init();
  assert.equal(store.setting('productPhoto:keep-until-success'), '');
});
