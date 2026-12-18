import type { Store } from '../../../shared/data/store';
import { csv } from '../../../shared/domain/csvFormat';
export type Report = ReturnType<Store['report']>;
export const reportKinds = [
  'Penjualan',
  'Pembayaran',
  'Pembatalan',
  'Pengembalian',
  'Kasbon saat ini',
] as const;
export type ReportKind = (typeof reportKinds)[number];
export function reportCsv(report: Report, kind: ReportKind) {
  if (kind === 'Pembayaran') {
    return csv([
      [
        'id_pembayaran',
        'tanggal_lokal',
        'waktu_utc',
        'id_pelanggan',
        'id_penjualan',
        'jenis',
        'metode',
        'diterima',
        'catatan',
        'dibatalkan_pada',
      ],
      ...report.payments.map((p) => [
        p.id,
        p.local_day,
        p.created_at,
        p.customer_id,
        p.sale_id,
        p.sale_id ? 'Penjualan' : 'Pelunasan kasbon',
        p.method,
        p.amount,
        p.note,
        p.cancelled_at,
      ]),
    ]);
  }
  if (kind === 'Pembatalan') {
    return csv([
      ['id_penjualan', 'nomor', 'tanggal_pembatalan', 'waktu_utc', 'nilai_penjualan', 'alasan'],
      ...report.cancellations.map((s) => [
        s.id,
        s.number,
        s.cancel_day,
        s.cancelled_at,
        s.total,
        s.cancel_reason,
      ]),
    ]);
  }
  if (kind === 'Pengembalian') {
    return csv([
      [
        'id_refund',
        'id_penjualan',
        'id_pembayaran',
        'tanggal_lokal',
        'waktu_utc',
        'metode',
        'jumlah',
        'alasan',
      ],
      ...report.refunds.map((r) => [
        r.id,
        r.sale_id,
        r.payment_id,
        r.local_day,
        r.created_at,
        r.method,
        r.amount,
        r.reason,
      ]),
    ]);
  }
  if (kind === 'Kasbon saat ini') {
    return csv([
      ['id_pelanggan', 'nama', 'sisa_kasbon_saat_export'],
      ...report.customers.filter((c) => c.balance > 0).map((c) => [c.id, c.name, c.balance]),
    ]);
  }
  const sales = new Map(report.sales.map((s) => [s.id, s]));
  return csv([
    [
      'id_penjualan',
      'nomor',
      'tanggal_lokal',
      'waktu_utc',
      'id_pelanggan',
      'nama_pelanggan',
      'kode_produk',
      'nama_produk',
      'satuan',
      'harga',
      'jumlah',
      'subtotal',
      'total_transaksi',
      'status_saat_export',
    ],
    ...report.items.map((i) => {
      const s = sales.get(i.sale_id)!;
      return [
        s.id,
        s.number,
        s.local_day,
        s.created_at,
        s.customer_id,
        s.customer_name,
        i.code,
        i.name,
        i.unit,
        i.price,
        i.qty,
        i.subtotal,
        s.total,
        s.cancelled_at ? 'Dibatalkan' : s.balance ? 'Kasbon' : 'Lunas',
      ];
    }),
  ]);
}
