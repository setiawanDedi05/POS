import type { Report, ReportKind } from './reports';

export type ReportBar = { key: string; label: string; amount: number; count: number };
const dayMs = 86_400_000;
const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
const descriptions: Record<ReportKind, string> = {
  Penjualan:
    'Nilai belanja pada tanggal penjualan, termasuk transaksi yang kemudian dibatalkan. Bukan uang yang diterima.',
  Pembayaran:
    'Uang diterima pada tanggal pembayaran, termasuk pelunasan kasbon. Pengembalian dicatat terpisah.',
  Pembatalan:
    'Nilai penjualan yang dibatalkan pada tanggal pembatalan, termasuk penjualan dari sebelum periode ini. Bukan jumlah uang dikembalikan.',
  Pengembalian:
    'Uang dikembalikan pada tanggal pengembalian, termasuk pengembalian dari transaksi sebelum periode ini.',
  'Kasbon saat ini':
    'Saldo pelanggan saat ini dari semua tanggal. Filter periode tidak berlaku untuk saldo ini.',
};

export function reportChart(report: Report, kind: ReportKind, start: string, end: string) {
  let bars: ReportBar[] = [];
  let interval = 1;
  if (kind === 'Kasbon saat ini') {
    bars = report.customers
      .filter((c) => c.balance > 0)
      .map((c) => ({ key: c.id, label: c.name, amount: c.balance, count: 1 }))
      .sort((a, b) => b.amount - a.amount || a.key.localeCompare(b.key));
  } else {
    const first = Date.parse(`${start}T00:00:00Z`);
    const days = Math.round((Date.parse(`${end}T00:00:00Z`) - first) / dayMs) + 1;
    interval = Math.ceil(days / 12);
    for (let offset = 0; offset < days; offset += interval) {
      const from = new Date(first + offset * dayMs).toISOString().slice(0, 10);
      const to = new Date(first + Math.min(offset + interval - 1, days - 1) * dayMs)
        .toISOString()
        .slice(0, 10);
      bars.push({
        key: from,
        label: from === to ? label(from) : `${label(from)} – ${label(to)}`,
        amount: 0,
        count: 0,
      });
    }
    const events =
      kind === 'Penjualan'
        ? report.sales.map((s) => ({ day: s.local_day, amount: s.total }))
        : kind === 'Pembatalan'
          ? report.cancellations.map((s) => ({ day: s.cancel_day!, amount: s.total }))
          : kind === 'Pembayaran'
            ? report.payments.map((p) => ({ day: p.local_day, amount: p.amount }))
            : report.refunds.map((r) => ({ day: r.local_day, amount: r.amount }));
    for (const event of events) {
      const index = Math.floor((Date.parse(`${event.day}T00:00:00Z`) - first) / dayMs / interval);
      if (bars[index]) {
        bars[index].amount += event.amount;
        bars[index].count++;
      }
    }
  }
  const total = bars.reduce((sum, b) => sum + b.amount, 0);
  const count = bars.reduce((sum, b) => sum + b.count, 0);
  const peak = bars.reduce<ReportBar | undefined>(
    (best, b) => (b.amount > 0 && (!best || b.amount > best.amount) ? b : best),
    undefined,
  );
  return {
    bars: kind === 'Kasbon saat ini' ? bars.slice(0, 5) : bars,
    total,
    count,
    peak,
    interval,
    description: descriptions[kind],
  };
}
