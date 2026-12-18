import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  currencyInputText,
  currencyInputValue,
  MAX_MONEY,
  nominal,
  rupiah,
} from '../src/shared/domain/money';
import { customItem, paymentSummary } from '../src/feature/kasir/domain/cart';

test('typing Rupiah formats thousands while state and calculations keep integer digits', () => {
  let value = '';
  for (const digit of '1234567') {
    value = currencyInputValue(currencyInputText(value) + digit, value);
  }
  assert.equal(value, '1234567');
  assert.equal(currencyInputText(value), '1.234.567');
  assert.equal(nominal(value), 1234567);
  const price = currencyInputValue('Rp 15.000');
  assert.equal(customItem('c', 'Kopi', price, '2').price, 15000);
  assert.deepEqual(paymentSummary(30000, currencyInputValue('Rp 50.000'), 'Tunai'), {
    tendered: 50000,
    paid: 30000,
    change: 20000,
    debt: 0,
  });
});
test('Rupiah input handles clearing, leading zeros, regrouping after deletion and maximum amount', () => {
  assert.equal(currencyInputValue(''), '');
  assert.equal(currencyInputText(''), '');
  assert.equal(currencyInputValue('00015'), '15');
  assert.equal(currencyInputValue('00'), '0');
  assert.equal(currencyInputValue('1.00', '1000'), '100');
  assert.equal(currencyInputText(currencyInputValue('1.00', '1000')), '100');
  assert.equal(nominal(currencyInputValue(rupiah(MAX_MONEY))), MAX_MONEY);
  assert.equal(nominal(currencyInputValue('0'), true), 0);
  assert.throws(() => nominal(currencyInputValue('0')));
  assert.throws(() => nominal(currencyInputValue('1.000.000.000.001')));
});
test('malformed pastes, fractions and negatives remain invalid instead of becoming another amount', () => {
  for (const text of [
    '-100',
    'Rp -10.000',
    '1,5',
    '15.000,50',
    '1.5',
    '12.34',
    '1234.567',
    'abc',
    '1e3',
  ]) {
    const value = currencyInputValue(text);
    assert.throws(() => nominal(value, true), text);
    assert.equal(currencyInputText(value), value);
  }
  assert.throws(() => nominal(currencyInputValue('1.', '1')));
  // Changing an already formatted value by one key is not the same as pasting a decimal.
  assert.equal(currencyInputValue('1.2345', '1234'), '12345');
});
