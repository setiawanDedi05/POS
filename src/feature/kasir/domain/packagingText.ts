import type { Product } from '../../../shared/domain/types';

const units = new Set([
  'g',
  'gr',
  'gram',
  'kg',
  'ml',
  'l',
  'lt',
  'liter',
  'pcs',
  'pc',
  'isi',
  'batang',
]);

function tokens(value: string): string[] {
  return (
    value
      .normalize('NFKD')
      .toLowerCase()
      .replace(/\p{M}/gu, '')
      .replace(/(\d)([a-z])/g, '$1 $2')
      .replace(/([a-z])(\d)/g, '$1 $2')
      .match(/[a-z0-9]+/g) ?? []
  );
}

function sizes(value: string): string[] {
  const normalized = value.toLowerCase().replace(/(\d),(\d)/g, '$1.$2');
  return Array.from(
    normalized.matchAll(/\b(\d+(?:\.\d+)?)\s*(kg|gram|gr|g|ml|liter|lt|l|batang)\b/g),
    (match) => {
      const unit = match[2];
      const volume = ['ml', 'liter', 'lt', 'l'].includes(unit);
      const multiplier = ['kg', 'liter', 'lt', 'l'].includes(unit) ? 1000 : 1;
      let dimension = 'weight';
      if (unit === 'batang') {
        dimension = 'count';
      } else if (volume) {
        dimension = 'volume';
      }
      return `${dimension}:${Math.round(Number(match[1]) * multiplier)}`;
    },
  );
}

function catalogSizes(name: string): string[] {
  const measured = sizes(name);
  const trailingCount = name.trim().match(/\s(\d+)$/)?.[1];
  if (!measured.length && trailingCount) {
    return [`count:${Number(trailingCount)}`];
  }
  return measured;
}

export function matchPackagingText(text: string, products: Product[]): Product[] {
  const input = text.slice(0, 10000);
  const recognized = new Set(tokens(input));
  const recognizedSizes = sizes(input);
  const catalog = products
    .filter((product) => product.active === 1)
    .map((product, index) => ({
      product,
      index,
      sizes: catalogSizes(product.name),
      words: [...new Set(tokens(product.name))].filter(
        (word) => /[a-z]/.test(word) && word.length > 1 && !units.has(word),
      ),
    }));
  const frequency = new Map<string, number>();
  for (const item of catalog) {
    for (const word of item.words) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }
  const familyWords = new Map<string, Set<string>>();
  const familyCounts = new Map<string, Set<string>>();
  for (const item of catalog) {
    const anchor = item.words[0];
    if (!anchor) {
      continue;
    }
    const words = familyWords.get(anchor) ?? new Set<string>();
    const counts = familyCounts.get(anchor) ?? new Set<string>();
    item.words.forEach((word) => words.add(word));
    item.sizes
      .filter((size) => size.startsWith('count:'))
      .forEach((size) => counts.add(size.split(':')[1]));
    familyWords.set(anchor, words);
    familyCounts.set(anchor, counts);
  }
  return catalog
    .map((item) => {
      let total = 0;
      let matched = 0;
      for (const word of item.words) {
        // Common catalog words carry less evidence than a brand or distinctive variant.
        const weight = 1 + Math.log((catalog.length + 1) / (frequency.get(word)! + 1));
        total += weight;
        if (recognized.has(word)) {
          matched += weight;
        }
      }
      const productSizes = item.sizes;
      const anchor = item.words[0];
      const count = productSizes.find((size) => size.startsWith('count:'))?.split(':')[1];
      const matchingCount = count !== undefined && recognized.has(count);
      const conflictingCount =
        count !== undefined &&
        !matchingCount &&
        [...(familyCounts.get(anchor) ?? [])].some((value) => recognized.has(value));
      const conflictingVariant = [...(familyWords.get(anchor) ?? [])].some(
        (word) => recognized.has(word) && !item.words.includes(word),
      );
      const conflictingSize = productSizes.some((size) => {
        const dimension = size.split(':')[0];
        return (
          recognizedSizes.some((value) => value.startsWith(`${dimension}:`)) &&
          !recognizedSizes.includes(size)
        );
      });
      const sizeMatch = productSizes.some((size) => recognizedSizes.includes(size));
      return {
        ...item,
        score: total ? matched / total : 0,
        conflictingSize: conflictingSize || conflictingCount || conflictingVariant,
        sizeMatch: sizeMatch || matchingCount,
      };
    })
    .filter((item) => recognized.has(item.words[0]) && item.score >= 0.3 && !item.conflictingSize)
    .sort(
      (left, right) =>
        right.score - left.score ||
        Number(right.sizeMatch) - Number(left.sizeMatch) ||
        left.index - right.index,
    )
    .slice(0, 5)
    .map((item) => item.product);
}

export function matchPackagingReadings(readings: string[], products: Product[]): Product[] {
  const candidates = new Map<string, { product: Product; votes: number; rank: number }>();
  // Match frames separately: a misread variant must not invalidate a correct earlier frame.
  for (const text of readings.slice(0, 12)) {
    const matches = matchPackagingText(text, products);
    matches.forEach((product, rank) => {
      const previous = candidates.get(product.id);
      candidates.set(product.id, {
        product,
        votes: (previous?.votes ?? 0) + 1,
        rank: Math.min(previous?.rank ?? rank, rank),
      });
    });
  }
  return [...candidates.values()]
    .sort((left, right) => right.votes - left.votes || left.rank - right.rank)
    .slice(0, 5)
    .map((item) => item.product);
}
