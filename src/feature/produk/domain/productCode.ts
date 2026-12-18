import { required } from '../../../shared/domain/money';

function words(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}
function initials(value: string, length: number, fallback: string) {
  const letters = value.replace(/[^A-Z0-9]/g, '');
  return (letters ? letters[0] + letters.slice(1).replace(/[AEIOU]/g, '') : fallback).slice(
    0,
    length,
  );
}
export function productCodeBase(category: string, name: string) {
  const group = words(required(category, 'Kategori'));
  let product = words(required(name, 'Nama produk'));
  if (group && product.startsWith(`${group} `)) {
    product = product.slice(group.length + 1);
  }
  return `${initials(group, 3, 'KAT')}-${initials(product, 4, 'PROD')}`;
}
export function uniqueProductCode(base: string, existing: readonly string[]) {
  const used = new Set(existing.map((code) => code.toUpperCase()));
  if (!used.has(base)) {
    return base;
  }
  let suffix = 1;
  while (used.has(`${base}-${String(suffix).padStart(3, '0')}`)) {
    suffix++;
  }
  return `${base}-${String(suffix).padStart(3, '0')}`;
}
