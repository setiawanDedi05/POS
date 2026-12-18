import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barcodeBits } from '../src/feature/produk/domain/barcode';
test('CODE128 object encoder runs without DOM and includes valid start/stop patterns', () => {
  for (const value of ['RKK-SMPR', 'RKK-SMPR-001', '1234567890']) {
    const bits = barcodeBits(value);
    assert.match(bits, /^[01]+$/);
    assert.ok(bits.length > 50);
    assert.ok(bits.endsWith('1100011101011'));
    assert.equal(barcodeBits(value), bits);
  }
  assert.notEqual(barcodeBits('RKK-SMPR'), barcodeBits('RKK-SMPR-001'));
  for (const invalid of ['', '\n', '漢', 'A'.repeat(101)]) {
    assert.throws(() => barcodeBits(invalid));
  }
});
