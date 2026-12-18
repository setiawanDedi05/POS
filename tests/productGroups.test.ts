import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categoryTone, groupProducts } from '../src/feature/produk/domain/productGroups';
import { RETAIL_CATEGORIES } from '../src/feature/produk/domain/categories';
import type { Product } from '../src/shared/domain/types';
test('groups products by category without losing rows or mutating search results', () => {
  const products = [
    { id: '1', category: 'Rokok' },
    { id: '2', category: 'Minuman' },
    { id: '3', category: 'Rokok' },
  ] as Product[];
  assert.deepEqual(
    groupProducts(products).map((g) => [g.title, g.data.map((p) => p.id)]),
    [
      ['Minuman', ['2']],
      ['Rokok', ['1', '3']],
    ],
  );
  assert.equal(products[0].id, '1');
  assert.deepEqual(groupProducts([]), []);
});
test('retail category colors are distinct and stable independently of list order', () => {
  assert.equal(
    new Set(RETAIL_CATEGORIES.map((c) => categoryTone(c).borderColor)).size,
    RETAIL_CATEGORIES.length,
  );
  assert.deepEqual(categoryTone(' Rokok '), categoryTone('rokok'));
  assert.deepEqual(categoryTone('Kategori baru'), categoryTone('Kategori baru'));
});
test('selected category filters exact groups while keeping the product search results intact', () => {
  const products = [
    { id: '1', category: 'Rokok' },
    { id: '2', category: 'Minuman' },
    { id: '3', category: 'Rokok Premium' },
  ] as Product[];
  assert.deepEqual(
    groupProducts(products, 'Rokok').map((g) => g.data.map((p) => p.id)),
    [['1']],
  );
  assert.deepEqual(groupProducts(products, 'Kategori kosong'), []);
  assert.equal(groupProducts(products, null).length, 3);
  assert.equal(products.length, 3);
});
