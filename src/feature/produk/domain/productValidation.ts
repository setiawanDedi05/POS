import type { Product } from '../../../shared/domain/types';
const normalized = (value: string) => value.trim().toLocaleLowerCase('id-ID');
export function productConflict(
  products: Product[],
  input: { id?: string; name: string; code: string; barcode: string | null },
) {
  const others = products.filter((p) => p.id !== input.id);
  const current = products.find((p) => p.id === input.id);
  if (
    (!current || normalized(current.name) !== normalized(input.name)) &&
    normalized(input.name) &&
    others.some((p) => normalized(p.name) === normalized(input.name))
  ) {
    return 'Produk sudah ada. Gunakan produk yang tersedia atau nama berbeda.';
  }
  if (
    input.code.trim() &&
    others.some(
      (p) =>
        normalized(p.code) === normalized(input.code) ||
        normalized(p.barcode ?? '') === normalized(input.code),
    )
  ) {
    return 'Kode produk sudah digunakan.';
  }
  const barcode = input.barcode?.trim() || input.code.trim();
  if (
    barcode &&
    others.some(
      (p) =>
        normalized(p.barcode ?? '') === normalized(barcode) ||
        normalized(p.code) === normalized(barcode),
    )
  ) {
    return 'Barcode sudah digunakan produk lain.';
  }
  return '';
}
