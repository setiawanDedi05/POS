import { MAX_MONEY } from '../../../shared/domain/money';

export function productOcrLines(readings: string[]): string[] {
  return [...new Set(readings.flatMap((text) => text.split(/\r?\n/)).map((line) => line.trim()))]
    .filter((line) => line.length > 0 && line.length <= 160)
    .slice(0, 60);
}

export function productOcrPrice(line: string): string | null {
  const value = line.replace(/^\s*(?:harga\s*:?\s*)?(?:Rp\.?\s*)?/i, '').trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,00)?$/.test(value)) {
    return null;
  }
  const amount = Number(value.replace(/,00$/, '').replace(/\./g, ''));
  return Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_MONEY ? String(amount) : null;
}
