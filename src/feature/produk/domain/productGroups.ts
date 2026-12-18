import type { Product } from '../../../shared/domain/types';
import { RETAIL_CATEGORIES } from './categories';

export function groupProducts(products: Product[], category: string | null = null) {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    if (category !== null && product.category !== category) {
      continue;
    }
    const group = groups.get(product.category) ?? [];
    group.push(product);
    groups.set(product.category, group);
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b, 'id-ID'))
    .map(([title, data]) => ({ title, data }));
}
export function categoryTone(category: string) {
  const name = category.trim().toLowerCase();
  const index = RETAIL_CATEGORIES.findIndex((c) => c.toLowerCase() === name);
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  const hue = index >= 0 ? Math.round(index * 137.508) % 360 : hash % 360;
  return {
    backgroundColor: `hsl(${hue}, 55%, 92%)`,
    borderColor: `hsl(${hue}, 40%, 45%)`,
    color: `hsl(${hue}, 50%, 24%)`,
  };
}
