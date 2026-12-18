import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productConflict } from '../src/feature/produk/domain/productValidation';
import type { Product } from '../src/shared/domain/types';
const product = { id: 'a', name: 'Kopi Susu', code: 'KOPI', barcode: '123', active: 0 } as Product;
const input = { name: 'Teh', code: 'TEH', barcode: null };
test('duplicate names ignore case and whitespace, including inactive products', () => {
  assert.match(productConflict([product], { ...input, name: ' kopi susu ' }), /Produk sudah ada/);
  assert.equal(productConflict([product], { ...product, id: 'a' }), '');
  assert.equal(productConflict([product], input), '');
});
test('codes and barcodes reject cross-field collisions without rejecting generated identity', () => {
  assert.match(productConflict([product], { ...input, code: 'kopi' }), /Kode/);
  assert.match(productConflict([product], { ...input, code: '123' }), /Kode/);
  assert.match(productConflict([product], { ...input, barcode: 'KOPI' }), /Barcode/);
  assert.match(productConflict([product], { ...input, barcode: '123' }), /Barcode/);
  assert.equal(productConflict([product], { ...input, barcode: 'TEH' }), '');
});
test('existing duplicate names from custom checkout remain editable without renaming', () => {
  const other = { ...product, id: 'b', code: 'KOPI-001', barcode: '456' };
  assert.equal(productConflict([product, other], { ...product, id: 'a' }), '');
  assert.match(
    productConflict([product, other], { ...input, id: 'new', name: 'Kopi Susu' }),
    /Produk sudah ada/,
  );
});

test('Indonesian uppercase names and codes remain case insensitive', () => {
  const item = { ...product, name: 'MI INSTAN', code: 'MI-001', barcode: 'ISI-123' };
  assert.match(productConflict([item], { ...input, name: ' mi instan ' }), /Produk sudah ada/);
  assert.match(productConflict([item], { ...input, code: 'mi-001' }), /Kode/);
  assert.match(productConflict([item], { ...input, barcode: 'isi-123' }), /Barcode/);
});
