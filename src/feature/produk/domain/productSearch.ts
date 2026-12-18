import type { Product } from '../../../shared/domain/types';
const normalized = (value: string) => value.trim().toLocaleLowerCase('id-ID');
export function searchCustomProducts(products: Product[], query: string) {
  const term = normalized(query);
  if (!term) {
    return [];
  }
  return products
    .filter((p) =>
      [p.name, p.code, p.barcode ?? ''].some((value) => normalized(value).includes(term)),
    )
    .sort(
      (a, b) =>
        Number(normalized(b.name) === term) - Number(normalized(a.name) === term) ||
        b.active - a.active ||
        a.name.localeCompare(b.name, 'id-ID') ||
        a.id.localeCompare(b.id),
    );
}
