import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productLabel, productLabelBatch } from '../src/feature/produk/domain/productLabel';
import { barcodeModuleDots, findBarcodeProduct } from '../src/feature/produk/domain/barcode';
import type { Product } from '../src/shared/domain/types';
const product: Product = {
  id: 'p',
  code: 'RKK-SMPR-001',
  name: 'Sampoerna Mild',
  category: 'Rokok',
  barcode: 'RKK-SMPR-001',
  unit: 'bungkus',
  price: 30000,
  active: 1,
};
test('label uses actual product barcode, name and price without changing product identity', () => {
  const before = JSON.stringify(product);
  const label = productLabel(product, '2');
  assert.equal(label.value, product.barcode);
  assert.equal(label.copies, 2);
  assert.ok(label.lines.includes(product.name));
  assert.ok(label.lines.some((l) => l.includes('30.000')));
  assert.ok((label.bits.length + 20) * label.moduleDots <= 384);
  assert.ok(label.moduleDots >= 2);
  assert.equal(JSON.stringify(product), before);
  assert.equal(productLabel({ ...product, barcode: '1234567890123' }, '1').value, '1234567890123');
  assert.equal(productLabel({ ...product, barcode: null }, '1').value, product.code);
});
test('invalid quantities and unprintable or over-wide barcodes fail before calling printer', () => {
  for (const value of ['0', '21', '1.5', '-1', '', '1e1', 'abc']) {
    assert.throws(() => productLabel(product, value));
  }
  assert.equal(productLabel(product, '20').copies, 20);
  for (const barcode of ['漢', '\n', 'A'.repeat(100)]) {
    assert.throws(() => productLabel({ ...product, barcode }, '1'));
  }
  assert.throws(() => productLabel({ ...product, name: 'a\n'.repeat(80) }, '1'));
});
test('thermal modules reserve ten-module quiet zones on both edges and never use one-dot bars', () => {
  assert.equal(barcodeModuleDots('10'.repeat(86)), 2);
  assert.throws(() => barcodeModuleDots('1'.repeat(173)));
  assert.throws(() => barcodeModuleDots('10x'));
  assert.throws(() => barcodeModuleDots(''));
});

test('printed legacy codes resolve to the same product without persisting a barcode', () => {
  const legacy = { ...product, barcode: null };
  const label = productLabel(legacy, '1');
  assert.equal(findBarcodeProduct([legacy], label.value)?.id, legacy.id);
  assert.equal(legacy.barcode, null);
  const external = { ...product, barcode: '1234567890123' };
  assert.equal(findBarcodeProduct([external], external.code), undefined);
  assert.equal(findBarcodeProduct([external], external.barcode)?.id, external.id);
});
test('ambiguous legacy code and another product barcode never select the wrong product', () => {
  const legacy = { ...product, barcode: null };
  const other = { ...product, id: 'other', code: 'OTHER', barcode: product.code };
  assert.throws(() => findBarcodeProduct([legacy, other], product.code));
  assert.equal(findBarcodeProduct([other], 'missing'), undefined);
});

test('batch preserves product order and quantity, validates every label before printing', () => {
  const other = { ...product, id: 'other', code: 'OTHER', barcode: 'OTHER' };
  const entries = [
    { product, copies: '2' },
    { product: other, copies: '3' },
  ];
  const before = JSON.stringify(entries);
  const labels = productLabelBatch(entries);
  assert.deepEqual(
    labels.map((l) => [l.product.id, l.copies]),
    [
      ['p', 2],
      ['other', 3],
    ],
  );
  assert.equal(JSON.stringify(entries), before);
  assert.throws(() => productLabelBatch([]));
  assert.throws(() => productLabelBatch([...entries, { product, copies: '1' }]));
  assert.throws(() =>
    productLabelBatch([
      { product, copies: '1' },
      { product: other, copies: '21' },
    ]),
  );
  const many = Array.from({ length: 6 }, (_, i) => ({
    product: { ...product, id: String(i) },
    copies: '20',
  }));
  assert.equal(productLabelBatch(many.slice(0, 5)).length, 5);
  assert.throws(() => productLabelBatch(many));
});
