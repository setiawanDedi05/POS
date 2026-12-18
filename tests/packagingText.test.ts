import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  matchPackagingReadings,
  matchPackagingText,
} from '../src/feature/kasir/domain/packagingText';
import retailNames from './fixtures/voice-retail-products.json';
import type { Product } from '../src/shared/domain/types';

const products: Product[] = ['Aqua 600 ml', 'Aqua 1500 ml', 'Indomie Goreng Original 85 g'].map(
  (name, index) => ({
    id: String(index),
    name,
    code: String(index),
    barcode: '',
    category: 'Umum',
    unit: 'pcs',
    price: 5000,
    active: 1,
  }),
);

test('OCR ranks matching package size first without catalog photos', () => {
  assert.equal(matchPackagingText('AQUA\n600ml\nAIR MINERAL', products)[0].id, '0');
  assert.equal(matchPackagingText('INDOMIE GORENG ORIGINAL 85g', products)[0].id, '2');
});

test('empty, unrelated, or numeric-only text does not suggest products', () => {
  for (const text of ['', 'komposisi informasi nilai gizi', '600 ml 85 g']) {
    assert.deepEqual(matchPackagingText(text, products), []);
  }
});

test('partial brand suggests variants for confirmation and excludes inactive products', () => {
  assert.equal(matchPackagingText('aqua', products).length, 2);
  assert.deepEqual(matchPackagingText('aqua 600 ml', [{ ...products[0], active: 0 }]), []);
  assert.equal(matchPackagingText('aqua ml', products).length, 2);
});

test('ties preserve catalog order and candidates are limited to five', () => {
  const duplicates = Array.from({ length: 8 }, (_, index) => ({
    ...products[0],
    id: String(index),
  }));
  assert.deepEqual(
    matchPackagingText('AQUA 600ML', duplicates).map((item) => item.id),
    ['0', '1', '2', '3', '4'],
  );
});

test('explicit size excludes the conflicting package rather than merely ranking it lower', () => {
  assert.deepEqual(
    matchPackagingText('AQUA 600 ml', products).map((item) => item.id),
    ['0'],
  );
  assert.deepEqual(matchPackagingText('AQUA 330 ml', products), []);
  assert.deepEqual(
    matchPackagingText('AQUA 1,5 liter', products).map((item) => item.id),
    ['1'],
  );
});

test('shared descriptors and units do not substitute for a missing brand or variant', () => {
  const catalog = [
    'Bimoli Minyak Goreng 1 L',
    'Sania Minyak Goreng 1 L',
    'Indomie Goreng Original 85 g',
    'Indomie Goreng Pedas 85 g',
  ].map((name, index) => ({
    ...products[0],
    id: String(index),
    name,
  }));
  assert.deepEqual(
    matchPackagingText('BIMOLI MINYAK GORENG 1L', catalog).map((item) => item.id),
    ['0'],
  );
  assert.deepEqual(
    matchPackagingText('INDOMIE GORENG ORIGINAL 85g', catalog).map((item) => item.id),
    ['2'],
  );
  assert.deepEqual(matchPackagingText('MINYAK GORENG 1L', catalog), []);
});

test('equivalent metric sizes match and nutrition numbers do not replace product identity', () => {
  assert.deepEqual(
    matchPackagingText('INDOMIE GORENG ORIGINAL 0.085 kg protein 5 g', products).map(
      (item) => item.id,
    ),
    ['2'],
  );
  assert.deepEqual(matchPackagingText('komposisi goreng original 85 g', products), []);
});

test('Sampoerna Mild 16 excludes 12 sticks, other Mild brands, and other Sampoerna families', () => {
  const catalog: Product[] = retailNames.map(([name, unit], index) => ({
    ...products[0],
    id: String(index),
    name,
    unit,
  }));
  const result = matchPackagingText('SAMPOERNA\nA MILD\n16', catalog);
  assert.ok(result.length > 0);
  assert.ok(
    result.every(
      (item) => item.name.includes('Sampoerna A Mild') && item.name.includes('16 Batang'),
    ),
  );
  assert.deepEqual(
    matchPackagingText('SAMPOERNA A MILD MERAH 16 BATANG', catalog).map((item) => item.name.trim()),
    ['Sampoerna A Mild Merah 16 Batang'],
  );
  assert.deepEqual(
    matchPackagingText('AQUA 600ML', catalog).map((item) => item.name),
    ['Aqua Air Mineral 600 ml'],
  );
});

test('catalog names with a bare pack count still distinguish 12 and 16', () => {
  const catalog = ['Sampoerna Mild 12', 'Sampoerna Mild 16'].map((name, index) => ({
    ...products[0],
    id: String(index),
    name,
  }));
  assert.deepEqual(
    matchPackagingText('SAMPOERNA MILD 16', catalog).map((item) => item.name),
    ['Sampoerna Mild 16'],
  );
});

test('main package identity alone returns variants without requiring small pack details', () => {
  const catalog: Product[] = retailNames.map(([name, unit], index) => ({
    ...products[0],
    id: String(index),
    name,
    unit,
  }));
  const result = matchPackagingText('SAMPOERNA\nMILD', catalog);
  assert.ok(result.length > 1);
  assert.ok(result.every((item) => item.name.includes('Sampoerna A Mild')));
  assert.ok(result.some((item) => item.name.includes('12 Batang')));
  assert.ok(result.some((item) => item.name.includes('16 Batang')));
});

test('correct first OCR frame survives two bad later readings', () => {
  assert.deepEqual(
    matchPackagingReadings(['AQUA 600 ML', 'AQVA 60O', 'unrelated text'], products).map(
      (item) => item.id,
    ),
    ['0'],
  );
});

test('conflicting OCR frames suggest both sizes without merging their evidence', () => {
  assert.deepEqual(
    matchPackagingReadings(['AQUA 600 ML', 'AQUA 1500 ML'], products).map((item) => item.id),
    ['0', '1'],
  );
});

test('repeated matches rank first while a one-off correct candidate remains available', () => {
  const result = matchPackagingReadings(['AQUA 600 ML', 'AQUA 1500 ML', 'AQUA 1500 ML'], products);
  assert.deepEqual(
    result.map((item) => item.id),
    ['1', '0'],
  );
  assert.deepEqual(matchPackagingReadings(['', 'unrelated'], products), []);
  assert.deepEqual(matchPackagingReadings([], products), []);
});
