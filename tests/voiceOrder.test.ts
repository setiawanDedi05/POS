import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bestVoiceOrder,
  createVoiceOrderParser,
  parseVoiceOrder,
} from '../src/feature/kasir/domain/voiceOrder';
import type { Product } from '../src/shared/domain/types';
import retailNames from './fixtures/voice-retail-products.json';

const products: Product[] = [
  {
    id: '1',
    code: 'RKK-SMPR-001',
    name: 'Sampoerna Mild 16',
    category: 'Rokok',
    barcode: '8990001',
    unit: 'bungkus',
    price: 35000,
    active: 1,
  },
  {
    id: '2',
    code: 'RKK-SMPR-002',
    name: 'Sampoerna Mild 16',
    category: 'Rokok',
    barcode: '8990002',
    unit: 'slop',
    price: 340000,
    active: 1,
  },
  {
    id: '3',
    code: 'MNM-AQ60-001',
    name: 'Aqua 600 ml',
    category: 'Minuman',
    barcode: '8990003',
    unit: 'botol',
    price: 4000,
    active: 1,
  },
  {
    id: '4',
    code: 'MKN-INDM-001',
    name: 'Indomie Goreng',
    category: 'Makanan Instan',
    barcode: '8990004',
    unit: 'pcs',
    price: 3500,
    active: 1,
  },
  {
    id: '5',
    code: 'RKK-DJRM-001',
    name: 'Djarum 76',
    category: 'Rokok',
    barcode: '8990005',
    unit: 'bungkus',
    price: 24000,
    active: 1,
  },
  {
    id: '6',
    code: 'MKN-OLD-001',
    name: 'Sampoerna Lama',
    category: 'Rokok',
    barcode: '8990006',
    unit: 'bungkus',
    price: 20000,
    active: 0,
  },
];

test('matches phonetic spelling sampurna mild 2 bungkus to Sampoerna Mild 16 bungkus', () => {
  const items = parseVoiceOrder('sampurna mild 2 bungkus', products);
  assert.equal(items.length, 1);
  assert.equal(items[0].qty, 2);
  assert.equal(items[0].unit, 'bungkus');
  assert.equal(items[0].matches[0]?.product.id, '1');
});

test('supports Indonesian number words, leading qty, and se- prefix units', () => {
  const a = parseVoiceOrder('dua botol aqua 600 ml', products);
  assert.equal(a[0].qty, 2);
  assert.equal(a[0].unit, 'botol');
  assert.equal(a[0].matches[0]?.product.id, '3');

  const b = parseVoiceOrder('sebungkus jarum 76', products);
  assert.equal(b[0].qty, 1);
  assert.equal(b[0].unit, 'bungkus');
  assert.equal(b[0].matches[0]?.product.id, '5');

  const c = parseVoiceOrder('indomi dua belas', products);
  assert.equal(c[0].qty, 12);
  assert.equal(c[0].matches[0]?.product.id, '4');
});

test('preserves numbers inside product name when no qty is spoken', () => {
  const items = parseVoiceOrder('djarum 76', products);
  assert.equal(items[0].qty, 1);
  assert.equal(items[0].matches[0]?.product.id, '5');

  const sizeOnly = parseVoiceOrder('akua 600 ml', products);
  assert.equal(sizeOnly[0].qty, 1);
  assert.equal(sizeOnly[0].matches[0]?.product.id, '3');
});

test('splits multiple items in one utterance and leaves unknown item unmatched for custom fallback', () => {
  const items = parseVoiceOrder(
    'sampurna mild 2 bungkus dan kerupuk udang 3 bungkus, aqua 600 ml 1 botol',
    products,
  );
  assert.equal(items.length, 3);
  assert.equal(items[0].matches[0]?.product.id, '1');
  assert.equal(items[0].qty, 2);
  assert.equal(items[1].query, 'kerupuk udang');
  assert.equal(items[1].qty, 3);
  assert.equal(items[1].unit, 'bungkus');
  assert.equal(items[1].matches.length, 0);
  assert.equal(items[2].matches[0]?.product.id, '3');
  assert.equal(items[2].qty, 1);
});

