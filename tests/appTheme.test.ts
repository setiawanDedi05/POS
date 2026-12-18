import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  colorContrast,
  DEFAULT_PRIMARY,
  normalizePrimary,
  primaryPresets,
  primaryTokens,
  validatePrimary,
} from '../src/shared/domain/appTheme';
import { createColors } from '../src/shared/ui/theme';

test('primary HEX normalization preserves the requested color and supports shorthand', () => {
  assert.equal(normalizePrimary(' 2563eb '), '#2563EB');
  assert.equal(normalizePrimary('#09a'), '#0099AA');
  assert.throws(() => normalizePrimary('red'));
  assert.throws(() => normalizePrimary('#12345'));
});

test('primary ink and surface derive from the selected color without changing the default theme', () => {
  assert.equal(primaryTokens(DEFAULT_PRIMARY).primaryInk, '#6020DA');
  assert.equal(primaryTokens(DEFAULT_PRIMARY).lavender, '#F1EBFC');
  const blue = primaryTokens('#2563eb');
  assert.equal(blue.primary, '#2563EB');
  assert.equal(blue.primaryInk, '#1E51C1');
  assert.equal(blue.lavender, '#EEF3FD');
});

test('all presets retain readable white buttons and ink on accent surfaces', () => {
  for (const preset of primaryPresets) {
    assert.equal(validatePrimary(preset.color), preset.color);
    const theme = primaryTokens(preset.color);
    assert.ok(colorContrast(theme.primary, '#FFFFFF') >= 4.5);
    assert.ok(colorContrast(theme.primary, theme.lavender) >= 4.5);
    assert.ok(colorContrast(theme.primaryInk, theme.lavender) >= 4.5);
  }
  assert.throws(() => validatePrimary('#FFFFFF'), /terlalu terang/);
  assert.throws(() => validatePrimary('#FFFF00'), /terlalu terang/);
});

test('invalid persisted colors fall back safely and semantic colors stay unchanged', () => {
  assert.equal(createColors('broken').primary, DEFAULT_PRIMARY);
  assert.equal(createColors('#ffffff').primary, DEFAULT_PRIMARY);
  const original = createColors(DEFAULT_PRIMARY);
  const changed = createColors('#2563EB');
  assert.equal(changed.mintInk, original.mintInk);
  assert.equal(changed.red, original.red);
  assert.equal(changed.peachInk, original.peachInk);
});
