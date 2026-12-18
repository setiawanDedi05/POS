export const MAX_MONEY = 1_000_000_000_000;
export function money(value: number, allowZero = false): number {
  if (!Number.isSafeInteger(value) || value > MAX_MONEY || value < (allowZero ? 0 : 1)) {
    throw new Error('Nominal harus berupa Rupiah bulat dalam batas yang diizinkan.');
  }
  return value;
}
export function quantity(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 1_000_000) {
    throw new Error('Jumlah barang tidak valid.');
  }
  return value;
}
export function nominal(text: string, allowZero = false): number {
  if (!/^\d+$/.test(text)) {
    throw new Error('Isi nominal dengan angka tanpa titik atau koma.');
  }
  return money(Number(text), allowZero);
}
export const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
// Form state keeps digits; formatting never changes the stored Rupiah amount.
export function currencyInputValue(text: string, previous = ''): string {
  const value = text.replace(/^\s*Rp\s*/i, '').replace(/[\s\u00a0]/g, '');
  const before = currencyInputText(previous);
  let start = 0;
  let end = 0;
  while (start < before.length && start < text.length && before[start] === text[start]) {
    start++;
  }
  while (
    end < before.length - start &&
    end < text.length - start &&
    before[before.length - 1 - end] === text[text.length - 1 - end]
  ) {
    end++;
  }
  const editing =
    text.length - start - end <= 1 &&
    (text.match(/\./g)?.length ?? 0) <= (before.match(/\./g)?.length ?? 0);
  // Keep malformed pastes/decimals invalid; only edits of existing separators may be regrouped.
  if (
    !/^\d*$/.test(value) &&
    !/^\d{1,3}(\.\d{3})+$/.test(value) &&
    !(editing && /^[\d.]*$/.test(value))
  ) {
    return value;
  }
  return value.replace(/\./g, '').replace(/^0+(?=\d)/, '');
}
export function currencyInputText(value: string): string {
  if (!/^\d*$/.test(value)) {
    return value;
  }
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
export function required(text: string, label: string, max = 160): string {
  if (typeof text !== 'string' || !text.trim() || text.trim().length > max) {
    throw new Error(`${label} wajib diisi, maksimal ${max} karakter.`);
  }
  return text.trim();
}
export function localDay(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
