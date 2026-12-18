import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addProduct,
  cartTotal,
  changeQuantity,
  customItem,
  paymentSummary,
} from '../src/feature/kasir/domain/cart';
import type { Product } from '../src/shared/domain/types';
const product: Product = {
  id: 'p1',
  code: 'KOPI',
  name: 'Kopi',
  price: 15000,
  unit: 'pcs',
  category: 'Umum',
  barcode: '1234',
  active: 1,
};
test('catalog selection merges same product, custom remains separate and quantities preserve totals', () => {
  let cart = addProduct([], product, 'row-1', 3);
  cart = addProduct(cart, product, 'unused', 2);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].qty, 5);
  assert.equal(cart[0].key, 'row-1');
  cart = [...cart, customItem('custom', 'Kopi', '10000', '2')];
  assert.equal(cart.length, 2);
  assert.equal(cartTotal(cart), 95000);
  cart = changeQuantity(cart, 'row-1', 1);
  assert.equal(cartTotal(cart), 35000);
  assert.equal(cartTotal([]), 0);
});
test('changed/inactive products and invalid quantities never mutate original cart', () => {
  const cart = addProduct([], product, 'row-1');
  assert.throws(() => addProduct(cart, { ...product, price: 17000 }, 'new'));
  assert.throws(() => addProduct(cart, { ...product, active: 0 }, 'new'));
  assert.throws(() => changeQuantity(cart, 'row-1', 0));
  assert.throws(() => changeQuantity(cart, 'row-1', 1.5));
  assert.throws(() => changeQuantity(cart, 'row-1', 1_000_001));
  assert.equal(cart[0].price, 15000);
  assert.equal(cart[0].qty, 1);
});
test('payment preview matches cash change, partial/full credit and non-cash boundaries', () => {
  assert.deepEqual(paymentSummary(100000, '120000', 'Tunai'), {
    tendered: 120000,
    paid: 100000,
    change: 20000,
    debt: 0,
  });
  assert.deepEqual(paymentSummary(100000, '40000', 'Transfer'), {
    tendered: 40000,
    paid: 40000,
    change: 0,
    debt: 60000,
  });
  assert.deepEqual(paymentSummary(100000, '0', 'QRIS'), {
    tendered: 0,
    paid: 0,
    change: 0,
    debt: 100000,
  });
  for (const invalid of ['', '-1', '1.5', '10.000', 'NaN', '1000000000001']) {
    assert.throws(() => paymentSummary(100000, invalid, 'Tunai'));
  }
  assert.throws(() => paymentSummary(100000, '120000', 'QRIS'));
});
test('custom product input trims names and rejects missing or unsafe values', () => {
  assert.deepEqual(customItem('c', '  Roti  ', '10000', '2'), {
    key: 'c',
    name: 'Roti',
    price: 10000,
    unit: 'pcs',
    qty: 2,
    category: 'Umum',
  });
  assert.throws(() => customItem('c', ' ', '10000', '1'));
  assert.throws(() => customItem('c', 'Roti', '0', '1'));
  assert.throws(() => customItem('c', 'Roti', '10000', '0'));
  assert.throws(() => customItem('c', 'Roti', '1000000000000', '2'));
});
