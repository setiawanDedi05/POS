import type { Report, ReportKind } from './reports';

export type ReportRow = {
  id: string;
  title: string;
  body: string;
  amount: number;
  sale: string | null;
};

export function reportRows(report: Report, kind: ReportKind): ReportRow[] {
  switch (kind) {
    case 'Penjualan':
      return report.sales.map((sale) => ({
        id: sale.id,
        title: sale.number,
        body: `${sale.local_day} · ${sale.customer_name ?? 'Umum'} · ${sale.cancelled_at ? 'Dibatalkan' : sale.balance ? 'Kasbon' : 'Lunas'}`,
        amount: sale.total,
        sale: sale.id,
      }));
    case 'Pembatalan':
      return report.cancellations.map((sale) => ({
        id: sale.id,
        title: sale.number,
        body: `${sale.cancel_day} · ${sale.cancel_reason}`,
        amount: sale.total,
        sale: sale.id,
      }));
    case 'Pembayaran':
      return report.payments.map((payment) => ({
        id: payment.id,
        title: payment.sale_id ? 'Pembayaran penjualan' : 'Pelunasan kasbon',
        body: `${payment.local_day} · ${payment.method}${payment.cancelled_at ? ' · Dibatalkan' : ''}`,
        amount: payment.amount,
        sale: payment.sale_id,
      }));
    case 'Pengembalian':
      return report.refunds.map((refund) => ({
        id: refund.id,
        title: 'Pengembalian dana',
        body: `${refund.local_day} · ${refund.method} · ${refund.reason}`,
        amount: refund.amount,
        sale: refund.sale_id,
      }));
    case 'Kasbon saat ini':
      return report.customers
        .filter((customer) => customer.balance > 0)
        .map((customer) => ({
          id: customer.id,
          title: customer.name,
          body: `ID ${customer.id}`,
          amount: customer.balance,
          sale: null,
        }));
  }
}
