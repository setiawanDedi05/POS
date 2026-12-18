import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productCodeBase, uniqueProductCode } from '../src/feature/produk/domain/productCode';

test('product initials match category-brand example and ignore a repeated category prefix', () => {
  assert.equal(productCodeBase('Rokok', 'Sampoerna'), 'RKK-SMPR');
  assert.equal(productCodeBase(' rokok ', 'Rokok Sampoerna'), 'RKK-SMPR');
  assert.equal(productCodeBase('Minuman', 'Kopi Susu'), 'MNM-KPSS');
  assert.equal(productCodeBase('Umum', 'Kopi'), 'UMM-KP');
  assert.equal(productCodeBase('Rokok', 'Sampoerna 16'), 'RKK-SMPR');
  assert.throws(() => productCodeBase('Rokok', ' '));
});
test('unique suffixes consider case, used suffixes, and non-Latin fallback safely', () => {
  const base = productCodeBase('Rokok', 'Sampoerna');
  assert.equal(uniqueProductCode(base, []), 'RKK-SMPR');
  assert.equal(uniqueProductCode(base, ['rkk-smpr']), 'RKK-SMPR-001');
  assert.equal(
    uniqueProductCode(base, ['RKK-SMPR', 'RKK-SMPR-001', 'RKK-SMPR-003']),
    'RKK-SMPR-002',
  );
  assert.equal(productCodeBase('分類', '商品'), 'KAT-PROD');
});