test('splits continuous multi-item speech without commas or conjunctions', () => {
  const a = parseVoiceOrder(
    'sampurna mild 2 bungkus aqua 600 ml 1 botol indomi goreng 3',
    products,
  );
  assert.equal(a.length, 3);
  assert.equal(a[0].matches[0]?.product.id, '1');
  assert.equal(a[0].qty, 2);
  assert.equal(a[1].matches[0]?.product.id, '3');
  assert.equal(a[1].qty, 1);
  assert.equal(a[2].matches[0]?.product.id, '4');
  assert.equal(a[2].qty, 3);

  const b = parseVoiceOrder(
    'dua bungkus sampurna mild satu botol aqua tiga pcs indomie goreng',
    products,
  );
  assert.equal(b.length, 3);
  assert.equal(b[0].matches[0]?.product.id, '1');
  assert.equal(b[0].qty, 2);
  assert.equal(b[1].matches[0]?.product.id, '3');
  assert.equal(b[1].qty, 1);
  assert.equal(b[2].matches[0]?.product.id, '4');
  assert.equal(b[2].qty, 3);

  const c = parseVoiceOrder('djarum 76 2 bungkus sampurna mild 2 aqua 1', products);
  assert.equal(c.length, 3);
  assert.equal(c[0].matches[0]?.product.id, '5');
  assert.equal(c[0].qty, 2);
  assert.equal(c[1].matches[0]?.product.id, '1');
  assert.equal(c[1].qty, 2);
  assert.equal(c[2].matches[0]?.product.id, '3');
  assert.equal(c[2].qty, 1);
  const d = parseVoiceOrder('dua bungkus aqua 600 ml satu bungkus sampurna mild 16', products);
  assert.equal(d.length, 2);
  assert.equal(d[0].matches[0]?.product.id, '3');
  assert.equal(d[0].qty, 2);
  assert.equal(d[1].matches[0]?.product.id, '1');
  assert.equal(d[1].qty, 1);
});

test('excludes inactive products and picks best speech recognition candidate', () => {
  const best = bestVoiceOrder(['sampurna lama 1 bungkus', 'sampoerna mild 16 1 bungkus'], products);
  assert.equal(best.transcript, 'sampoerna mild 16 1 bungkus');
  assert.equal(
    best.items[0].matches.some((m) => m.product.id === '6'),
    false,
  );
  assert.equal(best.items[0].matches[0]?.product.id, '1');
});

test('finalizes speech against the 877-product retail catalog without a long JS stall', () => {
  const catalog: Product[] = retailNames.map(([name, unit], i) => ({
    id: String(i),
    code: `TEST-${i}`,
    name,
    unit,
    category: 'Test',
    barcode: null,
    price: 1000,
    active: 1,
  }));
  assert.equal(catalog.length, 877);
  const start = performance.now();
  const best = bestVoiceOrder(
    [
      'sampurna mild dua bungkus aqua satu botol',
      'sampoerna mild dua bungkus aqua satu botol',
      'sampoerna a mild dua bungkus aqua satu botol',
    ],
    catalog,
  );
  const elapsed = performance.now() - start;
  assert.equal(best.items.length, 2);
  assert.equal(best.items[0].qty, 2);
  assert.ok(best.items[0].matches[0]?.product.name.includes('Sampoerna'));
  assert.ok(best.items[1].matches[0]?.product.name.includes('Aqua'));
  assert.ok(elapsed < 500, `Speech finalization blocked JS for ${Math.round(elapsed)} ms`);
});

test('opening and matching a retail catalog avoid per-word locale lowercasing on Hermes', (t) => {
  t.mock.method(String.prototype, 'toLocaleLowerCase', () => {
    throw new Error('Locale lowercasing stalls Hermes while opening the voice sheet');
  });
  const catalog: Product[] = retailNames.map(([name, unit], i) => ({
    id: String(i),
    code: `TEST-${i}`,
    name,
    unit,
    category: 'Test',
    barcode: null,
    price: 1000,
    active: 1,
  }));
  const parser = createVoiceOrderParser(catalog);
  assert.deepEqual(parser.parse(''), []);
  const items = parser.parse('SAMPOERNA MILD dua BUNGKUS');
  assert.equal(items[0].qty, 2);
  assert.equal(items[0].unit, 'bungkus');
  assert.ok(items[0].matches[0]?.product.name.includes('Sampoerna'));
});

test('opening an empty voice sheet does not prepare the entire catalog before the modal is shown', () => {
  let nameReads = 0;
  const product: Product = {
    ...products[0],
    get name() {
      nameReads++;
      return 'Sampoerna Mild 16';
    },
  };
  const parser = createVoiceOrderParser([product]);
  assert.deepEqual(parser.parse(''), []);
  assert.equal(nameReads, 0, 'Catalog preparation must wait for a non-empty transcript');
  assert.equal(parser.parse('sampoerna mild')[0].matches[0]?.product.id, product.id);
});
