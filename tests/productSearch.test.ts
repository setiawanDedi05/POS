import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchCustomProducts } from '../src/feature/produk/domain/productSearch';
import type { Product } from '../src/shared/domain/types';
const products = [
  { id: 'a', name: 'Kopi Susu', code: 'MNM-KPSS', barcode: '123', active: 1 },
  { id: 'b', name: 'Kopi', code: 'KP', barcode: null, active: 0 },
  { id: 'c', name: 'Kopi', code: 'KP-001', barcode: '456', active: 1 },
] as Product[];
test('typing searches partial names, code and barcode without showing all products for blank input', () => {
  assert.deepEqual(searchCustomProducts(products, '   '), []);
  assert.deepEqual(
    searchCustomProducts(products, ' susu ').map((p) => p.id),
    ['a'],
  );
  assert.deepEqual(
    searchCustomProducts(products, 'mnm-kp').map((p) => p.id),
    ['a'],
  );
  assert.deepEqual(
    searchCustomProducts(products, '456').map((p) => p.id),
    ['c'],
  );
  assert.deepEqual(searchCustomProducts(products, 'tidak ada'), []);
  assert.deepEqual(searchCustomProducts(products, '%'), []);
});
test('exact names appear before partial matches, active first, without hiding inactive duplicates or mutating catalog', () => {
  assert.deepEqual(
    searchCustomProducts(products, ' KOPI ').map((p) => p.id),
    ['c', 'b', 'a'],
  );
  assert.deepEqual(
    products.map((p) => p.id),
    ['a', 'b', 'c'],
  );
});
