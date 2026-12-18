export const DEFAULT_PRIMARY = '#7028FF';
export const PRIMARY_COLOR_SETTING = 'primaryColor';
export const primaryPresets = [
  { label: 'Ungu', color: DEFAULT_PRIMARY },
  { label: 'Biru', color: '#2563EB' },
  { label: 'Hijau', color: '#0F766E' },
  { label: 'Jingga', color: '#C2410C' },
  { label: 'Merah', color: '#B91C1C' },
  { label: 'Merah muda', color: '#BE185D' },
];

export function normalizePrimary(value: string) {
  const input = value.trim().replace(/^#/, '');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(input)) {
    throw new Error('Gunakan kode warna HEX, contoh #7028FF.');
  }
  const hex = input.length === 3 ? [...input].map((part) => part + part).join('') : input;
  return `#${hex.toUpperCase()}`;
}

function channels(hex: string) {
  return [1, 3, 5].map((position) => parseInt(hex.slice(position, position + 2), 16));
}

export function mixColor(color: string, target: string, amount: number) {
  const destination = channels(target);
  const values = channels(color).map((value, index) =>
    Math.round(value + (destination[index] - value) * amount),
  );
  return `#${values
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

function luminance(color: string) {
  const values = channels(color).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

export function colorContrast(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function validatePrimary(value: string) {
  const color = normalizePrimary(value);
  const surface = color === DEFAULT_PRIMARY ? '#F1EBFC' : mixColor(color, '#FFFFFF', 0.92);
  if (colorContrast(color, '#FFFFFF') < 4.5 || colorContrast(color, surface) < 4.5) {
    throw new Error('Warna terlalu terang untuk tulisan putih. Pilih warna yang lebih gelap.');
  }
  return color;
}

export function primaryTokens(value: string) {
  const primary = validatePrimary(value);
  return {
    primary,
    primaryInk: primary === DEFAULT_PRIMARY ? '#6020DA' : mixColor(primary, '#000000', 0.18),
    lavender: primary === DEFAULT_PRIMARY ? '#F1EBFC' : mixColor(primary, '#FFFFFF', 0.92),
    primaryMuted: primary === DEFAULT_PRIMARY ? '#B995FC' : mixColor(primary, '#FFFFFF', 0.55),
  };
}
