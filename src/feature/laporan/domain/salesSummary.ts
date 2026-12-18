import type { Sale } from '../../../shared/domain/types';
export type SummaryPeriod = 'day' | 'week' | 'month';
export function summaryRange(period: SummaryPeriod, today: string) {
  let start = today;
  if (period === 'month') {
    start = `${today.slice(0, 7)}-01`;
  }
  if (period === 'week') {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    start = date.toISOString().slice(0, 10);
  }
  return { start, end: today };
}
export function salesSummary(
  sales: ReadonlyArray<Pick<Sale, 'total' | 'initial_paid' | 'method'>>,
) {
  const segments = [
    { key: 'Tunai', label: 'Tunai saat transaksi', amount: 0 },
    { key: 'Transfer', label: 'Transfer saat transaksi', amount: 0 },
    { key: 'QRIS', label: 'QRIS saat transaksi', amount: 0 },
    { key: 'Kasbon', label: 'Kasbon awal', amount: 0 },
  ];
  let total = 0;
  for (const sale of sales) {
    total += sale.total;
    segments.find((s) => s.key === sale.method)!.amount += sale.initial_paid;
    segments[3].amount += sale.total - sale.initial_paid;
  }
  let offset = 0;
  return {
    total,
    count: sales.length,
    segments: segments.map((segment) => {
      const fraction = total ? segment.amount / total : 0;
      const result = { ...segment, fraction, offset };
      offset += fraction;
      return result;
    }),
  };
}
