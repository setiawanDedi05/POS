import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productOcrLines, productOcrPrice } from '../src/feature/produk/domain/productOcr';

test('OCR preserves distinct lines, removes repeated camera readings and bounds input', () => {
  assert.deepEqual(productOcrLines([' Kopi Susu\nRp 15.000', 'Kopi Susu\r\n', 'x'.repeat(161)]), [
    'Kopi Susu',
    'Rp 15.000',
  ]);
  assert.equal(productOcrLines(Array.from({ length: 100 }, (_, i) => String(i))).length, 60);
});

test('OCR prices accept integer Rupiah and Indonesian grouping without guessing from mixed text', () => {
  for (const text of ['Rp 15.000', 'Harga: Rp15.000,00', '15000']) {
    assert.equal(productOcrPrice(text), '15000');
  }
  for (const text of [
    '250 ml',
    'Rp 15.000,50',
    '15.00',
    '-100',
    '0',
    '1000000000001',
    'Kopi 15000',
    '15k',
    '',
  ]) {
    assert.equal(productOcrPrice(text), null, text);
  }
});
