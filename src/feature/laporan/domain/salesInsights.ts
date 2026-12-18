import type { Report } from './reports';

const dayMs = 86_400_000;
export type TopProduct = {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  amount: number;
};

export function salesTrend(report: Report, start: string, end: string) {
  const first = Date.parse(`${start}T00:00:00Z`);
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - first) / dayMs) + 1;
  if (!Number.isFinite(days) || days < 1) {
    throw new Error('Rentang grafik penjualan tidak valid.');
  }
  const interval = Math.ceil(days / 31);
  const bars = Array.from({ length: Math.ceil(days / interval) }, (_, index) => {
    const from = new Date(first + index * interval * dayMs).toISOString().slice(0, 10);
    const to = new Date(first + Math.min((index + 1) * interval - 1, days - 1) * dayMs)
      .toISOString()
      .slice(0, 10);
    return { key: from, from, to, amount: 0, count: 0 };
  });
  for (const sale of report.sales) {
    if (sale.cancelled_at) {
      continue;
    }
    const day = Date.parse(`${sale.local_day}T00:00:00Z`);
    const bar = bars[Math.floor((day - first) / dayMs / interval)];
    if (bar) {
      bar.amount += sale.total;
      bar.count += 1;
    }
  }
  return {
    bars,
    interval,
    total: bars.reduce((sum, bar) => sum + bar.amount, 0),
    count: bars.reduce((sum, bar) => sum + bar.count, 0),
    peak: bars.reduce((maximum, bar) => Math.max(maximum, bar.amount), 0),
  };
}

export function topProducts(report: Report): TopProduct[] {
  const activeSales = new Set(
    report.sales.filter((sale) => !sale.cancelled_at).map((sale) => sale.id),
  );
  const products = new Map<string, TopProduct>();
  for (const item of report.items) {
    if (!activeSales.has(item.sale_id)) {
      continue;
    }
    // Different unit snapshots must not be added as if they were the same unit.
    const key = JSON.stringify([item.product_id, item.unit]);
    const product = products.get(key) ?? {
      id: key,
      name: item.name,
      unit: item.unit,
      quantity: 0,
      amount: 0,
    };
    product.name = item.name;
    product.quantity += item.qty;
    product.amount += item.subtotal;
    products.set(key, product);
  }
  return [...products.values()]
    .sort(
      (a, b) =>
        b.quantity - a.quantity ||
        b.amount - a.amount ||
        a.name.localeCompare(b.name, 'id-ID') ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 5);
}
