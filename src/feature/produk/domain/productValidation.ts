import type { Product } from '../../../shared/domain/types';
// Indonesian case folding does not need locale-specific mappings.
const normalized = (value: string) => value.trim().toLowerCase();
export function productConflict(
  products: Product[],
  input: { id?: string; name: string; code: string; barcode: string | null },
) {
  const name = normalized(input.name);
  const code = normalized(input.code);
  const barcode = normalized(input.barcode?.trim() || input.code);
  const others = products.filter((p) => p.id !== input.id);
  const current = products.find((p) => p.id === input.id);
  if (
    (!current || normalized(current.name) !== name) &&
    name &&
    others.some((p) => normalized(p.name) === name)
  ) {
    return 'Produk sudah ada. Gunakan produk yang tersedia atau nama berbeda.';
  }
  if (
    code &&
    others.some((p) => normalized(p.code) === code || normalized(p.barcode ?? '') === code)
  ) {
    return 'Kode produk sudah digunakan.';
  }
  if (
    barcode &&
    others.some((p) => normalized(p.barcode ?? '') === barcode || normalized(p.code) === barcode)
  ) {
    return 'Barcode sudah digunakan produk lain.';
  }
  return '';
}
